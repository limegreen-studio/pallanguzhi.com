/* Stages the game for the Tauri app in mobile/dist. The website itself is never touched.
 *
 *   node mobile/build.mjs
 *
 * Copies only what the game screen needs (no articles, OG images, server or tooling), then
 * makes these app-only changes to the copied index.html:
 *   - Google Fonts → the bundled mobile/fonts, so the app looks right offline
 *   - drops Vercel Analytics (it only exists on the deployed site)
 *   - turns off pinch-zoom and loads mobile/mobile.js (Android back, external links)
 *   - paints the page mustard before the stylesheet loads, so launch never flashes white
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
html = swap(html, '<meta charset="utf-8" />', '<meta charset="utf-8" />\n  <style>html, body { background: #E7A33A; }</style>', 'charset meta');
html = swap(html, '<script src="js/game.js"></script>', '<script src="js/game.js"></script>\n  <script src="js/mobile.js"></script>', 'game.js script tag');
writeFileSync(join(OUT, 'index.html'), html);

console.log(`mobile/build.mjs: staged the game in ${OUT}`);
