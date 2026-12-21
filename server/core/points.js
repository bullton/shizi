const fs = require('fs');
const path = require('path');
const { generateId } = require('./ids');

const MASTERY_POINTS = {
  shizi: 5,
  grammar: 5,
  spell: 5,
  idiom: 5,
  sentence: 5,
  math: 5,
  gk: 5,
  poetry: 30
};

const SHIZI_MIN_CORRECT = 3;
const SHIZI_MIN_DAYS = 2;

const TOOL_LABELS = {
  shizi: '識字樂',
  grammar: '文法花園',
  spell: '英文拆拆拆',
  idiom: '成語天地',
  sentence: '句子重組',
  math: '數學計算',
  gk: '常識問答',
  poetry: '古詩詞',
  admin: '家長調整',
  shop: '積分商城'
};

const DRILL_TOOL_KEYS = ['grammar', 'idiom', 'spell', 'sentence', 'math', 'gk'];

const HK_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Hong_Kong',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

function hkDate(value) {
  if (value === undefined || value === null || value === '') {
    return HK_DATE.format(new Date());
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return HK_DATE.format(date);
}

function isShiziMastered(progressRecord) {
  return (
    Number(progressRecord && progressRecord.correctCount) >= SHIZI_MIN_CORRECT &&
    Array.isArray(progressRecord && progressRecord.correctDays) &&
    progressRecord.correctDays.length >= SHIZI_MIN_DAYS
  );
}

function makeRewardKey(userId, toolId, itemKey) {
  return `${userId}:${toolId}:${itemKey}`;
}

function snippet(text, maxLen = 24) {
  const s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!s) return '';
  return s.length > maxLen ? s.slice(0, maxLen) + '…' : s;
}

function makeQuestionLabel(question, toolId) {
  const fallback = `${TOOL_LABELS[toolId] || toolId}掌握獎勵`;
  if (!question || typeof question !== 'object') return fallback;
  if (toolId === 'spell') {
    const word = snippet(question.word || question.question_id, 40);
    return word ? `掌握單詞「${word}」` : fallback;
  }
  if (toolId === 'grammar') {
    const text = snippet(question.stem, 28);
    return text ? `掌握語法題「${text}」` : fallback;
  }
  if (toolId === 'idiom') {
    const text = snippet(question.correct_option || question.correct_word || question.stem, 28);
    return text ? `掌握成語題「${text}」` : fallback;
  }
  if (toolId === 'sentence') {
    const text = snippet(question.answer || question.stem, 28);
    return text ? `掌握句子題「${text}」` : fallback;
  }
  if (toolId === 'math') {
    const text = snippet(question.expression || question.stem, 28);
    return text ? `掌握數學題「${text}」` : fallback;
  }
  if (toolId === 'gk') {
    const text = snippet(question.stem, 28);
    return text ? `掌握常識題「${text}」` : fallback;
  }
  return fallback;
}

function loadSeedPoemTitles(rootDir) {
  const map = new Map();
  if (!rootDir) return map;
  try {
    const poemsFile = path.join(rootDir, 'tools', 'poetry', 'poems.json');
    if (fs.existsSync(poemsFile)) {
      const bundle = JSON.parse(fs.readFileSync(poemsFile, 'utf8'));
      const list = Array.isArray(bundle.poems) ? bundle.poems : [];
      for (const poem of list) {
        if (poem && poem.id != null && poem.title) {
          map.set(String(poem.id), String(poem.title));
        }
      }
    }
  } catch {
    // 忽略讀取失敗，回退到 poemId 顯示
  }
  return map;
}

