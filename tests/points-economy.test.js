'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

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

function hkIso(offsetDays = 0, time = '04:00:00.000Z') {
  return `${hkDateStr(offsetDays)}T${time}`;
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function makeTempDataFile(label) {
  return path.join(TMP_DIR, `shizi-economy-test-${label}-${process.pid}-${Date.now()}.json`);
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
      }, 3000);
      child.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
      child.kill('SIGTERM');
    });
  }

  return { port, baseUrl, child, stop };
}

function createClient(baseUrl) {
  let cookieHeader = '';

  function captureCookie(res) {
    const setCookies = typeof res.headers.getSetCookie === 'function'
      ? res.headers.getSetCookie()
      : (res.headers.get('set-cookie') ? [res.headers.get('set-cookie')] : []);
    for (const raw of setCookies) {
      const pair = raw.split(';')[0];
      const eqIdx = pair.indexOf('=');
      if (eqIdx === -1) continue;
      const name = pair.slice(0, eqIdx).trim();
      const value = pair.slice(eqIdx + 1).trim();
      if (name === 'session') {
        cookieHeader = value ? `session=${value}` : '';
      }
    }
  }

  async function request(method, urlPath, { body, headers } = {}) {
    const reqHeaders = { ...(headers || {}) };
    if (cookieHeader) {
      reqHeaders.Cookie = cookieHeader;
    }
    let payload;
    if (body !== undefined) {
      payload = JSON.stringify(body);
      reqHeaders['Content-Type'] = 'application/json';
    }
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers: reqHeaders,
      body: payload
    });
    captureCookie(res);
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, headers: res.headers, text, json };
  }

  return {
    request,
    get: (p) => request('GET', p),
    post: (p, body) => request('POST', p, { body: body === undefined ? {} : body }),
    put: (p, body) => request('PUT', p, { body: body === undefined ? {} : body }),
    del: (p) => request('DELETE', p),
    clearCookie: () => { cookieHeader = ''; }
  };
}

function readPoems() {
  const bundle = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'tools', 'poetry', 'poems.json'), 'utf8'));
  return Array.isArray(bundle.poems) ? bundle.poems : [];
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

async function waitForDataFile(filePath, predicate, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const data = readJson(filePath);
      if (predicate(data)) return data;
    } catch {
      // retry while file is being written
    }
    await new Promise(resolve => setTimeout(resolve, 40));
  }
  return readJson(filePath);
}

