const { hkDate } = require('./points');

const SRS_INTERVALS = [1, 1, 2, 4, 7, 14, 30];
const ALLOWED_DAILY_GOALS = [10, 15, 20, 30];
const ALLOWED_PREFERRED_COUNTS = [5, 10, 15];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function parseDateNoonMs(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_RE.test(dateStr)) return NaN;
  const parts = dateStr.split('-');
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  return Date.UTC(y, m - 1, d, 12, 0, 0);
}

function formatUtcDate(ms) {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

function addDays(dateStr, days) {
  const base = parseDateNoonMs(dateStr);
  if (!Number.isFinite(base)) {
    const today = hkDate();
    return addDays(today, days);
  }
  return formatUtcDate(base + Math.round(Number(days) || 0) * 86400000);
}

function diffDays(fromDateStr, toDateStr) {
  const fromMs = parseDateNoonMs(fromDateStr);
  const toMs = parseDateNoonMs(toDateStr);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return 0;
  return Math.round((toMs - fromMs) / 86400000);
}

function formatNextReviewLabel(intervalDays, stage) {
  if (intervalDays <= 1) {
    return stage === 0 ? '明天重點複習' : '明天再複習';
  }
  return intervalDays + ' 天後複習';
}

function effectiveSrs(record) {
  if (!record || !record.total_attempts) {
    return { stage: 0, nextReviewDate: null, lapseCount: 0, lastDate: null };
  }
  const lastDate = record.last_practiced_at ? (hkDate(record.last_practiced_at) || null) : null;
  const lapseCount = Number.isInteger(record.lapse_count)
    ? record.lapse_count
    : (Number(record.total_wrong) || 0);

  let stage;
  if (Number.isInteger(record.srs_stage)) {
    stage = clamp(record.srs_stage, 0, 6);
  } else {
    const box = Number(record.box_level) || 0;
    stage = box === 3 ? 3 : box === 2 ? 2 : box === 1 ? 1 : 0;
  }

  let nextReviewDate;
  if (typeof record.next_review_date === 'string' && DATE_RE.test(record.next_review_date)) {
    nextReviewDate = record.next_review_date;
  } else {
    const box = Number(record.box_level) || 0;
    const baseDate = lastDate || hkDate();
    if (box === 0 && (Number(record.total_wrong) || 0) > 0) {
      nextReviewDate = addDays(baseDate, 1);
    } else if (box === 1) {
      nextReviewDate = addDays(baseDate, 1);
    } else if (box === 2) {
      nextReviewDate = addDays(baseDate, 2);
    } else if (box === 3) {
      nextReviewDate = addDays(baseDate, 7);
    } else {
      nextReviewDate = addDays(baseDate, 1);
    }
  }

  return { stage, nextReviewDate, lapseCount, lastDate };
}

function updateSrs(record, correct, practicedAt, previousLastPracticedAt) {
  const today = hkDate(practicedAt);
  const prevDate = previousLastPracticedAt ? (hkDate(previousLastPracticedAt) || null) : null;
  const tomorrow = addDays(today, 1);

  if (!correct) {
    record.srs_stage = 0;
    record.lapse_count = (Number(record.lapse_count) || 0) + 1;
    record.next_review_date = tomorrow;
    return {
      srsStage: 0,
      nextReviewDate: record.next_review_date,
      intervalDays: 1,
      nextReviewLabel: '明天重點複習'
    };
  }

  const baseStage = Number.isInteger(record.srs_stage)
    ? clamp(record.srs_stage, 0, 6)
    : Math.min(3, Math.max(0, Number(record.box_level) || 0));

  let interval;
  if (prevDate === today && typeof record.next_review_date === 'string' && DATE_RE.test(record.next_review_date)) {
    if (baseStage === 0 && Number(record.lapse_count) > 0 && record.next_review_date === tomorrow) {
      record.srs_stage = 0;
      record.next_review_date = tomorrow;
      interval = 1;
    } else {
      const stage = Math.max(1, Math.min(6, baseStage));
      interval = SRS_INTERVALS[stage];
      record.srs_stage = stage;
      record.next_review_date = addDays(today, interval);
    }
  } else {
    const nextStage = Math.min(6, baseStage + 1);
    interval = SRS_INTERVALS[nextStage];
    record.srs_stage = nextStage;
    record.next_review_date = addDays(today, interval);
  }

  return {
    srsStage: record.srs_stage,
    nextReviewDate: record.next_review_date,
    intervalDays: interval,
    nextReviewLabel: formatNextReviewLabel(interval, record.srs_stage)
  };
}

function isDue(record, today) {
  if (!record || !record.total_attempts) return false;
  const day = today || hkDate();
  const srs = effectiveSrs(record);
  return Boolean(srs.nextReviewDate && srs.nextReviewDate <= day);
}

function isWrongDue(record, today) {
  if (!isDue(record, today)) return false;
  const srs = effectiveSrs(record);
  return (
    Number(srs.lapseCount) > 0 ||
    ((Number(record.total_wrong) || 0) > 0 && (Number(record.box_level) || 0) < 3)
  );
}

function reviewPriorityScore(record, today) {
  const day = today || hkDate();
  const srs = effectiveSrs(record);
  const overdue = srs.nextReviewDate ? Math.max(0, diffDays(srs.nextReviewDate, day)) : 0;
  const wrongWeight =
    srs.lapseCount * 40 +
    (Number(record.box_level) === 0 && Number(record.total_wrong) > 0 ? 50 : 0) +
    Math.min(30, (Number(record.total_wrong) || 0) * 5);
  const overdueWeight = Math.min(60, overdue * 8);
  const stageWeight = (6 - srs.stage) * 4;
  return wrongWeight + overdueWeight + stageWeight;
}

function ensurePathStore(toolData) {
  if (!toolData.pathState || typeof toolData.pathState !== 'object' || Array.isArray(toolData.pathState)) {
    toolData.pathState = {};
  }
  return toolData.pathState;
}

function getUserPathState(toolData, userId) {
  const store = ensurePathStore(toolData);
  const key = String(userId);
  let state = store[key];
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    state = {
      dailyGoal: 15,
      preferredCount: 10,
      unlockedUnits: [],
      completedSessions: 0
    };
    store[key] = state;
  } else {
    if (!ALLOWED_DAILY_GOALS.includes(Number(state.dailyGoal))) state.dailyGoal = 15;
    if (!ALLOWED_PREFERRED_COUNTS.includes(Number(state.preferredCount))) state.preferredCount = 10;
    if (!Array.isArray(state.unlockedUnits)) state.unlockedUnits = [];
    if (!Number.isFinite(Number(state.completedSessions)) || Number(state.completedSessions) < 0) {
      state.completedSessions = 0;
    }
  }
  return state;
}

