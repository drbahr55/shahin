/* SHAHIN Store — «ضيف على شاشتك» (برنامج المحل + المتجر) — ظاهر دايمًا */
const ICQ = new URLSearchParams(location.search);
const IC_SHOP = ICQ.get('shop') === '1' || /shop\.html$/i.test(location.pathname);
const icIsStorePage = () => IC_SHOP || !!document.querySelector('.pubwrap');
const icStandalone = () => (navigator.standalone === true) || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
const icIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const icInApp = () => /(FBAN|FBAV|FB_IAB|Instagram|Line|WhatsApp|Snapchat|TikTok|Twitter)/i.test(navigator.userAgent);
let icDeferred = null;

if (IC_SHOP) {
  try {
    const l = document.querySelector('link[rel="manifest"]');
    if (l) l.setAttribute('href', 'manifest-shop.webmanifest');
  } catch (e) {}
}
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); icDeferred = e; });

function icStyle() {
  if (document.getElementById('ic-css')) return;
  const s = document.createElement('style');
  s.id = 'ic-css';
  s.textContent = `
  #icChip{position:fixed;inset-inline:14px;bottom:${IC_SHOP ? '14px' : '78px'};z-index:60;
    display:flex;align-items:center;justify-content:center;gap:9px;padding:12px 14px;border-radius:15px;
    background:linear-gradient(180deg,#F0D68C,#D8B45A);color:#141007;border:1px solid #F7E7B0;
    font-family:"Noto Kufi Arabic",system-ui,sans-serif;font-size:12.5px;font-weight:700;line-height:1;
    box-shadow:0 10px 28px rgba(0,0,0,.55);cursor:pointer}
  #icChip .ic{font-size:16px;line-height:1}
  #icChip:active{transform:scale(.98)}
  #icWrap{position:fixed;inset:0;z-index:90;background:rgba(4,4,5,.72);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);
    display:flex;align-items:flex-end;justify-content:center;padding:0 0 env(safe-area-inset-bottom)}
  #icCard{width:100%;max-width:460px;background:#111113;border:1px solid #8A7233;border-top-left-radius:22px;border-top-right-radius:22px;
    padding:18px 16px 20px;font-family:"Noto Kufi Arabic",system-ui,sans-serif;color:#EDE7DA}
  #icCard h3{margin:0 0 4px;font-size:15px;color:#F0D68C}
  #icCard p{margin:0 0 10px;font-size:12px;color:#9C968A;line-height:1.8}
  #icCard .step{display:flex;gap:9px;align-items:flex-start;font-size:12.5px;line-height:1.9;margin:0 0 6px}
  #icCard .step b{color:#F0D68C;min-width:18px;display:inline-block}
  #icCard .warn{background:rgba(216,180,90,.10);border:1px solid #8A7233;border-radius:12px;padding:10px 12px;font-size:12px;color:#F0D68C;line-height:1.85;margin:0 0 10px}
  #icCard button{width:100%;margin-top:6px;padding:13px;border-radius:14px;border:1px solid #2A2A30;background:#191919;color:#EDE7DA;
    font-family:inherit;font-size:13px;font-weight:700}
  #icCard button.gold{background:linear-gradient(180deg,#F0D68C,#D8B45A);color:#141007;border-color:#F7E7B0}
  `;
  document.head.appendChild(s);
}

function icModal() {
  const wrap = document.createElement('div');
  wrap.id = 'icWrap';
  const storePage = icIsStorePage();
  const what = storePage ? 'المتجر' : 'البرنامج';
  const steps = icIOS()
    ? `<div class="step"><b>1</b><span>افتح اللينك في <b>Safari</b> (مش من واتساب أو فيسبوك).</span></div>
       <div class="step"><b>2</b><span>اضغط زر <b>المشاركة</b> تحت (المربع اللي فيه سهم فوق).</span></div>
       <div class="step"><b>3</b><span>اختار <b>«إضافة إلى الشاشة الرئيسية»</b> ← <b>إضافة</b>.</span></div>
       <div class="step"><b>4</b><span>افتح ${what} من الأيقونة الجديدة على شاشتك.</span></div>`
    : `<div class="step"><b>1</b><span>افتح اللينك في <b>Chrome</b>.</span></div>
       <div class="step"><b>2</b><span>اضغط <b>الثلاث نقط</b> فوق على اليمين.</span></div>
       <div class="step"><b>3</b><span>اختار <b>«إضافة إلى الشاشة الرئيسية»</b> أو <b>«تثبيت التطبيق»</b>.</span></div>
       <div class="step"><b>4</b><span>افتح ${what} من الأيقونة الجديدة على شاشتك.</span></div>`;
  const warn = icInApp()
    ? `<div class="warn">انت فاتح اللينك جوه متصفح تطبيق. لازم تفتحه في Safari أو Chrome الأول، وبعدين تضيفه للشاشة الرئيسية.</div>`
    : '';
  wrap.innerHTML = `<div id="icCard">
      <h3>ضيف ${what} على شاشتك</h3>
      <p>${storePage ? 'كده تفتح شاهين ستور بضغطة واحدة، زي أي تطبيق على موبايلك.' : 'كده تفتح برنامج إدارة المحل بضغطة واحدة، زي أي تطبيق على موبايلك.'}</p>
      ${warn}${steps}
      ${icDeferred ? '<button class="gold" id="icGo">ضيف دلوقتي</button>' : ''}
      <button id="icClose">تمام</button>
    </div>`;
  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  wrap.querySelector('#icClose').onclick = close;
  const go = wrap.querySelector('#icGo');
  if (go) go.onclick = async () => { close(); try { icDeferred.prompt(); icDeferred = null; } catch (e) {} };
}

function icChip() {
  if (icStandalone() || document.getElementById('icChip')) return;
  const storePage = icIsStorePage();
  if (storePage) {
    try {
      const l = document.querySelector('link[rel="manifest"]');
      if (l && !/manifest-shop\.webmanifest/.test(l.getAttribute('href') || '')) l.setAttribute('href', 'manifest-shop.webmanifest');
    } catch (e) {}
  }
  icStyle();
  const b = document.createElement('button');
  b.id = 'icChip';
  b.innerHTML = `<span class="ic">⬇</span><span>${storePage ? 'ضيف المتجر على شاشتك' : 'ضيف البرنامج على شاشتك'}</span>`;
  b.onclick = () => { icStyle(); icModal(); };
  document.body.appendChild(b);
}

const icBoot = () => setTimeout(icChip, 1200);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', icBoot); else icBoot();
setTimeout(icChip, 3500);