describe('US-5 Legacy Mastery Migration & Idempotency', () => {
  const dataFile = makeTempDataFile('us5-migration');
  let srv;
  const poems = readPoems();
  const poemNotMastered = poems[0];
  const poemMastered = poems[1];

  before(() => {
    const yesterday = hkDateStr(-1);
    const twoDaysAgo = hkDateStr(-2);
    const yesterdayIso = hkIso(-1);
    const twoDaysAgoIso = hkIso(-2);

    const legacyData = {
      users: [
        {
          id: 101,
          username: 'legacykid',
          password: hashPassword('password123'),
          nickname: '舊資料小明',
          role: 'user',
          createdAt: twoDaysAgoIso
        }
      ],
      progress: [
        {
          id: 1,
          userId: 101,
          char: '一',
          attempts: 1,
          totalTime: 1000,
          avgTime: 1000,
          bestTime: 1000,
          lastPracticed: yesterdayIso
          // Only 1 correct attempt -> must NOT be migrated
        },
        {
          id: 2,
          userId: 101,
          char: '二',
          attempts: 3,
          totalTime: 3000,
          avgTime: 1000,
          bestTime: 900,
          lastPracticed: yesterdayIso
          // 3 correct attempts across 2 days -> MUST award +5
        }
      ],
      attempts: [
        { id: 1, userId: 101, char: '一', correct: 1, responseTime: 1000, practicedAt: yesterdayIso },
        { id: 2, userId: 101, char: '二', correct: 1, responseTime: 1000, practicedAt: twoDaysAgoIso },
        { id: 3, userId: 101, char: '二', correct: 1, responseTime: 1100, practicedAt: twoDaysAgoIso },
        { id: 4, userId: 101, char: '二', correct: 1, responseTime: 900, practicedAt: yesterdayIso }
      ],
      chars: [],
      assignments: [],
      grammar: {
        seedVersion: 1,
        seededAt: twoDaysAgoIso,
        nodes: [],
        questions: [
          { question_id: 'G_M3', node_id: 'N1', stem: 'She ____ a book.', correct_option: 'reads', distractors: ['read', 'reading'], status: true },
          { question_id: 'G_M2', node_id: 'N1', stem: 'He ____ to school.', correct_option: 'goes', distractors: ['go', 'going'], status: true }
        ],
        tasks: [],
        mastery: [
          { userId: 101, question_id: 'G_M3', box_level: 3, consecutive_correct: 3, total_attempts: 3, total_wrong: 0, last_practiced_at: yesterdayIso, mastered_at: yesterdayIso },
          { userId: 101, question_id: 'G_M2', box_level: 2, consecutive_correct: 2, total_attempts: 2, total_wrong: 0, last_practiced_at: yesterdayIso, mastered_at: null }
        ],
        taskMastery: [],
        attempts: []
      },
      poetry: {
        progress: [
          {
            userId: 101,
            poemId: poemNotMastered.id,
            steps: { read: true, understand: true, order: true, fill: true, recite: true, dictation: false },
            bestDictation: 0,
            dictationAttempts: 0,
            errors: [],
            lastPracticedAt: yesterdayIso,
            masteredAt: null
          },
          {
            userId: 101,
            poemId: poemMastered.id,
            steps: { read: true, understand: true, order: true, fill: true, recite: true, dictation: true },
            bestDictation: 100,
            dictationAttempts: 1,
            errors: [],
            lastPracticedAt: yesterdayIso,
            masteredAt: yesterdayIso
          }
        ],
        attempts: [],
        customPoems: [],
        tasks: []
      },
      config: { aiToken: '' }
      // Intentionally omit shopPointsLedger and shopMeta
    };
    writeJson(dataFile, legacyData);
    assert.ok(yesterday && twoDaysAgo);
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(dataFile);
  });

  it('migrates only truly mastered legacy items (5 + 5 + 30 = 40) and stays idempotent across restarts', async () => {
    srv = await startTestServer(dataFile);
    await waitForDataFile(dataFile, (d) => Boolean(d.shopMeta && d.shopMeta.ledgerMigratedAt));

    const student = createClient(srv.baseUrl);
    const login = await student.post('/api/login', { username: 'legacykid', password: 'password123' });
    assert.equal(login.status, 200);

    const summary = await student.get('/api/platform/shop/summary');
    assert.equal(summary.status, 200);
    assert.equal(summary.json.balance.availablePoints, 40);
    assert.equal(summary.json.balance.masteryPoints, 40);
    assert.equal(summary.json.balance.earnedPoints, 40);

    const ledger = await student.get('/api/platform/shop/ledger?kind=all');
    assert.equal(ledger.status, 200);
    assert.equal(ledger.json.transactions.length, 3);
    const byTool = new Map(ledger.json.transactions.map(tx => [tx.toolId, tx.points]));
    assert.equal(byTool.get('shizi'), 5);
    assert.equal(byTool.get('grammar'), 5);
    assert.equal(byTool.get('poetry'), 30);

    // Restart server against the exact same dataFile to verify idempotency
    await srv.stop();
    srv = await startTestServer(dataFile);

    const studentAfter = createClient(srv.baseUrl);
    const loginAfter = await studentAfter.post('/api/login', { username: 'legacykid', password: 'password123' });
    assert.equal(loginAfter.status, 200);

    const summaryAfter = await studentAfter.get('/api/platform/shop/summary');
    assert.equal(summaryAfter.status, 200);
    assert.equal(summaryAfter.json.balance.availablePoints, 40);

    const ledgerAfter = await studentAfter.get('/api/platform/shop/ledger?kind=all');
    assert.equal(ledgerAfter.status, 200);
    assert.equal(ledgerAfter.json.transactions.length, 3);
  });
});