function createPoints({ db, saveData, rootDir } = {}) {
  if (!Array.isArray(db.shopPointsLedger)) db.shopPointsLedger = [];
  if (!Array.isArray(db.shopRedemptions)) db.shopRedemptions = [];
  if (!db.shopMeta || typeof db.shopMeta !== 'object' || Array.isArray(db.shopMeta)) {
    db.shopMeta = {};
  }

  const rewardedKeys = new Set();
  for (const entry of db.shopPointsLedger) {
    if (entry && entry.rewardKey) {
      rewardedKeys.add(String(entry.rewardKey));
    }
  }

  function awardMastery({ userId, toolId, itemKey, label, at, points, persist = false } = {}) {
    if (userId === undefined || userId === null || userId === '') {
      return { awarded: 0, entry: null };
    }
    if (!toolId || typeof toolId !== 'string') {
      return { awarded: 0, entry: null };
    }
    if (itemKey === undefined || itemKey === null || String(itemKey) === '') {
      return { awarded: 0, entry: null };
    }

    const award = Number.isInteger(points) && points > 0
      ? points
      : (MASTERY_POINTS[toolId] || 0);
    if (award <= 0) {
      return { awarded: 0, entry: null };
    }

    const rewardKey = makeRewardKey(userId, toolId, itemKey);
    if (rewardedKeys.has(rewardKey)) {
      return { awarded: 0, entry: null };
    }

    const entry = {
      id: generateId(new Set(db.shopPointsLedger.map(e => e.id))),
      userId,
      type: 'mastery',
      toolId,
      rewardKey,
      label: String(label || `${TOOL_LABELS[toolId] || toolId}掌握獎勵`).trim().slice(0, 120),
      points: award,
      createdAt: at || new Date().toISOString(),
      createdBy: null
    };
    db.shopPointsLedger.push(entry);
    rewardedKeys.add(rewardKey);

    if (persist && typeof saveData === 'function') {
      Promise.resolve(saveData()).catch(err => {
        console.warn('[points] 積分帳本儲存失敗：' + err.message);
      });
    }

    return { awarded: award, entry };
  }

  function getBalance(userId) {
    const key = String(userId);
    let masteryPoints = 0;
    let adjustPoints = 0;
    for (const e of db.shopPointsLedger) {
      if (String(e.userId) !== key) continue;
      const pts = Number(e.points) || 0;
      if (e.type === 'mastery') masteryPoints += pts;
      else if (e.type === 'adjust') adjustPoints += pts;
    }

    let spentPoints = 0;
    let pendingCount = 0;
    for (const r of db.shopRedemptions) {
      if (String(r.userId) !== key) continue;
      if (r.status !== 'cancelled') {
        spentPoints += Math.max(0, Math.round(Number(r.cost) || 0));
      }
      if (r.status === 'pending') {
        pendingCount += 1;
      }
    }

    const earnedPoints = Math.max(0, masteryPoints + adjustPoints);
    const availablePoints = Math.max(0, masteryPoints + adjustPoints - spentPoints);
    return {
      earnedPoints,
      masteryPoints,
      adjustPoints,
      spentPoints,
      availablePoints,
      pendingCount
    };
  }

  function adjustPoints({ userId, points, reason, adminId } = {}) {
    if (userId === undefined || userId === null || userId === '') {
      return { error: '用戶不存在' };
    }
    if (typeof points !== 'number' || !Number.isInteger(points) || points === 0 || points < -100000 || points > 100000) {
      return { error: '調整積分須為 -100,000 至 100,000 的非零整數' };
    }
    if (typeof reason !== 'string') {
      return { error: '請填寫 1 至 120 字的調整原因' };
    }
    const trimmedReason = reason.trim();
    if (trimmedReason.length < 1 || trimmedReason.length > 120) {
      return { error: '請填寫 1 至 120 字的調整原因' };
    }

    if (points < 0) {
      const bal = getBalance(userId);
      if (bal.availablePoints + points < 0) {
        return { error: `扣除積分不能超過目前可用積分（目前 ${bal.availablePoints} 分）` };
      }
    }

    const entry = {
      id: generateId(new Set(db.shopPointsLedger.map(e => e.id))),
      userId,
      type: 'adjust',
      toolId: 'admin',
      rewardKey: null,
      label: trimmedReason,
      points,
      createdAt: new Date().toISOString(),
      createdBy: adminId !== undefined ? adminId : null
    };
    db.shopPointsLedger.push(entry);
    return { entry, balance: getBalance(userId) };
  }

  function getTransactions(userId, { kind = 'all', limit = 100 } = {}) {
    const key = String(userId);
    const list = [];

    for (const e of db.shopPointsLedger) {
      if (String(e.userId) !== key) continue;
      list.push({
        id: 'L-' + e.id,
        kind: e.type === 'adjust' ? 'adjust' : 'earn',
        type: e.type,
        toolId: e.toolId,
        toolLabel: TOOL_LABELS[e.toolId] || e.toolId,
        label: e.label,
        points: e.points,
        createdAt: e.createdAt
      });
    }

    for (const r of db.shopRedemptions) {
      if (String(r.userId) !== key) continue;
      const itemName = r.itemName || '獎勵商品';
      list.push({
        id: 'R-' + r.id,
        kind: 'spend',
        type: 'redeem',
        toolId: 'shop',
        toolLabel: TOOL_LABELS.shop,
        label: '兌換：' + itemName + (r.note ? '（' + r.note + '）' : ''),
        points: -Math.abs(Number(r.cost) || 0),
        status: r.status,
        createdAt: r.createdAt
      });
      if (r.status === 'cancelled') {
        list.push({
          id: 'RF-' + r.id,
          kind: 'spend',
          type: 'refund',
          toolId: 'shop',
          toolLabel: TOOL_LABELS.shop,
          label: '取消退回：' + itemName + (r.handleNote ? '（' + r.handleNote + '）' : ''),
          points: Math.abs(Number(r.cost) || 0),
          status: 'cancelled',
          createdAt: r.handledAt || r.updatedAt || r.createdAt
        });
      }
    }

    let filtered = list;
    if (kind === 'earn') {
      filtered = list.filter(tx => tx.type === 'mastery');
    } else if (kind === 'spend') {
      filtered = list.filter(tx => tx.type === 'redeem' || tx.type === 'refund');
    } else if (kind === 'adjust') {
      filtered = list.filter(tx => tx.type === 'adjust');
    }

    filtered.sort((a, b) =>
      (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0) ||
      String(b.id).localeCompare(String(a.id))
    );

    const max = Math.max(1, Math.min(500, Number(limit) || 100));
    return filtered.slice(0, max);
  }

  function removeUser(userId) {
    const key = String(userId);
    const prefix = key + ':';
    db.shopPointsLedger = db.shopPointsLedger.filter(e => String(e.userId) !== key);
    for (const rk of Array.from(rewardedKeys)) {
      if (rk.startsWith(prefix)) rewardedKeys.delete(rk);
    }
  }

  function removeUserTool(userId, toolId) {
    const key = String(userId);
    const tool = String(toolId);
    const prefix = `${key}:${tool}:`;
    const before = db.shopPointsLedger.length;
    db.shopPointsLedger = db.shopPointsLedger.filter(
      e => !(String(e.userId) === key && e.toolId === tool && e.type === 'mastery')
    );
    const removed = before - db.shopPointsLedger.length;
    for (const rk of Array.from(rewardedKeys)) {
      if (rk.startsWith(prefix)) rewardedKeys.delete(rk);
    }
    return removed;
  }

  async function migrateLegacyMastery(opts = {}) {
    let progressChanged = false;
    const progressList = Array.isArray(db.progress) ? db.progress : [];

    // 步驟 A：補全 db.progress 中缺失的 correctCount / correctDays / masteredAt
    let attemptsByKey = null;
    for (const p of progressList) {
      if (!p) continue;
      if (!Array.isArray(p.correctDays) || typeof p.correctCount !== 'number') {
        if (!attemptsByKey) {
          attemptsByKey = new Map();
          const attempts = Array.isArray(db.attempts) ? db.attempts : [];
          for (const a of attempts) {
            if (!a || !a.correct) continue;
            const k = `${a.userId}\0${a.char}`;
            let arr = attemptsByKey.get(k);
            if (!arr) {
              arr = [];
              attemptsByKey.set(k, arr);
            }
            arr.push(a);
          }
        }
        const matched = attemptsByKey.get(`${p.userId}\0${p.char}`) || [];
        if (matched.length > 0) {
          p.correctCount = matched.length;
          p.correctDays = [...new Set(matched.map(a => hkDate(a.practicedAt)).filter(Boolean))].sort();
        } else {
          p.correctCount = Math.max(1, Number(p.attempts) || 1);
          p.correctDays = p.lastPracticed ? [hkDate(p.lastPracticed)].filter(Boolean) : [];
        }
        progressChanged = true;
      }
      if (isShiziMastered(p) && !p.masteredAt) {
        p.masteredAt = p.lastPracticed || new Date().toISOString();
        progressChanged = true;
      }
    }

    if (db.shopMeta.ledgerMigratedAt) {
      if (progressChanged && typeof saveData === 'function') {
        await saveData();
      }
      return { migrated: 0 };
    }

    // 步驟 B：一次性補發既有已掌握項
    let migrated = 0;

    for (const p of progressList) {
      if (!p || !isShiziMastered(p)) continue;
      const res = awardMastery({
        userId: p.userId,
        toolId: 'shizi',
        itemKey: p.char,
        label: '掌握漢字「' + p.char + '」',
        at: p.masteredAt || p.lastPracticed
      });
      if (res.awarded > 0) migrated += 1;
    }

    for (const key of DRILL_TOOL_KEYS) {
      const toolData = db[key];
      if (!toolData || !Array.isArray(toolData.mastery)) continue;
      const questionMap = new Map(
        (Array.isArray(toolData.questions) ? toolData.questions : []).map(q => [String(q.question_id), q])
      );
      for (const record of toolData.mastery) {
        if (!record || record.box_level !== 3) continue;
        const question = questionMap.get(String(record.question_id));
        const res = awardMastery({
          userId: record.userId,
          toolId: key,
          itemKey: record.question_id,
          label: makeQuestionLabel(question, key),
          at: record.mastered_at || record.last_practiced_at
        });
        if (res.awarded > 0) migrated += 1;
      }
    }

    if (db.poetry && Array.isArray(db.poetry.progress)) {
      const poemTitles = loadSeedPoemTitles(opts.rootDir || rootDir);
      if (Array.isArray(db.poetry.customPoems)) {
        for (const poem of db.poetry.customPoems) {
          if (poem && poem.id != null && poem.title) {
            poemTitles.set(String(poem.id), String(poem.title));
          }
        }
      }
      const getPoemTitle = typeof opts.getPoemTitle === 'function' ? opts.getPoemTitle : null;
      for (const record of db.poetry.progress) {
        if (!record || !record.masteredAt) continue;
        const title = (getPoemTitle && getPoemTitle(record.poemId)) || poemTitles.get(String(record.poemId)) || '';
        const label = title ? `掌握古詩《${title}》` : `掌握古詩（${record.poemId}）`;
        const res = awardMastery({
          userId: record.userId,
          toolId: 'poetry',
          itemKey: record.poemId,
          label,
          at: record.masteredAt
        });
        if (res.awarded > 0) migrated += 1;
      }
    }

    db.shopMeta.ledgerMigratedAt = new Date().toISOString();
    if (typeof saveData === 'function') {
      await saveData();
    }
    return { migrated };
  }

  return {
    awardMastery,
    adjustPoints,
    getBalance,
    getTransactions,
    removeUser,
    removeUserTool,
    migrateLegacyMastery
  };
}

module.exports = {
  createPoints,
  MASTERY_POINTS,
  TOOL_LABELS,
  SHIZI_MIN_CORRECT,
  SHIZI_MIN_DAYS,
  hkDate,
  isShiziMastered,
  makeQuestionLabel
};
