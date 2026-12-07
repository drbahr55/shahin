/* SHAHIN Store — زر الرجوع (ثابت، بيشتغل في البرنامج ولينك العميل) */
(() => {
  let btn = null;

  const isPub = () => document.body.classList.contains('public');
  const top = () => { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); } };

  function ensure() {
    if (btn && document.body.contains(btn)) return btn;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'backBtn';
    btn.className = 'backbtn';
    btn.innerHTML = '<span class="ar">\u203a</span><span class="lbl">رجوع</span>';
    btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); go(); });
    document.body.appendChild(btn);
    return btn;
  }

  function go() {
    const ms = document.querySelectorAll('.modal');
    if (ms.length) {
      const m = ms[ms.length - 1];
      const x = m.querySelector('[data-close]');
      if (x) x.click(); else m.remove();
      paint();
      return;
    }
    if (isPub()) {
      const on = document.querySelector('.cat.on[data-pcat]');
      if (on && on.dataset.pcat) {
        const all = document.querySelector('.cat[data-pcat=""]');
        if (all) all.click();
        const c = document.getElementById('catalog');
        try { window.scrollTo({ top: c ? c.offsetTop - 8 : 0, behavior: 'smooth' }); } catch (er) {}
        paint();
        return;
      }
      top();
      paint();
      return;
    }
    const home = document.querySelector('.nav [data-nav="home"]');
    if (home) { home.click(); top(); }
    paint();
  }

  function state() {
    const modal = !!document.querySelector('.modal');
    if (isPub()) {
      const on = document.querySelector('.cat.on[data-pcat]');
      const cat = !!(on && on.dataset.pcat);
      const scrolled = (window.scrollY || window.pageYOffset || 0) > 240;
      return {
        need: modal || cat || scrolled,
        label: modal ? 'رجوع' : (cat ? 'الكولكشن' : 'الرئيسية'),
        aria: modal ? 'رجوع' : (cat ? 'رجوع للكولكشن' : 'رجوع للرئيسية'),
      };
    }
    const home = document.querySelector('.nav [data-nav="home"]');
    return { need: !!home && !home.classList.contains('on'), label: 'رجوع', aria: 'رجوع للرئيسية' };
  }

  function paint() {
    const s = state();
    const b = ensure();
    b.hidden = !s.need;
    const l = b.querySelector('.lbl');
    if (l) l.textContent = s.label;
    b.setAttribute('aria-label', s.aria);
    document.body.classList.toggle('hasback', !!s.need && !isPub());
  }

  let t = null;
  const soon = () => { clearTimeout(t); t = setTimeout(paint, 60); };
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('scroll', soon, { passive: true });
  setInterval(paint, 1200);
  paint();
})();
