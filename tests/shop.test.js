'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');
const SERVER_ENTRY = path.join(ROOT_DIR, 'server.js');
const TMP_DIR = '/tmp';

function makeTempDataFile(label) {
  return path.join(TMP_DIR, `shizi-shop-test-${label}-${process.pid}-${Date.now()}.json`);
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

  async function request(method, urlPath, { body, rawBody, headers } = {}) {
    const reqHeaders = { ...(headers || {}) };
    if (cookieHeader) {
      reqHeaders.Cookie = cookieHeader;
    }
    let payload;
    if (rawBody !== undefined) {
      payload = rawBody;
      if (!reqHeaders['Content-Type']) {
        reqHeaders['Content-Type'] = 'application/json';
      }
    } else if (body !== undefined) {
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
    rawPost: (p, rawBody) => request('POST', p, { rawBody }),
    clearCookie: () => { cookieHeader = ''; }
  };
}

describe('Rewards Shop Backward Compatibility', () => {
  const legacyFile = makeTempDataFile('legacy');
  let srv;

  before(async () => {
    const legacyData = {
      users: [],
      progress: [],
      attempts: [],
      chars: [],
      assignments: [],
      config: { aiToken: '' }
      // Intentionally omit shopItems and shopRedemptions
    };
    fs.writeFileSync(legacyFile, JSON.stringify(legacyData, null, 2), 'utf8');
    srv = await startTestServer(legacyFile);
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(legacyFile);
  });

  it('starts cleanly with legacy shizi.json missing shop fields and supports querying/creating items', async () => {
    const admin = createClient(srv.baseUrl);
    const reg = await admin.post('/api/register', { username: 'legacyadmin', password: 'password123' });
    assert.equal(reg.status, 201);
    assert.equal(reg.json.role, 'admin');

    const summary = await admin.get('/api/platform/shop/summary');
    assert.equal(summary.status, 200);
    assert.deepEqual(summary.json.items, []);
    assert.deepEqual(summary.json.myRedemptions, []);
    assert.ok(Array.isArray(summary.json.categories));
    assert.equal(summary.json.adminPendingCount, 0);

    const created = await admin.post('/api/platform/shop/admin/items', {
      name: 'Legacy Test Item',
      category: '特權',
      cost: 10
    });
    assert.equal(created.status, 201);
    assert.equal(created.json.item.name, 'Legacy Test Item');

    const summaryAfter = await admin.get('/api/platform/shop/summary');
    assert.equal(summaryAfter.status, 200);
    assert.equal(summaryAfter.json.items.length, 1);
  });
});

describe('Rewards Shop Full Integration Suite', () => {
  const dataFile = makeTempDataFile('main');
  let srv;
  let admin;
  let kidA;
  let kidB;
  let anon;
  let kidAUser;
  let kidBUser;
  let adminUser;

  before(async () => {
    srv = await startTestServer(dataFile);
    admin = createClient(srv.baseUrl);
    kidA = createClient(srv.baseUrl);
    kidB = createClient(srv.baseUrl);
    anon = createClient(srv.baseUrl);

    // First registered user becomes admin
    const regAdmin = await admin.post('/api/register', { username: 'shopadmin', password: 'password123' });
    assert.equal(regAdmin.status, 201);
    assert.equal(regAdmin.json.role, 'admin');
    adminUser = regAdmin.json;

    const regA = await kidA.post('/api/register', { username: 'kida', password: 'password123' });
    assert.equal(regA.status, 201);
    assert.equal(regA.json.role, 'user');
    kidAUser = regA.json;

    const regB = await kidB.post('/api/register', { username: 'kidb', password: 'password123' });
    assert.equal(regB.status, 201);
    assert.equal(regB.json.role, 'user');
    kidBUser = regB.json;

    // Sprint 2: Single-day POST /api/progress gives 0 shop points (anti-farming)
    // kidA: 40 distinct chars (ranking combined=40, shop pointsAwarded=0)
    // kidB: 25 distinct chars (ranking combined=25, shop pointsAwarded=0)
    const charsA = '一二三四五六七八九十甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥春夏秋冬東西南北';
    for (const ch of charsA) {
      const res = await kidA.post('/api/progress', { char: ch, responseTime: 1000, correct: true });
      assert.equal(res.status, 200);
      assert.equal(res.json.pointsAwarded, 0);
    }
    const charsB = '日月火水木金土風雲雨雪電雷霜露霧山川河流湖海林森草';
    for (const ch of charsB) {
      const res = await kidB.post('/api/progress', { char: ch, responseTime: 1200, correct: true });
      assert.equal(res.status, 200);
      assert.equal(res.json.pointsAwarded, 0);
    }

    // Grant initial shop points via admin adjust API
    const grantA = await admin.post('/api/platform/shop/admin/adjust', {
      userId: kidAUser.id,
      points: 40,
      reason: '測試初始化積分 A'
    });
    assert.equal(grantA.status, 201);
    assert.equal(grantA.json.balance.availablePoints, 40);

    const grantB = await admin.post('/api/platform/shop/admin/adjust', {
      userId: kidBUser.id,
      points: 25,
      reason: '測試初始化積分 B'
    });
    assert.equal(grantB.status, 201);
    assert.equal(grantB.json.balance.availablePoints, 25);
  });

  after(async () => {
    if (srv) await srv.stop();
    cleanupDataFile(dataFile);
  });

  it('rejects all unauthenticated requests to /api/platform/shop/* with 401', async () => {
    const endpoints = [
      ['GET', '/api/platform/shop/summary'],
      ['GET', '/api/platform/shop/ledger'],
      ['POST', '/api/platform/shop/redeem'],
      ['POST', '/api/platform/shop/redemptions/1/cancel'],
      ['GET', '/api/platform/shop/admin/items'],
      ['POST', '/api/platform/shop/admin/items'],
      ['POST', '/api/platform/shop/admin/items/seed'],
      ['PUT', '/api/platform/shop/admin/items/1'],
      ['DELETE', '/api/platform/shop/admin/items/1'],
      ['GET', '/api/platform/shop/admin/redemptions'],
      ['POST', '/api/platform/shop/admin/redemptions/1/fulfill'],
      ['POST', '/api/platform/shop/admin/adjust']
    ];
    for (const [method, urlPath] of endpoints) {
      const res = await anon.request(method, urlPath, method === 'GET' || method === 'DELETE' ? {} : { body: {} });
      assert.equal(res.status, 401, `Expected 401 for unauthenticated ${method} ${urlPath}`);
    }
  });

  it('enforces 403 for regular students on all /api/platform/shop/admin/* endpoints', async () => {
    const adminEndpoints = [
      ['GET', '/api/platform/shop/admin/items'],
      ['POST', '/api/platform/shop/admin/items'],
      ['POST', '/api/platform/shop/admin/items/seed'],
      ['PUT', '/api/platform/shop/admin/items/1'],
      ['DELETE', '/api/platform/shop/admin/items/1'],
      ['GET', '/api/platform/shop/admin/redemptions'],
      ['POST', '/api/platform/shop/admin/redemptions/1/fulfill'],
      ['POST', '/api/platform/shop/admin/adjust']
    ];
    for (const [method, urlPath] of adminEndpoints) {
      const res = await kidA.request(method, urlPath, method === 'GET' || method === 'DELETE' ? {} : { body: {} });
      assert.equal(res.status, 403, `Expected 403 for student ${method} ${urlPath}`);
    }

    // Student cannot inspect another student's ledger
    const crossLedger = await kidA.get(`/api/platform/shop/ledger?userId=${kidBUser.id}`);
    assert.equal(crossLedger.status, 403);
  });

  it('hides adminPendingCount from regular student summary, exposes it to admin, and returns Sprint 2 rules', async () => {
    const expectedRules = {
      masteryQuestionPoints: 5,
      masteryCharPoints: 5,
      masteryPoemPoints: 30,
      shiziMinCorrect: 3,
      shiziMinDays: 2
    };

    const studentSummary = await kidA.get('/api/platform/shop/summary');
    assert.equal(studentSummary.status, 200);
    assert.equal('adminPendingCount' in studentSummary.json, false);
    assert.deepEqual(studentSummary.json.rules, expectedRules);

    const adminSummary = await admin.get('/api/platform/shop/summary');
    assert.equal(adminSummary.status, 200);
    assert.equal(typeof adminSummary.json.adminPendingCount, 'number');
    assert.deepEqual(adminSummary.json.rules, expectedRules);
  });

  it('seeds 6 example items once with Sprint 2 tiered pricing and avoids duplicates on subsequent seed calls', async () => {
    const first = await admin.post('/api/platform/shop/admin/items/seed');
    assert.equal(first.status, 201);
    assert.equal(first.json.added, 6);
    assert.equal(first.json.items.length, 6);
    assert.deepEqual(
      first.json.items.map(i => i.cost),
      [80, 100, 160, 320, 400, 650]
    );

    const second = await admin.post('/api/platform/shop/admin/items/seed');
    assert.equal(second.status, 201);
    assert.equal(second.json.added, 0);
    assert.equal(second.json.items.length, 6);
  });

  it('supports admin item CRUD, partial updates, and enabled toggle', async () => {
    const createRes = await admin.post('/api/platform/shop/admin/items', {
      name: '貼紙包',
      icon: '⭐',
      category: '玩具',
      description: '獎勵貼紙',
      cost: 12,
      stock: 5,
      enabled: true,
      sortOrder: 1
    });
    assert.equal(createRes.status, 201);
    const itemId = createRes.json.item.id;
    assert.equal(createRes.json.item.name, '貼紙包');
    assert.equal(createRes.json.item.cost, 12);
    assert.equal(createRes.json.item.stock, 5);

    // Partial update: cost & enabled
    const updateRes = await admin.put(`/api/platform/shop/admin/items/${itemId}`, {
      cost: 15,
      enabled: false
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.json.item.name, '貼紙包');
    assert.equal(updateRes.json.item.cost, 15);
    assert.equal(updateRes.json.item.enabled, false);

    // Disabled item must not appear in student summary
    const studentSummary = await kidA.get('/api/platform/shop/summary');
    assert.equal(studentSummary.status, 200);
    assert.equal(studentSummary.json.items.some(i => i.id === itemId), false);

    // Re-enable and verify visible
    const reEnable = await admin.put(`/api/platform/shop/admin/items/${itemId}`, { enabled: true });
    assert.equal(reEnable.status, 200);
    assert.equal(reEnable.json.item.enabled, true);

    const listRes = await admin.get('/api/platform/shop/admin/items');
    assert.equal(listRes.status, 200);
    assert.ok(listRes.json.some(i => i.id === itemId));

    // Delete item
    const delRes = await admin.del(`/api/platform/shop/admin/items/${itemId}`);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.json.success, true);

    // Non-existent update/delete -> 404
    const updateMissing = await admin.put('/api/platform/shop/admin/items/999999', { cost: 10 });
    assert.equal(updateMissing.status, 404);
    const delMissing = await admin.del('/api/platform/shop/admin/items/999999');
    assert.equal(delMissing.status, 404);
  });

  it('validates item boundary and security rules (400 on invalid inputs)', async () => {
    const invalidPayloads = [
      { name: '', cost: 10 },
      { name: '   ', cost: 10 },
      { name: '字'.repeat(41), cost: 10 },
      { name: '非法分類商品', category: '不存在分類', cost: 10 },
      { name: '負數積分', cost: -5 },
      { name: '零積分', cost: 0 },
      { name: '小數積分', cost: 10.5 },
      { name: '字串積分', cost: '10' },
      { name: '負數庫存', cost: 10, stock: -1 },
      { name: '小數庫存', cost: 10, stock: 1.5 },
      { name: 'XSS圖示', cost: 10, icon: 'javascript:alert(1)' },
      { name: 'Protocol-relative圖示', cost: 10, icon: '//evil.com/x.png' },
      { name: 'VBScript圖示', cost: 10, icon: 'vbscript:msgbox(1)' }
    ];

    for (const payload of invalidPayloads) {
      const res = await admin.post('/api/platform/shop/admin/items', payload);
      assert.equal(res.status, 400, `Expected 400 for payload: ${JSON.stringify(payload)}`);
    }

    // Invalid JSON body -> 400
    const badJson = await admin.rawPost('/api/platform/shop/admin/items', '{not-valid-json');
    assert.equal(badJson.status, 400);

    // Non-object JSON body -> 400
    const arrayJson = await admin.rawPost('/api/platform/shop/admin/items', '[]');
    assert.equal(arrayJson.status, 400);

    // Valid https icon URL is accepted and then cleaned up
    const okHttps = await admin.post('/api/platform/shop/admin/items', {
      name: '合法圖片商品',
      icon: 'https://example.com/reward.png',
      cost: 10
    });
    assert.equal(okHttps.status, 201);
    await admin.del(`/api/platform/shop/admin/items/${okHttps.json.item.id}`);
  });

  it('AC-1: redeeming deducts availablePoints while keeping ranking combined score & rank unchanged', async () => {
    // Create a 10-point item
    const itemRes = await admin.post('/api/platform/shop/admin/items', {
      name: 'AC1 測試商品',
      icon: '🎯',
      category: '特權',
      cost: 10,
      stock: null
    });
    assert.equal(itemRes.status, 201);
    const itemId = itemRes.json.item.id;

    const rankBefore = await kidA.get('/api/platform/ranking');
    assert.equal(rankBefore.status, 200);
    const kidARankIdxBefore = rankBefore.json.findIndex(r => String(r.userId) === String(kidAUser.id));
    const kidACombinedBefore = rankBefore.json[kidARankIdxBefore].combined;
    assert.equal(kidACombinedBefore, 40);

    const summaryBefore = await kidA.get('/api/platform/shop/summary');
    assert.equal(summaryBefore.status, 200);
    assert.equal(summaryBefore.json.balance.earnedPoints, 40);
    assert.equal(summaryBefore.json.balance.spentPoints, 0);
    assert.equal(summaryBefore.json.balance.availablePoints, 40);

    const redeemRes = await kidA.post('/api/platform/shop/redeem', { itemId, note: '我要兌換！' });
    assert.equal(redeemRes.status, 201);
    assert.equal(redeemRes.json.redemption.status, 'pending');
    assert.equal(redeemRes.json.balance.earnedPoints, 40);
    assert.equal(redeemRes.json.balance.spentPoints, 10);
    assert.equal(redeemRes.json.balance.availablePoints, 30);

    const rankAfter = await kidA.get('/api/platform/ranking');
    assert.equal(rankAfter.status, 200);
    const kidARankIdxAfter = rankAfter.json.findIndex(r => String(r.userId) === String(kidAUser.id));
    const kidACombinedAfter = rankAfter.json[kidARankIdxAfter].combined;
    assert.equal(kidARankIdxAfter, kidARankIdxBefore);
    assert.equal(kidACombinedAfter, kidACombinedBefore);

    const summaryAfter = await kidA.get('/api/platform/shop/summary');
    assert.equal(summaryAfter.status, 200);
    assert.equal(summaryAfter.json.balance.earnedPoints, 40);
    assert.equal(summaryAfter.json.balance.spentPoints, 10);
    assert.equal(summaryAfter.json.balance.availablePoints, 30);
    assert.equal(summaryAfter.json.balance.earnedPoints - summaryAfter.json.balance.spentPoints, summaryAfter.json.balance.availablePoints);

    // Cross-user cancellation denied (kidB cannot cancel kidA's order)
    const crossCancel = await kidB.post(`/api/platform/shop/redemptions/${redeemRes.json.redemption.id}/cancel`, {});
    assert.equal(crossCancel.status, 403);

    // Clean up: cancel order to restore kidA's full balance for subsequent tests
    const cancelRes = await kidA.post(`/api/platform/shop/redemptions/${redeemRes.json.redemption.id}/cancel`, {});
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.json.balance.availablePoints, 40);

    await admin.del(`/api/platform/shop/admin/items/${itemId}`);
  });

  it('AC-3: validates redeem constraints and prevents overselling on concurrent stock=1 redemptions', async () => {
    const expensiveItem = await admin.post('/api/platform/shop/admin/items', {
      name: '超貴商品',
      cost: 1000,
      stock: 5
    });
    const disabledItem = await admin.post('/api/platform/shop/admin/items', {
      name: '下架商品',
      cost: 5,
      stock: 5,
      enabled: false
    });
    const limitedItem = await admin.post('/api/platform/shop/admin/items', {
      name: '限量唯一商品',
      icon: '💎',
      category: '玩具',
      cost: 5,
      stock: 1,
      enabled: true
    });

    // Insufficient points -> 400
    const lowPts = await kidA.post('/api/platform/shop/redeem', { itemId: expensiveItem.json.item.id });
    assert.equal(lowPts.status, 400);

    // Disabled item -> 400
    const offShelf = await kidA.post('/api/platform/shop/redeem', { itemId: disabledItem.json.item.id });
    assert.equal(offShelf.status, 400);

    // Non-existent item -> 404
    const notFound = await kidA.post('/api/platform/shop/redeem', { itemId: 999999 });
    assert.equal(notFound.status, 404);

    // Overlong note -> 400
    const longNote = await kidA.post('/api/platform/shop/redeem', {
      itemId: limitedItem.json.item.id,
      note: '備'.repeat(121)
    });
    assert.equal(longNote.status, 400);

    // Concurrent redemption on stock=1: exactly one 201, one 400
    const [r1, r2] = await Promise.all([
      kidA.post('/api/platform/shop/redeem', { itemId: limitedItem.json.item.id, note: '搶1' }),
      kidB.post('/api/platform/shop/redeem', { itemId: limitedItem.json.item.id, note: '搶2' })
    ]);
    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 400], `Expected [201, 400] for concurrent stock=1, got ${JSON.stringify(statuses)}`);

    const adminItems = await admin.get('/api/platform/shop/admin/items');
    const updatedLimited = adminItems.json.find(i => i.id === limitedItem.json.item.id);
    assert.equal(updatedLimited.stock, 0);

    // Clean up winner's order and test items
    const winner = r1.status === 201 ? { client: kidA, id: r1.json.redemption.id } : { client: kidB, id: r2.json.redemption.id };
    const rollback = await winner.client.post(`/api/platform/shop/redemptions/${winner.id}/cancel`, {});
    assert.equal(rollback.status, 200);
    assert.equal(rollback.json.redemption.status, 'cancelled');

    const adminItemsAfter = await admin.get('/api/platform/shop/admin/items');
    assert.equal(adminItemsAfter.json.find(i => i.id === limitedItem.json.item.id).stock, 1);

    await admin.del(`/api/platform/shop/admin/items/${expensiveItem.json.item.id}`);
    await admin.del(`/api/platform/shop/admin/items/${disabledItem.json.item.id}`);
    await admin.del(`/api/platform/shop/admin/items/${limitedItem.json.item.id}`);
  });

  it('AC-4: handles cancel rollback, admin filtering, fulfill lifecycle, item deletion snapshot, and user deletion cleanup', async () => {
    const itemRes = await admin.post('/api/platform/shop/admin/items', {
      name: '快照測試商品',
      icon: '🎈',
      category: '活動',
      cost: 8,
      stock: 3
    });
    assert.equal(itemRes.status, 201);
    const itemId = itemRes.json.item.id;

    // 1. Student cancels own pending order -> rollback points & stock, duplicate cancel -> 400
    const order1 = await kidA.post('/api/platform/shop/redeem', { itemId, note: '取消測試' });
    assert.equal(order1.status, 201);
    const order1Id = order1.json.redemption.id;

    const cancel1 = await kidA.post(`/api/platform/shop/redemptions/${order1Id}/cancel`, {});
    assert.equal(cancel1.status, 200);
    assert.equal(cancel1.json.redemption.status, 'cancelled');
    assert.equal(cancel1.json.balance.availablePoints, 40);

    const cancel1Again = await kidA.post(`/api/platform/shop/redemptions/${order1Id}/cancel`, {});
    assert.equal(cancel1Again.status, 400);

    const itemsAfterCancel = await admin.get('/api/platform/shop/admin/items');
    assert.equal(itemsAfterCancel.json.find(i => i.id === itemId).stock, 3);

    // 2. Admin fulfills pending order -> cannot fulfill again or cancel afterwards
    const order2 = await kidA.post('/api/platform/shop/redeem', { itemId, note: '核銷測試' });
    assert.equal(order2.status, 201);
    const order2Id = order2.json.redemption.id;

    // 3. Another pending order to test admin cancel with handleNote
    const order3 = await kidB.post('/api/platform/shop/redeem', { itemId, note: '管理員取消測試' });
    assert.equal(order3.status, 201);
    const order3Id = order3.json.redemption.id;

    // Admin filter query before processing
    const pendingList = await admin.get('/api/platform/shop/admin/redemptions?status=pending');
    assert.equal(pendingList.status, 200);
    assert.equal(pendingList.json.pendingCount, 2);
    assert.equal(pendingList.json.redemptions.length, 2);
    assert.ok(Array.isArray(pendingList.json.balances));
    assert.ok(pendingList.json.balances.some(b => String(b.id) === String(kidAUser.id)));

    const kidAList = await admin.get(`/api/platform/shop/admin/redemptions?userId=${kidAUser.id}`);
    assert.equal(kidAList.status, 200);
    assert.ok(kidAList.json.redemptions.every(r => String(r.userId) === String(kidAUser.id)));

    // Fulfill order2
    const fulfillRes = await admin.post(`/api/platform/shop/admin/redemptions/${order2Id}/fulfill`, {
      handleNote: '已交付獎勵'
    });
    assert.equal(fulfillRes.status, 200);
    assert.equal(fulfillRes.json.redemption.status, 'fulfilled');
    assert.equal(fulfillRes.json.redemption.handleNote, '已交付獎勵');

    const fulfillAgain = await admin.post(`/api/platform/shop/admin/redemptions/${order2Id}/fulfill`, {});
    assert.equal(fulfillAgain.status, 400);
    const cancelFulfilled = await admin.post(`/api/platform/shop/redemptions/${order2Id}/cancel`, {});
    assert.equal(cancelFulfilled.status, 400);

    // Admin cancels order3 -> refunds kidB points & stock
    const adminCancelRes = await admin.post(`/api/platform/shop/redemptions/${order3Id}/cancel`, {
      handleNote: '今日暫停兌換'
    });
    assert.equal(adminCancelRes.status, 200);
    assert.equal(adminCancelRes.json.redemption.status, 'cancelled');
    assert.equal(adminCancelRes.json.redemption.handleNote, '今日暫停兌換');
    assert.equal(adminCancelRes.json.balance.availablePoints, 25);

    const itemsAfterOrder3 = await admin.get('/api/platform/shop/admin/items');
    assert.equal(itemsAfterOrder3.json.find(i => i.id === itemId).stock, 2); // 3 - 1 fulfilled = 2

    // Verify status filter for fulfilled & cancelled
    const fulfilledList = await admin.get('/api/platform/shop/admin/redemptions?status=fulfilled');
    assert.equal(fulfilledList.status, 200);
    assert.ok(fulfilledList.json.redemptions.some(r => r.id === order2Id));
    assert.ok(fulfilledList.json.redemptions.every(r => r.status === 'fulfilled'));

    const cancelledList = await admin.get('/api/platform/shop/admin/redemptions?status=cancelled');
    assert.equal(cancelledList.status, 200);
    assert.ok(cancelledList.json.redemptions.some(r => r.id === order1Id));
    assert.ok(cancelledList.json.redemptions.some(r => r.id === order3Id));

    // Delete item -> historical redemption keeps snapshot fields intact
    const delItemRes = await admin.del(`/api/platform/shop/admin/items/${itemId}`);
    assert.equal(delItemRes.status, 200);

    const afterDelList = await admin.get(`/api/platform/shop/admin/redemptions?userId=${kidAUser.id}`);
    const snap = afterDelList.json.redemptions.find(r => r.id === order2Id);
    assert.ok(snap);
    assert.equal(snap.itemName, '快照測試商品');
    assert.equal(snap.itemIcon, '🎈');
    assert.equal(snap.itemCategory, '活動');
    assert.equal(snap.cost, 8);

    // Delete user kidB -> cleans up kidB's shopRedemptions and shopPointsLedger
    const delUserRes = await admin.del(`/api/admin/user/${kidBUser.id}`);
    assert.equal(delUserRes.status, 200);

    const allRedemptionsAfterUserDel = await admin.get('/api/platform/shop/admin/redemptions');
    assert.equal(allRedemptionsAfterUserDel.status, 200);
    assert.equal(
      allRedemptionsAfterUserDel.json.redemptions.some(r => String(r.userId) === String(kidBUser.id)),
      false
    );

    const persistedAfterUserDel = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    assert.ok(Array.isArray(persistedAfterUserDel.shopPointsLedger));
    assert.equal(
      persistedAfterUserDel.shopPointsLedger.some(e => String(e.userId) === String(kidBUser.id)),
      false,
      'Expected kidB entries to be removed from shopPointsLedger'
    );
    assert.ok(
      persistedAfterUserDel.shopPointsLedger.some(e => String(e.userId) === String(kidAUser.id)),
      'Expected kidA entries to remain in shopPointsLedger'
    );

    // Confirm admin still exists and kidA's records remain intact
    assert.ok(
      allRedemptionsAfterUserDel.json.redemptions.some(r => String(r.userId) === String(kidAUser.id))
    );
    assert.ok(adminUser.id);
  });
});
