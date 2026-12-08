import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SB_URL = 'https://xiosgjflznjnqaspqjkm.supabase.co';
const SB_KEY = 'sb_publishable_KFKdEFnZhpyT2QUzfpt4cQ_DOYKLMgU';
const sb = createClient(SB_URL, SB_KEY);
const MEDIA_BASE = SB_URL + '/storage/v1/object/public/shahin-media/';
const MEDIA_MAP = {};
async function loadMediaMap(){ try { const r = await fetch(SB_URL + '/storage/v1/object/list/shahin-media', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify({ prefix: '', limit: 300 }) }); const j = await r.json(); (Array.isArray(j) ? j : []).forEach((o) => { const k = String(o.name || '').replace(/^\d+-/, ''); if (k) MEDIA_MAP[k] = o.name; }); } catch (e) {} }
const media = (p) => { if (!p) return p; if (/^https?:|^data:|^blob:/.test(p)) return p; const rel = String(p).replace(/^\.?\//, ''); const base = rel.split('/').pop(); const real = MEDIA_MAP[base] || MEDIA_MAP[rel] || rel; return MEDIA_BASE + real; };
const DOMAIN = '@shahin.local';
const CREDIT = '<div class="credit">Designed by Dr. Bahrawy</div>';

const S = {
  me: null, items: [], cart: [], page: 'home', q: '', iq: '', cat: 'all', newOrders: 0,
  today: null, orders: null, orderLines: [], staff: null, shop: {}, lastSale: null, busy: false,
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(Number(n) || 0);
const money = (n) => (n == null || n === '' || isNaN(Number(n)) ? 'اسأل على السعر' : num(n) + ' ج.م');
const isAdmin = () => S.me && S.me.role === 'admin';

/* ---------- items helpers ---------- */
const vs = (it) => (Array.isArray(it.variants) ? it.variants : []);
const vp = (v) => (v && v.p != null && v.p !== '' && !isNaN(Number(v.p)) ? Number(v.p) : null);
const pricesOf = (it) => {
  const a = vs(it).map(vp).filter((x) => x != null);
  if (a.length) return a;
  return it.price == null || it.price === '' || isNaN(Number(it.price)) ? [] : [Number(it.price)];
};
const hasPrice = (it) => pricesOf(it).length > 0;
const stockOf = (it) => {
  if (!it.track_stock) return null;
  const v = vs(it);
  if (v.length) return v.reduce((a, x) => a + (Number(x.q) || 0), 0);
  return Number(it.stock) || 0;
};
const labelOf = (v) => [v.s, v.c].filter(Boolean).join(' · ');
const priceText = (it) => {
  const ps = pricesOf(it);
  if (!ps.length) return 'اسأل على السعر';
  const mn = Math.min(...ps);
  const multi = vs(it).filter((v) => vp(v) != null).length > 1;
  return multi ? 'من ' + num(mn) + ' ج.م' : num(mn) + ' ج.م';
};

function toast(msg) {
  const d = document.createElement('div');
  d.className = 'toast';
  d.innerHTML = '<span>' + esc(msg) + '</span>';
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2400);
}

function errm(e) {
  const m = String((e && (e.message || e.error_description || e.details || e)) || '');
  if (/Invalid login credentials/i.test(m)) return 'اسم المستخدم أو كلمة المرور غلط';
  if (/محجوز|duplicate key/i.test(m)) return 'الاسم محجوز بالفعل، جرّب حاجة تانية';
  if (/Failed to fetch|NetworkError|Load failed|fetch/i.test(m)) return 'مفيش اتصال. اتأكد من الإنترنت وجرّب تاني';
  if (/JWT|session|refresh/i.test(m)) return 'الجلسة انتهت. سجّل الدخول تاني';
  if (/row-level security|permission/i.test(m)) return 'مش مسموح بالعملية دي لحسابك';
  if (/[؀-ۿ]/.test(m)) return m;
  return 'حصلت مشكلة ومحصلش حفظ. جرّب تاني، ولو اتكررت كلّم المدير.';
}

function modal(html) {
  const d = document.createElement('div');
  d.className = 'modal';
  d.innerHTML = '<div class="box">' + html + '</div>';
  d.addEventListener('click', (e) => { if (e.target === d || e.target.dataset.close) d.remove(); });
  document.body.appendChild(d);
  return d;
}

/* ---------- boot / auth ---------- */
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (session) {
    const ok = await loadMe();
    if (ok) { swReady(); await loadAll(); return render(); }
  }
  if (FORCE_ADMIN) return loginView();
  PUB.adminEntry = true;
  return pubBoot();
}

async function loadMe() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return false;
  const { data } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (!data || !data.active) { await sb.auth.signOut(); return false; }
  S.me = data;
  return true;
}

function loginView(err = '') {
  $('#app').innerHTML = `
  <div class="login"><div class="card">
    <div class="lg">
      <div class="mark">S</div>
      <h1>SHAHIN</h1><span>STORE</span>
      <em>نظام إدارة المحل</em>
    </div>
    ${err ? `<p style="color:var(--bad);font-size:12px;text-align:center;margin:0 0 10px">${esc(err)}</p>` : ''}
    <div class="f"><label>اسم المستخدم</label><input id="lu" autocomplete="username" dir="ltr" placeholder="shahinstore"></div>
    <div class="f"><label>كلمة المرور</label><input id="lp" type="password" autocomplete="current-password" dir="ltr" placeholder="••••••"></div>
    <button class="btn wide" id="lgo">دخول</button>
    <p class="muted" style="font-size:11px;text-align:center;margin:12px 0 0">دخول صاحب المحل</p>
  </div>${CREDIT}</div>`;
  const go = async () => {
    const u = $('#lu').value.trim().toLowerCase();
    const p = $('#lp').value;
    if (!u || !p) return toast('اكتب اسم المستخدم وكلمة المرور');
    const btn = $('#lgo'); btn.disabled = true; btn.textContent = 'بيدخل…';
    const { error } = await sb.auth.signInWithPassword({ email: u + DOMAIN, password: p });
    if (error) { btn.disabled = false; btn.textContent = 'دخول'; return loginView(errm(error)); }
    const ok = await loadMe();
    if (!ok) return loginView('الحساب متوقف. كلّم المدير.');
    await loadAll();
    render();
  };
  $('#lgo').onclick = go;
  $('#lp').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  $('#lu').onkeydown = (e) => { if (e.key === 'Enter') $('#lp').focus(); };
}

/* ---------- data ---------- */
async function loadAll() {
  const [it, st, oc] = await Promise.all([
    sb.from('items').select('*').order('sort').order('name'),
    sb.from('settings').select('*').eq('key', 'shop').maybeSingle(),
    sb.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    loadMediaMap(),
  ]);
  S.items = it.data || [];
  S.shop = (st.data && st.data.value) || {};
  S.newOrders = (oc && oc.count) || 0;
  await loadToday();
}

async function loadToday() {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const { data: sales } = await sb.from('sales').select('*').gte('created_at', start.toISOString()).order('created_at', { ascending: false });
  const list = sales || [];
  let total = 0, qty = 0;
  list.forEach((s) => { total += Number(s.total) || 0; qty += Number(s.item_count) || 0; });
  const { data: lines } = await sb.from('sale_items').select('name,qty,line_total').limit(4000);
  const top = {};
  (lines || []).forEach((l) => {
    const k = l.name;
    if (!top[k]) top[k] = { name: k, qty: 0, total: 0 };
    top[k].qty += Number(l.qty) || 0;
    top[k].total += Number(l.line_total) || 0;
  });
  S.today = { sales: list, total, count: list.length, qty, top: Object.values(top).sort((a, b) => b.qty - a.qty) };
}

/* ---------- shell ---------- */
const NAV = [
  { k: 'home', t: 'الرئيسية', i: '◈' },
  { k: 'cashier', t: 'كاشير', i: '⌂' },
  { k: 'items', t: 'الأصناف', i: '▤' },
  { k: 'orders', t: 'الطلبات', i: '✉' },
  { k: 'reports', t: 'التقارير', i: '◱' },
];

function header() {
  return `<div class="top"><div class="brand"><i>S</i> SHAHIN</div>
    <div class="who"><b>${esc(S.me.full_name || S.me.username)}</b>
    <button class="mini" id="logout">خروج</button></div></div>`;
}

function navBar() {
  return `<div class="nav">${NAV.map((n) => `<button data-nav="${n.k}" class="${S.page === n.k ? 'on' : ''}">
    <span class="ic">${n.i}${n.k === 'orders' && S.newOrders ? `<i class="dot">${num(S.newOrders)}</i>` : ''}</span><span>${n.t}</span></button>`).join('')}</div>`;
}

function render() {
  if (!S.me) return loginView();
  $('#app').innerHTML = header() + '<div class="wrap" id="main"></div>' + navBar();
  $('#logout').onclick = async () => { await sb.auth.signOut(); S.me = null; loginView(); };
  $$('[data-nav]').forEach((b) => b.onclick = () => { S.page = b.dataset.nav; S.q = ''; S.iq = ''; render(); });
  const m = $('#main');
  if (S.page === 'home') homeView(m);
  else if (S.page === 'cashier') cashierView(m);
  else if (S.page === 'items') itemsView(m);
  else if (S.page === 'orders') ordersView(m);
  else if (S.page === 'reports') reportView(m);
  else if (S.page === 'add') addView(m);
  else if (S.page === 'settings') settingsView(m);
  m.insertAdjacentHTML('beforeend', CREDIT);
  paintCart();
}

