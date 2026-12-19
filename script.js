'use strict';

/* PocketLedger — Fictional student data, client-side only.
   No login, no bank links, no database. All state stays in localStorage. */

const DEFAULT_BUDGET = 6000;
const KEYS = {
  expenses: 'pl:v4:expenses',
  budget: 'pl:v4:budget',
  theme: 'pl:v4:theme',
  name: 'pl:v4:name',
  snow: 'pl:v4:snow'
};

const CATS = {
  Food: {
    limit: 2200,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`
  },
  Travel: {
    limit: 1200,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="14" rx="2"/><path d="M4 11h16"/><path d="M8 17l-2 4"/><path d="M16 17l2 4"/><circle cx="8.5" cy="14" r=".75" fill="currentColor"/><circle cx="15.5" cy="14" r=".75" fill="currentColor"/></svg>`
  },
  Study: {
    limit: 1100,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`
  },
  Fun: {
    limit: 1500,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4"/><path d="M8 10v4"/><circle cx="15.5" cy="11" r=".75" fill="currentColor"/><circle cx="17.5" cy="13" r=".75" fill="currentColor"/></svg>`
  }
};

const SEED = [
  ['Bus pass', 450, 'Travel', 17],
  ['Mess top-up', 1100, 'Food', 16],
  ['Notebooks & pens', 160, 'Study', 15],
  ['Cricket jersey', 450, 'Fun', 13],
  ['Movie with friends', 280, 'Fun', 11],
  ['Game top-up', 400, 'Fun', 9],
  ['Lab manual', 250, 'Study', 9],
  ['Auto to college', 180, 'Travel', 8],
  ['Pizza night', 380, 'Food', 7],
  ['Metro recharge', 200, 'Travel', 6],
  ['Music subscription', 119, 'Fun', 5],
  ['Print-outs', 70, 'Study', 4],
  ['Cafe hangout', 390, 'Fun', 3],
  ['Maggi & snacks', 95, 'Food', 2],
  ['Canteen lunch', 120, 'Food', 1],
  ['Chai & samosa', 40, 'Food', 0]
];

const QUICK = [
  ['Chai', 20, 'Food'],
  ['Auto ride', 60, 'Travel'],
  ['Snack', 80, 'Food'],
  ['Print-outs', 10, 'Study'],
  ['Game pass', 49, 'Fun'],
  ['Notebook', 60, 'Study']
];

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');
const esc = (t) => String(t).replace(/[<>&"']/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[ch]));
const statusOf = (p) => (p < 60 ? 'ok' : p < 85 ? 'warn' : 'bad');

const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }
};

function todayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isoToTs(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0).getTime();
}

function makeSeedExpenses() {
  return SEED.map(([title, amount, cat, ago], i) => ({
    id: i + 1,
    title,
    amount,
    cat,
    date: Date.now() - ago * 864e5
  }));
}

let budget = DEFAULT_BUDGET;
let expenses = [];
let displayName = 'Vedant';
let filter = 'All';
let query = '';
let sortBy = 'newest';
let nextId = 1;
let lastAdded = null;
let lastDeleted = null;
let shownNum = 0;
let toastTimer = null;
let btnTimer = null;
let snowEnabled = true;

function loadState() {
  const savedBudget = Number(store.get(KEYS.budget));
  if (Number.isFinite(savedBudget) && savedBudget >= 1000 && savedBudget <= 100000) budget = savedBudget;

  const savedName = store.get(KEYS.name);
  if (savedName && savedName.trim()) displayName = savedName.trim();

  const savedSnow = store.get(KEYS.snow);
  snowEnabled = savedSnow === null ? true : savedSnow === '1';

  try {
    const raw = JSON.parse(store.get(KEYS.expenses));
    if (Array.isArray(raw) && raw.every((e) => e && CATS[e.cat] && Number(e.amount) > 0 && typeof e.title === 'string')) {
      expenses = raw;
    } else {
      expenses = makeSeedExpenses();
    }
  } catch {
    expenses = makeSeedExpenses();
  }
  nextId = Math.max(0, ...expenses.map((e) => e.id || 0)) + 1;
}

