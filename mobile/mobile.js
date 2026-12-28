/* App-only glue, loaded after game.js in the Tauri build (mobile/build.mjs adds it).
 * The game itself is unchanged: this drives its existing buttons from the outside and reads
 * PZ.ui.status() to know whether a game is in progress.
 *
 *  - Android back: steps back through the guide screen; closes the open sheet; in a game that's still
 *    going, asks before leaving it; otherwise goes back to the menu; on the menu, quits.
 *  - Guides: How to play, Strategy, History, தமிழில் (and the pages they link to) open in an in-app
 *    guide screen with an app bar, from the copies bundled by mobile/build.mjs.
 *  - Other websites open in the system browser, never inside the app's web view
 *    (src-tauri/src/lib.rs also blocks any that slip through).
 *  - Multiplayer's Turnstile tokens come from the website's verify page in an iframe.
 */
/* ---------- launch: lift the cover once the menu is fully drawn ---------- */
// The page paints before game.js has laid it out (a bare cream box), then fonts and pictures pop in.
// mobile/build.mjs puts a cover over it that matches the iOS launch screen; Android keeps its own
// splash up as well. Both come down together once fonts, pictures and layout are done (4 s at most).
(function () {
  const boot = document.getElementById('boot');
  if (!boot) return;
  const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  const pictures = Array.from(document.images, (img) => (img.closest('#boot') ? null : img.decode().catch(() => {})));
  const drawn = Promise.all([document.fonts.ready, ...pictures]).then(frame).then(frame);
  Promise.race([drawn, new Promise((r) => setTimeout(r, 4000))]).then(async () => {
    boot.remove();
    await frame(); await frame(); // the menu is on screen before Android drops its splash
    try { if (window.PallanguzhiNative) window.PallanguzhiNative.ready(); } catch (e) { /* not Android */ }
  });
})();