function homeView(main) {
  const t = S.today || { total: 0, count: 0 };
  const low = S.items.filter((it) => { const s = stockOf(it); return s != null && s <= 3; });
  const withImg = S.items.filter((it) => it.img);
  const newest = withImg.slice(-10).reverse();
  const hero = newest[0];
  const day = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
  main.innerHTML = `
    <div class="hero">
      ${hero ? `<img class="heroimg" src="${esc(media(hero.img))}" alt="">` : ''}
      <div class="heroin">
        <div class="hi">أهلاً ${esc((S.me.full_name || '').split(' ')[0])}</div>
        <div class="hs">${day}</div>
        <div class="hrow">
          <div><b>${money(t.total)}</b><span>مبيعات النهارده</span></div>
          <div><b>${num(t.count)}</b><span>فواتير</span></div>
          <div><b>${num(S.items.length)}</b><span>صنف</span></div>
        </div>
      </div>
    </div>
    <div class="tiles">
      <button class="tile" data-go="cashier"><span class="ic">⌂</span><b>كاشير بيع</b><span>بيع سريع وفاتورة</span></button>
      <button class="tile" data-go="orders"><span class="ic">✉</span><b>الطلبات</b><span>طلبات لينك العميل</span></button>
      <button class="tile" data-go="items"><span class="ic">▤</span><b>الأصناف والمخزون</b><span>مقاسات وألوان وأسعار</span></button>
      <button class="tile" data-go="reports"><span class="ic">◱</span><b>التقارير</b><span>اليوم والشهر والأكثر مبيعاً</span></button>
      <button class="tile gold" data-go="add"><span class="ic">＋</span><b>إضافة شغل جديد</b><span>صور وفيديو من الموبايل</span></button>
      <button class="tile" data-go="settings"><span class="ic">⚙</span><b>الإعدادات</b><span>اسم المحل ولينك العميل والإشعارات</span></button>
    </div>
    ${newest.length ? `<div class="sect">
      <div class="secth"><h3>أحدث الأصناف</h3><button class="more" data-go="items">كل الأصناف ›</button></div>
      <div class="hstrip">${newest.map((it) => `<button class="pcard" data-go="items">
        <div class="pimg"><img src="${esc(media(it.img))}" alt="${esc(it.name)}" loading="lazy"></div>
        <b>${esc(it.name)}</b>
        <span>${hasPrice(it) ? money(pricesOf(it)[0]) : 'اسأل على السعر'}</span>
      </button>`).join('')}</div>
    </div>` : ''}
    <div class="card"><h3>مخزون قرب يخلص <span class="badge">${num(low.length)}</span></h3>
      ${low.length ? `<div class="lowlist">${low.slice(0, 6).map((it) => `<button class="lowrow" data-go="items">
        <span>${esc(it.name)}</span><b>${num(stockOf(it))}</b></button>`).join('')}</div>` : `<div class="empty sm">كل الأصناف مخزونها تمام</div>`}
    </div>`;
  $$('[data-go]').forEach((b) => b.onclick = () => { S.page = b.dataset.go; render(); });
}

/* ---------- cashier ---------- */
const cats = () => { const c = []; S.items.forEach((it) => { if (!c.includes(it.category)) c.push(it.category); }); return c; };
const filtered = () => {
  const q = S.q.trim().toLowerCase();
  return S.items.filter((it) => it.active && (S.cat === 'all' || it.category === S.cat) && (!q || it.name.toLowerCase().includes(q) || (it.code || '').toLowerCase().includes(q)));
};

function cashierView(main) {
  const list = filtered();
  main.innerHTML = `
    <div class="searchbox"><input id="q" placeholder="دوّر بالكود أو الاسم..." value="${esc(S.q)}"></div>
    <div class="cats"><button class="cat ${S.cat === 'all' ? 'on' : ''}" data-cat="all">الكل</button>
      ${cats().map((c) => `<button class="cat ${S.cat === c ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    ${list.length ? `<div class="grid">${list.map((it) => {
      const ok = hasPrice(it);
      const st = stockOf(it);
      const out = st != null && st <= 0;
      const low = st != null && st > 0 && st <= 3;
      const badge = !ok ? 'بدون سعر' : out ? 'خلصان' : (st != null ? 'متاح ' + num(st) : '');
      return `<button class="it" data-add="${it.id}" ${out ? 'disabled' : ''}>
        ${badge ? `<span class="st ${!ok || out ? 'out' : low ? 'low' : ''}">${badge}</span>` : ''}
        ${it.img ? `<img src="${esc(media(it.img))}" alt="${esc(it.name)}" loading="lazy">` : `<div style="aspect-ratio:3/4;background:var(--card2)"></div>`}
        <div class="body"><b>${esc(it.name)}</b><div dir="ltr" style="font-size:10.5px;color:#D8B45A;text-align:right;margin:2px 0 1px">${esc(it.code || "")}</div><div class="pr">${priceText(it)}</div></div>
      </button>`;
    }).join('')}</div>` : `<div class="empty">${S.items.length ? 'مفيش نتائج للبحث' : 'لسه مفيش أصناف. روح «الأصناف» وضيف أول صنف بصورته ومقاساته.'}</div>`}
    <p class="note muted" style="text-align:center;font-size:11.5px">إجمالي النهارده: ${money(S.today ? S.today.total : 0)}</p>`;
  const qi = $('#q');
  qi.oninput = () => { S.q = qi.value; const pos = qi.selectionStart; render(); const n = $('#q'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
  $$('[data-cat]').forEach((b) => b.onclick = () => { S.cat = b.dataset.cat; render(); });
  $$('[data-add]').forEach((b) => b.onclick = () => addItem(S.items.find((x) => x.id === b.dataset.add)));
}

function addItem(it) {
  if (!it) return;
  const v = vs(it);
  const usable = v.filter((x) => vp(x) != null && (!it.track_stock || (Number(x.q) || 0) > 0));
  if (v.length && usable.length) return variantPicker(it, usable);
  if (!hasPrice(it)) return toast('السعر مش متسجل — افتح «الأصناف» وحط السعر');
  pushCart(it, null);
}

function variantPicker(it, list) {
  const m = modal(`<h3><span>${esc(it.name)}</span><button class="x" data-close="1">✕</button></h3>
    <p class="muted" style="margin:0 0 8px;font-size:12px">${it.code ? 'كود القطعة <b dir="ltr" style="color:#F0D68C">' + esc(it.code) + '</b> — ' : ""}اختار المقاس / اللون</p>
    <div class="sizebtns">${list.map((v, i) => `<button data-v="${i}">
      ${esc(labelOf(v) || 'مقاس واحد')}<small>${vp(v) != null ? money(vp(v)) : 'اسأل على السعر'}${it.track_stock ? ' · باقي ' + num(v.q) : ''}</small></button>`).join('')}</div>`);
  $$('[data-v]', m).forEach((b) => b.onclick = () => { const v = list[Number(b.dataset.v)]; m.remove(); pushCart(it, v); });
}

function pushCart(it, v) {
  const price = v ? vp(v) : (pricesOf(it)[0] != null ? pricesOf(it)[0] : null);
  if (price == null) return toast('السعر مش متسجل للقطعة دي');
  const s = v ? v.s || '' : '';
  const c = v ? v.c || '' : '';
  const key = it.id + '|' + s + '|' + c;
  const found = S.cart.find((l) => l.key === key);
  if (found) found.qty += 1;
  else S.cart.push({ key, id: it.id, name: it.name, s, c, price, qty: 1, img: it.img });
  paintCart();
  toast('اتضاف للسلة');
}

const cartQty = () => S.cart.reduce((a, l) => a + l.qty, 0);
const cartTotal = () => S.cart.reduce((a, l) => a + l.price * l.qty, 0);

function paintCart() {
  const old = document.querySelector('.cartbar');
  if (S.page !== 'cashier' || !S.cart.length) { if (old) old.remove(); return; }
  const html = `<div class="cartbar"><div class="in"><b>${num(cartQty())}</b>
    <div class="t">في السلة · ${money(cartTotal())}</div><button id="opencart">السلة</button></div></div>`;
  if (old) old.outerHTML = html; else document.body.insertAdjacentHTML('beforeend', html);
  const oc = $('#opencart'); if (oc) oc.onclick = cartModal;
}

function cartModal() {
  const m = modal(`<h3><span>السلة</span><button class="x" data-close="1">✕</button></h3>
    <div id="cl">${S.cart.length ? S.cart.map((l) => `<div class="cartline">
      <div class="nm"><b>${esc(l.name)}</b><span>${esc(labelOf({ s: l.s, c: l.c }))}${l.s || l.c ? ' · ' : ''}${money(l.price)}</span></div>
      <div class="qty"><button data-minus="${esc(l.key)}">−</button><b>${num(l.qty)}</b><button data-plus="${esc(l.key)}">+</button></div>
      <b style="min-width:72px;text-align:left">${money(l.price * l.qty)}</b>
    </div>`).join('') : '<p class="muted">السلة فاضية</p>'}</div>
    <div class="f" style="margin-top:10px"><label>ملاحظة على الفاتورة (اختياري)</label><input id="snote" placeholder="خصم، اسم العميل، أي حاجة"></div>
    <div class="total"><span>الإجمالي</span><b>${money(cartTotal())}</b></div>
    <button class="btn wide" id="save" ${S.cart.length ? '' : 'disabled'}>تم البيع وإصدار الفاتورة</button>`);
  $$('[data-plus]', m).forEach((b) => b.onclick = () => { const l = S.cart.find((x) => x.key === b.dataset.plus); l.qty += 1; m.remove(); paintCart(); cartModal(); });
  $$('[data-minus]', m).forEach((b) => b.onclick = () => { const l = S.cart.find((x) => x.key === b.dataset.minus); l.qty -= 1; if (l.qty <= 0) S.cart = S.cart.filter((x) => x.key !== l.key); m.remove(); paintCart(); cartModal(); });
  const sv = $('#save', m); if (sv) sv.onclick = () => saveSale(m);
}

async function saveSale(m) {
  const btn = $('#save', m); btn.disabled = true; btn.textContent = 'بيحفظ…';
  const note = ($('#snote', m).value || '').trim();
  const payload = S.cart.map((l) => ({ id: l.id, s: l.s || '', c: l.c || '', qty: l.qty }));
  const { data, error } = await sb.rpc('record_sale', { p_items: payload, p_note: note });
  if (error) { toast(errm(error)); btn.disabled = false; btn.textContent = 'تم البيع وإصدار الفاتورة'; return; }
  S.lastSale = { code: (data && data.code) || '', total: (data && data.total) || 0, lines: S.cart.slice(), at: new Date(), note };
  S.cart = [];
  m.remove();
  await loadAll();
  render();
  receiptModal(S.lastSale);
}

function receiptModal(sale) {
  if (!sale) return;
  const m = modal(`<h3><span>فاتورة ${esc(sale.code || '')}</span><button class="x" data-close="1">✕</button></h3>
    <p class="muted" style="margin:0 0 10px;font-size:11.5px">${sale.at.toLocaleString('ar-EG')} · ${esc(S.shop.name || 'SHAHIN Store')}</p>
    ${sale.lines.map((l) => `<div class="cartline"><div class="nm"><b>${esc(l.name)}</b><span>${esc(labelOf({ s: l.s, c: l.c }))}${l.s || l.c ? ' · ' : ''}${num(l.qty)} × ${money(l.price)}</span></div>
      <b style="min-width:72px;text-align:left">${money(l.price * l.qty)}</b></div>`).join('')}
    <div class="total"><span>الإجمالي</span><b>${money(sale.total)}</b></div>
    ${sale.note ? `<p class="muted" style="font-size:11.5px">${esc(sale.note)}</p>` : ''}
    <button class="btn wide" id="done">تم</button>`);
  $('#done', m).onclick = () => m.remove();
}

/* ---------- items admin ---------- */
function itemsView(main) {
  const q = S.iq.trim().toLowerCase();
  const shown = S.items.filter((x) => !q || x.name.toLowerCase().includes(q) || x.category.toLowerCase().includes(q) || (x.code || '').toLowerCase().includes(q));
  const groups = [];
  shown.forEach((it) => { let g = groups.find((x) => x.c === it.category); if (!g) { g = { c: it.category, rows: [] }; groups.push(g); } g.rows.push(it); });
  main.innerHTML = `
    <div class="searchbox"><input id="iq" placeholder="دوّر بالكود أو الاسم أو القسم..." value="${esc(S.iq)}"></div>
    <div class="row spread" style="margin-bottom:10px">
      <div class="badge">${shown.length} من ${S.items.length} صنف</div>
      <button class="btn sm" id="newitem">＋ صنف جديد</button>
    </div>
    ${groups.map((g) => `<div class="card"><h3>${esc(g.c)} <span class="badge">${g.rows.length}</span></h3>
      ${g.rows.map((it) => `<div class="lrow ${it.active ? '' : 'off'}" data-edit="${it.id}">
        ${it.img ? `<img src="${esc(media(it.img))}" style="width:42px;height:56px;object-fit:cover;border-radius:8px;border:1px solid var(--line)">` : ''}
        <div class="nm"><b>${esc(it.name)}</b><span><span dir="ltr" style="color:#D8B45A;font-weight:700">${esc(it.code || "—")}</span> · ${priceText(it)}${it.track_stock ? ' · مخزون ' + num(stockOf(it)) : ''} · ${vs(it).length} مقاس</span></div>
        <button class="mini ${it.active ? 'on' : ''}" data-toggle="${it.id}">${it.active ? 'ظاهر' : 'مخفي'}</button>
        <span class="mini">تعديل</span>
      </div>`).join('')}
    </div>`).join('') || `<div class="empty">${S.items.length ? 'مفيش نتائج للبحث' : 'لسه مفيش أصناف. اضغط «＋ صنف جديد» وضيف الاسم والصورة والمقاسات والأسعار.'}</div>`}`;
  const iq = $('#iq');
  iq.oninput = () => { S.iq = iq.value; const pos = iq.selectionStart; render(); const n = $('#iq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
  $('#newitem').onclick = () => itemForm(null);
  $$('[data-toggle]').forEach((b) => b.onclick = async (e) => {
    e.stopPropagation();
    const it = S.items.find((x) => x.id === b.dataset.toggle);
    const { error } = await sb.from('items').update({ active: !it.active, updated_at: new Date().toISOString() }).eq('id', it.id);
    if (error) return toast(errm(error));
    await loadAll(); render();
  });
  $$('[data-edit]').forEach((row) => row.onclick = () => itemForm(S.items.find((x) => x.id === row.dataset.edit)));
}

async function shrinkImage(file, max = 900) {
  const bmp = await createImageBitmap(file);
  const sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * sc), h = Math.round(bmp.height * sc);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  return await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85));
}