function updateUserPathPrefs(toolData, userId, body) {
  const state = getUserPathState(toolData, userId);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: '無效的設定資料' };
  }
  if (body.dailyGoal !== undefined) {
    const goal = Number(body.dailyGoal);
    if (!ALLOWED_DAILY_GOALS.includes(goal)) {
      return { error: '每日目標必須為 10、15、20 或 30 題' };
    }
    state.dailyGoal = goal;
  }
  if (body.preferredCount !== undefined) {
    const count = Number(body.preferredCount);
    if (!ALLOWED_PREFERRED_COUNTS.includes(count)) {
      return { error: '每次題數必須為 5、10 或 15 題' };
    }
    state.preferredCount = count;
  }
  return { state };
}

function computeDailyStats(attempts, userId, userState, today) {
  const day = today || hkDate();
  const userKey = String(userId);
  const countByDay = new Map();
  if (Array.isArray(attempts)) {
    for (const attempt of attempts) {
      if (!attempt || String(attempt.userId) !== userKey) continue;
      const d = hkDate(attempt.practicedAt);
      if (!d) continue;
      countByDay.set(d, (countByDay.get(d) || 0) + 1);
    }
  }

  const todayPracticed = countByDay.get(day) || 0;
  let streakDays = 0;
  let cursor = todayPracticed > 0 ? day : addDays(day, -1);
  while ((countByDay.get(cursor) || 0) > 0) {
    streakDays += 1;
    cursor = addDays(cursor, -1);
  }

  const dailyGoal = (userState && Number(userState.dailyGoal)) || 15;
  const preferredCount = (userState && Number(userState.preferredCount)) || 10;
  const completedSessions = (userState && Number(userState.completedSessions)) || 0;
  const practicedToday = todayPracticed > 0;
  const goalMet = todayPracticed >= dailyGoal;
  const goalPct = Math.min(100, Math.round((todayPracticed / dailyGoal) * 100));

  return {
    todayPracticed,
    dailyGoal,
    preferredCount,
    goalPct,
    goalMet,
    streakDays,
    practicedToday,
    completedSessions
  };
}