const saveExpenses = () => store.set(KEYS.expenses, JSON.stringify(expenses));
const catLimit = (cat) => Math.round((CATS[cat].limit * (budget / DEFAULT_BUDGET)) / 10) * 10;
const totalOf = (cat) => expenses.filter((e) => !cat || e.cat === cat).reduce((s, e) => s + e.amount, 0);

function daysLeftInMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
}

/* ---------- Static UI Scaffolding ---------- */
function buildStatic() {
  $('#cats').innerHTML = Object.entries(CATS)
    .map(
      ([c, v]) => `
    <article class="cat" data-cat="${c}" data-s="ok" role="button" tabindex="0" aria-label="Filter transactions by ${c}">
      <div class="cat-head">
        <span class="cat-title"><span class="tile">${v.icon}</span>${c}</span>
        <span class="badge"></span>
      </div>
      <div class="cat-amt"><span class="cs"></span><small class="cl"></small></div>
      <div class="bar" role="img" aria-label="${c} spending bar"><span class="fill"></span></div>
      <div class="cat-nums"><span class="left-txt"></span><span class="cnt-txt"></span></div>
    </article>`
    )
    .join('');

  $('#sideCats').innerHTML = Object.keys(CATS)
    .map((c) => `<button type="button" data-cat="${c}" style="--k:var(--${c})"><i></i><span>${c}</span><b class="sv"></b></button>`)
    .join('');

  $('#quick').innerHTML = QUICK.map(
    ([label, amt], i) => `<button type="button" class="q" data-i="${i}">${label}<b>₹${amt}</b></button>`
  ).join('');

  renderCatPicker();
  renderChips();
}

function renderCatPicker() {
  const current = $('#cat').value;
  $('#catPicker').innerHTML = Object.entries(CATS)
    .map(
      ([c, v]) =>
        `<button type="button" class="cat-opt" data-pick="${c}" role="radio" aria-checked="${c === current}">${v.icon}<span>${c}</span></button>`
    )
    .join('');
}

function renderChips() {
  const names = ['All', ...Object.keys(CATS)];
  $('#chips').innerHTML = names
    .map((c) => {
      const n = c === 'All' ? expenses.length : expenses.filter((e) => e.cat === c).length;
      return `<button type="button" class="chip" data-f="${c}" aria-pressed="${c === filter}">${c} <span class="chip-n">${n}</span></button>`;
    })
    .join('');
}

function applyGreeting() {
  const h = new Date().getHours();
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  $('#hello').textContent = `${part}, ${displayName}`;
  $('#av').textContent = displayName[0].toUpperCase();
  $('#meName').textContent = displayName;
  $('#today').textContent =
    new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) +
    ' · MIT AOE monthly pocket money';
}