(function () {
  const T = window.__TAURI__;
  if (window.isTauri !== true || !T) return; // opened as a plain page: behave exactly like the website
  const PZ = window.PZ;
  const SITE = PZ.config.site;
  const $ = (s, r = document) => r.querySelector(s);
  const visible = (el) => el && !el.hidden;
  const press = (sel) => { const b = $(sel); if (b) b.click(); return !!b; };

  /* ---------- links ---------- */
  function openExternal(url) {
    T.core.invoke('plugin:opener|open_url', { url }).catch(() => {});
  }

  // Where a link on the site leads, as the app sees it: one of the bundled guides (shown in the guide
  // screen), the game itself (home / play / tutorial), or anywhere else (the system browser).
  const GUIDES = {
    '/how-to-play-pallanguzhi': 'How to play', '/pallanguzhi-strategy': 'Strategy', '/pallanguzhi-history': 'History',
    '/pallanguzhi-board-and-seeds': 'Board & seeds', '/pallanguzhi-names-and-spellings': 'Names & spellings',
    '/learn': 'All guides', '/ta/pallanguzhi': 'தமிழில்',
  };
  const SITE_HOSTS = ['www.pallanguzhi.com', 'pallanguzhi.com'];
  function route(href, fromPath = '/') {
    const url = new URL(href, SITE + fromPath);
    if (!SITE_HOSTS.includes(url.hostname)) return { external: url.href };
    const path = url.pathname.replace(/\.html$/, '').replace(/(.)\/$/, '$1');
    if (path === '/') return { game: url.hash === '#play' ? 'play' : url.hash === '#learn' ? 'learn' : 'home' };
    if (GUIDES[path]) return { guide: path, hash: url.hash };
    return { external: url.href };
  }
  function follow(to) {
    if (to.external) return openExternal(to.external);
    if (to.guide) return openGuide(to.guide, to.hash);
    closeGuide();
    if (to.game === 'play') press('#screen-title [data-action="play"]');
    else if (to.game === 'learn') press('#screen-title [data-action="learn"]');
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href.startsWith('#')) return; // in-page routes like #play stay in the app
    e.preventDefault();
    follow(route(href));
  }, true);

  /* ---------- guide screen: the site's guides inside the app ---------- */
  // A full-screen page over the game with an app bar (back arrow + title). The guide itself is the
  // bundled copy (mobile/build.mjs → guides/), in a same-origin frame so its styles can't touch the
  // game's. Links inside it are routed like everywhere else; back steps through the guides read.
  const guide = document.createElement('section');
  guide.id = 'guide';
  guide.hidden = true;
  guide.setAttribute('aria-label', 'Guide');
  guide.innerHTML = `<style>
    #guide { position: fixed; inset: 0; z-index: 1500; display: flex; flex-direction: column; background: #f3e6cc;
      padding-bottom: env(safe-area-inset-bottom); transform: translateX(100%); transition: transform .26s cubic-bezier(.2, .9, .25, 1); }
    #guide.on { transform: none; }
    #guide .g-bar { flex: none; display: flex; align-items: center; gap: 4px; background: #e7a33a; border-bottom: 2px solid #1e1714;
      padding: calc(env(safe-area-inset-top) + 6px) 14px 6px 4px; }
    #guide .g-back { width: 46px; height: 46px; display: grid; place-items: center; border-radius: 12px; color: #1e1714; flex: none; }
    #guide .g-back:active { background: rgba(30, 23, 20, .12); }
    #guide .g-title { margin: 0; font: 650 21px/1.2 Fraunces, Arima, Georgia, serif; color: #1e1714; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #guide .g-frame { flex: 1; width: 100%; border: 0; background: #f3e6cc; }
  </style>
  <div class="g-bar">
    <button class="g-back" aria-label="Back"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <h1 class="g-title"></h1>
  </div>
  <iframe class="g-frame" title="Guide"></iframe>`;
  document.body.appendChild(guide);
  const gFrame = $('.g-frame', guide), gTitle = $('.g-title', guide);
  let guideStack = []; // paths of the guides opened, newest last
  let closeT = 0;

  function showGuidePage(path, hash) {
    gTitle.textContent = GUIDES[path];
    gFrame.src = '/guides' + path + '.html' + (hash || '');
  }
  function openGuide(path, hash) {
    clearTimeout(closeT);
    guideStack.push(path);
    showGuidePage(path, hash);
    if (guide.hidden) { guide.hidden = false; void guide.offsetWidth; guide.classList.add('on'); }
  }
  function closeGuide() {
    if (guide.hidden) return;
    guideStack = [];
    guide.classList.remove('on');
    closeT = setTimeout(() => { guide.hidden = true; gFrame.src = 'about:blank'; }, 280);
  }
  function guideBack() {
    guideStack.pop();
    if (!guideStack.length) return closeGuide();
    showGuidePage(guideStack[guideStack.length - 1]);
  }
  $('.g-back', guide).addEventListener('click', () => { PZ.sfx.tap(); guideBack(); });

  // each guide page that loads gets the same link routing as the game page
  gFrame.addEventListener('load', () => {
    let doc = null;
    try { doc = gFrame.contentDocument; } catch (e) { /* not ours */ }
    if (!doc || !guideStack.length) return;
    doc.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (href.startsWith('#')) return; // contents links scroll within the guide
      e.preventDefault();
      follow(route(href, guideStack[guideStack.length - 1]));
    }, true);
  });

  /* ---------- Turnstile tokens, via the website ---------- */
  // Turnstile won't run on the app's own hostname, so multiplayer asks the website's verify page for
  // each token: https://www.pallanguzhi.com/app-verify (app-verify.html), loaded in an iframe. Only that
  // origin is listened to, and src-tauri/src/lib.rs lets the app's web view load only that exact URL.
  const VERIFY = PZ.config.verify;
  const VERIFY_ORIGIN = new URL(VERIFY).origin;
  let frame = null, frameReady = null, onFrameReady = null, seq = 0;
  const waiting = new Map(); // request id → { resolve, reject, timer }
  const human = (why) => Object.assign(new Error('turnstile: ' + why), { status: 403 });

  function dropFrame() {
    if (frame) frame.remove();
    frame = frameReady = onFrameReady = null;
  }

  function mountFrame() {
    if (frameReady) return frameReady;
    frameReady = new Promise((resolve, reject) => {
      frame = document.createElement('iframe');
      frame.src = VERIFY;
      frame.title = 'Checking you are a person';
      // rendered but invisible until Cloudflare wants a tap (pz-verify-show); outside the scaled stage
      frame.style.cssText = 'position:fixed;left:50%;bottom:24%;width:300px;height:70px;margin-left:-150px;'
        + 'border:0;z-index:2000;background:transparent;opacity:0;pointer-events:none;transition:opacity .2s';
      const timer = setTimeout(() => { dropFrame(); reject(new Error('verify page did not load')); }, 15000);
      onFrameReady = () => { clearTimeout(timer); resolve(); };
      document.body.appendChild(frame);
    });
    return frameReady;
  }

  function settle(id, err, value) {
    const w = waiting.get(id);
    if (!w) return;
    waiting.delete(id);
    clearTimeout(w.timer);
    if (frame) { frame.style.opacity = '0'; frame.style.pointerEvents = 'none'; }
    if (err) w.reject(err); else w.resolve(value);
  }

  addEventListener('message', (e) => {
    if (e.origin !== VERIFY_ORIGIN || !frame || e.source !== frame.contentWindow) return;
    const m = e.data || {};
    if (m.type === 'pz-verify-ready') { if (onFrameReady) onFrameReady(); }
    else if (m.type === 'pz-token' && typeof m.token === 'string') settle(m.id, null, m.token);
    else if (m.type === 'pz-token-error') settle(m.id, human(m.code));
    else if (m.type === 'pz-verify-show') { frame.style.opacity = '1'; frame.style.pointerEvents = 'auto'; }
    else if (m.type === 'pz-verify-hide') { frame.style.opacity = '0'; frame.style.pointerEvents = 'none'; }
  });

  PZ.net.useTokenSource(() => mountFrame().then(() => new Promise((resolve, reject) => {
    const id = ++seq;
    // a person may take a while to tap the challenge; past that, give up so the sheet can say so
    waiting.set(id, { resolve, reject, timer: setTimeout(() => settle(id, human('timeout')), 90000) });
    frame.contentWindow.postMessage({ type: 'pz-token-request', id }, VERIFY_ORIGIN);
  })));

  /* ---------- "leave this game?" ---------- */
  // Built from the end-of-game sheet's styles, so it looks like the rest of the game.
  const leave = document.createElement('div');
  leave.className = 'overlay';
  leave.id = 'leave';
  leave.hidden = true;
  leave.innerHTML = `
    <div class="sheet end-sheet" role="alertdialog" aria-modal="true" aria-labelledby="leave-title" aria-describedby="leave-line">
      <div class="end-face"></div>
      <div class="end-kicker">Leaving already?</div>
      <h2 class="end-title" id="leave-title">Leave this game?</h2>
      <p class="end-line" id="leave-line">Aiyo, paadhila vittuttu poriya?</p>
      <p class="end-line-e"></p>
      <div class="end-actions">
        <button class="btn" data-leave="stay">Keep playing</button>
        <button class="btn ghost" data-leave="go">Leave</button>
      </div>
    </div>`;
  $('#stage').appendChild(leave);
  $('.end-face', leave).innerHTML = $('#end .end-face').innerHTML;
  const face = $('.end-face .paati', leave);
  if (face) face.dataset.mood = 'shock';

  function askLeave() {
    const { multiplayer } = PZ.ui.status();
    $('.end-line-e', leave).textContent = multiplayer
      ? 'Leaving halfway? The other player wins this round.'
      : 'Leaving halfway? This game will be lost.';
    leave.hidden = false;
    $('[data-leave="stay"]', leave).focus();
  }
  function closeLeave() { leave.hidden = true; }

  leave.addEventListener('click', (e) => {
    const b = e.target.closest('[data-leave]');
    if (b) {
      PZ.sfx.tap();
      closeLeave();
      if (b.dataset.leave === 'go') press('#screen-game [data-action="home"]');
    } else if (e.target === leave) closeLeave(); // tap outside the sheet = keep playing
  });

  /* ---------- Android back ---------- */
  function back() {
    if (!guide.hidden) return guideBack();
    if (visible(leave)) return closeLeave();
    if (visible($('#rules'))) return press('[data-action="close-rules"]');
    if (visible($('#mp'))) return press('#mp .sheet-close');
    if (!$('#screen-title').classList.contains('is-active')) {
      if (PZ.ui.status().live) return askLeave();
      return press('#screen-game [data-action="home"]'); // tutorial, end of game: nothing to lose
    }
    T.app.exit(0);
  }

  if (T.app && T.app.onBackButtonPress) T.app.onBackButtonPress(back).catch(() => {});
})();
