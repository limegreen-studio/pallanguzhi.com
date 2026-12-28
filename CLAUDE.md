# Pallanguzhi

The Tamil seed game, played against Sheila Ammachi (an AI grandmother). One repo serves three things:

- the website (www.pallanguzhi.com, deployed on Vercel)
- the multiplayer server (`server/`, a Cloudflare Worker)
- the Android/iOS apps (Tauri 2)

README.md has the rules, file map and full mobile setup.

## Run

- Site: `npm run web` (or `python3 -m http.server 5173`), then open http://localhost:5173/. There is no build step.
- Multiplayer: `npm run mp` (wrangler dev on :8787). On localhost the client talks to :8787 automatically. Tests: `npm run mp:test`, with the Worker running.
- App files: `npm run mobile:web` stages `mobile/dist`. Tauri runs it before every dev run and build.
- Apps: `npm run android:dev|android:build|ios:dev|ios:build`. Android needs `ANDROID_HOME`, `NDK_HOME` and `JAVA_HOME` (see README).
- SEO pages: `python3 scripts/build_pages.py [--og]`. Articles, `learn.html`, `ta/`, `sitemap.xml` and `robots.txt` are generated; edit `scripts/build_pages.py`, not the HTML.

## How the code fits together

- Plain browser scripts, no bundler and no modules. Each file is an IIFE that hangs its API on `window.PZ`. They load in order from `index.html`: `engine → art → paati → audio → net → game`.
- `js/engine.js` holds the rules and Ammachi's search (negamax). `server/src/index.js` imports this same file to referee multiplayer, so a rules change affects both.
- `js/game.js` holds all UI state in one closure, and screens are driven by `data-action` buttons. Code outside it, such as `mobile/mobile.js`, controls the game by clicking those buttons and reads `PZ.ui.status()` (`{ mode, live, multiplayer }`); it never reaches into internals.
- Endpoints live in one place: `PZ.config` at the top of `js/net.js`, with `env` set to `app`, `dev` (localhost, Worker on :8787) or `web`. Change URLs and the Turnstile key there only.
- Layout is a fixed stage (1280×720 landscape, or 720×N portrait) scaled to fit (`fit()` in `game.js`). Portrait rotates the board 90°. Position things in stage pixels, not viewport units.
- On touch devices `body.lite` drops heavy SVG filters, because iOS Safari runs out of graphics memory with them.

## Mobile app rules

- Never fork or duplicate game code for the app. App-only behaviour goes in `mobile/mobile.js`, which only runs inside Tauri (`window.isTauri`). It handles Android back, including the "Leave this game?" sheet shown when a game is live, and sends links to the system browser. App-only HTML changes go in `mobile/build.mjs`, and each one must match `index.html` exactly once or the build fails.
- If `index.html` starts using a new file, add it to `COPY` in `mobile/build.mjs`.
- Detect the app with `window.isTauri === true` (what the official `isTauri()` reads). Never use the hostname: the iOS app is `tauri://localhost`, so it would be taken for a dev machine.
- Guides open inside the app (guide screen in `mobile/mobile.js`, copies bundled by `mobile/build.mjs`). A new guide page needs adding to `GUIDES` in both files.
- The app's CSP sets `dangerousDisableAssetCspModification: ["style-src"]` on purpose: with Tauri's nonces, `'unsafe-inline'` is ignored and every inline style the game builds (rules board, pasu burst, guide screen) is blocked. Keep it; scripts keep their nonces.
- Test builds: `PZ_TEST_API` / `PZ_TEST_VERIFY` plus `--config src-tauri/tauri.local-test.conf.json` point the app at a local Worker and verify page (README). Never ship one, and re-run `npm run mobile:web` without them afterwards.
- `src-tauri/src/lib.rs` blocks every navigation away from the app and opens web URLs in the browser. It runs on Android's UI thread, so never call a plugin inline there (that froze the app); spawn a thread. On iOS it also sees iframe loads, so frames the game uses must be listed in `EMBEDDED_HOSTS` (and in the CSP's `frame-src`).
- Launch handoff: Android keeps its splash up until `mobile/mobile.js` calls `window.PallanguzhiNative.ready()` (once fonts, pictures and layout are done; 5 s limit in `MainActivity.kt`), and the app page starts under a `#boot` cover (added by `mobile/build.mjs`, matching the iOS launch screen) lifted at the same moment. The menu's build-in animation is off in the app. Without this the phone showed a bare cream box between the splash and the menu, so keep it when changing startup.
- `src-tauri/gen/` is committed and hand-edited: Android `MainActivity.kt` safe-area padding, theme and splash; iOS launch screen and `UIUserInterfaceStyle`. Don't regenerate it with `tauri * init` without keeping those changes.
- Bundle id `studio.limegreen.pallanguzhi` is permanent once published to a store.
- New outside hosts the app talks to must be added to the CSP in `src-tauri/tauri.conf.json`. New origins must be added to `ALLOWED_ORIGINS` in `server/wrangler.jsonc`.

## Pending (decided not to do yet)

- **Multiplayer in the app: Turnstile Option B, built and tested locally, not deployed.** The app gets tokens from `https://www.pallanguzhi.com/app-verify` (`app-verify.html`) in an iframe (README, "Multiplayer in the app"). Still to do: the backend developer reviews it, the page is deployed, and it's tested with the real key and on a real iPhone. The Worker already allows both app origins (live). Don't change the server or Turnstile settings without the backend developer.
- **Deep links / app links are not set up.** Invite links (`https://www.pallanguzhi.com/?room=CODE`) open the website, which works whether or not the app is installed. Opening them in the app later needs `tauri-plugin-deep-link`, `apple-app-site-association` and `assetlinks.json` on the site, the Apple Team ID and the Android signing-key fingerprint, and app code to join the room from the received URL.

## Deploy

- Website: Vercel serves the repo root as static files with clean URLs (`vercel.json`). Keep non-site folders listed in `.vercelignore` (and `.assetsignore`).
- Worker: `npm --prefix server run deploy`. Ask before deploying.

## Conventions

- Comments explain why, briefly. Code style is compact, terse vanilla JS; match the surrounding file.
- Ammachi's lines are Tanglish with an English gloss, in `js/paati.js`.
- Check UI changes in both landscape and portrait.
