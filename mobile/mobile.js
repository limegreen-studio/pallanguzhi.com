/* App-only glue, loaded after game.js in the Tauri build (mobile/build.mjs adds it).
 * The game itself is unchanged: this drives its existing buttons from the outside and reads
 * PZ.ui.status() to know whether a game is in progress.
 *
 *  - Android back: closes the open sheet; in a game that's still going, asks before leaving it;
 *    otherwise goes back to the menu; on the menu, quits.
 *  - Links: the site's guide pages and other websites open in the system browser,
 *    never inside the app's web view (src-tauri/src/lib.rs also blocks any that slip through).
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

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href.startsWith('#')) return; // in-page routes like #play stay in the app
    e.preventDefault();
    openExternal(href.startsWith('/') ? SITE + href : a.href);
  }, true);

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
