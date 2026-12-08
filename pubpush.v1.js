/* SHAHIN Store — العميل يفعّل إشعارات الجديد (صنف جديد ينزل في المتجر) */
const PP_VAPID = 'BEB_DkUEK3Ai7DCgvGALNE_ktZEy8AO5OXR8V6b0bLKtUYmyer_E-vvsfJfwecD32hr0vUqQWfgfpJzm0Xyadhk';
const PP_SB = 'https://xiosgjflznjnqaspqjkm.supabase.co';
const PP_KEY = 'sb_publishable_KFKdEFnZhpyT2QUzfpt4cQ_DOYKLMgU';

const ppIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ppStandalone = () => navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
const ppInApp = () => /(FBAN|FBAV|FB_IAB|Instagram|Line|WhatsApp|Snapchat|TikTok|Twitter)/i.test(navigator.userAgent);
const ppB64 = (b) => {
  const pad = '='.repeat((4 - (b.length % 4)) % 4);
  const s = (b + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(s);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

let PP_BTN = null, PP_ST = null;
function ppSet(msg, ok) {
  if (PP_ST) { PP_ST.textContent = msg || ''; PP_ST.style.color = ok ? '#9C968A' : '#E0B48C'; }
}
function ppDone() {
  if (PP_BTN) { PP_BTN.textContent = 'الإشعارات مفعّلة ✓'; PP_BTN.classList.add('on'); }
  ppSet('هيوصلك إشعار أول ما ينزل جديد في المتجر.', true);
}

async function ppSubscribe() {
  if (!window.isSecureContext || !('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    ppSet('المتصفح ده مش بيدعم الإشعارات — جرّب Safari أو Chrome.'); return;
  }
  if (ppInApp()) { ppSet('افتح اللينك في Safari أو Chrome (مش جوه واتساب/فيسبوك) عشان تفعّل الإشعارات.'); return; }
  if (ppIOS() && !ppStandalone()) { ppSet('على الآيفون: ضيف المتجر على الشاشة الرئيسية الأول (من Safari ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية»)، وبعدها افتحه من الأيقونة الجديدة وفعّل الإشعارات.'); return; }
  let perm = Notification.permission;
  if (perm === 'default') { try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; } }
  if (perm !== 'granted') { ppSet('الإشعارات مرفوضة — لازم تسمح بها من إعدادات المتصفح للموقع ده، وبعدها جرّب تاني.'); return; }
  ppSet('بنجهّز الإشعارات…', true);
  let ready = null;
  try {
    await navigator.serviceWorker.register('./sw.js');
    ready = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 12000))]);
  } catch (e) { ready = null; }
  if (!ready) { ppSet('خدمة الإشعارات مش جاهزة — اقفل الصفحة وافتحها تاني وجرّب.'); return; }
  let sub = null;
  try { sub = await ready.pushManager.getSubscription(); } catch (e) { sub = null; }
  if (!sub) {
    try { sub = await ready.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ppB64(PP_VAPID) }); }
    catch (e) { ppSet('مش قادر أفعّل الإشعارات على الجهاز ده (' + ((e && e.name) || 'error') + ').'); return; }
  }
  const j = sub.toJSON();
  let res = null;
  try {
    res = await fetch(PP_SB + '/rest/v1/push_subscriptions', {
      method: 'POST',
      headers: { apikey: PP_KEY, Authorization: 'Bearer ' + PP_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, ua: navigator.userAgent, audience: 'customer' }),
    });
  } catch (e) { res = null; }
  if (res && (res.ok || res.status === 409)) { ppDone(); return; }
  ppSet('مش قادر أحفظ الاشتراك' + (res ? ' (' + res.status + ')' : '') + ' — جرّب تاني.');
}

async function ppCheck() {
  try {
    if (!('serviceWorker' in navigator)) return;
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return;
    const sub = await reg.pushManager.getSubscription();
    if (sub && Notification.permission === 'granted') ppDone();
  } catch (e) { /* ignore */ }
}

function ppBuild() {
  const card = document.createElement('div');
  card.className = 'pubsec';
  card.id = 'ppnotify';
  card.innerHTML = `
    <h2>إشعارات الجديد</h2>
    <p class="sub">فعّل الإشعارات وهتوصلك أول ما ينزل صنف جديد في SHAHIN Store</p>
    <button id="ppbtn" type="button" style="width:100%;padding:13px 14px;border-radius:14px;border:1px solid #8A7233;background:rgba(216,180,90,.12);color:#F0D68C;font-family:'Noto Kufi Arabic',system-ui,sans-serif;font-size:13.5px;font-weight:700">🔔 فعّل إشعارات الجديد</button>
    <p id="ppstate" style="font-size:11.5px;line-height:1.8;color:#9C968A;margin:8px 2px 0"></p>`;
  PP_BTN = card.querySelector('#ppbtn');
  PP_ST = card.querySelector('#ppstate');
  PP_BTN.onclick = () => ppSubscribe();
  const wrap = document.querySelector('.pubwrap');
  const anchor = document.getElementById('howto') || document.getElementById('mystatus') || document.querySelector('.puffoot');
  if (wrap && anchor && anchor.parentNode) anchor.parentNode.insertBefore(card, anchor);
  else if (wrap) wrap.appendChild(card);
  ppCheck();
}

/* زر كمان جوه شيت «ضيف على شاشتك» */
function ppChipBtn() {
  const c = document.getElementById('icCard');
  if (!c || c.querySelector('#ppchip')) return;
  const close = c.querySelector('#icClose');
  const b = document.createElement('button');
  b.id = 'ppchip';
  b.textContent = '🔔 فعّل إشعارات الجديد';
  b.style.cssText = 'margin-top:8px;width:100%;padding:11px 12px;border-radius:12px;border:1px solid #8A7233;background:rgba(216,180,90,.12);color:#F0D68C;font-family:"Noto Kufi Arabic",system-ui,sans-serif;font-size:12.5px;font-weight:700';
  b.onclick = () => { PP_BTN = b; PP_ST = null; ppSubscribe(); };
  if (close && close.parentNode) close.parentNode.insertBefore(b, close);
  else c.appendChild(b);
}

function ppBoot() {
  const shop = document.querySelector('.pubwrap') || new URLSearchParams(location.search).get('shop') === '1' || /shop\.html$/i.test(location.pathname);
  if (!shop) return;
  if (!document.getElementById('ppnotify')) ppBuild();
  ppChipBtn();
}

ppBoot();
const ppMO = new MutationObserver(() => { if (!document.getElementById('ppnotify')) ppBoot(); else ppChipBtn(); });
ppMO.observe(document.body, { childList: true, subtree: true });
setTimeout(ppBoot, 1500);
setTimeout(ppBoot, 4000);
