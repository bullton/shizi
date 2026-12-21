'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

const { NODES: GRAMMAR_NODES, QUESTIONS: GRAMMAR_QUESTIONS } = require('../server/tools/grammar-seed');
const { buildPathOverview } = require('../server/core/path');
const { createPoints } = require('../server/core/points');

const ROOT_DIR = path.resolve(__dirname, '..');
const SERVER_ENTRY = path.join(ROOT_DIR, 'server.js');
const TMP_DIR = '/tmp';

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
  return path.join(TMP_DIR, `shizi-s4-test-${label}-${process.pid}-${Date.now()}.json`);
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

  return { child, baseUrl, port };
}

async function stopTestServer(child) {
  if (!child || child.exitCode !== null) return;
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {
        // ignore
      }
      resolve();
    }, 5000);

    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });

    try {
      child.kill('SIGTERM');
    } catch {
      clearTimeout(timer);
      resolve();
    }
  });
}

async function apiRequest(baseUrl, urlPath, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (token) headers.Cookie = token;
  let payload;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${urlPath}`, { method, headers, body: payload });
  const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const cookie = setCookie.length > 0
    ? setCookie.map(c => c.split(';')[0]).join('; ')
    : '';
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, cookie, json, text };
}

async function login(baseUrl, username, password) {
  const res = await apiRequest(baseUrl, '/api/login', {
    method: 'POST',
    body: { username, password }
  });
  assert.equal(res.status, 200, `Login failed for ${username}: ${res.text}`);
  assert.ok(res.cookie, `Missing session cookie for ${username}`);
  return { token: res.cookie, user: res.json && res.json.user };
}

function makeGrammarQuestion(nodeId, seq, createdAt) {
  const num = String(seq).padStart(3, '0');
  return {
    question_id: `GQ_${nodeId}_${num}`,
    node_id: nodeId,
    stem: `[${nodeId}] Test sentence ${num} has ____ blank.`,
    highlight_word: 'Test',
    correct_option: `opt_ok_${num}`,
    distractors: [`opt_a_${num}`, `opt_b_${num}`, `opt_c_${num}`],
    explanation: `Explanation ${num}`,
    status: true,
    createdAt
  };
}

function makeUsersFixture() {
  const now = new Date().toISOString();
  return [
    {
      id: 'u_admin',
      username: 'admin_s4',
      password: hashPassword('admin1234'),
      displayName: '管理員',
      role: 'admin',
      createdAt: now
    },
    {
      id: 'u_stu_a',
      username: 'student_a',
      password: hashPassword('pass1234'),
      displayName: '學生A',
      role: 'user',
      createdAt: now
    },
    {
      id: 'u_stu_b',
      username: 'student_b',
      password: hashPassword('pass1234'),
      displayName: '學生B',
      role: 'user',
      createdAt: now
    },
    {
      id: 'u_stu_c',
      username: 'student_c',
      password: hashPassword('pass1234'),
      displayName: '學生C',
      role: 'user',
      createdAt: now
    }
  ];
}

function buildMasteryRecord(userId, questionId, opts = {}) {
  const {
    totalAttempts = 1,
    totalWrong = 0,
    consecutiveCorrect = 1,
    boxLevel = 1,
    lastPracticedAt = hkNoonIso(-1),
    srsStage = boxLevel,
    nextReviewDate = hkDateStr(1)
  } = opts;
  return {
    userId,
    question_id: questionId,
    box_level: boxLevel,
    srs_stage: srsStage,
    next_review_date: nextReviewDate,
    lapse_count: totalWrong,
    consecutive_correct: consecutiveCorrect,
    total_attempts: totalAttempts,
    total_wrong: totalWrong,
    last_practiced_at: lastPracticedAt,
    mastered_at: boxLevel === 3 ? lastPracticedAt : null
  };
}

// =====================================================================
// Suite 1: Grammar Spiral Tiers & Capped Unlock Thresholds
// =====================================================================
describe('Sprint 4 - Grammar Spiral Tiers & Capped Unlock Thresholds', () => {
  let dataFile;
  let serverProc;
  let baseUrl;
  let stuAToken;
  let stuBToken;
  let stuCToken;
  let noun01Ids;
  let noun02Ids;

  before(async () => {
    dataFile = makeTempDataFile('grammar-tiers');
    const baseTime = Date.parse('2026-01-01T00:00:00.000Z');
    const isoAt = (idx) => new Date(baseTime + idx * 1000).toISOString();

    const questions = [];
    let seqIdx = 0;

    // NOUN_01: 105 題 (L1, order 1)
    noun01Ids = [];
    for (let i = 1; i <= 105; i += 1) {
      const q = makeGrammarQuestion('NOUN_01', i, isoAt(seqIdx++));
      noun01Ids.push(q.question_id);
      questions.push(q);
    }

    // NOUN_02: 45 題 (L1, order 2)
    noun02Ids = [];
    for (let i = 1; i <= 45; i += 1) {
      const q = makeGrammarQuestion('NOUN_02', i, isoAt(seqIdx++));
      noun02Ids.push(q.question_id);
      questions.push(q);
    }

    // 其餘節點（含 L1 其餘節點、L2 全部、L3 全部）維持各 4 題
    for (const q of GRAMMAR_QUESTIONS) {
      if (q.node_id === 'NOUN_01' || q.node_id === 'NOUN_02') continue;
      questions.push({
        ...q,
        distractors: q.distractors.slice(),
        status: true,
        createdAt: isoAt(seqIdx++)
      });
    }

    // 學生 A：在 NOUN_01 前 9 題已練（9/15 = 60%，未掌握）-> 應解鎖 NOUN_02
    const stuAMastery = noun01Ids.slice(0, 9).map(qId =>
      buildMasteryRecord('u_stu_a', qId, { totalAttempts: 1, boxLevel: 1, consecutiveCorrect: 1 })
    );
    // 學生 C：在 NOUN_01 前 8 題已練（8/15 = 53%，未掌握）-> 尚未解鎖 NOUN_02
    const stuCMastery = noun01Ids.slice(0, 8).map(qId =>
      buildMasteryRecord('u_stu_c', qId, { totalAttempts: 1, boxLevel: 1, consecutiveCorrect: 1 })
    );

    const fixture = {
      users: makeUsersFixture(),
      grammar: {
        nodes: GRAMMAR_NODES.map(n => ({ ...n })),
        questions,
        mastery: [...stuAMastery, ...stuCMastery],
        taskMastery: [],
        tasks: [],
        attempts: [],
        pathState: {}
      }
    };

    fs.writeFileSync(dataFile, JSON.stringify(fixture, null, 2), 'utf8');
    const started = await startTestServer(dataFile);
    serverProc = started.child;
    baseUrl = started.baseUrl;

    stuAToken = (await login(baseUrl, 'student_a', 'pass1234')).token;
    stuBToken = (await login(baseUrl, 'student_b', 'pass1234')).token;
    stuCToken = (await login(baseUrl, 'student_c', 'pass1234')).token;
  });

  after(async () => {
    await stopTestServer(serverProc);
    cleanupDataFile(dataFile);
  });

  it('L1 啟動螺旋分階：tier 1 全部排在 tier >= 2 之前，NOUN_01/NOUN_02 完整覆蓋且無遺漏，L2 不拆分', async () => {
    const res = await apiRequest(baseUrl, '/api/grammar/path', { token: stuAToken });
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.json.chapters));

    const l1 = res.json.chapters.find(ch => ch.id === 'L1');
    const l2 = res.json.chapters.find(ch => ch.id === 'L2');
    assert.ok(l1, '缺少 L1 章節');
    assert.ok(l2, '缺少 L2 章節');

    // 所有 L1 關卡的 tier 應單調不減（所有 tier 1 都在 tier >= 2 之前）
    let maxSeenTier = 0;
    for (const unit of l1.units) {
      assert.ok(unit.tier >= maxSeenTier, `tier 順序錯亂：${unit.id} (tier=${unit.tier}) 排在 tier=${maxSeenTier} 之後`);
      maxSeenTier = unit.tier;
    }

    const firstTier2Idx = l1.units.findIndex(u => u.tier >= 2);
    assert.ok(firstTier2Idx > 0, '應存在 tier >= 2 的進階關卡');
    for (let i = 0; i < firstTier2Idx; i += 1) {
      assert.equal(l1.units[i].tier, 1);
    }
    for (let i = firstTier2Idx; i < l1.units.length; i += 1) {
      assert.ok(l1.units[i].tier >= 2);
    }

    // 驗證 NOUN_01 分階結構：15 + (20 + 20 + 20 + 20 + 10) = 105
    const noun01Units = l1.units.filter(u => u.nodeId === 'NOUN_01');
    assert.deepEqual(
      noun01Units.map(u => u.id),
      ['NOUN_01', 'NOUN_01__2', 'NOUN_01__3', 'NOUN_01__4', 'NOUN_01__5', 'NOUN_01__6']
    );
    assert.deepEqual(noun01Units.map(u => u.tier), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(noun01Units.map(u => u.total), [15, 20, 20, 20, 20, 10]);
    assert.equal(noun01Units[0].tierLabel, '入門');
    assert.equal(noun01Units[1].tierLabel, '進階 1');
    assert.equal(noun01Units[5].tierLabel, '進階 5');
    assert.equal(noun01Units.reduce((sum, u) => sum + u.total, 0), 105);

    // 驗證 NOUN_02 分階結構：15 + (20 + 10) = 45
    const noun02Units = l1.units.filter(u => u.nodeId === 'NOUN_02');
    assert.deepEqual(noun02Units.map(u => u.id), ['NOUN_02', 'NOUN_02__2', 'NOUN_02__3']);
    assert.deepEqual(noun02Units.map(u => u.tier), [1, 2, 3]);
    assert.deepEqual(noun02Units.map(u => u.total), [15, 20, 10]);
    assert.equal(noun02Units.reduce((sum, u) => sum + u.total, 0), 45);

    // L1 入門階前 2 關為 NOUN_01、NOUN_02，其餘 L1 節點維持各 4 題不拆分
    assert.equal(l1.units[0].id, 'NOUN_01');
    assert.equal(l1.units[1].id, 'NOUN_02');
    for (const nodeId of ['ART_01', 'PRON_01', 'PREP_01', 'ADJ_01']) {
      const matching = l1.units.filter(u => u.nodeId === nodeId);
      assert.equal(matching.length, 1, `${nodeId} 題數 <= 25 不應拆分`);
      assert.equal(matching[0].id, nodeId);
      assert.equal(matching[0].tier, 1);
      assert.equal(matching[0].total, 4);
    }

    // L2 全為 4 題，維持不拆分
    assert.equal(l2.units.length, 5);
    for (const unit of l2.units) {
      assert.equal(unit.tier, 1);
      assert.equal(unit.total, 4);
      assert.equal(unit.id.includes('__'), false, `L2 關卡 ${unit.id} 不應拆分`);
    }
  });

  it('封頂解鎖門檻（HTTP）：NOUN_01（15 題）已練 9 題（60%）即解鎖 NOUN_02；8 題或 0 題則維持鎖定', async () => {
    const resA = await apiRequest(baseUrl, '/api/grammar/path', { token: stuAToken });
    assert.equal(resA.status, 200);
    const l1A = resA.json.chapters.find(ch => ch.id === 'L1');
    const u1A = l1A.units.find(u => u.id === 'NOUN_01');
    const u2A = l1A.units.find(u => u.id === 'NOUN_02');
    assert.equal(u1A.attempted, 9);
    assert.equal(u1A.progressPct, 60);
    assert.equal(u1A.mastered, 0);
    assert.equal(u1A.unlocked, true);
    assert.equal(u2A.unlocked, true, 'NOUN_01 達 9/15 (60%) 應解鎖 NOUN_02');

    const resC = await apiRequest(baseUrl, '/api/grammar/path', { token: stuCToken });
    assert.equal(resC.status, 200);
    const l1C = resC.json.chapters.find(ch => ch.id === 'L1');
    const u1C = l1C.units.find(u => u.id === 'NOUN_01');
    const u2C = l1C.units.find(u => u.id === 'NOUN_02');
    assert.equal(u1C.attempted, 8);
    assert.equal(u2C.unlocked, false, 'NOUN_01 僅 8/15 (53%) 不應解鎖 NOUN_02');

    const resB = await apiRequest(baseUrl, '/api/grammar/path', { token: stuBToken });
    assert.equal(resB.status, 200);
    const l1B = resB.json.chapters.find(ch => ch.id === 'L1');
    const u2B = l1B.units.find(u => u.id === 'NOUN_02');
    assert.equal(u2B.unlocked, false, 'NOUN_01 0 題已練不應解鎖 NOUN_02');
  });

  it('封頂解鎖門檻（單元驗證）：單關 100 題時，12 題已練或 8 題已掌握即解鎖下一關', () => {
    const qIds100 = Array.from({ length: 100 }, (_, i) => `Q_${i + 1}`);
    const chapters = [
      {
        id: 'CH_CAP',
        title: 'Large Unit Test',
        units: [
          { id: 'U1', title: 'Unit 1 (100 Q)', questionIds: qIds100 },
          { id: 'U2', title: 'Unit 2', questionIds: ['Q_NEXT_1', 'Q_NEXT_2'] }
        ]
      }
    ];

    // 11 題已練（0 掌握）-> 仍鎖定
    const map11 = new Map();
    for (let i = 0; i < 11; i += 1) {
      map11.set(qIds100[i], { question_id: qIds100[i], total_attempts: 1, box_level: 1 });
    }
    const today = hkDateStr(0);
    const eval11 = buildPathOverview({ chapters, masteryMap: map11, attempts: [], userId: 1, toolData: {}, today });
    assert.equal(eval11.chapters[0].units[1].unlocked, false, '100 題關卡僅練 11 題不應解鎖下一關');

    // 12 題已練（0 掌握）-> 封頂門檻達成，解鎖
    const map12 = new Map(map11);
    map12.set(qIds100[11], { question_id: qIds100[11], total_attempts: 1, box_level: 1 });
    const eval12 = buildPathOverview({ chapters, masteryMap: map12, attempts: [], userId: 1, toolData: {}, today });
    assert.equal(eval12.chapters[0].units[1].unlocked, true, '100 題關卡練 12 題應觸發封頂解鎖');

    // 7 題已掌握 -> 仍鎖定
    const map7M = new Map();
    for (let i = 0; i < 7; i += 1) {
      map7M.set(qIds100[i], { question_id: qIds100[i], total_attempts: 3, box_level: 3 });
    }
    const eval7M = buildPathOverview({ chapters, masteryMap: map7M, attempts: [], userId: 1, toolData: {}, today });
    assert.equal(eval7M.chapters[0].units[1].unlocked, false, '100 題關卡僅掌握 7 題不應解鎖下一關');

    // 8 題已掌握 -> 封頂門檻達成，解鎖
    const map8M = new Map(map7M);
    map8M.set(qIds100[7], { question_id: qIds100[7], total_attempts: 3, box_level: 3 });
    const eval8M = buildPathOverview({ chapters, masteryMap: map8M, attempts: [], userId: 1, toolData: {}, today });
    assert.equal(eval8M.chapters[0].units[1].unlocked, true, '100 題關卡掌握 8 題應觸發封頂解鎖');
  });
});

// =====================================================================
// Suite 2: Admin Granular Reset Progress API
// =====================================================================
describe('Sprint 4 - Admin Granular Reset Progress API', () => {
  let dataFile;
  let serverProc;
  let baseUrl;
  let adminToken;
  let stuAToken;
  let stuBToken;

  function buildInitialFixture() {
    const yesterday = hkNoonIso(-1);
    const today = hkNoonIso(0);
    const now = new Date().toISOString();

    return {
      users: makeUsersFixture(),
      // shizi
      progress: [
        { userId: 'u_stu_a', char: '字', correctCount: 3, correctDays: [hkDateStr(-1), hkDateStr(0)], lastPracticedAt: today },
        { userId: 'u_stu_b', char: '文', correctCount: 3, correctDays: [hkDateStr(-1), hkDateStr(0)], lastPracticedAt: today }
      ],
      attempts: [
        { userId: 'u_stu_a', char: '字', correct: true, practicedAt: today },
        { userId: 'u_stu_b', char: '文', correct: true, practicedAt: today }
      ],
      assignments: [
        { id: 'asg_a', userId: 'u_stu_a', done: { 字: true } },
        { id: 'asg_b', userId: 'u_stu_b', done: { 文: true } }
      ],
      // grammar（seed 內預設 60 題，保留完整 15 個節點）
      grammar: {
        nodes: GRAMMAR_NODES.map(n => ({ ...n })),
        questions: GRAMMAR_QUESTIONS.map((q, idx) => ({
          ...q,
          distractors: q.distractors.slice(),
          status: true,
          createdAt: new Date(Date.parse('2026-01-01T00:00:00.000Z') + idx * 1000).toISOString()
        })),
        mastery: [
          buildMasteryRecord('u_stu_a', 'GQ_001', { totalAttempts: 3, consecutiveCorrect: 3, boxLevel: 3, lastPracticedAt: yesterday }),
          buildMasteryRecord('u_stu_b', 'GQ_001', { totalAttempts: 3, consecutiveCorrect: 3, boxLevel: 3, lastPracticedAt: yesterday }),
          buildMasteryRecord('u_admin', 'GQ_002', { totalAttempts: 2, consecutiveCorrect: 2, boxLevel: 2, lastPracticedAt: yesterday })
        ],
        taskMastery: [
          { userId: 'u_stu_a', taskId: 'T_G1', question_id: 'GQ_001', box_level: 3 },
          { userId: 'u_stu_b', taskId: 'T_G1', question_id: 'GQ_001', box_level: 3 }
        ],
        tasks: [],
        attempts: [
          { userId: 'u_stu_a', question_id: 'GQ_001', correct: true, practicedAt: today },
          { userId: 'u_stu_b', question_id: 'GQ_001', correct: true, practicedAt: today },
          { userId: 'u_admin', question_id: 'GQ_002', correct: true, practicedAt: today }
        ],
        pathState: {
          u_stu_a: { dailyGoal: 20, preferredCount: 5, unlockedUnits: ['NOUN_02'], completedSessions: 3 },
          u_stu_b: { dailyGoal: 20, preferredCount: 5, unlockedUnits: ['NOUN_02'], completedSessions: 2 },
          u_admin: { dailyGoal: 15, preferredCount: 10, unlockedUnits: ['NOUN_02'], completedSessions: 1 }
        }
      },
      // spell
      spell: {
        mastery: [
          buildMasteryRecord('u_stu_a', 'SP_001', { totalAttempts: 3, consecutiveCorrect: 3, boxLevel: 3, lastPracticedAt: yesterday }),
          buildMasteryRecord('u_stu_b', 'SP_001', { totalAttempts: 3, consecutiveCorrect: 3, boxLevel: 3, lastPracticedAt: yesterday }),
          buildMasteryRecord('u_admin', 'SP_002', { totalAttempts: 1, consecutiveCorrect: 1, boxLevel: 1, lastPracticedAt: yesterday })
        ],
        taskMastery: [],
        tasks: [],
        attempts: [
          { userId: 'u_stu_a', question_id: 'SP_001', correct: true, practicedAt: today },
          { userId: 'u_stu_b', question_id: 'SP_001', correct: true, practicedAt: today }
        ],
        pathState: {
          u_stu_a: { dailyGoal: 15, preferredCount: 10, unlockedUnits: ['U2'], completedSessions: 1 },
          u_stu_b: { dailyGoal: 15, preferredCount: 10, unlockedUnits: ['U2'], completedSessions: 1 },
          u_admin: { dailyGoal: 15, preferredCount: 10, unlockedUnits: ['U2'], completedSessions: 1 }
        }
      },
      // poetry
      poetry: {
        progress: [
          { userId: 'u_stu_a', poemId: 'p001', status: 'mastered', masteredAt: today },
          { userId: 'u_stu_b', poemId: 'p001', status: 'mastered', masteredAt: today }
        ],
        attempts: [
          { userId: 'u_stu_a', poemId: 'p001', correct: true, practicedAt: today },
          { userId: 'u_stu_b', poemId: 'p001', correct: true, practicedAt: today }
        ]
      },
      // shop
      shopItems: [
        {
          id: 'item_limited',
          name: '限量貼紙組',
          icon: '🎁',
          category: '獎品',
          description: '測試限量庫存',
          cost: 20,
          stock: 2,
          enabled: true,
          sortOrder: 1,
          createdAt: now,
          updatedAt: now,
          createdBy: 'u_admin'
        }
      ],
      shopRedemptions: [],
      shopPointsLedger: [
        // Student A: shizi +5, grammar +5 (GQ_001), spell +5, poetry +30 => 總計 45
        { id: 'L_a_shizi', userId: 'u_stu_a', type: 'mastery', toolId: 'shizi', rewardKey: 'u_stu_a:shizi:字', label: '掌握「字」', points: 5, createdAt: today },
        { id: 'L_a_grammar', userId: 'u_stu_a', type: 'mastery', toolId: 'grammar', rewardKey: 'u_stu_a:grammar:GQ_001', label: '掌握語法題「GQ_001」', points: 5, createdAt: yesterday },
        { id: 'L_a_spell', userId: 'u_stu_a', type: 'mastery', toolId: 'spell', rewardKey: 'u_stu_a:spell:SP_001', label: '掌握單詞「SP_001」', points: 5, createdAt: today },
        { id: 'L_a_poetry', userId: 'u_stu_a', type: 'mastery', toolId: 'poetry', rewardKey: 'u_stu_a:poetry:p001', label: '掌握古詩「p001」', points: 30, createdAt: today },
        // Student B: shizi +5, grammar +5, spell +5, poetry +30 => 總計 45
        { id: 'L_b_shizi', userId: 'u_stu_b', type: 'mastery', toolId: 'shizi', rewardKey: 'u_stu_b:shizi:文', label: '掌握「文」', points: 5, createdAt: today },
        { id: 'L_b_grammar', userId: 'u_stu_b', type: 'mastery', toolId: 'grammar', rewardKey: 'u_stu_b:grammar:GQ_001', label: '掌握語法題「GQ_001」', points: 5, createdAt: yesterday },
        { id: 'L_b_spell', userId: 'u_stu_b', type: 'mastery', toolId: 'spell', rewardKey: 'u_stu_b:spell:SP_001', label: '掌握單詞「SP_001」', points: 5, createdAt: today },
        { id: 'L_b_poetry', userId: 'u_stu_b', type: 'mastery', toolId: 'poetry', rewardKey: 'u_stu_b:poetry:p001', label: '掌握古詩「p001」', points: 30, createdAt: today }
      ],
      shopMeta: { seeded: true }
    };
  }

  before(async () => {
    dataFile = makeTempDataFile('admin-reset');
    fs.writeFileSync(dataFile, JSON.stringify(buildInitialFixture(), null, 2), 'utf8');
    const started = await startTestServer(dataFile);
    serverProc = started.child;
    baseUrl = started.baseUrl;

    adminToken = (await login(baseUrl, 'admin_s4', 'admin1234')).token;
    stuAToken = (await login(baseUrl, 'student_a', 'pass1234')).token;
    stuBToken = (await login(baseUrl, 'student_b', 'pass1234')).token;
  });

  after(async () => {
    await stopTestServer(serverProc);
    cleanupDataFile(dataFile);
  });

  it('權限與校驗：401 未登入、403 普通學生、404 用戶不存在、400 空範圍／未知 scope', async () => {
    // 401 未登入
    const unauth = await apiRequest(baseUrl, '/api/platform/admin/users/u_stu_a/reset', {
      method: 'POST',
      body: { scopes: ['grammar'] }
    });
    assert.equal(unauth.status, 401);

    // 403 普通學生
    const forbidden = await apiRequest(baseUrl, '/api/platform/admin/users/u_stu_a/reset', {
      method: 'POST',
      token: stuAToken,
      body: { scopes: ['grammar'] }
    });
    assert.equal(forbidden.status, 403);

    // 404 不存在用戶
    const notFound = await apiRequest(baseUrl, '/api/platform/admin/users/no_such_user/reset', {
      method: 'POST',
      token: adminToken,
      body: { scopes: ['grammar'] }
    });
    assert.equal(notFound.status, 404);

    // 400 空 scopes 且 clearShop: false
    const emptyRes = await apiRequest(baseUrl, '/api/platform/admin/users/u_stu_a/reset', {
      method: 'POST',
      token: adminToken,
      body: { scopes: [], clearShop: false }
    });
    assert.equal(emptyRes.status, 400);

    // 400 未知 scope
    const unknownRes = await apiRequest(baseUrl, '/api/platform/admin/users/u_stu_a/reset', {
      method: 'POST',
      token: adminToken,
      body: { scopes: ['unknown'] }
    });
    assert.equal(unknownRes.status, 400);

    // 400 all 混雜未知 scope
    const mixedUnknownRes = await apiRequest(baseUrl, '/api/platform/admin/users/u_stu_a/reset', {
      method: 'POST',
      token: adminToken,
      body: { scopes: ['all', 'invalid_tool'] }
    });
    assert.equal(mixedUnknownRes.status, 400);
  });

  it('單元驗證：createPoints.removeUserTool 同步清除記憶體中 rewardedKeys 允許同題再次給分', () => {
    const db = {
      shopPointsLedger: [
        {
          id: 'L1',
          userId: 'u_stu_a',
          type: 'mastery',
          toolId: 'grammar',
          rewardKey: 'u_stu_a:grammar:GQ_001',
          label: '掌握語法題',
          points: 5,
          createdAt: new Date().toISOString()
        }
      ],
      shopRedemptions: [],
      shopMeta: {}
    };
    const pts = createPoints({ db, saveData: async () => {}, rootDir: ROOT_DIR });

    // 未移除前重複給分應回 0
    const dup = pts.awardMastery({ userId: 'u_stu_a', toolId: 'grammar', itemKey: 'GQ_001', label: '重複' });
    assert.equal(dup.awarded, 0);

    // 移除 grammar 工具積分後，同題應可立即再給 +5
    const removed = pts.removeUserTool('u_stu_a', 'grammar');
    assert.equal(removed, 1);
    const reaward = pts.awardMastery({ userId: 'u_stu_a', toolId: 'grammar', itemKey: 'GQ_001', label: '重新掌握' });
    assert.equal(reaward.awarded, 5);
  });

  it('按工具精準清空 grammar（含積分）不影響其他工具與學生 B，且同題跨天重新掌握可再得 +5 分', async () => {
    const resetRes = await apiRequest(baseUrl, '/api/platform/admin/users/u_stu_a/reset', {
      method: 'POST',
      token: adminToken,
      body: { scopes: ['grammar'], resetToolPoints: true, clearShop: false }
    });
    assert.equal(resetRes.status, 200);
    assert.equal(resetRes.json.success, true);
    assert.deepEqual(resetRes.json.scopes, ['grammar']);
    assert.equal(resetRes.json.clearShop, false);
    assert.equal(resetRes.json.cleared.toolPointsRemoved, 1);
    assert.equal(resetRes.json.cleared.tools.grammar.masteryRemoved, 1);
    assert.equal(resetRes.json.cleared.tools.grammar.taskMasteryRemoved, 1);
    assert.equal(resetRes.json.cleared.tools.grammar.attemptsRemoved, 1);
    assert.equal(resetRes.json.cleared.tools.grammar.pathStateReset, true);

    // 學生 A 餘額由 45 -> 40（僅移除 grammar 的 +5，保留 shizi +5, spell +5, poetry +30）
    const ledgerA = await apiRequest(baseUrl, '/api/platform/shop/ledger', { token: stuAToken });
    assert.equal(ledgerA.status, 200);
    assert.equal(ledgerA.json.balance.availablePoints, 40);

    // 學生 B 餘額仍為 45，進度完全保留
    const ledgerB = await apiRequest(baseUrl, '/api/platform/shop/ledger', { token: stuBToken });
    assert.equal(ledgerB.status, 200);
    assert.equal(ledgerB.json.balance.availablePoints, 45);

    // 驗證磁碟資料：學生 A grammar 清空、其他工具保留；學生 B 全部保留
    const disk = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    assert.equal(disk.grammar.mastery.filter(r => r.userId === 'u_stu_a').length, 0);
    assert.equal(disk.grammar.taskMastery.filter(r => r.userId === 'u_stu_a').length, 0);
    assert.equal(disk.grammar.attempts.filter(r => r.userId === 'u_stu_a').length, 0);
    assert.equal(Object.prototype.hasOwnProperty.call(disk.grammar.pathState, 'u_stu_a'), false);
    assert.equal(disk.shopPointsLedger.some(e => e.rewardKey === 'u_stu_a:grammar:GQ_001'), false);

    assert.equal(disk.progress.filter(r => r.userId === 'u_stu_a').length, 1);
    assert.equal(disk.spell.mastery.filter(r => r.userId === 'u_stu_a').length, 1);
    assert.equal(disk.poetry.progress.filter(r => r.userId === 'u_stu_a').length, 1);

    assert.equal(disk.grammar.mastery.filter(r => r.userId === 'u_stu_b').length, 1);
    assert.equal(disk.progress.filter(r => r.userId === 'u_stu_b').length, 1);
    assert.equal(disk.spell.mastery.filter(r => r.userId === 'u_stu_b').length, 1);
    assert.equal(disk.poetry.progress.filter(r => r.userId === 'u_stu_b').length, 1);

    // 驗證學生 A 的 grammar path 已歸零
    const pathA = await apiRequest(baseUrl, '/api/grammar/path', { token: stuAToken });
    assert.equal(pathA.status, 200);
    const l1A = pathA.json.chapters.find(ch => ch.id === 'L1');
    assert.equal(l1A.attempted, 0);
    assert.equal(l1A.mastered, 0);

    // 模擬學生 A 重新練習 GQ_001 並於跨天達成掌握：
    // 先在「昨天」留下 box_level=2, consecutive_correct=2 的記錄，重啟伺服器後今日答對即觸發掌握與 +5 給分
    await stopTestServer(serverProc);
    const updatedDisk = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    updatedDisk.grammar.mastery.push(
      buildMasteryRecord('u_stu_a', 'GQ_001', {
        totalAttempts: 2,
        consecutiveCorrect: 2,
        boxLevel: 2,
        lastPracticedAt: hkNoonIso(-1),
        nextReviewDate: hkDateStr(0)
      })
    );
    fs.writeFileSync(dataFile, JSON.stringify(updatedDisk, null, 2), 'utf8');

    const restarted = await startTestServer(dataFile);
    serverProc = restarted.child;
    baseUrl = restarted.baseUrl;
    adminToken = (await login(baseUrl, 'admin_s4', 'admin1234')).token;
    stuAToken = (await login(baseUrl, 'student_a', 'pass1234')).token;
    stuBToken = (await login(baseUrl, 'student_b', 'pass1234')).token;

    const startRes = await apiRequest(baseUrl, '/api/grammar/path/start', {
      method: 'POST',
      token: stuAToken,
      body: { mode: 'unit', unitId: 'NOUN_01', count: 1 }
    });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.json.question.id, 'GQ_001');
    const correctOption = startRes.json.question.options.find(
      opt => opt.text === GRAMMAR_QUESTIONS.find(q => q.question_id === 'GQ_001').correct_option
    );
    assert.ok(correctOption, '找不到正確選項');

    const ansRes = await apiRequest(baseUrl, `/api/grammar/rounds/${startRes.json.roundId}/answer`, {
      method: 'POST',
      token: stuAToken,
      body: { optionId: correctOption.id, responseTime: 1000 }
    });
    assert.equal(ansRes.status, 200);
    assert.equal(ansRes.json.correct, true);
    assert.equal(ansRes.json.boxLevel, 3);
    assert.equal(ansRes.json.becameMastered, true);
    assert.equal(ansRes.json.pointsAwarded, 5, '清空 grammar 積分後重新掌握同題 GQ_001 應再次獲得 +5 分');

    const ledgerAAfter = await apiRequest(baseUrl, '/api/platform/shop/ledger', { token: stuAToken });
    assert.equal(ledgerAAfter.status, 200);
    assert.equal(ledgerAAfter.json.balance.availablePoints, 45);
  });

  it('清空全部工具與商城（scopes: ["all"], clearShop: true）會歸零可用積分、清空兌換紀錄並回補 pending 限量商品庫存', async () => {
    // 家長幫學生 A 加分 +10
    const adjustRes = await apiRequest(baseUrl, '/api/platform/shop/admin/adjust', {
      method: 'POST',
      token: adminToken,
      body: { userId: 'u_stu_a', points: 10, reason: '測試家長加分' }
    });
    assert.equal(adjustRes.status, 201);

    // 學生 A 兌換 1 份限量商品（stock: 2 -> 1，狀態 pending）
    const redeemRes = await apiRequest(baseUrl, '/api/platform/shop/redeem', {
      method: 'POST',
      token: stuAToken,
      body: { itemId: 'item_limited', note: '測試兌換' }
    });
    assert.equal(redeemRes.status, 201);
    assert.equal(redeemRes.json.redemption.status, 'pending');

    const beforeDisk = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    assert.equal(beforeDisk.shopItems.find(i => i.id === 'item_limited').stock, 1);

    // 管理員執行全清空 + 清空商城
    const resetRes = await apiRequest(baseUrl, '/api/platform/admin/users/u_stu_a/reset', {
      method: 'POST',
      token: adminToken,
      body: { scopes: ['all'], clearShop: true }
    });
    assert.equal(resetRes.status, 200);
    assert.equal(resetRes.json.success, true);
    assert.equal(resetRes.json.clearShop, true);
    assert.equal(resetRes.json.scopes.length, 8);
    assert.equal(resetRes.json.cleared.shopRedemptionsRemoved, 1);
    assert.equal(resetRes.json.cleared.shopStockRestored, 1);

    // 驗證學生 A 餘額歸 0、兌換紀錄清空
    const summaryA = await apiRequest(baseUrl, '/api/platform/shop/summary', { token: stuAToken });
    assert.equal(summaryA.status, 200);
    assert.equal(summaryA.json.balance.availablePoints, 0);
    assert.equal(summaryA.json.myRedemptions.length, 0);
    assert.equal(summaryA.json.items.find(i => i.id === 'item_limited').stock, 2, 'pending 限量商品庫存應自動回補 1 -> 2');

    // 驗證 8 個工具進度全清空（以磁碟確認）
    const afterDisk = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    assert.equal(afterDisk.progress.filter(r => r.userId === 'u_stu_a').length, 0);
    assert.equal(afterDisk.attempts.filter(r => r.userId === 'u_stu_a').length, 0);
    assert.equal(Object.keys(afterDisk.assignments.find(a => a.id === 'asg_a').done).length, 0);
    for (const toolKey of ['grammar', 'spell', 'idiom', 'sentence', 'math', 'gk']) {
      const tool = afterDisk[toolKey];
      if (!tool) continue;
      assert.equal((tool.mastery || []).filter(r => r.userId === 'u_stu_a').length, 0);
      assert.equal((tool.taskMastery || []).filter(r => r.userId === 'u_stu_a').length, 0);
      assert.equal((tool.attempts || []).filter(r => r.userId === 'u_stu_a').length, 0);
      assert.equal(Object.prototype.hasOwnProperty.call(tool.pathState || {}, 'u_stu_a'), false);
    }
    assert.equal(afterDisk.poetry.progress.filter(r => r.userId === 'u_stu_a').length, 0);
    assert.equal(afterDisk.poetry.attempts.filter(r => r.userId === 'u_stu_a').length, 0);
    assert.equal(afterDisk.shopPointsLedger.filter(e => e.userId === 'u_stu_a').length, 0);
    assert.equal(afterDisk.shopRedemptions.filter(r => r.userId === 'u_stu_a').length, 0);

    // 學生 B 仍不受影響
    const ledgerB = await apiRequest(baseUrl, '/api/platform/shop/ledger', { token: stuBToken });
    assert.equal(ledgerB.status, 200);
    assert.equal(ledgerB.json.balance.availablePoints, 45);
  });

  it('允許管理員清空自己的測試進度（scopes: ["grammar", "spell"]）', async () => {
    const res = await apiRequest(baseUrl, '/api/platform/admin/users/u_admin/reset', {
      method: 'POST',
      token: adminToken,
      body: { scopes: ['grammar', 'spell'] }
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
    assert.equal(res.json.userId, 'u_admin');
    assert.deepEqual(res.json.scopes, ['grammar', 'spell']);
    assert.equal(res.json.cleared.tools.grammar.masteryRemoved, 1);
    assert.equal(res.json.cleared.tools.grammar.pathStateReset, true);
    assert.equal(res.json.cleared.tools.spell.masteryRemoved, 1);
    assert.equal(res.json.cleared.tools.spell.pathStateReset, true);

    const disk = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    assert.equal(disk.grammar.mastery.filter(r => r.userId === 'u_admin').length, 0);
    assert.equal(disk.spell.mastery.filter(r => r.userId === 'u_admin').length, 0);
  });
});