describe('US-6 Shizi Anti-Farming & Cross-Day True Mastery', () => {
  const dataFile = makeTempDataFile('us6-shizi');
  let srv;
  let student;
  let studentUser;

  before(async () => {
    srv = await startTestServer(dataFile);
    const admin = createClient(srv.baseUrl);
    student = createClient(srv.baseUrl);
    await admin.post('/api/register', { username: 'us6admin', password: 'password123' });
    const reg = await student.post('/api/register', { username: 'us6kid', password: 'password123' });
    assert.equal(reg.status, 201);
    studentUser = reg.json;
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(dataFile);
  });

  it('awards 0 points for repeated same-day correct answers on the same char', async () => {
    for (let i = 1; i <= 4; i += 1) {
      const res = await student.post('/api/progress', { char: '字', responseTime: 1000, correct: true });
      assert.equal(res.status, 200);
      assert.equal(res.json.pointsAwarded, 0, `Attempt ${i} same day must award 0`);
      assert.equal(res.json.mastered, false);
    }

    const summary = await student.get('/api/platform/shop/summary');
    assert.equal(summary.status, 200);
    assert.equal(summary.json.balance.availablePoints, 0);
  });

  it('awards +5 once when reaching 3 correct answers across 2 HK days, then 0 on repeats', async () => {
    await srv.stop();

    const yesterday = hkDateStr(-1);
    const yesterdayIso = hkIso(-1);
    const db = readJson(dataFile);
    db.progress = db.progress || [];
    db.attempts = db.attempts || [];
    db.progress.push({
      id: 9001,
      userId: studentUser.id,
      char: '木',
      charId: null,
      attempts: 2,
      totalTime: 2000,
      avgTime: 1000,
      bestTime: 1000,
      correctCount: 2,
      correctDays: [yesterday],
      masteredAt: null,
      lastPracticed: yesterdayIso
    });
    db.attempts.push(
      { id: 9001, userId: studentUser.id, char: '木', charId: null, responseTime: 1000, correct: 1, practicedAt: yesterdayIso },
      { id: 9002, userId: studentUser.id, char: '木', charId: null, responseTime: 1000, correct: 1, practicedAt: yesterdayIso }
    );
    writeJson(dataFile, db);

    srv = await startTestServer(dataFile);
    student = createClient(srv.baseUrl);
    const login = await student.post('/api/login', { username: 'us6kid', password: 'password123' });
    assert.equal(login.status, 200);

    const masteryRes = await student.post('/api/progress', { char: '木', responseTime: 900, correct: true });
    assert.equal(masteryRes.status, 200);
    assert.equal(masteryRes.json.mastered, true);
    assert.equal(masteryRes.json.pointsAwarded, 5);

    const summary = await student.get('/api/platform/shop/summary');
    assert.equal(summary.status, 200);
    assert.equal(summary.json.balance.availablePoints, 5);

    const repeatRes = await student.post('/api/progress', { char: '木', responseTime: 800, correct: true });
    assert.equal(repeatRes.status, 200);
    assert.equal(repeatRes.json.pointsAwarded, 0);

    const summaryAfter = await student.get('/api/platform/shop/summary');
    assert.equal(summaryAfter.json.balance.availablePoints, 5);
  });
});