function itemForm(it) {
  const isNew = !it;
  const rows = it && vs(it).length ? vs(it) : ['M', 'L', 'XL', '2XL'].map((s) => ({ s, c: '', p: '', q: '' }));
  const m = modal(`<h3><span>${isNew ? 'صنف جديد' : 'تعديل صنف'}</span><button class="x" data-close="1">✕</button></h3>
    ${!isNew && it.code ? `<div class="f"><label>كود الصنف</label><input value="${esc(it.code)}" readonly dir="ltr" style="color:#F0D68C"></div>` : ""}
    <div class="f"><label>اسم الصنف</label><input id="iname" value="${it ? esc(it.name) : ''}" placeholder="هودي أسود بطبعة صغيرة"></div>
    <div class="f"><label>القسم</label><input id="icat" list="catlist" value="${it ? esc(it.category) : ''}" placeholder="هوديز">
      <datalist id="catlist">${cats().map((c) => `<option value="${esc(c)}">`).join('')}</datalist></div>
    <div class="f"><label>صورة الصنف</label>
      <div class="row" style="gap:8px">
        ${it && it.img ? `<img id="iprev" src="${esc(media(it.img))}" style="width:56px;height:74px;object-fit:cover;border-radius:10px;border:1px solid var(--line)">` : `<img id="iprev" style="display:none;width:56px;height:74px;object-fit:cover;border-radius:10px;border:1px solid var(--line)">`}
        <input type="file" id="ifile" accept="image/*" style="display:none">
        <button class="btn ghost sm" id="ipick" type="button">صوّر أو اختار صورة</button>
      </div>
      <input id="iurl" placeholder="أو الصق لينك صورة" value="${it && it.img && !it.img.startsWith('img/') ? esc(it.img) : ''}" style="margin-top:8px;width:100%;background:var(--bg2);border:1px solid var(--line);border-radius:11px;padding:11px 12px">
    </div>
    <div class="f"><label>المقاسات والألوان والأسعار والكمية</label>
      <div class="vrow" style="font-size:10px;color:var(--muted)"><span>المقاس</span><span>اللون</span><span>السعر</span><span>الكمية</span><span></span></div>
      <div id="vars">
        ${rows.map((r) => `<div class="vrow">
          <input type="text" placeholder="M" value="${esc(r.s || '')}">
          <input type="text" placeholder="أسود" value="${esc(r.c || '')}">
          <input type="number" step="1" placeholder="450" value="${r.p == null || r.p === '' ? '' : Number(r.p)}">
          <input type="number" step="1" placeholder="3" value="${r.q == null || r.q === '' ? '' : Number(r.q)}">
          <button data-del="1" type="button">✕</button></div>`).join('')}
      </div>
      <button class="mini" id="addvar" type="button">＋ مقاس/لون تاني</button>
      <p class="vhint">سيب السعر فاضي لو لسه مش متسجل — هيظهر للعميل «اسأل على السعر».</p>
    </div>
    <div class="f2">
      <div class="f"><label>مخزون إضافي (لو من غير مقاسات)</label><input id="istock" type="number" step="1" value="${it ? Number(it.stock) || 0 : 0}"></div>
      <div class="f"><label>&nbsp;</label><label class="chk"><input type="checkbox" id="itrack" ${!it || it.track_stock ? 'checked' : ''}>ينقص مع البيع</label></div>
    </div>
    <label class="chk"><input type="checkbox" id="iactive" ${!it || it.active ? 'checked' : ''}>ظاهر في الكاشير ولينك العميل</label>
    <button class="btn wide" id="isave">حفظ الصنف</button>`);
  const vars = $('#vars', m);
  let imgVal = it ? it.img || '' : '';
  const addRow = () => {
    const d = document.createElement('div');
    d.className = 'vrow';
    d.innerHTML = `<input type="text" placeholder="M"><input type="text" placeholder="أسود"><input type="number" step="1" placeholder="450"><input type="number" step="1" placeholder="3"><button data-del="1" type="button">✕</button>`;
    d.querySelector('[data-del]').onclick = () => d.remove();
    vars.appendChild(d);
  };
  $$('[data-del]', vars).forEach((b) => b.onclick = () => b.parentElement.remove());
  $('#addvar', m).onclick = addRow;
  $('#ipick', m).onclick = () => $('#ifile', m).click();
  $('#ifile', m).onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const btn = $('#ipick', m); btn.disabled = true; btn.textContent = 'بيرفع…';
    try {
      const blob = await shrinkImage(f);
      const path = 'items/' + crypto.randomUUID() + '.jpg';
      const up = await sb.storage.from('shahin-media').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
      if (up.error) throw up.error;
      const pub = sb.storage.from('shahin-media').getPublicUrl(path);
      imgVal = pub.data.publicUrl;
      const pv = $('#iprev', m); pv.src = imgVal; pv.style.display = 'block';
      toast('اترفعت الصورة');
    } catch (err) { toast(errm(err)); }
    btn.disabled = false; btn.textContent = 'صوّر أو اختار صورة';
  };
  $('#iurl', m).oninput = (e) => { if (e.target.value.trim()) { imgVal = e.target.value.trim(); const pv = $('#iprev', m); pv.src = imgVal; pv.style.display = 'block'; } };
  $('#isave', m).onclick = async () => {
    const name = $('#iname', m).value.trim();
    const category = $('#icat', m).value.trim();
    if (!name || !category) return toast('الاسم والقسم مطلوبين');
    const variants = [];
    $$('.vrow', vars).forEach((r) => {
      if (r.querySelector('span')) return;
      const ins = r.querySelectorAll('input');
      const s = ins[0].value.trim(), c = ins[1].value.trim();
      const p = ins[2].value, q = ins[3].value;
      if (!s && !c && p === '' && q === '') return;
      variants.push({ s, c, p: p === '' ? null : Number(p), q: q === '' ? 0 : Number(q) });
    });
    if (!variants.length) variants.push({ s: '', c: '', p: null, q: 0 });
    const row = {
      name, category,
      img: imgVal || null,
      price: variants.find((v) => v.p != null) ? variants.find((v) => v.p != null).p : null,
      variants,
      stock: Number($('#istock', m).value) || 0,
      track_stock: $('#itrack', m).checked,
      active: $('#iactive', m).checked,
      updated_at: new Date().toISOString(),
    };
    if (isNew) row.sort = (S.items.length + 1) * 10;
    const q = isNew ? sb.from('items').insert(row) : sb.from('items').update(row).eq('id', it.id);
    const { error } = await q;
    if (error) return toast(errm(error));
    m.remove(); await loadAll(); render(); toast('تم الحفظ');
  };
}