function computeForecast(masteryRecords, activeQuestionIds, today) {
  const day = today || hkDate();
  const tomorrow = addDays(day, 1);
  const day7 = addDays(day, 7);
  const activeSet = activeQuestionIds instanceof Set
    ? activeQuestionIds
    : new Set((activeQuestionIds || []).map(String));

  let dueToday = 0;
  let wrongDueToday = 0;
  let dueTomorrow = 0;
  let dueNext7Days = 0;

  if (masteryRecords && typeof masteryRecords.forEach === 'function') {
    masteryRecords.forEach(record => {
      if (!record || !record.total_attempts) return;
      if (!activeSet.has(String(record.question_id))) return;
      const srs = effectiveSrs(record);
      if (!srs.nextReviewDate) return;
      if (srs.nextReviewDate <= day) {
        dueToday += 1;
        if (isWrongDue(record, day)) wrongDueToday += 1;
      } else {
        if (srs.nextReviewDate === tomorrow) dueTomorrow += 1;
        if (srs.nextReviewDate <= day7) dueNext7Days += 1;
      }
    });
  }

  return { dueToday, wrongDueToday, dueTomorrow, dueNext7Days };
}

function getMasteryRecord(masteryMap, questionId) {
  if (!masteryMap) return null;
  const key = String(questionId);
  if (typeof masteryMap.get === 'function') {
    return masteryMap.get(key) || masteryMap.get(questionId) || null;
  }
  return masteryMap[key] || null;
}

function evaluateChapters(chapters, masteryMap, userState, today) {
  const day = today || hkDate();
  const unlockedSet = new Set(((userState && userState.unlockedUnits) || []).map(String));
  const activeQuestionIds = new Set();
  const flatUnits = [];
  let prev = null;

  const evaluatedChapters = (chapters || []).map(chapter => {
    const units = (chapter.units || []).map(unit => {
      const qIds = Array.isArray(unit.questionIds) ? unit.questionIds : [];
      const total = qIds.length;
      let attempted = 0;
      let mastered = 0;
      let dueCount = 0;
      let wrongDueCount = 0;

      for (const qId of qIds) {
        activeQuestionIds.add(String(qId));
        const record = getMasteryRecord(masteryMap, qId);
        if (!record || !record.total_attempts) continue;
        attempted += 1;
        if (Number(record.box_level) === 3) mastered += 1;
        if (isDue(record, day)) {
          dueCount += 1;
          if (isWrongDue(record, day)) wrongDueCount += 1;
        }
      }

      const progressPct = total > 0 ? Math.round((attempted / total) * 100) : 0;
      const masteryPct = total > 0 ? Math.round((mastered / total) * 100) : 0;
      const index = flatUnits.length;

      let unlocked = false;
      if (index === 0) {
        unlocked = true;
      } else if (mastered > 0 || unlockedSet.has(String(unit.id))) {
        unlocked = true;
      } else if (prev) {
        const attemptThreshold = Math.min(12, Math.max(1, Math.ceil(prev.total * 0.6)));
        const masteryThreshold = Math.min(8, Math.max(1, Math.ceil(prev.total * 0.5)));
        if (
          prev.total === 0 ||
          prev.attempted >= attemptThreshold ||
          prev.mastered >= masteryThreshold
        ) {
          unlocked = true;
        }
      }

      const stars = masteryPct >= 85 && total > 0
        ? 3
        : (progressPct >= 80 || masteryPct >= 50)
          ? 2
          : attempted > 0
            ? 1
            : 0;
      const status = !unlocked
        ? 'locked'
        : stars === 3
          ? 'crowned'
          : stars === 2
            ? 'completed'
            : 'active';

      const evaluated = {
        ...unit,
        total,
        attempted,
        mastered,
        dueCount,
        wrongDueCount,
        progressPct,
        masteryPct,
        unlocked,
        stars,
        status
      };
      flatUnits.push(evaluated);
      prev = evaluated;
      return evaluated;
    });

    const total = units.reduce((sum, u) => sum + u.total, 0);
    const attempted = units.reduce((sum, u) => sum + u.attempted, 0);
    const mastered = units.reduce((sum, u) => sum + u.mastered, 0);

    return {
      ...chapter,
      total,
      attempted,
      mastered,
      units
    };
  });

  const unlockedCount = flatUnits.filter(u => u.unlocked).length;
  const crownedCount = flatUnits.filter(u => u.status === 'crowned').length;
  const currentUnit =
    flatUnits.find(u => u.unlocked && u.status === 'active') ||
    flatUnits.find(u => u.unlocked && u.status !== 'crowned') ||
    (flatUnits.length ? flatUnits[flatUnits.length - 1] : null);

  return {
    chapters: evaluatedChapters,
    flatUnits,
    activeQuestionIds,
    unlockedCount,
    crownedCount,
    totalUnits: flatUnits.length,
    currentUnitId: currentUnit ? currentUnit.id : null,
    currentUnit
  };
}

