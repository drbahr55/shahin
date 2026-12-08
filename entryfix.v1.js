/* SHAHIN Store — شبكة أمان: لو العميل فتح البرنامج بدل المتجر */
const isShopMode = new URLSearchParams(location.search).get('shop') === '1' || /shop\.html$/i.test(location.pathname);
if (!isShopMode) {
  const tryFix = () => {
    const app = document.getElementById('app');
    if (!app) return false;
    const looksLogin = !!app.querySelector('input[type="password"], input#pass, .login');
    if (!looksLogin || document.getElementById('toShop')) return false;
    const a = document.createElement('a');
    a.id = 'toShop';
    a.href = './?shop=1';
    a.textContent = 'انت عميل؟ افتح المتجر من هنا ›';
    a.style.cssText = 'display:block;text-align:center;margin:18px auto 0;max-width:320px;padding:12px 14px;border-radius:14px;' +
      'border:1px solid #8A7233;background:rgba(216,180,90,.10);color:#F0D68C;text-decoration:none;' +
      'font-family:"Noto Kufi Arabic",system-ui,sans-serif;font-size:12.5px;font-weight:700';
    app.appendChild(a);
    return true;
  };
  if (!tryFix()) {
    const mo = new MutationObserver(() => { if (tryFix()) mo.disconnect(); });
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => mo.disconnect(), 15000);
  }
}