/* ---------- reports ---------- */
function reportView(main) {
  const t = S.today || { sales: [], top: [], total: 0, count: 0, qty: 0 };
  const avg = t.count ? t.total / t.count : 0;
  main.innerHTML = `
    <div class="card"><h3>النهارده</h3>
      <div class="stats">
        <div class="stat"><b>${money(t.total)}</b><span>إجمالي المبيعات</span></div>
        <div class="stat"><b>${num(t.count)}</b><span>عدد الفواتير</span></div>
        <div class="stat"><b>${num(t.qty)}</b><span>عدد القطع</span></div>
        <div class="stat"><b>${money(avg)}</b><span>متوسط الفاتورة</span></div>
      </div>
      <div class="f2"><button class="btn ghost sm" id="refresh">تحديث</button><button class="btn ghost sm" id="mview">تقرير الشهر</button></div>
    </div>
    <div class="card"><h3>الأكثر مبيعاً</h3>
      ${t.top.length ? t.top.slice(0, 10).map((x) => `<div class="lrow"><div class="nm"><b>${esc(x.name)}</b><span>${num(x.qty)} قطعة</span></div><b class="pr">${money(x.total)}</b></div>`).join('') : '<p class="muted">لسه مفيش مبيعات</p>'}
    </div>
    <div class="card"><h3>آخر الفواتير</h3>
      ${t.sales.length ? t.sales.slice(0, 15).map((s) => `<div class="lrow"><div class="nm"><b>${money(s.total)}</b><span>${new Date(s.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}${s.note ? ' · ' + esc(s.note) : ''}</span></div><span class="badge">${num(s.item_count)} قطعة</span></div>`).join('') : '<p class="muted">لسه مفيش فواتير</p>'}
    </div>`;
  $('#refresh').onclick = async () => { await loadAll(); render(); toast('تم التحديث'); };
  $('#mview').onclick = monthModal;
}

async function monthModal() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const { data } = await sb.from('sales').select('total,created_at').gte('created_at', start.toISOString()).order('created_at');
  const rows = data || [];
  const days = {};
  rows.forEach((s) => {
    const d = new Date(s.created_at).toLocaleDateString('en-CA');
    if (!days[d]) days[d] = { d, total: 0, n: 0 };
    days[d].total += Number(s.total) || 0; days[d].n += 1;
  });
  const list = Object.values(days).sort((a, b) => (a.d < b.d ? 1 : -1));
  const total = rows.reduce((a, s) => a + (Number(s.total) || 0), 0);
  const m = modal(`<h3><span>تقرير ${now.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' })}</span><button class="x" data-close="1">✕</button></h3>
    <div class="stats"><div class="stat"><b>${money(total)}</b><span>إجمالي الشهر</span></div>
      <div class="stat"><b>${num(rows.length)}</b><span>عدد الفواتير</span></div></div>
    ${list.length ? list.map((x) => `<div class="lrow"><div class="nm"><b>${x.d}</b><span>${num(x.n)} فاتورة</span></div><b class="pr">${money(x.total)}</b></div>`).join('') : '<p class="muted">مفيش مبيعات الشهر ده</p>'}`);
  return m;
}

/* ---------- staff ---------- */
const ROLE_AR = { admin: 'مدير', cashier: 'كاشير' };

async function staffView(main) {
  if (!isAdmin()) { S.page = 'home'; return render(); }
  if (!S.staff) { main.innerHTML = '<div class="empty">بيتحمّل…</div>'; await loadStaff(); return render(); }
  main.innerHTML = `
    <div class="row spread" style="margin-bottom:10px"><div class="badge">${S.staff.length} موظف</div>
      <button class="btn sm" id="newstaff">＋ موظف جديد</button></div>
    ${S.staff.map((p) => `<div class="card"><div class="row spread">
        <div class="nm"><b>${esc(p.full_name || p.username)}</b><span class="muted" style="font-size:11.5px">${esc(p.username)} · ${ROLE_AR[p.role] || p.role}</span></div>
        <span class="badge">${p.active ? 'شغال' : 'موقوف'}</span></div>
      <div class="row" style="margin-top:9px;gap:8px">
        <button class="mini" data-role="${p.id}">تغيير الصلاحية</button>
        <button class="mini" data-act="${p.id}">${p.active ? 'إيقاف' : 'تشغيل'}</button>
      </div></div>`).join('')}`;
  $('#newstaff').onclick = staffForm;
  $$('[data-act]').forEach((b) => b.onclick = async () => {
    const p = S.staff.find((x) => x.id === b.dataset.act);
    const { error } = await sb.from('profiles').update({ active: !p.active }).eq('id', p.id);
    if (error) return toast(errm(error));
    await loadStaff(); render();
  });
  $$('[data-role]').forEach((b) => b.onclick = async () => {
    const p = S.staff.find((x) => x.id === b.dataset.role);
    const next = p.role === 'admin' ? 'cashier' : 'admin';
    const { error } = await sb.from('profiles').update({ role: next }).eq('id', p.id);
    if (error) return toast(errm(error));
    await loadStaff(); render(); toast('اتغيرت لـ ' + ROLE_AR[next]);
  });
}

async function loadStaff() {
  const { data } = await sb.from('profiles').select('*').order('created_at');
  S.staff = data || [];
}

function staffForm() {
  const m = modal(`<h3><span>موظف جديد</span><button class="x" data-close="1">✕</button></h3>
    <div class="f"><label>الاسم</label><input id="sn" placeholder="محمد أحمد"></div>
    <div class="f"><label>اسم المستخدم (انجليزي)</label><input id="su" dir="ltr" placeholder="mohamed"></div>
    <div class="f"><label>كلمة المرور</label><input id="sp" dir="ltr" placeholder="6 حروف على الأقل"></div>
    <div class="f"><label>الصلاحية</label><select id="sr"><option value="cashier">كاشير</option><option value="admin">مدير</option></select></div>
    <button class="btn wide" id="ssave">إضافة الموظف</button>`);
  $('#ssave', m).onclick = async () => {
    const name = $('#sn', m).value.trim();
    const user = $('#su', m).value.trim().toLowerCase();
    const pass = $('#sp', m).value;
    const role = $('#sr', m).value;
    if (!name || !user || pass.length < 6) return toast('كمّل البيانات (كلمة المرور 6 حروف على الأقل)');
    const btn = $('#ssave', m); btn.disabled = true; btn.textContent = 'بيضيف…';
    const { error } = await sb.rpc('create_staff', { p_username: user, p_password: pass, p_full_name: name, p_role: role });
    if (error) { toast(errm(error)); btn.disabled = false; btn.textContent = 'إضافة الموظف'; return; }
    m.remove(); await loadStaff(); render(); toast('تمت الإضافة');
  };
}

