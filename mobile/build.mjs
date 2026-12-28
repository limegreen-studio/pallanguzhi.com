/* Stages the game for the Tauri app in mobile/dist. The website itself is never touched.
 *
 *   node mobile/build.mjs
 *
 * Copies only what the game screen needs (no articles, OG images, server or tooling), then
 * makes these app-only changes to the copied index.html:
 *   - Google Fonts → the bundled mobile/fonts, so the app looks right offline
 *   - drops Vercel Analytics (it only exists on the deployed site)
 *   - turns off pinch-zoom and loads mobile/mobile.js (Android back, external links)
 *   - paints the page mustard before the stylesheet loads, and covers it with the launch icon until
 *     the menu is fully drawn (mobile.js lifts it), so launch goes splash → finished menu
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'mobile', 'dist');

const COPY = [
  'js/engine.js', 'js/art.js', 'js/paati.js', 'js/audio.js', 'js/net.js', 'js/game.js',
  'css/style.css',
  'assets/banana.webp', 'assets/lotus.webp', 'assets/sozhi.webp',
  'favicon.svg', 'favicon-32.png',
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const rel of COPY) {
  const src = join(ROOT, rel);
  if (!existsSync(src)) throw new Error(`mobile/build.mjs: ${rel} is missing; update COPY to match the site`);
  cpSync(src, join(OUT, rel));
}
cpSync(join(ROOT, 'mobile', 'fonts'), join(OUT, 'fonts'), { recursive: true });
cpSync(join(ROOT, 'mobile', 'mobile.js'), join(OUT, 'js', 'mobile.js'));
cpSync(join(ROOT, 'mobile', 'boot-icon.png'), join(OUT, 'boot-icon.png'));

// Each edit must match exactly once, so a change to index.html fails the build loudly
// instead of shipping an app that silently loads fonts from the network.
function swap(html, find, to, what) {
  const n = html.split(find).length - 1;
  if (n !== 1) throw new Error(`mobile/build.mjs: expected one ${what} in index.html, found ${n}`);
  return html.replace(find, to);
}

let html = readFileSync(join(ROOT, 'index.html'), 'utf8');
html = swap(html, /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com" \/>\s*/, '', 'fonts preconnect');
html = swap(html, /<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin \/>\s*/, '', 'fonts.gstatic preconnect');
html = swap(html, /<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet" \/>/, '<link rel="stylesheet" href="fonts/fonts.css" />', 'Google Fonts link');
html = swap(html, /<script>window\.va = [^<]*<\/script>\s*<script defer src="\/_vercel\/insights\/script\.js"><\/script>\s*/, '', 'Vercel Analytics');
html = swap(html, 'content="width=device-width, initial-scale=1, viewport-fit=cover"',
  'content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"', 'viewport meta');
html = swap(html, '<link rel="manifest" href="/site.webmanifest" />', '', 'web manifest');
html = swap(html, /<link rel="sitemap"[^>]*>\s*/, '', 'sitemap link');
// mustard from the very first paint, before css/style.css has loaded (no white flash at launch)
html = swap(html, '<meta charset="utf-8" />', '<meta charset="utf-8" />\n  <style>html, body { background: #E7A33A; }'
  // launch cover: the same icon, size and place as the iOS launch screen (and under Android's splash),
  // until mobile.js sees the menu fully drawn. The page's first paint is a bare cream box otherwise.
  + ' #boot { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; background: #E7A33A; }'
  + ' #boot img { width: 160px; height: 160px; }'
  // the menu's build-in animation (title, cards, options one by one) is the website's opening; in the
  // app the native splash is, so the menu is already complete when the splash lifts
  + ' #screen-title .t-badge, #screen-title .t-tagline, #screen-title .t-card, #screen-title .t-options,'
  + ' #screen-title .t-links, #screen-title .t-credit { animation: none; }</style>', 'charset meta');
html = swap(html, '<body data-seed="manjadi">', '<body data-seed="manjadi">\n  <div id="boot" aria-hidden="true"><img src="boot-icon.png" alt="" /></div>', 'body tag');
html = swap(html, '<script src="js/game.js"></script>', '<script src="js/game.js"></script>\n  <script src="js/mobile.js"></script>', 'game.js script tag');
// Test builds only: PZ_TEST_API / PZ_TEST_VERIFY point the app at a local Worker and verify page
// (README, "Testing multiplayer locally"). Normal builds never contain this.
const test = { api: process.env.PZ_TEST_API, verify: process.env.PZ_TEST_VERIFY };
if (test.api || test.verify) {
  html = swap(html, '<script src="js/engine.js"></script>', `<script>window.PZ_TEST = ${JSON.stringify(test)};</script>\n  <script src="js/engine.js"></script>`, 'engine.js script tag');
  console.warn(`mobile/build.mjs: TEST BUILD, multiplayer goes to ${JSON.stringify(test)}. Don't ship this.`);
}

writeFileSync(join(OUT, 'index.html'), html);

console.log(`mobile/build.mjs: staged the game in ${OUT}`);
