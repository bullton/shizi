const http = require('http');
const fs = require('fs');
const path = require('path');

const { sendFile, jsonResponse, parseBody, mimeTypes } = require('./core/http');
const { createStore } = require('./core/store');
const { createAuth, PUBLIC_API } = require('./core/auth');
const { readTools } = require('./core/tools');
const { buildRanking } = require('./core/ranking');
const { listUsers } = require('./core/delegation');
const { createShop } = require('./core/shop');
const { createPoints } = require('./core/points');

const rootDir = path.join(__dirname, '..');
const legacyDataFile = path.join(rootDir, 'shizi-data.json');
const dataFile = process.env.SHIZI_DATA_FILE || path.join(rootDir, 'data', 'shizi.json');

if (!process.env.SHIZI_DATA_FILE) {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  if (!fs.existsSync(dataFile) && fs.existsSync(legacyDataFile)) {
    fs.copyFileSync(legacyDataFile, dataFile);
    console.log('[shizi] 已由 shizi-data.json 建立 data/shizi.json');
  }
}

const store = createStore(dataFile, {
  users: [],
  progress: [],
  attempts: [],
  chars: [],
  assignments: [],
  shopItems: [],
  shopRedemptions: [],
  shopPointsLedger: [],
  shopMeta: {},
  config: { aiToken: '' }
});

const auth = createAuth({ db: store.data, saveData: store.save });
const points = createPoints({ db: store.data, saveData: store.save, rootDir });
const toolModules = loadToolModules();
const shop = createShop({
  rootDir,
  db: store.data,
  saveData: store.save,
  toolModules,
  points
});

const poetryTool = toolModules.get('poetry');
points.migrateLegacyMastery({
  rootDir,
  getPoemTitle: poetryTool && typeof poetryTool.getPoemTitle === 'function'
    ? poetryTool.getPoemTitle
    : null
}).catch(error => console.warn('[points] 舊掌握紀錄遷移失敗：' + error.message));

function loadToolModules() {
  const toolsDir = path.join(__dirname, 'tools');
  const modules = new Map();
  for (const file of fs.readdirSync(toolsDir)) {
    if (!file.endsWith('.js') || file.startsWith('.')) continue;
    const mod = require(path.join(toolsDir, file));
    if (!mod || !mod.id || typeof mod.create !== 'function') continue;
    modules.set(mod.id, mod.create({
      rootDir,
      toolDir: path.join(rootDir, 'tools', mod.id),
      db: store.data,
      saveData: store.save,
      dataExists: store.exists,
      auth,
      points
    }));
  }
  return modules;
}

function toolForPath(pathname) {
  const match = pathname.match(/^\/api\/([a-z0-9-]+)(?:\/|$)/);
  if (match && toolModules.has(match[1])) {
    return { id: match[1], handler: toolModules.get(match[1]) };
  }
  return { id: 'shizi', handler: toolModules.get('shizi') };
}

function stripToolPrefix(parsedUrl, id) {
  const prefix = '/api/' + id;
  if (parsedUrl.pathname.indexOf(prefix) !== 0) return parsedUrl;
  return {
    ...parsedUrl,
    pathname: '/api' + parsedUrl.pathname.slice(prefix.length)
  };
}

const staticExt = new Set([
  '.html', '.js', '.css', '.png', '.jpg', '.jpeg', '.gif', '.svg',
  '.webp', '.ico', '.woff', '.woff2', '.ttf', '.mp3'
]);

function requestUrl(req) {
  const parsed = new URL(req.url, 'http://localhost');
  return {
    pathname: parsed.pathname,
    query: Object.fromEntries(parsed.searchParams.entries())
  };
}