/* ---------- settings ---------- */
function settingsView(main) {
  if (!isAdmin()) { S.page = 'home'; return render(); }
  const s = S.shop || {};
  const link = location.origin + location.pathname + '?shop=1';
  main.innerHTML = `
    <div class="card"><h3>بيانات المحل</h3>
      <div class="f"><label>اسم المحل</label><input id="sname" value="${esc(s.name || 'SHAHIN Store')}"></div>
      <div class="f"><label>واتساب الطلبات (بصيغة دولية)</label><input id="swa" dir="ltr" value="${esc(s.whatsapp || '+201151012426')}"></div>
      <div class="f"><label>رقم مكالمات بس</label><input id="sph" dir="ltr" value="${esc(s.phone || '+201121330067')}"></div>
      <div class="f"><label>العنوان</label><input id="saddr" value="${esc(s.address || '')}"></div>
      <div class="f"><label>مواعيد العمل (تظهر للعميل)</label><input id="shours" value="${esc(s.hours || '')}" placeholder="يومياً من ١٢ ظهراً لـ ١٢ بالليل"></div>
      <button class="btn wide" id="ssave">حفظ الإعدادات</button>
    </div>
    <div class="card"><h3>لينك العميل</h3>
      <p class="muted" style="font-size:11.5px;margin:0 0 8px">ده اللينك اللي تبعته للعملاء — فيه الكتالوج بالصور والطلب على واتساب.</p>
      <input id="plink" dir="ltr" value="${esc(link)}" readonly style="width:100%;background:var(--bg2);border:1px solid var(--line);border-radius:11px;padding:11px 12px">
      <div class="f2" style="margin-top:8px">
        <button class="btn ghost sm" id="copy">نسخ اللينك</button>
        <a class="btn sm" id="open" href="?shop=1" target="_blank" style="text-decoration:none">فتح اللينك</a>
      </div>
    </div>
    <div class="card"><h3>فيديوهات المحل</h3>
      <p class="muted" style="font-size:11.5px;margin:0 0 8px">أول فيديو هو خلفية الهيرو، والباقي في قسم «شوف المحل».</p>
      <div class="f"><label>لينكات الفيديوهات (لينك في كل سطر)</label>
        <textarea id="svids" rows="6" style="width:100%;background:var(--bg2);border:1px solid var(--line);border-radius:11px;padding:11px 12px">${esc((s.videos || []).join('\n'))}</textarea></div>
      <button class="btn ghost wide" id="vidsave">حفظ الفيديوهات</button>
    </div>
    <div class="card"><h3>حسابي</h3>
      <div class="f"><label>الاسم</label><input id="myname" value="${esc(S.me.full_name || '')}"></div>
      <button class="btn ghost wide" id="mysave">حفظ الاسم</button>
    </div>
    <div class="card"><h3>إشعارات الطلبات</h3>
      <p class="muted" style="font-size:11.5px;margin:0 0 10px" id="pushState">…</p>
      <div id="pushDiag" class="muted" style="font-size:11px;line-height:1.95;margin:0 0 10px"></div>
      <button class="btn wide" id="pushOn">تفعيل الإشعارات</button>
      <button class="btn ghost wide" id="pushTest" style="margin-top:8px">تجربة إشعار على الجهاز</button>
    </div>`;
  $('#ssave').onclick = async () => {
    const val = {
      name: $('#sname').value.trim(), whatsapp: $('#swa').value.trim(), phone: $('#sph').value.trim(),
      address: $('#saddr').value.trim(), hours: $('#shours').value.trim(), videos: (S.shop.videos || []),
    };
    const { error } = await sb.from('settings').upsert({ key: 'shop', value: val, updated_at: new Date().toISOString() });
    if (error) return toast(errm(error));
    S.shop = val; toast('تم الحفظ');
  };
  $('#vidsave').onclick = async () => {
    const videos = $('#svids').value.split('\n').map((x) => x.trim()).filter(Boolean);
    const val = Object.assign({}, S.shop, { videos });
    const { error } = await sb.from('settings').upsert({ key: 'shop', value: val, updated_at: new Date().toISOString() });
    if (error) return toast(errm(error));
    S.shop = val; toast('تم حفظ الفيديوهات');
  };
  $('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(link); toast('اتنسخ'); } catch (e) { toast('انسخه من الخانة'); }
  };
  $('#mysave').onclick = async () => {
    const full_name = $('#myname').value.trim();
    const { error } = await sb.from('profiles').update({ full_name }).eq('id', S.me.id);
    if (error) return toast(errm(error));
    S.me.full_name = full_name; render(); toast('تم');
  };
  paintPush();
  $('#pushOn').onclick = askPush;
  $('#pushTest').onclick = testPush;
}

/* ---------- push notifications (owner) ---------- */
const VAPID_PUB = 'BEB_DkUEK3Ai7DCgvGALNE_ktZEy8AO5OXR8V6b0bLKtUYmyer_E-vvsfJfwecD32hr0vUqQWfgfpJzm0Xyadhk';
const urlB64ToU8 = (b64) => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const s = (b64 + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(s);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => (navigator.standalone === true) || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
const inAppBrowser = () => /(FBAN|FBAV|Instagram|Line|WhatsApp|Snapchat|TikTok|Twitter)/i.test(navigator.userAgent);
const PUSH_STATE = { err: '', note: '' };

function pushSupport() {
  if (!window.isSecureContext) return { ok: false, why: 'لازم تفتح البرنامج من لينك https.' };
  if (!('serviceWorker' in navigator)) return { ok: false, why: 'المتصفح ده مش بيدعم خدمة الإشعارات.' };
  if (!('Notification' in window)) return { ok: false, why: 'المتصفح ده مش بيدعم الإشعارات.' };
  if (isIOS() && !isStandalone()) {
    return { ok: false, why: 'على الآيفون لازم تضيف البرنامج للشاشة الرئيسية: افتحه في Safari ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية»، وبعدها افتحه من الأيقونة الجديدة وفعّل الإشعارات من هنا.' };
  }
  if (!('PushManager' in window)) {
    return { ok: false, why: isIOS() ? 'إشعارات الويب على الآيفون محتاجة iOS 16.4 أو أحدث. حدّث النظام وجرّب تاني.' : 'المتصفح ده مش بيدعم إشعارات الويب — جرّب Chrome أو Safari.' };
  }
  if (inAppBrowser()) return { ok: false, why: 'انت فاتح اللينك جوه متصفح تطبيق (واتساب / فيسبوك / انستجرام). افتحه في Safari أو Chrome الأول.' };
  return { ok: true };
}

async function swReady() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    await navigator.serviceWorker.register('./sw.js');
    // مهم: لازم نستنى لحد ما الـ service worker يبقى شغال فعلاً، قبل الاشتراك
    const ready = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((r) => setTimeout(() => r(null), 12000)),
    ]);
    if (!ready) PUSH_STATE.err = 'sw:timeout';
    return ready;
  } catch (e) {
    PUSH_STATE.err = 'sw:' + ((e && e.name) || 'error');
    return null;
  }
}

async function pushState() {
  const out = { perm: ('Notification' in window) ? Notification.permission : 'none', reg: null, scope: '', sub: null, saved: null };
  if ('serviceWorker' in navigator) {
    try { out.reg = await navigator.serviceWorker.getRegistration(); } catch (e) { out.reg = null; }
  }
  if (out.reg) {
    out.scope = out.reg.scope || '';
    try { out.sub = await out.reg.pushManager.getSubscription(); } catch (e) { out.sub = null; }
  }
  if (out.sub && S.me) {
    try {
      const r = await sb.from('push_subscriptions').select('id', { count: 'exact', head: true }).eq('endpoint', out.sub.endpoint);
      out.saved = !r.error && (r.count || 0) > 0;
    } catch (e) { out.saved = null; }
  }
  return out;
}

async function paintPush() {
  const el = $('#pushState'); if (!el) return;
  const dg = $('#pushDiag');
  const sup = pushSupport();
  const st = await pushState();
  let msg;
  if (!sup.ok) msg = sup.why;
  else if (st.perm === 'denied') msg = 'الإشعارات مرفوضة من إعدادات المتصفح — لازم تسمح بها من إعدادات الموقع، وبعدين اقفل البرنامج وافتحه تاني.';
  else if (st.perm === 'granted' && st.sub && st.saved) msg = 'الإشعارات مفعّلة ✓ هتوصلك على الجهاز ده أول ما ييجي طلب جديد.';
  else if (st.perm === 'granted' && st.sub) msg = 'الإذن متاح بس الاشتراك مش محفوظ على السيرفر — اضغط «تفعيل الإشعارات» تاني.';
  else msg = 'الإشعارات مش مفعّلة. اضغط الزرار تحت ووافق على الإشعارات.';
  if (PUSH_STATE.err) msg += ' [' + PUSH_STATE.err + ']';
  el.textContent = msg;
  if (dg) {
    const tick = (b) => b ? '✓' : '✗';
    const permAr = { granted: 'ممنوح', denied: 'مرفوض', default: 'لسه', none: 'مش متاح' }[st.perm] || st.perm;
    dg.innerHTML = [
      'اتصال آمن: ' + tick(!!window.isSecureContext),
      'خدمة الإشعارات: ' + (st.reg ? '✓ مسجّلة' : '✗ مش مسجّلة'),
      'وضع التطبيق: ' + (isStandalone() ? 'مثبّت على الشاشة' : 'فاتح في المتصفح'),
      'إذن الإشعارات: ' + permAr,
      'الاشتراك على الجهاز: ' + (st.sub ? '✓ موجود' : '✗ مش موجود'),
      'محفوظ على السيرفر: ' + (st.saved === true ? '✓ نعم' : st.saved === false ? '✗ لأ' : '—'),
    ].map((x) => esc(x)).join('<br>');
  }
}

async function askPush() {
  PUSH_STATE.err = '';
  const sup = pushSupport();
  if (!sup.ok) { await paintPush(); return toast(sup.why); }
  toast('بنجهّز الإشعارات…');
  const reg = await swReady();
  if (!reg || !reg.active) { await paintPush(); return toast('خدمة الإشعارات مش اشتغلت — اقفل البرنامج وافتحه تاني وجرّب.'); }
  let perm = Notification.permission;
  if (perm === 'default') {
    try { perm = await Notification.requestPermission(); } catch (e) { PUSH_STATE.err = 'perm:' + ((e && e.name) || 'error'); }
  }
  if (perm !== 'granted') {
    await paintPush();
    return toast(perm === 'denied' ? 'الإشعارات مرفوضة — لازم تسمح بها من إعدادات الموقع' : 'لازم توافق على الإشعارات');
  }
  let sub = null;
  try { sub = await reg.pushManager.getSubscription(); } catch (e) { sub = null; }
  if (!sub) {
    try {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToU8(VAPID_PUB) });
    } catch (e) {
      PUSH_STATE.err = 'sub:' + ((e && e.name) || 'error');
      await paintPush();
      return toast('مش قادر أفعّل الإشعارات على الجهاز ده (' + ((e && e.name) || 'error') + ')');
    }
  }
  try {
    const j = sub.toJSON();
    const { error } = await sb.from('push_subscriptions').upsert({
      user_id: S.me.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, ua: navigator.userAgent,
    }, { onConflict: 'endpoint' });
    if (error) { PUSH_STATE.err = 'db:' + String(error.message || '').slice(0, 50); await paintPush(); return toast(errm(error)); }
  } catch (e) {
    PUSH_STATE.err = 'db:' + ((e && e.name) || 'error'); await paintPush(); return toast('مش قادر أحفظ الاشتراك');
  }
  await paintPush();
  toast('تم تفعيل الإشعارات ✓');
  try {
    await reg.showNotification('تم تفعيل الإشعارات ✓', { body: 'هيوصلك إشعار هنا أول ما ييجي طلب جديد على المحل.', icon: './icon-192.png', dir: 'rtl', lang: 'ar', tag: 'shahin-on' });
  } catch (e) { /* مش مشكلة */ }
}

