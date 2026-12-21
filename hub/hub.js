(function () {
  'use strict';

  const FALLBACK_TOOLS = [
    {
      id: 'shizi',
      name: '識字樂',
      short: '識字樂',
      entry: '/tools/shizi/',
      weight: 0.4,
      active: true,
      accent: '#5546b8',
      icon: 'book',
      desc: '拖動部件拼出漢字，保留原本的任務、語音與進度。'
    },
    {
      id: 'grammar',
      name: '文法花園',
      short: '文法',
      entry: '/tools/grammar/',
      weight: 0.4,
      active: true,
      accent: '#2f8f6b',
      icon: 'leaf',
      desc: '由詞法到時態，用自適應練習把英文文法一步一步練成直覺。'
    },
    {
      id: 'sentence',
      name: '句子重組',
      short: '句子',
      entry: '/tools/sentence/',
      weight: 0.22,
      order: 5,
      active: true,
      accent: '#7a4ab8',
      icon: 'pen',
      desc: '把詞語卡排成通順句子，練四素句、特殊句式與各種複句。'
    },
    {
      id: 'gk',
      name: '常識問答',
      short: '常識',
      entry: '/tools/gk/',
      weight: 0.2,
      order: 6,
      active: true,
      accent: '#2f8f6b',
      icon: 'compass',
      desc: '香港、社會、歷史、世界、科學、環境與健康，一題一題累積常識。'
    },
    {
      id: 'math',
      name: '數學計算',
      short: '數學',
      entry: '/tools/math/',
      weight: 0.2,
      order: 7,
      active: true,
      accent: '#1f6f8b',
      icon: 'calc',
      desc: '加、減、乘、除四則運算，輸入答案即時核對，按運算類型集中練習。'
    },
    {
      id: 'spell',
      name: '英文拆拆拆',
      short: '拆詞',
      entry: '/tools/spell/',
      weight: 0.3,
      active: true,
      accent: '#1f6f8b',
      icon: 'blocks',
      desc: '把英文單詞按音節拆成積木，拖回正確順序，邊玩邊記住讀音、意思和例句。'
    },
    {
      id: 'idiom',
      name: '成語天地',
      short: '成語',
      entry: '/tools/idiom/',
      weight: 0.25,
      active: true,
      accent: '#a8452f',
      icon: 'spark',
      desc: '按場景練成語，從神態、心情到寫景，把表達詞彙一點一點累積起來。'
    },
    {
      id: 'poetry',
      name: '古詩詞',
      short: '古詩',
      entry: '/tools/poetry/',
      weight: 0.2,
      order: 8,
      active: true,
      accent: '#33466f',
      icon: 'pen',
      desc: '聽詩、懂意、排句、補字、背誦、默寫，一首一首走進古詩的世界。'
    }
  ];

  let TOOLS = FALLBACK_TOOLS.slice();

  const NAV_ITEMS = [
    { id: 'overview', label: '總覽', icon: 'grid' },
    { id: 'ranking', label: '綜合排名', icon: 'trophy' },
    { id: 'shop', label: '積分商城', icon: 'gift' },
    { id: 'profile', label: '學習檔案', icon: 'user' }
  ];

  const ADMIN_NAV = { id: 'admin', label: '用戶管理', icon: 'users' };

  const SHOP_ICON_PICKS = [
    '🎁', '🍦', '🎬', '🎮', '📚', '🧸', '🍕', '🚲',
    '🎨', '⏰', '🌟', '🎫', '🍰', '🏀', '🎵', '🌈'
  ];

  const DEFAULT_SHOP_CATEGORIES = ['特權', '零食', '玩具', '活動', '其他'];

  const RESET_SCOPES = [
    { id: 'shizi', label: '識字樂', sub: '' },
    { id: 'grammar', label: '文法花園', sub: '含進階花徑與 SRS' },
    { id: 'spell', label: '英文拆拆拆', sub: '含航海進階與 SRS' },
    { id: 'idiom', label: '成語天地', sub: '' },
    { id: 'sentence', label: '句子重組', sub: '' },
    { id: 'math', label: '數學計算', sub: '' },
    { id: 'gk', label: '常識問答', sub: '' },
    { id: 'poetry', label: '古詩詞', sub: '' }
  ];

  const AVATAR_PICKS = [
    '🐱', '🐶', '🐰', '🦊', '🐼', '🐨',
    '🐯', '🦁', '🐸', '🐵', '🐷', '🐻',
    '🌸', '🍎', '⭐', '🌙', '🎨', '👧',
    '👦', '👩', '👨'
  ];

  const ICONS = {
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"></rect><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"></rect><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"></rect><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"></rect>',
    trophy: '<path d="M8 21h8"></path><path d="M12 17v4"></path><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"></path><path d="M7 6H4v2a3 3 0 0 0 3 3"></path><path d="M17 6h3v2a3 3 0 0 1-3 3"></path>',
    user: '<circle cx="12" cy="8" r="3.5"></circle><path d="M5 20a7 7 0 0 1 14 0"></path>',
    users: '<circle cx="9" cy="8" r="3"></circle><path d="M3 19a6 6 0 0 1 12 0"></path><path d="M16 5.5a3 3 0 0 1 0 5.8"></path><path d="M18 19a5 5 0 0 0-2-4"></path>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z"></path><path d="M4 17.5h16"></path><path d="M8 7h8"></path>',
    spark: '<path d="M12 3v4"></path><path d="M12 17v4"></path><path d="M3 12h4"></path><path d="M17 12h4"></path><path d="M5.6 5.6l2.8 2.8"></path><path d="M15.6 15.6l2.8 2.8"></path><path d="M18.4 5.6l-2.8 2.8"></path><path d="M8.4 15.6l-2.8 2.8"></path>',
    pen: '<path d="M4 20l4-1 10-10a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"></path><path d="M14 6l4 4"></path>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"></rect><path d="M8 7h8"></path><path d="M8 11h2"></path><path d="M14 11h2"></path><path d="M8 15h2"></path><path d="M14 15h2"></path><path d="M8 19h2"></path><path d="M14 19h2"></path>',
    compass: '<circle cx="12" cy="12" r="9"></circle><path d="M15.5 8.5l-2.1 5-5 2.1 2.1-5 5-2.1Z"></path><path d="M12 3v2"></path><path d="M12 19v2"></path><path d="M3 12h2"></path><path d="M19 12h2"></path>',
    leaf: '<path d="M20 4c-7 0-12 4-12 10a5 5 0 0 0 5 5c6 0 7-8 7-15Z"></path><path d="M4 20c2-6 7-9 13-11"></path>',
    blocks: '<rect x="3.5" y="4" width="7" height="6" rx="1.5"></rect><rect x="13.5" y="4" width="7" height="6" rx="1.5"></rect><rect x="3.5" y="14" width="7" height="6" rx="1.5"></rect><rect x="13.5" y="14" width="7" height="6" rx="1.5"></rect><path d="M10.5 7h3"></path><path d="M10.5 17h3"></path>',
    arrowRight: '<path d="M5 12h14"></path><path d="M13 6l6 6-6 6"></path>',
    arrowLeft: '<path d="M19 12H5"></path><path d="M11 6l-6 6 6 6"></path>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.3"></path><path d="M20 5v6h-6"></path>',
    external: '<path d="M14 4h6v6"></path><path d="M20 4 10 14"></path><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"></path>',
    search: '<circle cx="11" cy="11" r="6.5"></circle><path d="M16 16l4 4"></path>',
    edit: '<path d="M4 20l4-1 10-10a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"></path><path d="M14 6l4 4"></path>',
    rotate: '<path d="M4 10a8 8 0 1 1 2 7"></path><path d="M4 4v6h6"></path>',
    trash: '<path d="M4 7h16"></path><path d="M9 7V4h6v3"></path><path d="M6 7l1 13h10l1-13"></path><path d="M10 11v5"></path><path d="M14 11v5"></path>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"></rect><path d="M12 8v13"></path><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"></path><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"></path>',
    check: '<path d="M20 6 9 17l-5-5"></path>',
    plus: '<path d="M12 5v14"></path><path d="M5 12h14"></path>',
    coins: '<circle cx="9" cy="10" r="5"></circle><path d="M14.5 9.2A5 5 0 1 1 10 17"></path>'
  };

  const state = {
    user: null,
    stats: null,
    ranking: [],
    adminUsers: null,
    view: 'overview',
    rankTab: 'overall',
    authMode: 'login',
    adminQuery: '',
    adminRole: 'all',
    editingUserId: null,
    confirmAction: null,
    collapsed: false,
    shopSummary: null,
    shopTab: 'browse',
    shopCategory: 'all',
    shopQuery: '',
    shopOnlyAffordable: false,
    shopAdminItems: null,
    shopAdminItemStatus: 'all',
    shopAdminItemQuery: '',
    shopAdminRedemptions: null,
    shopAdminBalances: [],
    shopAdminPendingCount: 0,
    shopOrderStatus: 'all',
    shopOrderUserId: '',
    redeemingItem: null,
    editingShopItemId: null,
    handlingOrder: null,
    shopSeeding: false,
    shopLedger: null,
    shopLedgerKind: 'all',
    shopLedgerLoading: false,
    shopLedgerBalance: null,
    memberLedgerUser: null,
    memberLedgerKind: 'all',
    memberLedgerData: null,
    memberLedgerLoading: false,
    adjustingMember: null,
    adjustMode: 'add',
    resetTargetUser: null,
    resetSubmitting: false
  };

  const els = {
    boot: document.getElementById('boot-screen'),
    authRoot: document.getElementById('auth-root'),
    authForm: document.getElementById('auth-form'),
    authTitle: document.getElementById('auth-title'),
    authSubtitle: document.getElementById('auth-subtitle'),
    authUsername: document.getElementById('auth-username'),
    authPassword: document.getElementById('auth-password'),
    authError: document.getElementById('auth-error'),
    authSubmit: document.getElementById('auth-submit'),
    authSwitch: document.getElementById('auth-switch'),
    appRoot: document.getElementById('app-root'),
    sidebar: document.getElementById('sidebar'),
    toolNav: document.getElementById('tool-nav'),
    sharedNav: document.getElementById('shared-nav'),
    collapseBtn: document.getElementById('collapse-btn'),
    menuBtn: document.getElementById('menu-btn'),
    drawerClose: document.getElementById('drawer-close'),
    overlay: document.getElementById('nav-overlay'),
    topAvatar: document.getElementById('top-avatar'),
    topName: document.getElementById('top-name'),
    topUsername: document.getElementById('top-username'),
    topRole: document.getElementById('top-role'),
    accountBtn: document.getElementById('account-btn'),
    logoutBtn: document.getElementById('logout-btn'),
    main: document.getElementById('main'),
    userDialog: document.getElementById('user-dialog'),
    userDialogTitle: document.getElementById('user-dialog-title'),
    userDialogSummary: document.getElementById('user-dialog-summary'),
    userForm: document.getElementById('user-form'),
    userNickname: document.getElementById('user-nickname'),
    userNicknameError: document.getElementById('user-nickname-error'),
    userAvatar: document.getElementById('user-avatar'),
    userAvatarPicks: document.getElementById('user-avatar-picks'),
    userAvatarPreview: document.getElementById('user-avatar-preview'),
    userRole: document.getElementById('user-role'),
    userRoleHint: document.getElementById('user-role-hint'),
    userPassword: document.getElementById('user-password'),
    userFormError: document.getElementById('user-form-error'),
    userSave: document.getElementById('user-save'),
    confirmDialog: document.getElementById('confirm-dialog'),
    confirmTitle: document.getElementById('confirm-title'),
    confirmMessage: document.getElementById('confirm-message'),
    confirmError: document.getElementById('confirm-error'),
    confirmAccept: document.getElementById('confirm-accept'),
    redeemDialog: document.getElementById('redeem-dialog'),
    redeemSummary: document.getElementById('redeem-summary'),
    redeemBreakdown: document.getElementById('redeem-breakdown'),
    redeemForm: document.getElementById('redeem-form'),
    redeemNote: document.getElementById('redeem-note'),
    redeemNoteCount: document.getElementById('redeem-note-count'),
    redeemError: document.getElementById('redeem-error'),
    redeemSubmit: document.getElementById('redeem-submit'),
    shopItemDialog: document.getElementById('shop-item-dialog'),
    shopItemDialogTitle: document.getElementById('shop-item-dialog-title'),
    shopItemForm: document.getElementById('shop-item-form'),
    shopItemName: document.getElementById('shop-item-name'),
    shopItemNameError: document.getElementById('shop-item-name-error'),
    shopItemIcon: document.getElementById('shop-item-icon'),
    shopIconPicks: document.getElementById('shop-icon-picks'),
    shopItemIconPreview: document.getElementById('shop-item-icon-preview'),
    shopItemCategory: document.getElementById('shop-item-category'),
    shopItemCost: document.getElementById('shop-item-cost'),
    shopItemCostHint: document.getElementById('shop-item-cost-hint'),
    shopItemStock: document.getElementById('shop-item-stock'),
    shopItemSort: document.getElementById('shop-item-sort'),
    shopItemDesc: document.getElementById('shop-item-desc'),
    shopItemDescCount: document.getElementById('shop-item-desc-count'),
    shopItemEnabled: document.getElementById('shop-item-enabled'),
    shopItemError: document.getElementById('shop-item-error'),
    shopItemSave: document.getElementById('shop-item-save'),
    orderHandleDialog: document.getElementById('order-handle-dialog'),
    orderHandleEyebrow: document.getElementById('order-handle-eyebrow'),
    orderHandleTitle: document.getElementById('order-handle-title'),
    orderHandleSummary: document.getElementById('order-handle-summary'),
    orderHandleForm: document.getElementById('order-handle-form'),
    orderHandleNoteLabel: document.getElementById('order-handle-note-label'),
    orderHandleNote: document.getElementById('order-handle-note'),
    orderHandleNoteCount: document.getElementById('order-handle-note-count'),
    orderHandleError: document.getElementById('order-handle-error'),
    orderHandleSubmit: document.getElementById('order-handle-submit'),
    memberLedgerDialog: document.getElementById('member-ledger-dialog'),
    memberLedgerTitle: document.getElementById('member-ledger-title'),
    memberLedgerSummary: document.getElementById('member-ledger-summary'),
    memberLedgerFilters: document.getElementById('member-ledger-filters'),
    memberLedgerBody: document.getElementById('member-ledger-body'),
    pointsAdjustDialog: document.getElementById('points-adjust-dialog'),
    pointsAdjustTitle: document.getElementById('points-adjust-title'),
    pointsAdjustSummary: document.getElementById('points-adjust-summary'),
    pointsAdjustForm: document.getElementById('points-adjust-form'),
    pointsAdjustAmount: document.getElementById('points-adjust-amount'),
    adjustQuickRow: document.getElementById('adjust-quick-row'),
    pointsAdjustReason: document.getElementById('points-adjust-reason'),
    pointsAdjustReasonCount: document.getElementById('points-adjust-reason-count'),
    pointsAdjustPreview: document.getElementById('points-adjust-preview'),
    pointsAdjustError: document.getElementById('points-adjust-error'),
    pointsAdjustSubmit: document.getElementById('points-adjust-submit'),
    resetProgressDialog: document.getElementById('reset-progress-dialog'),
    resetUserSummary: document.getElementById('reset-user-summary'),
    resetProgressForm: document.getElementById('reset-progress-form'),
    resetScopesGrid: document.getElementById('reset-scopes-grid'),
    resetToolPoints: document.getElementById('reset-tool-points'),
    resetClearShop: document.getElementById('reset-clear-shop'),
    resetFormError: document.getElementById('reset-form-error'),
    resetSubmit: document.getElementById('reset-submit'),
    toast: document.getElementById('toast'),
    live: document.getElementById('live')
  };

  let toolFrame = null;
  let toastTimer = null;
  let lastSync = 0;
  let shopOrdersReqId = 0;
  let shopLedgerReqId = 0;
  let memberLedgerReqId = 0;

  /* ===== Utilities ===== */
  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[char];
    });
  }

  function hexToRgb(hex) {
    let value = String(hex || '').replace('#', '');
    if (value.length === 3) value = value.split('').map(function (part) { return part + part; }).join('');
    if (!/^[0-9a-f]{6}$/i.test(value)) return null;
    return [
      parseInt(value.slice(0, 2), 16),
      parseInt(value.slice(2, 4), 16),
      parseInt(value.slice(4, 6), 16)
    ];
  }

  function mixHex(first, second, firstWeight) {
    const a = hexToRgb(first);
    const b = hexToRgb(second);
    if (!a || !b) return first;
    const weight = Math.max(0, Math.min(1, firstWeight));
    return '#' + a.map(function (channel, index) {
      return Math.round(channel * weight + b[index] * (1 - weight)).toString(16).padStart(2, '0');
    }).join('');
  }

  function rgba(hex, alpha) {
    const rgb = hexToRgb(hex);
    if (!rgb) return 'rgba(255, 255, 255, ' + alpha + ')';
    return 'rgba(' + rgb.join(', ') + ', ' + alpha + ')';
  }

  function applySidebarTheme(tool) {
    const root = document.documentElement;
    const properties = [
      '--sidebar', '--sidebar-2', '--sidebar-muted', '--sidebar-accent',
      '--sidebar-icon', '--sidebar-brand', '--sidebar-hover', '--sidebar-active'
    ];
    if (!tool || !tool.accent) {
      properties.forEach(function (name) { root.style.removeProperty(name); });
      return;
    }
    const accent = tool.accent;
    root.style.setProperty('--sidebar', mixHex(accent, '#0f171b', 0.30));
    root.style.setProperty('--sidebar-2', mixHex(accent, '#10181c', 0.40));
    root.style.setProperty('--sidebar-muted', mixHex(accent, '#93a5a2', 0.18));
    root.style.setProperty('--sidebar-accent', mixHex(accent, '#ffffff', 0.35));
    root.style.setProperty('--sidebar-icon', mixHex(accent, '#ffffff', 0.55));
    root.style.setProperty('--sidebar-brand', accent);
    root.style.setProperty('--sidebar-hover', rgba(accent, 0.14));
    root.style.setProperty('--sidebar-active', rgba(accent, 0.22));
  }

  function icon(name, size) {
    const body = ICONS[name] || ICONS.grid;
    return '<svg class="od-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="--od-icon-size:' + (size || 18) + 'px">' + body + '</svg>';
  }

  function fmtInt(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number.toLocaleString('zh-HK') : '0';
  }

  function fmtPct(value) {
    const number = Math.round(Number(value) * 10) / 10;
    if (!Number.isFinite(number)) return '0';
    return number.toFixed(1).replace(/\.0$/, '');
  }

  function avgTimeText(ms) {
    const value = Number(ms);
    if (!Number.isFinite(value) || value <= 0) return '—';
    return (value / 1000).toFixed(1) + 's';
  }

  function toolById(id) {
    return TOOLS.find(function (tool) { return tool.id === id; }) || null;
  }

  function toolName(id) {
    const tool = toolById(id);
    return tool ? tool.name : id;
  }

  function hueFrom(seed) {
    const text = String(seed || '?');
    let hue = 0;
    for (let i = 0; i < text.length; i += 1) {
      hue = (hue * 31 + text.charCodeAt(i)) % 360;
    }
    return hue;
  }

  function avatarHTML(user, size) {
    const cls = 'avatar avatar-' + (size || 'md');
    const value = user && user.avatar ? String(user.avatar).trim() : '';
    if (value && /^(https?:\/\/|data:image\/)/i.test(value)) {
      return '<span class="' + cls + '"><img src="' + esc(value) + '" alt=""></span>';
    }
    const name = (user && (user.nickname || user.username)) || '?';
    const chars = Array.from(name);
    let fallback = chars.length ? chars[chars.length - 1] : '?';
    if (/^[A-Za-z0-9]/.test(name)) fallback = name.charAt(0).toUpperCase();
    return '<span class="' + cls + '" style="--avatar-hue:' + hueFrom(user && (user.id || user.username)) + '">' + esc(value || fallback) + '</span>';
  }

  function roleLabel(role) {
    return role === 'admin' ? '管理員' : '學生';
  }

  function weekdayShort(dateText) {
    const date = new Date(dateText + 'T00:00:00');
    if (Number.isNaN(date.getTime())) return '';
    return ['日', '一', '二', '三', '四', '五', '六'][date.getDay()];
  }

  function todayLabel() {
    try {
      return new Intl.DateTimeFormat('zh-HK', {
        month: 'long',
        day: 'numeric',
        weekday: 'long'
      }).format(new Date());
    } catch (error) {
      return '';
    }
  }

  function greeting() {
    const hour = new Date().getHours();
    if (hour < 12) return '早晨';
    if (hour < 18) return '午安';
    return '晚上好';
  }

  function emptyHTML(title, text) {
    return '<div class="empty"><p class="empty-title">' + esc(title) + '</p><p class="empty-text">' + esc(text) + '</p></div>';
  }

  function loadingHTML(text) {
    return '<div class="loading"><span class="spinner" aria-hidden="true"></span>' + esc(text) + '</div>';
  }

  function isSafeImageUrl(value) {
    return /^(https?:\/\/|data:image\/)/i.test(String(value || '').trim());
  }

  function shopIconHTML(value, size) {
    const cls = 'shop-icon shop-icon-' + (size || 'md');
    const raw = String(value || '').trim();
    if (raw && isSafeImageUrl(raw)) {
      return '<span class="' + cls + '"><img src="' + esc(raw) + '" alt=""></span>';
    }
    return '<span class="' + cls + '" aria-hidden="true">' + esc(raw || '🎁') + '</span>';
  }

  function fmtDateTime(iso) {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    try {
      return new Intl.DateTimeFormat('zh-HK', {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);
    } catch (error) {
      return date.toLocaleString();
    }
  }

  function getShopRules() {
    const r = state.shopSummary && state.shopSummary.rules ? state.shopSummary.rules : null;
    return {
      masteryQuestionPoints: (r && Number(r.masteryQuestionPoints) > 0) ? Number(r.masteryQuestionPoints) : 5,
      masteryCharPoints: (r && Number(r.masteryCharPoints) > 0) ? Number(r.masteryCharPoints) : 5,
      masteryPoemPoints: (r && Number(r.masteryPoemPoints) > 0) ? Number(r.masteryPoemPoints) : 30,
      shiziMinCorrect: (r && Number(r.shiziMinCorrect) > 0) ? Number(r.shiziMinCorrect) : 3,
      shiziMinDays: (r && Number(r.shiziMinDays) > 0) ? Number(r.shiziMinDays) : 2
    };
  }

  function getShopBalance() {
    const b = state.shopSummary && state.shopSummary.balance ? state.shopSummary.balance : null;
    const earned = b ? Number(b.earnedPoints) || 0 : (Number(myRankingRow() && myRankingRow().combined) || 0);
    const mastery = b && typeof b.masteryPoints === 'number' ? Number(b.masteryPoints) || 0 : earned;
    const adjust = b && typeof b.adjustPoints === 'number' ? Number(b.adjustPoints) || 0 : 0;
    const spent = b ? Number(b.spentPoints) || 0 : 0;
    const available = b ? Number(b.availablePoints) || 0 : Math.max(0, earned - spent);
    const pendingCount = b ? Number(b.pendingCount) || 0 : 0;
    return {
      earnedPoints: earned,
      masteryPoints: mastery,
      adjustPoints: adjust,
      spentPoints: spent,
      availablePoints: available,
      pendingCount: pendingCount
    };
  }

  function shopAdminPendingCountVal() {
    if (state.shopAdminRedemptions !== null) {
      return Number(state.shopAdminPendingCount) || 0;
    }
    if (state.shopSummary && typeof state.shopSummary.adminPendingCount === 'number') {
      return state.shopSummary.adminPendingCount;
    }
    return Number(state.shopAdminPendingCount) || 0;
  }

  function resetShopState() {
    shopOrdersReqId += 1;
    shopLedgerReqId += 1;
    memberLedgerReqId += 1;
    state.shopSummary = null;
    state.shopTab = 'browse';
    state.shopCategory = 'all';
    state.shopQuery = '';
    state.shopOnlyAffordable = false;
    state.shopAdminItems = null;
    state.shopAdminItemStatus = 'all';
    state.shopAdminItemQuery = '';
    state.shopAdminRedemptions = null;
    state.shopAdminBalances = [];
    state.shopAdminPendingCount = 0;
    state.shopOrderStatus = 'all';
    state.shopOrderUserId = '';
    state.redeemingItem = null;
    state.editingShopItemId = null;
    state.handlingOrder = null;
    state.shopSeeding = false;
    state.shopLedger = null;
    state.shopLedgerKind = 'all';
    state.shopLedgerLoading = false;
    state.shopLedgerBalance = null;
    state.memberLedgerUser = null;
    state.memberLedgerKind = 'all';
    state.memberLedgerData = null;
    state.memberLedgerLoading = false;
    state.adjustingMember = null;
    state.adjustMode = 'add';
  }

  function closeAllDialogs() {
    [
      els.userDialog,
      els.confirmDialog,
      els.redeemDialog,
      els.shopItemDialog,
      els.orderHandleDialog,
      els.memberLedgerDialog,
      els.pointsAdjustDialog,
      els.resetProgressDialog
    ].forEach(closeDialog);
  }

  /* ===== API ===== */
  async function api(path, method, body) {
    const options = {
      method: method || 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }
    };
    if (body !== undefined) options.body = JSON.stringify(body);

    let response;
    try {
      response = await fetch('/api' + path, options);
    } catch (error) {
      const offline = new Error('連不上伺服器，請確認學習平台服務正在運行');
      offline.offline = true;
      throw offline;
    }

    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (error) {
        data = null;
      }
    }

    if (!response.ok) {
      const failure = new Error((data && data.error) || '請求失敗（' + response.status + '）');
      failure.status = response.status;
      throw failure;
    }
    return data;
  }

  async function loadTools() {
    try {
      const tools = await api('/platform/tools');
      if (Array.isArray(tools) && tools.length) TOOLS = tools;
    } catch (error) {
      TOOLS = FALLBACK_TOOLS.slice();
    }
  }

  async function loadWorkspaceData() {
    const results = await Promise.all([
      api('/stats'),
      api('/platform/ranking'),
      api('/platform/shop/summary').catch(function () { return null; })
    ]);
    state.stats = results[0] || null;
    state.ranking = Array.isArray(results[1]) ? results[1] : [];
    if (results[2]) {
      state.shopSummary = results[2];
      if (typeof results[2].adminPendingCount === 'number') {
        state.shopAdminPendingCount = results[2].adminPendingCount;
      }
    }
  }

  async function refreshShopSummary(silent) {
    try {
      const summary = await api('/platform/shop/summary');
      if (summary) {
        state.shopSummary = summary;
        if (typeof summary.adminPendingCount === 'number') {
          state.shopAdminPendingCount = summary.adminPendingCount;
        }
      }
    } catch (error) {
      if (!silent) handleError(error);
    }
  }

  /* ===== Toast & errors ===== */
  function toast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    els.toast.classList.remove('is-in');
    void els.toast.offsetWidth;
    els.toast.classList.add('is-in');
    els.live.textContent = message;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      els.toast.classList.remove('is-in');
      els.toast.hidden = true;
    }, 2600);
  }

  function handleError(error) {
    if (error && error.status === 401) {
      showAuth('登入已過期，請重新登入');
      return;
    }
    toast((error && error.message) || '操作失敗，請再試一次');
  }

  function setAuthError(message) {
    els.authError.textContent = message || '';
    els.authError.hidden = !message;
  }

  function setAuthBusy(busy) {
    els.authSubmit.disabled = busy;
    els.authSubmit.textContent = busy ? '請稍候…' : (state.authMode === 'login' ? '登入' : '註冊');
  }

  function setButtonBusy(button, busy, label) {
    if (!button) return;
    if (busy) {
      button.dataset.restore = button.textContent;
      button.disabled = true;
      button.textContent = label || '請稍候…';
    } else {
      button.disabled = false;
      button.textContent = label || button.dataset.restore || '確認';
      delete button.dataset.restore;
    }
  }

  /* ===== Auth screen ===== */
  function setAuthMode(mode) {
    state.authMode = mode;
    const isLogin = mode === 'login';
    els.authTitle.textContent = isLogin ? '登入' : '註冊';
    els.authSubtitle.textContent = isLogin
      ? '同一個帳戶，共用識字樂與文法花園的進度與綜合排名。'
      : '建立帳戶後會自動登入；第一次註冊的帳戶會成為管理員。';
    els.authSubmit.textContent = isLogin ? '登入' : '註冊';
    els.authSwitch.textContent = isLogin ? '還沒有帳戶？立即註冊' : '已有帳戶？返回登入';
    els.authPassword.autocomplete = isLogin ? 'current-password' : 'new-password';
    setAuthError('');
  }

  function showAuth(message) {
    closeAllDialogs();
    destroyToolFrame();
    state.user = null;
    state.stats = null;
    state.ranking = [];
    state.adminUsers = null;
    state.view = 'overview';
    state.rankTab = 'overall';
    resetShopState();
    applySidebarTheme(null);
    els.boot.hidden = true;
    els.appRoot.hidden = true;
    els.authRoot.hidden = false;
    closeDrawer(false);
    setAuthMode('login');
    setAuthError(message || '');
    window.setTimeout(function () {
      if (!els.authUsername.value) els.authUsername.focus();
    }, 40);
  }

  function showApp() {
    els.boot.hidden = true;
    els.authRoot.hidden = true;
    els.appRoot.hidden = false;
    applyCollapsed();
  }

  /* ===== Data helpers ===== */
  function myRankingRow() {
    if (!state.user) return null;
    return state.ranking.find(function (row) {
      return String(row.userId) === String(state.user.id);
    }) || null;
  }

  function myRank() {
    if (!state.user) return null;
    const row = myRankingRow();
    if (!row || !(Number(row.combined) > 0)) return null;
    const index = state.ranking.findIndex(function (item) {
      return String(item.userId) === String(state.user.id);
    });
    return index >= 0 ? index + 1 : null;
  }

  function toolStats(toolId) {
    const row = myRankingRow();
    return row && row.tools ? (row.tools[toolId] || null) : null;
  }

  function toolRank(toolId) {
    if (!state.user) return null;
    const mine = myRankingRow();
    const detail = mine && mine.tools ? mine.tools[toolId] : null;
    if (detail && detail.rank) return detail.rank;
    const rows = state.ranking.slice().sort(function (a, b) {
      const at = a.tools && a.tools[toolId] ? a.tools[toolId] : {};
      const bt = b.tools && b.tools[toolId] ? b.tools[toolId] : {};
      if (toolId === 'grammar') {
        return (Number(bt.masteryRate) || 0) - (Number(at.masteryRate) || 0) ||
          (Number(bt.attempted) || 0) - (Number(at.attempted) || 0) ||
          (Number(bt.accuracy) || 0) - (Number(at.accuracy) || 0) ||
          (Number(at.avgTime) || Infinity) - (Number(bt.avgTime) || Infinity);
      }
      if (toolId === 'idiom' || toolId === 'spell' || toolId === 'sentence' || toolId === 'math' || toolId === 'gk') {
        return (Number(bt.mastered) || 0) - (Number(at.mastered) || 0) ||
          (Number(bt.attempted) || 0) - (Number(at.attempted) || 0) ||
          (Number(bt.accuracy) || 0) - (Number(at.accuracy) || 0) ||
          (Number(at.avgTime) || Infinity) - (Number(bt.avgTime) || Infinity);
      }
      return (Number(bt.charsKnown) || 0) - (Number(at.charsKnown) || 0) ||
        (Number(bt.accuracy) || 0) - (Number(at.accuracy) || 0) ||
        (Number(at.avgTime) || Infinity) - (Number(bt.avgTime) || Infinity);
    });
    const index = rows.findIndex(function (row) {
      return String(row.userId) === String(state.user.id);
    });
    if (index < 0) return null;
    const fallback = rows[index].tools && rows[index].tools[toolId];
    return fallback && Number(fallback.score) > 0 ? index + 1 : null;
  }

  function recentPracticeCount() {
    const days = state.stats && Array.isArray(state.stats.recentActivity) ? state.stats.recentActivity : [];
    const shiziRecent = days.reduce(function (sum, day) {
      return sum + (Number(day.count) || 0);
    }, 0);
    const grammar = toolStats('grammar');
    const idiom = toolStats('idiom');
    const spell = toolStats('spell');
    const sentence = toolStats('sentence');
    const math = toolStats('math');
    const gk = toolStats('gk');
    return shiziRecent +
      (grammar ? Number(grammar.recent7) || 0 : 0) +
      (idiom ? Number(idiom.recent7) || 0 : 0) +
      (spell ? Number(spell.recent7) || 0 : 0) +
      (sentence ? Number(sentence.recent7) || 0 : 0) +
      (math ? Number(math.recent7) || 0 : 0) +
      (gk ? Number(gk.recent7) || 0 : 0);
  }

  /* ===== Chrome ===== */
  function navItemHTML(item) {
    const active = state.view === item.id;
    let badge = '';
    if (item.id === 'shop' && state.user && state.user.role === 'admin') {
      const pending = shopAdminPendingCountVal();
      if (pending > 0) {
        const text = pending > 99 ? '99+' : String(pending);
        badge = '<span class="nav-badge" aria-label="待核銷 ' + pending + ' 筆">' + esc(text) + '</span>';
      }
    }
    return '<button class="nav-item' + (active ? ' is-active' : '') + '" type="button" data-nav="' + item.id + '"' + (active ? ' aria-current="page"' : '') + '>' +
      '<span class="nav-icon">' + icon(item.icon, 18) + '</span>' +
      '<span class="nav-text">' + esc(item.label) + '</span>' +
      badge +
      '</button>';
  }

  function renderNav() {
    els.toolNav.innerHTML = TOOLS.map(function (tool) {
      if (!tool.active) {
        return '<button class="nav-item is-soon" type="button" data-soon="' + tool.id + '" title="' + esc(tool.name) + '（待接入）">' +
          '<span class="nav-icon" style="color:' + tool.accent + '">' + icon(tool.icon, 18) + '</span>' +
          '<span class="nav-text">' + esc(tool.name) + '</span>' +
          '<span class="nav-tag">待接入</span>' +
          '</button>';
      }
      const viewId = 'tool/' + tool.id;
      const active = state.view === viewId;
      return '<button class="nav-item' + (active ? ' is-active' : '') + '" type="button" data-nav="' + viewId + '" data-nav-tool="' + tool.id + '"' + (active ? ' aria-current="page"' : '') + '>' +
        '<span class="nav-icon" style="color:' + tool.accent + '">' + icon(tool.icon, 18) + '</span>' +
        '<span class="nav-text">' + esc(tool.name) + '</span>' +
        '</button>';
    }).join('');

    const items = NAV_ITEMS.slice();
    if (state.user && state.user.role === 'admin') items.push(ADMIN_NAV);
    els.sharedNav.innerHTML = items.map(navItemHTML).join('');
  }

  function renderAccount() {
    if (!state.user) return;
    const name = state.user.nickname || state.user.username;
    els.topAvatar.innerHTML = avatarHTML(state.user, 'sm');
    els.topName.textContent = name;
    els.topUsername.textContent = '@' + state.user.username;
    els.topRole.className = 'role-badge role-' + state.user.role;
    els.topRole.textContent = roleLabel(state.user.role);
    els.accountBtn.title = '查看學習檔案：' + name;
  }

  function renderAll() {
    applySidebarTheme(state.user ? currentTool() : null);
    if (!state.user) return;
    renderNav();
    renderAccount();
    renderMain();
  }

  function renderMain() {
    if (!state.user) return;
    const isTool = state.view.indexOf('tool/') === 0;
    els.main.classList.toggle('is-tool', isTool);
    if (isTool) {
      renderToolView();
      return;
    }
    if (state.view === 'ranking') {
      els.main.innerHTML = rankingHTML();
    } else if (state.view === 'shop') {
      els.main.innerHTML = shopHTML();
    } else if (state.view === 'profile') {
      els.main.innerHTML = profileHTML();
      refreshVoiceOptions();
    } else if (state.view === 'admin') {
      els.main.innerHTML = adminHTML();
    } else {
      els.main.innerHTML = overviewHTML();
    }
  }

  /* ===== Overview ===== */
  function statHTML(value, unit, label, hint) {
    return '<div class="stat">' +
      '<div class="stat-value">' + value + (unit ? '<small>' + unit + '</small>' : '') + '</div>' +
      '<div class="stat-label">' + label + '</div>' +
      (hint ? '<div class="stat-hint">' + hint + '</div>' : '') +
      '</div>';
  }

  function toolCardHTML(tool) {
    if (!tool.active) {
      return '<article class="tool-card is-soon" style="--tool:' + tool.accent + '">' +
        '<div class="tool-card-top"><span class="tool-icon">' + icon(tool.icon, 20) + '</span><span class="tool-badge">待接入</span></div>' +
        '<h3>' + esc(tool.name) + '</h3>' +
        '<p>' + esc(tool.desc) + '</p>' +
        '<div class="tool-card-foot"><span>接入後沿用同一份帳戶</span><span>權重 ' + Math.round(tool.weight * 100) + '%</span></div>' +
        '</article>';
    }
    const detail = toolStats(tool.id) || {};
    const rank = toolRank(tool.id);
    const isRate = tool.id === 'grammar';
    const isMastery = tool.id === 'grammar' || tool.id === 'idiom' || tool.id === 'spell' || tool.id === 'sentence' || tool.id === 'math' || tool.id === 'gk' || tool.id === 'poetry';
    const value = isRate
      ? (detail.masteryRate || 0)
      : isMastery
        ? (detail.mastered || detail.score || 0)
        : (detail.charsKnown || detail.score || 0);
    const label = isRate ? '掌握率' : isMastery ? '已掌握' : '已學';
    const unit = isRate ? '%' : tool.id === 'spell' ? '詞' : tool.id === 'poetry' ? '首' : isMastery ? '題' : '字';
    return '<a class="tool-card" href="#/tool/' + tool.id + '" data-nav="tool/' + tool.id + '" style="--tool:' + tool.accent + '">' +
      '<div class="tool-card-top"><span class="tool-icon">' + icon(tool.icon, 20) + '</span><span class="tool-badge is-live">已接入</span></div>' +
      '<h3>' + esc(tool.name) + '</h3>' +
      '<p>' + esc(tool.desc) + '</p>' +
      '<div class="tool-card-foot"><span>' + label + ' <strong>' + fmtInt(value) + '</strong> ' + unit + '</span><span>' + (rank ? '第 ' + rank + ' 名' : '尚未上榜') + '</span></div>' +
      '</a>';
  }

  function miniRowHTML(row, rank, isMe) {
    return '<li class="mini-row' + (isMe ? ' is-me' : '') + '">' +
      '<span class="mini-no">' + rank + '</span>' +
      avatarHTML(row, 'xs') +
      '<span class="mini-name">' + esc(row.nickname || row.username) + (isMe ? '<span class="you">你</span>' : '') + '</span>' +
      '<span class="mini-score">' + fmtInt(row.combined) + ' 分</span>' +
      '</li>';
  }

  function miniRankHTML() {
    if (!state.ranking.length) {
      return emptyHTML('尚未有排名', '完成一局識字樂、文法花園、英文拆拆拆、成語天地、句子重組、數學計算或常識問答，就會出現在這裡。');
    }
    const rows = state.ranking.slice(0, 5).map(function (row, index) {
      return miniRowHTML(row, index + 1, String(row.userId) === String(state.user.id));
    });
    const myIndex = state.ranking.findIndex(function (row) {
      return String(row.userId) === String(state.user.id);
    });
    if (myIndex >= 5) {
      rows.push('<li class="mini-sep" aria-hidden="true"></li>');
      rows.push(miniRowHTML(state.ranking[myIndex], myIndex + 1, true));
    }
    return '<ol class="mini-rank">' + rows.join('') + '</ol>';
  }

  function activityHTML() {
    const days = state.stats && Array.isArray(state.stats.recentActivity) ? state.stats.recentActivity : [];
    if (!days.length) {
      return emptyHTML('還沒有練習紀錄', '開始一局識字樂，近七日的活動會顯示在這裡。');
    }
    const max = Math.max.apply(null, [1].concat(days.map(function (day) { return Number(day.count) || 0; })));
    const today = new Date().toISOString().slice(0, 10);
    const total = days.reduce(function (sum, day) { return sum + (Number(day.count) || 0); }, 0);
    const bars = days.map(function (day) {
      const count = Number(day.count) || 0;
      const label = weekdayShort(day.date);
      const height = count ? Math.max(6, Math.round((count / max) * 100)) : 0;
      return '<div class="day" role="img" aria-label="星期' + label + ' ' + count + ' 次練習">' +
        '<span class="day-label">' + label + '</span>' +
        '<span class="day-track"><span class="day-fill' + (day.date === today ? ' is-today' : '') + '" style="height:' + height + '%"></span></span>' +
        '<span class="day-count">' + (count || '—') + '</span>' +
        '</div>';
    }).join('');
    return '<div class="day-grid">' + bars + '</div>' +
      (total ? '' : '<p class="panel-note">這七天還未練習，開始一局就會有紀錄。</p>');
  }

  function overviewHTML() {
    const shizi = toolStats('shizi') || { charsKnown: 0, totalAttempts: 0, avgTime: 0 };
    const grammar = toolStats('grammar') || { mastered: 0, attempts: 0, recent7: 0 };
    const idiom = toolStats('idiom') || { mastered: 0, attempts: 0, recent7: 0 };
    const spell = toolStats('spell') || { mastered: 0, attempts: 0, recent7: 0 };
    const sentence = toolStats('sentence') || { mastered: 0, attempts: 0, recent7: 0 };
    const math = toolStats('math') || { mastered: 0, attempts: 0, recent7: 0 };
    const gk = toolStats('gk') || { mastered: 0, attempts: 0, recent7: 0 };
    const rank = myRank();
    const recent = recentPracticeCount();
    const shiziTool = toolById('shizi');
    const grammarTool = toolById('grammar');
    const preferGrammar = !(Number(shizi.charsKnown) > 0) && Number(grammar.mastered) > 0 && grammarTool && grammarTool.active;
    const primary = preferGrammar ? grammarTool : (shiziTool && shiziTool.active ? shiziTool : (TOOLS.find(function (tool) { return tool.active; }) || TOOLS[0]));
    const primaryLabel = primary ? primary.name : '識字樂';
    const startLabel = (Number(shizi.charsKnown) > 0 || preferGrammar) ? '繼續' + primaryLabel : '開始' + primaryLabel;
    const activeCount = TOOLS.filter(function (tool) { return tool.active; }).length;
    const totalAttempts = (Number(shizi.totalAttempts) || 0) +
      (Number(grammar.attempts) || 0) +
      (Number(idiom.attempts) || 0) +
      (Number(spell.attempts) || 0) +
      (Number(sentence.attempts) || 0) +
      (Number(math.attempts) || 0) +
      (Number(gk.attempts) || 0);
    const shiziRecent = state.stats && Array.isArray(state.stats.recentActivity)
      ? state.stats.recentActivity.reduce(function (sum, day) { return sum + (Number(day.count) || 0); }, 0)
      : 0;
    const balance = getShopBalance();
    return '<section class="view">' +
      '<header class="page-head">' +
        '<div>' +
          '<p class="eyebrow">' + esc(todayLabel()) + '</p>' +
          '<h1 class="page-title">' + greeting() + '，' + esc(state.user.nickname || state.user.username) + '</h1>' +
          '<p class="page-sub">識字樂、文法花園、英文拆拆拆、成語天地、句子重組、數學計算與常識問答共用同一份帳戶；工具內各自保留進度，工具台則把各邊的表現折算成綜合排名。</p>' +
        '</div>' +
        '<div class="page-actions"><button class="btn btn-primary" type="button" data-nav="tool/' + (primary ? primary.id : 'shizi') + '">' + startLabel + ' ' + icon('arrowRight', 16) + '</button></div>' +
      '</header>' +
      '<div class="stat-strip">' +
        statHTML(fmtInt(shizi.charsKnown), '字', '識字樂已學', '來自識字樂進度') +
        statHTML(fmtInt(Number(grammar.mastered) + Number(idiom.mastered) + Number(spell.mastered) + Number(sentence.mastered) + Number(math.mastered) + Number(gk.mastered)), '項', '已掌握', '文法／成語／句子／數學／常識按題，拆詞按詞') +
        statHTML(rank ? String(rank) : '—', '', '綜合名次', '按工具積分相加') +
        statHTML(fmtInt(recent), '次', '近七日練習', '七個工具的作答合計') +
        '<a class="stat stat-link" href="#/shop" data-nav="shop" aria-label="前往積分商城，目前可用積分 ' + fmtInt(balance.availablePoints) + ' 分">' +
          '<div class="stat-value">' + fmtInt(balance.availablePoints) + '<small>分</small></div>' +
          '<div class="stat-label stat-link-label">可用積分 ' + icon('arrowRight', 13) + '</div>' +
          '<div class="stat-hint">累計 ' + fmtInt(balance.earnedPoints) + ' · 已用 ' + fmtInt(balance.spentPoints) + '</div>' +
        '</a>' +
      '</div>' +
      '<div class="overview-grid">' +
        '<div class="overview-main">' +
          '<div class="section-head"><h2 class="section-title">學習工具</h2><span class="section-sub">目前已接入 ' + activeCount + ' 個，其餘工具會沿用同一份帳戶</span></div>' +
          '<div class="tool-grid">' + TOOLS.map(toolCardHTML).join('') + '</div>' +
        '</div>' +
        '<aside class="overview-rail">' +
          '<section class="panel">' +
            '<div class="panel-head"><h2 class="panel-title">綜合榜</h2><button class="text-link" type="button" data-nav="ranking">完整排名 ' + icon('arrowRight', 14) + '</button></div>' +
            miniRankHTML() +
            '<p class="panel-note">' + (rank ? '你目前綜合第 ' + rank + ' 名。' : '完成一局練習就會上榜。') + ' 總練習 ' + fmtInt(totalAttempts) + ' 次。</p>' +
          '</section>' +
          '<section class="panel">' +
            '<div class="panel-head"><h2 class="panel-title">識字樂近七日</h2><span class="panel-meta">' + shiziRecent + ' 次</span></div>' +
            activityHTML() +
          '</section>' +
        '</aside>' +
      '</div>' +
      '</section>';
  }

  /* ===== Ranking ===== */
  function rankingRowsFor(tab) {
    const rows = state.ranking.slice();
    if (tab === 'overall') return rows;
    return rows.sort(function (a, b) {
      const at = a.tools && a.tools[tab] ? a.tools[tab] : {};
      const bt = b.tools && b.tools[tab] ? b.tools[tab] : {};
      const ar = at.rank ? Number(at.rank) : Infinity;
      const br = bt.rank ? Number(bt.rank) : Infinity;
      if (ar !== br) return ar - br;
      return String(a.username).localeCompare(String(b.username));
    });
  }

  function rankRowHTML(row, index, tab) {
    const total = state.ranking.length;
    const isMe = String(row.userId) === String(state.user.id);
    const isTop = index < 3;
    const overall = tab === 'overall';
    const detail = row.tools && row.tools[tab] ? row.tools[tab] : {};
    const tool = toolById(tab);
    const isMastery = tool && (tool.id === 'grammar' || tool.id === 'idiom' || tool.id === 'spell' || tool.id === 'sentence' || tool.id === 'math' || tool.id === 'gk' || tool.id === 'poetry');
    const detailUnit = tool && tool.id === 'poetry' ? '首' : tool && tool.id === 'spell' ? '詞' : '題';
    const score = overall
      ? Number(row.combined) || 0
      : isMastery
        ? Number(detail.mastered || detail.score) || 0
        : Number(detail.score) || 0;
    const max = Math.max.apply(null, [1].concat(state.ranking.map(function (item) {
      const itemDetail = item.tools && item.tools[tab] ? item.tools[tab] : {};
      if (overall) return Number(item.combined) || 0;
      return isMastery ? Number(itemDetail.mastered || itemDetail.score) || 0 : Number(itemDetail.score) || 0;
    })));
    const width = Math.min(100, (score / max) * 100);
    const shizi = row.tools && row.tools.shizi ? row.tools.shizi : {};
    const grammar = row.tools && row.tools.grammar ? row.tools.grammar : {};
    const idiom = row.tools && row.tools.idiom ? row.tools.idiom : {};
    const spell = row.tools && row.tools.spell ? row.tools.spell : {};
    const sentence = row.tools && row.tools.sentence ? row.tools.sentence : {};
    const math = row.tools && row.tools.math ? row.tools.math : {};
    const gk = row.tools && row.tools.gk ? row.tools.gk : {};
    const poetry = row.tools && row.tools.poetry ? row.tools.poetry : {};
    const sub = overall
      ? '識字樂 ' + fmtInt(shizi.charsKnown) + ' 字 · 文法 ' + fmtInt(grammar.mastered) + ' 題 · 拆詞 ' + fmtInt(spell.mastered) + ' 詞 · 成語 ' + fmtInt(idiom.mastered) + ' 題 · 句子 ' + fmtInt(sentence.mastered) + ' 題 · 數學 ' + fmtInt(math.mastered) + ' 題 · 常識 ' + fmtInt(gk.mastered) + ' 題 · 古詩 ' + fmtInt(poetry.mastered) + ' 首'
      : isMastery
        ? '掌握 ' + fmtInt(detail.mastered || detail.score) + ' / ' + fmtInt(detail.totalQuestions) + ' ' + detailUnit + '（' + fmtPct(detail.masteryRate) + '%）· 做過 ' + fmtInt(detail.attempted) + ' ' + detailUnit + ' · 正確率 ' + fmtPct(detail.accuracy) + '% · 平均 ' + avgTimeText(detail.avgTime)
        : '已學 ' + fmtInt(detail.charsKnown) + ' 字 · 正確率 ' + fmtPct(detail.accuracy) + '% · 平均 ' + avgTimeText(detail.avgTime) + ' · 練習 ' + fmtInt(detail.attempts) + ' 次';
    const unit = overall ? '分' : isMastery ? detailUnit : '字';
    const displayScore = fmtInt(score);
    return '<li class="rank-row' + (isTop ? ' is-top' : '') + (isMe ? ' is-me' : '') + '">' +
      '<span class="rank-no">' + (index + 1) + '</span>' +
      avatarHTML(row, 'md') +
      '<span class="rank-person">' +
        '<span class="rank-name">' + esc(row.nickname || row.username) + (isMe ? '<span class="you">你</span>' : '') + '</span>' +
        '<span class="rank-sub">' + sub + '</span>' +
        '<span class="rank-bar"><span style="width:' + width + '%"></span></span>' +
      '</span>' +
      '<span class="rank-score"><strong>' + displayScore + '</strong><span>' + unit + '</span></span>' +
      '</li>';
  }

  function pointsPanelHTML() {
    const mine = myRankingRow();
    const total = Number(mine && mine.combined) || 0;
    const rows = TOOLS.map(function (tool) {
      const detail = toolStats(tool.id) || {};
      const mastery = tool.id === 'grammar' || tool.id === 'idiom' || tool.id === 'spell' || tool.id === 'sentence' || tool.id === 'math' || tool.id === 'gk' || tool.id === 'poetry';
      const value = tool.id === 'poetry' ? Number(detail.score) || 0 : mastery ? Number(detail.mastered || detail.score) || 0 : Number(detail.charsKnown) || 0;
      const pct = tool.active && total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
      return '<div class="weight-row' + (tool.active ? ' is-active' : ' is-muted') + '">' +
        '<span class="weight-name"><span class="weight-dot" style="background:' + (tool.active ? tool.accent : 'var(--line-strong)') + '"></span>' + esc(tool.short) + '</span>' +
        '<span class="weight-track"><span style="width:' + pct + '%;background:' + (tool.active ? tool.accent : 'var(--line-strong)') + '"></span></span>' +
        '<span class="weight-val">' + (tool.active ? fmtInt(value) + ' 分' : '—') + '</span>' +
        '</div>';
    }).join('');
    return '<section class="panel">' +
      '<div class="panel-head"><h2 class="panel-title">積分來源</h2><span class="panel-meta">目前 ' + fmtInt(total) + ' 分</span></div>' +
      '<div class="weight-list">' + rows + '</div>' +
      '<p class="panel-note">識字樂每學 1 字 = 1 分；文法花園、成語天地、句子重組、數學計算與常識問答每掌握 1 題 = 1 分；英文拆拆拆每掌握 1 詞 = 1 分；古詩詞按完成步驟與掌握詩數計分。綜合積分直接相加。</p>' +
      '</section>';
  }

  function formulaPanelHTML() {
    const rules = getShopRules();
    return '<section class="panel">' +
      '<div class="panel-head"><h2 class="panel-title">積分方式</h2></div>' +
      '<ol class="formula-list">' +
        '<li>識字樂：每學 1 個字 = 1 分。</li>' +
        '<li>文法花園：每掌握 1 道題 = 1 分。</li>' +
        '<li>英文拆拆拆：每掌握 1 個單詞 = 1 分。</li>' +
        '<li>成語天地：每掌握 1 道題 = 1 分。</li>' +
        '<li>句子重組：每掌握 1 道題 = 1 分。</li>' +
        '<li>數學計算：每掌握 1 道題 = 1 分。</li>' +
        '<li>常識問答：每掌握 1 道題 = 1 分。</li>' +
        '<li>古詩詞：每完成 1 個學習步驟 = 1 分，掌握整首詩再加 10 分。</li>' +
        '<li>綜合積分 = 各工具積分直接相加，不再換算百分位。</li>' +
      '</ol>' +
      '<p class="panel-note">工具榜仍按各自規則排序：識字樂看字數 → 正確率 → 速度；文法花園看掌握率 → 做題量 → 正確率 → 速度；英文拆拆拆、成語天地、句子重組、數學計算、常識問答與古詩詞看掌握數 → 做題量 → 正確率 → 速度。速度只影響工具內同分名次。</p>' +
      '<p class="formula-contrast"><strong>與積分商城的區別：</strong>綜合排名反映當下學習掌握數；積分商城採用「掌握本位獎勵制」（每掌握 1 題／字 <strong>+' + fmtInt(rules.masteryQuestionPoints) + ' 分</strong>、背默掌握整首古詩 <strong>+' + fmtInt(rules.masteryPoemPoints) + ' 分</strong>，複習答錯不倒扣且不重複發分）。</p>' +
      '</section>';
  }

  function rankingHTML() {
    const active = TOOLS.filter(function (tool) { return tool.active; });
    let tab = state.rankTab;
    if (tab !== 'overall' && !active.some(function (tool) { return tool.id === tab; })) {
      tab = 'overall';
      state.rankTab = tab;
    }
    const rows = rankingRowsFor(tab).map(function (row, index) {
      return rankRowHTML(row, index, tab);
    }).join('');
    const tabs = [
      '<button class="tab' + (tab === 'overall' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'overall') + '" data-rank-tab="overall">綜合</button>'
    ].concat(active.map(function (tool) {
      return '<button class="tab' + (tab === tool.id ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === tool.id) + '" data-rank-tab="' + tool.id + '">' + esc(tool.short) + '</button>';
    })).concat(TOOLS.filter(function (tool) { return !tool.active; }).map(function (tool) {
      return '<span class="tab is-disabled" aria-disabled="true" title="待接入">' + esc(tool.short) + '</span>';
    })).join('');

    const note = tab === 'overall'
      ? '綜合積分＝識字樂已學字數＋文法已掌握題數＋英文拆拆拆已掌握詞數＋成語已掌握題數＋句子重組已掌握題數＋數學計算已掌握題數＋常識問答已掌握題數＋古詩詞積分，直接相加，不再換算百分位。'
      : tab === 'grammar'
        ? '文法花園榜依次比較：題目掌握率 → 做題量 → 正確率 → 平均速度。'
        : tab === 'spell'
          ? '英文拆拆拆榜依次比較：已掌握詞數 → 做題量 → 正確率 → 平均速度。'
          : tab === 'idiom'
            ? '成語天地榜依次比較：已掌握題數 → 做題量 → 正確率 → 平均速度。'
            : tab === 'poetry'
              ? '古詩詞榜依次比較：已掌握詩數 → 做題量 → 默寫正確率 → 平均速度。'
            : tab === 'sentence'
              ? '句子重組榜依次比較：已掌握題數 → 做題量 → 正確率 → 平均速度。'
              : tab === 'math'
                ? '數學計算榜依次比較：已掌握題數 → 做題量 → 正確率 → 平均速度。'
                : tab === 'gk'
                  ? '常識問答榜依次比較：已掌握題數 → 做題量 → 正確率 → 平均速度。'
                  : '識字樂榜依次比較：已學字數 → 正確率 → 平均速度；它同時是綜合榜中識字樂的積分來源。';

    return '<section class="view">' +
      '<header class="page-head">' +
        '<div>' +
          '<p class="eyebrow">公用排名</p>' +
          '<h1 class="page-title">綜合排名</h1>' +
          '<p class="page-sub">工具內先各自排名，綜合榜直接累加絕對積分。識字樂、文法花園、英文拆拆拆、成語天地、句子重組、數學計算、常識問答與古詩詞的原始排行榜都保留在工具裡。</p>' +
        '</div>' +
        '<div class="page-actions"><button class="btn btn-ghost" type="button" data-reload>' + icon('refresh', 16) + '更新數據</button></div>' +
      '</header>' +
      '<div class="ranking-layout">' +
        '<section class="panel ranking-panel">' +
          '<div class="tabs" role="tablist" aria-label="排名類型">' + tabs + '</div>' +
          (state.ranking.length
            ? '<ol class="rank-list">' + rows + '</ol>'
            : emptyHTML('尚未有排名', '完成一局識字樂、文法花園、英文拆拆拆、成語天地、句子重組、數學計算或常識問答，就會出現在這裡。')) +
          '<p class="panel-note">' + note + '</p>' +
        '</section>' +
        '<aside class="ranking-rail">' + pointsPanelHTML() + formulaPanelHTML() + '</aside>' +
      '</div>' +
      '</section>';
  }

  /* ===== Profile ===== */
  function avatarPickHTML(value) {
    return '<button class="avatar-pick" type="button" data-avatar="' + esc(value) + '" aria-label="使用頭像 ' + esc(value) + '">' + esc(value) + '</button>';
  }

  function deviceVoices(kind) {
    if (!('speechSynthesis' in window)) return [];
    const voices = window.speechSynthesis.getVoices() || [];
    const pattern = kind === 'zh' ? /^(zh|yue)([-_]|$)/i : /^en([-_]|$)/i;
    const seen = new Set();
    return voices.filter(voice => {
      if (!pattern.test(voice.lang || '') || seen.has(voice.name)) return false;
      seen.add(voice.name);
      return true;
    });
  }

  function voiceOptionsHTML(kind, selected) {
    const auto = kind === 'zh' ? '自動（粵語優先）' : '自動（Ava 錄音）';
    const voices = deviceVoices(kind);
    let html = '<option value="">' + esc(auto) + '</option>';
    voices.forEach(voice => {
      const label = voice.name + (voice.lang ? ' · ' + voice.lang : '');
      html += '<option value="' + esc(voice.name) + '"' + (voice.name === selected ? ' selected' : '') + '>' + esc(label) + '</option>';
    });
    if (selected && !voices.some(voice => voice.name === selected)) {
      html += '<option value="' + esc(selected) + '" selected>' + esc(selected + '（此裝置未安裝）') + '</option>';
    }
    return html;
  }

  function refreshVoiceOptions() {
    if (!state.user) return;
    const zh = $('#voice-zh');
    const en = $('#voice-en');
    const zhValue = zh ? zh.value : (state.user.voiceZh || '');
    const enValue = en ? en.value : (state.user.voiceEn || '');
    if (zh) zh.innerHTML = voiceOptionsHTML('zh', zhValue);
    if (en) en.innerHTML = voiceOptionsHTML('en', enValue);
  }

  function profileHTML() {
    const user = state.user;
    const stats = state.stats || { totalChars: 0, totalAttempts: 0 };
    const grammar = toolStats('grammar') || { mastered: 0, attempts: 0 };
    const spell = toolStats('spell') || { mastered: 0, attempts: 0 };
    const sentence = toolStats('sentence') || { mastered: 0, attempts: 0 };
    const math = toolStats('math') || { mastered: 0, attempts: 0 };
    const gk = toolStats('gk') || { mastered: 0, attempts: 0 };
    const rank = myRank();
    const balance = getShopBalance();
    const joined = user.createdAt ? new Date(user.createdAt).toLocaleDateString('zh-HK') : '—';
    return '<section class="view">' +
      '<header class="page-head">' +
        '<div>' +
          '<p class="eyebrow">帳戶</p>' +
          '<h1 class="page-title">學習檔案</h1>' +
          '<p class="page-sub">這份資料由學習平台提供，所有工具共用。修改後會同步到識字樂、文法花園、英文拆拆拆、成語天地、句子重組、數學計算與常識問答。</p>' +
        '</div>' +
      '</header>' +
      '<div class="profile-grid">' +
        '<section class="panel profile-identity">' +
          '<div class="profile-top">' +
            avatarHTML(user, 'xl') +
            '<div>' +
              '<h2>' + esc(user.nickname || user.username) + '</h2>' +
              '<p>@' + esc(user.username) + '</p>' +
              '<span class="role-badge role-' + esc(user.role) + '">' + roleLabel(user.role) + '</span>' +
            '</div>' +
          '</div>' +
          '<dl class="profile-meta">' +
            '<div><dt>加入日期</dt><dd>' + esc(joined) + '</dd></div>' +
            '<div><dt>識字樂已學</dt><dd>' + fmtInt(stats.totalChars) + ' 字</dd></div>' +
            '<div><dt>文法已掌握</dt><dd>' + fmtInt(grammar.mastered) + ' 題</dd></div>' +
            '<div><dt>英文拆拆拆已掌握</dt><dd>' + fmtInt(spell.mastered) + ' 詞</dd></div>' +
            '<div><dt>句子重組已掌握</dt><dd>' + fmtInt(sentence.mastered) + ' 題</dd></div>' +
            '<div><dt>數學計算已掌握</dt><dd>' + fmtInt(math.mastered) + ' 題</dd></div>' +
            '<div><dt>常識問答已掌握</dt><dd>' + fmtInt(gk.mastered) + ' 題</dd></div>' +
            '<div><dt>綜合名次</dt><dd>' + (rank ? '第 ' + rank + ' 名' : '尚未上榜') + '</dd></div>' +
            '<div><dt>累計積分</dt><dd>' + fmtInt(balance.earnedPoints) + ' 分</dd></div>' +
            '<div><dt>可用積分</dt><dd>' + fmtInt(balance.availablePoints) + ' 分</dd></div>' +
          '</dl>' +
        '</section>' +
        '<section class="panel">' +
          '<div class="panel-head"><h2 class="panel-title">編輯資料</h2></div>' +
          '<form id="profile-form" novalidate>' +
            '<label class="field"><span class="field-label">暱稱</span><input id="profile-nickname" type="text" maxlength="20" required value="' + esc(user.nickname || '') + '"></label>' +
            '<p class="field-error" id="profile-nickname-error" hidden></p>' +
            '<label class="field"><span class="field-label">頭像（表情符號或圖片網址）</span><input id="profile-avatar" type="text" maxlength="300" value="' + esc(user.avatar || '') + '" placeholder="例如 🐰 或 https://…"></label>' +
            '<div class="avatar-picks">' + AVATAR_PICKS.map(avatarPickHTML).join('') + '</div>' +
            '<div class="profile-preview"><span class="field-label">預覽</span><span id="profile-avatar-preview">' + avatarHTML(user, 'lg') + '</span></div>' +
            '<p class="field-error" id="profile-error" hidden></p>' +
            '<div class="form-actions"><button class="btn btn-primary" type="submit" id="profile-save">保存資料</button></div>' +
          '</form>' +
        '</section>' +
        '<section class="panel">' +
          '<div class="panel-head"><h2 class="panel-title">聲音設置</h2></div>' +
          '<form id="voice-form" novalidate>' +
            '<label class="field"><span class="field-label">中文朗讀聲音（識字樂）</span>' +
              '<select id="voice-zh">' + voiceOptionsHTML('zh', user.voiceZh || '') + '</select>' +
            '</label>' +
            '<p class="field-hint">留空會自動挑選最合適的粵語聲音。設定會同步到所有裝置。</p>' +
            '<label class="field"><span class="field-label">英文朗讀聲音（英文拆拆拆）</span>' +
              '<select id="voice-en">' + voiceOptionsHTML('en', user.voiceEn || '') + '</select>' +
            '</label>' +
            '<p class="field-hint">留空會使用內建 Ava 錄音；選擇其他聲音則改用此裝置的瀏覽器語音。</p>' +
            '<p class="field-hint" id="voice-hint" hidden></p>' +
            '<p class="field-error" id="voice-error" hidden></p>' +
            '<div class="form-actions">' +
              '<button type="button" class="btn btn-ghost" id="voice-preview-zh">試聽中文</button>' +
              '<button type="button" class="btn btn-ghost" id="voice-preview-en">試聽英文</button>' +
              '<button class="btn btn-primary" type="submit" id="voice-save">保存聲音</button>' +
            '</div>' +
          '</form>' +
        '</section>' +
        '<section class="panel">' +
          '<div class="panel-head"><h2 class="panel-title">修改密碼</h2></div>' +
          '<form id="password-form" novalidate>' +
            '<label class="field"><span class="field-label">當前密碼</span><input id="current-password" type="password" autocomplete="current-password"></label>' +
            '<label class="field"><span class="field-label">新密碼（至少 4 個字）</span><input id="new-password" type="password" autocomplete="new-password"></label>' +
            '<label class="field"><span class="field-label">確認新密碼</span><input id="confirm-password" type="password" autocomplete="new-password"></label>' +
            '<p class="field-error" id="password-error" hidden></p>' +
            '<div class="form-actions"><button class="btn btn-primary" type="submit" id="password-save">更新密碼</button></div>' +
          '</form>' +
        '</section>' +
      '</div>' +
      '</section>';
  }

  /* ===== Shop (積分商城) ===== */
  function shopCategories() {
    const list = state.shopSummary && Array.isArray(state.shopSummary.categories) && state.shopSummary.categories.length
      ? state.shopSummary.categories
      : DEFAULT_SHOP_CATEGORIES;
    return list;
  }

  function filteredShopItems() {
    const items = (state.shopSummary && Array.isArray(state.shopSummary.items)) ? state.shopSummary.items : [];
    const balance = getShopBalance();
    const query = state.shopQuery.trim().toLowerCase();
    return items.filter(function (item) {
      if (state.shopCategory !== 'all' && item.category !== state.shopCategory) return false;
      if (state.shopOnlyAffordable) {
        const soldOut = item.stock !== null && Number(item.stock) <= 0;
        if (soldOut || balance.availablePoints < Number(item.cost)) return false;
      }
      if (!query) return true;
      const name = String(item.name || '').toLowerCase();
      const desc = String(item.description || '').toLowerCase();
      const cat = String(item.category || '').toLowerCase();
      return name.indexOf(query) >= 0 || desc.indexOf(query) >= 0 || cat.indexOf(query) >= 0;
    });
  }

  function shopStockBadgeHTML(item) {
    if (item.stock === null || item.stock === undefined) {
      return '<span class="shop-pill is-jade">不限量</span>';
    }
    const left = Number(item.stock);
    if (left <= 0) return '<span class="shop-pill is-muted">已兌完</span>';
    if (left <= 2) return '<span class="shop-pill is-amber">剩餘 ' + fmtInt(left) + ' 份</span>';
    return '<span class="shop-pill">剩餘 ' + fmtInt(left) + ' 份</span>';
  }

  function shopCardHTML(item, available) {
    const cost = Math.max(1, Number(item.cost) || 1);
    const soldOut = item.stock !== null && item.stock !== undefined && Number(item.stock) <= 0;
    const enough = !soldOut && available >= cost;
    const shortBy = Math.max(0, cost - available);
    const pct = Math.min(100, Math.round((Math.max(0, available) / cost) * 100));
    const cardCls = 'shop-card' + (soldOut ? ' is-soldout' : (enough ? ' is-ready' : ''));
    let statusHTML = '';
    let progressHTML = '';
    let btnHTML = '';

    if (soldOut) {
      statusHTML = '<span class="shop-status-text is-soldout">暫時已兌完</span>';
      btnHTML = '<button class="btn btn-ghost" type="button" disabled>已兌完</button>';
    } else if (enough) {
      statusHTML = '<span class="shop-status-text is-ready">積分已足夠</span>';
      btnHTML = '<button class="btn btn-primary" type="button" data-shop-redeem="' + esc(item.id) + '">' + icon('gift', 16) + '立即兌換</button>';
    } else {
      statusHTML = '<span class="shop-status-text is-short">還差 ' + fmtInt(shortBy) + ' 分</span>';
      progressHTML = '<div class="shop-progress-wrap" aria-label="兌換進度 ' + pct + '%">' +
        '<div class="shop-progress"><span style="width:' + pct + '%"></span></div>' +
      '</div>';
      btnHTML = '<button class="btn btn-ghost" type="button" disabled>積分不足</button>';
    }

    return '<article class="' + cardCls + '">' +
      '<div class="shop-card-media">' +
        '<div class="shop-card-media-badges">' +
          '<span class="shop-pill">' + esc(item.category || '其他') + '</span>' +
          shopStockBadgeHTML(item) +
        '</div>' +
        shopIconHTML(item.icon, 'lg') +
      '</div>' +
      '<div class="shop-card-body">' +
        '<h3 class="shop-card-title">' + esc(item.name) + '</h3>' +
        '<p class="shop-card-desc od-clamp-3">' + esc(item.description || '完成學習累積積分即可兌換這項獎勵。') + '</p>' +
        '<div class="shop-card-cost-row">' +
          '<span class="shop-cost"><strong>' + fmtInt(cost) + '</strong><span>分</span></span>' +
          statusHTML +
        '</div>' +
        progressHTML +
        '<div class="shop-card-foot">' + btnHTML + '</div>' +
      '</div>' +
    '</article>';
  }

  function shopBrowseBodyHTML() {
    const allItems = (state.shopSummary && Array.isArray(state.shopSummary.items)) ? state.shopSummary.items : [];
    const balance = getShopBalance();
    const isAdmin = state.user && state.user.role === 'admin';
    if (!allItems.length) {
      if (isAdmin) {
        return '<div class="panel">' +
          emptyHTML('尚未上架任何獎勵商品', '家長可以先新增商品，或一鍵載入 6 個預設範例商品開始使用。') +
          '<div class="shop-empty-actions">' +
            '<button class="btn btn-primary" type="button" data-shop-tab="manage">' + icon('plus', 16) + '前往商品管理</button>' +
            '<button class="btn btn-ghost" type="button" data-shop-seed>一鍵載入範例商品</button>' +
          '</div>' +
        '</div>';
      }
      return '<div class="panel">' + emptyHTML('還沒有獎勵商品', '家長還未上架獎勵商品，努力學習先累積積分吧！') + '</div>';
    }
    const items = filteredShopItems();
    if (!items.length) {
      return '<div class="panel">' +
        emptyHTML('沒有符合條件的商品', '試試切換分類、清除搜尋文字，或關閉「只看目前可兌換」。') +
        '<div class="shop-empty-actions">' +
          '<button class="btn btn-ghost" type="button" data-shop-clear-filter>清除篩選</button>' +
        '</div>' +
      '</div>';
    }
    return '<div class="shop-grid">' + items.map(function (item) {
      return shopCardHTML(item, balance.availablePoints);
    }).join('') + '</div>';
  }

  function shopBrowseHTML() {
    const cats = ['all'].concat(shopCategories());
    const chips = cats.map(function (cat) {
      const label = cat === 'all' ? '全部' : cat;
      const active = state.shopCategory === cat;
      return '<button class="shop-chip' + (active ? ' is-active' : '') + '" type="button" data-shop-cat="' + esc(cat) + '" aria-pressed="' + active + '">' + esc(label) + '</button>';
    }).join('');
    return '<div class="shop-toolbar">' +
      '<div class="shop-cats" role="group" aria-label="商品分類">' + chips + '</div>' +
      '<div class="shop-filters-row">' +
        '<label class="search-field">' + icon('search', 16) + '<span class="sr-only">搜尋商品</span><input id="shop-search" type="search" placeholder="搜尋獎勵名稱或說明" value="' + esc(state.shopQuery) + '"></label>' +
        '<button class="shop-toggle' + (state.shopOnlyAffordable ? ' is-active' : '') + '" type="button" data-shop-affordable-toggle aria-pressed="' + state.shopOnlyAffordable + '">' +
          '<span class="shop-toggle-dot" aria-hidden="true">' + (state.shopOnlyAffordable ? '✓' : '') + '</span>' +
          '<span>只看目前可兌換</span>' +
        '</button>' +
      '</div>' +
    '</div>' +
    '<div id="shop-browse-results">' + shopBrowseBodyHTML() + '</div>';
  }

  function updateShopBrowseResults() {
    const box = $('#shop-browse-results');
    if (box) box.innerHTML = shopBrowseBodyHTML();
  }

  function redemptionStatusInfo(status) {
    if (status === 'fulfilled') return { label: '已兌現', cls: 'is-jade' };
    if (status === 'cancelled') return { label: '已取消退回', cls: 'is-muted' };
    return { label: '待家長兌現', cls: 'is-amber' };
  }

  function shopMineHTML() {
    const rows = (state.shopSummary && Array.isArray(state.shopSummary.myRedemptions)) ? state.shopSummary.myRedemptions : [];
    if (!rows.length) {
      return '<section class="panel">' +
        emptyHTML('還沒有兌換紀錄', '在「兌換櫥窗」挑選喜歡的獎勵，兌換紀錄會顯示在這裡。') +
        '<div class="shop-empty-actions"><button class="btn btn-primary" type="button" data-shop-tab="browse">去逛兌換櫥窗</button></div>' +
      '</section>';
    }
    const list = rows.map(function (row) {
      const info = redemptionStatusInfo(row.status);
      const isPending = row.status === 'pending';
      const isCancelled = row.status === 'cancelled';
      const noteLines = [];
      if (row.note) {
        noteLines.push('<p class="shop-note-line">備註：' + esc(row.note) + '</p>');
      }
      if (row.handleNote) {
        noteLines.push('<p class="shop-note-line ' + (isCancelled ? 'is-cancelled' : 'is-handle') + '">' +
          (isCancelled ? '取消說明：' : '家長核銷：') + esc(row.handleNote) +
          (row.handledAt ? ' · ' + esc(fmtDateTime(row.handledAt)) : '') +
        '</p>');
      } else if (row.handledAt) {
        noteLines.push('<p class="shop-note-line ' + (isCancelled ? 'is-cancelled' : 'is-handle') + '">' +
          (isCancelled ? '取消於 ' : '兌現於 ') + esc(fmtDateTime(row.handledAt)) +
        '</p>');
      }
      return '<article class="shop-record is-' + esc(row.status || 'pending') + '">' +
        shopIconHTML(row.itemIcon, 'md') +
        '<div class="shop-record-main">' +
          '<div class="shop-record-head">' +
            '<h3 class="shop-record-title">' + esc(row.itemName || '獎勵商品') + '</h3>' +
            '<span class="shop-pill ' + info.cls + '">' + esc(info.label) + '</span>' +
          '</div>' +
          '<div class="shop-record-meta">' +
            '<span>' + esc(row.itemCategory || '其他') + '</span>' +
            '<span>' + esc(fmtDateTime(row.createdAt)) + '</span>' +
          '</div>' +
          (noteLines.length ? '<div class="shop-record-notes">' + noteLines.join('') + '</div>' : '') +
        '</div>' +
        '<div class="shop-record-side">' +
          '<span class="shop-record-cost' + (isCancelled ? ' is-refunded' : '') + '">-' + fmtInt(row.cost) + ' 分</span>' +
          (isPending ? '<button class="btn btn-ghost is-danger" type="button" data-shop-cancel-mine="' + esc(row.id) + '">取消申請</button>' : '') +
        '</div>' +
      '</article>';
    }).join('');
    return '<div class="shop-records">' + list + '</div>';
  }

  function filteredShopAdminItems() {
    const items = state.shopAdminItems || [];
    const query = state.shopAdminItemQuery.trim().toLowerCase();
    return items.filter(function (item) {
      if (state.shopAdminItemStatus === 'enabled' && !item.enabled) return false;
      if (state.shopAdminItemStatus === 'disabled' && item.enabled) return false;
      if (!query) return true;
      return String(item.name || '').toLowerCase().indexOf(query) >= 0 ||
        String(item.category || '').toLowerCase().indexOf(query) >= 0 ||
        String(item.description || '').toLowerCase().indexOf(query) >= 0;
    });
  }

  function shopAdminItemRowHTML(item) {
    const stockText = (item.stock === null || item.stock === undefined)
      ? '不限量'
      : (Number(item.stock) <= 0 ? '已兌完（0）' : '剩 ' + fmtInt(item.stock) + ' 份');
    return '<article class="shop-admin-row' + (item.enabled ? '' : ' is-disabled') + '">' +
      '<div class="shop-admin-main">' +
        shopIconHTML(item.icon, 'md') +
        '<div class="shop-admin-info">' +
          '<div class="shop-admin-title">' +
            '<span>' + esc(item.name) + '</span>' +
            '<span class="shop-pill">' + esc(item.category || '其他') + '</span>' +
            '<span class="shop-pill ' + (item.enabled ? 'is-jade' : 'is-muted') + '">' + (item.enabled ? '上架中' : '已下架') + '</span>' +
          '</div>' +
          (item.description ? '<p class="shop-admin-desc od-truncate">' + esc(item.description) + '</p>' : '') +
        '</div>' +
      '</div>' +
      '<div class="shop-admin-stats">' +
        '<span><strong>' + fmtInt(item.cost) + '</strong> 分</span>' +
        '<span>庫存 <strong>' + esc(stockText) + '</strong></span>' +
        '<span>已兌換 <strong>' + fmtInt(item.redeemedCount || 0) + '</strong> 次</span>' +
        '<span>排序 <strong>' + fmtInt(item.sortOrder || 0) + '</strong></span>' +
      '</div>' +
      '<div class="shop-admin-actions">' +
        '<button class="btn btn-ghost" type="button" data-shop-toggle-item="' + esc(item.id) + '">' + (item.enabled ? '下架' : '上架') + '</button>' +
        '<button class="btn btn-ghost" type="button" data-shop-edit-item="' + esc(item.id) + '">' + icon('edit', 15) + '編輯</button>' +
        '<button class="btn btn-ghost is-danger" type="button" data-shop-delete-item="' + esc(item.id) + '">' + icon('trash', 15) + '刪除</button>' +
      '</div>' +
    '</article>';
  }

  function shopAdminItemsBodyHTML() {
    if (state.shopAdminItems === null) return loadingHTML('正在讀取商品…');
    if (!state.shopAdminItems.length) {
      return emptyHTML('還沒有建立任何商品', '點擊「新增商品」自訂獎勵，或使用「載入範例商品」快速開始。') +
        '<div class="shop-empty-actions">' +
          '<button class="btn btn-primary" type="button" data-shop-add-item>' + icon('plus', 16) + '新增商品</button>' +
          '<button class="btn btn-ghost" type="button" data-shop-seed>載入範例商品</button>' +
        '</div>';
    }
    const items = filteredShopAdminItems();
    if (!items.length) return emptyHTML('沒有符合條件的商品', '試試清除搜尋文字或切換狀態篩選。');
    return '<div class="shop-admin-list">' + items.map(shopAdminItemRowHTML).join('') + '</div>';
  }

  function updateShopAdminItemsResults() {
    if (state.shopAdminItems === null) return;
    const list = $('#shop-admin-items-list');
    const count = $('#shop-admin-items-count');
    const items = filteredShopAdminItems();
    if (count) count.textContent = '共 ' + items.length + ' 項';
    if (list) list.innerHTML = shopAdminItemsBodyHTML();
  }

  function shopManageHTML() {
    if (!state.user || state.user.role !== 'admin') {
      return emptyHTML('沒有權限', '只有管理員可以管理商品。');
    }
    const loading = state.shopAdminItems === null;
    const count = loading ? '讀取中' : ('共 ' + filteredShopAdminItems().length + ' 項');
    const statusOpts = [
      ['all', '全部狀態'],
      ['enabled', '上架中'],
      ['disabled', '已下架']
    ].map(function (opt) {
      return '<option value="' + opt[0] + '"' + (state.shopAdminItemStatus === opt[0] ? ' selected' : '') + '>' + opt[1] + '</option>';
    }).join('');
    return '<section class="panel">' +
      '<div class="admin-toolbar">' +
        '<button class="btn btn-primary" type="button" data-shop-add-item>' + icon('plus', 16) + '新增商品</button>' +
        '<button class="btn btn-ghost" type="button" data-shop-seed>載入範例商品</button>' +
        '<label class="select-field"><span class="sr-only">商品狀態篩選</span><select id="shop-admin-status">' + statusOpts + '</select></label>' +
        '<label class="search-field">' + icon('search', 16) + '<span class="sr-only">搜尋商品</span><input id="shop-admin-search" type="search" placeholder="搜尋商品名稱或分類" value="' + esc(state.shopAdminItemQuery) + '"></label>' +
        '<span class="panel-meta" id="shop-admin-items-count">' + esc(count) + '</span>' +
      '</div>' +
      '<div id="shop-admin-items-list">' + shopAdminItemsBodyHTML() + '</div>' +
    '</section>';
  }

  function shopOrdersHTML() {
    if (!state.user || state.user.role !== 'admin') {
      return emptyHTML('沒有權限', '只有管理員可以核銷兌換訂單。');
    }
    const loading = state.shopAdminRedemptions === null;
    const balances = Array.isArray(state.shopAdminBalances) ? state.shopAdminBalances : [];
    const memberCards = balances.length
      ? '<div class="shop-member-grid">' + balances.map(function (member) {
        const selected = String(state.shopOrderUserId) === String(member.id);
        const pending = Number(member.pendingCount) || 0;
        return '<article class="shop-member-card' + (selected ? ' is-selected' : '') + '">' +
          '<button class="shop-member-select" type="button" data-shop-filter-user="' + esc(member.id) + '" aria-pressed="' + selected + '">' +
            '<div class="shop-member-top">' +
              avatarHTML(member, 'sm') +
              '<div class="shop-member-name">' +
                '<strong>' + esc(member.nickname || member.username) + '</strong>' +
                '<span>@' + esc(member.username) + ' · ' + roleLabel(member.role) + '</span>' +
              '</div>' +
              (pending > 0 ? '<span class="shop-pill is-amber">待 ' + fmtInt(pending) + '</span>' : '') +
            '</div>' +
            '<div class="shop-member-nums">' +
              '<span>可用 <strong>' + fmtInt(member.availablePoints) + '</strong> 分</span>' +
              '<span>累計 ' + fmtInt(member.earnedPoints) + ' · 已用 ' + fmtInt(member.spentPoints) + '</span>' +
            '</div>' +
          '</button>' +
          '<div class="shop-member-actions">' +
            '<button class="btn btn-ghost" type="button" data-shop-member-ledger="' + esc(member.id) + '">流水明細</button>' +
            '<button class="btn btn-ghost" type="button" data-shop-member-adjust="' + esc(member.id) + '">獎懲調整</button>' +
          '</div>' +
        '</article>';
      }).join('') + '</div>'
      : '';

    const statusChips = [
      ['all', '全部'],
      ['pending', '待核銷'],
      ['fulfilled', '已兌現'],
      ['cancelled', '已取消']
    ].map(function (opt) {
      const active = state.shopOrderStatus === opt[0];
      const badge = opt[0] === 'pending' && shopAdminPendingCountVal() > 0
        ? ' <span class="tab-badge is-alert">' + esc(String(shopAdminPendingCountVal())) + '</span>'
        : '';
      return '<button class="shop-chip' + (active ? ' is-active' : '') + '" type="button" data-shop-order-status="' + opt[0] + '" aria-pressed="' + active + '">' + opt[1] + badge + '</button>';
    }).join('');

    const userOptions = '<option value="">全部成員</option>' + balances.map(function (member) {
      const selected = String(state.shopOrderUserId) === String(member.id) ? ' selected' : '';
      return '<option value="' + esc(member.id) + '"' + selected + '>' + esc(member.nickname || member.username) + '（@' + esc(member.username) + '）</option>';
    }).join('');

    let ordersBody = '';
    if (loading) {
      ordersBody = loadingHTML('正在讀取兌換申請…');
    } else {
      const rows = (state.shopAdminRedemptions || []).slice().sort(function (a, b) {
        const rank = function (s) { return s === 'pending' ? 0 : s === 'fulfilled' ? 1 : 2; };
        const diff = rank(a.status) - rank(b.status);
        if (diff !== 0) return diff;
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      });
      if (!rows.length) {
        ordersBody = emptyHTML('沒有符合條件的兌換申請', '切換狀態或成員篩選條件試試。');
      } else {
        ordersBody = '<div class="shop-order-list">' + rows.map(function (order) {
          const info = redemptionStatusInfo(order.status);
          const isPending = order.status === 'pending';
          const isCancelled = order.status === 'cancelled';
          const member = order.user || { username: '未知成員', nickname: '未知成員' };
          const notes = [];
          if (order.note) notes.push('<p class="shop-note-line">小朋友備註：' + esc(order.note) + '</p>');
          if (order.handleNote) {
            notes.push('<p class="shop-note-line ' + (isCancelled ? 'is-cancelled' : 'is-handle') + '">' +
              (isCancelled ? '取消原因：' : '核銷備註：') + esc(order.handleNote) +
              (order.handledAt ? ' · ' + esc(fmtDateTime(order.handledAt)) : '') +
            '</p>');
          } else if (order.handledAt) {
            notes.push('<p class="shop-note-line ' + (isCancelled ? 'is-cancelled' : 'is-handle') + '">' +
              (isCancelled ? '已於 ' : '已於 ') + esc(fmtDateTime(order.handledAt)) + (isCancelled ? ' 取消並退回' : ' 核銷兌現') +
            '</p>');
          }
          return '<article class="shop-record is-' + esc(order.status || 'pending') + '">' +
            shopIconHTML(order.itemIcon, 'md') +
            '<div class="shop-record-main">' +
              '<div class="shop-record-head">' +
                '<h3 class="shop-record-title">' + esc(order.itemName || '獎勵商品') + '</h3>' +
                '<span class="shop-pill ' + info.cls + '">' + esc(info.label) + '</span>' +
              '</div>' +
              '<div class="shop-record-meta">' +
                '<span class="shop-order-user">' + avatarHTML(member, 'xs') + esc(member.nickname || member.username) + '</span>' +
                '<span>' + esc(order.itemCategory || '其他') + '</span>' +
                '<span>' + esc(fmtDateTime(order.createdAt)) + '</span>' +
              '</div>' +
              (notes.length ? '<div class="shop-record-notes">' + notes.join('') + '</div>' : '') +
            '</div>' +
            '<div class="shop-record-side">' +
              '<span class="shop-record-cost' + (isCancelled ? ' is-refunded' : '') + '">-' + fmtInt(order.cost) + ' 分</span>' +
              (isPending
                ? '<div class="shop-order-actions">' +
                    '<button class="btn btn-primary" type="button" data-shop-order-fulfill="' + esc(order.id) + '">' + icon('check', 15) + '標記已兌現</button>' +
                    '<button class="btn btn-ghost is-danger" type="button" data-shop-order-cancel="' + esc(order.id) + '">取消並退回</button>' +
                  '</div>'
                : '') +
            '</div>' +
          '</article>';
        }).join('') + '</div>';
      }
    }

    return (memberCards ? '<section class="panel"><div class="panel-head"><h2 class="panel-title">成員積分概況</h2><span class="panel-meta">' + (state.shopOrderUserId ? '已篩選單一成員（再點一次清除）' : '點擊卡片快速篩選訂單') + '</span></div>' + memberCards + '</section>' : '') +
      '<section class="panel">' +
        '<div class="admin-toolbar">' +
          '<div class="shop-cats" role="group" aria-label="訂單狀態">' + statusChips + '</div>' +
          '<label class="select-field"><span class="sr-only">成員篩選</span><select id="shop-order-user">' + userOptions + '</select></label>' +
          '<span class="panel-meta">' + (loading ? '讀取中' : ('共 ' + (state.shopAdminRedemptions || []).length + ' 筆')) + '</span>' +
        '</div>' +
        ordersBody +
      '</section>';
  }

  function shopLedgerBadgeLabel(tx) {
    if (tx && tx.toolLabel) return String(tx.toolLabel);
    if (tx && tx.type === 'adjust') return '家長調整';
    if (tx && (tx.type === 'redeem' || tx.type === 'refund' || tx.kind === 'spend')) return '積分商城';
    if (tx && tx.toolId) return toolName(tx.toolId);
    if (tx && tx.kind === 'adjust') return '家長調整';
    return '掌握獎勵';
  }

  function shopLedgerBadgeKind(tx) {
    if (tx && (tx.kind === 'adjust' || tx.type === 'adjust')) return 'adjust';
    if (tx && (tx.kind === 'spend' || tx.type === 'redeem')) return 'spend';
    return 'earn';
  }

  function shopLedgerFilterChipsHTML(activeKind, attrName) {
    const opts = [
      ['all', '全部'],
      ['earn', '掌握賺取'],
      ['spend', '兌換消費'],
      ['adjust', '家長調整']
    ];
    return opts.map(function (opt) {
      const active = activeKind === opt[0];
      return '<button class="shop-chip' + (active ? ' is-active' : '') + '" type="button" ' + attrName + '="' + opt[0] + '" aria-pressed="' + active + '">' + opt[1] + '</button>';
    }).join('');
  }

  function shopLedgerRowsHTML(transactions, currentKind, isMemberDialog) {
    if (!Array.isArray(transactions) || !transactions.length) {
      if (currentKind && currentKind !== 'all') {
        return emptyHTML('沒有符合此類型的紀錄', '試試切換為「全部」查看完整積分變動。');
      }
      return emptyHTML(
        isMemberDialog ? '這位成員還沒有積分變動紀錄' : '還沒有積分變動紀錄',
        '還沒有積分變動紀錄，跨天鞏固掌握題目即可獲得 +' + fmtInt(getShopRules().masteryQuestionPoints) + ' 分獎勵！'
      );
    }
    return '<div class="shop-ledger-list">' + transactions.map(function (tx) {
      const badgeKind = shopLedgerBadgeKind(tx);
      const badgeText = shopLedgerBadgeLabel(tx);
      const pts = Number(tx.points) || 0;
      const ptsCls = pts > 0 ? 'is-pos' : (pts < 0 ? 'is-neg' : 'is-zero');
      const ptsText = (pts > 0 ? '+' : '') + fmtInt(pts) + ' 分';
      const statusSuffix = tx.status === 'pending' ? ' · 待兌現'
        : tx.status === 'cancelled' ? ' · 已取消退回'
          : tx.status === 'fulfilled' ? ' · 已兌現' : '';
      return '<article class="shop-ledger-row is-' + badgeKind + '">' +
        '<span class="shop-ledger-badge is-' + badgeKind + '">' + esc(badgeText) + '</span>' +
        '<div class="shop-ledger-main">' +
          '<p class="shop-ledger-title">' + esc(tx.label || badgeText) + '</p>' +
          '<div class="shop-ledger-meta">' +
            '<span>' + esc(fmtDateTime(tx.createdAt)) + esc(statusSuffix) + '</span>' +
          '</div>' +
        '</div>' +
        '<span class="shop-ledger-points ' + ptsCls + '">' + esc(ptsText) + '</span>' +
      '</article>';
    }).join('') + '</div>';
  }

  function shopLedgerHTML() {
    const loading = state.shopLedgerLoading || state.shopLedger === null;
    const list = state.shopLedger || [];
    const body = loading
      ? loadingHTML('正在讀取積分明細…')
      : shopLedgerRowsHTML(list, state.shopLedgerKind, false);
    return '<section class="panel">' +
      '<div class="admin-toolbar">' +
        '<div class="shop-cats" role="group" aria-label="積分明細類型">' + shopLedgerFilterChipsHTML(state.shopLedgerKind, 'data-shop-ledger-kind') + '</div>' +
        '<span class="panel-meta">' + (loading ? '讀取中' : ('共 ' + fmtInt(list.length) + ' 筆')) + '</span>' +
      '</div>' +
      body +
    '</section>';
  }

  function shopHTML() {
    const balance = getShopBalance();
    const rules = getShopRules();
    const isAdmin = state.user && state.user.role === 'admin';
    if (!isAdmin && (state.shopTab === 'manage' || state.shopTab === 'orders')) {
      state.shopTab = 'browse';
    }
    const tab = state.shopTab;
    const adminPending = shopAdminPendingCountVal();

    const tabs = [
      '<button class="tab' + (tab === 'browse' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'browse') + '" data-shop-tab="browse">兌換櫥窗</button>',
      '<button class="tab' + (tab === 'mine' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'mine') + '" data-shop-tab="mine">我的兌換' + (balance.pendingCount > 0 ? '<span class="tab-badge">' + fmtInt(balance.pendingCount) + '</span>' : '') + '</button>',
      '<button class="tab' + (tab === 'ledger' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'ledger') + '" data-shop-tab="ledger">積分明細</button>'
    ];
    if (isAdmin) {
      tabs.push('<button class="tab' + (tab === 'manage' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'manage') + '" data-shop-tab="manage">商品管理</button>');
      tabs.push('<button class="tab' + (tab === 'orders' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'orders') + '" data-shop-tab="orders">兌換核銷' + (adminPending > 0 ? '<span class="tab-badge is-alert">' + fmtInt(adminPending) + '</span>' : '') + '</button>');
    }

    let body = '';
    if (tab === 'mine') body = shopMineHTML();
    else if (tab === 'ledger') body = shopLedgerHTML();
    else if (tab === 'manage') body = shopManageHTML();
    else if (tab === 'orders') body = shopOrdersHTML();
    else body = shopBrowseHTML();

    return '<section class="view shop-view">' +
      '<header class="page-head">' +
        '<div>' +
          '<p class="eyebrow">獎勵兌換</p>' +
          '<h1 class="page-title">積分商城</h1>' +
          '<p class="page-sub">採用掌握本位獎勵制：真正掌握知識才發積分，可用積分用來兌換獎勵；所有變動都會記入「積分明細」。</p>' +
        '</div>' +
        '<div class="page-actions">' +
          (isAdmin && tab === 'manage' ? '<button class="btn btn-primary" type="button" data-shop-add-item>' + icon('plus', 16) + '新增商品</button>' : '') +
          '<button class="btn btn-ghost" type="button" data-reload>' + icon('refresh', 16) + '更新數據</button>' +
        '</div>' +
      '</header>' +
      '<section class="shop-wallet" aria-label="積分錢包">' +
        '<div class="shop-wallet-main">' +
          '<span class="shop-wallet-icon" aria-hidden="true">' + icon('coins', 28) + '</span>' +
          '<div>' +
            '<div class="shop-wallet-label">目前可用積分</div>' +
            '<div class="shop-wallet-value">' + fmtInt(balance.availablePoints) + '<small>分</small></div>' +
            '<p class="shop-wallet-note">兌換只扣可用積分，不影響學習進度與綜合排名。</p>' +
          '</div>' +
        '</div>' +
        '<div class="shop-wallet-stats">' +
          '<div class="shop-wallet-stat"><span>累計獲得積分</span><strong>' + fmtInt(balance.earnedPoints) + '</strong></div>' +
          '<div class="shop-wallet-stat"><span>已消費積分</span><strong>' + fmtInt(balance.spentPoints) + '</strong></div>' +
          '<div class="shop-wallet-stat' + (balance.pendingCount > 0 ? ' is-pending' : '') + '"><span>待家長兌現</span><strong>' + fmtInt(balance.pendingCount) + ' 筆</strong></div>' +
        '</div>' +
        '<div class="shop-rules-bar" role="note" aria-label="賺分規則">' +
          '<span class="shop-rules-badge">賺分規則</span>' +
          '<span>掌握題目／漢字（跨天鞏固）：<strong>+' + fmtInt(rules.masteryQuestionPoints) + ' 分</strong> · 背默掌握整首古詩：<strong>+' + fmtInt(rules.masteryPoemPoints) + ' 分</strong> · 單純多刷不加分 · 複習答錯不倒扣且不重複發分</span>' +
        '</div>' +
      '</section>' +
      '<div class="tabs shop-tabs" role="tablist" aria-label="積分商城分頁">' + tabs.join('') + '</div>' +
      body +
    '</section>';
  }

  async function ensureShopData(force) {
    if (!state.user) return;
    if (force || state.shopSummary === null) {
      await refreshShopSummary(true);
    }
    if (state.user && state.view === 'shop') {
      if (state.shopTab === 'ledger') {
        await loadShopLedger(force);
      } else if (state.user.role === 'admin' && (state.shopTab === 'manage' || state.shopTab === 'orders')) {
        await ensureShopAdminData(force);
      } else {
        renderNav();
        renderMain();
      }
    }
  }

  async function loadShopLedger(force) {
    if (!state.user) return false;
    if (!force && state.shopLedger !== null && !state.shopLedgerLoading) {
      renderMain();
      return true;
    }
    const reqId = ++shopLedgerReqId;
    const kind = state.shopLedgerKind || 'all';
    state.shopLedgerLoading = true;
    if (state.view === 'shop' && state.shopTab === 'ledger') renderMain();
    try {
      const data = await api('/platform/shop/ledger?kind=' + encodeURIComponent(kind) + '&limit=100');
      if (reqId !== shopLedgerReqId) return false;
      state.shopLedgerLoading = false;
      state.shopLedger = data && Array.isArray(data.transactions) ? data.transactions : [];
      state.shopLedgerBalance = data && data.balance ? data.balance : null;
      if (state.user && state.view === 'shop' && state.shopTab === 'ledger') {
        renderNav();
        renderMain();
      }
      return true;
    } catch (error) {
      if (reqId !== shopLedgerReqId) return false;
      state.shopLedgerLoading = false;
      state.shopLedger = [];
      handleError(error);
      if (state.user && state.view === 'shop' && state.shopTab === 'ledger') {
        renderMain();
      }
      return false;
    }
  }

  async function ensureShopAdminData(force) {
    if (!state.user || state.user.role !== 'admin') return;
    const needItems = force || state.shopAdminItems === null;
    const needOrders = force || state.shopAdminRedemptions === null || state.shopTab === 'orders';
    const tasks = [];
    if (needItems) {
      tasks.push(
        api('/platform/shop/admin/items').then(function (items) {
          state.shopAdminItems = Array.isArray(items) ? items : [];
        }).catch(function (error) {
          state.shopAdminItems = [];
          handleError(error);
        })
      );
    }
    if (needOrders) {
      tasks.push(loadShopAdminRedemptions());
    }
    if (tasks.length) await Promise.all(tasks);
    if (state.user && state.view === 'shop') {
      renderNav();
      renderMain();
    }
  }

  async function loadShopAdminRedemptions() {
    if (!state.user || state.user.role !== 'admin') return false;
    const reqId = ++shopOrdersReqId;
    const params = [];
    params.push('status=' + encodeURIComponent(state.shopOrderStatus || 'all'));
    if (state.shopOrderUserId) {
      params.push('userId=' + encodeURIComponent(state.shopOrderUserId));
    }
    try {
      const data = await api('/platform/shop/admin/redemptions?' + params.join('&'));
      if (reqId !== shopOrdersReqId) return false;
      state.shopAdminRedemptions = data && Array.isArray(data.redemptions) ? data.redemptions : [];
      state.shopAdminBalances = data && Array.isArray(data.balances) ? data.balances : [];
      state.shopAdminPendingCount = data && typeof data.pendingCount === 'number' ? data.pendingCount : 0;
      return true;
    } catch (error) {
      if (reqId !== shopOrdersReqId) return false;
      state.shopAdminRedemptions = [];
      handleError(error);
      return true;
    }
  }

  /* ===== Shop dialogs & actions ===== */
  function openRedeemDialog(itemId) {
    const items = (state.shopSummary && Array.isArray(state.shopSummary.items)) ? state.shopSummary.items : [];
    const item = items.find(function (entry) { return String(entry.id) === String(itemId); });
    if (!item) return;
    const balance = getShopBalance();
    const cost = Number(item.cost) || 0;
    if (item.stock !== null && Number(item.stock) <= 0) {
      toast('此商品已兌完');
      return;
    }
    if (balance.availablePoints < cost) {
      toast('目前可用積分不足');
      return;
    }
    state.redeemingItem = item;
    els.redeemSummary.innerHTML = '<div class="redeem-summary-card">' +
      shopIconHTML(item.icon, 'md') +
      '<div class="redeem-summary-info">' +
        '<strong>' + esc(item.name) + '</strong>' +
        '<p><span class="shop-pill">' + esc(item.category || '其他') + '</span> ' + esc(item.description || '') + '</p>' +
      '</div>' +
    '</div>';
    const remaining = balance.availablePoints - cost;
    els.redeemBreakdown.innerHTML =
      '<div class="redeem-breakdown-row"><span>目前可用積分</span><strong>' + fmtInt(balance.availablePoints) + ' 分</strong></div>' +
      '<div class="redeem-breakdown-row is-cost"><span>本次所需積分</span><strong>-' + fmtInt(cost) + ' 分</strong></div>' +
      '<div class="redeem-breakdown-row is-total"><span>兌換後剩餘</span><strong>' + fmtInt(remaining) + ' 分</strong></div>';
    els.redeemNote.value = '';
    els.redeemNoteCount.textContent = '0 / 120';
    els.redeemError.hidden = true;
    els.redeemError.textContent = '';
    if (!els.redeemDialog.open) els.redeemDialog.showModal();
    window.setTimeout(function () { els.redeemNote.focus(); }, 30);
  }

  async function submitRedeem() {
    const item = state.redeemingItem;
    if (!item) return;
    const note = els.redeemNote.value.trim();
    els.redeemError.hidden = true;
    setButtonBusy(els.redeemSubmit, true, '兌換中…');
    try {
      await api('/platform/shop/redeem', 'POST', { itemId: item.id, note: note });
      closeDialog(els.redeemDialog);
      state.shopLedger = null;
      await refreshShopSummary(true);
      if (state.user && state.user.role === 'admin') {
        state.shopAdminItems = null;
        state.shopAdminRedemptions = null;
        if (state.shopTab === 'manage' || state.shopTab === 'orders') {
          await ensureShopAdminData(true);
        }
      }
      renderAll();
      toast('兌換成功！請通知家長核銷兌現');
    } catch (error) {
      if (error && error.status === 401) {
        closeDialog(els.redeemDialog);
        handleError(error);
      } else {
        els.redeemError.textContent = (error && error.message) || '兌換失敗，請再試一次';
        els.redeemError.hidden = false;
      }
    } finally {
      setButtonBusy(els.redeemSubmit, false, '確認兌換');
    }
  }

  function cancelMyRedemption(id) {
    const rows = (state.shopSummary && Array.isArray(state.shopSummary.myRedemptions)) ? state.shopSummary.myRedemptions : [];
    const row = rows.find(function (entry) { return String(entry.id) === String(id); });
    if (!row) return;
    askConfirm({
      title: '取消兌換申請？',
      message: '取消「' + (row.itemName || '此獎勵') + '」後，' + fmtInt(row.cost) + ' 分會即時退回你的可用積分。',
      label: '取消申請',
      danger: true,
      action: async function () {
        await api('/platform/shop/redemptions/' + encodeURIComponent(id) + '/cancel', 'POST', { handleNote: '自行取消申請' });
        state.shopLedger = null;
        await refreshShopSummary(true);
        if (state.user && state.user.role === 'admin') {
          state.shopAdminItems = null;
          state.shopAdminRedemptions = null;
        }
        renderAll();
        toast('已取消申請並退回積分');
      }
    });
  }

  function renderShopIconPicks() {
    if (!els.shopIconPicks) return;
    els.shopIconPicks.innerHTML = SHOP_ICON_PICKS.map(function (emoji) {
      return '<button class="avatar-pick" type="button" data-shop-icon-pick="' + esc(emoji) + '" aria-label="選擇圖示 ' + esc(emoji) + '">' + esc(emoji) + '</button>';
    }).join('');
  }

  function updateShopItemIconPreview() {
    if (!els.shopItemIconPreview) return;
    els.shopItemIconPreview.innerHTML = shopIconHTML(els.shopItemIcon.value.trim(), 'md');
  }

  function updateShopCostHint() {
    const box = els.shopItemCostHint;
    if (!box) return;
    const rules = getShopRules();
    const qPts = rules.masteryQuestionPoints;
    const pPts = rules.masteryPoemPoints;
    const raw = els.shopItemCost ? els.shopItemCost.value.trim() : '';
    const cost = Number(raw);
    if (!raw || !Number.isFinite(cost) || cost < 1 || !Number.isInteger(cost)) {
      box.className = 'shop-cost-hint is-empty';
      box.textContent = '輸入正整數後即時換算等值學習量與建議梯度（每掌握 1 題／字 +' + fmtInt(qPts) + ' 分，古詩 +' + fmtInt(pPts) + ' 分）。';
      return;
    }
    const questions = Math.ceil(cost / qPts);
    const poems = Math.max(1, Math.round((cost / pPts) * 10) / 10);
    let tierLabel = '';
    let tierCls = 'is-ok';
    if (cost < 60) {
      tierLabel = '偏低（1 天內易達成）';
      tierCls = 'is-low';
    } else if (cost <= 120) {
      tierLabel = 'L1 日常微獎勵（約 2～3 天）';
      tierCls = 'is-ok';
    } else if (cost <= 240) {
      tierLabel = 'L2 每週獎勵（約 1 週）';
      tierCls = 'is-ok';
    } else if (cost <= 480) {
      tierLabel = 'L3 雙週進階（約 2 週）';
      tierCls = 'is-high';
    } else {
      tierLabel = 'L4 月度大目標（約 3～4 週以上）';
      tierCls = 'is-high';
    }
    box.className = 'shop-cost-hint';
    box.innerHTML = '相當於真正掌握 <strong>' + fmtInt(questions) + '</strong> 題／字，或背默 <strong>' + esc(String(poems)) + '</strong> 首古詩' +
      '<span class="shop-cost-tier ' + tierCls + '">' + esc(tierLabel) + '</span>';
  }

  function openShopItemDialog(itemId) {
    if (!state.user || state.user.role !== 'admin') return;
    const isEdit = Boolean(itemId);
    const item = isEdit
      ? (state.shopAdminItems || []).find(function (entry) { return String(entry.id) === String(itemId); })
      : null;
    if (isEdit && !item) return;

    state.editingShopItemId = isEdit ? item.id : null;
    els.shopItemDialogTitle.textContent = isEdit ? '編輯商品' : '新增商品';
    els.shopItemName.value = item ? (item.name || '') : '';
    els.shopItemIcon.value = item ? (item.icon || '🎁') : '🎁';
    els.shopItemCategory.value = item ? (item.category || '特權') : '特權';
    els.shopItemCost.value = item ? String(item.cost || '') : '';
    els.shopItemStock.value = (item && item.stock !== null && item.stock !== undefined) ? String(item.stock) : '';
    els.shopItemSort.value = item ? String(item.sortOrder || 0) : '0';
    els.shopItemDesc.value = item ? (item.description || '') : '';
    els.shopItemDescCount.textContent = String(els.shopItemDesc.value.length) + ' / 200';
    els.shopItemEnabled.checked = item ? Boolean(item.enabled) : true;
    els.shopItemNameError.hidden = true;
    els.shopItemError.hidden = true;
    els.shopItemName.removeAttribute('aria-invalid');
    renderShopIconPicks();
    updateShopItemIconPreview();
    updateShopCostHint();
    if (!els.shopItemDialog.open) els.shopItemDialog.showModal();
    window.setTimeout(function () { els.shopItemName.focus(); }, 30);
  }

  async function saveShopItem() {
    if (!state.user || state.user.role !== 'admin') return;
    const name = els.shopItemName.value.trim();
    const iconVal = els.shopItemIcon.value.trim() || '🎁';
    const category = els.shopItemCategory.value;
    const costRaw = els.shopItemCost.value.trim();
    const stockRaw = els.shopItemStock.value.trim();
    const sortRaw = els.shopItemSort.value.trim();
    const description = els.shopItemDesc.value.trim();
    const enabled = Boolean(els.shopItemEnabled.checked);

    els.shopItemNameError.hidden = true;
    els.shopItemError.hidden = true;
    els.shopItemName.removeAttribute('aria-invalid');

    if (!name) {
      els.shopItemNameError.textContent = '請填寫商品名稱';
      els.shopItemNameError.hidden = false;
      els.shopItemName.setAttribute('aria-invalid', 'true');
      els.shopItemName.focus();
      return;
    }
    if (name.length > 40) {
      els.shopItemNameError.textContent = '商品名稱最多 40 個字';
      els.shopItemNameError.hidden = false;
      els.shopItemName.setAttribute('aria-invalid', 'true');
      els.shopItemName.focus();
      return;
    }

    const cost = Number(costRaw);
    if (!costRaw || !Number.isInteger(cost) || cost < 1) {
      els.shopItemError.textContent = '所需積分必須為大於 0 的整數';
      els.shopItemError.hidden = false;
      els.shopItemCost.focus();
      return;
    }

    let stock = null;
    if (stockRaw !== '') {
      const parsedStock = Number(stockRaw);
      if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        els.shopItemError.textContent = '庫存數量必須為 0 或正整數（留空表示不限量）';
        els.shopItemError.hidden = false;
        els.shopItemStock.focus();
        return;
      }
      stock = parsedStock;
    }

    const sortOrder = sortRaw === '' ? 0 : Number(sortRaw);
    if (!Number.isInteger(sortOrder)) {
      els.shopItemError.textContent = '排序權重必須為整數';
      els.shopItemError.hidden = false;
      els.shopItemSort.focus();
      return;
    }

    const payload = {
      name: name,
      icon: iconVal,
      category: category,
      description: description,
      cost: cost,
      stock: stock,
      enabled: enabled,
      sortOrder: sortOrder
    };

    const editingId = state.editingShopItemId;
    setButtonBusy(els.shopItemSave, true, '保存中…');
    try {
      if (editingId) {
        await api('/platform/shop/admin/items/' + encodeURIComponent(editingId), 'PUT', payload);
      } else {
        await api('/platform/shop/admin/items', 'POST', payload);
      }
      closeDialog(els.shopItemDialog);
      await Promise.all([
        refreshShopSummary(true),
        api('/platform/shop/admin/items').then(function (items) {
          state.shopAdminItems = Array.isArray(items) ? items : [];
        })
      ]);
      renderAll();
      toast(editingId ? '已更新商品' : '已新增商品');
    } catch (error) {
      if (error && error.status === 401) {
        closeDialog(els.shopItemDialog);
        handleError(error);
      } else {
        els.shopItemError.textContent = (error && error.message) || '保存失敗，請再試一次';
        els.shopItemError.hidden = false;
      }
    } finally {
      setButtonBusy(els.shopItemSave, false, '保存商品');
    }
  }

  async function toggleShopItemEnabled(id, button) {
    const item = (state.shopAdminItems || []).find(function (entry) { return String(entry.id) === String(id); });
    if (!item) return;
    const prevLabel = item.enabled ? '下架' : '上架';
    const nextEnabled = !item.enabled;
    setButtonBusy(button, true, '處理中…');
    try {
      await api('/platform/shop/admin/items/' + encodeURIComponent(id), 'PUT', { enabled: nextEnabled });
      await Promise.all([
        refreshShopSummary(true),
        api('/platform/shop/admin/items').then(function (items) {
          state.shopAdminItems = Array.isArray(items) ? items : [];
        })
      ]);
      renderAll();
      toast(nextEnabled ? '商品已上架' : '商品已下架');
    } catch (error) {
      handleError(error);
    } finally {
      if (button && document.body.contains(button)) {
        setButtonBusy(button, false, prevLabel);
      }
    }
  }

  function deleteShopItem(id) {
    const item = (state.shopAdminItems || []).find(function (entry) { return String(entry.id) === String(id); });
    if (!item) return;
    askConfirm({
      title: '刪除商品？',
      message: '確定要刪除「' + item.name + '」嗎？過往的兌換紀錄快照會保留不受影響。',
      label: '刪除商品',
      danger: true,
      action: async function () {
        await api('/platform/shop/admin/items/' + encodeURIComponent(id), 'DELETE');
        await Promise.all([
          refreshShopSummary(true),
          api('/platform/shop/admin/items').then(function (items) {
            state.shopAdminItems = Array.isArray(items) ? items : [];
          })
        ]);
        renderAll();
        toast('已刪除商品');
      }
    });
  }

  async function seedShopItems(button) {
    if (state.shopSeeding) return;
    state.shopSeeding = true;
    if (button) setButtonBusy(button, true, '載入中…');
    try {
      const result = await api('/platform/shop/admin/items/seed', 'POST');
      const added = result && typeof result.added === 'number' ? result.added : 0;
      await Promise.all([
        refreshShopSummary(true),
        api('/platform/shop/admin/items').then(function (items) {
          state.shopAdminItems = Array.isArray(items) ? items : [];
        })
      ]);
      renderAll();
      toast(added > 0 ? ('已載入 ' + added + ' 個範例商品') : '範例商品已存在，未新增重複項目');
    } catch (error) {
      handleError(error);
    } finally {
      state.shopSeeding = false;
      if (button && document.body.contains(button)) {
        setButtonBusy(button, false);
      }
    }
  }

  function openOrderHandleDialog(orderId, mode) {
    const order = (state.shopAdminRedemptions || []).find(function (entry) { return String(entry.id) === String(orderId); });
    if (!order) return;
    const isCancel = mode === 'cancel';
    const member = order.user || { username: '未知成員', nickname: '未知成員' };
    state.handlingOrder = { order: order, mode: mode };
    els.orderHandleEyebrow.textContent = isCancel ? '取消訂單' : '兌換核銷';
    els.orderHandleTitle.textContent = isCancel ? '取消並退回積分' : '標記已兌現';
    els.orderHandleNoteLabel.textContent = isCancel ? '取消原因（選填）' : '核銷備註（選填）';
    els.orderHandleNote.placeholder = isCancel ? '例如：本週已經換過類似零食' : '例如：已於今晚兌現';
    els.orderHandleNote.value = '';
    els.orderHandleNoteCount.textContent = '0 / 120';
    els.orderHandleError.hidden = true;
    els.orderHandleSubmit.textContent = isCancel ? '確認取消並退回' : '確認已兌現';
    els.orderHandleSubmit.classList.toggle('btn-danger', isCancel);
    els.orderHandleSubmit.classList.toggle('btn-primary', !isCancel);

    els.orderHandleSummary.innerHTML =
      '<div class="redeem-summary-card">' +
        shopIconHTML(order.itemIcon, 'md') +
        '<div class="redeem-summary-info">' +
          '<strong>' + esc(order.itemName || '獎勵商品') + '</strong>' +
          '<p>' + esc(member.nickname || member.username) + ' · ' + fmtInt(order.cost) + ' 分' +
            (order.note ? ' · 備註：' + esc(order.note) : '') + '</p>' +
        '</div>' +
      '</div>' +
      (isCancel
        ? '<p class="order-refund-tip">取消後將立即退回 <strong>' + fmtInt(order.cost) + ' 分</strong>給 ' + esc(member.nickname || member.username) + '，若商品有設定庫存亦會自動恢復 1 份。</p>'
        : '');

    if (!els.orderHandleDialog.open) els.orderHandleDialog.showModal();
    window.setTimeout(function () { els.orderHandleNote.focus(); }, 30);
  }

  async function submitOrderHandle() {
    const info = state.handlingOrder;
    if (!info || !info.order) return;
    const isCancel = info.mode === 'cancel';
    const note = els.orderHandleNote.value.trim();
    const endpoint = isCancel
      ? '/platform/shop/redemptions/' + encodeURIComponent(info.order.id) + '/cancel'
      : '/platform/shop/admin/redemptions/' + encodeURIComponent(info.order.id) + '/fulfill';

    els.orderHandleError.hidden = true;
    setButtonBusy(els.orderHandleSubmit, true, '處理中…');
    try {
      await api(endpoint, 'POST', { handleNote: note });
      closeDialog(els.orderHandleDialog);
      state.shopLedger = null;
      await Promise.all([
        refreshShopSummary(true),
        api('/platform/shop/admin/items').then(function (items) {
          state.shopAdminItems = Array.isArray(items) ? items : [];
        }).catch(function () {}),
        loadShopAdminRedemptions()
      ]);
      renderAll();
      toast(isCancel ? '已取消訂單並退回積分' : '已標記為兌現完成');
    } catch (error) {
      if (error && error.status === 401) {
        closeDialog(els.orderHandleDialog);
        handleError(error);
      } else {
        els.orderHandleError.textContent = (error && error.message) || '操作失敗，請再試一次';
        els.orderHandleError.hidden = false;
      }
    } finally {
      setButtonBusy(els.orderHandleSubmit, false, isCancel ? '確認取消並退回' : '確認已兌現');
    }
  }

  function findShopMember(userId) {
    const balances = Array.isArray(state.shopAdminBalances) ? state.shopAdminBalances : [];
    return balances.find(function (m) { return String(m.id) === String(userId); }) || null;
  }

  function renderMemberLedgerBalance(balance) {
    if (!els.memberLedgerSummary) return;
    const member = state.memberLedgerUser;
    const b = balance || member || {};
    const avail = Number(b.availablePoints) || 0;
    const mastery = typeof b.masteryPoints === 'number' ? Number(b.masteryPoints) : (Number(b.earnedPoints) || 0);
    const adjust = Number(b.adjustPoints) || 0;
    const spent = Number(b.spentPoints) || 0;
    const adjustText = (adjust > 0 ? '+' : '') + fmtInt(adjust);
    const memberHead = member
      ? '<div class="dialog-user">' + avatarHTML(member, 'md') + '<div><strong>' + esc(member.nickname || member.username) + '</strong><span>@' + esc(member.username) + ' · ' + roleLabel(member.role) + '</span></div></div>'
      : '';
    els.memberLedgerSummary.innerHTML = memberHead +
      '<div class="member-ledger-balance">' +
        '<div class="member-ledger-stat is-avail"><span>可用積分</span><strong>' + fmtInt(avail) + '</strong></div>' +
        '<div class="member-ledger-stat"><span>掌握賺取</span><strong>' + fmtInt(mastery) + '</strong></div>' +
        '<div class="member-ledger-stat' + (adjust < 0 ? ' is-neg' : '') + '"><span>家長調整</span><strong>' + esc(adjustText) + '</strong></div>' +
        '<div class="member-ledger-stat"><span>已消費</span><strong>' + fmtInt(spent) + '</strong></div>' +
      '</div>';
  }

  function renderMemberLedgerDialogBody() {
    if (els.memberLedgerFilters) {
      els.memberLedgerFilters.innerHTML = shopLedgerFilterChipsHTML(state.memberLedgerKind, 'data-member-ledger-kind');
    }
    if (!els.memberLedgerBody) return;
    if (state.memberLedgerLoading || !state.memberLedgerData) {
      els.memberLedgerBody.innerHTML = loadingHTML('正在讀取成員積分流水…');
      return;
    }
    renderMemberLedgerBalance(state.memberLedgerData.balance);
    els.memberLedgerBody.innerHTML = shopLedgerRowsHTML(state.memberLedgerData.transactions, state.memberLedgerKind, true);
  }

  async function loadMemberLedger() {
    const member = state.memberLedgerUser;
    if (!member || !state.user || state.user.role !== 'admin') return;
    const reqId = ++memberLedgerReqId;
    const kind = state.memberLedgerKind || 'all';
    state.memberLedgerLoading = true;
    renderMemberLedgerDialogBody();
    try {
      const data = await api('/platform/shop/ledger?userId=' + encodeURIComponent(member.id) + '&kind=' + encodeURIComponent(kind) + '&limit=100');
      if (reqId !== memberLedgerReqId) return;
      state.memberLedgerLoading = false;
      state.memberLedgerData = {
        balance: data && data.balance ? data.balance : member,
        transactions: data && Array.isArray(data.transactions) ? data.transactions : []
      };
      renderMemberLedgerDialogBody();
    } catch (error) {
      if (reqId !== memberLedgerReqId) return;
      state.memberLedgerLoading = false;
      state.memberLedgerData = { balance: member, transactions: [] };
      renderMemberLedgerDialogBody();
      handleError(error);
    }
  }

  function openMemberLedgerDialog(userId) {
    if (!state.user || state.user.role !== 'admin') return;
    const member = findShopMember(userId);
    if (!member) return;
    state.memberLedgerUser = member;
    state.memberLedgerKind = 'all';
    state.memberLedgerData = null;
    els.memberLedgerTitle.textContent = (member.nickname || member.username) + ' 的積分流水';
    renderMemberLedgerBalance(member);
    if (!els.memberLedgerDialog.open) els.memberLedgerDialog.showModal();
    loadMemberLedger();
  }

  function updatePointsAdjustUI() {
    const member = state.adjustingMember;
    if (!member) return;
    const isDeduct = state.adjustMode === 'deduct';
    const currentAvail = Number(member.availablePoints) || 0;
    const modeButtons = document.querySelectorAll('[data-adjust-mode]');
    for (let i = 0; i < modeButtons.length; i += 1) {
      const active = modeButtons[i].getAttribute('data-adjust-mode') === state.adjustMode;
      modeButtons[i].classList.toggle('is-active', active);
      modeButtons[i].setAttribute('aria-pressed', String(active));
    }
    const quickButtons = document.querySelectorAll('[data-adjust-quick]');
    for (let i = 0; i < quickButtons.length; i += 1) {
      const val = quickButtons[i].getAttribute('data-adjust-quick');
      quickButtons[i].textContent = (isDeduct ? '-' : '+') + val;
    }
    if (els.pointsAdjustSubmit) {
      els.pointsAdjustSubmit.classList.toggle('btn-danger', isDeduct);
      els.pointsAdjustSubmit.classList.toggle('btn-primary', !isDeduct);
      if (!els.pointsAdjustSubmit.disabled) {
        els.pointsAdjustSubmit.textContent = isDeduct ? '確認扣減積分' : '確認獎勵加分';
      }
    }
    const raw = els.pointsAdjustAmount ? els.pointsAdjustAmount.value.trim() : '';
    const amount = Number(raw);
    if (!raw || !Number.isInteger(amount) || amount < 1) {
      els.pointsAdjustPreview.className = 'adjust-preview';
      els.pointsAdjustPreview.innerHTML = '<span>調整後預估可用積分</span><strong>' + fmtInt(currentAvail) + ' 分</strong>';
      return;
    }
    const delta = isDeduct ? -amount : amount;
    const nextAvail = currentAvail + delta;
    const overDeduct = isDeduct && nextAvail < 0;
    els.pointsAdjustPreview.className = 'adjust-preview' + (overDeduct ? ' is-warn' : '');
    els.pointsAdjustPreview.innerHTML = overDeduct
      ? '<span>扣減超過可用積分（目前 ' + fmtInt(currentAvail) + ' 分）</span><strong>' + fmtInt(nextAvail) + ' 分</strong>'
      : '<span>調整後預估可用積分</span><strong>' + fmtInt(nextAvail) + ' 分</strong>';
  }

  function openPointsAdjustDialog(userId) {
    if (!state.user || state.user.role !== 'admin') return;
    const member = findShopMember(userId);
    if (!member) return;
    state.adjustingMember = member;
    state.adjustMode = 'add';
    els.pointsAdjustTitle.textContent = '獎懲調整：' + (member.nickname || member.username);
    els.pointsAdjustSummary.innerHTML = '<div class="dialog-user">' +
      avatarHTML(member, 'md') +
      '<div><strong>' + esc(member.nickname || member.username) + '</strong>' +
      '<span>@' + esc(member.username) + ' · 目前可用 ' + fmtInt(member.availablePoints) + ' 分</span></div>' +
    '</div>';
    els.pointsAdjustAmount.value = '';
    els.pointsAdjustReason.value = '';
    els.pointsAdjustReasonCount.textContent = '0 / 120';
    els.pointsAdjustError.hidden = true;
    els.pointsAdjustError.textContent = '';
    updatePointsAdjustUI();
    if (!els.pointsAdjustDialog.open) els.pointsAdjustDialog.showModal();
    window.setTimeout(function () { els.pointsAdjustAmount.focus(); }, 30);
  }

  async function submitPointsAdjust() {
    const member = state.adjustingMember;
    if (!member || !state.user || state.user.role !== 'admin') return;
    const isDeduct = state.adjustMode === 'deduct';
    const rawAmount = els.pointsAdjustAmount.value.trim();
    const amount = Number(rawAmount);
    const reason = els.pointsAdjustReason.value.trim();
    const currentAvail = Number(member.availablePoints) || 0;

    els.pointsAdjustError.hidden = true;
    if (!rawAmount || !Number.isInteger(amount) || amount < 1) {
      els.pointsAdjustError.textContent = '請輸入大於 0 的整數積分數量';
      els.pointsAdjustError.hidden = false;
      els.pointsAdjustAmount.focus();
      return;
    }
    if (isDeduct && amount > currentAvail) {
      els.pointsAdjustError.textContent = '扣減積分不可超過該成員目前可用積分（' + fmtInt(currentAvail) + ' 分）';
      els.pointsAdjustError.hidden = false;
      els.pointsAdjustAmount.focus();
      return;
    }
    if (!reason) {
      els.pointsAdjustError.textContent = '請填寫調整原因';
      els.pointsAdjustError.hidden = false;
      els.pointsAdjustReason.focus();
      return;
    }
    if (reason.length > 120) {
      els.pointsAdjustError.textContent = '調整原因最多 120 個字';
      els.pointsAdjustError.hidden = false;
      els.pointsAdjustReason.focus();
      return;
    }

    const signedPoints = isDeduct ? -amount : amount;
    setButtonBusy(els.pointsAdjustSubmit, true, '送出中…');
    try {
      await api('/platform/shop/admin/adjust', 'POST', {
        userId: member.id,
        points: signedPoints,
        reason: reason
      });
      closeDialog(els.pointsAdjustDialog);
      state.shopLedger = null;
      await Promise.all([
        refreshShopSummary(true),
        loadShopAdminRedemptions()
      ]);
      if (state.shopTab === 'ledger') {
        await loadShopLedger(true);
      }
      renderAll();
      toast('已為 ' + (member.nickname || member.username) + ' ' + (isDeduct ? '扣減 ' : '獎勵 +') + fmtInt(amount) + ' 分');
    } catch (error) {
      if (error && error.status === 401) {
        closeDialog(els.pointsAdjustDialog);
        handleError(error);
      } else {
        els.pointsAdjustError.textContent = (error && error.message) || '調整失敗，請再試一次';
        els.pointsAdjustError.hidden = false;
      }
    } finally {
      setButtonBusy(els.pointsAdjustSubmit, false, isDeduct ? '確認扣減積分' : '確認獎勵加分');
    }
  }

  /* ===== Admin ===== */
  function filteredAdminUsers() {
    const query = state.adminQuery.trim().toLowerCase();
    return (state.adminUsers || []).filter(function (user) {
      if (state.adminRole !== 'all' && user.role !== state.adminRole) return false;
      if (!query) return true;
      const nickname = String(user.nickname || '').toLowerCase();
      const username = String(user.username || '').toLowerCase();
      return nickname.indexOf(query) >= 0 || username.indexOf(query) >= 0;
    });
  }

  function adminUserHTML(user) {
    const isSelf = String(user.id) === String(state.user.id);
    const tasks = fmtInt(user.taskDoneCount || 0) + '/' + fmtInt(user.taskCount || 0);
    return '<article class="admin-user">' +
      '<div class="admin-user-main">' +
        avatarHTML(user, 'md') +
        '<div class="admin-user-text">' +
          '<strong>' + esc(user.nickname || user.username) + (isSelf ? '<span class="you">你</span>' : '') + '</strong>' +
          '<span>@' + esc(user.username) + '</span>' +
        '</div>' +
        '<span class="role-badge role-' + esc(user.role) + '">' + roleLabel(user.role) + '</span>' +
      '</div>' +
      '<div class="admin-user-stats">' +
        '<span><strong>' + fmtInt(user.charsKnown) + '</strong> 已學</span>' +
        '<span><strong>' + fmtInt(user.totalAttempts) + '</strong> 練習</span>' +
        '<span><strong>' + tasks + '</strong> 任務</span>' +
      '</div>' +
      '<div class="admin-user-actions">' +
        '<button class="btn btn-ghost btn-sm" type="button" data-edit-user="' + user.id + '">' + icon('edit', 15) + '編輯</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-reset-user="' + user.id + '">' + icon('rotate', 15) + '清進度</button>' +
        (isSelf ? '' : '<button class="btn btn-ghost btn-sm is-danger" type="button" data-delete-user="' + user.id + '">' + icon('trash', 15) + '刪除</button>') +
      '</div>' +
      '</article>';
  }

  function adminHTML() {
    if (state.user.role !== 'admin') {
      return '<section class="view">' + emptyHTML('沒有權限', '只有管理員可以進入用戶管理。') + '</section>';
    }
    const loading = state.adminUsers === null;
    const users = loading ? [] : filteredAdminUsers();
    const list = loading
      ? loadingHTML('正在讀取用戶…')
      : (users.length ? users.map(adminUserHTML).join('') : emptyHTML('沒有符合條件的用戶', '試試清除搜尋或切換角色篩選。'));
    const roleOptions = [
      ['all', '全部角色'],
      ['admin', '管理員'],
      ['user', '學生']
    ].map(function (option) {
      return '<option value="' + option[0] + '"' + (state.adminRole === option[0] ? ' selected' : '') + '>' + option[1] + '</option>';
    }).join('');

    return '<section class="view">' +
      '<header class="page-head">' +
        '<div>' +
          '<p class="eyebrow">管理員</p>' +
          '<h1 class="page-title">用戶管理</h1>' +
          '<p class="page-sub">管理共用帳戶、角色與練習記錄。新帳戶仍使用原有註冊入口建立。</p>' +
        '</div>' +
      '</header>' +
      '<section class="panel">' +
        '<div class="admin-toolbar">' +
          '<label class="search-field">' + icon('search', 16) + '<span class="sr-only">搜尋用戶</span><input id="admin-search" type="search" placeholder="搜尋用戶名或暱稱" value="' + esc(state.adminQuery) + '"></label>' +
          '<label class="select-field"><span class="sr-only">角色篩選</span><select id="admin-role">' + roleOptions + '</select></label>' +
          '<span class="panel-meta" id="admin-count">' + (loading ? '讀取中' : '共 ' + users.length + ' 人') + '</span>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-reload>' + icon('refresh', 15) + '重新整理</button>' +
        '</div>' +
        '<div class="admin-list" id="admin-list">' + list + '</div>' +
      '</section>' +
      '</section>';
  }

  async function ensureAdminData(force) {
    if (!state.user || state.user.role !== 'admin') return;
    if (state.adminUsers !== null && !force) return;
    try {
      state.adminUsers = await api('/admin/users');
    } catch (error) {
      state.adminUsers = [];
      handleError(error);
    }
    if (state.user && state.view === 'admin') renderMain();
  }

  function updateAdminResults() {
    if (state.adminUsers === null) return;
    const users = filteredAdminUsers();
    const list = $('#admin-list');
    const count = $('#admin-count');
    if (count) count.textContent = '共 ' + users.length + ' 人';
    if (list) {
      list.innerHTML = users.length
        ? users.map(adminUserHTML).join('')
        : emptyHTML('沒有符合條件的用戶', '試試清除搜尋或切換角色篩選。');
    }
  }

  /* ===== Tool view ===== */
  function destroyToolFrame() {
    if (toolFrame && toolFrame.parentNode) toolFrame.parentNode.removeChild(toolFrame);
    toolFrame = null;
  }

  function currentTool() {
    const id = state.view.indexOf('tool/') === 0 ? state.view.slice(5) : '';
    return toolById(id);
  }

  function renderToolView() {
    const tool = currentTool();
    if (!tool) return;
    els.main.innerHTML = '<section class="view tool-view">' +
      '<div class="tool-frame-wrap" id="tool-frame-wrap"></div>' +
      '</section>';

    if (!toolFrame) {
      toolFrame = document.createElement('iframe');
      toolFrame.className = 'tool-frame';
      toolFrame.title = tool.name;
      toolFrame.src = tool.entry;
    } else {
      toolFrame.title = tool.name;
      if (toolFrame.getAttribute('src') !== tool.entry) toolFrame.src = tool.entry;
    }
    const wrap = $('#tool-frame-wrap');
    if (wrap) wrap.appendChild(toolFrame);
  }

  function refreshTool() {
    const tool = currentTool();
    if (!toolFrame || !tool) return;
    toolFrame.src = tool.entry + (tool.entry.indexOf('?') >= 0 ? '&' : '?') + 'refresh=' + Date.now();
    toast('正在重新整理' + tool.name);
  }

  /* ===== Navigation ===== */
  function readHash() {
    const hash = window.location.hash.replace(/^#\/?/, '');
    if (!hash) return '';
    if (hash === 'overview' || hash === 'ranking' || hash === 'shop' || hash === 'profile' || hash === 'admin') return hash;
    if (hash.indexOf('tool/') === 0) {
      const id = hash.slice(5);
      const tool = toolById(id);
      if (tool && tool.active) return hash;
    }
    return '';
  }

  function go(view) {
    if (view === 'admin' && (!state.user || state.user.role !== 'admin')) {
      toast('只有管理員可以進入用戶管理');
      return;
    }
    const hash = '#/' + view;
    if (window.location.hash === hash) {
      setView(view);
    } else {
      window.location.hash = hash;
    }
  }

  function setView(view) {
    const previous = state.view;
    if (view === 'admin' && (!state.user || state.user.role !== 'admin')) {
      view = 'overview';
      try { history.replaceState(null, '', '#/overview'); } catch (error) { /* ignore */ }
    }
    state.view = view;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'auto' });
    els.main.focus({ preventScroll: true });
    if (view === 'admin') ensureAdminData();
    if (view === 'shop') ensureShopData(false);
    if (view.indexOf('tool/') === 0 && previous === view) refreshTool();
    if (previous.indexOf('tool/') === 0 && view !== previous) silentReload();
  }

  async function silentReload() {
    try {
      await loadWorkspaceData();
      if (state.view === 'admin' && state.user.role === 'admin') {
        state.adminUsers = await api('/admin/users');
      }
      if (state.view === 'shop' && state.shopTab === 'ledger') {
        await loadShopLedger(true);
        return;
      }
      if (state.view === 'shop' && state.user.role === 'admin' && (state.shopTab === 'manage' || state.shopTab === 'orders')) {
        await ensureShopAdminData(true);
        return;
      }
      renderAll();
    } catch (error) {
      if (error && error.status === 401) handleError(error);
    }
  }

  async function reloadData(showToast) {
    try {
      await loadWorkspaceData();
      if (state.view === 'admin' && state.user.role === 'admin') {
        state.adminUsers = await api('/admin/users');
      }
      if (state.view === 'shop' && state.shopTab === 'ledger') {
        await loadShopLedger(true);
        if (showToast) toast('已更新數據');
        return;
      }
      if (state.view === 'shop' && state.user.role === 'admin' && (state.shopTab === 'manage' || state.shopTab === 'orders')) {
        await ensureShopAdminData(true);
        if (showToast) toast('已更新數據');
        return;
      }
      renderAll();
      if (showToast) toast('已更新數據');
    } catch (error) {
      handleError(error);
    }
  }

  /* ===== Drawer & collapse ===== */
  function openDrawer() {
    document.body.classList.add('nav-open');
    els.overlay.hidden = false;
    els.menuBtn.setAttribute('aria-expanded', 'true');
    const close = $('#drawer-close');
    if (close) close.focus();
  }

  function closeDrawer(restoreFocus) {
    document.body.classList.remove('nav-open');
    els.overlay.hidden = true;
    els.menuBtn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) els.menuBtn.focus();
  }

  function applyCollapsed() {
    document.body.classList.toggle('nav-collapsed', Boolean(state.collapsed));
    els.collapseBtn.setAttribute('aria-expanded', String(!state.collapsed));
    els.collapseBtn.setAttribute('aria-label', state.collapsed ? '展開側邊欄' : '收起側邊欄');
  }

  function setCollapsed(collapsed) {
    state.collapsed = collapsed;
    try {
      localStorage.setItem('xiaobu.hub.collapsed', collapsed ? '1' : '0');
    } catch (error) { /* ignore */ }
    applyCollapsed();
  }

  /* ===== Dialogs ===== */
  function closeDialog(dialog) {
    if (dialog && dialog.open) dialog.close();
  }

  function askConfirm(config) {
    state.confirmAction = config.action;
    els.confirmTitle.textContent = config.title || '確認操作';
    els.confirmMessage.textContent = config.message || '';
    els.confirmError.hidden = true;
    els.confirmError.textContent = '';
    els.confirmAccept.textContent = config.label || '確認';
    els.confirmAccept.classList.toggle('btn-danger', config.danger !== false);
    els.confirmAccept.classList.toggle('btn-primary', config.danger === false);
    if (!els.confirmDialog.open) els.confirmDialog.showModal();
    window.setTimeout(function () {
      const cancel = $('#confirm-cancel');
      if (cancel) cancel.focus();
    }, 30);
  }

  async function runConfirm() {
    const action = state.confirmAction;
    if (!action) return;
    const label = els.confirmAccept.textContent;
    setButtonBusy(els.confirmAccept, true, '處理中…');
    try {
      await action();
      closeDialog(els.confirmDialog);
    } catch (error) {
      if (error && error.status === 401) {
        closeDialog(els.confirmDialog);
        handleError(error);
      } else {
        els.confirmError.textContent = (error && error.message) || '操作失敗，請再試一次';
        els.confirmError.hidden = false;
      }
    } finally {
      setButtonBusy(els.confirmAccept, false, label);
    }
  }

  function renderUserAvatarPicks() {
    els.userAvatarPicks.innerHTML = AVATAR_PICKS.map(avatarPickHTML).join('');
  }

  function updateUserDialogPreview() {
    if (!els.userAvatarPreview) return;
    const user = (state.adminUsers || []).find(function (item) {
      return String(item.id) === String(state.editingUserId);
    }) || {};
    els.userAvatarPreview.innerHTML = avatarHTML({
      id: user.id,
      username: user.username,
      nickname: els.userNickname.value || user.nickname,
      avatar: els.userAvatar.value.trim()
    }, 'lg');
  }

  function openUserDialog(id) {
    const user = (state.adminUsers || []).find(function (item) {
      return String(item.id) === String(id);
    });
    if (!user) return;
    const isSelf = String(user.id) === String(state.user.id);
    state.editingUserId = user.id;
    els.userDialogTitle.textContent = '編輯：' + (user.nickname || user.username);
    els.userDialogSummary.innerHTML = avatarHTML(user, 'md') +
      '<div><strong>' + esc(user.nickname || user.username) + '</strong>' +
      '<span>@' + esc(user.username) + ' · 已學 ' + fmtInt(user.charsKnown) + ' 字 · 練習 ' + fmtInt(user.totalAttempts) + ' 次</span></div>';
    els.userNickname.value = user.nickname || '';
    els.userAvatar.value = user.avatar || '';
    els.userRole.value = user.role;
    els.userRole.disabled = isSelf;
    els.userRoleHint.hidden = !isSelf;
    els.userPassword.value = '';
    els.userPassword.disabled = isSelf;
    els.userPassword.placeholder = isSelf ? '請用「學習檔案」修改自己的密碼' : '至少 4 字';
    els.userNicknameError.hidden = true;
    els.userFormError.hidden = true;
    renderUserAvatarPicks();
    updateUserDialogPreview();
    if (!els.userDialog.open) els.userDialog.showModal();
    window.setTimeout(function () { els.userNickname.focus(); }, 30);
  }

  function updateProfilePreview() {
    const input = $('#profile-avatar');
    const holder = $('#profile-avatar-preview');
    if (!input || !holder || !state.user) return;
    holder.innerHTML = avatarHTML({
      id: state.user.id,
      username: state.user.username,
      nickname: state.user.nickname,
      avatar: input.value.trim()
    }, 'lg');
  }

  /* ===== Profile actions ===== */
  async function saveProfile() {
    const nicknameInput = $('#profile-nickname');
    const avatarInput = $('#profile-avatar');
    const nicknameError = $('#profile-nickname-error');
    const errorBox = $('#profile-error');
    if (!nicknameInput || !avatarInput) return;
    const nickname = nicknameInput.value.trim();
    const avatar = avatarInput.value.trim();
    errorBox.hidden = true;
    nicknameError.hidden = true;
    nicknameInput.removeAttribute('aria-invalid');

    if (!nickname) {
      nicknameError.textContent = '請填寫暱稱';
      nicknameError.hidden = false;
      nicknameInput.setAttribute('aria-invalid', 'true');
      nicknameInput.focus();
      return;
    }
    if (nickname.length > 20) {
      nicknameError.textContent = '暱稱最多 20 個字';
      nicknameError.hidden = false;
      nicknameInput.setAttribute('aria-invalid', 'true');
      nicknameInput.focus();
      return;
    }

    const button = $('#profile-save');
    setButtonBusy(button, true, '保存中…');
    try {
      const data = await api('/profile', 'PUT', { nickname: nickname, avatar: avatar });
      state.user.nickname = data.nickname || nickname;
      state.user.avatar = data.avatar || null;
      await loadWorkspaceData();
      renderAll();
      toast('已保存個人資料');
    } catch (error) {
      errorBox.textContent = (error && error.message) || '保存失敗';
      errorBox.hidden = false;
    } finally {
      setButtonBusy(button, false, '保存資料');
    }
  }

  function previewTTS(kind, name) {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices() || [];
    const chosen = name ? voices.find(voice => voice.name === name) : null;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(kind === 'zh' ? '今日我哋一齊開心地學中文。' : 'Let us practise English together.');
    if (chosen) {
      utterance.voice = chosen;
      utterance.lang = chosen.lang;
    } else {
      utterance.lang = kind === 'zh' ? 'zh-HK' : 'en-US';
    }
    utterance.rate = kind === 'zh' ? 0.8 : 0.9;
    synth.speak(utterance);
  }

  function previewVoice(kind) {
    const select = $(kind === 'zh' ? '#voice-zh' : '#voice-en');
    const name = select ? select.value : '';
    if (kind === 'en' && !name) {
      fetch('/tools/spell/audio/manifest.json', { cache: 'no-cache' })
        .then(response => (response.ok ? response.json() : null))
        .then(manifest => {
          const files = manifest && manifest.words;
          const file = files && (files.coral || files[Object.keys(files)[0]]);
          if (!file) throw new Error('no sample');
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
          const audio = new Audio('/tools/spell/audio/' + file);
          const playing = audio.play();
          if (playing && typeof playing.catch === 'function') playing.catch(() => previewTTS('en', ''));
        })
        .catch(() => previewTTS('en', ''));
      return;
    }
    if (!('speechSynthesis' in window)) {
      toast('此瀏覽器不支援語音朗讀');
      return;
    }
    previewTTS(kind, name);
  }

  async function saveVoice() {
    if (!state.user) return;
    const zh = $('#voice-zh');
    const en = $('#voice-en');
    const hint = $('#voice-hint');
    const errorBox = $('#voice-error');
    if (!zh || !en) return;
    if (errorBox) errorBox.hidden = true;
    if (hint) hint.hidden = true;

    const voiceZh = zh.value;
    const voiceEn = en.value;
    const warnings = [];
    if (voiceZh && !deviceVoices('zh').some(voice => voice.name === voiceZh)) warnings.push('此裝置未安裝所選中文聲音');
    if (voiceEn && !deviceVoices('en').some(voice => voice.name === voiceEn)) warnings.push('此裝置未安裝所選英文聲音');

    const button = $('#voice-save');
    setButtonBusy(button, true, '保存中…');
    try {
      const data = await api('/profile', 'PUT', { voiceZh: voiceZh, voiceEn: voiceEn });
      state.user.voiceZh = data.voiceZh || '';
      state.user.voiceEn = data.voiceEn || '';
      if (warnings.length && hint) {
        hint.textContent = warnings.join('；') + '，在其他裝置仍會生效，此裝置會自動改用最佳聲音。';
        hint.hidden = false;
      }
      toast('已保存聲音設定');
    } catch (error) {
      if (errorBox) {
        errorBox.textContent = (error && error.message) || '保存失敗';
        errorBox.hidden = false;
      }
    } finally {
      setButtonBusy(button, false, '保存聲音');
    }
  }

  async function savePassword() {
    const current = $('#current-password');
    const next = $('#new-password');
    const confirm = $('#confirm-password');
    const errorBox = $('#password-error');
    if (!current || !next || !confirm) return;
    errorBox.hidden = true;

    if (!current.value) {
      errorBox.textContent = '請輸入當前密碼';
      errorBox.hidden = false;
      current.focus();
      return;
    }
    if (next.value.length < 4) {
      errorBox.textContent = '新密碼至少 4 個字';
      errorBox.hidden = false;
      next.focus();
      return;
    }
    if (next.value !== confirm.value) {
      errorBox.textContent = '兩次輸入的新密碼不一致';
      errorBox.hidden = false;
      confirm.focus();
      return;
    }

    const button = $('#password-save');
    setButtonBusy(button, true, '更新中…');
    try {
      await api('/password', 'PUT', {
        currentPassword: current.value,
        newPassword: next.value
      });
      current.value = '';
      next.value = '';
      confirm.value = '';
      toast('密碼已更新');
    } catch (error) {
      errorBox.textContent = (error && error.message) || '更新失敗';
      errorBox.hidden = false;
    } finally {
      setButtonBusy(button, false, '更新密碼');
    }
  }

  /* ===== Admin actions ===== */
  async function saveUser() {
    if (!state.editingUserId) return;
    const nickname = els.userNickname.value.trim();
    const avatar = els.userAvatar.value.trim();
    const role = els.userRole.value;
    const password = els.userPassword.value.trim();
    els.userFormError.hidden = true;
    els.userNicknameError.hidden = true;
    els.userNickname.removeAttribute('aria-invalid');

    if (!nickname) {
      els.userNicknameError.textContent = '請填寫暱稱';
      els.userNicknameError.hidden = false;
      els.userNickname.setAttribute('aria-invalid', 'true');
      els.userNickname.focus();
      return;
    }
    if (password && password.length < 4) {
      els.userFormError.textContent = '密碼至少 4 個字';
      els.userFormError.hidden = false;
      els.userPassword.focus();
      return;
    }

    const payload = { nickname: nickname, avatar: avatar, role: role };
    if (password) payload.password = password;
    const id = state.editingUserId;
    setButtonBusy(els.userSave, true, '保存中…');
    try {
      await api('/admin/user/' + id, 'PUT', payload);
      closeDialog(els.userDialog);
      state.adminUsers = await api('/admin/users');
      await loadWorkspaceData();
      if (String(id) === String(state.user.id)) state.user = await api('/me');
      renderAll();
      toast('已更新用戶資料');
      window.setTimeout(function () {
        const search = $('#admin-search');
        if (search) search.focus();
      }, 40);
    } catch (error) {
      els.userFormError.textContent = (error && error.message) || '保存失敗';
      els.userFormError.hidden = false;
    } finally {
      setButtonBusy(els.userSave, false, '保存');
    }
  }

  function renderResetScopeOptions(selectedIds) {
    if (!els.resetScopesGrid) return;
    const selected = new Set(Array.isArray(selectedIds) ? selectedIds : []);
    els.resetScopesGrid.innerHTML = RESET_SCOPES.map(function (scope) {
      const checked = selected.has(scope.id) ? ' checked' : '';
      const subHTML = scope.sub ? '<span class="reset-scope-sub">' + esc(scope.sub) + '</span>' : '';
      return '<label class="reset-scope-item">' +
        '<input type="checkbox" name="resetScope" value="' + esc(scope.id) + '"' + checked + '>' +
        '<span class="reset-scope-copy">' +
          '<strong class="reset-scope-label">' + esc(scope.label) + '</strong>' +
          subHTML +
        '</span>' +
      '</label>';
    }).join('');
  }

  function syncResetShopCheckboxes() {
    if (!els.resetToolPoints || !els.resetClearShop) return;
    if (els.resetClearShop.checked) {
      els.resetToolPoints.checked = true;
      els.resetToolPoints.disabled = true;
    } else {
      els.resetToolPoints.disabled = false;
    }
  }

  function applyResetPreset(preset) {
    if (!els.resetScopesGrid) return;
    const inputs = els.resetScopesGrid.querySelectorAll('input[type="checkbox"]');
    for (let i = 0; i < inputs.length; i += 1) {
      const val = inputs[i].value;
      if (preset === 'all') inputs[i].checked = true;
      else if (preset === 'pilot') inputs[i].checked = val === 'grammar' || val === 'spell';
      else inputs[i].checked = false;
    }
    if (els.resetFormError) {
      els.resetFormError.hidden = true;
      els.resetFormError.textContent = '';
    }
  }

  function openResetProgressDialog(id) {
    if (!state.user || state.user.role !== 'admin') return;
    const user = (state.adminUsers || []).find(function (item) {
      return String(item.id) === String(id);
    });
    if (!user || !els.resetProgressDialog) return;
    const isSelf = String(user.id) === String(state.user.id);
    state.resetTargetUser = user;
    state.resetSubmitting = false;
    els.resetUserSummary.innerHTML = avatarHTML(user, 'md') +
      '<div><strong>' + esc(user.nickname || user.username) + (isSelf ? '<span class="you">你</span>' : '') + '</strong>' +
      '<span>@' + esc(user.username) + ' · ' + roleLabel(user.role) + '</span></div>';
    renderResetScopeOptions([]);
    if (els.resetToolPoints) {
      els.resetToolPoints.disabled = false;
      els.resetToolPoints.checked = true;
    }
    if (els.resetClearShop) {
      els.resetClearShop.checked = false;
    }
    syncResetShopCheckboxes();
    if (els.resetFormError) {
      els.resetFormError.hidden = true;
      els.resetFormError.textContent = '';
    }
    setButtonBusy(els.resetSubmit, false, '確認清空');
    if (!els.resetProgressDialog.open) els.resetProgressDialog.showModal();
    window.setTimeout(function () {
      const cancel = $('#reset-cancel');
      if (cancel) cancel.focus();
    }, 30);
  }

  async function submitResetProgress() {
    if (state.resetSubmitting) return;
    const user = state.resetTargetUser;
    if (!user || !state.user || state.user.role !== 'admin') return;
    const checkedInputs = els.resetScopesGrid
      ? els.resetScopesGrid.querySelectorAll('input[type="checkbox"]:checked')
      : [];
    const scopes = [];
    for (let i = 0; i < checkedInputs.length; i += 1) {
      scopes.push(checkedInputs[i].value);
    }
    const clearShop = !!(els.resetClearShop && els.resetClearShop.checked);
    const resetToolPoints = clearShop ? true : !!(els.resetToolPoints && els.resetToolPoints.checked);

    els.resetFormError.hidden = true;
    els.resetFormError.textContent = '';

    if (!scopes.length && !clearShop) {
      els.resetFormError.textContent = '請至少勾選 1 個學習工具，或勾選清空全部商城積分帳本';
      els.resetFormError.hidden = false;
      return;
    }

    const targetName = user.nickname || user.username;
    const scopeNames = scopes.map(function (id) {
      const found = RESET_SCOPES.find(function (item) { return item.id === id; });
      return found ? found.label : id;
    });

    state.resetSubmitting = true;
    setButtonBusy(els.resetSubmit, true, '清空中…');
    try {
      await api('/platform/admin/users/' + encodeURIComponent(user.id) + '/reset', 'POST', {
        scopes: scopes,
        resetToolPoints: resetToolPoints,
        clearShop: clearShop
      });
      closeDialog(els.resetProgressDialog);
      state.shopLedger = null;
      state.shopAdminRedemptions = null;
      state.shopAdminItems = null;
      const results = await Promise.all([
        api('/admin/users'),
        loadWorkspaceData()
      ]);
      state.adminUsers = results[0];
      renderAll();
      let msg = '';
      if (scopeNames.length && clearShop) {
        msg = '已清空 ' + targetName + ' 的進度（' + scopeNames.join('、') + '）及商城積分帳本';
      } else if (scopeNames.length) {
        msg = '已清空 ' + targetName + ' 的進度（' + scopeNames.join('、') + '）';
      } else {
        msg = '已清空 ' + targetName + ' 的全部商城積分帳本與兌換紀錄';
      }
      toast(msg);
    } catch (error) {
      if (error && error.status === 401) {
        closeDialog(els.resetProgressDialog);
        handleError(error);
      } else {
        els.resetFormError.textContent = (error && error.message) || '清空進度失敗，請再試一次';
        els.resetFormError.hidden = false;
      }
    } finally {
      state.resetSubmitting = false;
      setButtonBusy(els.resetSubmit, false, '確認清空');
    }
  }

  function resetProgress(id) {
    openResetProgressDialog(id);
  }

  function deleteUser(id) {
    const user = (state.adminUsers || []).find(function (item) {
      return String(item.id) === String(id);
    });
    if (!user) return;
    const name = user.nickname || user.username;
    askConfirm({
      title: '刪除用戶？',
      message: '這會永久刪除「' + name + '」的帳戶、練習進度與任務紀錄，無法復原。',
      label: '刪除用戶',
      danger: true,
      action: async function () {
        await api('/admin/user/' + id, 'DELETE');
        state.adminUsers = await api('/admin/users');
        await loadWorkspaceData();
        renderAll();
        toast('已刪除用戶');
      }
    });
  }

  /* ===== Auth actions ===== */
  async function submitAuth(event) {
    event.preventDefault();
    const username = els.authUsername.value.trim();
    const password = els.authPassword.value;
    setAuthError('');

    if (!username || !password) {
      setAuthError('請填寫用戶名和密碼');
      if (!username) els.authUsername.focus();
      else els.authPassword.focus();
      return;
    }
    if (state.authMode === 'register' && password.length < 4) {
      setAuthError('密碼至少 4 個字');
      els.authPassword.focus();
      return;
    }

    const wasRegister = state.authMode === 'register';
    setAuthBusy(true);
    try {
      await api(wasRegister ? '/register' : '/login', 'POST', { username: username, password: password });
      state.user = await api('/me');
      let warning = '';
      try {
        await loadWorkspaceData();
      } catch (error) {
        warning = (error && error.message) || '';
      }
      state.adminUsers = null;
      resetShopState();
      destroyToolFrame();
      els.authForm.reset();
      setAuthMode('login');
      showApp();
      state.view = readHash() || 'overview';
      if (state.view === 'admin' && state.user.role !== 'admin') state.view = 'overview';
      renderAll();
      if (state.view === 'admin') ensureAdminData();
      if (state.view === 'shop') ensureShopData(false);
      toast(wasRegister ? '註冊成功，已自動登入' : '已登入');
      if (warning) toast(warning);
    } catch (error) {
      setAuthError((error && error.message) || '登入失敗');
    } finally {
      setAuthBusy(false);
    }
  }

  async function logout() {
    closeAllDialogs();
    try {
      await api('/logout', 'POST');
    } catch (error) {
      /* 即使請求失敗，也回到登入畫面 */
    }
    destroyToolFrame();
    state.user = null;
    state.stats = null;
    state.ranking = [];
    state.adminUsers = null;
    state.view = 'overview';
    state.rankTab = 'overall';
    resetShopState();
    els.appRoot.hidden = true;
    els.authRoot.hidden = false;
    els.boot.hidden = true;
    closeDrawer(false);
    setAuthMode('login');
    setAuthError('');
    els.authForm.reset();
    toast('已登出');
    window.setTimeout(function () { els.authUsername.focus(); }, 40);
  }

  /* ===== Session sync ===== */
  async function syncSession() {
    if (!state.user) return;
    const now = Date.now();
    if (now - lastSync < 4000) return;
    lastSync = now;
    try {
      const user = await api('/me');
      const changed = String(user.id) !== String(state.user.id) ||
        user.nickname !== state.user.nickname ||
        user.role !== state.user.role ||
        user.avatar !== state.user.avatar;
      state.user = user;
      if (changed) {
        if (state.view === 'admin' && user.role !== 'admin') state.view = 'overview';
        if (user.role !== 'admin' && (state.shopTab === 'manage' || state.shopTab === 'orders')) {
          state.shopTab = 'browse';
          state.shopAdminItems = null;
          state.shopAdminRedemptions = null;
          state.shopAdminBalances = [];
        }
        await loadWorkspaceData();
        if (state.view === 'admin' && user.role === 'admin') {
          state.adminUsers = await api('/admin/users');
        }
        if (state.view.indexOf('tool/') === 0) {
          renderNav();
          renderAccount();
        } else {
          renderAll();
        }
        toast('帳戶資料已更新');
      }
    } catch (error) {
      if (error && error.status === 401) {
        showAuth('登入已過期，請重新登入');
      }
    }
  }

  /* ===== Event binding ===== */
  function bindStatic() {
    els.authForm.addEventListener('submit', submitAuth);

    els.authSwitch.addEventListener('click', function () {
      setAuthMode(state.authMode === 'login' ? 'register' : 'login');
      els.authUsername.focus();
    });

    els.logoutBtn.addEventListener('click', logout);

    els.accountBtn.addEventListener('click', function () {
      closeDrawer(false);
      go('profile');
    });

    els.collapseBtn.addEventListener('click', function () {
      setCollapsed(!state.collapsed);
    });

    els.menuBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      if (document.body.classList.contains('nav-open')) closeDrawer(true);
      else openDrawer();
    });

    els.drawerClose.addEventListener('click', function () {
      closeDrawer(true);
    });

    els.overlay.addEventListener('click', function () {
      closeDrawer(true);
    });

    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('change', handleChange);
    document.addEventListener('submit', handleSubmit);
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.getVoices(); } catch (error) { /* ignore */ }
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoiceOptions);
    }

    $('#user-dialog-close').addEventListener('click', function () { closeDialog(els.userDialog); });
    $('#user-cancel').addEventListener('click', function () { closeDialog(els.userDialog); });
    $('#confirm-close').addEventListener('click', function () { closeDialog(els.confirmDialog); });
    $('#confirm-cancel').addEventListener('click', function () { closeDialog(els.confirmDialog); });
    els.confirmAccept.addEventListener('click', runConfirm);

    $('#redeem-dialog-close').addEventListener('click', function () { closeDialog(els.redeemDialog); });
    $('#redeem-cancel').addEventListener('click', function () { closeDialog(els.redeemDialog); });
    $('#shop-item-dialog-close').addEventListener('click', function () { closeDialog(els.shopItemDialog); });
    $('#shop-item-cancel').addEventListener('click', function () { closeDialog(els.shopItemDialog); });
    $('#order-handle-close').addEventListener('click', function () { closeDialog(els.orderHandleDialog); });
    $('#order-handle-cancel').addEventListener('click', function () { closeDialog(els.orderHandleDialog); });
    $('#member-ledger-close').addEventListener('click', function () { closeDialog(els.memberLedgerDialog); });
    $('#points-adjust-close').addEventListener('click', function () { closeDialog(els.pointsAdjustDialog); });
    $('#points-adjust-cancel').addEventListener('click', function () { closeDialog(els.pointsAdjustDialog); });
    $('#reset-dialog-close').addEventListener('click', function () { closeDialog(els.resetProgressDialog); });
    $('#reset-cancel').addEventListener('click', function () { closeDialog(els.resetProgressDialog); });

    [
      els.userDialog,
      els.confirmDialog,
      els.redeemDialog,
      els.shopItemDialog,
      els.orderHandleDialog,
      els.memberLedgerDialog,
      els.pointsAdjustDialog,
      els.resetProgressDialog
    ].forEach(function (dialog) {
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) closeDialog(dialog);
      });
      dialog.addEventListener('cancel', function (event) {
        event.preventDefault();
        closeDialog(dialog);
      });
    });

    els.userDialog.addEventListener('close', function () {
      state.editingUserId = null;
    });

    els.confirmDialog.addEventListener('close', function () {
      state.confirmAction = null;
      els.confirmError.hidden = true;
      els.confirmError.textContent = '';
    });

    els.redeemDialog.addEventListener('close', function () {
      state.redeemingItem = null;
      els.redeemError.hidden = true;
      els.redeemError.textContent = '';
    });

    els.shopItemDialog.addEventListener('close', function () {
      state.editingShopItemId = null;
      els.shopItemNameError.hidden = true;
      els.shopItemError.hidden = true;
    });

    els.orderHandleDialog.addEventListener('close', function () {
      state.handlingOrder = null;
      els.orderHandleError.hidden = true;
      els.orderHandleError.textContent = '';
    });

    els.memberLedgerDialog.addEventListener('close', function () {
      memberLedgerReqId += 1;
      state.memberLedgerUser = null;
      state.memberLedgerData = null;
      state.memberLedgerLoading = false;
    });

    els.pointsAdjustDialog.addEventListener('close', function () {
      state.adjustingMember = null;
      state.adjustMode = 'add';
      els.pointsAdjustError.hidden = true;
      els.pointsAdjustError.textContent = '';
    });

    els.resetProgressDialog.addEventListener('close', function () {
      state.resetTargetUser = null;
      state.resetSubmitting = false;
      els.resetFormError.hidden = true;
      els.resetFormError.textContent = '';
      setButtonBusy(els.resetSubmit, false, '確認清空');
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && document.body.classList.contains('nav-open')) {
        closeDrawer(true);
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && document.body.classList.contains('nav-open')) {
        closeDrawer(false);
      }
    });

    window.addEventListener('hashchange', function () {
      const raw = window.location.hash;
      if (raw && raw.indexOf('#/') !== 0) return;
      const view = readHash() || 'overview';
      if (view !== state.view) setView(view);
    });

    window.addEventListener('focus', syncSession);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) syncSession();
    });
  }

  function handleClick(event) {
    const nav = event.target.closest('[data-nav]');
    if (nav) {
      event.preventDefault();
      if (document.body.classList.contains('nav-open')) closeDrawer(false);
      go(nav.getAttribute('data-nav'));
      return;
    }

    const soon = event.target.closest('[data-soon]');
    if (soon) {
      toast('「' + toolName(soon.getAttribute('data-soon')) + '」尚未接入，接入後會使用同一份帳戶。');
      return;
    }

    const rankTab = event.target.closest('[data-rank-tab]');
    if (rankTab) {
      state.rankTab = rankTab.getAttribute('data-rank-tab');
      renderMain();
      const next = $('[data-rank-tab="' + state.rankTab + '"]');
      if (next) next.focus();
      return;
    }

    if (event.target.closest('[data-reload]')) {
      reloadData(true);
      return;
    }

    const edit = event.target.closest('[data-edit-user]');
    if (edit) {
      openUserDialog(edit.getAttribute('data-edit-user'));
      return;
    }

    const reset = event.target.closest('[data-reset-user]');
    if (reset) {
      openResetProgressDialog(reset.getAttribute('data-reset-user'));
      return;
    }

    const resetPreset = event.target.closest('[data-reset-preset]');
    if (resetPreset) {
      applyResetPreset(resetPreset.getAttribute('data-reset-preset'));
      return;
    }

    const remove = event.target.closest('[data-delete-user]');
    if (remove) {
      deleteUser(remove.getAttribute('data-delete-user'));
      return;
    }

    const avatarPick = event.target.closest('[data-avatar]');
    if (avatarPick) {
      const value = avatarPick.getAttribute('data-avatar');
      const dialog = avatarPick.closest('dialog');
      if (dialog && dialog.id === 'user-dialog') {
        els.userAvatar.value = value;
        updateUserDialogPreview();
      } else {
        const input = $('#profile-avatar');
        if (input) {
          input.value = value;
          updateProfilePreview();
        }
      }
      return;
    }

    if (event.target.closest('#voice-preview-zh')) {
      previewVoice('zh');
      return;
    }

    if (event.target.closest('#voice-preview-en')) {
      previewVoice('en');
      return;
    }

    /* Shop clicks */
    const shopTabBtn = event.target.closest('[data-shop-tab]');
    if (shopTabBtn) {
      const targetTab = shopTabBtn.getAttribute('data-shop-tab');
      if ((targetTab === 'manage' || targetTab === 'orders') && (!state.user || state.user.role !== 'admin')) {
        toast('只有管理員可以進入此分頁');
        return;
      }
      state.shopTab = targetTab;
      renderMain();
      if (targetTab === 'ledger') {
        loadShopLedger(false);
      } else if (targetTab === 'manage' || targetTab === 'orders') {
        ensureShopAdminData(false);
      }
      const next = $('[data-shop-tab="' + state.shopTab + '"]');
      if (next) next.focus();
      return;
    }

    const shopLedgerKindBtn = event.target.closest('[data-shop-ledger-kind]');
    if (shopLedgerKindBtn) {
      state.shopLedgerKind = shopLedgerKindBtn.getAttribute('data-shop-ledger-kind') || 'all';
      loadShopLedger(true);
      return;
    }

    const memberLedgerKindBtn = event.target.closest('[data-member-ledger-kind]');
    if (memberLedgerKindBtn) {
      state.memberLedgerKind = memberLedgerKindBtn.getAttribute('data-member-ledger-kind') || 'all';
      loadMemberLedger();
      return;
    }

    const memberLedgerBtn = event.target.closest('[data-shop-member-ledger]');
    if (memberLedgerBtn) {
      event.stopPropagation();
      openMemberLedgerDialog(memberLedgerBtn.getAttribute('data-shop-member-ledger'));
      return;
    }

    const memberAdjustBtn = event.target.closest('[data-shop-member-adjust]');
    if (memberAdjustBtn) {
      event.stopPropagation();
      openPointsAdjustDialog(memberAdjustBtn.getAttribute('data-shop-member-adjust'));
      return;
    }

    const adjustModeBtn = event.target.closest('[data-adjust-mode]');
    if (adjustModeBtn) {
      state.adjustMode = adjustModeBtn.getAttribute('data-adjust-mode') === 'deduct' ? 'deduct' : 'add';
      updatePointsAdjustUI();
      return;
    }

    const adjustQuickBtn = event.target.closest('[data-adjust-quick]');
    if (adjustQuickBtn) {
      const val = adjustQuickBtn.getAttribute('data-adjust-quick');
      if (els.pointsAdjustAmount) {
        els.pointsAdjustAmount.value = val;
        els.pointsAdjustError.hidden = true;
        updatePointsAdjustUI();
      }
      return;
    }

    const shopCatBtn = event.target.closest('[data-shop-cat]');
    if (shopCatBtn) {
      state.shopCategory = shopCatBtn.getAttribute('data-shop-cat');
      renderMain();
      const catButtons = document.querySelectorAll('[data-shop-cat]');
      for (let i = 0; i < catButtons.length; i += 1) {
        if (catButtons[i].getAttribute('data-shop-cat') === state.shopCategory) {
          catButtons[i].focus();
          break;
        }
      }
      return;
    }

    if (event.target.closest('[data-shop-affordable-toggle]')) {
      state.shopOnlyAffordable = !state.shopOnlyAffordable;
      renderMain();
      const next = $('[data-shop-affordable-toggle]');
      if (next) next.focus();
      return;
    }

    if (event.target.closest('[data-shop-clear-filter]')) {
      state.shopCategory = 'all';
      state.shopQuery = '';
      state.shopOnlyAffordable = false;
      renderMain();
      return;
    }

    const shopRedeemBtn = event.target.closest('[data-shop-redeem]');
    if (shopRedeemBtn) {
      openRedeemDialog(shopRedeemBtn.getAttribute('data-shop-redeem'));
      return;
    }

    const shopCancelMineBtn = event.target.closest('[data-shop-cancel-mine]');
    if (shopCancelMineBtn) {
      cancelMyRedemption(shopCancelMineBtn.getAttribute('data-shop-cancel-mine'));
      return;
    }

    if (event.target.closest('[data-shop-add-item]')) {
      openShopItemDialog(null);
      return;
    }

    const shopEditItemBtn = event.target.closest('[data-shop-edit-item]');
    if (shopEditItemBtn) {
      openShopItemDialog(shopEditItemBtn.getAttribute('data-shop-edit-item'));
      return;
    }

    const shopToggleItemBtn = event.target.closest('[data-shop-toggle-item]');
    if (shopToggleItemBtn) {
      toggleShopItemEnabled(shopToggleItemBtn.getAttribute('data-shop-toggle-item'), shopToggleItemBtn);
      return;
    }

    const shopDeleteItemBtn = event.target.closest('[data-shop-delete-item]');
    if (shopDeleteItemBtn) {
      deleteShopItem(shopDeleteItemBtn.getAttribute('data-shop-delete-item'));
      return;
    }

    const shopSeedBtn = event.target.closest('[data-shop-seed]');
    if (shopSeedBtn) {
      seedShopItems(shopSeedBtn);
      return;
    }

    const shopIconPick = event.target.closest('[data-shop-icon-pick]');
    if (shopIconPick) {
      els.shopItemIcon.value = shopIconPick.getAttribute('data-shop-icon-pick');
      updateShopItemIconPreview();
      return;
    }

    const shopOrderStatusBtn = event.target.closest('[data-shop-order-status]');
    if (shopOrderStatusBtn) {
      state.shopOrderStatus = shopOrderStatusBtn.getAttribute('data-shop-order-status');
      state.shopAdminRedemptions = null;
      renderMain();
      loadShopAdminRedemptions().then(function (ok) {
        if (ok && state.user && state.view === 'shop') {
          renderNav();
          renderMain();
        }
      });
      return;
    }

    const shopFilterUserBtn = event.target.closest('[data-shop-filter-user]');
    if (shopFilterUserBtn) {
      const uid = shopFilterUserBtn.getAttribute('data-shop-filter-user');
      state.shopOrderUserId = String(state.shopOrderUserId) === String(uid) ? '' : uid;
      state.shopAdminRedemptions = null;
      renderMain();
      loadShopAdminRedemptions().then(function (ok) {
        if (ok && state.user && state.view === 'shop') {
          renderNav();
          renderMain();
        }
      });
      return;
    }

    const shopFulfillBtn = event.target.closest('[data-shop-order-fulfill]');
    if (shopFulfillBtn) {
      openOrderHandleDialog(shopFulfillBtn.getAttribute('data-shop-order-fulfill'), 'fulfill');
      return;
    }

    const shopOrderCancelBtn = event.target.closest('[data-shop-order-cancel]');
    if (shopOrderCancelBtn) {
      openOrderHandleDialog(shopOrderCancelBtn.getAttribute('data-shop-order-cancel'), 'cancel');
      return;
    }

  }

  function handleInput(event) {
    if (event.target.id === 'admin-search') {
      state.adminQuery = event.target.value;
      updateAdminResults();
      return;
    }
    if (event.target.id === 'shop-search') {
      state.shopQuery = event.target.value;
      updateShopBrowseResults();
      return;
    }
    if (event.target.id === 'shop-admin-search') {
      state.shopAdminItemQuery = event.target.value;
      updateShopAdminItemsResults();
      return;
    }
    if (event.target.id === 'shop-item-icon') {
      updateShopItemIconPreview();
      return;
    }
    if (event.target.id === 'shop-item-cost') {
      updateShopCostHint();
      return;
    }
    if (event.target.id === 'points-adjust-amount') {
      els.pointsAdjustError.hidden = true;
      updatePointsAdjustUI();
      return;
    }
    if (event.target.id === 'points-adjust-reason') {
      els.pointsAdjustReasonCount.textContent = String(event.target.value.length) + ' / 120';
      return;
    }
    if (event.target.id === 'redeem-note') {
      els.redeemNoteCount.textContent = String(event.target.value.length) + ' / 120';
      return;
    }
    if (event.target.id === 'shop-item-desc') {
      els.shopItemDescCount.textContent = String(event.target.value.length) + ' / 200';
      return;
    }
    if (event.target.id === 'order-handle-note') {
      els.orderHandleNoteCount.textContent = String(event.target.value.length) + ' / 120';
      return;
    }
    if (event.target.id === 'profile-avatar') {
      updateProfilePreview();
      return;
    }
    if (event.target.id === 'user-avatar' || event.target.id === 'user-nickname') {
      updateUserDialogPreview();
    }
  }

  function handleChange(event) {
    if (event.target.id === 'reset-clear-shop') {
      syncResetShopCheckboxes();
      if (els.resetFormError) {
        els.resetFormError.hidden = true;
        els.resetFormError.textContent = '';
      }
      return;
    }
    if (event.target.name === 'resetScope' && els.resetFormError) {
      els.resetFormError.hidden = true;
      els.resetFormError.textContent = '';
      return;
    }
    if (event.target.id === 'admin-role') {
      state.adminRole = event.target.value;
      updateAdminResults();
      return;
    }
    if (event.target.id === 'shop-admin-status') {
      state.shopAdminItemStatus = event.target.value;
      updateShopAdminItemsResults();
      return;
    }
    if (event.target.id === 'shop-order-user') {
      state.shopOrderUserId = event.target.value;
      state.shopAdminRedemptions = null;
      renderMain();
      loadShopAdminRedemptions().then(function (ok) {
        if (ok && state.user && state.view === 'shop') {
          renderNav();
          renderMain();
        }
      });
    }
  }

  function handleSubmit(event) {
    if (event.target.id === 'profile-form') {
      event.preventDefault();
      saveProfile();
    } else if (event.target.id === 'voice-form') {
      event.preventDefault();
      saveVoice();
    } else if (event.target.id === 'password-form') {
      event.preventDefault();
      savePassword();
    } else if (event.target.id === 'user-form') {
      event.preventDefault();
      saveUser();
    } else if (event.target.id === 'redeem-form') {
      event.preventDefault();
      submitRedeem();
    } else if (event.target.id === 'shop-item-form') {
      event.preventDefault();
      saveShopItem();
    } else if (event.target.id === 'order-handle-form') {
      event.preventDefault();
      submitOrderHandle();
    } else if (event.target.id === 'points-adjust-form') {
      event.preventDefault();
      submitPointsAdjust();
    } else if (event.target.id === 'reset-progress-form') {
      event.preventDefault();
      submitResetProgress();
    }
  }

  /* ===== Boot ===== */
  async function boot() {
    bindStatic();
    try {
      state.collapsed = localStorage.getItem('xiaobu.hub.collapsed') === '1';
    } catch (error) {
      state.collapsed = false;
    }

    await loadTools();

    let authError = null;
    try {
      state.user = await api('/me');
    } catch (error) {
      authError = error;
      state.user = null;
    }

    if (state.user) {
      let warning = '';
      try {
        await loadWorkspaceData();
      } catch (error) {
        warning = (error && error.message) || '';
      }
      els.boot.hidden = true;
      showApp();
      state.view = readHash() || 'overview';
      if (state.view === 'admin' && state.user.role !== 'admin') state.view = 'overview';
      renderAll();
      if (state.view === 'admin') ensureAdminData();
      if (state.view === 'shop') ensureShopData(false);
      if (warning) toast(warning);
    } else {
      els.boot.hidden = true;
      showAuth(authError && authError.status !== 401 ? authError.message : '');
    }
  }

  boot();
})();
