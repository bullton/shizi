const { jsonResponse, parseBody } = require('./http');
const { generateId } = require('./ids');
const { listUsers } = require('./delegation');
const {
  createPoints,
  MASTERY_POINTS,
  SHIZI_MIN_CORRECT,
  SHIZI_MIN_DAYS
} = require('./points');

const SHOP_CATEGORIES = ['特權', '零食', '玩具', '活動', '其他'];

const SEED_ITEMS = [
  {
    name: '看動畫 30 分鐘',
    icon: '🎬',
    category: '特權',
    cost: 80,
    stock: null,
    description: '完成當日作業後，可自選喜愛的動畫觀看 30 分鐘。',
    sortOrder: 10
  },
  {
    name: '雪糕／小甜品一份',
    icon: '🍦',
    category: '零食',
    cost: 100,
    stock: 5,
    description: '兌換一份自己喜歡的雪糕或健康小甜品。',
    sortOrder: 20
  },
  {
    name: '自選一次晚餐菜單',
    icon: '🍕',
    category: '特權',
    cost: 160,
    stock: null,
    description: '決定家裡一頓晚餐的主菜或餐廳。',
    sortOrder: 30
  },
  {
    name: '挑選一本課外書',
    icon: '📚',
    category: '玩具',
    cost: 320,
    stock: 3,
    description: '到書店或網上挑選一本喜愛的繪本或故事書。',
    sortOrder: 40
  },
  {
    name: '週末公園／遊樂場出遊',
    icon: '🚲',
    category: '活動',
    cost: 400,
    stock: 2,
    description: '週末由家長陪同到指定公園或遊樂場玩樂半天。',
    sortOrder: 50
  },
  {
    name: '神秘小禮物盒',
    icon: '🎁',
    category: '玩具',
    cost: 650,
    stock: 2,
    description: '家長準備的一份驚喜小玩具或文具禮盒。',
    sortOrder: 60
  }
];

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function sortItems(items) {
  return [...items].sort((a, b) =>
    (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0) ||
    (Number(a.id) || 0) - (Number(b.id) || 0)
  );
}

function sortRedemptions(redemptions) {
  return [...redemptions].sort((a, b) =>
    (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0) ||
    (Number(b.id) || 0) - (Number(a.id) || 0)
  );
}

function validateName(raw) {
  if (typeof raw !== 'string') return { error: '商品名稱格式不正確' };
  const value = raw.trim();
  if (value.length < 1 || value.length > 40) {
    return { error: '商品名稱長度須為 1 至 40 字' };
  }
  return { value };
}

function validateIcon(raw) {
  if (raw === undefined || raw === null) return { value: '🎁' };
  if (typeof raw !== 'string') return { error: '商品圖示格式不正確' };
  const value = raw.trim();
  if (!value) return { value: '🎁' };
  if (value.length > 300) return { error: '商品圖示最多 300 字' };
  if (value.includes(':') || value.includes('//')) {
    if (!/^(https?:\/\/|data:image\/)/i.test(value)) {
      return { error: '商品圖示網址僅允許 https://、http:// 或 data:image/' };
    }
  }
  return { value };
}

function validateCategory(raw) {
  if (raw === undefined || raw === null || raw === '') return { value: '其他' };
  if (typeof raw !== 'string' || !SHOP_CATEGORIES.includes(raw)) {
    return { error: `商品分類必須為：${SHOP_CATEGORIES.join('、')}` };
  }
  return { value: raw };
}

function validateDescription(raw) {
  if (raw === undefined || raw === null) return { value: '' };
  if (typeof raw !== 'string') return { error: '商品說明格式不正確' };
  const value = raw.trim();
  if (value.length > 200) return { error: '商品說明最多 200 字' };
  return { value };
}

function validateCost(raw) {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1 || raw > 1000000) {
    return { error: '所需積分須為 1 至 1,000,000 的正整數' };
  }
  return { value: raw };
}

function validateStock(raw) {
  if (raw === undefined || raw === null || raw === '') return { value: null };
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 0 || raw > 100000) {
    return { error: '庫存須為 0 至 100,000 的整數，或留空代表不限量' };
  }
  return { value: raw };
}

function validateEnabled(raw) {
  if (typeof raw !== 'boolean') return { error: '上架狀態須為布林值' };
  return { value: raw };
}

function validateSortOrder(raw) {
  if (raw === undefined || raw === null || raw === '') return { value: 0 };
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < -9999 || raw > 9999) {
    return { error: '排序值須為 -9999 至 9999 的整數' };
  }
  return { value: raw };
}