function buildPathOverview({ chapters, masteryMap, attempts, userId, toolData, today }) {
  const day = today || hkDate();
  const userState = getUserPathState(toolData, userId);
  const evaluated = evaluateChapters(chapters, masteryMap, userState, day);
  const daily = computeDailyStats(attempts, userId, userState, day);
  const masteryRecords = masteryMap instanceof Map
    ? Array.from(masteryMap.values())
    : Object.values(masteryMap || {});
  const forecast = computeForecast(masteryRecords, evaluated.activeQuestionIds, day);

  const publicChapters = evaluated.chapters.map(chapter => ({
    ...chapter,
    units: (chapter.units || []).map(({ questionIds, ...publicUnit }) => publicUnit)
  }));

  return {
    today: day,
    daily,
    forecast,
    currentUnitId: evaluated.currentUnitId,
    totalUnits: evaluated.totalUnits,
    unlockedCount: evaluated.unlockedCount,
    crownedCount: evaluated.crownedCount,
    chapters: publicChapters
  };
}

function getQuestionFromMap(questionById, questionId) {
  if (!questionById) return null;
  if (typeof questionById.get === 'function') {
    return questionById.get(String(questionId)) || questionById.get(questionId) || null;
  }
  return questionById[String(questionId)] || null;
}

function selectPathQuestions({ mode, unitId, count, chapters, questionById, masteryMap, userState, today, shuffleFn }) {
  const day = today || hkDate();
  const normalizedMode = ['smart', 'unit', 'review', 'placement'].includes(mode) ? mode : 'smart';
  const targetCount = clamp(parseInt(count, 10) || (userState && userState.preferredCount) || 10, 1, 30);
  const doShuffle = typeof shuffleFn === 'function' ? shuffleFn : (list => list.slice());
  const evaluated = evaluateChapters(chapters, masteryMap, userState, day);

  const selected = [];
  const used = new Set();

  function addQuestion(question, srsTag) {
    if (!question) return false;
    const key = String(question.question_id);
    if (used.has(key)) return false;
    used.add(key);
    selected.push({ question, srsTag });
    return true;
  }

  function unitQuestions(unit) {
    const list = [];
    for (const qId of (unit.questionIds || [])) {
      const q = getQuestionFromMap(questionById, qId);
      if (q) list.push(q);
    }
    return list;
  }

  const allQuestions = [];
  const allSeen = new Set();
  for (const unit of evaluated.flatUnits) {
    for (const q of unitQuestions(unit)) {
      const key = String(q.question_id);
      if (allSeen.has(key)) continue;
      allSeen.add(key);
      allQuestions.push(q);
    }
  }

  function buildResult(unit, notice) {
    const reviewCount = selected.filter(
      item => item.srsTag === 'wrong_review' || item.srsTag === 'due_review' || item.srsTag === 'cross_review'
    ).length;
    const newCount = selected.filter(item => item.srsTag === 'new').length;
    return {
      selected,
      unit: unit || null,
      reviewCount,
      newCount,
      notice: notice || ''
    };
  }

  if (normalizedMode === 'placement') {
    const unit = evaluated.flatUnits.find(u => String(u.id) === String(unitId));
    if (!unit) return { error: '關卡不存在', status: 404 };
    const pool = unitQuestions(unit);
    if (!pool.length) return { error: '此關卡暫時沒有題目', status: 400 };
    const fresh = [];
    const rest = [];
    for (const q of pool) {
      const rec = getMasteryRecord(masteryMap, q.question_id);
      if (!rec || !rec.total_attempts) fresh.push(q);
      else rest.push(q);
    }
    const target = Math.min(5, pool.length);
    const ordered = doShuffle(fresh).concat(doShuffle(rest));
    for (const q of ordered) {
      if (selected.length >= target) break;
      addQuestion(q, 'placement');
    }
    return buildResult(unit, '');
  }

  if (normalizedMode === 'review') {
    const dueList = [];
    for (const q of allQuestions) {
      const rec = getMasteryRecord(masteryMap, q.question_id);
      if (isDue(rec, day)) {
        dueList.push({ q, rec, wrong: isWrongDue(rec, day), score: reviewPriorityScore(rec, day) });
      }
    }
    dueList.sort((a, b) =>
      b.score - a.score ||
      String(a.rec.last_practiced_at || '').localeCompare(String(b.rec.last_practiced_at || ''))
    );

    const dueTodayCount = dueList.length;
    for (const item of dueList) {
      if (selected.length >= targetCount) break;
      addQuestion(item.q, item.wrong ? 'wrong_review' : 'due_review');
    }

    if (selected.length < targetCount) {
      const reinforceWrong = [];
      const reinforceOld = [];
      for (const q of allQuestions) {
        const key = String(q.question_id);
        if (used.has(key)) continue;
        const rec = getMasteryRecord(masteryMap, key);
        if (!rec || !rec.total_attempts) continue;
        if ((Number(rec.total_wrong) || 0) > 0 && (Number(rec.box_level) || 0) < 3) {
          reinforceWrong.push({ q, rec, score: reviewPriorityScore(rec, day) });
        } else {
          reinforceOld.push({ q, rec });
        }
      }
      reinforceWrong.sort((a, b) => b.score - a.score);
      for (const item of reinforceWrong) {
        if (selected.length >= targetCount) break;
        addQuestion(item.q, 'reinforce');
      }
      reinforceOld.sort((a, b) =>
        String(a.rec.last_practiced_at || '').localeCompare(String(b.rec.last_practiced_at || ''))
      );
      for (const item of reinforceOld) {
        if (selected.length >= targetCount) break;
        addQuestion(item.q, 'reinforce');
      }
    }

    if (!selected.length) {
      return { error: '還沒有已練習的題目可複習，先開始自主進階吧！', status: 400 };
    }
    const notice = dueTodayCount === 0
      ? '今日到期複習已清空！已為你精選最值得鞏固的題目。'
      : '';
    return buildResult(null, notice);
  }

  if (normalizedMode === 'unit') {
    const unit = evaluated.flatUnits.find(u => String(u.id) === String(unitId));
    if (!unit) return { error: '關卡不存在', status: 404 };
    if (!unit.unlocked) {
      return { error: '此關卡尚未解鎖，完成上一關或參加跳級測試即可解鎖', status: 400 };
    }
    const pool = unitQuestions(unit);
    if (!pool.length) return { error: '此關卡暫時沒有題目', status: 400 };
    const unitQIdSet = new Set(pool.map(q => String(q.question_id)));

    // 1. 本關到期錯題
    const unitWrongDue = [];
    const unitOtherDue = [];
    for (const q of pool) {
      const rec = getMasteryRecord(masteryMap, q.question_id);
      if (!isDue(rec, day)) continue;
      const entry = { q, rec, score: reviewPriorityScore(rec, day) };
      if (isWrongDue(rec, day)) unitWrongDue.push(entry);
      else unitOtherDue.push(entry);
    }
    unitWrongDue.sort((a, b) => b.score - a.score);
    unitOtherDue.sort((a, b) => b.score - a.score);

    for (const item of unitWrongDue) {
      if (selected.length >= targetCount) break;
      addQuestion(item.q, 'wrong_review');
    }
    // 2. 本關其他到期複習題
    for (const item of unitOtherDue) {
      if (selected.length >= targetCount) break;
      addQuestion(item.q, 'due_review');
    }
    // 3. 跨關卡緊急到期錯題
    const crossLimit = Math.min(3, Math.floor(targetCount * 0.25));
    if (crossLimit > 0 && selected.length < targetCount) {
      const crossWrongDue = [];
      for (const q of allQuestions) {
        if (unitQIdSet.has(String(q.question_id))) continue;
        const rec = getMasteryRecord(masteryMap, q.question_id);
        if (isWrongDue(rec, day)) {
          crossWrongDue.push({ q, rec, score: reviewPriorityScore(rec, day) });
        }
      }
      crossWrongDue.sort((a, b) => b.score - a.score);
      let crossAdded = 0;
      for (const item of crossWrongDue) {
        if (crossAdded >= crossLimit || selected.length >= targetCount) break;
        if (addQuestion(item.q, 'cross_review')) crossAdded += 1;
      }
    }
    // 4. 本關未練新題（按原本順序）
    for (const q of pool) {
      if (selected.length >= targetCount) break;
      const rec = getMasteryRecord(masteryMap, q.question_id);
      if (!rec || !rec.total_attempts) {
        addQuestion(q, 'new');
      }
    }
    // 5. 本關已練但未掌握題
    if (selected.length < targetCount) {
      const inProgress = [];
      for (const q of pool) {
        if (used.has(String(q.question_id))) continue;
        const rec = getMasteryRecord(masteryMap, q.question_id);
        if (rec && rec.total_attempts > 0 && (Number(rec.box_level) || 0) < 3) {
          inProgress.push({ q, rec });
        }
      }
      inProgress.sort((a, b) =>
        (Number(a.rec.box_level) || 0) - (Number(b.rec.box_level) || 0) ||
        String(a.rec.last_practiced_at || '').localeCompare(String(b.rec.last_practiced_at || ''))
      );
      for (const item of inProgress) {
        if (selected.length >= targetCount) break;
        addQuestion(item.q, 'reinforce');
      }
    }
    // 6. 若仍不足（例如本關已全部掌握），抽本關最久未練題
    if (selected.length < targetCount) {
      const rest = [];
      for (const q of pool) {
        if (used.has(String(q.question_id))) continue;
        const rec = getMasteryRecord(masteryMap, q.question_id);
        rest.push({ q, rec });
      }
      rest.sort((a, b) =>
        String((a.rec && a.rec.last_practiced_at) || '').localeCompare(
          String((b.rec && b.rec.last_practiced_at) || '')
        )
      );
      for (const item of rest) {
        if (selected.length >= targetCount) break;
        addQuestion(item.q, 'reinforce');
      }
    }

    return buildResult(unit, '');
  }

  // mode === 'smart'
  const currentUnit = evaluated.currentUnit;
  const unlockedUnits = evaluated.flatUnits.filter(u => u.unlocked);
  const currentIndex = currentUnit ? unlockedUnits.findIndex(u => String(u.id) === String(currentUnit.id)) : -1;
  const orderedUnits = currentIndex >= 0
    ? [unlockedUnits[currentIndex]]
      .concat(unlockedUnits.slice(currentIndex + 1))
      .concat(unlockedUnits.slice(0, currentIndex))
    : unlockedUnits.slice();

  const reviewQuota = Math.max(1, Math.round(targetCount * 0.45));
  const allDue = [];
  for (const q of allQuestions) {
    const rec = getMasteryRecord(masteryMap, q.question_id);
    if (isDue(rec, day)) {
      allDue.push({ q, rec, wrong: isWrongDue(rec, day), score: reviewPriorityScore(rec, day) });
    }
  }
  allDue.sort((a, b) =>
    Number(b.wrong) - Number(a.wrong) ||
    b.score - a.score ||
    String(a.rec.last_practiced_at || '').localeCompare(String(b.rec.last_practiced_at || ''))
  );

  let reviewTaken = 0;
  for (const item of allDue) {
    if (reviewTaken >= reviewQuota || selected.length >= targetCount) break;
    if (addQuestion(item.q, item.wrong ? 'wrong_review' : 'due_review')) reviewTaken += 1;
  }

  // 剩餘名額從已解鎖關卡補未練新題
  for (const unit of orderedUnits) {
    if (selected.length >= targetCount) break;
    for (const q of unitQuestions(unit)) {
      if (selected.length >= targetCount) break;
      const rec = getMasteryRecord(masteryMap, q.question_id);
      if (!rec || !rec.total_attempts) {
        addQuestion(q, 'new');
      }
    }
  }

  // 再補已解鎖關卡未掌握進行中題
  for (const unit of orderedUnits) {
    if (selected.length >= targetCount) break;
    const inProgress = [];
    for (const q of unitQuestions(unit)) {
      if (used.has(String(q.question_id))) continue;
      const rec = getMasteryRecord(masteryMap, q.question_id);
      if (rec && rec.total_attempts > 0 && (Number(rec.box_level) || 0) < 3) {
        inProgress.push({ q, rec });
      }
    }
    inProgress.sort((a, b) =>
      (Number(a.rec.box_level) || 0) - (Number(b.rec.box_level) || 0) ||
      String(a.rec.last_practiced_at || '').localeCompare(String(b.rec.last_practiced_at || ''))
    );
    for (const item of inProgress) {
      if (selected.length >= targetCount) break;
      addQuestion(item.q, 'reinforce');
    }
  }

  // 若仍有空位，補其餘到期題
  if (selected.length < targetCount) {
    for (const item of allDue) {
      if (selected.length >= targetCount) break;
      addQuestion(item.q, item.wrong ? 'wrong_review' : 'due_review');
    }
  }

  // 若已解鎖關卡題數仍不足，依課程順序預覽補足後續關卡未練新題（不會誤解鎖關卡）
  if (selected.length < targetCount) {
    for (const unit of evaluated.flatUnits) {
      if (selected.length >= targetCount) break;
      if (unit.unlocked) continue;
      for (const q of unitQuestions(unit)) {
        if (selected.length >= targetCount) break;
        const rec = getMasteryRecord(masteryMap, q.question_id);
        if (!rec || !rec.total_attempts) {
          addQuestion(q, 'new');
        }
      }
    }
  }

  // 若全題庫新題也用完，再補最久未練題
  if (selected.length < targetCount) {
    const restPool = [];
    const seen = new Set();
    for (const unit of orderedUnits.concat(evaluated.flatUnits.filter(u => !u.unlocked))) {
      for (const q of unitQuestions(unit)) {
        const key = String(q.question_id);
        if (used.has(key) || seen.has(key)) continue;
        seen.add(key);
        restPool.push({ q, rec: getMasteryRecord(masteryMap, key) });
      }
    }
    restPool.sort((a, b) =>
      String((a.rec && a.rec.last_practiced_at) || '').localeCompare(
        String((b.rec && b.rec.last_practiced_at) || '')
      )
    );
    for (const item of restPool) {
      if (selected.length >= targetCount) break;
      addQuestion(item.q, 'reinforce');
    }
  }

  if (!selected.length) {
    return { error: '目前暫時沒有可練習的題目', status: 400 };
  }

  return buildResult(currentUnit, '');
}

module.exports = {
  SRS_INTERVALS,
  addDays,
  diffDays,
  effectiveSrs,
  updateSrs,
  isDue,
  isWrongDue,
  reviewPriorityScore,
  getUserPathState,
  updateUserPathPrefs,
  computeDailyStats,
  computeForecast,
  buildPathOverview,
  selectPathQuestions,
  formatNextReviewLabel
};