describe('US-7 Poetry Anti-Farming & Full Mastery +30', () => {
  const dataFile = makeTempDataFile('us7-poetry');
  const poem = readPoems()[0];
  let srv;
  let student;

  before(async () => {
    srv = await startTestServer(dataFile);
    const admin = createClient(srv.baseUrl);
    student = createClient(srv.baseUrl);
    await admin.post('/api/register', { username: 'us7admin', password: 'password123' });
    const reg = await student.post('/api/register', { username: 'us7kid', password: 'password123' });
    assert.equal(reg.status, 201);
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(dataFile);
  });

  it('awards 0 for the first 5 steps and failing dictation, +30 once on passing full dictation', async () => {
    const firstFiveSteps = ['read', 'understand', 'order', 'fill', 'recite'];
    for (const step of firstFiveSteps) {
      const res = await student.post('/api/poetry/progress', { poemId: poem.id, step });
      assert.equal(res.status, 200, `Step ${step} failed`);
      assert.equal(res.json.pointsAwarded, 0, `Step ${step} must award 0`);
      assert.equal(res.json.mastered, false, `Step ${step} must not master poem`);
    }

    const balAfterSteps = await student.get('/api/platform/shop/summary');
    assert.equal(balAfterSteps.json.balance.availablePoints, 0);

    // Wrong dictation (< 80%)
    const wrongLines = poem.lines.map(() => '錯');
    const failDict = await student.post('/api/poetry/dictation', { poemId: poem.id, lines: wrongLines });
    assert.equal(failDict.status, 200);
    assert.equal(failDict.json.passed, false);
    assert.equal(failDict.json.mastered, false);
    assert.equal(failDict.json.pointsAwarded, 0);

    const balAfterFail = await student.get('/api/platform/shop/summary');
    assert.equal(balAfterFail.json.balance.availablePoints, 0);

    // Correct full dictation (100% >= 80%)
    const correctLines = poem.lines.map(line => line.text);
    const passDict = await student.post('/api/poetry/dictation', { poemId: poem.id, lines: correctLines });
    assert.equal(passDict.status, 200);
    assert.equal(passDict.json.passed, true);
    assert.equal(passDict.json.mastered, true);
    assert.equal(passDict.json.pointsAwarded, 30);

    const balAfterPass = await student.get('/api/platform/shop/summary');
    assert.equal(balAfterPass.json.balance.availablePoints, 30);

    // Repeat correct dictation -> 0 points (idempotent)
    const repeatDict = await student.post('/api/poetry/dictation', { poemId: poem.id, lines: correctLines });
    assert.equal(repeatDict.status, 200);
    assert.equal(repeatDict.json.pointsAwarded, 0);

    const balAfterRepeat = await student.get('/api/platform/shop/summary');
    assert.equal(balAfterRepeat.json.balance.availablePoints, 30);
  });
});

