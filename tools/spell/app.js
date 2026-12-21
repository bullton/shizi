(function () {
  'use strict';

  const state = {
    user: null,
    overview: null,
    nodes: [],
    tasks: [],
    levelFilter: 0,
    hallTab: 'path',
    path: null,
    pathLoading: false,
    pathError: '',
    selectedSeaId: '',
    expandedUnitId: null,
    showAllCoreSegments: false,
    startingPath: false,
    savingPrefs: false,
    lastPathParams: null,
    summarySeq: 0,
    mode: 'child',
    view: 'hall',
    round: null,
    summary: null,
    lastRound: null,
    sound: true,
    audioManifest: null,
    audioLoading: null,
    audioCurrent: null,
    hasInteracted: false,
    parentTab: 'tasks',
    adminTasks: [],
    adminUsers: [],
    adminStats: null,
    adminStatsLoading: false,
    statsUserId: null,
    adminForm: {
      name: '',
      themes: new Set(),
      level: 0,
      batchSize: 8,
      assign: 'all',
      users: new Set()
    },
    bank: {
      loaded: false,
      loading: false,
      theme: '',
      level: 0,
      q: '',
      offset: 0,
      limit: 40,
      total: 0,
      words: []
    },
    busy: false
  };

  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  const els = {
    locked: $('#locked'),
    childView: $('#child-view'),
    parentView: $('#parent-view'),
    hallView: $('#hall-view'),
    roundView: $('#round-view'),
    summaryView: $('#summary-view'),
    modeSwitch: $('#mode-switch'),
    userChip: $('#user-chip'),
    soundBtn: $('#sound-btn'),
    helloName: $('#hello-name'),
    heroStats: $('#hero-stats'),
    hallTabPath: $('#hall-tab-path'),
    hallTabTasks: $('#hall-tab-tasks'),
    hallTabFree: $('#hall-tab-free'),
    tasksTabBadge: $('#tasks-tab-badge'),
    hallPathPanel: $('#hall-path-panel'),
    hallTasksPanel: $('#hall-tasks-panel'),
    hallFreePanel: $('#hall-free-panel'),
    pathDashboard: $('#path-dashboard'),
    seaTabs: $('#sea-tabs'),
    pathMap: $('#path-map'),
    taskGrid: $('#task-grid'),
    themeGrid: $('#theme-grid'),
    levelFilter: $('#level-filter'),
    quitRound: $('#quit-round'),
    hallParentBtn: $('#hall-parent-btn'),
    parentChildBtn: $('#parent-child-btn'),
    parentStats: $('#parent-stats'),
    themeTree: $('#theme-tree'),
    treeCount: $('#tree-count'),
    parentTasks: $('#parent-tasks'),
    parentAnalytics: $('#parent-analytics'),
    parentBank: $('#parent-bank'),
    roundProgressText: $('#round-progress-text'),
    roundProgressBar: $('#round-progress-bar'),
    comboPill: $('#combo-pill'),
    wordTheme: $('#word-theme'),
    wordLevel: $('#word-level'),
    wordSrsTag: $('#word-srs-tag'),
    wordMeaning: $('#word-meaning'),
    wordPos: $('#word-pos'),
    wordIpa: $('#word-ipa'),
    playWord: $('#play-word'),
    slotRow: $('#slot-row'),
    tray: $('#tray'),
    shuffleBlocks: $('#shuffle-blocks'),
    checkAnswer: $('#check-answer'),
    revealAnswer: $('#reveal-answer'),
    roundHint: $('#round-hint'),
    wordCardBackdrop: $('#word-card-backdrop'),
    wordCard: $('#word-card'),
    cardRibbon: $('#card-ribbon'),
    cardEyebrow: $('#card-eyebrow'),
    cardWord: $('#card-word'),
    cardSound: $('#card-sound'),
    cardSyllables: $('#card-syllables'),
    cardPos: $('#card-pos'),
    cardMeaning: $('#card-meaning'),
    cardIpa: $('#card-ipa'),
    cardForms: $('#card-forms'),
    cardExample: $('#card-example'),
    cardMastery: $('#card-mastery'),
    cardNext: $('#card-next'),
    summaryTitle: $('#summary-title'),
    summarySub: $('#summary-sub'),
    summaryBanner: $('#summary-banner'),
    summaryStats: $('#summary-stats'),
    summaryProgress: $('#summary-progress'),
    summaryWrong: $('#summary-wrong'),
    summaryAgain: $('#summary-again'),
    summaryBack: $('#summary-back'),
    toast: $('#toast')
  };

  let toastTimer = null;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));
  }

  function fmtInt(value) {
    const number = Number(value);
    return Number.isFinite(number) ? String(Math.round(number)) : '0';
  }

  function fmtPct(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return '0';
    return String(Math.round(number * 10) / 10).replace(/\.0$/, '');
  }

  function avgTimeText(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || number <= 0) return '—';
    if (number < 1000) return Math.round(number) + ' ms';
    return (Math.round(number / 100) / 10).toFixed(1) + ' 秒';
  }

  function dateText(value) {
    if (!value) return '還沒開始';
    try {
      return new Date(value).toLocaleDateString('zh-HK', { month: 'numeric', day: 'numeric' });
    } catch (error) {
      return '';
    }
  }

  function toast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { els.toast.hidden = true; }, 3000);
  }

  async function request(url, options) {
    const config = Object.assign({
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }
    }, options || {});
    if (config.body && typeof config.body !== 'string') config.body = JSON.stringify(config.body);
    const response = await fetch(url, config);
    const text = await response.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch (error) { data = null; }
    }
    if (!response.ok) {
      const error = new Error((data && data.error) || '請求失敗');
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function api(path, options) {
    return request('/api/spell' + path, options);
  }

  function isAdmin() {
    return state.user && state.user.role === 'admin';
  }

  function nodeTitle(id) {
    const node = state.nodes.find(item => item.node_id === id);
    return node ? node.title : id;
  }

  function nodeById(id) {
    return state.nodes.find(item => item.node_id === id) || null;
  }

  /* ===== Sound ===== */
  let _voiceWarmed = false;
  let _englishVoice;
  let _voiceWarned = false;

  function warmUpVoices() {
    if (!('speechSynthesis' in window)) return;
    if (_voiceWarmed) return;
    _voiceWarmed = true;
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      _englishVoice = null;
      window.speechSynthesis.getVoices();
    };
  }

  function pickEnglishVoice() {
    const wanted = state.user && state.user.voiceEn;
    if (wanted) {
      const voices = window.speechSynthesis.getVoices() || [];
      const found = voices.find(v => v.name === wanted)
        || voices.find(v => String(v.name).toLowerCase() === String(wanted).toLowerCase());
      if (found) return found;
      if (!_voiceWarned) {
        _voiceWarned = true;
        toast('此裝置沒有「' + wanted + '」，已改用預設英文聲音');
      }
    }
    if (_englishVoice) return _englishVoice;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const novelty = /bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|kathy|ralph|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley/i;
    const preferred = /^(samantha|alex|ava|allison|susan|daniel|karen|moira|serena|google us english|google uk english|microsoft .*(aria|jenny|guy|libby|sonia|ryan))/i;
    const english = voices.filter(v => /^en([-_]|$)/i.test(v.lang) && !novelty.test(v.name));
    const us = english.filter(v => /^en[-_]US/i.test(v.lang));
    const gb = english.filter(v => /^en[-_]GB/i.test(v.lang));

    _englishVoice = us.find(v => preferred.test(v.name))
      || gb.find(v => preferred.test(v.name))
      || us.find(v => v.localService)
      || us[0]
      || gb[0]
      || english.find(v => v.localService)
      || english[0]
      || null;
    return _englishVoice;
  }

  function stopAudio() {
    if (state.audioCurrent) {
      state.audioCurrent.pause();
      state.audioCurrent = null;
    }
  }

  function loadAudioManifest() {
    if (state.audioManifest) return Promise.resolve(state.audioManifest);
    if (state.audioLoading) return state.audioLoading;
    state.audioLoading = fetch(new URL('audio/manifest.json', document.baseURI), { cache: 'no-cache' })
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        if (data && data.words) state.audioManifest = data;
        return state.audioManifest;
      })
      .catch(() => null);
    return state.audioLoading;
  }

  function audioUrl(kind, text) {
    const manifest = state.audioManifest;
    if (!manifest) return '';
    const files = manifest[kind];
    if (!files) return '';
    const file = files[String(text).toLowerCase()];
    return file ? new URL('audio/' + file, document.baseURI).href : '';
  }

  function speakTTS(text, rate) {
    if (!('speechSynthesis' in window)) return;
    try {
      warmUpVoices();
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(String(text));
      const voice = pickEnglishVoice();
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = 'en-US';
      }
      utterance.rate = rate || 0.86;
      utterance.pitch = 1;
      synth.speak(utterance);
    } catch (error) {
      /* ignore */
    }
  }

  function playClip(kind, text, rate) {
    if (!state.sound) return false;
    if (state.user && state.user.voiceEn) return false;
    const url = audioUrl(kind, text);
    if (!url) return false;
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      stopAudio();
      const audio = new Audio(url);
      audio.preload = 'auto';
      state.audioCurrent = audio;
      const clear = () => {
        if (state.audioCurrent === audio) state.audioCurrent = null;
      };
      audio.addEventListener('ended', clear, { once: true });
      audio.addEventListener('error', clear, { once: true });
      const playing = audio.play();
      if (playing && typeof playing.catch === 'function') {
        playing.catch(() => {
          clear();
          speakTTS(text, rate);
        });
      }
      return true;
    } catch (error) {
      stopAudio();
      return false;
    }
  }

  function speak(text, rate, kind) {
    if (!state.sound || !text) return;
    if (playClip(kind || 'words', text, rate)) return;
    speakTTS(text, rate);
  }

  warmUpVoices();
  loadAudioManifest();

  function speakCurrent() {
    if (!state.round || !state.round.current) return;
    speak(state.round.current.say || '', 0.86);
  }

  function speakSyllable(text) {
    if (!text || String(text).length < 2) return;
    speak(text, 0.8, 'syllables');
  }

  /* ===== Boot ===== */
  async function boot() {
    try {
      const me = await request('/api/me');
      state.user = me;
      await loadOverview();
      if (isAdmin()) await loadAdminData();
      showApp();
      renderAll();
    } catch (error) {
      if (error.status === 401) {
        showLocked();
        return;
      }
      showApp();
      renderAll();
      toast(error.message || '載入失敗，請重新整理');
    }
  }

  function showLocked() {
    els.locked.hidden = false;
    els.childView.hidden = true;
    els.parentView.hidden = true;
    els.modeSwitch.hidden = true;
    els.userChip.hidden = true;
  }

  function showApp() {
    els.locked.hidden = true;
    els.childView.hidden = false;
    els.modeSwitch.hidden = !isAdmin();
    els.hallParentBtn.hidden = !isAdmin();
    els.userChip.hidden = false;
    els.userChip.textContent = (state.user.avatar || '🐚') + ' ' + (state.user.nickname || state.user.username);
  }

  async function loadOverview() {
    const [overview, pathData] = await Promise.all([
      api('/overview'),
      api('/path').catch(error => {
        if (error && error.status === 401) throw error;
        return { __error: error };
      })
    ]);
    state.overview = overview;
    state.nodes = Array.isArray(overview.nodes) ? overview.nodes : [];
    state.tasks = Array.isArray(overview.tasks) ? overview.tasks : [];
    if (pathData && pathData.__error) {
      state.pathError = (pathData.__error && pathData.__error.message) || '航海進階暫時載入失敗';
      if (!state.path) state.path = null;
    } else {
      state.path = pathData || null;
      state.pathError = '';
      ensureSelectedSea();
    }
  }

  function ensureSelectedSea() {
    const chapters = (state.path && Array.isArray(state.path.chapters)) ? state.path.chapters : [];
    if (!chapters.length) return;
    if (state.selectedSeaId && chapters.some(ch => String(ch.id) === String(state.selectedSeaId))) return;
    const currentId = state.path && state.path.currentUnitId;
    if (currentId) {
      const found = chapters.find(ch => (ch.units || []).some(u => String(u.id) === String(currentId)));
      if (found) {
        state.selectedSeaId = found.id;
        return;
      }
    }
    state.selectedSeaId = chapters[0].id;
  }

  async function reloadPath() {
    if (state.pathLoading) return;
    state.pathLoading = true;
    state.pathError = '';
    renderHall();
    try {
      const data = await api('/path');
      state.path = data || null;
      state.pathError = '';
      ensureSelectedSea();
    } catch (error) {
      if (error.status === 401) {
        showLocked();
        return;
      }
      state.pathError = error.message || '航海進階載入失敗';
      toast(state.pathError);
    } finally {
      state.pathLoading = false;
      renderHall();
    }
  }

  async function refreshOverview() {
    try {
      await loadOverview();
      renderAll();
    } catch (error) {
      toast(error.message || '更新進度失敗');
    }
  }

  async function loadAdminData() {
    if (!isAdmin()) return;
    try {
      const [tasks, users] = await Promise.all([
        api('/admin/tasks'),
        request('/api/platform/users')
      ]);
      state.adminTasks = Array.isArray(tasks) ? tasks : [];
      state.adminUsers = Array.isArray(users) ? users : [];
    } catch (error) {
      state.adminTasks = [];
      state.adminUsers = [];
      toast(error.message || '載入管理資料失敗');
    }
  }

  /* ===== Render ===== */
  function renderAll() {
    if (!state.user) return;
    els.soundBtn.classList.toggle('is-off', !state.sound);
    els.soundBtn.textContent = state.sound ? '♪' : '♪';
    if (state.mode === 'parent') {
      els.childView.hidden = true;
      els.parentView.hidden = false;
      renderParent();
    } else {
      els.parentView.hidden = true;
      els.childView.hidden = false;
      if (state.view === 'round') {
        els.hallView.hidden = true;
        els.roundView.hidden = false;
        els.summaryView.hidden = true;
        renderRound();
      } else if (state.view === 'summary') {
        els.hallView.hidden = true;
        els.roundView.hidden = true;
        els.summaryView.hidden = false;
        renderSummary();
      } else {
        els.hallView.hidden = false;
        els.roundView.hidden = true;
        els.summaryView.hidden = true;
        renderHall();
      }
    }
  }

  function heroStat(value, unit, label) {
    return '<div class="hero-stat"><strong>' + esc(value) + (unit ? '<small>' + esc(unit) + '</small>' : '') +
      '</strong><span>' + esc(label) + '</span></div>';
  }

  function srsTagMeta(tag) {
    if (!tag) return null;
    if (tag === 'wrong_review' || tag === 'cross_review') {
      return { label: '🔁 錯題重練', cls: 'is-wrong' };
    }
    if (tag === 'due_review') {
      return { label: '📅 到期複習', cls: 'is-due' };
    }
    if (tag === 'new') {
      return { label: '✨ 新詞探索', cls: 'is-new' };
    }
    if (tag === 'placement') {
      return { label: '🚀 跳級測試', cls: 'is-placement' };
    }
    return null;
  }

  function isCoreUnit(unit) {
    if (!unit) return false;
    if (unit.isCore === true || unit.kind === 'core' || unit.group === 'core' || unit.section === 'core') return true;
    const id = String(unit.id || '').toLowerCase();
    const title = String(unit.title || '');
    return id.includes('core') || title.includes('核心詞') || title.includes('核心航段');
  }

  function starsHTML(count) {
    const filled = Math.max(0, Math.min(3, Number(count) || 0));
    let out = '<span class="path-stars" aria-label="星級 ' + filled + ' / 3">';
    for (let i = 0; i < 3; i += 1) {
      out += i < filled ? '<span class="star-on">★</span>' : '<span class="star-off">★</span>';
    }
    out += '</span>';
    return out;
  }

  function syncHallTabs() {
    const tab = state.hallTab || 'path';
    const mapping = [
      { key: 'path', btn: els.hallTabPath, panel: els.hallPathPanel },
      { key: 'tasks', btn: els.hallTabTasks, panel: els.hallTasksPanel },
      { key: 'free', btn: els.hallTabFree, panel: els.hallFreePanel }
    ];
    mapping.forEach(item => {
      const active = tab === item.key;
      if (item.btn) {
        item.btn.classList.toggle('is-active', active);
        item.btn.setAttribute('aria-selected', active ? 'true' : 'false');
      }
      if (item.panel) item.panel.hidden = !active;
    });
    if (els.tasksTabBadge) {
      const pending = (state.tasks || []).filter(task => !(Number(task.total) > 0 && Number(task.mastered) >= Number(task.total))).length;
      if (pending > 0) {
        els.tasksTabBadge.textContent = String(pending);
        els.tasksTabBadge.hidden = false;
      } else {
        els.tasksTabBadge.hidden = true;
      }
    }
  }

  function renderPathDashboard(path) {
    if (!els.pathDashboard) return;
    const daily = path.daily || {};
    const forecast = path.forecast || {};
    const todayPracticed = Number(daily.todayPracticed) || 0;
    const dailyGoal = Number(daily.dailyGoal) || 15;
    const preferredCount = Number(daily.preferredCount) || 10;
    const goalPct = Math.max(0, Math.min(100, Number(daily.goalPct) || (dailyGoal ? Math.round((todayPracticed / dailyGoal) * 100) : 0)));
    const goalMet = !!daily.goalMet || todayPracticed >= dailyGoal;
    const streakDays = Number(daily.streakDays) || 0;
    const practicedToday = !!daily.practicedToday;
    const dueToday = Number(forecast.dueToday) || 0;
    const wrongDueToday = Number(forecast.wrongDueToday) || 0;
    const dueTomorrow = Number(forecast.dueTomorrow) || 0;
    const dueNext7Days = Number(forecast.dueNext7Days) || 0;

    const goalOptions = [10, 15, 20, 30].map(goal =>
      '<button type="button" class="pref-pill' + (dailyGoal === goal ? ' is-active' : '') + '" data-pref-goal="' + goal + '"' + (state.savingPrefs ? ' disabled' : '') + ' aria-pressed="' + (dailyGoal === goal ? 'true' : 'false') + '">' + goal + ' 詞</button>'
    ).join('');

    const countOptions = [
      { value: 5, label: '⚡ 快速 5 詞' },
      { value: 10, label: '🧭 標準 10 詞' },
      { value: 15, label: '🚀 衝刺 15 詞' }
    ].map(item =>
      '<button type="button" class="count-pill' + (preferredCount === item.value ? ' is-active' : '') + '" data-pref-count="' + item.value + '"' + (state.savingPrefs ? ' disabled' : '') + ' aria-pressed="' + (preferredCount === item.value ? 'true' : 'false') + '">' + item.label + '</button>'
    ).join('');

    const streakHTML = streakDays > 0
      ? '<span class="streak-pill' + (!practicedToday ? ' is-remind' : '') + '">🔥 連續 ' + streakDays + ' 天' + (!practicedToday ? ' · 練 1 局延續連勝' : '') + '</span>'
      : '<span class="streak-pill">🧭 今天啟航第 1 天連勝</span>';

    const wrongPart = wrongDueToday > 0
      ? '（含錯詞 <strong class="forecast-wrong">' + wrongDueToday + '</strong>）'
      : '';

    els.pathDashboard.innerHTML =
      '<div class="path-dashboard">' +
        '<div class="path-dash-top">' +
          '<div class="path-goal-card">' +
            '<div class="path-goal-head">' +
              '<p class="path-goal-title">今日已練 <strong>' + todayPracticed + '</strong> / ' + dailyGoal + ' 詞</p>' +
              (goalMet ? '<span class="goal-met-pill">🎉 今日達標！</span>' : '') +
              streakHTML +
            '</div>' +
            '<div class="path-goal-track' + (goalMet ? ' is-met' : '') + '" role="progressbar" aria-valuenow="' + goalPct + '" aria-valuemin="0" aria-valuemax="100" aria-label="今日航海進度">' +
              '<span style="width:' + goalPct + '%"></span>' +
            '</div>' +
            '<div class="pref-row">' +
              '<span class="pref-label">每日目標：</span>' +
              '<div class="pref-pills" role="group" aria-label="每日目標詞數">' + goalOptions + '</div>' +
            '</div>' +
            '<div class="path-summary-mini">' +
              '<span>🔓 已解鎖 ' + fmtInt(path.unlockedCount) + ' / ' + fmtInt(path.totalUnits) + ' 關</span>' +
              '<span>👑 皇冠 ' + fmtInt(path.crownedCount) + ' 關</span>' +
            '</div>' +
          '</div>' +
          '<div class="path-dash-actions">' +
            '<div class="count-picker" role="group" aria-label="每輪詞量">' + countOptions + '</div>' +
            '<div class="path-cta-group">' +
              '<button type="button" class="btn btn-primary" data-path-start="smart"' + (state.startingPath ? ' disabled' : '') + '>🎯 繼續智能進階</button>' +
              '<button type="button" class="btn btn-review" data-path-start="review"' + (state.startingPath ? ' disabled' : '') + '>🔁 錯題與到期複習' + (dueToday > 0 ? ' <span class="action-badge">' + dueToday + '</span>' : '') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="path-forecast" aria-live="polite">' +
          '<span>📅 今日待複習 <strong>' + dueToday + '</strong> 詞' + wrongPart + '</span>' +
          '<span class="path-forecast-dot" aria-hidden="true">·</span>' +
          '<span>明日預計 <strong>' + dueTomorrow + '</strong> 詞</span>' +
          '<span class="path-forecast-dot" aria-hidden="true">·</span>' +
          '<span>未來 7 日 <strong>' + dueNext7Days + '</strong> 詞</span>' +
        '</div>' +
      '</div>';
  }

  function renderSeaTabs(path) {
    if (!els.seaTabs) return;
    const chapters = Array.isArray(path.chapters) ? path.chapters : [];
    if (!chapters.length) {
      els.seaTabs.innerHTML = '';
      return;
    }
    ensureSelectedSea();
    els.seaTabs.innerHTML = '<div class="sea-tabs" role="tablist" aria-label="選擇海域">' + chapters.map(ch => {
      const active = String(ch.id) === String(state.selectedSeaId);
      const total = Number(ch.total) || 0;
      const mastered = Number(ch.mastered) || 0;
      const pct = total ? Math.max(0, Math.min(100, Math.round((mastered / total) * 100))) : 0;
      return '<button type="button" class="sea-tab' + (active ? ' is-active' : '') + '" data-sea-tab="' + esc(ch.id) + '" role="tab" aria-selected="' + (active ? 'true' : 'false') + '">' +
        '<strong>' + esc(ch.title) + '</strong>' +
        '<span>已掌握 ' + fmtInt(mastered) + ' / ' + fmtInt(total) + ' 詞（' + pct + '%）</span>' +
        '<span class="sea-tab-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' +
      '</button>';
    }).join('') + '</div>';
  }

  function unitPopoverHTML(unit, preferredCount) {
    const dueCount = Number(unit.dueCount) || 0;
    const wrongDueCount = Number(unit.wrongDueCount) || 0;
    const previewWords = Array.isArray(unit.previewWords) ? unit.previewWords.slice(0, 6) : [];
    const wordsHTML = previewWords.length
      ? '<div class="preview-words" aria-label="預覽單詞">' + previewWords.map(w => '<span class="preview-word-chip">' + esc(w) + '</span>').join('') + '</div>'
      : '';
    const sub = unit.subtitle ? '<p class="path-popover-sub">' + esc(unit.subtitle) + '</p>' : '';

    if (unit.unlocked) {
      return '<div class="path-popover" role="region" aria-label="' + esc(unit.title) + ' 關卡詳情">' +
        '<div class="path-popover-head">' +
          '<h4>' + esc(unit.title) + '</h4>' +
          '<button type="button" class="path-popover-close" data-unit-close aria-label="關閉">×</button>' +
        '</div>' +
        sub + wordsHTML +
        '<div class="path-popover-stats">' +
          '<span>已掌握 ' + fmtInt(unit.mastered) + ' / ' + fmtInt(unit.total) + ' 詞</span>' +
          (dueCount > 0 ? '<span style="color:var(--coral)">待複習 ' + dueCount + ' 詞' + (wrongDueCount > 0 ? '（含錯詞 ' + wrongDueCount + '）' : '') + '</span>' : '') +
        '</div>' +
        '<button type="button" class="btn btn-primary" data-path-unit-start="' + esc(unit.id) + '"' + (state.startingPath ? ' disabled' : '') + '>開始本關（' + preferredCount + ' 詞）</button>' +
      '</div>';
    }

    return '<div class="path-popover is-locked" role="region" aria-label="' + esc(unit.title) + ' 關卡未解鎖">' +
      '<div class="path-popover-head">' +
        '<h4>🔒 ' + esc(unit.title) + '</h4>' +
        '<button type="button" class="path-popover-close" data-unit-close aria-label="關閉">×</button>' +
      '</div>' +
      sub + wordsHTML +
      '<div class="path-popover-stats">' +
        '<span>完成上一關自動解鎖</span>' +
        '<span>共 ' + fmtInt(unit.total) + ' 詞</span>' +
      '</div>' +
      '<button type="button" class="btn btn-review" data-path-placement="' + esc(unit.id) + '"' + (state.startingPath ? ' disabled' : '') + '>🚀 參加跳級測試（5 詞 ≥ 80% 解鎖）</button>' +
    '</div>';
  }

  function renderUnitSteps(units, startIdx, path, preferredCount) {
    const circumference = 2 * Math.PI * 38;
    return units.map((unit, idx) => {
      const displayNum = startIdx + idx + 1;
      const pos = idx % 4;
      const status = unit.status || (unit.unlocked ? 'active' : 'locked');
      const isCurrent = String(unit.id) === String(path.currentUnitId || '');
      const masteryPct = Math.max(0, Math.min(100, Number(unit.masteryPct) || 0));
      const ringPct = status === 'locked' ? 0 : masteryPct;
      const dashOffset = circumference * (1 - ringPct / 100);
      const dueCount = Number(unit.dueCount) || 0;
      const expanded = String(state.expandedUnitId || '') === String(unit.id);
      const centerIcon = status === 'crowned' ? '👑' : (status === 'locked' ? '🔒' : String(displayNum));

      return '<div class="path-step pos-' + pos + '">' +
        '<div class="path-node-wrap is-' + esc(status) + '">' +
          (isCurrent ? '<span class="path-start-flag" aria-hidden="true">起航</span>' : '') +
          '<button type="button" class="path-node is-' + esc(status) + (isCurrent ? ' is-current' : '') + '" data-unit-toggle="' + esc(unit.id) + '" aria-expanded="' + (expanded ? 'true' : 'false') + '" aria-label="' + esc(unit.title) + '，掌握 ' + fmtInt(unit.mastered) + ' / ' + fmtInt(unit.total) + ' 詞' + (status === 'locked' ? '，未解鎖' : '') + '">' +
            '<svg class="path-ring" viewBox="0 0 86 86" aria-hidden="true">' +
              '<circle class="path-ring-bg" cx="43" cy="43" r="38"></circle>' +
              '<circle class="path-ring-fill" cx="43" cy="43" r="38" stroke-dasharray="' + circumference.toFixed(2) + '" stroke-dashoffset="' + dashOffset.toFixed(2) + '"></circle>' +
            '</svg>' +
            '<span class="path-node-core" aria-hidden="true">' + centerIcon + '</span>' +
            (dueCount > 0 && unit.unlocked ? '<span class="node-due-dot" title="待複習 ' + dueCount + ' 詞">' + dueCount + '</span>' : '') +
          '</button>' +
          '<div class="path-node-label">' +
            '<span class="path-node-title">' + esc(unit.title) + '</span>' +
            '<div class="path-node-meta">' +
              '<span>' + fmtInt(unit.mastered) + '/' + fmtInt(unit.total) + ' 詞</span>' +
              (unit.unlocked ? starsHTML(unit.stars) : '') +
              (dueCount > 0 && unit.unlocked ? '<span class="due-mini-pill">待複習 ' + dueCount + '</span>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +
        (expanded ? unitPopoverHTML(unit, preferredCount) : '') +
      '</div>';
    }).join('');
  }

  function renderPathMap(path) {
    if (!els.pathMap) return;
    const chapters = Array.isArray(path.chapters) ? path.chapters : [];
    if (!chapters.length) {
      els.pathMap.innerHTML = '<div class="path-state-box"><h3>航海圖準備中</h3><p>目前還沒有可挑戰的海域關卡，可以先試試「主題自由挑」。</p></div>';
      return;
    }
    ensureSelectedSea();
    const chapter = chapters.find(ch => String(ch.id) === String(state.selectedSeaId)) || chapters[0];
    const units = Array.isArray(chapter.units) ? chapter.units : [];
    const preferredCount = Number((path.daily && path.daily.preferredCount) || 10);
    const chTotal = Number(chapter.total) || 0;
    const chMastered = Number(chapter.mastered) || 0;
    const chPct = chTotal ? Math.max(0, Math.min(100, Math.round((chMastered / chTotal) * 100))) : 0;

    const themeUnits = units.filter(u => !isCoreUnit(u));
    const coreUnits = units.filter(u => isCoreUnit(u));

    let bodyHTML = '';
    if (themeUnits.length && coreUnits.length) {
      bodyHTML += '<div class="path-zone-head"><strong>🏝️ 生活主題島</strong><span>' + themeUnits.length + ' 關</span></div>';
      bodyHTML += '<div class="path-track">' + renderUnitSteps(themeUnits, 0, path, preferredCount) + '</div>';

      let visibleCore = coreUnits;
      let coreStartOffset = themeUnits.length;
      let toggleBtn = '';
      if (coreUnits.length > 6) {
        if (!state.showAllCoreSegments) {
          let focusIdx = coreUnits.findIndex(u => String(u.id) === String(path.currentUnitId || ''));
          if (focusIdx < 0) focusIdx = coreUnits.findIndex(u => u.unlocked && u.status !== 'crowned');
          if (focusIdx < 0) focusIdx = 0;
          const start = Math.max(0, Math.min(coreUnits.length - 5, focusIdx - 1));
          const end = Math.min(coreUnits.length, start + 5);
          visibleCore = coreUnits.slice(start, end);
          coreStartOffset = themeUnits.length + start;
          toggleBtn = '<div class="core-toggle-wrap"><button type="button" class="btn btn-soft" data-toggle-core-segments>展開全部航段（共 ' + coreUnits.length + ' 段）</button></div>';
        } else {
          toggleBtn = '<div class="core-toggle-wrap"><button type="button" class="btn btn-ghost" data-toggle-core-segments>收起部分航段</button></div>';
        }
      }

      bodyHTML += '<div class="path-zone-head is-core"><strong>⛵ 核心詞航段</strong><span>' + coreUnits.length + ' 段</span></div>';
      bodyHTML += '<div class="path-track">' + renderUnitSteps(visibleCore, coreStartOffset, path, preferredCount) + '</div>';
      bodyHTML += toggleBtn;
    } else {
      bodyHTML += '<div class="path-track">' + renderUnitSteps(units, 0, path, preferredCount) + '</div>';
    }

    els.pathMap.innerHTML =
      '<section class="sea-stage">' +
        '<header class="chapter-banner">' +
          '<div class="chapter-banner-copy">' +
            '<h3>' + esc(chapter.title) + '</h3>' +
            (chapter.subtitle ? '<p>' + esc(chapter.subtitle) + '</p>' : '') +
          '</div>' +
          '<div class="chapter-progress">' +
            '<span>已掌握 ' + fmtInt(chMastered) + ' / ' + fmtInt(chTotal) + ' 詞</span>' +
            '<div class="chapter-progress-bar" aria-hidden="true"><i style="width:' + chPct + '%"></i></div>' +
          '</div>' +
        '</header>' +
        bodyHTML +
      '</section>';
  }

  function renderPath() {
    if (!els.pathDashboard || !els.pathMap || !els.seaTabs) return;
    if (state.pathLoading && !state.path) {
      els.pathDashboard.innerHTML = '';
      els.seaTabs.innerHTML = '';
      els.pathMap.innerHTML = '<div class="path-state-box"><h3>正在載入航海進階…</h3><p>請稍候片刻。</p></div>';
      return;
    }
    if (!state.path) {
      els.pathDashboard.innerHTML = '';
      els.seaTabs.innerHTML = '';
      els.pathMap.innerHTML = '<div class="path-state-box"><h3>暫時無法載入航海進階</h3><p>' + esc(state.pathError || '請稍後再試，或先到「主題自由挑」練習。') + '</p><button type="button" class="btn btn-soft" data-retry-path>重新載入</button></div>';
      return;
    }
    renderPathDashboard(state.path);
    renderSeaTabs(state.path);
    renderPathMap(state.path);
  }

  async function savePathPrefs(patch) {
    if (state.savingPrefs || !state.path) return;
    state.savingPrefs = true;
    renderPathDashboard(state.path);
    try {
      const res = await api('/path/prefs', {
        method: 'PUT',
        body: patch
      });
      const nextDaily = (res && res.daily) ? res.daily : res;
      if (state.path && nextDaily) {
        state.path.daily = Object.assign({}, state.path.daily || {}, nextDaily);
      }
    } catch (error) {
      if (error.status === 401) {
        showLocked();
        return;
      }
      toast(error.message || '儲存偏好失敗');
    } finally {
      state.savingPrefs = false;
      if (state.path) renderPath();
    }
  }

  async function startPath(mode, unitId, countOverride) {
    if (state.startingPath || state.busy) return;
    state.startingPath = true;
    state.busy = true;
    const preferredCount = Number((state.path && state.path.daily && state.path.daily.preferredCount) || 10);
    const count = mode === 'placement' ? 5 : (Number(countOverride) || preferredCount);
    const body = { mode, count };
    if (unitId) body.unitId = unitId;
    if (state.path) renderPath();
    try {
      const payload = await api('/path/start', { method: 'POST', body });
      if (!payload || !Array.isArray(payload.words) || !payload.words.length) {
        toast((payload && payload.notice) || '目前沒有可練習的單詞');
        return;
      }
      if (payload.notice) toast(payload.notice);
      state.lastPathParams = { mode: payload.mode || mode, unitId: payload.unitId || unitId || null, count };
      state.expandedUnitId = null;
      startRoundSession(payload, {
        taskId: null,
        taskName: payload.unitTitle || (mode === 'review' ? '錯題與到期複習' : (mode === 'placement' ? '跳級測試' : '智能進階')),
        isPath: true,
        sessionId: payload.sessionId || null,
        pathMode: payload.mode || mode,
        pathUnitId: payload.unitId || unitId || null,
        pathUnitTitle: payload.unitTitle || ''
      });
    } catch (error) {
      if (error.status === 401) {
        showLocked();
        return;
      }
      toast(error.message || '無法開始航海練習');
    } finally {
      state.startingPath = false;
      state.busy = false;
      if (state.view === 'hall' && state.path) renderPath();
    }
  }

  function renderHall() {
    const stats = (state.overview && state.overview.stats) || {};
    els.helloName.textContent = state.user.nickname || state.user.username;
    els.heroStats.innerHTML = [
      heroStat(fmtInt(stats.mastered), ' 詞', '已掌握'),
      heroStat(fmtInt(stats.attempted), ' 詞', '做過'),
      heroStat(fmtPct(stats.accuracy) + '%', '', '正確率'),
      heroStat(fmtInt(stats.recent7), ' 次', '近七日')
    ].join('');

    syncHallTabs();
    renderPath();
    renderTasks();
    renderThemes();
    $$('#level-filter button').forEach(button => {
      button.classList.toggle('is-active', Number(button.dataset.level) === state.levelFilter);
    });
  }

  function renderTasks() {
    if (!state.tasks.length) {
      els.taskGrid.innerHTML = '<div class="empty"><strong>還沒有任務</strong>管理員還沒有布置任務。先用下面的自由練習熱熱身吧。</div>';
      return;
    }
    els.taskGrid.innerHTML = state.tasks.map(task => {
      const themes = (task.target_nodes || []).map(nodeTitle).join('、') || '自選單詞';
      const level = task.level ? ' · L' + task.level : '';
      const progress = Math.max(0, Math.min(100, Number(task.progress) || 0));
      const done = !!task.todayDone;
      const started = Number(task.attempted) > 0;
      const badge = done ? '今日完成' : started ? '進行中' : '新任務';
      const action = task.mastered >= task.total ? '複習' : started ? '繼續' : '開始';
      return '<article class="task-card' + (done ? ' is-done' : '') + '">' +
        '<div class="task-card-head">' +
          '<h3>' + esc(task.task_name) + '</h3>' +
          '<span class="task-badge' + (done ? ' is-done' : '') + '">' + badge + '</span>' +
        '</div>' +
        '<div class="task-meta">' +
          '<span>' + esc(themes) + esc(level) + '</span>' +
          '<span>' + fmtInt(task.total) + ' 詞</span>' +
          '<span>每輪 ' + fmtInt(task.batch_size) + ' 詞</span>' +
        '</div>' +
        '<div class="task-progress">' +
          '<div class="progress-line"><span>已掌握 <strong>' + fmtInt(task.mastered) + '</strong> / ' + fmtInt(task.total) + '</span><span>' + fmtPct(progress) + '%</span></div>' +
          '<span class="progress-track"><span style="width:' + progress + '%"></span></span>' +
        '</div>' +
        '<div class="task-actions">' +
          '<span class="task-foot-note">' + (task.lastPracticed ? '上次 ' + esc(dateText(task.lastPracticed)) : '還沒開始') + '</span>' +
          '<button type="button" class="btn btn-primary" data-start-task="' + esc(task.task_id) + '">' + action + ' →</button>' +
        '</div>' +
        '</article>';
    }).join('');
  }

  function renderThemes() {
    if (!state.nodes.length) {
      els.themeGrid.innerHTML = '<div class="empty"><strong>詞庫還沒載入</strong>請重新整理頁面。</div>';
      return;
    }
    els.themeGrid.innerHTML = state.nodes.map(node => {
      const mastery = Math.max(0, Math.min(100, Number(node.mastery) || 0));
      return '<button type="button" class="theme-card' + (node.node_id === 'core' ? ' is-core' : '') + '" data-theme-start="' + esc(node.node_id) + '">' +
        '<h3>' + esc(node.title) + '</h3>' +
        '<p>' + fmtInt(node.questionCount) + ' 個詞 · 已掌握 ' + fmtInt(node.masteredCount) + '</p>' +
        '<div class="theme-ring"><strong>' + fmtPct(mastery) + '%</strong><span class="mini-track"><span style="width:' + mastery + '%"></span></span></div>' +
        '</button>';
    }).join('');
  }

  /* ===== Round ===== */
  function startRoundSession(payload, meta) {
    const words = Array.isArray(payload.words) ? payload.words.slice() : [];
    if (!words.length) {
      toast('這個範圍暫時沒有可練習的單詞');
      return;
    }
    state.lastRound = null;
    state.round = {
      taskId: meta.taskId || null,
      taskName: meta.taskName || '自由練習',
      task: payload.task || null,
      practice: meta.practice || null,
      isPath: !!meta.isPath,
      sessionId: meta.sessionId || null,
      pathMode: meta.pathMode || null,
      pathUnitId: meta.pathUnitId || null,
      pathUnitTitle: meta.pathUnitTitle || '',
      queue: words,
      index: 0,
      total: words.length,
      correctAttempts: 0,
      wrongAttemptsTotal: 0,
      mastered: 0,
      pointsAwarded: 0,
      combo: 0,
      startedAt: Date.now(),
      wrongWords: [],
      current: null,
      slots: [],
      tray: [],
      wrongAttempts: 0,
      wordShownAt: 0,
      answered: false,
      revealed: false,
      hint: '',
      lastResult: null,
      taskProgress: null
    };
    state.view = 'round';
    loadCurrentWord();
    renderAll();
  }

  function loadCurrentWord() {
    const round = state.round;
    if (!round) return;
    const word = round.queue[round.index];
    if (!word) return;
    round.current = word;
    round.slots = new Array(word.count).fill(null);
    round.tray = (word.blocks || []).slice();
    round.wrongAttempts = 0;
    round.answered = false;
    round.revealed = false;
    round.hint = '';
    round.lastResult = null;
    round.wordShownAt = Date.now();
    renderRound();
    if (state.hasInteracted && state.sound) {
      window.setTimeout(() => {
        if (state.round && state.round.current && state.round.current.id === word.id && !state.round.answered) {
          speakCurrent();
        }
      }, 550);
    }
  }

  function renderRound() {
    const round = state.round;
    if (!round || !round.current) return;
    const word = round.current;
    if (els.quitRound) {
      els.quitRound.textContent = round.isPath ? '← 返回航海進階' : '← 返回任務';
    }
    els.wordTheme.textContent = word.themeLabel || nodeTitle(word.theme);
    els.wordLevel.textContent = 'L' + word.level;
    if (els.wordSrsTag) {
      const srsTag = word.srsTag || (round.pathMode === 'placement' ? 'placement' : '');
      const meta = srsTagMeta(srsTag);
      if (meta) {
        els.wordSrsTag.textContent = meta.label;
        els.wordSrsTag.className = 'chip chip-srs ' + meta.cls;
        els.wordSrsTag.hidden = false;
      } else {
        els.wordSrsTag.hidden = true;
      }
    }
    els.wordMeaning.textContent = word.meaning;
    els.wordPos.textContent = word.posLabel || '';
    els.wordIpa.textContent = word.ipa || '';

    els.slotRow.innerHTML = round.slots.map((slot, index) => {
      if (slot) {
        return '<div class="slot is-filled" data-slot="' + index + '">' + blockHTML(slot, true) + '</div>';
      }
      return '<div class="slot" data-slot="' + index + '" data-index="' + (index + 1) + '"></div>';
    }).join('');

    els.tray.innerHTML = round.tray.map(block => blockHTML(block, false)).join('');
    els.tray.classList.toggle('is-empty', round.tray.length === 0);

    const filled = round.slots.every(Boolean);
    els.checkAnswer.disabled = !filled || round.answered;
    els.revealAnswer.hidden = !(round.wrongAttempts >= 2 && !round.answered);
    els.shuffleBlocks.disabled = round.answered;

    els.roundProgressText.textContent = (round.index + 1) + ' / ' + round.total;
    const pct = round.total ? (round.index / round.total) * 100 : 0;
    els.roundProgressBar.style.width = Math.min(100, pct) + '%';
    els.comboPill.hidden = !(round.combo > 1);
    els.comboPill.textContent = '連對 ' + round.combo;

    if (round.hint) {
      els.roundHint.hidden = false;
      els.roundHint.textContent = round.hint;
      els.roundHint.classList.toggle('is-good', !!round.lastResult && round.lastResult.correct);
    } else {
      els.roundHint.hidden = true;
      els.roundHint.textContent = '';
    }
  }

  function blockHTML(block, placed) {
    return '<button type="button" class="block' + (placed ? ' is-placed' : '') + '" draggable="true" data-block="' + esc(block.id) + '">' + esc(block.text) + '</button>';
  }

  function findTrayBlock(id) {
    const round = state.round;
    return round ? round.tray.find(block => block.id === id) || null : null;
  }

  function findSlotBlock(id) {
    const round = state.round;
    if (!round) return -1;
    return round.slots.findIndex(block => block && block.id === id);
  }

  function placeBlock(id, slotIndex) {
    const round = state.round;
    if (!round || round.answered) return;
    const fromSlot = findSlotBlock(id);
    let target = Number.isFinite(slotIndex) ? slotIndex : -1;
    if (target < 0 || target >= round.slots.length) {
      target = round.slots.findIndex(block => !block);
    }
    if (target < 0) return;

    if (fromSlot >= 0) {
      if (fromSlot === target) return;
      const other = round.slots[target];
      round.slots[target] = round.slots[fromSlot];
      round.slots[fromSlot] = other || null;
      renderRound();
      return;
    }

    const block = round.tray.find(item => item.id === id);
    if (!block) return;
    if (round.slots[target]) {
      round.tray.push(round.slots[target]);
    }
    round.tray = round.tray.filter(item => item.id !== id);
    round.slots[target] = block;
    speakSyllable(block.text);
    renderRound();
  }

  function removeBlock(id) {
    const round = state.round;
    if (!round || round.answered) return;
    const index = findSlotBlock(id);
    if (index < 0) return;
    const block = round.slots[index];
    round.slots[index] = null;
    round.tray.push(block);
    renderRound();
  }

  function shuffleTray() {
    const round = state.round;
    if (!round || round.answered) return;
    for (let i = round.tray.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = round.tray[i];
      round.tray[i] = round.tray[j];
      round.tray[j] = temp;
    }
    renderRound();
  }

  async function checkAnswer() {
    const round = state.round;
    if (!round || round.answered || state.busy) return;
    if (round.slots.some(block => !block)) return;
    state.busy = true;
    els.checkAnswer.disabled = true;
    const order = round.slots.map(block => block.id);
    const responseTime = Date.now() - round.wordShownAt;
    try {
      const body = {
        taskId: round.taskId,
        wordId: round.current.id,
        order,
        responseTime
      };
      if (round.isPath && round.sessionId) body.sessionId = round.sessionId;
      const result = await api('/answer', {
        method: 'POST',
        body
      });
      if (result.correct) {
        round.correctAttempts += 1;
        round.combo += 1;
        round.answered = true;
        round.lastResult = result;
        round.mastered += result.becameMastered ? 1 : 0;
        round.pointsAwarded = (round.pointsAwarded || 0) + (Number(result.pointsAwarded) || 0);
        if (result.taskProgress) round.taskProgress = result.taskProgress;
        renderRound();
        speak(result.word && result.word.word ? result.word.word : round.current.say);
        showWordCard(result.word, false, result);
      } else {
        round.wrongAttempts += 1;
        round.wrongAttemptsTotal += 1;
        round.combo = 0;
        round.wrongWords.push({
          word: {
            id: round.current.id,
            word: round.current.say,
            meaning: round.current.meaning
          },
          count: 1
        });
        round.hint = round.wrongAttempts >= 2
          ? '順序還是不對。可以按「顯示答案」看看，也可以繼續試。'
          : '順序不對，再想想哪個音節先讀。';
        shakeStage();
        renderRound();
        speak(round.current.say);
      }
    } catch (error) {
      toast(error.message || '送出答案失敗');
    } finally {
      state.busy = false;
      if (state.round) renderRound();
    }
  }

  async function revealAnswer() {
    const round = state.round;
    if (!round || round.answered || state.busy) return;
    state.busy = true;
    try {
      const body = {
        taskId: round.taskId,
        wordId: round.current.id,
        reveal: true,
        order: round.slots.map(block => block && block.id).filter(Boolean),
        responseTime: Date.now() - round.wordShownAt
      };
      if (round.isPath && round.sessionId) body.sessionId = round.sessionId;
      const result = await api('/answer', {
        method: 'POST',
        body
      });
      round.answered = true;
      round.revealed = true;
      round.combo = 0;
      round.wrongAttempts += 1;
      round.wrongAttemptsTotal += 1;
      round.lastResult = result;
      round.wrongWords.push({ word: result.word, count: 1 });
      if (result.taskProgress) round.taskProgress = result.taskProgress;
      renderRound();
      showWordCard(result.word, true, result);
    } catch (error) {
      toast(error.message || '顯示答案失敗');
    } finally {
      state.busy = false;
    }
  }

  function shakeStage() {
    const stage = $('.word-stage');
    if (!stage) return;
    stage.classList.remove('is-shaking');
    window.requestAnimationFrame(() => stage.classList.add('is-shaking'));
    window.setTimeout(() => stage.classList.remove('is-shaking'), 420);
  }

  function showWordCard(word, revealed, result) {
    if (!word) return;
    const round = state.round;
    els.wordCard.classList.toggle('is-revealed', !!revealed);
    els.cardRibbon.textContent = revealed ? '看答案' : '拼對了';
    els.cardEyebrow.textContent = revealed ? 'Answer Revealed' : 'Syllable Complete';
    els.cardWord.textContent = word.word;
    els.cardSyllables.innerHTML = (word.syllables || []).map(piece => '<span class="card-syllable">' + esc(piece) + '</span>').join('');
    els.cardPos.textContent = word.posLabel || '';
    els.cardMeaning.textContent = word.meaning || '';
    els.cardIpa.textContent = word.ipa || '';
    els.cardForms.innerHTML = (word.forms || []).map(form => '<span class="form-chip"><span>' + esc(form.label) + '</span>' + esc(form.word) + '</span>').join('');
    if (word.example && word.example.en) {
      els.cardExample.innerHTML = '<p class="en">' + esc(word.example.en) + '</p>' +
        (word.example.zh ? '<p class="zh">' + esc(word.example.zh) + '</p>' : '');
    } else {
      els.cardExample.innerHTML = '';
    }
    const ptsAwarded = Number(result && result.pointsAwarded) || 0;
    let masteryText = '';
    if (revealed) {
      masteryText = '先看答案，下一次再自己拼。';
    } else if (result && result.becameMastered) {
      masteryText = ptsAwarded > 0
        ? '已掌握！連續兩次拼對（+' + fmtInt(ptsAwarded) + ' 商城積分）。'
        : '已掌握！連續兩次拼對。';
    } else if (result && result.boxLevel === 3) {
      masteryText = ptsAwarded > 0
        ? '已掌握，繼續保持（+' + fmtInt(ptsAwarded) + ' 商城積分）。'
        : '已掌握，繼續保持。';
    } else {
      masteryText = ptsAwarded > 0
        ? '拼對了！獲得 +' + fmtInt(ptsAwarded) + ' 商城積分。'
        : '拼對了！再拼對一次就會掌握。';
    }
    const nextReviewLabel = result && result.srs && result.srs.nextReviewLabel ? String(result.srs.nextReviewLabel) : '';
    if (nextReviewLabel) {
      masteryText += ' · 下次複習：' + nextReviewLabel;
    }
    els.cardMastery.textContent = masteryText;
    const isLast = round && round.index + 1 >= round.queue.length;
    els.cardNext.textContent = isLast ? '完成這一輪 →' : '下一個 →';
    els.wordCardBackdrop.hidden = false;
    els.cardNext.focus({ preventScroll: true });
  }

  function hideWordCard() {
    els.wordCardBackdrop.hidden = true;
  }

  function nextWord() {
    const round = state.round;
    if (!round) return;
    hideWordCard();
    if (round.index + 1 >= round.queue.length) {
      finishRound();
      return;
    }
    round.index += 1;
    loadCurrentWord();
    renderRound();
  }

  async function finishRound() {
    const round = state.round;
    if (!round) return;
    const wrongMap = new Map();
    round.wrongWords.forEach(item => {
      if (!item.word) return;
      const key = item.word.id || item.word.word;
      const current = wrongMap.get(key);
      if (current) current.count += item.count || 1;
      else wrongMap.set(key, { word: item.word, count: item.count || 1 });
    });
    const attempts = round.correctAttempts + round.wrongAttemptsTotal;
    state.summarySeq = (state.summarySeq || 0) + 1;
    const seq = state.summarySeq;
    state.lastRound = round;
    state.summary = {
      title: round.isPath ? '航段完成了' : (round.taskId ? '任務完成了' : '這一輪完成了'),
      sub: round.taskName,
      total: round.total,
      correct: round.correctAttempts,
      wrong: round.wrongAttemptsTotal,
      accuracy: attempts ? (round.correctAttempts / attempts) * 100 : 0,
      mastered: round.mastered,
      pointsAwarded: round.pointsAwarded || 0,
      taskProgress: round.taskProgress,
      wrongWords: Array.from(wrongMap.values()),
      mode: round.isPath ? 'path' : (round.practice ? 'practice' : 'task'),
      taskId: round.taskId,
      practice: round.practice,
      isPath: !!round.isPath,
      pathMode: round.pathMode || null,
      pathResult: null
    };
    state.round = null;
    state.view = 'summary';
    renderAll();

    if (round.isPath && round.sessionId) {
      try {
        const pathResult = await api('/path/complete', {
          method: 'POST',
          body: { sessionId: round.sessionId }
        });
        if (state.summarySeq === seq && state.summary) {
          state.summary.pathResult = pathResult || null;
          if (pathResult && state.path) {
            if (pathResult.daily) state.path.daily = Object.assign({}, state.path.daily || {}, pathResult.daily);
            if (pathResult.forecast) state.path.forecast = Object.assign({}, state.path.forecast || {}, pathResult.forecast);
          }
          if (state.view === 'summary') renderSummary();
        }
      } catch (error) {
        if (error.status === 401) {
          showLocked();
          return;
        }
        toast(error.message || '更新航段進度失敗');
      }
    }

    refreshOverview();
  }

  function renderSummary() {
    const summary = state.summary;
    if (!summary) return;
    const pr = summary.pathResult || null;
    const isPath = !!(summary.isPath || pr);
    const unlockedObj = pr && pr.unlockedUnit;
    const unlockedTitle = unlockedObj
      ? (typeof unlockedObj === 'string' ? unlockedObj : (unlockedObj.title || unlockedObj.unitTitle || ''))
      : (pr && pr.unitTitle ? pr.unitTitle : '');
    const unlockedId = (unlockedObj && typeof unlockedObj === 'object' && unlockedObj.id)
      ? unlockedObj.id
      : (pr && (pr.unlockedUnitId || pr.unitId)) || null;

    if (els.summaryBanner) {
      if (pr && pr.placementPassed) {
        els.summaryBanner.className = 'summary-banner is-success';
        els.summaryBanner.textContent = '🎉 跳級成功！已解鎖「' + (unlockedTitle || '新') + '」航段！';
        els.summaryBanner.hidden = false;
      } else if (pr && (pr.mode === 'placement' || summary.pathMode === 'placement') && !pr.placementPassed) {
        els.summaryBanner.className = 'summary-banner is-retry';
        els.summaryBanner.textContent = '差一點點！正確率需達 80%，再試一次或先從前面航段啟航吧。';
        els.summaryBanner.hidden = false;
      } else {
        els.summaryBanner.hidden = true;
      }
    }

    els.summaryTitle.textContent = (pr && pr.placementPassed) ? '恭喜跳級通過！' : summary.title;
    els.summarySub.textContent = summary.sub ? (isPath ? '航段：' + summary.sub : '任務：' + summary.sub) : '';
    const ptsAwarded = Number(summary.pointsAwarded) || 0;
    const statsCards = [
      ['完成', summary.total, '詞'],
      ['拼對', summary.correct, '次'],
      ['正確率', fmtPct(summary.accuracy), '%'],
      ['新掌握', summary.mastered, '詞']
    ].map(item => '<div class="summary-stat"><strong>' + esc(item[1]) + '</strong><span>' + esc(item[0]) + (item[2] ? ' · ' + esc(item[2]) : '') + '</span></div>');
    if (ptsAwarded > 0) {
      statsCards.push(
        '<div class="summary-stat" style="grid-column:1 / -1;background:#e5efe9;color:#2f6a56">' +
          '<strong>+' + esc(fmtInt(ptsAwarded)) + '</strong>' +
          '<span>本次獲得商城積分</span>' +
        '</div>'
      );
    }
    els.summaryStats.innerHTML = statsCards.join('');

    const pointsHint = ptsAwarded === 0
      ? '<p class="task-foot-note" style="margin-top:8px">掌握單詞後，每詞可獲 +5 商城積分。</p>'
      : '';
    if (isPath && pr && pr.daily) {
      const daily = pr.daily;
      const forecast = pr.forecast || (state.path && state.path.forecast) || {};
      const todayPracticed = Number(daily.todayPracticed) || 0;
      const dailyGoal = Number(daily.dailyGoal) || 15;
      const goalPct = Math.max(0, Math.min(100, Number(daily.goalPct) || (dailyGoal ? Math.round((todayPracticed / dailyGoal) * 100) : 0)));
      const goalMet = !!daily.goalMet || todayPracticed >= dailyGoal;
      const streakDays = Number(daily.streakDays) || 0;
      els.summaryProgress.innerHTML =
        '<div class="summary-daily-box">' +
          '<div class="progress-line"><span>今日進度' + (goalMet ? ' · 🎉 已達標' : '') + '</span><strong>' + todayPracticed + ' / ' + dailyGoal + ' 詞' + (streakDays > 0 ? ' · 🔥 連續 ' + streakDays + ' 天' : '') + '</strong></div>' +
          '<div class="path-goal-track' + (goalMet ? ' is-met' : '') + '"><span style="width:' + goalPct + '%"></span></div>' +
          '<p class="task-foot-note" style="margin:8px 0 0">📅 今日待複習 ' + fmtInt(forecast.dueToday) + ' 詞 · 明日預計 ' + fmtInt(forecast.dueTomorrow) + ' 詞 · 未來 7 日 ' + fmtInt(forecast.dueNext7Days) + ' 詞</p>' +
        '</div>' + pointsHint;
    } else if (summary.taskProgress) {
      const progress = Math.max(0, Math.min(100, Number(summary.taskProgress.progress) || 0));
      els.summaryProgress.innerHTML = '<div class="progress-line"><span>任務掌握 <strong>' + fmtInt(summary.taskProgress.mastered) + '</strong> / ' + fmtInt(summary.taskProgress.total) + '</span><span>' + fmtPct(progress) + '%</span></div>' +
        '<span class="progress-track is-honey"><span style="width:' + progress + '%"></span></span>' + pointsHint;
    } else if (isPath) {
      els.summaryProgress.innerHTML = '<p class="task-foot-note">正在同步航海進度與複習排程…</p>' + pointsHint;
    } else {
      els.summaryProgress.innerHTML = '<p class="task-foot-note">自由練習不計入任務進度。已掌握 ' + fmtInt(summary.mastered) + ' 個詞。</p>' + pointsHint;
    }

    if (summary.wrongWords.length) {
      els.summaryWrong.innerHTML = '<h3>這一輪需要再看一眼</h3>' + summary.wrongWords.map(item =>
        '<span class="wrong-chip"><strong>' + esc(item.word.word) + '</strong><span>' + esc(item.word.meaning) + '</span><em>×' + fmtInt(item.count) + '</em></span>'
      ).join('');
    } else {
      els.summaryWrong.innerHTML = '<h3>這一輪沒有錯詞</h3><p class="task-foot-note">全部拼對，很不錯。</p>';
    }

    if (els.summaryBack) {
      els.summaryBack.textContent = isPath ? '返回航海進階' : '返回任務';
    }
    if (els.summaryAgain) {
      els.summaryAgain.textContent = (pr && pr.placementPassed && unlockedId) ? '開始本關練習' : '再練一輪';
    }
  }

  /* ===== Round lifecycle ===== */
  async function startTask(taskId) {
    if (state.busy) return;
    state.busy = true;
    try {
      const payload = await api('/tasks/' + encodeURIComponent(taskId) + '/start', { method: 'POST' });
      startRoundSession(payload, {
        taskId,
        taskName: payload.task ? payload.task.task_name : '任務'
      });
    } catch (error) {
      toast(error.message || '無法開始任務');
    } finally {
      state.busy = false;
    }
  }

  async function startPractice(theme) {
    if (state.busy) return;
    state.busy = true;
    try {
      const payload = await api('/practice/start', {
        method: 'POST',
        body: {
          theme,
          level: state.levelFilter,
          count: 10
        }
      });
      startRoundSession(payload, {
        taskId: null,
        taskName: '自由練習',
        practice: { theme, level: state.levelFilter }
      });
    } catch (error) {
      toast(error.message || '無法開始自由練習');
    } finally {
      state.busy = false;
    }
  }

  function quitRound() {
    if (state.round && (state.round.correctAttempts > 0 || state.round.wrongAttemptsTotal > 0)) {
      if (!window.confirm('離開這一輪？已作答的進度會保留。')) return;
    }
    state.round = null;
    state.view = 'hall';
    hideWordCard();
    renderAll();
    refreshOverview();
  }

  /* ===== Parent ===== */
  function renderParent() {
    if (!isAdmin()) {
      setMode('child');
      return;
    }
    renderParentStats();
    renderThemeTree();
    $$('[data-parent-tab]').forEach(button => {
      const active = button.dataset.parentTab === state.parentTab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    els.parentTasks.hidden = state.parentTab !== 'tasks';
    els.parentAnalytics.hidden = state.parentTab !== 'stats';
    els.parentBank.hidden = state.parentTab !== 'bank';
    if (state.parentTab === 'tasks') renderAdminTasks();
    if (state.parentTab === 'stats') {
      if (!state.adminStats && !state.adminStatsLoading) loadAdminStats();
      renderAdminStats();
    }
    if (state.parentTab === 'bank') {
      if (!state.bank.loaded && !state.bank.loading) loadBank();
      renderBank();
    }
  }

  function renderParentStats() {
    const nodes = state.nodes;
    const mastered = nodes.reduce((sum, node) => sum + (Number(node.masteredCount) || 0), 0);
    const questions = nodes.reduce((sum, node) => sum + (Number(node.questionCount) || 0), 0);
    els.parentStats.innerHTML = [
      ['任務', state.adminTasks.length],
      ['用戶', state.adminUsers.length],
      ['單詞', questions || (state.overview ? state.overview.wordCount : 0)],
      ['已掌握', mastered]
    ].map(item => '<div class="parent-stat"><strong>' + fmtInt(item[1]) + '</strong><span>' + esc(item[0]) + '</span></div>').join('');
  }

  function renderThemeTree() {
    const all = '<button type="button" class="tree-node' + (!state.bank.theme ? ' is-active' : '') + '" data-tree-theme=""><span>全部主題</span><em>' + fmtInt(state.nodes.reduce((sum, node) => sum + (Number(node.questionCount) || 0), 0)) + '</em></button>';
    els.treeCount.textContent = state.nodes.length + ' 個';
    els.themeTree.innerHTML = all + state.nodes.map(node => {
      const active = state.bank.theme === node.node_id ? ' is-active' : '';
      return '<button type="button" class="tree-node' + active + '" data-tree-theme="' + esc(node.node_id) + '"><span>' + esc(node.title) + '</span><em>' + fmtInt(node.masteredCount) + '/' + fmtInt(node.questionCount) + '</em></button>';
    }).join('');
  }

  function renderAdminTasks() {
    const form = state.adminForm;
    const themeBoxes = state.nodes.map(node => {
      const checked = form.themes.has(node.node_id) ? ' checked' : '';
      return '<label><input type="checkbox" data-admin-theme value="' + esc(node.node_id) + '"' + checked + '> ' + esc(node.title) + ' <em>(' + fmtInt(node.questionCount) + ')</em></label>';
    }).join('');
    const userBoxes = state.adminUsers.map(user => {
      const checked = form.users.has(String(user.id)) ? ' checked' : '';
      return '<label><input type="checkbox" data-admin-user value="' + esc(user.id) + '"' + checked + '> ' + esc(user.nickname || user.username) + ' <em>@' + esc(user.username) + '</em></label>';
    }).join('');
    const taskList = state.adminTasks.length
      ? state.adminTasks.map(task => {
        const themes = (task.target_nodes || []).map(nodeTitle).join('、') || '指定單詞';
        const progress = Math.max(0, Math.min(100, Number(task.progress) || 0));
        return '<div class="admin-task-row' + (task.is_archived ? ' is-archived' : '') + '">' +
          '<div>' +
            '<h4>' + esc(task.task_name) + (task.is_archived ? ' <span class="task-badge">已歸檔</span>' : '') + '</h4>' +
            '<p>' + esc(task.username || '') + ' · ' + esc(themes) + (task.level ? ' · L' + task.level : '') + ' · ' + fmtInt(task.total) + ' 詞 · 每輪 ' + fmtInt(task.batch_size) + '</p>' +
          '</div>' +
          '<div class="task-progress">' +
            '<div class="progress-line"><span>掌握 <strong>' + fmtInt(task.mastered) + '</strong>/' + fmtInt(task.total) + '</span><span>' + fmtPct(progress) + '%</span></div>' +
            '<span class="progress-track"><span style="width:' + progress + '%"></span></span>' +
            '<p class="task-foot-note">正確率 ' + fmtPct(task.answerAccuracy) + '% · 上次 ' + esc(dateText(task.lastPracticed)) + '</p>' +
          '</div>' +
          '<div class="admin-task-actions">' +
            (task.is_archived
              ? '<button type="button" class="mini-btn" data-admin-archive="' + esc(task.task_id) + '" data-next="0">取消歸檔</button>'
              : '<button type="button" class="mini-btn" data-admin-archive="' + esc(task.task_id) + '" data-next="1">歸檔</button>') +
            '<button type="button" class="mini-btn" data-admin-wrong="' + esc(task.task_id) + '">錯詞</button>' +
            '<button type="button" class="mini-btn is-danger" data-admin-delete="' + esc(task.task_id) + '">刪除</button>' +
          '</div>' +
          '</div>';
      }).join('')
      : '<div class="empty"><strong>還沒有任務</strong>用上面的表單建立第一個任務，指派給小朋友。</div>';

    els.parentTasks.innerHTML =
      '<form class="admin-form" id="admin-task-form" novalidate>' +
        '<h3>建立任務</h3>' +
        '<p>選擇主題或等級，系統會按每個人的進度挑選未掌握、且不在一週內剛掌握過的單詞。</p>' +
        '<div class="form-row">' +
          '<label class="field">任務名稱<input type="text" id="admin-task-name" maxlength="40" value="' + esc(form.name) + '" placeholder="例如：動物自然 L2"></label>' +
          '<label class="field">難度<select id="admin-task-level"><option value="0"' + (Number(form.level) === 0 ? ' selected' : '') + '>全部</option><option value="1"' + (Number(form.level) === 1 ? ' selected' : '') + '>Level 1</option><option value="2"' + (Number(form.level) === 2 ? ' selected' : '') + '>Level 2</option><option value="3"' + (Number(form.level) === 3 ? ' selected' : '') + '>Level 3</option></select></label>' +
          '<label class="field">每輪單詞數<input type="number" id="admin-task-batch" min="1" max="30" value="' + esc(form.batchSize) + '"></label>' +
        '</div>' +
        '<div class="checkbox-grid">' + themeBoxes + '</div>' +
        '<div class="inline-options">' +
          '<label><input type="radio" name="admin-assign" value="all" data-admin-assign' + (form.assign === 'all' ? ' checked' : '') + '> 指派給全部用戶</label>' +
          '<label><input type="radio" name="admin-assign" value="selected" data-admin-assign' + (form.assign === 'selected' ? ' checked' : '') + '> 只指派給選中的用戶</label>' +
        '</div>' +
        '<div class="user-picker"' + (form.assign === 'all' ? ' hidden' : '') + ' id="admin-user-picker">' + (userBoxes || '<span class="task-foot-note">還沒有其他用戶</span>') + '</div>' +
        '<div class="admin-actions"><button type="submit" class="btn btn-primary">建立任務</button><span class="task-foot-note">歸檔、刪除會套用到同一批任務的所有用戶。</span></div>' +
      '</form>' +
      '<div class="admin-task-list">' + taskList + '</div>';
  }

  async function loadAdminStats() {
    if (!isAdmin() || state.adminStatsLoading) return;
    state.adminStatsLoading = true;
    if (state.parentTab === 'stats') renderAdminStats();
    try {
      const stats = await api('/admin/stats');
      state.adminStats = stats;
      if (!state.statsUserId && stats.users && stats.users.length) {
        state.statsUserId = stats.users[0].id;
      }
    } catch (error) {
      state.adminStats = { error: error.message || '載入統計失敗', users: [] };
    } finally {
      state.adminStatsLoading = false;
      if (state.mode === 'parent' && state.parentTab === 'stats') renderAdminStats();
    }
  }

  function renderAdminStats() {
    if (state.adminStatsLoading) {
      els.parentAnalytics.innerHTML = '<div class="empty"><strong>正在載入統計</strong>請稍等。</div>';
      return;
    }
    if (!state.adminStats) {
      els.parentAnalytics.innerHTML = '<div class="empty"><strong>還沒有統計</strong>按「學習統計」載入。</div>';
      return;
    }
    if (state.adminStats.error) {
      els.parentAnalytics.innerHTML = '<div class="empty"><strong>載入失敗</strong>' + esc(state.adminStats.error) + '</div>';
      return;
    }
    const users = state.adminStats.users || [];
    if (!users.length) {
      els.parentAnalytics.innerHTML = '<div class="empty"><strong>還沒有練習紀錄</strong>建立任務並開始練習後，這裡會出現統計。</div>';
      return;
    }
    const current = users.find(user => String(user.id) === String(state.statsUserId)) || users[0];
    state.statsUserId = current.id;
    const options = users.map(user => '<option value="' + esc(user.id) + '"' + (String(user.id) === String(current.id) ? ' selected' : '') + '>' + esc(user.nickname || user.username) + '</option>').join('');
    const nodeRows = (current.nodes || []).map(node => {
      return '<tr><td>' + esc(node.title) + '</td><td>' + fmtInt(node.total) + '</td><td>' + fmtInt(node.attempted) + '</td><td>' + fmtInt(node.mastered) + '</td><td>' + fmtPct(node.accuracy) + '%</td><td>' + fmtPct(node.coverage) + '%</td></tr>';
    }).join('');
    const weakRows = (current.weakQuestions || []).slice(0, 12).map(item => {
      return '<tr><td><strong>' + esc(item.stem) + '</strong></td><td>' + esc(item.node_title || item.node_id) + '</td><td>' + fmtInt(item.total_wrong) + '</td><td>L' + fmtInt(item.box_level) + '</td></tr>';
    }).join('');
    const recentRows = (current.recentAttempts || []).slice(0, 12).map(item => {
      return '<tr><td>' + esc(item.stem) + '</td><td>' + esc(item.node_title || item.node_id) + '</td><td>' + (item.correct ? '✓' : '×') + '</td><td>' + esc(dateText(item.practicedAt)) + '</td></tr>';
    }).join('');
    const stats = current.stats || {};
    els.parentAnalytics.innerHTML =
      '<div class="form-row" style="grid-template-columns:minmax(160px,240px) 1fr;">' +
        '<label class="field">查看用戶<select id="admin-stats-user">' + options + '</select></label>' +
      '</div>' +
      '<div class="parent-stats" style="margin-top:12px;">' +
        '<div class="parent-stat"><strong>' + fmtInt(stats.mastered) + '</strong><span>已掌握詞 · 共 ' + fmtInt(stats.total) + '</span></div>' +
        '<div class="parent-stat"><strong>' + fmtInt(stats.attempted) + '</strong><span>做過詞 · 覆蓋 ' + fmtPct(stats.coverage) + '%</span></div>' +
        '<div class="parent-stat"><strong>' + fmtPct(stats.accuracy) + '%</strong><span>正確率 · ' + fmtInt(stats.totalAttempts) + ' 次作答</span></div>' +
        '<div class="parent-stat"><strong>' + fmtInt(stats.recent7) + '</strong><span>近七日作答</span></div>' +
      '</div>' +
      '<h3 style="margin:18px 0 8px;font-size:14px;">主題掌握</h3>' +
      '<table class="analytics-table"><thead><tr><th>主題</th><th>總數</th><th>做過</th><th>掌握</th><th>正確率</th><th>覆蓋率</th></tr></thead><tbody>' + nodeRows + '</tbody></table>' +
      (weakRows ? '<h3 style="margin:18px 0 8px;font-size:14px;">需要複習的詞</h3><table class="analytics-table"><thead><tr><th>單詞</th><th>主題</th><th>答錯</th><th>Level</th></tr></thead><tbody>' + weakRows + '</tbody></table>' : '') +
      (recentRows ? '<h3 style="margin:18px 0 8px;font-size:14px;">最近作答</h3><table class="analytics-table"><thead><tr><th>單詞</th><th>主題</th><th>結果</th><th>日期</th></tr></thead><tbody>' + recentRows + '</tbody></table>' : '');
  }

  async function loadBank() {
    if (!isAdmin() || state.bank.loading) return;
    state.bank.loading = true;
    if (state.parentTab === 'bank') renderBank();
    try {
      const params = new URLSearchParams();
      if (state.bank.theme) params.set('theme', state.bank.theme);
      if (state.bank.level) params.set('level', String(state.bank.level));
      if (state.bank.q) params.set('q', state.bank.q);
      params.set('offset', String(state.bank.offset));
      params.set('limit', String(state.bank.limit));
      const data = await api('/words?' + params.toString());
      state.bank.total = Number(data.total) || 0;
      state.bank.words = Array.isArray(data.words) ? data.words : [];
      state.bank.offset = Number(data.offset) || 0;
      state.bank.loaded = true;
    } catch (error) {
      state.bank.words = [];
      toast(error.message || '載入詞庫失敗');
    } finally {
      state.bank.loading = false;
      if (state.mode === 'parent' && state.parentTab === 'bank') renderBank();
    }
  }

  function renderBank() {
    if (!isAdmin()) return;
    const themeOptions = '<option value="">全部主題</option>' + state.nodes.map(node =>
      '<option value="' + esc(node.node_id) + '"' + (state.bank.theme === node.node_id ? ' selected' : '') + '>' + esc(node.title) + '</option>'
    ).join('');
    const levelOptions = [0, 1, 2, 3].map(level =>
      '<option value="' + level + '"' + (Number(state.bank.level) === level ? ' selected' : '') + '>' + (level ? 'Level ' + level : '全部難度') + '</option>'
    ).join('');
    const rows = state.bank.words.map(word => {
      const example = word.example && word.example.en ? word.example.en : '—';
      return '<tr><td><strong>' + esc(word.word) + '</strong></td><td>' + esc((word.syllables || []).join('·')) + '</td><td>' + esc(word.meaning) + '</td><td>L' + fmtInt(word.level) + '</td><td>' + esc(example) + '</td></tr>';
    }).join('');
    const start = state.bank.total ? state.bank.offset + 1 : 0;
    const end = Math.min(state.bank.total, state.bank.offset + state.bank.words.length);
    els.parentBank.innerHTML =
      '<form class="bank-toolbar" id="bank-form">' +
        '<label class="field">主題<select id="bank-theme">' + themeOptions + '</select></label>' +
        '<label class="field">難度<select id="bank-level">' + levelOptions + '</select></label>' +
        '<label class="field is-grow">搜尋<input type="search" id="bank-q" value="' + esc(state.bank.q) + '" placeholder="英文、中文或釋義"></label>' +
        '<button type="submit" class="btn btn-soft">查詢</button>' +
      '</form>' +
      (state.bank.loading
        ? '<div class="empty"><strong>正在載入詞庫</strong>請稍等。</div>'
        : rows
          ? '<table class="bank-table"><thead><tr><th>單詞</th><th>音節</th><th>中文</th><th>等級</th><th>例句</th></tr></thead><tbody>' + rows + '</tbody></table>' +
            '<div class="bank-pager"><span>顯示 ' + start + '–' + end + ' / ' + fmtInt(state.bank.total) + '</span><span><button type="button" class="mini-btn" data-bank-prev' + (state.bank.offset <= 0 ? ' disabled' : '') + '>上一頁</button> <button type="button" class="mini-btn" data-bank-next' + (end >= state.bank.total ? ' disabled' : '') + '>下一頁</button></span></div>'
          : '<div class="empty"><strong>沒有符合的單詞</strong>換個主題、難度或關鍵字試試。</div>');
  }

  function setMode(mode) {
    if (mode === 'parent' && !isAdmin()) {
      toast('只有管理員可以進入管理設定');
      return;
    }
    state.mode = mode;
    $$('[data-mode]').forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (mode === 'parent') {
      state.adminStats = null;
      loadAdminData().then(() => {
        if (state.mode === 'parent') renderAll();
      });
    }
    renderAll();
  }

  /* ===== Events ===== */
  document.addEventListener('pointerdown', () => { state.hasInteracted = true; }, { once: true });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && state.mode === 'child' && state.view === 'hall' && state.expandedUnitId) {
      state.expandedUnitId = null;
      if (state.path) renderPathMap(state.path);
    }
  });

  document.addEventListener('click', event => {
    const target = event.target.closest('button, [data-mode]');
    if (!target) return;

    if (target.matches('[data-mode]')) {
      setMode(target.dataset.mode);
      return;
    }

    if (target.id === 'sound-btn') {
      state.sound = !state.sound;
      if (!state.sound) {
        stopAudio();
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      }
      renderAll();
      return;
    }

    if (target.id === 'hall-parent-btn') {
      setMode('parent');
      return;
    }

    if (target.id === 'parent-child-btn') {
      setMode('child');
      return;
    }

    if (target.matches('[data-hall-tab]')) {
      state.hallTab = target.dataset.hallTab;
      state.expandedUnitId = null;
      syncHallTabs();
      return;
    }

    if (target.matches('[data-retry-path]')) {
      reloadPath();
      return;
    }

    if (target.matches('[data-sea-tab]')) {
      state.selectedSeaId = target.dataset.seaTab;
      state.expandedUnitId = null;
      state.showAllCoreSegments = false;
      if (state.path) {
        renderSeaTabs(state.path);
        renderPathMap(state.path);
      }
      return;
    }

    if (target.matches('[data-toggle-core-segments]')) {
      state.showAllCoreSegments = !state.showAllCoreSegments;
      if (state.path) renderPathMap(state.path);
      return;
    }

    if (target.matches('[data-pref-goal]')) {
      const goal = Number(target.dataset.prefGoal);
      if (goal) savePathPrefs({ dailyGoal: goal });
      return;
    }

    if (target.matches('[data-pref-count]')) {
      const count = Number(target.dataset.prefCount);
      if (count) savePathPrefs({ preferredCount: count });
      return;
    }

    if (target.matches('[data-path-start]')) {
      startPath(target.dataset.pathStart);
      return;
    }

    if (target.matches('[data-unit-toggle]')) {
      const id = target.dataset.unitToggle;
      state.expandedUnitId = String(state.expandedUnitId || '') === String(id) ? null : id;
      if (state.path) renderPathMap(state.path);
      return;
    }

    if (target.matches('[data-unit-close]')) {
      state.expandedUnitId = null;
      if (state.path) renderPathMap(state.path);
      return;
    }

    if (target.matches('[data-path-unit-start]')) {
      startPath('unit', target.dataset.pathUnitStart);
      return;
    }

    if (target.matches('[data-path-placement]')) {
      startPath('placement', target.dataset.pathPlacement, 5);
      return;
    }

    if (target.matches('[data-level]')) {
      state.levelFilter = Number(target.dataset.level) || 0;
      $$('#level-filter button').forEach(button => button.classList.toggle('is-active', button === target));
      return;
    }

    if (target.matches('[data-theme-start]')) {
      startPractice(target.dataset.themeStart);
      return;
    }

    if (target.matches('[data-start-task]')) {
      startTask(target.dataset.startTask);
      return;
    }

    if (target.id === 'play-word') {
      speakCurrent();
      return;
    }

    if (target.id === 'shuffle-blocks') {
      shuffleTray();
      return;
    }

    if (target.id === 'check-answer') {
      checkAnswer();
      return;
    }

    if (target.id === 'reveal-answer') {
      revealAnswer();
      return;
    }

    if (target.id === 'quit-round') {
      quitRound();
      return;
    }

    if (target.id === 'card-sound') {
      const word = state.round && state.round.lastResult && state.round.lastResult.word;
      if (word) speak(word.word, 0.86);
      return;
    }

    if (target.id === 'card-next') {
      nextWord();
      return;
    }

    if (target.id === 'summary-again') {
      const summary = state.summary;
      if (!summary) return;
      if (summary.isPath || summary.pathResult) {
        const pr = summary.pathResult;
        if (pr && pr.placementPassed) {
          const unlockedObj = pr.unlockedUnit;
          const nextUnitId = (unlockedObj && typeof unlockedObj === 'object' && unlockedObj.id)
            ? unlockedObj.id
            : (pr.unlockedUnitId || pr.unitId || (state.lastPathParams && state.lastPathParams.unitId));
          if (nextUnitId) {
            startPath('unit', nextUnitId);
            return;
          }
        }
        if (state.lastPathParams) {
          startPath(state.lastPathParams.mode, state.lastPathParams.unitId, state.lastPathParams.count);
          return;
        }
        startPath('smart');
        return;
      }
      if (summary.mode === 'task' && summary.taskId) startTask(summary.taskId);
      else if (summary.practice) startPractice(summary.practice.theme);
      return;
    }

    if (target.id === 'summary-back') {
      state.view = 'hall';
      state.summary = null;
      renderAll();
      refreshOverview();
      return;
    }

    if (target.matches('[data-parent-tab]')) {
      state.parentTab = target.dataset.parentTab;
      renderParent();
      return;
    }

    if (target.matches('[data-tree-theme]')) {
      state.bank.theme = target.dataset.treeTheme || '';
      state.bank.offset = 0;
      state.parentTab = 'bank';
      state.bank.loaded = false;
      renderParent();
      loadBank();
      return;
    }

    if (target.matches('[data-admin-archive]')) {
      archiveTask(target.dataset.adminArchive, target.dataset.next === '1');
      return;
    }

    if (target.matches('[data-admin-delete]')) {
      deleteTask(target.dataset.adminDelete);
      return;
    }

    if (target.matches('[data-admin-wrong]')) {
      showWrongWords(target.dataset.adminWrong);
      return;
    }

    if (target.matches('[data-bank-prev]')) {
      state.bank.offset = Math.max(0, state.bank.offset - state.bank.limit);
      state.bank.loaded = false;
      loadBank();
      return;
    }

    if (target.matches('[data-bank-next]')) {
      state.bank.offset += state.bank.limit;
      state.bank.loaded = false;
      loadBank();
      return;
    }
  });

  document.addEventListener('click', event => {
    const block = event.target.closest('.block');
    if (block && state.round && !state.round.answered) {
      const inSlot = block.closest('.slot');
      if (inSlot) removeBlock(block.dataset.block);
      else placeBlock(block.dataset.block);
    }
  });

  document.addEventListener('dragstart', event => {
    const block = event.target.closest('.block');
    if (!block || !state.round || state.round.answered) {
      if (block) event.preventDefault();
      return;
    }
    event.dataTransfer.setData('text/plain', block.dataset.block);
    event.dataTransfer.effectAllowed = 'move';
    block.classList.add('is-dragging');
  });

  document.addEventListener('dragend', event => {
    const block = event.target.closest('.block');
    if (block) block.classList.remove('is-dragging');
    $$('.slot.is-target').forEach(slot => slot.classList.remove('is-target'));
  });

  document.addEventListener('dragover', event => {
    const slot = event.target.closest('.slot');
    if (slot && state.round && !state.round.answered) {
      event.preventDefault();
      slot.classList.add('is-target');
    }
  });

  document.addEventListener('dragleave', event => {
    const slot = event.target.closest('.slot');
    if (slot) slot.classList.remove('is-target');
  });

  document.addEventListener('drop', event => {
    if (!state.round || state.round.answered) return;
    const slot = event.target.closest('.slot');
    const tray = event.target.closest('#tray');
    if (slot) {
      event.preventDefault();
      slot.classList.remove('is-target');
      const id = event.dataTransfer.getData('text/plain');
      if (id) placeBlock(id, Number(slot.dataset.slot));
      return;
    }
    if (tray) {
      event.preventDefault();
      const id = event.dataTransfer.getData('text/plain');
      if (id) removeBlock(id);
    }
  });

  document.addEventListener('change', event => {
    const target = event.target;
    if (target.matches('[data-admin-theme]')) {
      if (target.checked) state.adminForm.themes.add(target.value);
      else state.adminForm.themes.delete(target.value);
      return;
    }
    if (target.matches('[data-admin-user]')) {
      const id = String(target.value);
      if (target.checked) state.adminForm.users.add(id);
      else state.adminForm.users.delete(id);
      return;
    }
    if (target.matches('[data-admin-assign]')) {
      state.adminForm.assign = target.value;
      const picker = $('#admin-user-picker');
      if (picker) picker.hidden = target.value === 'all';
      return;
    }
    if (target.id === 'admin-task-level') {
      state.adminForm.level = Number(target.value) || 0;
      return;
    }
    if (target.id === 'admin-task-batch') {
      state.adminForm.batchSize = Math.max(1, Math.min(30, Number(target.value) || 8));
      return;
    }
    if (target.id === 'admin-stats-user') {
      state.statsUserId = target.value;
      renderAdminStats();
      return;
    }
  });

  document.addEventListener('input', event => {
    if (event.target.id === 'admin-task-name') {
      state.adminForm.name = event.target.value;
    }
  });

  document.addEventListener('submit', event => {
    if (event.target.id === 'admin-task-form') {
      event.preventDefault();
      submitAdminTask(event.target);
      return;
    }
    if (event.target.id === 'bank-form') {
      event.preventDefault();
      state.bank.theme = $('#bank-theme') ? $('#bank-theme').value : '';
      state.bank.level = $('#bank-level') ? Number($('#bank-level').value) || 0 : 0;
      state.bank.q = $('#bank-q') ? $('#bank-q').value.trim() : '';
      state.bank.offset = 0;
      state.bank.loaded = false;
      loadBank();
    }
  });

  async function submitAdminTask(form) {
    if (state.busy) return;
    const name = ($('#admin-task-name') && $('#admin-task-name').value || '').trim();
    const themes = $$('[data-admin-theme]:checked').map(input => input.value);
    const level = Number($('#admin-task-level') ? $('#admin-task-level').value : 0) || 0;
    const batchSize = Number($('#admin-task-batch') ? $('#admin-task-batch').value : 8) || 8;
    const assign = ($('[data-admin-assign]:checked') && $('[data-admin-assign]:checked').value) || 'all';
    const users = assign === 'all' ? [] : $$('[data-admin-user]:checked').map(input => input.value);
    if (!name) {
      toast('請填寫任務名稱');
      return;
    }
    if (!themes.length && !level) {
      toast('請至少選擇一個主題或難度');
      return;
    }
    if (assign === 'selected' && !users.length) {
      toast('請至少選擇一個用戶');
      return;
    }
    state.busy = true;
    try {
      const result = await api('/tasks', {
        method: 'POST',
        body: {
          task_name: name,
          target_nodes: themes,
          level,
          batch_size: batchSize,
          pass_streak: 2,
          userIds: users
        }
      });
      const skipped = Array.isArray(result.skipped) ? result.skipped.length : 0;
      toast('已建立 ' + fmtInt(result.created) + ' 個任務' + (skipped ? '，' + skipped + ' 個用戶沒有可用單詞' : ''));
      state.adminForm.name = '';
      state.adminForm.themes.clear();
      state.adminForm.users.clear();
      await Promise.all([loadAdminData(), loadOverview()]);
      renderParent();
    } catch (error) {
      toast(error.message || '建立任務失敗');
    } finally {
      state.busy = false;
    }
  }

  async function archiveTask(taskId, archived) {
    if (!taskId) return;
    if (!window.confirm(archived ? '歸檔這批任務？' : '取消歸檔這批任務？')) return;
    try {
      await api('/tasks/' + encodeURIComponent(taskId), {
        method: 'PUT',
        body: { is_archived: archived }
      });
      await Promise.all([loadAdminData(), loadOverview()]);
      renderParent();
      toast(archived ? '已歸檔' : '已取消歸檔');
    } catch (error) {
      toast(error.message || '更新任務失敗');
    }
  }

  async function deleteTask(taskId) {
    if (!taskId) return;
    if (!window.confirm('刪除這批任務？相關的作答與掌握記錄會一併清除，這個動作不能復原。')) return;
    try {
      await api('/tasks/' + encodeURIComponent(taskId), { method: 'DELETE' });
      await Promise.all([loadAdminData(), loadOverview()]);
      renderParent();
      toast('已刪除任務');
    } catch (error) {
      toast(error.message || '刪除任務失敗');
    }
  }

  async function showWrongWords(taskId) {
    try {
      const list = await api('/tasks/' + encodeURIComponent(taskId) + '/wrong');
      const items = Array.isArray(list) ? list : [];
      const backdrop = document.createElement('div');
      backdrop.className = 'word-card-backdrop';
      backdrop.innerHTML = '<article class="word-card" role="dialog" aria-modal="true">' +
        '<div class="card-ribbon">錯詞複習</div>' +
        '<h2 style="margin:0 0 4px;font-size:24px;">需要再看的詞</h2>' +
        '<p class="task-foot-note" style="margin:0 0 16px;">共 ' + items.length + ' 個詞；按答錯次數排序。</p>' +
        (items.length
          ? '<div>' + items.map(item => '<span class="wrong-chip"><strong>' + esc(item.word) + '</strong><span>' + esc(item.meaning) + '</span><em>×' + fmtInt(item.total_wrong) + '</em></span>').join('') + '</div>'
          : '<div class="empty"><strong>沒有未掌握的錯詞</strong>這批任務看起來很穩。</div>') +
        '<div class="card-foot" style="justify-content:flex-end;"><button type="button" class="btn btn-primary" data-close-modal>關閉</button></div>' +
        '</article>';
      document.body.appendChild(backdrop);
      backdrop.addEventListener('click', event => {
        if (event.target === backdrop || event.target.closest('[data-close-modal]')) backdrop.remove();
      });
    } catch (error) {
      toast(error.message || '載入錯詞失敗');
    }
  }

  boot();
})();