async function testPush() {
  const reg = await swReady();
  if (!reg || !reg.active) return toast('خدمة الإشعارات مش جاهزة — اقفل البرنامج وافتحه تاني');
  if (!('Notification' in window) || Notification.permission !== 'granted') return toast('فعّل الإشعارات الأول');
  try {
    await reg.showNotification('تجربة إشعار — SHAHIN Store', {
      body: 'لو شفت الرسالة دي يبقى الإشعارات شغالة على الجهاز ده ✓', icon: './icon-192.png', dir: 'rtl', lang: 'ar', tag: 'shahin-test',
    });
    toast('بعتنا إشعار تجريبي');
  } catch (e) { toast('المتصفح رفض يعرض الإشعار (' + ((e && e.name) || 'error') + ')'); }
}

/* ---------- orders (staff) ---------- */
const ST_AR = { new: 'جديد', preparing: 'بيتجهز', ready: 'جاهز', done: 'تم التسليم', cancelled: 'ملغي' };
const MODE_AR = { pickup: 'استلام من المحل', delivery: 'توصيل' };

async function loadOrders() {
  const [o, l] = await Promise.all([
    sb.from('orders').select('*').order('created_at', { ascending: false }).limit(300),
    sb.from('order_items').select('*').limit(3000),
  ]);
  S.orders = o.data || [];
  S.orderLines = l.data || [];
}

