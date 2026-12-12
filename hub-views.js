/* ============================================================================
   Eclipse Enforces — Hub Views
   Отдельные календари: задачи, предстоящие траты, медиа-студия (посты/анонсы).

   Модуль ничего не знает о внутренностях index.html. Он получает объект `hub`
   (мост) с данными, хелперами и действиями, и рисует свой раздел.

   hub = {
     get state(),
     helpers: { ... },
     actions: { openTask, openEvent, goFinance, toast, saveMediaSettings }
   }
   ============================================================================ */
(function () {
  'use strict';

  var MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  var MONTHS_GEN = ['янв', 'фев', 'мар', 'апр', 'май', 'июн',
    'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  var WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

  var TASK_CATEGORY = {
    org: { label: 'Орга', icon: '📋', cls: 'bg-red-600/15 border-red-500/45 text-red-100' },
    fee: { label: 'Взнос', icon: '💳', cls: 'bg-amber-500/12 border-amber-500/40 text-amber-100' },
    media: { label: 'Медиа', icon: '🎬', cls: 'bg-zinc-700/70 border-zinc-500/50 text-zinc-100' },
    roster: { label: 'Составы', icon: '👥', cls: 'bg-emerald-500/12 border-emerald-500/40 text-emerald-100' }
  };

  var EXPENSE_CATEGORY = {
    salary: { label: 'ЗП', icon: '💰', cls: 'bg-red-600/15 border-red-500/45 text-red-100' },
    subscription: { label: 'Подписки', icon: '📺', cls: 'bg-amber-500/12 border-amber-500/40 text-amber-100' },
    fee: { label: 'Взносы', icon: '🧾', cls: 'bg-emerald-500/12 border-emerald-500/40 text-emerald-100' },
    media: { label: 'Медиа', icon: '🎬', cls: 'bg-zinc-700/70 border-zinc-500/50 text-zinc-100' },
    other: { label: 'Прочее', icon: '•', cls: 'bg-surface-800 border-zinc-700 text-zinc-200' }
  };

  var PALETTES = {
    crimson: {
      name: 'Crimson', swatch: '#ef4444',
      bg1: '#0b0b10', bg2: '#1b070c', accent: '#ef4444', accentSoft: '#fca5a5',
      text: '#ffffff', muted: '#a1a1aa', chip: 'rgba(239,68,68,0.16)', chipBorder: 'rgba(239,68,68,0.45)'
    },
    ember: {
      name: 'Ember', swatch: '#f97316',
      bg1: '#0a0705', bg2: '#26120a', accent: '#f97316', accentSoft: '#fdba74',
      text: '#ffffff', muted: '#a8a29e', chip: 'rgba(249,115,22,0.16)', chipBorder: 'rgba(249,115,22,0.45)'
    },
    ice: {
      name: 'Ice', swatch: '#38bdf8',
      bg1: '#05090f', bg2: '#0a1a26', accent: '#38bdf8', accentSoft: '#bae6fd',
      text: '#ffffff', muted: '#94a3b8', chip: 'rgba(56,189,248,0.16)', chipBorder: 'rgba(56,189,248,0.45)'
    },
    violet: {
      name: 'Violet', swatch: '#a855f7',
      bg1: '#0a0710', bg2: '#1a0f2b', accent: '#a855f7', accentSoft: '#d8b4fe',
      text: '#ffffff', muted: '#a1a1aa', chip: 'rgba(168,85,247,0.16)', chipBorder: 'rgba(168,85,247,0.45)'
    },
    gold: {
      name: 'Gold', swatch: '#eab308',
      bg1: '#0b0a05', bg2: '#231d08', accent: '#eab308', accentSoft: '#fde68a',
      text: '#ffffff', muted: '#a8a29e', chip: 'rgba(234,179,8,0.16)', chipBorder: 'rgba(234,179,8,0.45)'
    },
    mono: {
      name: 'Mono', swatch: '#e4e4e7',
      bg1: '#09090b', bg2: '#18181b', accent: '#e4e4e7', accentSoft: '#ffffff',
      text: '#ffffff', muted: '#a1a1aa', chip: 'rgba(228,228,231,0.12)', chipBorder: 'rgba(228,228,231,0.35)'
    }
  };

  var FORMATS = {
    post: { label: 'Пост 1:1 (1080×1080)', w: 1080, h: 1080 },
    story: { label: 'Сторис 9:16 (1080×1920)', w: 1080, h: 1920 },
    banner: { label: 'Баннер (1500×500)', w: 1500, h: 500 },
    wide: { label: 'Широкий 16:9 (1920×1080)', w: 1920, h: 1080 }
  };

  var DEFAULT_SETTINGS = {
    format: 'post',
    palette: 'crimson',
    bgType: 'gradient',
    bg1: '',
    bg2: '',
    image: '',
    title: 'БЛИЖАЙШИЕ МАТЧИ',
    subtitle: 'Расписание кастов Eclipse Enforces',
    showEvents: true,
    eventCount: 3,
    showBirthdays: false,
    footer: '@eclipse_enforces'
  };

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseDate(s) {
    if (!s) return null;
    var m = String(s).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3] };
  }

  function money(v, cur) {
    var n = Math.round(Number(v) || 0).toLocaleString('ru-RU');
    if (cur === 'USD') return '$' + n;
    if (cur === 'EUR') return '€' + n;
    return n + ' ₽';
  }

  function shortDate(s) {
    var d = parseDate(s);
    if (!d) return '';
    return d.d + '.' + pad2(d.m);
  }

  /* ==========================================================================
     Общие части: сетка месяца
     ========================================================================== */

  function monthGrid(year, month, renderCell) {
    var first = new Date(year, month, 1);
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var startOffset = (first.getDay() + 6) % 7;
    var totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    var html = '';
    for (var i = 0; i < totalCells; i++) {
      var cell = new Date(year, month, 1 - startOffset + i);
      var cy = cell.getFullYear(), cm = cell.getMonth(), cd = cell.getDate();
      var dateStr = cy + '-' + pad2(cm + 1) + '-' + pad2(cd);
      html += renderCell({
        date: dateStr,
        day: cd,
        month: cm,
        year: cy,
        inMonth: cm === month,
        isToday: dateStr === todayStr()
      });
    }
    return html;
  }

  function weekdayHeader(accentCls) {
    var html = '<div class="calendar-grid bg-surface-850 border-b border-zinc-800 text-center text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-400">';
    WEEKDAYS.forEach(function (w, i) {
      var cls = (i >= 5 && accentCls) ? ' ' + accentCls : '';
      html += '<div class="py-2.5' + cls + '">' + w + '</div>';
    });
    return html + '</div>';
  }

  function monthNav(st, accent) {
    accent = accent || 'red';
    var tints = {
      red: 'hover:border-red-500/50 hover:text-white',
      amber: 'hover:border-amber-500/50 hover:text-white',
      emerald: 'hover:border-emerald-500/50 hover:text-white'
    };
    var label = MONTHS[st.month] + ' ' + st.year;
    return '<div class="flex items-center justify-between gap-2">' +
      '<div class="flex items-center gap-2">' +
      '<button type="button" data-hub-month="-1" aria-label="Предыдущий месяц" class="p-2 rounded-xl bg-surface-800 border border-zinc-700/80 text-zinc-200 transition-colors ' + (tints[accent] || tints.red) + '"><i data-lucide="chevron-left" class="w-4 h-4"></i></button>' +
      '<span class="text-sm sm:text-base font-bold text-white min-w-[160px] text-center capitalize">' + esc(label) + '</span>' +
      '<button type="button" data-hub-month="1" aria-label="Следующий месяц" class="p-2 rounded-xl bg-surface-800 border border-zinc-700/80 text-zinc-200 transition-colors ' + (tints[accent] || tints.red) + '"><i data-lucide="chevron-right" class="w-4 h-4"></i></button>' +
      '</div>' +
      '<button type="button" data-hub-today="1" class="px-2.5 py-1.5 rounded-lg bg-surface-800 hover:bg-surface-700 border border-zinc-700 text-[11px] font-semibold text-zinc-300 transition-colors">Сегодня</button>' +
      '</div>';
  }

  function cellShell(cell, extra, right) {
    var bg = cell.inMonth ? 'bg-surface-900' : 'bg-surface-950/90 opacity-50';
    return '<div class="min-h-[118px] sm:min-h-[146px] p-1.5 sm:p-2 flex flex-col gap-1.5 transition-colors ' + bg + ' ' + (extra || '') + '" data-day-cell="' + cell.date + '">' +
      '<div class="flex items-center justify-between gap-1">' +
      '<span class="text-xs font-semibold w-6 h-6 rounded-full flex items-center justify-center ' +
      (cell.isToday ? 'bg-red-600 text-white font-bold shadow-sm shadow-red-600/40'
        : (cell.inMonth ? 'text-zinc-300' : 'text-zinc-500')) + '">' + cell.day + '</span>' +
      (right || '') +
      '</div>' +
      '<div class="flex flex-col gap-1 overflow-y-auto custom-scroll max-h-[116px] sm:max-h-[140px]">';
  }

  /* ==========================================================================
     1. Календарь задач
     ========================================================================== */

  function tasksByDate(tasks) {
    var map = {};
    tasks.forEach(function (t) {
      if (!t.dueDate) return;
      (map[t.dueDate] || (map[t.dueDate] = [])).push(t);
    });
    return map;
  }

  function renderTasks(hub) {
    var root = document.getElementById('tasksCalendarRoot');
    if (!root) return;
    var st = hub.state;
    var canEdit = hub.helpers.canManageEvents();

    var tasks = st.tasks.slice().sort(function (a, b) {
      return String(a.dueDate).localeCompare(String(b.dueDate));
    });
    var map = tasksByDate(tasks);

    var monthTasks = tasks.filter(function (t) {
      return parseDate(t.dueDate) && parseDate(t.dueDate).y === st.year && parseDate(t.dueDate).m - 1 === st.month;
    });
    var open = monthTasks.filter(function (t) { return !t.done; }).length;
    var done = monthTasks.length - open;
    var overdue = tasks.filter(function (t) {
      return !t.done && t.dueDate && t.dueDate < todayStr();
    }).length;

    var html = '';
    html += '<div class="flex flex-wrap items-center justify-between gap-3">' + monthNav(st, 'amber') + '</div>';
    html += '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">';
    html += statCard('Задач в месяце', monthTasks.length, 'В работе: ' + open, 'amber', 'clipboard-list');
    html += statCard('Выполнено', done, 'Закрыто в месяце', 'emerald', 'check-circle-2');
    html += statCard('Просрочено', overdue, 'Всего по организации', 'red', 'alert-triangle');
    html += statCard('Всего задач', tasks.length, 'В базе Firebase', 'zinc', 'layers');
    html += '</div>';

    html += '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl overflow-hidden shadow-xl shadow-black/40">';
    html += weekdayHeader('text-amber-300/90');

    html += '<div class="calendar-grid bg-zinc-800/60 gap-px">';
    html += monthGrid(st.year, st.month, function (cell) {
      var dayTasks = map[cell.date] || [];
      var extra = canEdit ? 'hover:bg-surface-850/90 cursor-pointer group' : '';
      var addBtn = canEdit
        ? '<button type="button" data-task-add="' + cell.date + '" title="Добавить задачу" class="opacity-0 group-hover:opacity-100 focus:opacity-100 w-5 h-5 rounded bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 text-zinc-300 flex items-center justify-center text-xs font-bold transition-all">+</button>'
        : '';
      var s = cellShell(cell, extra, addBtn);
      dayTasks.forEach(function (t) {
        var meta = TASK_CATEGORY[t.category] || TASK_CATEGORY.org;
        var cls = t.done
          ? 'bg-zinc-900/90 border-zinc-700 text-zinc-500 line-through'
          : (t.priority === 'high' ? 'bg-red-600/20 border-red-500/50 text-red-100' : meta.cls);
        s += '<button type="button" data-task-open="' + esc(t.id) + '" title="' + esc(t.title) + (t.assignee ? ' · ' + esc(t.assignee) : '') + '" class="w-full text-left px-1.5 py-1 rounded-md border text-[10px] leading-[1.25] ' + cls + ' transition-colors">' +
          '<div class="font-semibold line-clamp-3 break-words">' + (t.done ? '✓ ' : meta.icon + ' ') + esc(t.title) + '</div>' +
          (t.assignee ? '<div class="text-[9px] opacity-70 truncate mt-0.5">' + esc(t.assignee) + '</div>' : '') +
          '</button>';
      });
      s += '</div></div>';
      return s;
    });
    html += '</div></div>';

    if (!tasks.length) {
      html += '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl p-6 text-center text-sm text-zinc-400">' +
        (st.authUser
          ? 'Задач пока нет. ' + (canEdit ? 'Нажмите «+» в любой день, чтобы добавить первую.' : 'Менеджер ещё не добавил задачи.')
          : 'Войдите через Firebase, чтобы увидеть задачи организации и дедлайны.') +
        '</div>';
    }

    root.innerHTML = html;
  }

  function statCard(title, value, hint, tone, icon) {
    var tones = {
      amber: 'border-amber-500/25 text-amber-400',
      emerald: 'border-emerald-500/25 text-emerald-400',
      red: 'border-red-500/30 text-red-400',
      zinc: 'border-zinc-800 text-zinc-400'
    };
    var t = tones[tone] || tones.zinc;
    return '<div class="bg-surface-900 border ' + t + ' rounded-2xl p-3.5 sm:p-4 flex items-center justify-between">' +
      '<div><p class="text-xs text-zinc-400 font-medium">' + esc(title) + '</p>' +
      '<p class="text-2xl font-bold text-white mt-1">' + value + '</p>' +
      '<p class="text-[11px] text-zinc-400 mt-0.5">' + esc(hint) + '</p></div>' +
      '<div class="w-10 h-10 rounded-xl bg-surface-950 border border-zinc-800 flex items-center justify-center"><i data-lucide="' + icon + '" class="w-5 h-5"></i></div>' +
      '</div>';
  }

  /* ==========================================================================
     2. Календарь предстоящих трат
     ========================================================================== */

  function expensesForDate(expenses, subs, dateStr, dayNum) {
    var items = [];
    expenses.forEach(function (e) {
      if (e.date === dateStr) items.push({ kind: 'expense', ref: e, title: e.title, amount: e.amount, currency: e.currency, category: e.category, status: e.status, division: e.division, eventId: e.eventId || '' });
    });
    subs.forEach(function (s) {
      if (s.active === false) return;
      var hit = (s.type === 'deadline') ? (s.dueDate === dateStr)
        : (parseInt(s.billingDay, 10) === dayNum);
      if (hit) items.push({ kind: 'sub', ref: s, title: s.title, amount: s.amount, currency: s.currency, category: 'subscription', status: 'planned', division: s.division, type: s.type });
    });
    return items;
  }

  function renderFinance(hub) {
    var root = document.getElementById('financeCalendarRoot');
    if (!root) return;
    var st = hub.state;

    if (!hub.helpers.canAccessOrgFinance()) {
      root.innerHTML = '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl p-8 text-center space-y-3">' +
        '<div class="mx-auto w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-300"><i data-lucide="lock" class="w-5 h-5"></i></div>' +
        '<p class="text-sm font-semibold text-white">Раздел доступен менеджеру, CEO и администратору</p>' +
        '<p class="text-xs text-zinc-400">Календарь трат содержит финансовые данные организации.</p>' +
        '</div>';
      return;
    }

    var expenses = (st.expenses || []).slice();
    var subs = (st.subscriptions || []).slice();
    var rates = st.rates || { USD: 95, EUR: 103 };

    function toRub(v, cur) {
      var n = Number(v) || 0;
      if (cur === 'USD') return n * rates.USD;
      if (cur === 'EUR') return n * rates.EUR;
      return n;
    }

    var monthStart = st.year + '-' + pad2(st.month + 1) + '-01';
    var lastDay = new Date(st.year, st.month + 1, 0).getDate();
    var monthEnd = st.year + '-' + pad2(st.month + 1) + '-' + pad2(lastDay);

    var inMonth = expenses.filter(function (e) { return e.date >= monthStart && e.date <= monthEnd; });
    var planned = inMonth.filter(function (e) { return e.status !== 'paid'; });
    var paid = inMonth.filter(function (e) { return e.status === 'paid'; });
    var plannedSum = planned.reduce(function (s, e) { return s + toRub(e.amount, e.currency); }, 0);
    var paidSum = paid.reduce(function (s, e) { return s + toRub(e.amount, e.currency); }, 0);

    // Турниры месяца: автовыплата кастеру и финансы турнира (призовые / взнос / прочее)
    var helpers = hub.helpers || {};
    var monthEvents = (st.events || []).filter(function (ev) {
      var d = String(ev.startDate || ev.dt || '').slice(0, 10);
      var end = String(ev.endDate || '').slice(0, 10) || d;
      return d && d <= monthEnd && end >= monthStart;
    });

    var payoutSum = 0;
    var payoutCount = 0;
    if (typeof helpers.getEventPayout === 'function') {
      monthEvents.forEach(function (ev) {
        var p = Number(helpers.getEventPayout(ev)) || 0;
        if (p > 0) { payoutSum += p; payoutCount++; }
      });
    }

    var finPrize = 0, finExpenses = 0;
    if (typeof helpers.getEventFinance === 'function') {
      monthEvents.forEach(function (ev) {
        var f = helpers.getEventFinance(ev) || {};
        finPrize += toRub(f.prize, f.currency);
        finExpenses += toRub((f.entryFee || 0) + (f.otherExpenses || 0), f.currency);
      });
    }
    var tournamentsWithFinance = monthEvents.filter(function (ev) {
      if (typeof helpers.getEventFinance !== 'function') return false;
      var f = helpers.getEventFinance(ev) || {};
      return (f.prize || 0) > 0 || (f.entryFee || 0) > 0 || (f.otherExpenses || 0) > 0;
    });

    var html = '';
    html += '<div class="flex flex-wrap items-center justify-between gap-3">' + monthNav(st, 'emerald') + '</div>';
    html += '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">';
    html += statCard('Предстоит оплатить', money(plannedSum), planned.length + ' операций', 'amber', 'clock');
    html += statCard('Оплачено в месяце', money(paidSum), paid.length + ' операций', 'emerald', 'check-circle-2');
    html += statCard('Траты всего', money(plannedSum + paidSum), inMonth.length + ' записей', 'red', 'wallet');
    html += statCard('Выплаты кастерам', money(payoutSum), payoutCount + ' оплачиваемых кастов', 'zinc', 'mic');
    html += '</div>';

    if (tournamentsWithFinance.length) {
      html += '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl p-3.5 sm:p-4 space-y-2">' +
        '<div class="flex items-center justify-between gap-2 flex-wrap">' +
        '<p class="text-xs font-bold uppercase tracking-wider text-zinc-400">Финансы турниров за месяц</p>' +
        '<p class="text-[11px] text-zinc-400">Призовые <span class="text-emerald-300 font-semibold">' + money(finPrize) + '</span> · ' +
        'Расходы <span class="text-amber-300 font-semibold">' + money(finExpenses) + '</span> · ' +
        'Выплаты <span class="text-red-300 font-semibold">' + money(payoutSum) + '</span></p>' +
        '</div><div class="space-y-1.5">';
      tournamentsWithFinance.slice().sort(function (a, b) {
        return String(a.startDate || '').localeCompare(String(b.startDate || ''));
      }).forEach(function (ev) {
        var f = helpers.getEventFinance(ev) || {};
        var pay = typeof helpers.getEventPayout === 'function' ? (Number(helpers.getEventPayout(ev)) || 0) : 0;
        var margin = toRub(f.prize, f.currency) - toRub((f.entryFee || 0) + (f.otherExpenses || 0), f.currency) - pay;
        var seriesList = Array.isArray(ev.series) ? ev.series : [];
        var seriesTag = seriesList.length > 1
          ? seriesList.map(function (s) { return String(s.format || '').toUpperCase(); }).filter(Boolean).join('+')
          : '';
        html += '<div class="bg-surface-950/80 border border-zinc-800/80 rounded-xl px-3 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">' +
          '<div class="min-w-0 flex items-center gap-2 flex-wrap">' +
          '<span class="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-zinc-300">' + esc(shortDate(ev.startDate)) + '</span>' +
          '<span class="text-xs font-semibold text-white truncate">' + esc(ev.title) + '</span>' +
          (ev.opponent ? '<span class="text-[11px] text-zinc-400">vs ' + esc(ev.opponent) + (ev.opponentTag ? ' (' + esc(ev.opponentTag) + ')' : '') + '</span>' : '') +
          (seriesTag ? '<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300" title="Несколько серий в одном турнире">' + esc(seriesTag) + '</span>' : '') +
          '</div>' +
          '<div class="flex items-center gap-3 text-[11px] shrink-0">' +
          ((f.prize || 0) > 0 ? '<span class="text-emerald-300">+' + esc(money(f.prize, f.currency)) + '</span>' : '') +
          (((f.entryFee || 0) + (f.otherExpenses || 0)) > 0 ? '<span class="text-amber-300">−' + esc(money((f.entryFee || 0) + (f.otherExpenses || 0), f.currency)) + '</span>' : '') +
          (pay > 0 ? '<span class="text-red-300">−' + esc(money(pay)) + '</span>' : '') +
          '<span class="font-bold ' + (margin >= 0 ? 'text-emerald-400' : 'text-red-400') + '" title="Маржа в рублях по курсу">' + (f.currency !== 'RUB' ? '≈ ' : '') + (margin >= 0 ? '+' : '') + esc(money(margin)) + '</span>' +
          '</div></div>';
      });
      html += '</div></div>';
    }

    html += '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl overflow-hidden shadow-xl shadow-black/40">';
    html += weekdayHeader('');
    html += '<div class="calendar-grid bg-zinc-800/60 gap-px">';
    html += monthGrid(st.year, st.month, function (cell) {
      var items = expensesForDate(expenses, subs, cell.date, cell.day);
      var s = cellShell(cell, '');
      items.forEach(function (it) {
        var meta = EXPENSE_CATEGORY[it.category] || EXPENSE_CATEGORY.other;
        var isPaid = it.status === 'paid';
        var cls = isPaid ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-100'
          : (it.kind === 'sub' ? 'bg-amber-500/12 border-amber-500/40 text-amber-100' : meta.cls);
        s += '<button type="button" data-fin-open="' + esc(it.ref.id) + '" title="' + esc(it.title) + ' · ' + esc(money(it.amount, it.currency)) + (isPaid ? ' · оплачено' : ' · запланировано') + '" class="w-full text-left px-1.5 py-1 rounded-md border text-[10px] leading-[1.25] ' + cls + ' transition-colors">' +
          '<div class="font-semibold line-clamp-2 break-words">' + meta.icon + ' ' + esc(it.title) + (it.eventId ? ' 🏆' : '') + '</div>' +
          '<div class="text-[9px] font-bold opacity-90 mt-0.5">' + (isPaid ? '✓ ' : '') + esc(money(it.amount, it.currency)) + '</div>' +
          '</button>';
      });
      s += '</div></div>';
      return s;
    });
    html += '</div></div>';

    html += '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">' +
      '<div><p class="text-sm font-bold text-white">Полный учёт трат, ЗП и подписок</p>' +
      '<p class="text-xs text-zinc-400 mt-0.5">Редактирование сумм, валют и статусов — на странице финансов.</p></div>' +
      '<button type="button" data-fin-go class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-xs font-semibold transition-colors">' +
      '<i data-lucide="external-link" class="w-3.5 h-3.5"></i><span>Открыть финансы</span></button>' +
      '</div>';

    root.innerHTML = html;
  }

  /* ==========================================================================
     2.5. Контент-план: календарь постов и рубрик
     ========================================================================== */

  var CONTENT_STATUS = {
    idea: { label: 'Идея', icon: '💡', cls: 'bg-sky-500/15 border-sky-500/45 text-sky-100', chip: 'bg-sky-500/15 border-sky-500/40 text-sky-100' },
    draft: { label: 'Черновик', icon: '✍️', cls: 'bg-amber-500/15 border-amber-500/45 text-amber-100', chip: 'bg-amber-500/15 border-amber-500/40 text-amber-100' },
    ready: { label: 'Готово', icon: '✅', cls: 'bg-emerald-500/15 border-emerald-500/45 text-emerald-100', chip: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-100' },
    published: { label: 'Опубликовано', icon: '🚀', cls: 'bg-zinc-700/60 border-zinc-600 text-zinc-200', chip: 'bg-zinc-800 border-zinc-700 text-zinc-400' }
  };

  var CONTENT_PLATFORM = {
    telegram: 'Telegram',
    youtube: 'YouTube',
    twitch: 'Twitch',
    vk: 'VK',
    reels: 'Reels / Shorts',
    other: 'Другое'
  };

  var CONTENT_CATEGORY_PRESETS = ['Анонс матча', 'Итоги матча', 'Интерактив', 'Мем', 'Клип', 'Приветствие', 'Розыгрыш', 'День рождения'];

  var contentEditor = null; // { item } | { date }
  var contentBound = false;

  function contentStatus(key) {
    return CONTENT_STATUS[key] || CONTENT_STATUS.idea;
  }

  function contentItemsByDate(items) {
    var map = {};
    items.forEach(function (item) {
      if (!item.date) return;
      (map[item.date] || (map[item.date] = [])).push(item);
    });
    return map;
  }

  function renderContent(hub) {
    var root = document.getElementById('contentPlanRoot');
    if (!root) return;
    var st = hub.state;
    var canEdit = typeof hub.helpers.canEditContentPlan === 'function' ? hub.helpers.canEditContentPlan() : false;

    if (!st.authUser) {
      root.innerHTML = '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl p-8 text-center space-y-3">' +
        '<div class="mx-auto w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-500/35 flex items-center justify-center text-sky-300"><i data-lucide="lock" class="w-5 h-5"></i></div>' +
        '<p class="text-sm font-semibold text-white">Контент-план доступен после входа</p>' +
        '<p class="text-xs text-zinc-400">Войдите через Firebase, чтобы видеть календарь постов.</p></div>';
      return;
    }

    var items = (st.contentPlan || []).slice().sort(function (a, b) {
      return String(a.date || '').localeCompare(String(b.date || ''));
    });
    var map = contentItemsByDate(items);

    var monthItems = items.filter(function (item) {
      var d = parseDate(item.date);
      return d && d.y === st.year && d.m - 1 === st.month;
    });
    var ideas = monthItems.filter(function (i) { return i.status === 'idea'; }).length;
    var ready = monthItems.filter(function (i) { return i.status === 'ready' || i.status === 'draft'; }).length;
    var published = monthItems.filter(function (i) { return i.status === 'published'; }).length;

    var html = '';
    html += '<div class="flex flex-wrap items-center justify-between gap-3">' + monthNav(st, 'amber');
    if (canEdit) {
      html += '<button type="button" data-content-new="1" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-xs font-semibold transition-colors"><i data-lucide="plus" class="w-3.5 h-3.5"></i><span>Новый пост</span></button>';
    }
    html += '</div>';

    html += '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">';
    html += statCard('Постов в месяце', monthItems.length, 'Всего в плане: ' + items.length, 'zinc', 'send');
    html += statCard('Идеи', ideas, 'Ждут проработки', 'zinc', 'lightbulb');
    html += statCard('В работе', ready, 'Черновик или готово', 'amber', 'pen-line');
    html += statCard('Опубликовано', published, 'Вышло в свет', 'emerald', 'check-circle-2');
    html += '</div>';

    if (contentEditor) html += contentEditorMarkup(hub);

    html += '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl overflow-hidden shadow-xl shadow-black/40">';
    html += weekdayHeader('text-sky-300/90');
    html += '<div class="calendar-grid bg-zinc-800/60 gap-px">';
    html += monthGrid(st.year, st.month, function (cell) {
      var dayItems = map[cell.date] || [];
      var extra = canEdit ? 'hover:bg-surface-850/90 cursor-pointer group' : '';
      var addBtn = canEdit
        ? '<button type="button" data-content-add="' + cell.date + '" title="Запланировать пост" class="sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 w-5 h-5 rounded bg-zinc-800 hover:bg-sky-500 hover:text-zinc-950 text-zinc-300 flex items-center justify-center text-xs font-bold transition-all">+</button>'
        : '';
      var s = cellShell(cell, extra, addBtn);
      dayItems.forEach(function (item) {
        var meta = contentStatus(item.status);
        s += '<button type="button" data-content-open="' + esc(item.id) + '" title="' + esc(item.title) + (item.assignee ? ' · ' + esc(item.assignee) : '') + '" class="w-full text-left px-1.5 py-1 rounded-md border text-[10px] leading-[1.25] ' + meta.chip + ' transition-colors">' +
          '<div class="font-semibold line-clamp-2 break-words">' + meta.icon + ' ' + esc(item.title || 'Без названия') + '</div>' +
          '<div class="text-[9px] opacity-70 truncate mt-0.5">' + esc(CONTENT_PLATFORM[item.platform] || item.platform || '') + (item.category ? ' · ' + esc(item.category) : '') + '</div>' +
          '</button>';
      });
      s += '</div></div>';
      return s;
    });
    html += '</div></div>';

    // Список постов месяца + подсказка по рубрикам
    html += '<div class="grid grid-cols-1 lg:grid-cols-3 gap-3">';
    html += '<div class="lg:col-span-2 bg-surface-900 border border-zinc-800/90 rounded-2xl p-4 space-y-2">';
    html += '<h3 class="text-sm font-bold text-white flex items-center gap-2"><i data-lucide="list" class="w-4 h-4 text-sky-400"></i>Посты месяца</h3>';
    if (!monthItems.length) {
      html += '<p class="text-xs text-zinc-500">' + (canEdit ? 'Пока пусто. Нажмите «+» в любом дне, чтобы запланировать пост.' : 'В этом месяце постов нет.') + '</p>';
    } else {
      monthItems.forEach(function (item) {
        var meta = contentStatus(item.status);
        var d = parseDate(item.date);
        html += '<button type="button" data-content-open="' + esc(item.id) + '" class="w-full text-left flex items-start gap-2.5 bg-surface-950/70 border border-zinc-800 hover:border-sky-500/40 rounded-xl px-3 py-2 transition-colors">';
        html += '<span class="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded border ' + meta.cls + '">' + meta.icon + ' ' + meta.label + '</span>';
        html += '<span class="min-w-0 flex-1"><span class="block text-xs font-semibold text-white truncate">' + esc(item.title || 'Без названия') + '</span>';
        html += '<span class="block text-[10px] text-zinc-400 truncate">' + (d ? (d.d + '.' + pad2(d.m)) : '') + ' · ' + esc(CONTENT_PLATFORM[item.platform] || item.platform || '') + (item.category ? ' · ' + esc(item.category) : '') + (item.assignee ? ' · ' + esc(item.assignee) : '') + '</span></span>';
        html += '</button>';
      });
    }
    html += '</div>';

    html += '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl p-4 space-y-2">';
    html += '<h3 class="text-sm font-bold text-white flex items-center gap-2"><i data-lucide="sparkles" class="w-4 h-4 text-amber-400"></i>Рубрики и интерактивы</h3>';
    html += '<p class="text-[11px] text-zinc-500 leading-relaxed">Шаблоны рубрик для идей. Кликните, чтобы создать пост с этой рубрикой.</p>';
    html += '<div class="flex flex-wrap gap-1.5">';
    CONTENT_CATEGORY_PRESETS.forEach(function (cat) {
      html += '<button type="button" data-content-rubric="' + esc(cat) + '"' + (canEdit ? '' : ' disabled') + ' class="px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors ' +
        (canEdit ? 'border-zinc-700 bg-surface-950 text-zinc-300 hover:border-sky-500/50 hover:text-white' : 'border-zinc-800 bg-surface-950 text-zinc-600 cursor-not-allowed') + '">' + esc(cat) + '</button>';
    });
    html += '</div>';
    html += '</div></div>';

    root.innerHTML = html;

    if (!contentBound) {
      contentBound = true;
      bindContent(root, hub);
    }
  }

  function contentEditorMarkup(hub) {
    var canEdit = typeof hub.helpers.canEditContentPlan === 'function' ? hub.helpers.canEditContentPlan() : false;
    if (!canEdit) return '';
    var item = contentEditor && contentEditor.item ? contentEditor.item : {};
    var date = item.date || (contentEditor && contentEditor.date) || todayStr();
    var statusOpts = Object.keys(CONTENT_STATUS).map(function (k) {
      return '<option value="' + k + '"' + ((item.status || 'idea') === k ? ' selected' : '') + '>' + CONTENT_STATUS[k].icon + ' ' + CONTENT_STATUS[k].label + '</option>';
    }).join('');
    var platformOpts = Object.keys(CONTENT_PLATFORM).map(function (k) {
      return '<option value="' + k + '"' + ((item.platform || 'telegram') === k ? ' selected' : '') + '>' + CONTENT_PLATFORM[k] + '</option>';
    }).join('');

    var html = '';
    html += '<form data-content-form="1" class="bg-surface-900 border border-sky-500/35 rounded-2xl p-4 space-y-3">';
    html += '<div class="flex items-center justify-between gap-2">';
    html += '<h3 class="text-sm font-bold text-white flex items-center gap-2"><i data-lucide="pen-line" class="w-4 h-4 text-sky-400"></i>' + (contentEditor && contentEditor.item ? 'Редактировать пост' : 'Новый пост') + '</h3>';
    html += '<button type="button" data-content-cancel="1" class="text-xs font-semibold text-zinc-400 hover:text-white px-2 py-1 rounded-lg hover:bg-zinc-800 transition-colors">Отмена</button>';
    html += '</div>';
    html += '<input type="hidden" data-content-field="id" value="' + esc(item.id || '') + '" />';
    html += '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">';
    html += '<div><label class="block text-[11px] font-medium text-zinc-400 mb-1">Дата</label><input type="date" data-content-field="date" value="' + esc(date) + '" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500" /></div>';
    html += '<div><label class="block text-[11px] font-medium text-zinc-400 mb-1">Платформа</label><select data-content-field="platform" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500">' + platformOpts + '</select></div>';
    html += '<div><label class="block text-[11px] font-medium text-zinc-400 mb-1">Статус</label><select data-content-field="status" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500">' + statusOpts + '</select></div>';
    html += '</div>';
    html += '<div><label class="block text-[11px] font-medium text-zinc-400 mb-1">Заголовок *</label><input type="text" data-content-field="title" value="' + esc(item.title || '') + '" placeholder="Например: Анонс матча с NAVI" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500" /></div>';
    html += '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">';
    html += '<div><label class="block text-[11px] font-medium text-zinc-400 mb-1">Рубрика</label><input type="text" data-content-field="category" value="' + esc(item.category || '') + '" list="contentRubricList" placeholder="Анонс матча" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500" /><datalist id="contentRubricList">' + CONTENT_CATEGORY_PRESETS.map(function (c) { return '<option value="' + esc(c) + '"></option>'; }).join('') + '</datalist></div>';
    html += '<div><label class="block text-[11px] font-medium text-zinc-400 mb-1">Ответственный</label><input type="text" data-content-field="assignee" value="' + esc(item.assignee || '') + '" placeholder="SMM / Менеджер" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500" /></div>';
    html += '</div>';
    html += '<div><label class="block text-[11px] font-medium text-zinc-400 mb-1">Текст / задача</label><textarea data-content-field="text" rows="2" placeholder="О чём пост, что показать, какие ссылки" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 resize-y">' + esc(item.text || '') + '</textarea></div>';
    html += '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">';
    html += '<div><label class="block text-[11px] font-medium text-zinc-400 mb-1">Ссылка</label><input type="url" data-content-field="link" value="' + esc(item.link || '') + '" placeholder="https://..." class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500" /></div>';
    html += '<div><label class="block text-[11px] font-medium text-zinc-400 mb-1">Заметка</label><input type="text" data-content-field="note" value="' + esc(item.note || '') + '" placeholder="Детали, дедлайн, договорённости" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500" /></div>';
    html += '</div>';
    html += '<div class="flex items-center justify-between gap-2 pt-1 border-t border-zinc-800">';
    html += item.id
      ? '<button type="button" data-content-delete="' + esc(item.id) + '" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-red-400 hover:bg-red-500/15 border border-red-500/30 transition-colors">Удалить</button>'
      : '<span></span>';
    html += '<button type="submit" class="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-zinc-950 text-xs font-bold transition-colors">Сохранить</button>';
    html += '</div></form>';
    return html;
  }

  function findContentItem(hub, id) {
    var items = hub.state.contentPlan || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) return items[i];
    }
    return null;
  }

  function bindContent(root, hub) {
    root.addEventListener('click', function (e) {
      var newBtn = e.target.closest('[data-content-new]');
      if (newBtn) {
        contentEditor = { date: todayStr(), item: null };
        renderContent(hub);
        return;
      }
      var addBtn = e.target.closest('[data-content-add]');
      if (addBtn) {
        contentEditor = { date: addBtn.getAttribute('data-content-add'), item: null };
        renderContent(hub);
        return;
      }
      var rubricBtn = e.target.closest('[data-content-rubric]');
      if (rubricBtn) {
        contentEditor = { date: todayStr(), item: { category: rubricBtn.getAttribute('data-content-rubric') } };
        renderContent(hub);
        return;
      }
      var openBtn = e.target.closest('[data-content-open]');
      if (openBtn) {
        var found = findContentItem(hub, openBtn.getAttribute('data-content-open'));
        if (found) {
          contentEditor = { date: found.date, item: Object.assign({}, found) };
          renderContent(hub);
        }
        return;
      }
      var cancelBtn = e.target.closest('[data-content-cancel]');
      if (cancelBtn) {
        contentEditor = null;
        renderContent(hub);
        return;
      }
      var delBtn = e.target.closest('[data-content-delete]');
      if (delBtn) {
        var id = delBtn.getAttribute('data-content-delete');
        contentEditor = null;
        if (typeof hub.actions.deleteContent === 'function') hub.actions.deleteContent(id);
        renderContent(hub);
        return;
      }
    });

    root.addEventListener('submit', function (e) {
      if (!e.target.matches('[data-content-form]')) return;
      e.preventDefault();
      var get = function (field) {
        var el = e.target.querySelector('[data-content-field="' + field + '"]');
        return el ? String(el.value || '').trim() : '';
      };
      var title = get('title');
      if (!title) {
        hub.actions.toast('Укажите заголовок поста', 'error');
        return;
      }
      var item = {
        id: get('id'),
        date: get('date') || todayStr(),
        platform: get('platform') || 'telegram',
        status: get('status') || 'idea',
        title: title,
        category: get('category'),
        assignee: get('assignee'),
        text: get('text'),
        link: get('link'),
        note: get('note')
      };
      contentEditor = null;
      if (typeof hub.actions.saveContent === 'function') hub.actions.saveContent(item);
      renderContent(hub);
    });
  }

  /* ==========================================================================
     3. Медиа-студия (рендер постов и анонсов)
     ========================================================================== */

  var mediaMounted = false;
  var mediaSettings = null;
  var mediaCanvas = null;

  function loadMediaSettings(hub) {
    var s = Object.assign({}, DEFAULT_SETTINGS);
    try {
      var raw = localStorage.getItem('ee_media_settings_v1');
      if (raw) s = Object.assign(s, JSON.parse(raw) || {});
    } catch (e) {}
    var remote = hub.state.mediaSettings;
    if (remote && typeof remote === 'object') s = Object.assign(s, remote);
    return s;
  }

  function renderMedia(hub) {
    var root = document.getElementById('mediaRoot');
    if (!root) return;

    if (!hub.state.authUser) {
      root.innerHTML = '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl p-8 text-center space-y-3">' +
        '<div class="mx-auto w-12 h-12 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400"><i data-lucide="lock" class="w-5 h-5"></i></div>' +
        '<p class="text-sm font-semibold text-white">Медиа-студия доступна после входа</p>' +
        '<p class="text-xs text-zinc-400">Войдите через Firebase, чтобы собирать посты и анонсы.</p></div>';
      return;
    }

    // Если разметку перезаписали (например, гостевая заглушка), монтируем заново
    if (!document.getElementById('mediaTitle')) mediaMounted = false;

    if (!mediaMounted) {
      mediaSettings = loadMediaSettings(hub);
      root.innerHTML = mediaMarkup();
      mediaMounted = true;
      syncMediaControls(root);
      bindMedia(root, hub);
    } else if (mediaSettings) {
      syncMediaControls(root);
    }

    if (!mediaCanvas) mediaCanvas = document.getElementById('mediaCanvas');
    drawMedia(hub);
  }

  function mediaMarkup() {
    var pal = Object.keys(PALETTES).map(function (k) {
      var p = PALETTES[k];
      return '<button type="button" data-palette="' + k + '" title="' + esc(p.name) + '" ' +
        'class="w-8 h-8 rounded-lg border-2 border-transparent hover:border-white/40 transition-colors" ' +
        'style="background:' + p.swatch + '"></button>';
    }).join('');

    var fmt = Object.keys(FORMATS).map(function (k) {
      return '<option value="' + k + '">' + esc(FORMATS[k].label) + '</option>';
    }).join('');

    return '' +
      '<div class="grid grid-cols-1 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)] gap-4 items-start">' +

      '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl p-4 space-y-4">' +
      '<div class="flex items-center gap-2">' +
      '<i data-lucide="wand-2" class="w-4 h-4 text-amber-400"></i>' +
      '<h3 class="text-sm font-bold text-white">Настройки постера</h3></div>' +

      '<div class="space-y-1.5"><label class="text-[11px] font-semibold text-zinc-400">Формат</label>' +
      '<select id="mediaFormat" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500">' + fmt + '</select></div>' +

      '<div class="space-y-1.5"><label class="text-[11px] font-semibold text-zinc-400">Палитра</label>' +
      '<div id="mediaPalettes" class="flex flex-wrap gap-2">' + pal + '</div></div>' +

      '<div class="space-y-1.5"><label class="text-[11px] font-semibold text-zinc-400">Фон</label>' +
      '<select id="mediaBgType" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500">' +
      '<option value="gradient">Градиент палитры</option>' +
      '<option value="solid">Свой цвет</option>' +
      '<option value="image">Своя картинка</option>' +
      '</select></div>' +

      '<div id="mediaBgColors" class="grid grid-cols-2 gap-2">' +
      '<label class="text-[10px] text-zinc-500">Цвет 1<input id="mediaBg1" type="color" class="mt-1 w-full h-8 rounded border border-zinc-700 bg-surface-950" /></label>' +
      '<label class="text-[10px] text-zinc-500">Цвет 2<input id="mediaBg2" type="color" class="mt-1 w-full h-8 rounded border border-zinc-700 bg-surface-950" /></label>' +
      '</div>' +

      '<div id="mediaBgImageWrap" class="hidden space-y-2">' +
      '<input id="mediaBgImageFile" type="file" accept="image/*" class="block w-full text-[11px] text-zinc-400 file:mr-2 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-surface-800 file:text-zinc-200" />' +
      '<input id="mediaBgImageUrl" type="url" placeholder="или вставьте ссылку на картинку" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-[11px] text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500" />' +
      '</div>' +

      '<div class="space-y-1.5"><label class="text-[11px] font-semibold text-zinc-400">Заголовок</label>' +
      '<input id="mediaTitle" type="text" maxlength="48" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500" /></div>' +

      '<div class="space-y-1.5"><label class="text-[11px] font-semibold text-zinc-400">Подзаголовок</label>' +
      '<input id="mediaSubtitle" type="text" maxlength="72" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500" /></div>' +

      '<div class="space-y-1.5"><label class="text-[11px] font-semibold text-zinc-400">Подпись внизу</label>' +
      '<input id="mediaFooter" type="text" maxlength="40" class="w-full bg-surface-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500" /></div>' +

      '<div class="pt-3 border-t border-zinc-800 space-y-2">' +
      '<label class="flex items-center justify-between gap-2 text-xs text-zinc-300">' +
      '<span>Показывать матчи</span>' +
      '<input id="mediaShowEvents" type="checkbox" class="w-4 h-4 accent-red-500" /></label>' +
      '<label class="flex items-center justify-between gap-2 text-xs text-zinc-300">' +
      '<span>Кол-во матчей</span>' +
      '<input id="mediaEventCount" type="number" min="1" max="6" class="w-16 bg-surface-950 border border-zinc-700 rounded-lg px-2 py-1 text-xs text-white" /></label>' +
      '<label class="flex items-center justify-between gap-2 text-xs text-zinc-300">' +
      '<span>Показывать дни рождения</span>' +
      '<input id="mediaShowBirthdays" type="checkbox" class="w-4 h-4 accent-amber-500" /></label>' +
      '</div>' +

      '<div class="grid grid-cols-2 gap-2 pt-1">' +
      '<button id="mediaDownloadBtn" type="button" class="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors">' +
      '<i data-lucide="download" class="w-3.5 h-3.5"></i><span>PNG</span></button>' +
      '<button id="mediaCaptionBtn" type="button" class="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-surface-800 hover:bg-surface-700 border border-zinc-700 text-xs font-semibold text-zinc-200 transition-colors">' +
      '<i data-lucide="clipboard-copy" class="w-3.5 h-3.5"></i><span>Подпись</span></button>' +
      '</div>' +
      '<button id="mediaSaveBtn" type="button" class="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-xs font-semibold transition-colors">' +
      '<i data-lucide="save" class="w-3.5 h-3.5"></i><span>Сохранить шаблон</span></button>' +
      '</div>' +

      '<div class="bg-surface-900 border border-zinc-800/90 rounded-2xl p-3 sm:p-4 space-y-3">' +
      '<div class="flex items-center justify-between gap-2">' +
      '<h3 class="text-sm font-bold text-white flex items-center gap-2"><i data-lucide="image" class="w-4 h-4 text-red-400"></i>Превью</h3>' +
      '<span id="mediaSizeLabel" class="text-[10px] font-semibold text-zinc-500"></span></div>' +
      '<div class="rounded-xl overflow-hidden bg-surface-950 border border-zinc-800 flex items-center justify-center p-2">' +
      '<canvas id="mediaCanvas" class="max-w-full max-h-[72vh] w-auto h-auto object-contain rounded-lg"></canvas></div>' +
      '<p class="text-[11px] text-zinc-500">Готовый файл скачивается в исходном разрешении. Подпись копируется вместе с хештегами для Telegram.</p>' +
      '</div>' +

      '</div>';
  }

  function syncMediaControls(root) {
    var s = mediaSettings;
    if (!s) return;
    var set = function (id, val) { var e = document.getElementById(id); if (e && e.value !== val) e.value = val; };
    set('mediaFormat', s.format);
    set('mediaTitle', s.title);
    set('mediaSubtitle', s.subtitle);
    set('mediaFooter', s.footer);
    set('mediaBgType', s.bgType);
    set('mediaEventCount', s.eventCount);
    var cb = function (id, val) { var e = document.getElementById(id); if (e) e.checked = !!val; };
    cb('mediaShowEvents', s.showEvents);
    cb('mediaShowBirthdays', s.showBirthdays);
    var bg1 = document.getElementById('mediaBg1');
    var bg2 = document.getElementById('mediaBg2');
    if (bg1 && s.bg1) bg1.value = s.bg1;
    if (bg2 && s.bg2) bg2.value = s.bg2;
    root.querySelectorAll('[data-palette]').forEach(function (b) {
      var active = b.getAttribute('data-palette') === s.palette;
      b.style.outline = active ? '2px solid #fff' : 'none';
      b.style.outlineOffset = '2px';
    });
    var colors = document.getElementById('mediaBgColors');
    var imgWrap = document.getElementById('mediaBgImageWrap');
    if (colors) colors.classList.toggle('hidden', s.bgType === 'image');
    if (imgWrap) imgWrap.classList.toggle('hidden', s.bgType !== 'image');
  }

  function bindMedia(root, hub) {
    function update(persist) {
      if (!mediaCanvas) mediaCanvas = document.getElementById('mediaCanvas');
      drawMedia(hub);
      if (persist) {
        try { localStorage.setItem('ee_media_settings_v1', JSON.stringify(mediaSettings)); } catch (e) {}
      }
    }

    function readControls() {
      var s = mediaSettings;
      s.format = val('mediaFormat') || 'post';
      s.title = val('mediaTitle');
      s.subtitle = val('mediaSubtitle');
      s.footer = val('mediaFooter');
      s.bgType = val('mediaBgType') || 'gradient';
      s.eventCount = Math.max(1, Math.min(6, parseInt(val('mediaEventCount'), 10) || 3));
      s.showEvents = checked('mediaShowEvents');
      s.showBirthdays = checked('mediaShowBirthdays');
      var bg1 = document.getElementById('mediaBg1');
      var bg2 = document.getElementById('mediaBg2');
      if (bg1 && bg1.value) s.bg1 = bg1.value;
      if (bg2 && bg2.value) s.bg2 = bg2.value;
    }

    function val(id) { var e = document.getElementById(id); return e ? e.value : ''; }
    function checked(id) { var e = document.getElementById(id); return e ? e.checked : false; }

    root.addEventListener('input', function (e) {
      if (!e.target.closest('#mediaRoot')) return;
      readControls();
      update(false);
    });
    root.addEventListener('change', function (e) {
      if (!e.target.closest('#mediaRoot')) return;
      readControls();
      update(false);
    });

    root.addEventListener('click', function (e) {
      var palBtn = e.target.closest('[data-palette]');
      if (palBtn) {
        mediaSettings.palette = palBtn.getAttribute('data-palette');
        syncMediaControls(root);
        update(true);
        return;
      }
      if (e.target.closest('#mediaDownloadBtn')) {
        downloadPng(hub);
        return;
      }
      if (e.target.closest('#mediaCaptionBtn')) {
        copyCaption(hub);
        return;
      }
      if (e.target.closest('#mediaSaveBtn')) {
        readControls();
        try { localStorage.setItem('ee_media_settings_v1', JSON.stringify(mediaSettings)); } catch (err) {}
        hub.actions.saveMediaSettings(Object.assign({}, mediaSettings));
        hub.actions.toast('Шаблон постера сохранён');
        return;
      }
    });

    var fileInput = document.getElementById('mediaBgImageFile');
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var f = this.files && this.files[0];
        if (!f) return;
        compressImage(f, 1600, 0.82).then(function (dataUrl) {
          mediaSettings.image = dataUrl;
          update(true);
          hub.actions.toast('Фон загружен');
        }).catch(function () {
          hub.actions.toast('Не удалось прочитать изображение', 'error');
        });
      });
    }

    var urlInput = document.getElementById('mediaBgImageUrl');
    if (urlInput) {
      urlInput.addEventListener('change', function () {
        mediaSettings.image = this.value.trim();
        update(true);
      });
    }
  }

  function compressImage(file, maxSide, quality) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = reject;
      reader.onload = function () {
        var img = new Image();
        img.onerror = reject;
        img.onload = function () {
          var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          var w = Math.round(img.width * scale);
          var h = Math.round(img.height * scale);
          var c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          try { resolve(c.toDataURL('image/jpeg', quality)); }
          catch (e) { resolve(reader.result); }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- Поиск данных для постера ---------- */

  function upcomingEvents(state, limit) {
    var today = todayStr();
    return state.events
      .filter(function (ev) {
        var end = ev.endDate && ev.endDate >= ev.startDate ? ev.endDate : ev.startDate;
        return end >= today;
      })
      .sort(function (a, b) { return String(a.startDate).localeCompare(String(b.startDate)); })
      .slice(0, limit);
  }

  function upcomingBirthdays(state, limit) {
    var now = new Date();
    return (state.birthdays || [])
      .map(function (b) {
        var m = Math.min(12, Math.max(1, parseInt(b.month, 10) || 1));
        var d = Math.min(31, Math.max(1, parseInt(b.day, 10) || 1));
        var next = new Date(now.getFullYear(), m - 1, Math.min(d, new Date(now.getFullYear(), m, 0).getDate()));
        if (next < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
          next = new Date(now.getFullYear() + 1, m - 1, Math.min(d, new Date(now.getFullYear() + 1, m, 0).getDate()));
        }
        return { name: b.name, date: next };
      })
      .sort(function (a, b) { return a.date - b.date; })
      .slice(0, limit);
  }

  /* ---------- Отрисовка постера на canvas ---------- */

  function drawMedia(hub) {
    var canvas = document.getElementById('mediaCanvas');
    if (!canvas) return;
    mediaCanvas = canvas;
    var s = mediaSettings || DEFAULT_SETTINGS;
    var fmt = FORMATS[s.format] || FORMATS.post;
    var pal = PALETTES[s.palette] || PALETTES.crimson;

    var W = fmt.w, H = fmt.h;
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    var sizeLabel = document.getElementById('mediaSizeLabel');
    if (sizeLabel) sizeLabel.textContent = W + ' × ' + H + ' px';

    var img = null;
    var pending = false;
    if (s.bgType === 'image' && s.image) {
      img = new Image();
      img.crossOrigin = 'anonymous';
      pending = true;
      img.onload = function () { paintBackground(ctx, W, H, pal, s, img); paintContent(ctx, W, H, pal, s, hub); pending = false; };
      img.onerror = function () { paintBackground(ctx, W, H, pal, s, null); paintContent(ctx, W, H, pal, s, hub); pending = false; };
      img.src = s.image;
    }

    paintBackground(ctx, W, H, pal, s, img);
    paintContent(ctx, W, H, pal, s, hub);
  }

  function paintBackground(ctx, W, H, pal, s, img) {
    ctx.clearRect(0, 0, W, H);

    if (s.bgType === 'image' && img) {
      var scale = Math.max(W / img.width, H / img.height);
      var dw = img.width * scale, dh = img.height * scale;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      var ov = ctx.createLinearGradient(0, 0, 0, H);
      ov.addColorStop(0, 'rgba(6,6,10,0.72)');
      ov.addColorStop(0.55, 'rgba(6,6,10,0.82)');
      ov.addColorStop(1, 'rgba(6,6,10,0.95)');
      ctx.fillStyle = ov;
      ctx.fillRect(0, 0, W, H);
      return;
    }

    if (s.bgType === 'solid') {
      ctx.fillStyle = s.bg1 || pal.bg1;
      ctx.fillRect(0, 0, W, H);
    } else {
      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, s.bg1 || pal.bg1);
      g.addColorStop(1, s.bg2 || pal.bg2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // Мягкое свечение акцента
    var glow = ctx.createRadialGradient(W * 0.82, H * 0.06, 0, W * 0.82, H * 0.06, Math.max(W, H) * 0.7);
    glow.addColorStop(0, hexA(pal.accent, 0.22));
    glow.addColorStop(1, hexA(pal.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Диагональная подсветка снизу
    var g2 = ctx.createLinearGradient(0, H, W, H * 0.35);
    g2.addColorStop(0, hexA(pal.accent, 0.10));
    g2.addColorStop(1, hexA(pal.accent, 0));
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
  }

  function paintContent(ctx, W, H, pal, s, hub) {
    var state = hub.state;
    // Для вертикальных форматов (сторис) типографика крупнее относительно ширины
    var aspect = H / W;
    var u = Math.min(W, H) * (aspect > 1.45 ? 1.3 : 1);
    var padX = Math.round(W * 0.065);
    var padY = Math.round(H * (aspect > 1.45 ? 0.05 : 0.055));

    ctx.textBaseline = 'alphabetic';

    // ---- Верхняя строка: бренд + тип
    var brandSize = Math.round(aspect > 1.45 ? W * 0.032 : Math.min(W * 0.019, H * 0.042));
    ctx.font = '800 ' + brandSize + 'px Inter, system-ui, sans-serif';
    ctx.fillStyle = pal.text;
    ctx.textAlign = 'left';
    var brandText = 'ECLIPSE ENFORCES';
    ctx.fillText(brandText, padX, padY + brandSize);

    var tagW = ctx.measureText(brandText).width;
    var tagSize = Math.round(brandSize * 0.62);
    ctx.font = '700 ' + tagSize + 'px Inter, system-ui, sans-serif';
    var tag = 'ORG HUB';
    var tagPad = Math.round(tagSize * 0.7);
    var tagTextW = ctx.measureText(tag).width;
    var tagX = padX + tagW + Math.round(brandSize * 0.8);
    var tagY = padY + brandSize - tagSize;
    roundRect(ctx, tagX, tagY - tagSize * 0.95, tagTextW + tagPad * 2, tagSize * 1.75, tagSize * 0.5);
    ctx.fillStyle = pal.chip;
    ctx.fill();
    ctx.strokeStyle = pal.chipBorder;
    ctx.lineWidth = Math.max(1, Math.round(u * 0.0012));
    ctx.stroke();
    ctx.fillStyle = pal.accentSoft;
    ctx.fillText(tag, tagX + tagPad, padY + brandSize - tagSize * 0.12);

    // акцентная линия под шапкой
    var lineY = padY + brandSize * 2.1;
    var lineGrad = ctx.createLinearGradient(padX, 0, W - padX, 0);
    lineGrad.addColorStop(0, hexA(pal.accent, 0.85));
    lineGrad.addColorStop(1, hexA(pal.accent, 0));
    ctx.fillStyle = lineGrad;
    ctx.fillRect(padX, lineY, W - padX * 2, Math.max(2, Math.round(u * 0.003)));

    // ---- Заголовок
    var isBanner = aspect < 0.7;
    var titleSize = Math.round(aspect > 1.45 ? W * 0.105 : (isBanner ? W * 0.042 : Math.min(W * 0.072, H * 0.1)));
    var titleY = lineY + titleSize * 1.15;
    ctx.fillStyle = pal.text;
    ctx.font = '900 ' + titleSize + 'px Inter, system-ui, sans-serif';
    var title = s.title || DEFAULT_SETTINGS.title;
    var titleLines = wrapText(ctx, title, W - padX * 2, 2);
    titleLines.forEach(function (line, i) {
      ctx.fillText(line, padX, titleY + i * titleSize * 1.08);
    });

    // ---- Подзаголовок
    var subSize = Math.round(aspect > 1.45 ? W * 0.042 : (isBanner ? W * 0.019 : Math.min(W * 0.028, H * 0.045)));
    ctx.font = '500 ' + subSize + 'px Inter, system-ui, sans-serif';
    ctx.fillStyle = pal.muted;
    var subY = titleY + (titleLines.length - 1) * titleSize * 1.08 + subSize * 1.7;
    if (s.subtitle) {
      var subLines = wrapText(ctx, s.subtitle, W - padX * 2, 2);
      subLines.forEach(function (line, i) {
        ctx.fillText(line, padX, subY + i * subSize * 1.35);
      });
      subY += (subLines.length - 1) * subSize * 1.35;
    }

    // ---- Список матчей
    var listTop = subY + subSize * 1.9;
    var footerSize = Math.round(Math.min(W * 0.022, H * 0.035));
    var footerY = H - padY;
    var availableH = footerY - footerSize * 2 - listTop;

    var showEvents = s.showEvents !== false;
    var count = Math.max(1, Math.min(6, parseInt(s.eventCount, 10) || 3));
    var events = showEvents ? upcomingEvents(state, count) : [];

    var bdays = s.showBirthdays ? upcomingBirthdays(state, 3) : [];
    var usedRows = 0;

    if (events.length) {
      if (aspect < 0.45) {
        // Баннер (1500×500): карточки в три колонки
        var cols = Math.min(events.length, 3);
        var gapX = Math.round(W * 0.018);
        var totalW = W - padX * 2;
        var cardW = (totalW - gapX * (cols - 1)) / cols;
        var cardH = Math.min(availableH * 0.96, Math.round(H * 0.46));
        events.slice(0, cols).forEach(function (ev, i) {
          drawWideCard(ctx, pal, ev, padX + i * (cardW + gapX), listTop + Math.round(availableH * 0.02), cardW, cardH);
        });
        usedRows = listTop + Math.round(availableH * 0.02) + cardH;
      } else {
        // Компактные ряды: высота ограничена и по ширине карточки, чтобы текст не обрезался
        var cardW2 = W - padX * 2;
        var maxRowH = Math.round(Math.min(u * (aspect > 1.45 ? 0.2 : 0.16), cardW2 / 4.2));
        var rowH = Math.min(availableH * (aspect > 1.45 ? 0.9 : 0.72) / Math.max(events.length, 1), maxRowH);
        rowH = Math.max(rowH, Math.round(u * 0.1));
        var gap = Math.round(rowH * (aspect > 1.45 ? 0.26 : 0.2));
        var blockH = events.length * rowH + (events.length - 1) * gap;
        var startY = listTop + Math.max(0, (availableH - blockH) * 0.5);
        events.forEach(function (ev, i) {
          drawEventRow(ctx, W, pal, ev, padX, startY + i * (rowH + gap), rowH, u);
        });
        usedRows = startY + blockH;
      }
    } else if (!bdays.length && showEvents) {
      var emptySize = Math.round(Math.min(W * 0.03, H * 0.045));
      ctx.font = '600 ' + emptySize + 'px Inter, system-ui, sans-serif';
      ctx.fillStyle = pal.muted;
      ctx.fillText('Расписание уточняется', padX, listTop + emptySize);
      usedRows = listTop + emptySize;
    }

    if (bdays.length) {
      var bTop = usedRows ? (usedRows + Math.round(u * 0.055)) : listTop;
      var bSize = Math.round(Math.min(W * 0.026, H * 0.04));
      ctx.font = '700 ' + bSize + 'px Inter, system-ui, sans-serif';
      ctx.fillStyle = pal.accentSoft;
      ctx.fillText('ДНИ РОЖДЕНИЯ', padX, bTop);
      var line = bdays.map(function (b) {
        return b.name + ' — ' + b.date.getDate() + ' ' + MONTHS_GEN[b.date.getMonth()];
      }).join('   ·   ');
      ctx.font = '500 ' + Math.round(bSize * 0.9) + 'px Inter, system-ui, sans-serif';
      ctx.fillStyle = pal.text;
      ctx.fillText(truncate(ctx, line, W - padX * 2), padX, bTop + bSize * 1.7);
    }

    // ---- Футер
    if (s.footer) {
      ctx.font = '700 ' + footerSize + 'px Inter, system-ui, sans-serif';
      ctx.fillStyle = pal.accentSoft;
      ctx.textAlign = 'left';
      ctx.fillText(s.footer, padX, footerY);
    }

    var dateLabel = MONTHS[state.month] + ' ' + state.year;
    ctx.font = '600 ' + footerSize + 'px Inter, system-ui, sans-serif';
    ctx.fillStyle = pal.muted;
    ctx.textAlign = 'right';
    ctx.fillText(dateLabel, W - padX, footerY);
    ctx.textAlign = 'left';
  }

  function drawEventRow(ctx, W, pal, ev, x, y, h, u) {
    var padR = Math.round(W * 0.065);
    var w = W - x - padR;
    var r = Math.round(h * 0.22);
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.fill();
    ctx.strokeStyle = hexA(pal.accent, 0.35);
    ctx.lineWidth = Math.max(1, Math.round(u * 0.0014));
    ctx.stroke();

    // Дата-бейдж
    var d = parseDate(ev.startDate) || { d: 1, m: 1 };
    var badgeH = Math.round(h * 0.74);
    var badgeW = Math.round(badgeH * 1.18);
    var bx = x + Math.round(h * 0.15);
    var by = y + (h - badgeH) / 2;
    roundRect(ctx, bx, by, badgeW, badgeH, badgeH * 0.2);
    ctx.fillStyle = pal.accent;
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0b0b10';
    ctx.font = '900 ' + Math.round(badgeH * 0.46) + 'px Inter, system-ui, sans-serif';
    ctx.fillText(String(d.d), bx + badgeW / 2, by + badgeH * 0.54);
    ctx.font = '800 ' + Math.round(badgeH * 0.2) + 'px Inter, system-ui, sans-serif';
    ctx.fillText(MONTHS_GEN[d.m - 1].toUpperCase(), bx + badgeW / 2, by + badgeH * 0.85);
    ctx.textAlign = 'left';

    // Название
    var textX = bx + badgeW + Math.round(h * 0.2);
    var titleSz = Math.round(h * 0.26);
    ctx.fillStyle = pal.text;
    ctx.font = '800 ' + titleSz + 'px Inter, system-ui, sans-serif';
    var maxW = x + w - textX - Math.round(h * 0.14);
    ctx.fillText(truncate(ctx, ev.title || '', maxW), textX, y + h * 0.44);

    // Мета
    var metaSz = Math.round(h * 0.19);
    ctx.fillStyle = pal.muted;
    ctx.font = '600 ' + metaSz + 'px Inter, system-ui, sans-serif';
    var rosterLabel = ev.roster === 'academy' ? 'Eclipse Academy' : 'Eclipse Enforces';
    var meta = rosterLabel + (ev.time ? ' · ' + String(ev.time).replace('МСК', 'МСК') : '');
    ctx.fillText(truncate(ctx, meta, maxW), textX, y + h * 0.72);
  }

  function drawWideCard(ctx, pal, ev, x, y, w, h) {
    var r = Math.round(Math.min(w, h) * 0.12);
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = hexA(pal.accent, 0.4);
    ctx.lineWidth = Math.max(1, Math.round(w * 0.002));
    ctx.stroke();

    var d = parseDate(ev.startDate) || { d: 1, m: 1 };
    var padIn = Math.round(Math.min(w, h) * 0.09);
    // Бейдж даты ограничен и высотой, и шириной карточки, иначе текст некуда положить
    var badgeH = Math.round(Math.min(h * 0.52, w * 0.26));
    var badgeW = Math.round(badgeH * 1.24);
    var bx = x + padIn;
    var by = y + (h - badgeH) / 2;
    roundRect(ctx, bx, by, badgeW, badgeH, badgeH * 0.2);
    ctx.fillStyle = pal.accent;
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0b0b10';
    ctx.font = '900 ' + Math.round(badgeH * 0.46) + 'px Inter, system-ui, sans-serif';
    ctx.fillText(String(d.d), bx + badgeW / 2, by + badgeH * 0.54);
    ctx.font = '800 ' + Math.round(badgeH * 0.19) + 'px Inter, system-ui, sans-serif';
    ctx.fillText(MONTHS_GEN[d.m - 1].toUpperCase(), bx + badgeW / 2, by + badgeH * 0.84);
    ctx.textAlign = 'left';

    var tx = bx + badgeW + Math.round(padIn * 1.2);
    var maxW = x + w - tx - padIn;
    if (maxW < w * 0.2) {
      // Совсем тесно: переносим текст под бейдж
      tx = bx;
      maxW = x + w - bx - padIn;
    }
    var titleSz = Math.round(Math.min(h * 0.19, Math.max(w * 0.055, 12)));
    var metaSz = Math.round(titleSz * 0.68);

    // Шрифт заголовка выставляем ДО замера переносов: иначе wrapText меряет
    // мелким шрифтом бейджа и строка вылезает за карточку.
    ctx.font = '800 ' + titleSz + 'px Inter, system-ui, sans-serif';
    var titleLines = wrapText(ctx, ev.title || '', maxW, 2);
    var blockH = titleLines.length * titleSz * 1.16 + metaSz * 1.9;
    var titleY = y + (h - blockH) / 2 + titleSz;

    ctx.fillStyle = pal.text;
    titleLines.forEach(function (line, i) {
      ctx.fillText(line, tx, titleY + i * titleSz * 1.16);
    });

    ctx.font = '600 ' + metaSz + 'px Inter, system-ui, sans-serif';
    ctx.fillStyle = pal.muted;
    var rosterLabel = ev.roster === 'academy' ? 'Eclipse Academy' : 'Eclipse Enforces';
    var meta = rosterLabel + (ev.time ? ' · ' + ev.time : '');
    ctx.fillText(truncate(ctx, meta, maxW), tx, titleY + (titleLines.length - 1) * titleSz * 1.16 + metaSz * 1.5);
  }

  function roundRect(ctx, x, y, w, h, r) {    r = Math.max(0, Math.min(r, Math.min(w, h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapText(ctx, text, maxW, maxLines) {
    var words = String(text || '').split(/\s+/);
    var lines = [], line = '';
    var truncated = false;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = words[i];
        if (lines.length === maxLines) {
          truncated = true;
          break;
        }
      } else {
        line = test;
      }
    }
    if (line && lines.length < maxLines) {
      lines.push(line);
      truncated = i < words.length;
    }
    // Если текст не поместился целиком — показываем многоточие на последней
    // строке, чтобы не создавать впечатление полного названия.
    if (truncated && lines.length) {
      var last = lines[lines.length - 1];
      while (last.length > 1 && ctx.measureText(last + '…').width > maxW) {
        last = last.slice(0, -1);
      }
      lines[lines.length - 1] = last.replace(/[\s,·-]+$/, '') + '…';
    }
    return lines.length ? lines : [''];
  }

  function truncate(ctx, text, maxW) {
    var s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    var lo = 0, hi = s.length;
    while (lo < hi) {
      var mid = Math.ceil((lo + hi) / 2);
      if (ctx.measureText(s.slice(0, mid) + '…').width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return s.slice(0, lo) + '…';
  }

  function hexA(hex, a) {
    var h = String(hex || '#ef4444').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  /* ---------- Экспорт ---------- */

  function downloadPng(hub) {
    var canvas = document.getElementById('mediaCanvas');
    if (!canvas) return;
    canvas.toBlob(function (blob) {
      if (!blob) { hub.actions.toast('Не удалось сформировать PNG', 'error'); return; }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'ee-poster-' + todayStr() + '.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      hub.actions.toast('PNG скачан');
    }, 'image/png');
  }

  function copyCaption(hub) {
    var s = mediaSettings || DEFAULT_SETTINGS;
    var state = hub.state;
    var lines = [];
    lines.push((s.title || 'БЛИЖАЙШИЕ МАТЧИ'));
    if (s.subtitle) lines.push(s.subtitle);
    lines.push('');
    if (s.showEvents !== false) {
      upcomingEvents(state, Math.max(1, Math.min(6, parseInt(s.eventCount, 10) || 3))).forEach(function (ev) {
        var d = parseDate(ev.startDate) || { d: 1, m: 1 };
        var roster = ev.roster === 'academy' ? 'Eclipse Academy' : 'Eclipse Enforces';
        lines.push('• ' + d.d + ' ' + MONTHS_GEN[d.m - 1] + ' — ' + (ev.title || '') + (ev.time ? ' (' + ev.time + ')' : '') + ' · ' + roster);
      });
      lines.push('');
    }
    lines.push('#EclipseEnforces #киберспорт #каст');
    var text = lines.join('\n');

    var done = function () { hub.actions.toast('Подпись скопирована'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) {}
    document.body.removeChild(ta);
  }

  /* ==========================================================================
     Публичный интерфейс
     ========================================================================== */

  window.EEViews = {
    render: function (view, hub) {
      if (view === 'tasks') renderTasks(hub);
      else if (view === 'content') renderContent(hub);
      else if (view === 'finance') renderFinance(hub);
      else if (view === 'media') renderMedia(hub);
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    },
    invalidateMedia: function () { mediaMounted = false; mediaSettings = null; },
    palettes: PALETTES,
    formats: FORMATS
  };
})();