/* ---------- Count-up Number Animation ---------- */
function countTo(el, to) {
  const from = shownNum;
  shownNum = to;
  if (reduce || Math.abs(from - to) < 1) {
    el.textContent = fmt(to);
    return;
  }
  const t0 = performance.now();
  (function step(t) {
    const p = Math.min((t - t0) / 560, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(Math.round(from + (to - from) * eased));
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}

/* ---------- Renders ---------- */
function renderSummary() {
  const spent = totalOf();
  const left = budget - spent;
  const pct = budget > 0 ? (spent / budget) * 100 : 0;
  const s = statusOf(pct);
  const days = daysLeftInMonth();
  const daily = left > 0 ? Math.floor(left / days) : 0;
  const avg = expenses.length ? Math.round(spent / expenses.length) : 0;

  $('#overview').dataset.s = s;
  $('#heroStatus').textContent = s === 'ok' ? 'On track' : s === 'warn' ? 'Watch spending' : 'Limit reached';
  $('#heroFill').style.width = Math.min(pct, 100).toFixed(1) + '%';
  $('#heroBar').setAttribute('aria-valuenow', String(Math.round(Math.min(pct, 100))));
  $('#ring').style.setProperty('--p', Math.min(pct, 100));
  $('#ring').setAttribute('aria-label', `${Math.round(pct)}% of monthly budget used`);

  countTo($('#left'), left);
  $('#leftLabel').textContent = left < 0 ? 'Over monthly budget by' : 'Left to spend this month';
  $('#mood').textContent =
    pct < 60
      ? 'Healthy pace — plenty of room left for the rest of the month.'
      : pct < 85
      ? 'Getting closer to your limit — keep an eye on small daily snacks.'
      : pct <= 100
      ? 'Nearly used up — stick to college essentials until next month.'
      : 'Over budget — pause extras or adjust your monthly limit.';

  $('#spent').textContent = fmt(spent);
  $('#budget').textContent = fmt(budget);
  $('#used').textContent = Math.round(pct) + '%';
  $('#perDay').textContent = fmt(daily);
  $('#perDayNote').textContent = left > 0 ? 'safe daily spend' : 'pause extras';
  $('#daysLeft').textContent = days;
  $('#count').textContent = expenses.length;
  $('#avgSpend').textContent = fmt(avg);
  $('#safeToday').textContent = fmt(daily);
  $('#safeNote').textContent = left > 0 ? `${days} days remaining` : 'Budget exceeded';

  renderAllocationBar(spent);
}

function renderAllocationBar(spent) {
  const denom = Math.max(budget, spent, 1);
  const leftVal = Math.max(0, budget - spent);

  const slices = Object.keys(CATS).map((c) => {
    const val = totalOf(c);
    return { name: c, val, pct: (val / denom) * 100, share: budget > 0 ? Math.round((val / budget) * 100) : 0 };
  });

  const leftPct = (leftVal / denom) * 100;
  const leftShare = budget > 0 ? Math.round((leftVal / budget) * 100) : 0;

  $('#allocBar').innerHTML =
    slices
      .filter((s) => s.pct > 0.35)
      .map(
        (s) =>
          `<div class="alloc-slice alloc-slice--${s.name}" style="width:${s.pct.toFixed(2)}%" data-seg="${s.name}" data-val="${fmt(s.val)}" data-share="${s.share}%"></div>`
      )
      .join('') +
    (leftPct > 0.35
      ? `<div class="alloc-slice alloc-slice--Left" style="width:${leftPct.toFixed(2)}%" data-seg="Remaining" data-val="${fmt(leftVal)}" data-share="${leftShare}%"></div>`
      : '');

  $('#allocLegend').innerHTML =
    slices
      .map(
        (s) =>
          `<button type="button" class="alloc-item" data-seg-filter="${s.name}"><i class="alloc-dot" style="background:var(--${s.name})"></i>${s.name} <strong>${fmt(s.val)}</strong></button>`
      )
      .join('') +
    `<span class="alloc-item"><i class="alloc-dot" style="background:var(--brand-soft);border:1px solid var(--brand)"></i>Left <strong>${fmt(leftVal)}</strong></span>`;
}

function renderCats() {
  $$('.cat').forEach((el) => {
    const c = el.dataset.cat;
    const lim = catLimit(c);
    const sp = totalOf(c);
    const cnt = expenses.filter((e) => e.cat === c).length;
    const pct = lim > 0 ? (sp / lim) * 100 : 0;

    el.dataset.s = statusOf(pct);
    el.querySelector('.fill').style.width = Math.min(pct, 100).toFixed(1) + '%';
    el.querySelector('.badge').textContent = pct > 100 ? 'Over limit' : Math.round(pct) + '%';
    el.querySelector('.cs').textContent = fmt(sp);
    el.querySelector('.cl').textContent = `of ${fmt(lim)}`;
    el.querySelector('.left-txt').textContent = sp > lim ? `${fmt(sp - lim)} over` : `${fmt(lim - sp)} left`;
    el.querySelector('.cnt-txt').textContent = `${cnt} ${cnt === 1 ? 'item' : 'items'}`;
  });

  $$('.sv').forEach((b) => {
    b.textContent = fmt(totalOf(b.parentNode.dataset.cat));
  });
}

function formatDay(ts) {
  const n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / 864e5);
  if (n === 0) return 'Today';
  if (n === 1) return 'Yesterday';
  return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function renderList() {
  $$('.cat, .side-cats button').forEach((c) => c.classList.toggle('on', c.dataset.cat === filter));
  renderChips();

  const q = query.toLowerCase();
  const rows = expenses
    .filter((e) => (filter === 'All' || e.cat === filter) && (e.title.toLowerCase().includes(q) || e.cat.toLowerCase().includes(q)))
    .sort((a, b) => (sortBy === 'highest' ? b.amount - a.amount || b.date - a.date : b.date - a.date || b.id - a.id));

  const sum = rows.reduce((s, e) => s + e.amount, 0);
  $('#shown').textContent = `Showing ${rows.length} of ${expenses.length} expenses · ${fmt(sum)} total`;

  if (!rows.length) {
    $('#list').innerHTML = `<li class="empty"><span>No expenses match your filter.</span><button type="button" class="empty-btn" id="clearFilterBtn">Clear filters</button></li>`;
    return;
  }

  $('#list').innerHTML = rows
    .map(
      (e, i) => `
    <li class="row${e.id === lastAdded ? ' new' : ''}" style="--i:${Math.min(i, 10)};--k:var(--${e.cat});--kbg:var(--${e.cat}-bg)">
      <span class="ico">${CATS[e.cat].icon}</span>
      <div><b>${esc(e.title)}</b><small class="m">${e.cat} · ${formatDay(e.date)}</small></div>
      <span class="pill">${e.cat}</span>
      <span class="dt">${formatDay(e.date)}</span>
      <span class="amt">${fmt(e.amount)}</span>
      <button type="button" class="del-btn" data-del="${e.id}" aria-label="Delete ${esc(e.title)}" title="Delete expense">×</button>
    </li>`
    )
    .join('');
}

function updatePreview() {
  const amt = Number($('#amount').value);
  const cat = $('#cat').value;
  const p = $('#preview');
  const dot = $('#previewDot');
  const txt = $('#previewText');

  if (!Number.isFinite(amt) || amt <= 0) {
    p.className = 'preview';
    dot.className = 'dot';
    txt.textContent = 'Enter an amount to preview its effect on your limit.';
    return;
  }

  const lim = catLimit(cat);
  const nextPct = lim > 0 ? ((totalOf(cat) + amt) / lim) * 100 : 0;
  const nextRem = budget - (totalOf() + amt);
  const st = statusOf(nextPct);

  p.className = `preview ${st}`;
  dot.className = `dot ${st}`;
  txt.textContent = `After adding ${fmt(amt)}: ${cat} reaches ${Math.round(nextPct)}% · ${
    nextRem >= 0 ? `${fmt(nextRem)} left overall` : `${fmt(Math.abs(nextRem))} over budget`
  }`;
}

function renderAll() {
  renderSummary();
  renderCats();
  renderList();
  updatePreview();
}

/* ---------- Validation & Feedback ---------- */
function flagField(input, msg) {
  const errEl = input.closest('.field')?.querySelector('.err');
  if (errEl) errEl.textContent = msg;
  input.classList.remove('invalid');
  void input.offsetWidth;
  if (msg) {
    input.classList.add('invalid');
    input.setAttribute('aria-invalid', 'true');
  } else {
    input.removeAttribute('aria-invalid');
  }
  return !msg;
}

function toast(msg, s = 'ok', allowUndo = false) {
  const t = $('#toast');
  const bar = $('#toastBar');
  const duration = allowUndo ? 5000 : 3000;

  $('#toastMsg').textContent = msg;
  $('#toastUndo').hidden = !allowUndo;
  t.className = `toast show ${s}`;

  bar.classList.remove('run');
  bar.style.animationDuration = `${duration}ms`;
  void bar.offsetWidth;
  bar.classList.add('run');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.remove('show');
    lastDeleted = null;
  }, duration);
}

function addExpense(title, amount, cat, isoDate) {
  amount = Math.round(amount);
  const ts = isoDate ? isoToTs(isoDate) : Date.now();
  const id = nextId++;

  expenses.push({ id, title, amount, cat, date: ts });
  saveExpenses();

  lastAdded = id;
  filter = 'All';
  query = '';
  $('#search').value = '';

  const beforeStatus = $('#overview').dataset.s;
  renderAll();

  const card = document.querySelector(`.cat[data-cat="${cat}"]`);
  const over = totalOf(cat) > catLimit(cat);
  if (card) {
    card.classList.remove('pulse');
    void card.offsetWidth;
    card.classList.add('pulse');
  }
  if (over || $('#overview').dataset.s !== beforeStatus) {
    const hero = $('#overview');
    hero.classList.remove('alert');
    void hero.offsetWidth;
    hero.classList.add('alert');
  }

  const btn = $('#addBtn');
  btn.classList.add('is-success');
  btn.textContent = 'Added ✓';
  clearTimeout(btnTimer);
  btnTimer = setTimeout(() => {
    btn.classList.remove('is-success');
    btn.textContent = 'Add expense';
  }, 1100);

  toast(`${fmt(amount)} added to ${cat}` + (over ? ` · ${cat} is over its limit` : ''), card ? card.dataset.s : 'ok');
}

/* ---------- Events ---------- */
function wireEvents() {
  // Category picker tiles in form
  $('#catPicker').addEventListener('click', (e) => {
    const b = e.target.closest('.cat-opt');
    if (!b) return;
    $('#cat').value = b.dataset.pick;
    renderCatPicker();
    updatePreview();
  });

  $('#amount').addEventListener('input', updatePreview);

  // Add expense submit
  $('#form').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = $('#title').value.trim();
    const amount = Number($('#amount').value);
    const cat = $('#cat').value;
    const dateVal = $('#date').value || todayISO();

    const a = flagField($('#title'), title ? '' : 'Enter what you bought.');
    const b = flagField($('#amount'), amount > 0 && amount <= 100000 ? '' : 'Enter ₹1 to ₹1,00,000.');
    if (!(a && b)) return;

    addExpense(title, amount, cat, dateVal);
    $('#title').value = '';
    $('#amount').value = '';
    $('#date').value = todayISO();
    updatePreview();
    $('#title').focus();
  });

  // Quick add chips
  $('#quick').addEventListener('click', (e) => {
    const b = e.target.closest('.q');
    if (!b) return;
    const [t, a, c] = QUICK[b.dataset.i];
    addExpense(t, a, c, todayISO());
  });

  // Filter picking
  const pickFilter = (cat) => {
    filter = filter === cat && cat !== 'All' ? 'All' : cat;
    lastAdded = null;
    renderList();
  };

  $('#cats').addEventListener('click', (e) => {
    const el = e.target.closest('.cat');
    if (el) {
      pickFilter(el.dataset.cat);
      $('#transactions').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    }
  });

  $('#cats').addEventListener('keydown', (e) => {
    const el = e.target.closest('.cat');
    if (el && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      pickFilter(el.dataset.cat);
    }
  });

  $('#sideCats').addEventListener('click', (e) => {
    const el = e.target.closest('button');
    if (el) {
      pickFilter(el.dataset.cat);
      $('#transactions').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  });

  $('#chips').addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (b) {
      filter = b.dataset.f;
      lastAdded = null;
      renderList();
    }
  });

  // Allocation bar hover + click
  $('#allocBar').addEventListener('mouseover', (e) => {
    const sl = e.target.closest('[data-seg]');
    if (sl) $('#allocHover').textContent = `${sl.dataset.seg}: ${sl.dataset.val} (${sl.dataset.share})`;
  });
  $('#allocBar').addEventListener('mouseleave', () => {
    $('#allocHover').textContent = 'Hover a segment to inspect · click to filter';
  });
  $('#allocBar').addEventListener('click', (e) => {
    const sl = e.target.closest('[data-seg]');
    if (sl && sl.dataset.seg !== 'Remaining') pickFilter(sl.dataset.seg);
  });
  $('#allocLegend').addEventListener('click', (e) => {
    const b = e.target.closest('[data-seg-filter]');
    if (b) pickFilter(b.dataset.segFilter);
  });

  // Search, sort, delete, clear filter
  $('#search').addEventListener('input', (e) => {
    query = e.target.value.trim();
    renderList();
  });

  $('#sortBtn').addEventListener('click', () => {
    sortBy = sortBy === 'newest' ? 'highest' : 'newest';
    $('#sortLabel').textContent = sortBy === 'newest' ? 'Newest' : 'Highest';
    renderList();
  });

  $('#list').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (del) {
      const id = Number(del.dataset.del);
      const idx = expenses.findIndex((x) => x.id === id);
      if (idx === -1) return;
      const [removed] = expenses.splice(idx, 1);
      lastDeleted = { item: removed, idx };
      saveExpenses();
      renderAll();
      toast(`Removed "${removed.title}" (${fmt(removed.amount)})`, 'warn', true);
      return;
    }
    if (e.target.closest('#clearFilterBtn')) {
      filter = 'All';
      query = '';
      $('#search').value = '';
      renderList();
    }
  });

  $('#toastUndo').addEventListener('click', () => {
    if (!lastDeleted) return;
    expenses.splice(Math.min(lastDeleted.idx, expenses.length), 0, lastDeleted.item);
    lastAdded = lastDeleted.item.id;
    saveExpenses();
    lastDeleted = null;
    renderAll();
    toast('Expense restored', 'ok');
  });

  // Editable monthly budget
  $('#editBudgetBtn').addEventListener('click', () => {
    const form = $('#budgetForm');
    form.hidden = !form.hidden;
    if (!form.hidden) {
      $('#budgetInput').value = budget;
      $('#budgetInput').focus();
      $('#budgetInput').select();
    }
  });

  $('#cancelBudgetBtn').addEventListener('click', () => {
    $('#budgetForm').hidden = true;
  });

  $('#budgetForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = Number($('#budgetInput').value);
    if (!Number.isFinite(val) || val < 1000 || val > 100000) {
      toast('Enter a monthly budget between ₹1,000 and ₹1,00,000', 'warn');
      return;
    }
    budget = Math.round(val);
    store.set(KEYS.budget, String(budget));
    $('#budgetForm').hidden = true;
    renderAll();
    toast(`Budget updated to ${fmt(budget)} (category limits scaled)`, 'ok');
  });

  // Display name editor (no login/password)
  $('#editNameBtn').addEventListener('click', () => {
    const next = prompt('Update your display name for this browser:', displayName);
    if (!next || !next.trim()) return;
    displayName = next.trim().slice(0, 24);
    store.set(KEYS.name, displayName);
    applyGreeting();
    toast(`Welcome, ${displayName}!`, 'ok');
  });

  // Reset demo data
  $('#resetBtn').addEventListener('click', () => {
    budget = DEFAULT_BUDGET;
    expenses = makeSeedExpenses();
    nextId = Math.max(0, ...expenses.map((e) => e.id)) + 1;
    filter = 'All';
    query = '';
    sortBy = 'newest';
    lastDeleted = null;
    $('#search').value = '';
    $('#sortLabel').textContent = 'Newest';
    $('#budgetForm').hidden = true;
    store.set(KEYS.budget, String(budget));
    saveExpenses();
    renderAll();
    toast('Demo expenses & ₹6,000 budget restored', 'ok');
  });

  // Theme toggle (light evergreen default, optional calm pine dark mode)
  const applyTheme = (t) => {
    document.documentElement.dataset.theme = t;
    store.set(KEYS.theme, t);
  };
  $('#themeToggle').addEventListener('click', () => {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });

  // Snow toggle
  $('#snowToggle').addEventListener('click', () => {
    snowEnabled = !snowEnabled;
    store.set(KEYS.snow, snowEnabled ? '1' : '0');
    syncSnowUI();
  });

  // Jump shortcut (N)
  const focusAdd = () => {
    $('#add').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    $('#title').focus({ preventScroll: true });
  };
  $('#jump').addEventListener('click', focusAdd);
  addEventListener('keydown', (e) => {
    if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) {
      e.preventDefault();
      focusAdd();
    }
  });

  // Sidebar active link highlight
  $$('#nav a').forEach((a) =>
    a.addEventListener('click', () => {
      $$('#nav a').forEach((x) => x.classList.toggle('on', x === a));
    })
  );
}

