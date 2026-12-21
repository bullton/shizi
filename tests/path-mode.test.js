'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

const { NODES: GRAMMAR_NODES, QUESTIONS: GRAMMAR_QUESTIONS } = require('../server/tools/grammar-seed');

const ROOT_DIR = path.resolve(__dirname, '..');
const SERVER_ENTRY = path.join(ROOT_DIR, 'server.js');
const SPELL_WORDS_PATH = path.join(ROOT_DIR, 'tools', 'spell', 'words.json');
const TMP_DIR = '/tmp';

const GRAMMAR_BY_ID = new Map(GRAMMAR_QUESTIONS.map(q => [q.question_id, q]));
const SPELL_BUNDLE = JSON.parse(fs.readFileSync(SPELL_WORDS_PATH, 'utf8'));
const SPELL_WORDS = Array.isArray(SPELL_BUNDLE.words) ? SPELL_BUNDLE.words : [];

const HK_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Hong_Kong',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

function hkDateStr(offsetDays = 0) {
  return HK_DATE_FMT.format(new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000));
}

// 統一使用香港時區中午 12:00（UTC 04:00）避免跨午夜飄移
function hkNoonIso(offsetDays = 0) {
  return `${hkDateStr(offsetDays)}T04:00:00.000Z`;
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function makeTempDataFile(label) {
  return path.join(TMP_DIR, `shizi-path-test-${label}-${process.pid}-${Date.now()}.json`);
}

function cleanupDataFile(filePath) {
  if (!filePath) return;
  const dir = path.dirname(filePath);
  const base = path.basename(filePath);
  try {
    if (fs.existsSync(dir)) {
      for (const entry of fs.readdirSync(dir)) {
        if (entry === base || entry.startsWith(`${base}.tmp`)) {
          try {
            fs.unlinkSync(path.join(dir, entry));
          } catch {
            // ignore cleanup errors
          }
        }
      }
    }
  } catch {
    // ignore cleanup errors
  }
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = addr.port;
      srv.close(() => resolve(port));
    });
  });
}