async function ordersView(main) {
  if (!S.orders) { main.innerHTML = '<div class="empty">بيتحمّل…</div>'; await loadOrders(); return render(); }
  const lines = S.orderLines || [];
  const open = S.orders.filter((o) => o.status !== 'done' && o.status !== 'cancelled');
  const closed = S.orders.filter((o) => o.status === 'done' || o.status === 'cancelled').slice(0, 30);
  const card = (o) => {
    const ls = lines.filter((x) => x.order_id === o.id);
    const d = new Date(o.created_at);
    const when = d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    return `<div class="card">
      <div class="row spread"><b>طلب ${esc(o.code || '')}</b><span class="badge ${o.status === 'new' ? 'gold' : ''}">${ST_AR[o.status] || o.status}</span></div>
      <p class="muted" style="font-size:11px;margin:2px 0 6px">${esc(when)}</p>
      <p class="muted" style="font-size:11.5px;margin:0 0 8px">${esc(o.customer_name)} · <span dir="ltr">${esc(o.phone)}</span> · ${MODE_AR[o.mode] || o.mode}${o.address ? ' · ' + esc(o.address) : ''}</p>
      ${ls.map((l) => `<div class="lrow"><div class="nm"><b>${esc(l.name)}</b><span>${esc(l.label || '')}${l.label ? ' · ' : ''}${num(l.qty)} × ${l.price == null ? 'اسأل على السعر' : money(l.price)}</span></div></div>`).join('')}
      ${o.note ? `<p class="muted" style="font-size:11.5px;margin:6px 0 0">ملاحظة: ${esc(o.note)}</p>` : ''}
      <div class="row" style="gap:7px;margin-top:10px;flex-wrap:wrap">
        ${Object.keys(ST_AR).map((k) => `<button class="mini ${o.status === k ? 'on' : ''}" data-st="${o.id}|${k}">${ST_AR[k]}</button>`).join('')}
        <a class="mini" href="https://wa.me/${esc(String(o.phone).replace(/[^0-9]/g, ''))}" target="_blank" style="text-decoration:none">واتساب العميل</a>
      </div>
    </div>`;
  };
  main.innerHTML = `
    <div class="row spread" style="margin-bottom:10px"><div class="badge">${num(open.length)} طلب مفتوح</div>
      <button class="btn ghost sm" id="orefresh">تحديث</button></div>
    ${open.length ? open.map(card).join('') : '<div class="empty">مفيش طلبات مفتوحة دلوقتي.</div>'}
    ${closed.length ? `<h3 class="pg" style="margin-top:16px">طلبات خلصت<span>آخر ${num(closed.length)} طلب</span></h3>${closed.map(card).join('')}` : ''}`;
  $('#orefresh').onclick = async () => { await loadOrders(); render(); toast('تم التحديث'); };
  $$('[data-st]').forEach((b) => b.onclick = async () => {
    const [id, st] = b.dataset.st.split('|');
    const { error } = await sb.from('orders').update({ status: st, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return toast(errm(error));
    await loadOrders(); render();
  });
}


/* ================= add new work (photos + videos) ================= */
const UP = { q: [], busy: false };

function addView(main) {
  main.innerHTML = `
    <h2 class="pg">إضافة شغل جديد<span>صور وفيديو من موبايلك — بتظهر على طول في لينك العميل</span></h2>
    <div class="card">
      <input type="file" id="afile" accept="image/*,video/*" multiple style="display:none">
      <button class="btn wide" id="apick">📷 صوّر أو اختار من المعرض</button>
      <p class="vhint">تقدر تختار أكتر من صورة مرة واحدة. الفيديو بيروح قسم «شوف المحل» في لينك العميل.</p>
      <div class="f2" style="margin-top:10px">
        <div class="f"><label>القسم (للصور الجديدة)</label><input id="acat" list="acats" placeholder="هوديز">
          <datalist id="acats">${cats().map((c) => `<option value="${esc(c)}">`).join('')}</datalist></div>
        <div class="f"><label>السعر (اختياري)</label><input id="aprice" type="number" step="1" placeholder="450"></div>
      </div>
      <label class="chk"><input type="checkbox" id="aactive" checked>يظهر في الكاشير ولينك العميل</label>
    </div>
    <div id="alist"></div>
    <button class="btn wide" id="asave" disabled>ارفع وحدّث</button>`;
  const list = $('#alist');
  const paint = () => {
    if (!UP.q.length) { list.innerHTML = '<div class="empty">لسه مفيش حاجة مضافة. اضغط الزرار اللي فوق واختار صور أو فيديو.</div>'; }
    else list.innerHTML = `<div class="card"><h3>اللي هيترفع <span class="badge">${UP.q.length}</span></h3>
      <div class="upgrid">${UP.q.map((f, i) => `<div class="upcard">
        ${f.kind === 'video' ? `<div class="upv">▶</div>` : `<img src="${esc(f.preview)}" alt="">`}
        <div class="upst ${f.st}">${f.st === 'done' ? '✔ اترفع' : f.st === 'err' ? '✖ فشل' : f.st === 'up' ? 'بيرفع…' : 'جاهز'}</div>
        ${f.st === 'wait' ? `<button class="upx" data-rm="${i}">✕</button>` : ''}
      </div>`).join('')}</div>
      <p class="vhint">${UP.q.filter((f) => f.kind === 'video').length ? 'الفيديوهات هتتحول لخلفية وقسم «شوف المحل» في لينك العميل.' : ''}</p></div>`;
    $$('[data-rm]').forEach((b) => b.onclick = () => { URL.revokeObjectURL(UP.q[Number(b.dataset.rm)].preview); UP.q.splice(Number(b.dataset.rm), 1); paint(); });
    $('#asave').disabled = UP.busy || !UP.q.some((f) => f.st === 'wait');
    $('#asave').textContent = UP.busy ? 'بيرفع…' : 'ارفع وحدّث';
  };
  paint();
  $('#apick').onclick = () => $('#afile').click();
  $('#afile').onchange = (e) => {
    const fs = Array.from(e.target.files || []);
    fs.forEach((f) => {
      const kind = f.type.startsWith('video') ? 'video' : 'image';
      UP.q.push({ file: f, kind, preview: URL.createObjectURL(f), st: 'wait' });
    });
    e.target.value = '';
    paint();
  };
  $('#asave').onclick = async () => {
    if (UP.busy) return;
    const cat = ($('#acat').value || '').trim() || 'جديد';
    const price = $('#aprice').value === '' ? null : Number($('#aprice').value);
    const active = $('#aactive').checked;
    UP.busy = true; paint();
    let ok = 0, bad = 0, firstImg = '';
    const vids = [];
    for (const f of UP.q) {
      if (f.st !== 'wait') continue;
      f.st = 'up'; paint();
      try {
        const ext = (f.file.name.split('.').pop() || (f.kind === 'video' ? 'mp4' : 'jpg')).toLowerCase().replace(/[^a-z0-9]/g, '');
        const path = 'up-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
        const up = await sb.storage.from('shahin-media').upload(path, f.file, { contentType: f.file.type || 'application/octet-stream', upsert: false });
        if (up.error) throw up.error;
        const pub = sb.storage.from('shahin-media').getPublicUrl(path).data.publicUrl;
        if (f.kind === 'video') { vids.push(pub); f.st = 'done'; ok += 1; paint(); continue; }
        const nm = (f.file.name || 'قطعة جديدة').replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim() || 'قطعة جديدة';
        const ins = await sb.from('items').insert({ name: nm, category: cat, img: pub, price, variants: [], stock: 0, track_stock: true, active, sort: 0 });
        if (ins.error) throw ins.error;
        if (!firstImg) firstImg = pub;
        f.st = 'done'; ok += 1;
      } catch (err) { f.st = 'err'; bad += 1; }
      paint();
    }
    if (vids.length) {
      const cur = (S.shop && S.shop.videos) ? S.shop.videos.slice() : [];
      const next = cur.concat(vids);
      const { error } = await sb.from('settings').upsert({ key: 'shop', value: Object.assign({}, S.shop, { videos: next }), updated_at: new Date().toISOString() });
      if (error) toast('الفيديوهات اترفعت بس الحفظ رجع خطأ: ' + errm(error));
      else S.shop = Object.assign({}, S.shop, { videos: next });
    }
    UP.busy = false;
    await loadAll();
    UP.q = UP.q.filter((f) => f.st === 'err');
    render();
    toast(bad ? 'خلص: ' + ok + ' تمام و' + bad + ' فشل' : 'اترفع ' + ok + ' — ظاهر دلوقتي في لينك العميل');
  };
}

/* ================= public shop ================= */
const PUB = { menu: [], st: {}, cart: [], cat: null, done: null, mode: 'pickup' };

function pubMoney(n) { return n == null || n === '' || isNaN(Number(n)) ? 'اسأل على السعر' : num(n) + ' ج.م'; }
function pubPriceOf(it) {
  const ps = vs(it).map(vp).filter((x) => x != null);
  if (!ps.length) return null;
  return Math.min(...ps);
}
function pubWa() {
  const wa = (PUB.st.whatsapp || '+201151012426').replace(/[^0-9]/g, '');
  return wa;
}
function orderText() {
  const lines = PUB.cart.map((l, i) => `${i + 1}. ${l.name}${l.label ? ' — ' + l.label : ''} — الكمية ${l.qty}${l.price != null ? ' — ' + num(l.price * l.qty) + ' ج.م' : ''}`);
  const total = PUB.cart.reduce((a, l) => a + (l.price != null ? l.price * l.qty : 0), 0);
  return 'طلب من SHAHIN Store\n' + lines.join('\n') + (total ? '\nالإجمالي: ' + num(total) + ' ج.م' : '') + '\n\nمحتاج تأكيد المقاسات والأسعار.';
}
function waLink(text) { return 'https://wa.me/' + pubWa() + '?text=' + encodeURIComponent(text); }

async function pubBoot() {
  document.body.classList.add('public');
  $('#app').innerHTML = '<div class="boot"><div class="mark">S</div><div class="nm">SHAHIN</div><div class="ld">بيتحمّل…</div></div>';
  const [m, s] = await Promise.all([sb.rpc('public_menu'), sb.rpc('public_settings'), loadMediaMap()]);
  PUB.menu = Array.isArray(m.data) ? m.data : [];
  PUB.st = (s.data && typeof s.data === 'object') ? s.data : {};
  pubRender();
}

function pubRender() {
  const cats = [];
  PUB.menu.forEach((it) => { if (!cats.includes(it.category)) cats.push(it.category); });
  const list = PUB.menu.filter((it) => !PUB.cat || it.category === PUB.cat);
  const vids = (PUB.st.videos || []).filter(Boolean);
  const hero = vids[0];
  const rest = vids.slice(1);
  const shopName = PUB.st.name || 'SHAHIN Store';
  $('#app').innerHTML = `
  <div class="pubwrap">
    <div class="pubhead">
      <div class="mark">S</div>
      <div class="tt"><b>SHAHIN</b><span>STORE</span></div>
      <a class="wa" href="${waLink('أهلاً، عايز أستفسر عن قطع من SHAHIN Store')}" target="_blank">واتساب</a>${PUB.adminEntry ? '<a class="wa" href="./?admin=1" style="background:#191919;color:#F0D68C;border:1px solid #8A7233">دخول المحل</a>' : ""}
    </div>
    ${PUB.st.hours ? `<div class="pubhours">مواعيد العمل: ${esc(PUB.st.hours)}</div>` : ''}
    <div class="pubhero">
      ${hero ? `<video id="heroV" src="${esc(media(hero))}" poster="${esc(PUB.st.hero_poster || '')}" muted autoplay loop playsinline webkit-playsinline preload="auto"></video>
      <button class="heroplay" id="heroPlay" hidden aria-label="تشغيل الفيديو">▶</button>
      <button class="herosnd" id="heroSnd" aria-label="الصوت">🔇</button>` : ''}
      <div class="in">
        <div class="s">S</div>
        <h1>SHAHIN</h1><span class="st">STORE</span>
        <div class="sl">“Style Starts Here.”<small>We Don't follow Fashion — we create it</small></div>
        <div class="cta">
          <a class="btn" href="#catalog" style="text-decoration:none;text-align:center">شوف الكولكشن</a>
          <a class="btn ghost" href="${waLink('أهلاً، عايز أطلب من SHAHIN Store')}" target="_blank" style="text-decoration:none;text-align:center">اطلب على واتساب</a>
        </div>
      </div>
    </div>

    <div class="pubsec" id="catalog">
      <h2>الكولكشن</h2>
      <p class="sub">قطع من المحل — الصور حقيقية من الرفوف</p>
      <div class="cats" style="padding-top:0">
        <button class="cat ${!PUB.cat ? 'on' : ''}" data-pcat="">الكل</button>
        ${cats.map((c) => `<button class="cat ${PUB.cat === c ? 'on' : ''}" data-pcat="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
      ${PUB.done ? `<div class="card"><h3>تم استلام طلبك ✓</h3>
          <p style="font-size:12.5px;margin:0 0 8px">رقم الطلب <b>${esc(PUB.done.code)}</b> — هنكلمك على <span dir="ltr">${esc(PUB.done.phone)}</span> لتأكيد المقاسات والسعر.</p>
          <div id="pstat">${pubSteps(PUB.done.st || 'new')}</div>
          <button class="btn ghost wide" id="pstatbtn" style="margin-top:8px">تحديث حالة الطلب</button>
          <a class="btn wide" href="${PUB.done.wa}" target="_blank" style="text-decoration:none;display:block;text-align:center;margin-top:8px">ابعت الطلب على واتساب كمان</a>
          <button class="btn ghost wide" id="pubagain" style="margin-top:8px">اطلب تاني</button></div>` : ''}
      ${list.length ? `<div class="grid">${list.map((it) => {
        const p = pubPriceOf(it);
        return `<button class="it" data-padd="${it.id}">
          ${it.img ? `<img src="${esc(media(it.img))}" alt="${esc(it.name)}" loading="lazy">` : `<div style="aspect-ratio:3/4;background:var(--card2)"></div>`}
          <div class="body"><b>${esc(it.name)}</b><div dir="ltr" style="font-size:10.5px;color:#D8B45A;text-align:right;margin:2px 0 1px">${esc(it.code || "")}</div><div class="pr">${p == null ? 'اسأل على السعر' : 'من ' + num(p) + ' ج.م'}</div>
            <span class="ask">اطلب ›</span></div></button>`;
      }).join('')}</div>` : `<div class="empty">الكتالوج لسه فاضي — صاحب المحل بيضيف القطع.</div>`}
      ${PUB.cart.length ? `<div class="cartbar" style="bottom:14px"><div class="in"><b>${num(PUB.cart.reduce((a, l) => a + l.qty, 0))}</b>
        <div class="t">في السلة</div><button id="pubcheck">تمّ الطلب</button></div></div>` : ''}
    </div>

    ${rest.length ? `<div class="pubsec"><h2>شوف المحل</h2><p class="sub">فيديوهات من داخل SHAHIN Store</p>
      <div class="pvids">${rest.map((v) => `<video src="${esc(media(v))}" muted loop playsinline preload="metadata" controls></video>`).join('')}</div></div>` : ''}

    <div class="pubsec" id="mystatus">
      <h2>حالة طلبي</h2>
      <p class="sub">اكتب رقم الطلب اللي وصلك وشوف وصل لفين</p>
      <div class="f"><input id="pcode" dir="ltr" placeholder="O001"></div>
      <button class="btn wide" id="pcodebtn">اعرف حالة الطلب</button>
      <div id="pcoderes"></div>
    </div>

    <div class="puffoot">
      <div class="fl">SHAHIN STORE</div>
      ${PUB.st.address ? `<div>${esc(PUB.st.address)}</div>` : ''}
      ${PUB.st.phone ? `<div>مكالمات: <span dir="ltr">${esc(PUB.st.phone)}</span></div>` : ''}
      <div style="margin-top:8px">الطلب على واتساب: <span dir="ltr">${esc(PUB.st.whatsapp || '+201151012426')}</span></div>
      <div style="margin-top:10px;font-family:'Playfair Display',serif;font-style:italic;color:var(--golddim)">“Style Starts Here.”</div>
      <div class="credit">Designed by Dr. Bahrawy</div>
    </div>
  </div>`;
  const hv = $('#heroV');
  if (hv) {
    const snd = $('#heroSnd');
    const setSnd = () => { if (snd) snd.textContent = hv.muted ? '🔇' : '🔊'; };
    const unmute = () => { try { hv.muted = false; const p = hv.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} setSnd(); };
    hv.addEventListener('volumechange', setSnd);
    if (snd) snd.onclick = (e) => {
      e.stopPropagation();
      if (hv.muted) unmute();
      else { hv.muted = true; setSnd(); }
    };
    let userSetSound = false;
    if (snd) snd.addEventListener('click', () => { userSetSound = true; });
    ['touchstart', 'click', 'scroll', 'keydown'].forEach((ev) =>
      document.addEventListener(ev, () => { if (!userSetSound && hv.muted) unmute(); }, { once: true, passive: true }));
    setSnd();
    const pl = $('#heroPlay');
    const showBtn = () => { if (pl) pl.hidden = false; };
    const hideBtn = () => { if (pl) pl.hidden = true; };
    const tryPlay = () => { try { hv.muted = true; const p = hv.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
    hv.addEventListener('playing', hideBtn);
    hv.addEventListener('play', hideBtn);
    hv.addEventListener('pause', () => { if (!hv.ended) showBtn(); });
    tryPlay();
    ['touchstart', 'click', 'scroll', 'keydown'].forEach((ev) =>
      document.addEventListener(ev, () => { if (hv.paused) tryPlay(); }, { once: true, passive: true }));
    setTimeout(() => { if (hv.paused) showBtn(); }, 1500);
    if (pl) pl.onclick = (e) => { e.stopPropagation(); tryPlay(); };
  }
  $$('[data-pcat]').forEach((b) => b.onclick = () => { PUB.cat = b.dataset.pcat || null; pubRender(); });
  $$('[data-padd]').forEach((b) => b.onclick = () => pubAdd(PUB.menu.find((x) => x.id === b.dataset.padd)));
  const ck = $('#pubcheck'); if (ck) ck.onclick = pubCheckout;
  const pcb = $('#pcodebtn'); if (pcb) pcb.onclick = () => pubCheckStatus();
  const psb = $('#pstatbtn'); if (psb) psb.onclick = () => pubCheckStatus(PUB.done && PUB.done.code);
  const ag = $('#pubagain'); if (ag) ag.onclick = () => { PUB.done = null; PUB.cart = []; pubRender(); };
}

const PUB_ST = { new: 1, preparing: 2, ready: 3, done: 4, cancelled: 0 };
const PUB_ST_T = { new: 'اتستلم طلبك ✓', preparing: 'طلبك بيتجهز', ready: 'جاهز للاستلام', done: 'تم التسليم', cancelled: 'الطلب ملغي' };
const PUB_ST_D = { new: 'المحل استلم طلبك وهيكلمك على التليفون لتأكيد المقاسات والسعر.', preparing: 'المحل بيجهز طلبك دلوقتي.', ready: 'طلبك جاهز — تقدر تيجي تستلمه من المحل.', done: 'شكراً ليك، الطلب اتسلّم.', cancelled: 'الطلب اتلغى. كلّم المحل لو محتاج توضيح.' };
function pubSteps(st) {
  const i = PUB_ST[st] == null ? 1 : PUB_ST[st];
  const steps = [['اتستلم', 1], ['بيتجهز', 2], ['جاهز للاستلام', 3]];
  return `<div class="steps">${steps.map((s) => `<div class="stp ${i >= s[1] ? 'on' : ''}"><i></i><span>${s[0]}</span></div>`).join('')}</div>
    <p class="stline"><b>${esc(PUB_ST_T[st] || 'طلبك عندنا')}</b><br><span class="muted">${esc(PUB_ST_D[st] || '')}</span></p>`;
}
async function pubCheckStatus(code) {
  const fromDone = !!code;
  const c = String(fromDone ? code : (($('#pcode') && $('#pcode').value) || '')).trim().toUpperCase();
  const box = fromDone ? $('#pstat') : $('#pcoderes');
  if (!c) return toast('اكتب رقم الطلب');
  if (box) box.innerHTML = '<p class="muted" style="font-size:12px">بيدوّر…</p>';
  const { data, error } = await sb.rpc('public_order_status', { p_code: c });
  if (error) { if (box) box.innerHTML = ''; return toast(errm(error)); }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) { if (box) box.innerHTML = '<p class="muted" style="font-size:12px">مفيش طلب بالرقم ده. اتأكد من الرقم اللي وصلك.</p>'; return; }
  if (box) box.innerHTML = pubSteps(row.status);
  if (fromDone && PUB.done) PUB.done.st = row.status;
}

function pubAdd(it) {
  if (!it) return;
  const v = vs(it);
  if (v.length) {
    const m = modal(`<h3><span>${esc(it.name)}</span><button class="x" data-close="1">✕</button></h3>
      <p class="muted" style="margin:0 0 8px;font-size:12px">${it.code ? 'كود القطعة <b dir="ltr" style="color:#F0D68C">' + esc(it.code) + '</b> — ' : ""}اختار المقاس / اللون</p>
      <div class="sizebtns">${v.map((x, i) => `<button data-pv="${i}">
        ${esc(labelOf(x) || 'مقاس واحد')}<small>${vp(x) != null ? money(vp(x)) : 'اسأل على السعر'}</small></button>`).join('')}</div>`);
    $$('[data-pv]', m).forEach((b) => b.onclick = () => { pubPush(it, v[Number(b.dataset.pv)]); m.remove(); });
    return;
  }
  pubPush(it, null);
}

function pubPush(it, v) {
  const label = v ? labelOf(v) : '';
  const price = v ? vp(v) : (it.price == null ? null : Number(it.price));
  const key = it.id + '|' + label;
  const line = PUB.cart.find((l) => l.key === key);
  if (line) { if (line.qty >= 20) return toast('الكمية كبيرة'); line.qty += 1; }
  else {
    if (PUB.cart.length >= 25) return toast('السلة كبيرة أوي');
    PUB.cart.push({ key, id: it.id, name: it.name, label, price, qty: 1, s: v ? v.s || '' : '', c: v ? v.c || '' : '' });
  }
  toast('اتضاف للسلة');
  pubRender();
}

function pubCheckout() {
  const total = PUB.cart.reduce((a, l) => a + (l.price != null ? l.price * l.qty : 0), 0);
  const m = modal(`<h3><span>إتمام الطلب</span><button class="x" data-close="1">✕</button></h3>
    ${PUB.cart.map((l) => `<div class="cartline"><div class="nm"><b>${esc(l.name)}</b><span>${esc(l.label)}${l.label ? ' · ' : ''}${num(l.qty)} × ${l.price == null ? 'اسأل على السعر' : money(l.price)}</span></div>
      <div class="qty"><button data-pm="${esc(l.key)}">−</button><b>${num(l.qty)}</b><button data-pp="${esc(l.key)}">+</button></div></div>`).join('')}
    <div class="f" style="margin-top:10px"><label>الاسم</label><input id="pn" placeholder="اسمك"></div>
    <div class="f"><label>رقم التليفون</label><input id="pp" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx"></div>
    <div class="f"><label>طريقة الاستلام</label>
      <div class="f2"><button class="btn ghost sm" id="mpick">استلام من المحل</button><button class="btn ghost sm" id="mdel">توصيل</button></div></div>
    <div class="f" id="addrbox" style="display:none"><label>العنوان للتوصيل</label><input id="pa" placeholder="الشارع والعلامة المميزة"></div>
    <div class="f"><label>ملاحظة (اختياري)</label><input id="pnote" placeholder="المقاس اللي محتاجه، لون تاني..."></div>
    ${total ? `<div class="total"><span>الإجمالي (الأسعار المتاحة)</span><b>${money(total)}</b></div>` : '<p class="muted" style="font-size:11.5px">الأسعار بتتأكد على واتساب.</p>'}
    <button class="btn wide" id="psend">تأكيد الطلب</button>
    <p class="muted" style="font-size:11px;text-align:center;margin:8px 0 0">الطلب هيوصل للمحل، وهيتفتح واتساب برسالة جاهزة.</p>`);
  $$('[data-pp]', m).forEach((b) => b.onclick = () => { const l = PUB.cart.find((x) => x.key === b.dataset.pp); l.qty += 1; m.remove(); pubCheckout(); });
  $$('[data-pm]', m).forEach((b) => b.onclick = () => { const l = PUB.cart.find((x) => x.key === b.dataset.pm); l.qty -= 1; if (l.qty <= 0) PUB.cart = PUB.cart.filter((x) => x.key !== l.key); m.remove(); pubCheckout(); });
  $('#mpick', m).onclick = () => { PUB.mode = 'pickup'; $('#addrbox', m).style.display = 'none'; };
  $('#mdel', m).onclick = () => { PUB.mode = 'delivery'; $('#addrbox', m).style.display = ''; };
  $('#psend', m).onclick = async () => {
    const name = $('#pn', m).value.trim();
    const phone = $('#pp', m).value.trim();
    const address = ($('#pa', m) && $('#pa', m).value.trim()) || '';
    const note = $('#pnote', m).value.trim();
    if (name.length < 2) return toast('اكتب اسمك');
    if (phone.replace(/\D/g, '').length < 8) return toast('رقم التليفون مش صحيح');
    if (PUB.mode === 'delivery' && address.length < 4) return toast('اكتب العنوان للتوصيل');
    const btn = $('#psend', m); btn.disabled = true; btn.textContent = 'بيبعت…';
    const payload = PUB.cart.map((l) => ({ id: l.id, s: l.s || '', c: l.c || '', qty: l.qty }));
    const wa = waLink(orderText() + '\n\nالاسم: ' + name + '\nالتليفون: ' + phone + (address ? '\nالعنوان: ' + address : '') + (note ? '\nملاحظة: ' + note : ''));
    const { data, error } = await sb.rpc('place_order', { p_name: name, p_phone: phone, p_note: note, p_mode: PUB.mode, p_address: address, p_items: payload });
    if (error) { toast(errm(error)); btn.disabled = false; btn.textContent = 'تأكيد الطلب'; return; }
    m.remove();
    PUB.done = { code: (data && data.code) || '', phone, wa, st: 'new' };
    PUB.cart = [];
    pubRender();
    window.open(wa, '_blank');
  };
}

/* ---------- تحديث الـ service worker تلقائيًا ---------- */
function swAutoUpdate() {
  if (!('serviceWorker' in navigator)) return;
  const had = !!navigator.serviceWorker.controller;
  let done = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had || done) return;
    done = true;
    try { location.reload(); } catch (e) {}
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
    try { reg.update(); } catch (e) {}
    if (reg.waiting) { try { reg.waiting.postMessage('SKIP_WAITING'); } catch (e) {} }
  }).catch(() => {});
}

/* ---------- init ---------- */
const Q = new URLSearchParams(location.search);
const FORCE_ADMIN = Q.get('admin') === '1';
const SHOP_MODE = !FORCE_ADMIN && (Q.get('shop') === '1' || /shop\.html$/i.test(location.pathname));
swAutoUpdate();
if (SHOP_MODE) pubBoot();
else boot();
window.addEventListener('hashchange', () => {
  if (location.hash === '#catalog') { const el = document.getElementById('catalog'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }
});
