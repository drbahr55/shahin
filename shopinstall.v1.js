/* SHAHIN Store — «ضيف المتجر على شاشتك» (صفحة العميل فقط) */
const isShop = new URLSearchParams(location.search).get('shop') === '1';
if (isShop) {
  // 1) مانيفست المتجر (يفتح كتطبيق على مسار المتجر)
  try {
    const l = document.querySelector('link[rel="manifest"]');
    if (l) l.setAttribute('href', 'manifest-shop.webmanifest');
  } catch (e) {}

  const standalone = () => (navigator.standalone === true) || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inApp = () => /(FBAN|FBAV|FB_IAB|Instagram|Line|WhatsApp|Snapchat|TikTok|Twitter)/i.test(navigator.userAgent);
  let deferred = null;

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });

  function style() {
    if (document.getElementById('sh-inst-css')) return;
    const s = document.createElement('style');
    s.id = 'sh-inst-css';
    s.textContent = `
    #shInstChip{position:fixed;inset-inline:16px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:60;
      display:flex;align-items:center;justify-content:center;gap:9px;padding:13px 16px;border-radius:16px;
      background:linear-gradient(180deg,#F0D68C,#D8B45A);color:#141007;border:1px solid #F7E7B0;
      font-family:"Noto Kufi Arabic",system-ui,sans-serif;font-size:13.5px;font-weight:700;line-height:1;
      box-shadow:0 10px 30px rgba(0,0,0,.55);cursor:pointer}
    #shInstChip .ic{font-size:17px;line-height:1}
    #shInstChip:active{transform:scale(.98)}
    #shInstWrap{position:fixed;inset:0;z-index:80;background:rgba(4,4,5,.72);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);
      display:flex;align-items:flex-end;justify-content:center;padding:0 0 env(safe-area-inset-bottom)}
    #shInstCard{width:100%;max-width:460px;background:#111113;border:1px solid #8A7233;border-top-left-radius:22px;border-top-right-radius:22px;
      padding:18px 16px 20px;font-family:"Noto Kufi Arabic",system-ui,sans-serif;color:#EDE7DA}
    #shInstCard h3{margin:0 0 4px;font-size:15px;color:#F0D68C}
    #shInstCard p{margin:0 0 10px;font-size:12px;color:#9C968A;line-height:1.8}
    #shInstCard .step{display:flex;gap:9px;align-items:flex-start;font-size:12.5px;line-height:1.9;margin:0 0 6px}
    #shInstCard .step b{color:#F0D68C;min-width:18px;display:inline-block}
    #shInstCard .warn{background:rgba(216,180,90,.10);border:1px solid #8A7233;border-radius:12px;padding:10px 12px;font-size:12px;color:#F0D68C;line-height:1.85;margin:0 0 10px}
    #shInstCard button{width:100%;margin-top:6px;padding:13px;border-radius:14px;border:1px solid #2A2A30;background:#191919;color:#EDE7DA;
      font-family:inherit;font-size:13px;font-weight:700}
    #shInstCard button.gold{background:linear-gradient(180deg,#F0D68C,#D8B45A);color:#141007;border-color:#F7E7B0}
    `;
    document.head.appendChild(s);
  }

  function modal() {
    const wrap = document.createElement('div');
    wrap.id = 'shInstWrap';
    const ios = isIOS();
    const steps = ios
      ? `<div class="step"><b>1</b><span>افتح اللينك في <b>Safari</b> (مش من واتساب أو فيسبوك).</span></div>
         <div class="step"><b>2</b><span>اضغط زر <b>المشاركة</b> تحت (المربع اللي فيه سهم فوق).</span></div>
         <div class="step"><b>3</b><span>اختار <b>«إضافة إلى الشاشة الرئيسية»</b> ← <b>إضافة</b>.</span></div>
         <div class="step"><b>4</b><span>افتح المتجر من الأيقونة الجديدة على شاشتك.</span></div>`
      : `<div class="step"><b>1</b><span>افتح اللينك في <b>Chrome</b>.</span></div>
         <div class="step"><b>2</b><span>اضغط <b>الثلاث نقط</b> فوق على اليمين.</span></div>
         <div class="step"><b>3</b><span>اختار <b>«إضافة إلى الشاشة الرئيسية»</b> أو <b>«تثبيت التطبيق»</b>.</span></div>
         <div class="step"><b>4</b><span>افتح المتجر من الأيقونة الجديدة على شاشتك.</span></div>`;
    const warn = inApp()
      ? `<div class="warn">انت فاتح اللينك جوه متصفح تطبيق. لازم تفتحه في Safari أو Chrome الأول، وبعدين تضيفه للشاشة الرئيسية.</div>`
      : '';
    wrap.innerHTML = `<div id="shInstCard">
        <h3>ضيف المتجر على شاشتك</h3>
        <p>كده تفتح شاهين ستور بضغطة واحدة، زي أي تطبيق على موبايلك.</p>
        ${warn}${steps}
        ${deferred ? '<button class="gold" id="shInstGo">ضيف المتجر دلوقتي</button>' : ''}
        <button id="shInstClose">تمام</button>
      </div>`;
    document.body.appendChild(wrap);
    const close = () => { wrap.remove(); try { localStorage.setItem('sh_inst_seen', '1'); } catch (e) {} };
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    wrap.querySelector('#shInstClose').onclick = close;
    const go = wrap.querySelector('#shInstGo');
    if (go) go.onclick = async () => { close(); try { deferred.prompt(); deferred = null; } catch (e) {} };
  }

  function chip() {
    if (standalone() || document.getElementById('shInstChip')) return;
    try { if (localStorage.getItem('sh_inst_seen') === '1') return; } catch (e) {}
    style();
    const b = document.createElement('button');
    b.id = 'shInstChip';
    b.innerHTML = '<span class="ic">⬇</span><span>ضيف المتجر على شاشتك</span>';
    b.onclick = () => { if (deferred) { deferred.prompt().catch(() => modal()); deferred = null; } else { style(); modal(); } };
    document.body.appendChild(b);
  }

  const boot = () => setTimeout(chip, 1400);
  if (document.readyState === 'complete' || document.readyState === 'interactive') boot();
  else document.addEventListener('DOMContentLoaded', boot);
  setTimeout(chip, 3500);
}