function serveStatic(req, res, parsedUrl) {
  const pathname = parsedUrl.pathname;

  if (pathname === '/index.html') {
    res.writeHead(302, { Location: '/tools/shizi/' });
    res.end();
    return;
  }

  if (pathname === '/tools/quiz' || pathname === '/tools/quiz/' || pathname.startsWith('/tools/quiz/')) {
    res.writeHead(302, { Location: '/tools/gk/' });
    res.end();
    return;
  }

  if (pathname !== '/' && !pathname.endsWith('/')) {
    const possibleDir = path.resolve(path.join(rootDir, pathname));
    if (possibleDir.startsWith(rootDir + path.sep) && fs.existsSync(possibleDir) && fs.statSync(possibleDir).isDirectory()) {
      res.writeHead(302, { Location: pathname + '/' });
      res.end();
      return;
    }
  }

  const manifestMatch = pathname.match(/^\/tools\/([a-z0-9-]+)\/tool\.json$/);
  if (manifestMatch && req.method === 'GET') {
    sendFile(res, path.join(rootDir, 'tools', manifestMatch[1], 'tool.json'), null, req);
    return;
  }

  const audioManifestMatch = pathname.match(/^\/tools\/([a-z0-9-]+)\/audio\/manifest\.json$/);
  if (audioManifestMatch && req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-cache');
    sendFile(res, path.join(rootDir, 'tools', audioManifestMatch[1], 'audio', 'manifest.json'), 'application/json; charset=utf-8', req);
    return;
  }

  let requestPath = pathname === '/' ? 'hub/index.html' : pathname;
  if (requestPath.endsWith('/')) requestPath += 'index.html';

  const filePath = path.resolve(path.join(rootDir, requestPath));
  const hidden = filePath.split(path.sep).some(segment => segment.startsWith('.'));
  const ext = path.extname(filePath).toLowerCase();
  if (!filePath.startsWith(rootDir + path.sep) || hidden || !staticExt.has(ext)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  if (ext === '.mp3') res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  sendFile(res, filePath, mimeTypes[ext], req);
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = requestUrl(req);
  const pathname = parsedUrl.pathname;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (pathname === '/api/platform/tools' && req.method === 'GET') {
    jsonResponse(res, 200, readTools(rootDir));
    return;
  }

  if (pathname.startsWith('/api/')) {
    if (PUBLIC_API.has(pathname)) {
      const handled = await auth.handleAuthAPI(req, res, pathname, req.method);
      if (!handled) jsonResponse(res, 404, { error: 'API Not Found' });
      return;
    }

    const user = auth.requireAuth(req);
    if (!user) {
      jsonResponse(res, 401, { error: '請先登入' });
      return;
    }

    if (pathname === '/api/platform/users' && req.method === 'GET') {
      if (user.role !== 'admin') {
        jsonResponse(res, 403, { error: '需要管理員權限' });
        return;
      }
      jsonResponse(res, 200, listUsers(store.data));
      return;
    }

    const adminResetMatch = pathname.match(/^\/api\/platform\/admin\/users\/([^/]+)\/reset$/);
    if (adminResetMatch && req.method === 'POST') {
      if (user.role !== 'admin') {
        jsonResponse(res, 403, { error: '需要管理員權限' });
        return;
      }
      let idStr;
      try {
        idStr = decodeURIComponent(adminResetMatch[1]);
      } catch {
        jsonResponse(res, 400, { error: '無效的用戶 ID' });
        return;
      }
      const db = store.data;
      const targetUser = (Array.isArray(db.users) ? db.users : []).find(u => String(u.id) === idStr);
      if (!targetUser) {
        jsonResponse(res, 404, { error: '用戶不存在' });
        return;
      }

      let body;
      try {
        body = await parseBody(req);
      } catch {
        jsonResponse(res, 400, { error: '無效的請求' });
        return;
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        jsonResponse(res, 400, { error: '無效的請求' });
        return;
      }

      const ALL_RESET_SCOPES = ['shizi', 'grammar', 'spell', 'idiom', 'sentence', 'math', 'gk', 'poetry'];
      const ALLOWED_RESET_SCOPES = new Set(ALL_RESET_SCOPES);
      const DRILL_RESET_SCOPES = new Set(['grammar', 'spell', 'idiom', 'sentence', 'math', 'gk']);

      const rawScopes = body.scopes === undefined ? [] : body.scopes;
      if (!Array.isArray(rawScopes)) {
        jsonResponse(res, 400, { error: '包含不支援的清空項目' });
        return;
      }

      let resolvedScopes;
      if (rawScopes.includes('all')) {
        if (rawScopes.some(s => s !== 'all' && (typeof s !== 'string' || !ALLOWED_RESET_SCOPES.has(s)))) {
          jsonResponse(res, 400, { error: '包含不支援的清空項目' });
          return;
        }
        resolvedScopes = ALL_RESET_SCOPES.slice();
      } else {
        if (rawScopes.some(s => typeof s !== 'string' || !ALLOWED_RESET_SCOPES.has(s))) {
          jsonResponse(res, 400, { error: '包含不支援的清空項目' });
          return;
        }
        resolvedScopes = Array.from(new Set(rawScopes));
      }

      const clearShop = body.clearShop === true;
      if (resolvedScopes.length === 0 && !clearShop) {
        jsonResponse(res, 400, { error: '請至少選擇一項要清空的進度' });
        return;
      }

      const targetKey = String(targetUser.id);
      const cleared = {
        tools: {},
        toolPointsRemoved: 0,
        shopLedgerRemoved: 0,
        shopRedemptionsRemoved: 0,
        shopStockRestored: 0
      };

      for (const scope of resolvedScopes) {
        if (scope === 'shizi') {
          const progressList = Array.isArray(db.progress) ? db.progress : [];
          const attemptsList = Array.isArray(db.attempts) ? db.attempts : [];
          const beforeProgress = progressList.length;
          const beforeAttempts = attemptsList.length;
          db.progress = progressList.filter(p => !p || String(p.userId) !== targetKey);
          db.attempts = attemptsList.filter(a => !a || String(a.userId) !== targetKey);
          let assignmentsReset = 0;
          if (Array.isArray(db.assignments)) {
            for (const a of db.assignments) {
              if (a && String(a.userId) === targetKey) {
                if (a.done && Object.keys(a.done).length > 0) assignmentsReset += 1;
                a.done = {};
              }
            }
          }
          cleared.tools.shizi = {
            progressRemoved: beforeProgress - db.progress.length,
            attemptsRemoved: beforeAttempts - db.attempts.length,
            assignmentsReset
          };
        } else if (DRILL_RESET_SCOPES.has(scope)) {
          const toolData = db[scope];
          if (toolData && typeof toolData === 'object') {
            const masteryList = Array.isArray(toolData.mastery) ? toolData.mastery : [];
            const taskMasteryList = Array.isArray(toolData.taskMastery) ? toolData.taskMastery : [];
            const attemptsList = Array.isArray(toolData.attempts) ? toolData.attempts : [];
            const beforeMastery = masteryList.length;
            const beforeTaskMastery = taskMasteryList.length;
            const beforeAttempts = attemptsList.length;
            toolData.mastery = masteryList.filter(r => !r || String(r.userId) !== targetKey);
            toolData.taskMastery = taskMasteryList.filter(r => !r || String(r.userId) !== targetKey);
            toolData.attempts = attemptsList.filter(a => !a || String(a.userId) !== targetKey);
            let pathStateReset = false;
            if (
              toolData.pathState &&
              typeof toolData.pathState === 'object' &&
              Object.prototype.hasOwnProperty.call(toolData.pathState, targetKey)
            ) {
              delete toolData.pathState[targetKey];
              pathStateReset = true;
            }
            cleared.tools[scope] = {
              masteryRemoved: beforeMastery - toolData.mastery.length,
              taskMasteryRemoved: beforeTaskMastery - toolData.taskMastery.length,
              attemptsRemoved: beforeAttempts - toolData.attempts.length,
              pathStateReset
            };
          } else {
            cleared.tools[scope] = {
              masteryRemoved: 0,
              taskMasteryRemoved: 0,
              attemptsRemoved: 0,
              pathStateReset: false
            };
          }
        } else if (scope === 'poetry') {
          const poetryData = db.poetry;
          if (poetryData && typeof poetryData === 'object') {
            const progressList = Array.isArray(poetryData.progress) ? poetryData.progress : [];
            const attemptsList = Array.isArray(poetryData.attempts) ? poetryData.attempts : [];
            const beforeProgress = progressList.length;
            const beforeAttempts = attemptsList.length;
            poetryData.progress = progressList.filter(r => !r || String(r.userId) !== targetKey);
            poetryData.attempts = attemptsList.filter(a => !a || String(a.userId) !== targetKey);
            cleared.tools.poetry = {
              progressRemoved: beforeProgress - poetryData.progress.length,
              attemptsRemoved: beforeAttempts - poetryData.attempts.length
            };
          } else {
            cleared.tools.poetry = {
              progressRemoved: 0,
              attemptsRemoved: 0
            };
          }
        }
      }

      if (body.resetToolPoints === true && !clearShop) {
        for (const scope of resolvedScopes) {
          cleared.toolPointsRemoved += points.removeUserTool(targetUser.id, scope);
        }
      }

      if (clearShop) {
        const ledgerBefore = Array.isArray(db.shopPointsLedger) ? db.shopPointsLedger.length : 0;
        points.removeUser(targetUser.id);
        cleared.shopLedgerRemoved = ledgerBefore - (Array.isArray(db.shopPointsLedger) ? db.shopPointsLedger.length : 0);

        const redemptions = Array.isArray(db.shopRedemptions) ? db.shopRedemptions : [];
        const shopItems = Array.isArray(db.shopItems) ? db.shopItems : [];
        const itemsById = new Map(shopItems.map(item => [String(item.id), item]));
        let redemptionsRemoved = 0;
        let stockRestored = 0;
        db.shopRedemptions = redemptions.filter(r => {
          if (!r || String(r.userId) !== targetKey) return true;
          redemptionsRemoved += 1;
          if (r.status === 'pending') {
            const item = itemsById.get(String(r.itemId));
            if (item && item.stock !== null && item.stock !== undefined && Number.isFinite(Number(item.stock))) {
              item.stock = Number(item.stock) + 1;
              stockRestored += 1;
            }
          }
          return false;
        });
        cleared.shopRedemptionsRemoved = redemptionsRemoved;
        cleared.shopStockRestored = stockRestored;
      }

      await store.save();
      jsonResponse(res, 200, {
        success: true,
        userId: targetUser.id,
        scopes: resolvedScopes,
        clearShop,
        cleared
      });
      return;
    }

    if (pathname === '/api/platform/ranking' && req.method === 'GET') {
      jsonResponse(res, 200, buildRanking({
        db: store.data,
        tools: readTools(rootDir),
        modules: toolModules
      }));
      return;
    }

    if (pathname === '/api/platform/shop' || pathname.startsWith('/api/platform/shop/')) {
      await shop.handleAPI(req, res, parsedUrl, user);
      return;
    }

    const tool = toolForPath(pathname);
    if (!tool.handler) {
      jsonResponse(res, 404, { error: 'Tool Not Found' });
      return;
    }
    await tool.handler.handleAPI(req, res, stripToolPrefix(parsedUrl, tool.id));
    return;
  }

  serveStatic(req, res, parsedUrl);
});

const PORT = process.env.PORT || process.argv[2] || 3000;
server.listen(PORT, () => {
  console.log(`識字樂平台運行在 http://localhost:${PORT}/`);
});

module.exports = { server };