async function startTestServer(dataFile) {
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [SERVER_ENTRY], {
    cwd: ROOT_DIR,
    env: {
      ...process.env,
      PORT: String(port),
      SHIZI_DATA_FILE: dataFile
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stdoutBuf = '';
  let stderrBuf = '';

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Server startup timeout.\nstdout: ${stdoutBuf}\nstderr: ${stderrBuf}`));
    }, 10000);

    child.stdout.on('data', (chunk) => {
      stdoutBuf += chunk.toString('utf8');
      if (stdoutBuf.includes('運行在 http://localhost:')) {
        clearTimeout(timer);
        resolve();
      }
    });

    child.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8');
    });

    child.once('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    child.once('exit', (code, signal) => {
      clearTimeout(timer);
      reject(new Error(`Server exited early (code=${code}, signal=${signal}).\nstdout: ${stdoutBuf}\nstderr: ${stderrBuf}`));
    });
  });

  async function stop() {
    if (child.exitCode !== null || child.killed) return;
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        try {
          child.kill('SIGKILL');
        } catch {
          // ignore
        }
        resolve();
      }, 3000);
      child.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
      child.kill('SIGTERM');
    });
  }

  return { baseUrl, port, child, stop };
}

function createClient(baseUrl) {
  let cookieHeader = '';

  async function request(method, urlPath, body) {
    const headers = {};
    if (cookieHeader) headers.Cookie = cookieHeader;
    let payload;
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers,
      body: payload
    });
    const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (setCookie.length > 0) {
      cookieHeader = setCookie.map(c => c.split(';')[0]).join('; ');
    }
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, headers: res.headers, text, json };
  }

  async function login(username, password) {
    const res = await request('POST', '/api/login', { username, password });
    assert.equal(res.status, 200, `Login failed for ${username}: ${res.text}`);
    return res.json;
  }

  return { request, login };
}

function flattenUnits(pathOverview) {
  const units = [];
  for (const chapter of (pathOverview.chapters || [])) {
    for (const unit of (chapter.units || [])) {
      units.push(unit);
    }
  }
  return units;
}

function pickGrammarOption(question, wantCorrect) {
  const meta = GRAMMAR_BY_ID.get(question.id);
  assert.ok(meta, `Missing grammar seed metadata for ${question.id}`);
  const match = (question.options || []).find(opt => opt.text === meta.correct_option);
  if (wantCorrect) {
    assert.ok(match, `Correct option "${meta.correct_option}" not found for ${question.id}`);
    return match.id;
  }
  const wrong = (question.options || []).find(opt => opt.text !== meta.correct_option);
  assert.ok(wrong, `Wrong option not found for ${question.id}`);
  return wrong.id;
}

function correctSpellOrder(word) {
  return Array.from({ length: word.count }, (_, idx) => `s${idx}`);
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function makeGrammarSeedData(nowIso) {
  return {
    seedVersion: 1,
    seededAt: nowIso,
    nodes: GRAMMAR_NODES.map(n => ({ ...n })),
    questions: GRAMMAR_QUESTIONS.map(q => ({
      ...q,
      distractors: q.distractors.slice(),
      status: true,
      createdAt: nowIso
    })),
    tasks: [],
    mastery: [],
    taskMastery: [],
    attempts: []
  };
}

function makeSpellQuestion(word, nowIso) {
  return {
    question_id: word.id,
    node_id: word.theme,
    stem: word.word,
    word: word.word,
    syllables: word.syllables.slice(),
    ipa: word.ipa || '',
    meaning: word.meaning || '',
    pos: word.pos || '',
    posLabel: word.posLabel || '',
    definition: word.definition || '',
    forms: Array.isArray(word.forms) ? word.forms.map(f => ({ ...f })) : [],
    level: word.level,
    themeLabel: word.themeLabel || word.theme,
    order: word.order,
    example: word.example ? { ...word.example } : null,
    status: true,
    createdAt: nowIso
  };
}

function makeSpellSeedData(nowIso) {
  const themeCounts = new Map();
  const themeLabels = new Map();
  for (const w of SPELL_WORDS) {
    themeCounts.set(w.theme, (themeCounts.get(w.theme) || 0) + 1);
    if (!themeLabels.has(w.theme)) themeLabels.set(w.theme, w.themeLabel || w.theme);
  }
  const order = [
    'nature', 'food', 'body', 'family', 'school', 'home',
    'city', 'sport', 'emotion', 'time', 'action', 'describe', 'core'
  ];
  const nodes = order
    .filter(t => themeCounts.has(t))
    .map((t, idx) => ({
      node_id: t,
      title: themeLabels.get(t) || t,
      category: '主題',
      dimension: t,
      order: idx,
      wordCount: themeCounts.get(t) || 0
    }));

  return {
    seedVersion: 3,
    wordsVersion: SPELL_BUNDLE.version || 1,
    seededAt: nowIso,
    nodes,
    questions: SPELL_WORDS.map(w => makeSpellQuestion(w, nowIso)),
    tasks: [],
    mastery: [],
    taskMastery: [],
    attempts: []
  };
}

// ============================================================================
// Suite 1: 認證與偏好校驗（Grammar + Spell）
// ============================================================================
describe('Path Mode 1: Auth, overview & preferences (Grammar + Spell)', () => {
  const dataFile = makeTempDataFile('auth-prefs');
  let srv;

  before(async () => {
    const nowIso = hkNoonIso(0);
    writeJson(dataFile, {
      users: [
        {
          id: 201,
          username: 'student1',
          password: hashPassword('pass1234'),
          nickname: '自主學生',
          role: 'user',
          createdAt: nowIso
        }
      ],
      progress: [],
      attempts: [],
      chars: [],
      assignments: []
    });
    srv = await startTestServer(dataFile);
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(dataFile);
  });

  it('rejects unauthenticated requests to path endpoints with 401', async () => {
    const anon = createClient(srv.baseUrl);
    const checks = [
      ['GET', '/api/grammar/path'],
      ['GET', '/api/spell/path'],
      ['PUT', '/api/grammar/path/prefs', { dailyGoal: 20, preferredCount: 5 }],
      ['PUT', '/api/spell/path/prefs', { dailyGoal: 20, preferredCount: 5 }],
      ['POST', '/api/grammar/path/start', { mode: 'smart', count: 5 }],
      ['POST', '/api/spell/path/start', { mode: 'smart', count: 5 }],
      ['POST', '/api/spell/path/complete', { sessionId: 'SP_PATH_NONE' }]
    ];
    for (const [method, urlPath, body] of checks) {
      const res = await anon.request(method, urlPath, body);
      assert.equal(res.status, 401, `${method} ${urlPath} should return 401`);
    }
  });

  it('allows a regular student with zero parent tasks to access grammar & spell path maps', async () => {
    const student = createClient(srv.baseUrl);
    await student.login('student1', 'pass1234');

    const gRes = await student.request('GET', '/api/grammar/path');
    assert.equal(gRes.status, 200);
    assert.equal(gRes.json.chapters.length, 3);
    const gUnits = flattenUnits(gRes.json);
    assert.equal(gUnits.length, 15);
    assert.equal(gRes.json.totalUnits, 15);
    assert.equal(gUnits[0].unlocked, true);
    for (let i = 1; i < gUnits.length; i += 1) {
      assert.equal(gUnits[i].unlocked, false, `Grammar unit ${gUnits[i].id} should be locked initially`);
    }

    const sRes = await student.request('GET', '/api/spell/path');
    assert.equal(sRes.status, 200);
    assert.equal(sRes.json.chapters.length, 3);
    const sUnits = flattenUnits(sRes.json);
    const totalWords = sUnits.reduce((sum, u) => sum + u.total, 0);
    assert.equal(totalWords, 2000, 'Spell path seas must cover 2,000 words');
    assert.equal(sUnits[0].unlocked, true);
    for (let i = 1; i < sUnits.length; i += 1) {
      assert.equal(sUnits[i].unlocked, false, `Spell unit ${sUnits[i].id} should be locked initially`);
    }
  });

  it('persists valid path prefs and rejects invalid values with 400', async () => {
    const student = createClient(srv.baseUrl);
    await student.login('student1', 'pass1234');

    for (const tool of ['grammar', 'spell']) {
      const ok = await student.request('PUT', `/api/${tool}/path/prefs`, {
        dailyGoal: 20,
        preferredCount: 5
      });
      assert.equal(ok.status, 200, `${tool} valid prefs should succeed`);
      assert.equal(ok.json.daily.dailyGoal, 20);
      assert.equal(ok.json.daily.preferredCount, 5);

      const badGoal = await student.request('PUT', `/api/${tool}/path/prefs`, { dailyGoal: 99 });
      assert.equal(badGoal.status, 400, `${tool} dailyGoal=99 should return 400`);

      const badCount = await student.request('PUT', `/api/${tool}/path/prefs`, { preferredCount: 7 });
      assert.equal(badCount.status, 400, `${tool} preferredCount=7 should return 400`);

      const overview = await student.request('GET', `/api/${tool}/path`);
      assert.equal(overview.status, 200);
      assert.equal(overview.json.daily.dailyGoal, 20);
      assert.equal(overview.json.daily.preferredCount, 5);
    }
  });
});

// ============================================================================
// Suite 2: 靈活題量、智能進階與關卡解鎖（Grammar + Spell）
// ============================================================================
describe('Path Mode 2: Flexible counts, locked unit guard & placement unlock', () => {
  const dataFile = makeTempDataFile('unlock-placement');
  let srv;

  before(async () => {
    const nowIso = hkNoonIso(0);
    writeJson(dataFile, {
      users: [
        {
          id: 202,
          username: 'climber',
          password: hashPassword('pass1234'),
          nickname: '闖關達人',
          role: 'user',
          createdAt: nowIso
        }
      ],
      progress: [],
      attempts: [],
      chars: [],
      assignments: []
    });
    srv = await startTestServer(dataFile);
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(dataFile);
  });

  it('supports flexible smart counts (5 / 10 / 15) for both grammar and spell', async () => {
    const student = createClient(srv.baseUrl);
    await student.login('climber', 'pass1234');

    for (const tool of ['grammar', 'spell']) {
      for (const count of [5, 10, 15]) {
        const start = await student.request('POST', `/api/${tool}/path/start`, {
          mode: 'smart',
          count
        });
        assert.equal(start.status, 200, `${tool} smart start count=${count} failed`);
        assert.equal(start.json.mode, 'smart');
        assert.equal(start.json.initialTotal ?? start.json.total, count);
        if (tool === 'spell') {
          assert.equal(start.json.words.length, count);
        }
      }
    }
  });

  it('blocks starting a locked unit with mode=unit (400)', async () => {
    const student = createClient(srv.baseUrl);
    await student.login('climber', 'pass1234');

    const gBlocked = await student.request('POST', '/api/grammar/path/start', {
      mode: 'unit',
      unitId: 'ART_01',
      count: 5
    });
    assert.equal(gBlocked.status, 400);

    const sOverview = await student.request('GET', '/api/spell/path');
    const sUnits = flattenUnits(sOverview.json);
    const lockedSpellUnit =
      sUnits.find(u => !u.unlocked && u.id === 'L1_food') ||
      sUnits.find(u => !u.unlocked && u.id === 'L1_body') ||
      sUnits.find(u => !u.unlocked);
    assert.ok(lockedSpellUnit, 'Expected at least one locked spell unit');

    const sBlocked = await student.request('POST', '/api/spell/path/start', {
      mode: 'unit',
      unitId: lockedSpellUnit.id,
      count: 5
    });
    assert.equal(sBlocked.status, 400);
  });

  it('handles grammar placement test: fail keeps locked, pass unlocks ART_01', async () => {
    const student = createClient(srv.baseUrl);
    await student.login('climber', 'pass1234');

    async function runPlacement(wantCorrect) {
      let state = await student.request('POST', '/api/grammar/path/start', {
        mode: 'placement',
        unitId: 'ART_01'
      });
      assert.equal(state.status, 200);
      assert.equal(state.json.mode, 'placement');
      const roundId = state.json.roundId;

      while (true) {
        const optionId = pickGrammarOption(state.json.question, wantCorrect);
        const ans = await student.request('POST', `/api/grammar/rounds/${roundId}/answer`, {
          optionId,
          responseTime: 1200
        });
        assert.equal(ans.status, 200);
        assert.equal(ans.json.correct, wantCorrect);
        assert.equal(ans.json.retryAdded, false, 'Placement test should not append retries');

        const next = await student.request('POST', `/api/grammar/rounds/${roundId}/next`);
        assert.equal(next.status, 200);
        if (next.json.done) {
          return next.json.summary;
        }
        state = next;
      }
    }

    // 1. Fail placement (all wrong -> accuracy 0% < 80%)
    const failSummary = await runPlacement(false);
    assert.equal(failSummary.accuracy, 0);
    assert.equal(failSummary.pathResult.placementPassed, false);
    assert.equal(failSummary.pathResult.unlockedUnit, null);

    let gOverview = await student.request('GET', '/api/grammar/path');
    let artUnit = flattenUnits(gOverview.json).find(u => u.id === 'ART_01');
    assert.equal(artUnit.unlocked, false, 'ART_01 must remain locked after failed placement');

    // 2. Pass placement (all right -> accuracy 100% >= 80%)
    const passSummary = await runPlacement(true);
    assert.equal(passSummary.accuracy, 100);
    assert.equal(passSummary.pathResult.placementPassed, true);
    assert.equal(passSummary.pathResult.unlockedUnit.id, 'ART_01');

    gOverview = await student.request('GET', '/api/grammar/path');
    artUnit = flattenUnits(gOverview.json).find(u => u.id === 'ART_01');
    assert.equal(artUnit.unlocked, true, 'ART_01 must be unlocked after passing placement');
  });

  it('handles spell placement test pass, unlocks unit, and rejects duplicate complete (404)', async () => {
    const student = createClient(srv.baseUrl);
    await student.login('climber', 'pass1234');

    const beforeOverview = await student.request('GET', '/api/spell/path');
    const beforeUnits = flattenUnits(beforeOverview.json);
    const targetUnit =
      beforeUnits.find(u => !u.unlocked && u.id === 'L1_food') ||
      beforeUnits.find(u => !u.unlocked && u.id === 'L1_body') ||
      beforeUnits.find(u => !u.unlocked);
    assert.ok(targetUnit, 'Expected a locked spell unit for placement');

    const start = await student.request('POST', '/api/spell/path/start', {
      mode: 'placement',
      unitId: targetUnit.id
    });
    assert.equal(start.status, 200);
    const { sessionId, words } = start.json;
    assert.ok(words.length > 0);

    for (const w of words) {
      const ans = await student.request('POST', '/api/spell/answer', {
        wordId: w.id,
        order: correctSpellOrder(w),
        sessionId,
        responseTime: 1000
      });
      assert.equal(ans.status, 200);
      assert.equal(ans.json.correct, true);
    }

    const complete = await student.request('POST', '/api/spell/path/complete', { sessionId });
    assert.equal(complete.status, 200);
    assert.equal(complete.json.placementPassed, true);
    assert.equal(complete.json.unlockedUnit.id, targetUnit.id);

    const afterOverview = await student.request('GET', '/api/spell/path');
    const afterUnit = flattenUnits(afterOverview.json).find(u => u.id === targetUnit.id);
    assert.equal(afterUnit.unlocked, true, `${targetUnit.id} must be unlocked after passing placement`);

    const duplicate = await student.request('POST', '/api/spell/path/complete', { sessionId });
    assert.equal(duplicate.status, 404, 'Completing the same spell path session twice must return 404');
  });
});

// ============================================================================
// Suite 3: 科學間隔重複 SRS、錯題隔天優先回爐與未來複習（US-12 / US-15）
// ============================================================================
describe('Path Mode 3: SRS review priority, intervals & no point clawback', () => {
  const dataFile = makeTempDataFile('srs-review');
  const today = hkDateStr(0);
  const tomorrow = hkDateStr(1);
  const yesterdayNoon = hkNoonIso(-1);
  const fourDaysAgoNoon = hkNoonIso(-4);
  const todayNoon = hkNoonIso(0);
  let srv;

  // Pick 3 distinct spell words for SRS tests
  const wordSameDay = SPELL_WORDS[0];
  const wordCrossDay = SPELL_WORDS[1];
  const wordYesterdayWrong = SPELL_WORDS[2];

  before(async () => {
    const grammarData = makeGrammarSeedData(todayNoon);
    grammarData.mastery = [
      // A: 昨天答錯的頑固錯題
      {
        userId: 203,
        question_id: 'GQ_001',
        box_level: 0,
        consecutive_correct: 0,
        total_attempts: 2,
        total_wrong: 2,
        srs_stage: 0,
        lapse_count: 2,
        last_practiced_at: yesterdayNoon,
        mastered_at: null,
        next_review_date: today
      },
      // B: 4 天前已掌握、今天到期的鞏固複習題
      {
        userId: 203,
        question_id: 'GQ_002',
        box_level: 3,
        consecutive_correct: 3,
        total_attempts: 3,
        total_wrong: 0,
        srs_stage: 3,
        lapse_count: 0,
        last_practiced_at: fourDaysAgoNoon,
        mastered_at: fourDaysAgoNoon,
        next_review_date: today
      },
      // C: 昨天答對、明天才到期
      {
        userId: 203,
        question_id: 'GQ_003',
        box_level: 2,
        consecutive_correct: 2,
        total_attempts: 2,
        total_wrong: 0,
        srs_stage: 2,
        lapse_count: 0,
        last_practiced_at: yesterdayNoon,
        mastered_at: null,
        next_review_date: tomorrow
      },
      // D: 另一道已掌握且今日到期的題目（用來驗證答錯不倒扣積分）
      {
        userId: 203,
        question_id: 'GQ_004',
        box_level: 3,
        consecutive_correct: 3,
        total_attempts: 3,
        total_wrong: 0,
        srs_stage: 3,
        lapse_count: 0,
        last_practiced_at: fourDaysAgoNoon,
        mastered_at: fourDaysAgoNoon,
        next_review_date: today
      }
    ];

    const spellData = makeSpellSeedData(todayNoon);
    spellData.mastery = [
      // 昨日已拼對 1 次的單詞（今日再拼對 1 次應升 box_level=3 並給 +5）
      {
        userId: 203,
        question_id: wordCrossDay.id,
        box_level: 1,
        consecutive_correct: 1,
        total_attempts: 1,
        total_wrong: 0,
        srs_stage: 1,
        lapse_count: 0,
        last_practiced_at: yesterdayNoon,
        mastered_at: null,
        next_review_date: today
      },
      // 昨日答錯的單詞（今日 review/smart 必須優先以 wrong_review 出現）
      {
        userId: 203,
        question_id: wordYesterdayWrong.id,
        box_level: 0,
        consecutive_correct: 0,
        total_attempts: 1,
        total_wrong: 1,
        srs_stage: 0,
        lapse_count: 1,
        last_practiced_at: yesterdayNoon,
        mastered_at: null,
        next_review_date: today
      }
    ];

    writeJson(dataFile, {
      users: [
        {
          id: 203,
          username: 'srslearner',
          password: hashPassword('pass1234'),
          nickname: '複習小能手',
          role: 'user',
          createdAt: fourDaysAgoNoon
        }
      ],
      progress: [],
      attempts: [],
      chars: [],
      assignments: [],
      grammar: grammarData,
      spell: spellData,
      pointsLedger: [
        {
          id: 'PL_SEED_1',
          userId: 203,
          type: 'mastery',
          toolId: 'grammar',
          itemKey: 'GQ_004',
          amount: 5,
          label: 'seed mastered GQ_004',
          createdAt: fourDaysAgoNoon
        }
      ]
    });
    srv = await startTestServer(dataFile);
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(dataFile);
  });

  it('grammar forecast, review priority, interval extension & no point deduction on relapse', async () => {
    const student = createClient(srv.baseUrl);
    await student.login('srslearner', 'pass1234');

    const shopBefore = await student.request('GET', '/api/platform/shop/summary');
    assert.equal(shopBefore.status, 200);
    const pointsBefore = shopBefore.json.balance.availablePoints;

    const overview = await student.request('GET', '/api/grammar/path');
    assert.equal(overview.status, 200);
    assert.ok(overview.json.forecast.dueToday >= 2, 'dueToday should be >= 2');
    assert.ok(overview.json.forecast.wrongDueToday >= 1, 'wrongDueToday should be >= 1');
    assert.ok(overview.json.forecast.dueTomorrow >= 1, 'dueTomorrow should be >= 1');

    let state = await student.request('POST', '/api/grammar/path/start', {
      mode: 'review',
      count: 5
    });
    assert.equal(state.status, 200);
    assert.equal(state.json.question.id, 'GQ_001', 'Stubborn wrong question GQ_001 must be first');
    assert.equal(state.json.srsTag, 'wrong_review');

    const roundId = state.json.roundId;
    const seen = [];
    let ansB = null;
    let ansD = null;
    const expectedPlus7 = hkDateStr(7);

    // Traverse initial 5 items (avoid answering retry tail endlessly by breaking once A, B, D answered)
    for (let step = 0; step < 5; step += 1) {
      const q = state.json.question;
      seen.push({ id: q.id, srsTag: state.json.srsTag });

      const wantCorrect = q.id !== 'GQ_004';
      const optionId = pickGrammarOption(q, wantCorrect);
      const ans = await student.request('POST', `/api/grammar/rounds/${roundId}/answer`, {
        optionId,
        responseTime: 900
      });
      assert.equal(ans.status, 200);

      if (q.id === 'GQ_002') ansB = ans.json;
      if (q.id === 'GQ_004') ansD = ans.json;

      const next = await student.request('POST', `/api/grammar/rounds/${roundId}/next`);
      assert.equal(next.status, 200);
      if (next.json.done) break;
      state = next;
    }

    assert.ok(seen.some(item => item.id === 'GQ_002'), 'Due mastered question GQ_002 must appear in review queue');
    assert.ok(ansB, 'Expected to answer GQ_002');
    assert.equal(ansB.nextReviewDate, expectedPlus7, 'GQ_002 stage 3->4 must extend next_review_date to +7 days');

    assert.ok(ansD, 'Expected to answer GQ_004');
    assert.equal(ansD.correct, false);
    assert.equal(ansD.nextReviewDate, tomorrow, 'Relapsed question GQ_004 must schedule next_review_date to tomorrow');

    // Verify persisted srs_stage reset to 0
    const persisted = readJson(dataFile);
    const recD = persisted.grammar.mastery.find(r => r.userId === 203 && r.question_id === 'GQ_004');
    assert.equal(recD.srs_stage, 0, 'Relapsed question srs_stage must reset to 0');
    assert.equal(recD.next_review_date, tomorrow);

    // Verify shop points balance NOT deducted
    const shopAfter = await student.request('GET', '/api/platform/shop/summary');
    assert.equal(shopAfter.status, 200);
    assert.ok(
      shopAfter.json.balance.availablePoints >= pointsBefore,
      'Relapsing a mastered question must not deduct earned shop points'
    );
  });

  it('spell prevents same-day mastery, awards +5 across days, and prioritizes wrong_review', async () => {
    const student = createClient(srv.baseUrl);
    await student.login('srslearner', 'pass1234');

    // 1. Check yesterday wrong word appears FIRST as wrong_review in both review and smart modes
    const reviewStart = await student.request('POST', '/api/spell/path/start', {
      mode: 'review',
      count: 5
    });
    assert.equal(reviewStart.status, 200);
    assert.equal(reviewStart.json.words[0].id, wordYesterdayWrong.id);
    assert.equal(reviewStart.json.words[0].srsTag, 'wrong_review');

    const smartStart = await student.request('POST', '/api/spell/path/start', {
      mode: 'smart',
      count: 5
    });
    assert.equal(smartStart.status, 200);
    assert.equal(smartStart.json.words[0].id, wordYesterdayWrong.id);
    assert.equal(smartStart.json.words[0].srsTag, 'wrong_review');

    // 2. Same-day 2x correct on wordSameDay -> does NOT master or award points
    const orderSame = Array.from({ length: wordSameDay.syllables.length }, (_, i) => `s${i}`);
    const s1 = await student.request('POST', '/api/spell/answer', {
      wordId: wordSameDay.id,
      order: orderSame,
      responseTime: 800
    });
    assert.equal(s1.status, 200);
    assert.equal(s1.json.correct, true);
    assert.notEqual(s1.json.boxLevel, 3);
    assert.equal(s1.json.pointsAwarded, 0);

    const s2 = await student.request('POST', '/api/spell/answer', {
      wordId: wordSameDay.id,
      order: orderSame,
      responseTime: 800
    });
    assert.equal(s2.status, 200);
    assert.equal(s2.json.correct, true);
    assert.notEqual(s2.json.boxLevel, 3);
    assert.equal(s2.json.pointsAwarded, 0);

    // 3. Cross-day correct on wordCrossDay -> boxLevel=3, +5 points, nextReviewDate in future (+2 or +4 days)
    const orderCross = Array.from({ length: wordCrossDay.syllables.length }, (_, i) => `s${i}`);
    const c1 = await student.request('POST', '/api/spell/answer', {
      wordId: wordCrossDay.id,
      order: orderCross,
      responseTime: 800
    });
    assert.equal(c1.status, 200);
    assert.equal(c1.json.correct, true);
    assert.equal(c1.json.boxLevel, 3);
    assert.equal(c1.json.becameMastered, true);
    assert.equal(c1.json.pointsAwarded, 5);
    assert.ok(
      c1.json.srs.nextReviewDate === hkDateStr(2) || c1.json.srs.nextReviewDate === hkDateStr(4),
      `Expected spell mastered nextReviewDate to be +2 or +4 days, got ${c1.json.srs.nextReviewDate}`
    );
  });
});

// ============================================================================
// Suite 4: 跨關錯題混編（cross_review）與每日連勝（streakDays）
// ============================================================================
describe('Path Mode 4: Cross-unit review & daily streak', () => {
  const dataFile = makeTempDataFile('cross-streak');
  const today = hkDateStr(0);
  const yesterdayNoon = hkNoonIso(-1);
  const twoDaysAgoNoon = hkNoonIso(-2);
  const todayNoon = hkNoonIso(0);
  let srv;

  before(async () => {
    const grammarData = makeGrammarSeedData(todayNoon);
    // 解鎖第 2 關 NOUN_02
    grammarData.pathState = {
      '204': {
        dailyGoal: 15,
        preferredCount: 10,
        unlockedUnits: ['NOUN_02'],
        completedSessions: 0
      }
    };
    // 在第 1 關 NOUN_01 留下一道已到期錯題 GQ_001
    grammarData.mastery = [
      {
        userId: 204,
        question_id: 'GQ_001',
        box_level: 0,
        consecutive_correct: 0,
        total_attempts: 2,
        total_wrong: 2,
        srs_stage: 0,
        lapse_count: 2,
        last_practiced_at: yesterdayNoon,
        mastered_at: null,
        next_review_date: today
      }
    ];
    // 預埋昨天與前天的作答紀錄以驗證連勝
    grammarData.attempts = [
      {
        id: 'ATT_PREV_2',
        userId: 204,
        question_id: 'GQ_001',
        task_id: null,
        correct: false,
        responseTime: 1000,
        practicedAt: twoDaysAgoNoon
      },
      {
        id: 'ATT_PREV_1',
        userId: 204,
        question_id: 'GQ_001',
        task_id: null,
        correct: false,
        responseTime: 1000,
        practicedAt: yesterdayNoon
      }
    ];

    writeJson(dataFile, {
      users: [
        {
          id: 204,
          username: 'streaker',
          password: hashPassword('pass1234'),
          nickname: '連勝王者',
          role: 'user',
          createdAt: twoDaysAgoNoon
        }
      ],
      progress: [],
      attempts: [],
      chars: [],
      assignments: [],
      grammar: grammarData
    });
    srv = await startTestServer(dataFile);
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(dataFile);
  });

  it('mixes due wrong question from unit 1 as cross_review into unit 2 and updates streakDays to 3', async () => {
    const student = createClient(srv.baseUrl);
    await student.login('streaker', 'pass1234');

    let state = await student.request('POST', '/api/grammar/path/start', {
      mode: 'unit',
      unitId: 'NOUN_02',
      count: 5
    });
    assert.equal(state.status, 200);
    assert.equal(state.json.unitId, 'NOUN_02');

    const roundId = state.json.roundId;
    const seen = [];
    for (let step = 0; step < 5; step += 1) {
      const q = state.json.question;
      seen.push({ id: q.id, srsTag: state.json.srsTag });

      const optionId = pickGrammarOption(q, true);
      const ans = await student.request('POST', `/api/grammar/rounds/${roundId}/answer`, {
        optionId,
        responseTime: 900
      });
      assert.equal(ans.status, 200);

      const next = await student.request('POST', `/api/grammar/rounds/${roundId}/next`);
      assert.equal(next.status, 200);
      if (next.json.done) break;
      state = next;
    }

    const crossItem = seen.find(item => item.id === 'GQ_001');
    assert.ok(crossItem, 'Unit 1 due wrong question GQ_001 must be mixed into unit 2 session');
    assert.equal(crossItem.srsTag, 'cross_review');

    const overview = await student.request('GET', '/api/grammar/path');
    assert.equal(overview.status, 200);
    assert.equal(overview.json.daily.streakDays, 3, 'streakDays must equal 3 (day-2, day-1, today)');
    assert.ok(overview.json.daily.todayPracticed >= 1, 'todayPracticed must be >= 1');
  });
});

// ============================================================================
// Suite 5: 向下相容舊資料（缺少 pathState 與 srs_stage / next_review_date）
// ============================================================================
describe('Path Mode 5: Backward compatibility with legacy shizi.json', () => {
  const dataFile = makeTempDataFile('legacy-compat');
  const yesterdayNoon = hkNoonIso(-1);
  const eightDaysAgoNoon = hkNoonIso(-8);
  let srv;

  const legacySpellWord1 = SPELL_WORDS[0];
  const legacySpellWord2 = SPELL_WORDS[1];

  before(async () => {
    const grammarData = makeGrammarSeedData(eightDaysAgoNoon);
    // 刻意不提供 pathState 與任何 srs_* / next_review_date / lapse_count 欄位
    delete grammarData.pathState;
    grammarData.mastery = [
      {
        userId: 205,
        question_id: 'GQ_001',
        box_level: 0,
        consecutive_correct: 0,
        total_attempts: 2,
        total_wrong: 2,
        last_practiced_at: yesterdayNoon,
        mastered_at: null
      },
      {
        userId: 205,
        question_id: 'GQ_002',
        box_level: 3,
        consecutive_correct: 3,
        total_attempts: 3,
        total_wrong: 0,
        last_practiced_at: eightDaysAgoNoon,
        mastered_at: eightDaysAgoNoon
      }
    ];

    const spellData = makeSpellSeedData(eightDaysAgoNoon);
    delete spellData.pathState;
    spellData.mastery = [
      {
        userId: 205,
        question_id: legacySpellWord1.id,
        box_level: 0,
        consecutive_correct: 0,
        total_attempts: 2,
        total_wrong: 2,
        last_practiced_at: yesterdayNoon,
        mastered_at: null
      },
      {
        userId: 205,
        question_id: legacySpellWord2.id,
        box_level: 3,
        consecutive_correct: 3,
        total_attempts: 3,
        total_wrong: 0,
        last_practiced_at: eightDaysAgoNoon,
        mastered_at: eightDaysAgoNoon
      }
    ];

    writeJson(dataFile, {
      users: [
        {
          id: 205,
          username: 'legacyuser',
          password: hashPassword('pass1234'),
          nickname: '舊版學生',
          role: 'user',
          createdAt: eightDaysAgoNoon
        }
      ],
      progress: [],
      attempts: [],
      chars: [],
      assignments: [],
      grammar: grammarData,
      spell: spellData
    });
    srv = await startTestServer(dataFile);
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(dataFile);
  });

  it('auto-derives dueToday and wrongDueToday from legacy grammar & spell mastery records', async () => {
    const student = createClient(srv.baseUrl);
    await student.login('legacyuser', 'pass1234');

    const gRes = await student.request('GET', '/api/grammar/path');
    assert.equal(gRes.status, 200);
    assert.equal(gRes.json.forecast.dueToday, 2, 'Legacy grammar should derive 2 dueToday items');
    assert.equal(gRes.json.forecast.wrongDueToday, 1, 'Legacy grammar should derive 1 wrongDueToday item');

    const sRes = await student.request('GET', '/api/spell/path');
    assert.equal(sRes.status, 200);
    assert.equal(sRes.json.forecast.dueToday, 2, 'Legacy spell should derive 2 dueToday items');
    assert.equal(sRes.json.forecast.wrongDueToday, 1, 'Legacy spell should derive 1 wrongDueToday item');
  });
});