describe('US-8 Drill Tools (grammar & math) First Mastery +5, Wrong Answer No Deduct, Re-Master No Double Award', () => {
  function buildAnswerBody(questionPayload, targetQuestion, answerField, wantCorrect) {
    const correctText = String(targetQuestion[answerField]);
    if (Array.isArray(questionPayload.options) && questionPayload.options.length > 0) {
      const opt = wantCorrect
        ? questionPayload.options.find(o => String(o.text) === correctText)
        : questionPayload.options.find(o => String(o.text) !== correctText);
      assert.ok(opt, `Expected ${wantCorrect ? 'correct' : 'wrong'} option`);
      return { optionId: opt.id, responseTime: 1000 };
    }
    if (targetQuestion.type === 'input') {
      const num = Number(correctText);
      const wrongVal = Number.isFinite(num) ? String(num + 99999) : `${correctText}_wrong`;
      return { value: wantCorrect ? correctText : wrongVal, responseTime: 1000 };
    }
    throw new Error(`Unsupported question type: ${targetQuestion.type}`);
  }

  for (const toolCfg of [
    { key: 'grammar', answerField: 'correct_option' },
    { key: 'math', answerField: 'answer' }
  ]) {
    it(`${toolCfg.key}: awards +5 on first mastery, does not deduct on wrong answer, does not double-award on re-mastery`, async () => {
      const dataFile = makeTempDataFile(`us8-${toolCfg.key}`);
      let srv = null;
      try {
        srv = await startTestServer(dataFile);
        const admin = createClient(srv.baseUrl);
        const student = createClient(srv.baseUrl);

        await admin.post('/api/register', { username: `u8a_${toolCfg.key}`, password: 'password123' });
        const regStudent = await student.post('/api/register', { username: `u8s_${toolCfg.key}`, password: 'password123' });
        assert.equal(regStudent.status, 201);
        const studentId = regStudent.json.id;

        const qRes = await admin.get(`/api/${toolCfg.key}/questions`);
        assert.equal(qRes.status, 200);
        const questions = Array.isArray(qRes.json) ? qRes.json : (qRes.json.questions || []);
        const targetQuestion = questions.find(q =>
          q.status !== false &&
          (toolCfg.key === 'grammar' || q.type === 'input' || q.type === 'choice') &&
          q[toolCfg.answerField] !== undefined &&
          q[toolCfg.answerField] !== ''
        );
        assert.ok(targetQuestion, `Expected at least one active question for ${toolCfg.key}`);
        const qId = targetQuestion.question_id;

        // Create task1 first so we can pre-seed both global mastery and taskMastery for task1
        const task1Res = await admin.post(`/api/${toolCfg.key}/tasks`, {
          task_name: 'US8 Mastery 1',
          question_ids: [qId],
          userIds: [studentId],
          batch_size: 1,
          pass_streak: 3
        });
        assert.equal(task1Res.status, 201);
        const task1Id = task1Res.json.tasks[0].task_id;

        // Phase 1: Pre-seed yesterday consecutive_correct=2, box_level=2 in both mastery and taskMastery
        await srv.stop();
        const yesterdayIso = hkIso(-1);
        const tenDaysAgoIso = hkIso(-10);
        let db = readJson(dataFile);
        db[toolCfg.key].mastery = [
          {
            userId: studentId,
            question_id: qId,
            box_level: 2,
            consecutive_correct: 2,
            total_attempts: 2,
            total_wrong: 0,
            last_practiced_at: yesterdayIso,
            mastered_at: null
          }
        ];
        db[toolCfg.key].taskMastery = [
          {
            userId: studentId,
            task_id: task1Id,
            question_id: qId,
            box_level: 2,
            consecutive_correct: 2,
            total_attempts: 2,
            total_wrong: 0,
            last_practiced_at: yesterdayIso,
            mastered_at: null
          }
        ];
        writeJson(dataFile, db);

        srv = await startTestServer(dataFile);
        const student1 = createClient(srv.baseUrl);
        await student1.post('/api/login', { username: `u8s_${toolCfg.key}`, password: 'password123' });

        const start1 = await student1.post(`/api/${toolCfg.key}/tasks/${task1Id}/start`, {});
        assert.equal(start1.status, 200);
        const body1 = buildAnswerBody(start1.json.question, targetQuestion, toolCfg.answerField, true);

        const ans1 = await student1.post(`/api/${toolCfg.key}/rounds/${start1.json.roundId}/answer`, body1);
        assert.equal(ans1.status, 200);
        assert.equal(ans1.json.correct, true);
        assert.equal(ans1.json.becameMastered, true);
        assert.equal(ans1.json.pointsAwarded, 5);

        const next1 = await student1.post(`/api/${toolCfg.key}/rounds/${start1.json.roundId}/next`, {});
        assert.equal(next1.status, 200);
        assert.equal(next1.json.done, true);
        assert.equal(next1.json.summary.pointsAwarded, 5);

        const bal1 = await student1.get('/api/platform/shop/summary');
        assert.equal(bal1.json.balance.availablePoints, 5);

        // Phase 2: Archive task1 & backdate mastery so we can answer WRONG in another round
        await srv.stop();
        db = readJson(dataFile);
        const t1 = db[toolCfg.key].tasks.find(t => String(t.task_id) === String(task1Id));
        if (t1) t1.is_archived = true;
        const m1 = db[toolCfg.key].mastery.find(m => String(m.userId) === String(studentId) && String(m.question_id) === String(qId));
        m1.mastered_at = tenDaysAgoIso;
        m1.last_practiced_at = yesterdayIso;
        writeJson(dataFile, db);

        srv = await startTestServer(dataFile);
        const admin2 = createClient(srv.baseUrl);
        const student2 = createClient(srv.baseUrl);
        await admin2.post('/api/login', { username: `u8a_${toolCfg.key}`, password: 'password123' });
        await student2.post('/api/login', { username: `u8s_${toolCfg.key}`, password: 'password123' });

        const task2Res = await admin2.post(`/api/${toolCfg.key}/tasks`, {
          task_name: 'US8 Wrong Round',
          question_ids: [qId],
          userIds: [studentId],
          batch_size: 1,
          pass_streak: 3
        });
        assert.equal(task2Res.status, 201);
        const task2Id = task2Res.json.tasks[0].task_id;

        const start2 = await student2.post(`/api/${toolCfg.key}/tasks/${task2Id}/start`, {});
        assert.equal(start2.status, 200);
        const body2 = buildAnswerBody(start2.json.question, targetQuestion, toolCfg.answerField, false);

        const ans2 = await student2.post(`/api/${toolCfg.key}/rounds/${start2.json.roundId}/answer`, body2);
        assert.equal(ans2.status, 200);
        assert.equal(ans2.json.correct, false);
        assert.equal(ans2.json.pointsAwarded, 0);

        const bal2 = await student2.get('/api/platform/shop/summary');
        assert.equal(bal2.json.balance.availablePoints, 5, 'Wrong answer must never deduct shop points');

        // Confirm global box_level dropped back to 0
        const dbAfterWrong = readJson(dataFile);
        const mAfterWrong = dbAfterWrong[toolCfg.key].mastery.find(m => String(m.userId) === String(studentId) && String(m.question_id) === String(qId));
        assert.equal(mAfterWrong.box_level, 0);

        // Phase 3: Create task3, bring both mastery & taskMastery back to box_level=2 (yesterday),
        // answer right to hit box_level=3 again -> pointsAwarded MUST be 0
        await srv.stop();
        db = readJson(dataFile);
        const t2 = db[toolCfg.key].tasks.find(t => String(t.task_id) === String(task2Id));
        if (t2) t2.is_archived = true;
        const m3 = db[toolCfg.key].mastery.find(m => String(m.userId) === String(studentId) && String(m.question_id) === String(qId));
        m3.box_level = 2;
        m3.consecutive_correct = 2;
        m3.last_practiced_at = yesterdayIso;
        m3.mastered_at = null;
        writeJson(dataFile, db);

        srv = await startTestServer(dataFile);
        const admin3 = createClient(srv.baseUrl);
        await admin3.post('/api/login', { username: `u8a_${toolCfg.key}`, password: 'password123' });

        const task3Res = await admin3.post(`/api/${toolCfg.key}/tasks`, {
          task_name: 'US8 Re-Master Round',
          question_ids: [qId],
          userIds: [studentId],
          batch_size: 1,
          pass_streak: 3
        });
        assert.equal(task3Res.status, 201);
        const task3Id = task3Res.json.tasks[0].task_id;

        await srv.stop();
        db = readJson(dataFile);
        db[toolCfg.key].taskMastery.push({
          userId: studentId,
          task_id: task3Id,
          question_id: qId,
          box_level: 2,
          consecutive_correct: 2,
          total_attempts: 2,
          total_wrong: 0,
          last_practiced_at: yesterdayIso,
          mastered_at: null
        });
        writeJson(dataFile, db);

        srv = await startTestServer(dataFile);
        const student3 = createClient(srv.baseUrl);
        await student3.post('/api/login', { username: `u8s_${toolCfg.key}`, password: 'password123' });

        const start3 = await student3.post(`/api/${toolCfg.key}/tasks/${task3Id}/start`, {});
        assert.equal(start3.status, 200);
        const body3 = buildAnswerBody(start3.json.question, targetQuestion, toolCfg.answerField, true);

        const ans3 = await student3.post(`/api/${toolCfg.key}/rounds/${start3.json.roundId}/answer`, body3);
        assert.equal(ans3.status, 200);
        assert.equal(ans3.json.correct, true);
        assert.equal(ans3.json.becameMastered, true);
        assert.equal(ans3.json.pointsAwarded, 0, 'Re-mastering must never double-award points');

        const dbAfterRemaster = readJson(dataFile);
        const mAfterRemaster = dbAfterRemaster[toolCfg.key].mastery.find(m => String(m.userId) === String(studentId) && String(m.question_id) === String(qId));
        assert.equal(mAfterRemaster.box_level, 3);

        const bal3 = await student3.get('/api/platform/shop/summary');
        assert.equal(bal3.json.balance.availablePoints, 5);
      } finally {
        if (srv) await srv.stop();
        cleanupDataFile(dataFile);
      }
    });
  }
});

