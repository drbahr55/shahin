/* SHAHIN Store — توقيع البراند (شاهين ستور) */
(() => {
  const MARK = '<span class="wm">شاهين ستور</span><i class="orn">\u2726</i>';
  function paint() {
    document.querySelectorAll('.credit').forEach((el) => {
      if (el.dataset.brand === '1') return;
      el.dataset.brand = '1';
      el.innerHTML = MARK;
    });
  }
  new MutationObserver(paint).observe(document.body, { childList: true, subtree: true });
  paint();
})();

/* تسجيل service worker عشان إشعارات الطلبات */
if ('serviceWorker' in navigator && !/shop=1/.test(location.search)) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
}
