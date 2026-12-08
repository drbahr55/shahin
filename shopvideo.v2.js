/* SHAHIN Store — قسم «إزاي تطلب من التطبيق» (فيديو عمودي بالضغط، lazy) */
const VID_SRC = 'https://xiosgjflznjnqaspqjkm.supabase.co/storage/v1/object/public/shahin-media/1-SHAHIN_Explainer_web-e92ad0a7.mp4';
const VID_POSTER = 'https://xiosgjflznjnqaspqjkm.supabase.co/storage/v1/object/public/shahin-media/2-shahin-explainer-poster.jpg';

function shopVideoTry() {
  const app = document.getElementById('app');
  if (!app) return false;
  const wrapEl = app.querySelector('.pubwrap');
  if (!wrapEl) return false;
  if (document.getElementById('howto')) return true;

  const sec = document.createElement('div');
  sec.className = 'pubsec';
  sec.id = 'howto';
  sec.innerHTML = `
    <h2>إزاي تطلب من التطبيق</h2>
    <p class="sub">خطوات الطلب من SHAHIN Store — فيديو قصير</p>
    <div id="howtoBox" style="position:relative;width:min(320px,80vw);margin:0 auto;aspect-ratio:9/16;border-radius:18px;overflow:hidden;border:1px solid #2A2A30;background:#111113">
      <img id="howtoPoster" loading="lazy" decoding="async" src="${VID_POSTER}" alt="شرح الطلب من شاهين ستور"
           style="width:100%;height:100%;object-fit:cover;display:block">
      <button id="howtoPlay" type="button" aria-label="تشغيل فيديو الشرح"
        style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.22);border:0;padding:0;cursor:pointer">
        <span style="width:64px;height:64px;border-radius:50%;background:linear-gradient(180deg,#F0D68C,#D8B45A);display:flex;align-items:center;justify-content:center;color:#141007;font-size:26px;line-height:1;box-shadow:0 8px 24px rgba(0,0,0,.55)">▶</span>
      </button>
      <video id="howtoVid" playsinline webkit-playsinline controls preload="none"
        style="display:none;width:100%;height:100%;object-fit:cover;background:#000"></video>
    </div>
    <p style="text-align:center;font-size:11.5px;color:#9C968A;margin:10px 0 0">خطوات الطلب من SHAHIN Store</p>`;

  const status = wrapEl.querySelector('#mystatus');
  const foot = wrapEl.querySelector('.puffoot');
  if (status && status.parentNode) status.parentNode.insertBefore(sec, status);
  else if (foot && foot.parentNode) foot.parentNode.insertBefore(sec, foot);
  else wrapEl.appendChild(sec);

  const vid = sec.querySelector('#howtoVid');
  const poster = sec.querySelector('#howtoPoster');
  const btn = sec.querySelector('#howtoPlay');
  btn.addEventListener('click', async () => {
    if (!vid.src) vid.src = VID_SRC;
    poster.style.display = 'none';
    btn.style.display = 'none';
    vid.style.display = 'block';
    try { await vid.play(); } catch (e) {}
  });
  vid.addEventListener('ended', () => {
    vid.style.display = 'none';
    poster.style.display = 'block';
    btn.style.display = 'flex';
  });
  return true;
}

if (!shopVideoTry()) {
  const mo = new MutationObserver(() => { shopVideoTry(); });
  mo.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => mo.disconnect(), 60000);
  setTimeout(shopVideoTry, 1500);
  setTimeout(shopVideoTry, 4000);
}