describe('US-10 Ledger Filtering & Cross-Role Access Control', () => {
  const dataFile = makeTempDataFile('us10-ledger');
  let srv;
  let admin;
  let kidA;
  let kidB;
  let kidAUser;

  before(async () => {
    srv = await startTestServer(dataFile);
    admin = createClient(srv.baseUrl);
    kidA = createClient(srv.baseUrl);
    kidB = createClient(srv.baseUrl);

    await admin.post('/api/register', { username: 'us10admin', password: 'password123' });
    const regA = await kidA.post('/api/register', { username: 'us10kida', password: 'password123' });
    await kidB.post('/api/register', { username: 'us10kidb', password: 'password123' });
    kidAUser = regA.json;

    // Seed cross-day shizi mastery (+5 earn)
    await srv.stop();
    const yesterday = hkDateStr(-1);
    const yesterdayIso = hkIso(-1);
    const db = readJson(dataFile);
    db.progress.push({
      id: 7001,
      userId: kidAUser.id,
      char: '水',
      attempts: 2,
      totalTime: 2000,
      avgTime: 1000,
      bestTime: 1000,
      correctCount: 2,
      correctDays: [yesterday],
      masteredAt: null,
      lastPracticed: yesterdayIso
    });
    writeJson(dataFile, db);

    srv = await startTestServer(dataFile);
    admin = createClient(srv.baseUrl);
    kidA = createClient(srv.baseUrl);
    kidB = createClient(srv.baseUrl);
    await admin.post('/api/login', { username: 'us10admin', password: 'password123' });
    await kidA.post('/api/login', { username: 'us10kida', password: 'password123' });
    await kidB.post('/api/login', { username: 'us10kidb', password: 'password123' });

    // 1. Earn (+5)
    const earnRes = await kidA.post('/api/progress', { char: '水', responseTime: 1000, correct: true });
    assert.equal(earnRes.status, 200);
    assert.equal(earnRes.json.pointsAwarded, 5);

    // 2. Adjust (+20)
    const adjRes = await admin.post('/api/platform/shop/admin/adjust', {
      userId: kidAUser.id,
      points: 20,
      reason: '幫忙做家務'
    });
    assert.equal(adjRes.status, 201);

    // 3. Create 10-point item, redeem (-10), cancel (+10 refund), redeem again (-10)
    const itemRes = await admin.post('/api/platform/shop/admin/items', {
      name: '流水測試商品',
      cost: 10,
      stock: 5
    });
    assert.equal(itemRes.status, 201);
    const itemId = itemRes.json.item.id;

    const r1 = await kidA.post('/api/platform/shop/redeem', { itemId, note: '第一次兌換' });
    assert.equal(r1.status, 201);
    const c1 = await kidA.post(`/api/platform/shop/redemptions/${r1.json.redemption.id}/cancel`, {});
    assert.equal(c1.status, 200);
    const r2 = await kidA.post('/api/platform/shop/redeem', { itemId, note: '第二次兌換' });
    assert.equal(r2.status, 201);
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(dataFile);
  });

  it('filters ledger cleanly by kind=all|earn|spend|adjust with exact signed values', async () => {
    const allRes = await kidA.get('/api/platform/shop/ledger?kind=all');
    assert.equal(allRes.status, 200);
    assert.equal(allRes.json.balance.availablePoints, 15); // 5 + 20 - 10 + 10 - 10
    assert.equal(allRes.json.transactions.length, 5);

    const earnRes = await kidA.get('/api/platform/shop/ledger?kind=earn');
    assert.equal(earnRes.status, 200);
    assert.equal(earnRes.json.transactions.length, 1);
    assert.equal(earnRes.json.transactions[0].type, 'mastery');
    assert.equal(earnRes.json.transactions[0].points, 5);

    const adjustRes = await kidA.get('/api/platform/shop/ledger?kind=adjust');
    assert.equal(adjustRes.status, 200);
    assert.equal(adjustRes.json.transactions.length, 1);
    assert.equal(adjustRes.json.transactions[0].type, 'adjust');
    assert.equal(adjustRes.json.transactions[0].points, 20);

    const spendRes = await kidA.get('/api/platform/shop/ledger?kind=spend');
    assert.equal(spendRes.status, 200);
    assert.equal(spendRes.json.transactions.length, 3);
    const spendPoints = spendRes.json.transactions.map(t => t.points).sort((a, b) => a - b);
    assert.deepEqual(spendPoints, [-10, -10, 10]);
  });

  it('enforces cross-role permissions on ledger endpoint', async () => {
    const adminView = await admin.get(`/api/platform/shop/ledger?userId=${kidAUser.id}`);
    assert.equal(adminView.status, 200);
    assert.equal(String(adminView.json.userId), String(kidAUser.id));

    const crossStudent = await kidB.get(`/api/platform/shop/ledger?userId=${kidAUser.id}`);
    assert.equal(crossStudent.status, 403);

    const missingUser = await admin.get('/api/platform/shop/ledger?userId=999999');
    assert.equal(missingUser.status, 404);
  });
});