/* ---------- Gentle Seasonal Christmas Snowfall (Canvas, toggleable) ---------- */
const snowCanvas = $('#snowCanvas');
const ctx = snowCanvas.getContext('2d');
let flakes = [];
let snowRAF = null;

function resizeSnow() {
  snowCanvas.width = window.innerWidth;
  snowCanvas.height = window.innerHeight;
}

function initFlakes() {
  const count = Math.min(48, Math.max(22, Math.floor(window.innerWidth / 34)));
  flakes = Array.from({ length: count }, () => ({
    x: Math.random() * snowCanvas.width,
    y: Math.random() * snowCanvas.height,
    r: 1.8 + Math.random() * 3.1,
    speed: 0.35 + Math.random() * 0.65,
    drift: (Math.random() - 0.5) * 0.45,
    phase: Math.random() * Math.PI * 2,
    isStar: Math.random() > 0.68
  }));
}

function drawFlake(f, color, stroke) {
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.isStar) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const angle = (Math.PI / 3) * i;
      ctx.moveTo(Math.cos(angle) * -f.r * 1.35, Math.sin(angle) * -f.r * 1.35);
      ctx.lineTo(Math.cos(angle) * f.r * 1.35, Math.sin(angle) * f.r * 1.35);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function tickSnow() {
  if (!snowEnabled || reduce) return;
  const styles = getComputedStyle(document.documentElement);
  const color = styles.getPropertyValue('--snow-color').trim() || 'rgba(208,226,219,0.85)';
  const stroke = styles.getPropertyValue('--snow-stroke').trim() || 'rgba(164,194,182,0.5)';

  ctx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
  for (const f of flakes) {
    f.phase += 0.012;
    f.y += f.speed;
    f.x += f.drift + Math.sin(f.phase) * 0.32;
    if (f.y > snowCanvas.height + 10) {
      f.y = -10;
      f.x = Math.random() * snowCanvas.width;
    }
    if (f.x > snowCanvas.width + 10) f.x = -10;
    if (f.x < -10) f.x = snowCanvas.width + 10;
    drawFlake(f, color, stroke);
  }
  snowRAF = requestAnimationFrame(tickSnow);
}

function syncSnowUI() {
  const active = snowEnabled && !reduce;
  $('#snowToggle').setAttribute('aria-pressed', String(active));
  $('#snowLabel').textContent = active ? 'Snow on' : 'Snow off';
  snowCanvas.classList.toggle('is-off', !active);
  if (active) {
    if (!snowRAF) snowRAF = requestAnimationFrame(tickSnow);
  } else if (snowRAF) {
    cancelAnimationFrame(snowRAF);
    snowRAF = null;
    ctx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
  }
}

/* ---------- Boot ---------- */
function boot() {
  loadState();
  const savedTheme = store.get(KEYS.theme);
  document.documentElement.dataset.theme = savedTheme === 'dark' ? 'dark' : 'light';

  $('#date').value = todayISO();
  applyGreeting();
  buildStatic();
  wireEvents();
  renderAll();

  resizeSnow();
  initFlakes();
  window.addEventListener('resize', () => {
    resizeSnow();
    initFlakes();
  });
  syncSnowUI();
}

boot();