function validateNote(raw) {
  if (raw === undefined || raw === null) return { value: '' };
  if (typeof raw !== 'string') return { error: '備註格式不正確' };
  const value = raw.trim();
  if (value.length > 120) return { error: '備註最多 120 字' };
  return { value };
}

async function readJsonBody(req) {
  const body = await parseBody(req);
  if (!isPlainObject(body)) {
    throw new Error('INVALID_BODY');
  }
  return body;
}

function createShop({ rootDir, db, saveData, toolModules, points }) {
  if (!Array.isArray(db.shopItems)) db.shopItems = [];
  if (!Array.isArray(db.shopRedemptions)) db.shopRedemptions = [];
  const pointsEngine = points || createPoints({ db, saveData, rootDir });

  function getBalanceForUser(userId) {
    return pointsEngine.getBalance(userId);
  }

  function countAllPending() {
    let count = 0;
    for (const r of db.shopRedemptions) {
      if (r.status === 'pending') count += 1;
    }
    return count;
  }

  async function handleAPI(req, res, parsedUrl, user) {
    const pathname = parsedUrl.pathname;
    const method = req.method;
    const query = parsedUrl.query || {};

    // 1. GET /api/platform/shop/summary
    if (pathname === '/api/platform/shop/summary' && method === 'GET') {
      const payload = {
        balance: getBalanceForUser(user.id),
        rules: {
          masteryQuestionPoints: MASTERY_POINTS.grammar,
          masteryCharPoints: MASTERY_POINTS.shizi,
          masteryPoemPoints: MASTERY_POINTS.poetry,
          shiziMinCorrect: SHIZI_MIN_CORRECT,
          shiziMinDays: SHIZI_MIN_DAYS
        },
        categories: [...SHOP_CATEGORIES],
        items: sortItems(db.shopItems.filter(i => i.enabled === true)),
        myRedemptions: sortRedemptions(
          db.shopRedemptions.filter(r => String(r.userId) === String(user.id))
        )
      };
      if (user.role === 'admin') {
        payload.adminPendingCount = countAllPending();
      }
      jsonResponse(res, 200, payload);
      return;
    }

    // 1b. GET /api/platform/shop/ledger
    if (pathname === '/api/platform/shop/ledger' && method === 'GET') {
      const allowedKinds = new Set(['all', 'earn', 'spend', 'adjust']);
      const kind = allowedKinds.has(query.kind) ? query.kind : 'all';
      const limit = query.limit;
      let targetId = user.id;

      if (query.userId !== undefined && query.userId !== '') {
        if (user.role !== 'admin' && String(query.userId) !== String(user.id)) {
          jsonResponse(res, 403, { error: '沒有權限查看他人積分明細' });
          return;
        }
        const targetUser = (db.users || []).find(u => String(u.id) === String(query.userId));
        if (!targetUser) {
          jsonResponse(res, 404, { error: '用戶不存在' });
          return;
        }
        targetId = targetUser.id;
      }

      jsonResponse(res, 200, {
        userId: targetId,
        balance: pointsEngine.getBalance(targetId),
        transactions: pointsEngine.getTransactions(targetId, { kind, limit })
      });
      return;
    }

    // 2. POST /api/platform/shop/redeem
    if (pathname === '/api/platform/shop/redeem' && method === 'POST') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        jsonResponse(res, 400, { error: '無效的請求' });
        return;
      }

      const noteCheck = validateNote(body.note);
      if (noteCheck.error) {
        jsonResponse(res, 400, { error: noteCheck.error });
        return;
      }

      // 同步進行檢核、扣減庫存與建立紀錄，避免併發超賣或重複扣款
      const item = db.shopItems.find(i => String(i.id) === String(body.itemId));
      if (!item) {
        jsonResponse(res, 404, { error: '商品不存在' });
        return;
      }
      if (!item.enabled) {
        jsonResponse(res, 400, { error: '商品已下架' });
        return;
      }
      if (item.stock !== null && item.stock <= 0) {
        jsonResponse(res, 400, { error: '商品已兌換完畢' });
        return;
      }

      const balanceBefore = getBalanceForUser(user.id);
      if (balanceBefore.availablePoints < item.cost) {
        jsonResponse(res, 400, { error: '可用積分不足' });
        return;
      }

      const now = new Date().toISOString();
      if (item.stock !== null) {
        item.stock -= 1;
        item.updatedAt = now;
      }

      const redemption = {
        id: generateId(new Set(db.shopRedemptions.map(r => r.id))),
        userId: user.id,
        itemId: item.id,
        itemName: item.name,
        itemIcon: item.icon,
        itemCategory: item.category,
        cost: item.cost,
        note: noteCheck.value,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
        handledAt: null,
        handledBy: null,
        handleNote: ''
      };
      db.shopRedemptions.push(redemption);
      const updatedBalance = getBalanceForUser(user.id);
      await saveData();
      jsonResponse(res, 201, { redemption, balance: updatedBalance, item });
      return;
    }

    // 3. POST /api/platform/shop/redemptions/:id/cancel
    const cancelMatch = pathname.match(/^\/api\/platform\/shop\/redemptions\/([^/]+)\/cancel$/);
    if (cancelMatch && method === 'POST') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        jsonResponse(res, 400, { error: '無效的請求' });
        return;
      }

      const handleNoteCheck = validateNote(body.handleNote);
      if (handleNoteCheck.error) {
        jsonResponse(res, 400, { error: handleNoteCheck.error });
        return;
      }

      const idStr = safeDecode(cancelMatch[1]);
      const redemption = db.shopRedemptions.find(r => String(r.id) === idStr);
      if (!redemption) {
        jsonResponse(res, 404, { error: '兌換紀錄不存在' });
        return;
      }
      if (user.role !== 'admin' && String(redemption.userId) !== String(user.id)) {
        jsonResponse(res, 403, { error: '沒有權限操作此兌換紀錄' });
        return;
      }
      if (redemption.status !== 'pending') {
        jsonResponse(res, 400, { error: '此兌換紀錄已處理，無法取消' });
        return;
      }

      const now = new Date().toISOString();
      redemption.status = 'cancelled';
      redemption.handledAt = now;
      redemption.handledBy = user.id;
      redemption.handleNote = handleNoteCheck.value || (user.role !== 'admin' ? '由本人取消' : '');
      redemption.updatedAt = now;

      const item = db.shopItems.find(i => String(i.id) === String(redemption.itemId));
      if (item && item.stock !== null) {
        item.stock += 1;
        item.updatedAt = now;
      }

      const balance = getBalanceForUser(redemption.userId);
      await saveData();
      jsonResponse(res, 200, { redemption, balance });
      return;
    }

    // ===== 管理員路由 =====
    if (pathname.startsWith('/api/platform/shop/admin/')) {
      if (user.role !== 'admin') {
        jsonResponse(res, 403, { error: '需要管理員權限' });
        return;
      }

      // 4. GET /api/platform/shop/admin/items
      if (pathname === '/api/platform/shop/admin/items' && method === 'GET') {
        const counts = new Map();
        for (const r of db.shopRedemptions) {
          if (r.status === 'cancelled') continue;
          const key = String(r.itemId);
          counts.set(key, (counts.get(key) || 0) + 1);
        }
        const items = sortItems(db.shopItems).map(item => ({
          ...item,
          redeemedCount: counts.get(String(item.id)) || 0
        }));
        jsonResponse(res, 200, items);
        return;
      }

      // 5. POST /api/platform/shop/admin/items
      if (pathname === '/api/platform/shop/admin/items' && method === 'POST') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          jsonResponse(res, 400, { error: '無效的請求' });
          return;
        }

        const nameCheck = validateName(body.name);
        if (nameCheck.error) return jsonResponse(res, 400, { error: nameCheck.error });

        const iconCheck = validateIcon(body.icon);
        if (iconCheck.error) return jsonResponse(res, 400, { error: iconCheck.error });

        const categoryCheck = validateCategory(body.category);
        if (categoryCheck.error) return jsonResponse(res, 400, { error: categoryCheck.error });

        const descCheck = validateDescription(body.description);
        if (descCheck.error) return jsonResponse(res, 400, { error: descCheck.error });

        const costCheck = validateCost(body.cost);
        if (costCheck.error) return jsonResponse(res, 400, { error: costCheck.error });

        const stockCheck = validateStock(body.stock);
        if (stockCheck.error) return jsonResponse(res, 400, { error: stockCheck.error });

        const enabledCheck = hasOwn(body, 'enabled')
          ? validateEnabled(body.enabled)
          : { value: true };
        if (enabledCheck.error) return jsonResponse(res, 400, { error: enabledCheck.error });

        const sortCheck = validateSortOrder(body.sortOrder);
        if (sortCheck.error) return jsonResponse(res, 400, { error: sortCheck.error });

        const now = new Date().toISOString();
        const item = {
          id: generateId(new Set(db.shopItems.map(i => i.id))),
          name: nameCheck.value,
          icon: iconCheck.value,
          category: categoryCheck.value,
          description: descCheck.value,
          cost: costCheck.value,
          stock: stockCheck.value,
          enabled: enabledCheck.value,
          sortOrder: sortCheck.value,
          createdAt: now,
          updatedAt: now,
          createdBy: user.id
        };
        db.shopItems.push(item);
        await saveData();
        jsonResponse(res, 201, { item });
        return;
      }

      // 6. POST /api/platform/shop/admin/items/seed
      if (pathname === '/api/platform/shop/admin/items/seed' && method === 'POST') {
        const existingNames = new Set(db.shopItems.map(i => String(i.name || '').trim()));
        const existingIds = new Set(db.shopItems.map(i => i.id));
        const now = new Date().toISOString();
        let added = 0;

        for (const seed of SEED_ITEMS) {
          if (existingNames.has(seed.name)) continue;
          const id = generateId(existingIds);
          existingIds.add(id);
          existingNames.add(seed.name);
          db.shopItems.push({
            id,
            name: seed.name,
            icon: seed.icon,
            category: seed.category,
            description: seed.description,
            cost: seed.cost,
            stock: seed.stock,
            enabled: true,
            sortOrder: seed.sortOrder,
            createdAt: now,
            updatedAt: now,
            createdBy: user.id
          });
          added += 1;
        }

        await saveData();
        jsonResponse(res, 201, { added, items: sortItems(db.shopItems) });
        return;
      }

      // 7. PUT /api/platform/shop/admin/items/:id & 8. DELETE /api/platform/shop/admin/items/:id
      const itemMatch = pathname.match(/^\/api\/platform\/shop\/admin\/items\/([^/]+)$/);
      if (itemMatch && method === 'PUT') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          jsonResponse(res, 400, { error: '無效的請求' });
          return;
        }

        const idStr = safeDecode(itemMatch[1]);
        const item = db.shopItems.find(i => String(i.id) === idStr);
        if (!item) {
          jsonResponse(res, 404, { error: '商品不存在' });
          return;
        }

        const updates = {};
        if (hasOwn(body, 'name')) {
          const check = validateName(body.name);
          if (check.error) return jsonResponse(res, 400, { error: check.error });
          updates.name = check.value;
        }
        if (hasOwn(body, 'icon')) {
          const check = validateIcon(body.icon);
          if (check.error) return jsonResponse(res, 400, { error: check.error });
          updates.icon = check.value;
        }
        if (hasOwn(body, 'category')) {
          const check = validateCategory(body.category);
          if (check.error) return jsonResponse(res, 400, { error: check.error });
          updates.category = check.value;
        }
        if (hasOwn(body, 'description')) {
          const check = validateDescription(body.description);
          if (check.error) return jsonResponse(res, 400, { error: check.error });
          updates.description = check.value;
        }
        if (hasOwn(body, 'cost')) {
          const check = validateCost(body.cost);
          if (check.error) return jsonResponse(res, 400, { error: check.error });
          updates.cost = check.value;
        }
        if (hasOwn(body, 'stock')) {
          const check = validateStock(body.stock);
          if (check.error) return jsonResponse(res, 400, { error: check.error });
          updates.stock = check.value;
        }
        if (hasOwn(body, 'enabled')) {
          const check = validateEnabled(body.enabled);
          if (check.error) return jsonResponse(res, 400, { error: check.error });
          updates.enabled = check.value;
        }
        if (hasOwn(body, 'sortOrder')) {
          const check = validateSortOrder(body.sortOrder);
          if (check.error) return jsonResponse(res, 400, { error: check.error });
          updates.sortOrder = check.value;
        }

        Object.assign(item, updates);
        item.updatedAt = new Date().toISOString();
        await saveData();
        jsonResponse(res, 200, { item });
        return;
      }

      if (itemMatch && method === 'DELETE') {
        const idStr = safeDecode(itemMatch[1]);
        const idx = db.shopItems.findIndex(i => String(i.id) === idStr);
        if (idx < 0) {
          jsonResponse(res, 404, { error: '商品不存在' });
          return;
        }
        const [removed] = db.shopItems.splice(idx, 1);
        await saveData();
        jsonResponse(res, 200, { success: true, id: removed.id });
        return;
      }

      // 9. GET /api/platform/shop/admin/redemptions
      if (pathname === '/api/platform/shop/admin/redemptions' && method === 'GET') {
        const statusFilter = query.status || 'all';
        const userIdFilter = query.userId !== undefined && query.userId !== '' ? String(query.userId) : null;

        const users = listUsers(db);
        const userMap = new Map(users.map(u => [String(u.id), u]));

        const balances = users.map(u => ({
          id: u.id,
          username: u.username,
          nickname: u.nickname,
          avatar: u.avatar,
          role: u.role,
          ...getBalanceForUser(u.id)
        }));

        const pendingCount = countAllPending();

        let filtered = db.shopRedemptions;
        if (statusFilter === 'pending' || statusFilter === 'fulfilled' || statusFilter === 'cancelled') {
          filtered = filtered.filter(r => r.status === statusFilter);
        }
        if (userIdFilter !== null) {
          filtered = filtered.filter(r => String(r.userId) === userIdFilter);
        }

        const redemptions = sortRedemptions(filtered).map(r => {
          const u = userMap.get(String(r.userId));
          return {
            ...r,
            user: u
              ? { id: u.id, username: u.username, nickname: u.nickname, avatar: u.avatar }
              : { id: r.userId, username: 'deleted', nickname: '已刪除用戶', avatar: null }
          };
        });

        jsonResponse(res, 200, { redemptions, balances, pendingCount });
        return;
      }

      // 10. POST /api/platform/shop/admin/redemptions/:id/fulfill
      const fulfillMatch = pathname.match(/^\/api\/platform\/shop\/admin\/redemptions\/([^/]+)\/fulfill$/);
      if (fulfillMatch && method === 'POST') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          jsonResponse(res, 400, { error: '無效的請求' });
          return;
        }

        const handleNoteCheck = validateNote(body.handleNote);
        if (handleNoteCheck.error) {
          jsonResponse(res, 400, { error: handleNoteCheck.error });
          return;
        }

        const idStr = safeDecode(fulfillMatch[1]);
        const redemption = db.shopRedemptions.find(r => String(r.id) === idStr);
        if (!redemption) {
          jsonResponse(res, 404, { error: '兌換紀錄不存在' });
          return;
        }
        if (redemption.status !== 'pending') {
          jsonResponse(res, 400, { error: '此兌換紀錄已處理，無法重複核銷' });
          return;
        }

        const now = new Date().toISOString();
        redemption.status = 'fulfilled';
        redemption.handledAt = now;
        redemption.handledBy = user.id;
        redemption.handleNote = handleNoteCheck.value;
        redemption.updatedAt = now;

        await saveData();
        jsonResponse(res, 200, { redemption });
        return;
      }

      // 11. POST /api/platform/shop/admin/adjust
      if (pathname === '/api/platform/shop/admin/adjust' && method === 'POST') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          jsonResponse(res, 400, { error: '無效的請求' });
          return;
        }

        const targetUser = (db.users || []).find(u => String(u.id) === String(body.userId));
        if (!targetUser) {
          jsonResponse(res, 404, { error: '用戶不存在' });
          return;
        }

        const pointsVal = body.points;
        if (typeof pointsVal !== 'number' || !Number.isInteger(pointsVal) || pointsVal === 0 || pointsVal < -100000 || pointsVal > 100000) {
          jsonResponse(res, 400, { error: '調整積分須為 -100,000 至 100,000 的非零整數' });
          return;
        }

        const reasonRaw = body.reason;
        if (typeof reasonRaw !== 'string') {
          jsonResponse(res, 400, { error: '請填寫 1 至 120 字的調整原因' });
          return;
        }
        const reason = reasonRaw.trim();
        if (reason.length < 1 || reason.length > 120) {
          jsonResponse(res, 400, { error: '請填寫 1 至 120 字的調整原因' });
          return;
        }

        const result = pointsEngine.adjustPoints({
          userId: targetUser.id,
          points: pointsVal,
          reason,
          adminId: user.id
        });
        if (result.error) {
          jsonResponse(res, 400, { error: result.error });
          return;
        }

        await saveData();
        jsonResponse(res, 201, { entry: result.entry, balance: result.balance });
        return;
      }
    }

    jsonResponse(res, 404, { error: 'API Not Found' });
  }

  return { handleAPI, getBalanceForUser };
}

module.exports = { createShop, SHOP_CATEGORIES };