describe('US-11 Admin Manual Points Adjustment & Over-Deduction Protection', () => {
  const dataFile = makeTempDataFile('us11-adjust');
  let srv;
  let admin;
  let student;
  let anon;
  let studentUser;

  before(async () => {
    srv = await startTestServer(dataFile);
    admin = createClient(srv.baseUrl);
    student = createClient(srv.baseUrl);
    anon = createClient(srv.baseUrl);

    await admin.post('/api/register', { username: 'us11admin', password: 'password123' });
    const reg = await student.post('/api/register', { username: 'us11kid', password: 'password123' });
    assert.equal(reg.status, 201);
    studentUser = reg.json;
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(dataFile);
  });

  it('supports valid +20/-10 adjustments and blocks over-deduction', async () => {
    const addRes = await admin.post('/api/platform/shop/admin/adjust', {
      userId: studentUser.id,
      points: 20,
      reason: '積極溫習獎勵'
    });
    assert.equal(addRes.status, 201);
    assert.equal(addRes.json.balance.availablePoints, 20);
    assert.equal(addRes.json.entry.points, 20);
    assert.equal(addRes.json.entry.type, 'adjust');

    const subRes = await admin.post('/api/platform/shop/admin/adjust', {
      userId: studentUser.id,
      points: -10,
      reason: '未按時完成閱讀'
    });
    assert.equal(subRes.status, 201);
    assert.equal(subRes.json.balance.availablePoints, 10);

    const overSubRes = await admin.post('/api/platform/shop/admin/adjust', {
      userId: studentUser.id,
      points: -11,
      reason: '超扣測試'
    });
    assert.equal(overSubRes.status, 400);

    const summary = await student.get('/api/platform/shop/summary');
    assert.equal(summary.json.balance.availablePoints, 10);

    const ledger = await student.get('/api/platform/shop/ledger?kind=adjust');
    assert.equal(ledger.status, 200);
    assert.equal(ledger.json.transactions.length, 2);
  });

  it('validates invalid amounts, reasons, missing users, and auth', async () => {
    const badPayloads = [
      { userId: studentUser.id, points: 0, reason: '零分測試' },
      { userId: studentUser.id, points: 1.5, reason: '小數測試' },
      { userId: studentUser.id, points: '10', reason: '字串測試' },
      { userId: studentUser.id, points: 100001, reason: '超大加分' },
      { userId: studentUser.id, points: -100001, reason: '超大扣分' },
      { userId: studentUser.id, points: 5, reason: '' },
      { userId: studentUser.id, points: 5, reason: '   ' },
      { userId: studentUser.id, points: 5, reason: '長'.repeat(121) }
    ];

    for (const payload of badPayloads) {
      const res = await admin.post('/api/platform/shop/admin/adjust', payload);
      assert.equal(res.status, 400, `Expected 400 for payload: ${JSON.stringify(payload)}`);
    }

    const notFound = await admin.post('/api/platform/shop/admin/adjust', {
      userId: 999999,
      points: 10,
      reason: '不存在用戶'
    });
    assert.equal(notFound.status, 404);

    const forbidden = await student.post('/api/platform/shop/admin/adjust', {
      userId: studentUser.id,
      points: 10,
      reason: '學生自我加分'
    });
    assert.equal(forbidden.status, 403);

    const unauth = await anon.post('/api/platform/shop/admin/adjust', {
      userId: studentUser.id,
      points: 10,
      reason: '未登入加分'
    });
    assert.equal(unauth.status, 401);
  });
});
