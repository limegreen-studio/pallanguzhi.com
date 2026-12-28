# Pallanguzhi · play with Sheila Ammachi

The old Tamil seed game on a carved wooden board, played against Sheila Ammachi, a 76-year-old who has been unbeaten since 1950 and talks trash in Tanglish.

- Hands-on 2-minute tutorial (Ammachi's palgalaikazhagam) and an illustrated rules sheet
- Three difficulty levels: Chellam, Konjam serious, Ammachi mode
- Manjadi, puli kottai or sozhi seeds
- Live narration of every sow, relay, capture and pasu
- Multiplayer: invite a friend by link or code, or play a random player
- Android and iOS apps (Tauri 2) built from the same files

## Run it

No build step. It's plain HTML, CSS and JS, so open `index.html` or serve the folder:

```sh
python3 -m http.server 5173
```

Multiplayer on localhost needs the Worker in `server/` running too (`npm run mp`, port 8787).

## Rules played

5 seeds per kuzhi. Sow anticlockwise. If the kuzhi after your last seed has seeds, scoop them and keep going. If it's empty, capture the kuzhi after it. Any kuzhi that reaches exactly 4 while sowing is a **pasu**, which goes to the owner of that row. The round ends when the player to move has an empty row.

## Files

| Path | What |
| --- | --- |
| `js/engine.js` | rules + Ammachi's search (negamax, alpha-beta) |
| `js/game.js` | rendering, animation, tutorial, rules sheet |
| `js/art.js` | hand-built SVG: Ammachi, lamps, frame, board icon |
| `js/paati.js` | Ammachi's lines |
| `js/audio.js` | synthesized sounds (no audio files) |
| `assets/` | painted banana, lotus and sozhi cut-outs |
| `server/` | multiplayer Worker (Cloudflare, Durable Objects) |
| `mobile/` | app-only web files: staging script, Android back/links glue, bundled fonts |
| `src-tauri/` | Tauri 2 app shell, config, icons, generated Android and Xcode projects |

## SEO pages

Articles, the `/learn` hub, the Tamil guide, `sitemap.xml`, `robots.txt` and OG images are generated:

```sh
python3 -m http.server 5173 &          # og.html renders against the local server
python3 scripts/build_pages.py --og    # omit --og to skip re-rendering images
```

Content lives in `scripts/build_pages.py`. Change `SITE` there and in `index.html` if the domain changes.

## Mobile apps (Android and iOS)

The apps are a Tauri 2 shell around the same game files. Nothing is rewritten. `npm run mobile:web` (`mobile/build.mjs`) copies the game into `mobile/dist` and makes these changes to the copy only:

- bundled fonts instead of Google Fonts, so the app works offline
- no Vercel Analytics
- no pinch-zoom
- `mobile/mobile.js`: Android back closes the open sheet, then goes from the game to the menu, then quits; guide pages and other links open in the system browser

Tauri runs that script before every dev run and build. The website itself does not change, and `.vercelignore` keeps `mobile/` and `src-tauri/` out of the deploy.

### Setup (once per machine)

- Node, then `npm install` in the repo root (installs only the Tauri CLI)
- Rust: `rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android aarch64-apple-ios aarch64-apple-ios-sim`
- **Android:** Android Studio with SDK and NDK. Export these in your shell profile:

  ```sh
  export ANDROID_HOME="$HOME/Library/Android/sdk"
  export NDK_HOME="$ANDROID_HOME/ndk/<version>"
  export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
  ```

- **iOS:** Xcode, plus the simulator runtime that matches Xcode's SDK (Xcode → Settings → Components). Tauri's CLI refuses to build for an older simulator runtime.

### Commands

| | |
| --- | --- |
| `npm run android:dev` / `npm run ios:dev` | run on an emulator, simulator or connected device |
| `npm run android:build` | release APK/AAB in `src-tauri/gen/android/app/build/outputs/` (needs a signing key, see the Tauri docs) |
| `npm run ios:build` | IPA (needs an Apple developer team: set `bundle.iOS.developmentTeam` in `src-tauri/tauri.conf.json`) |
| `npm run icons` | regenerate every icon from `src-tauri/icons/app-icon.png` (1024², no transparency; its source is `app-icon.svg`) |

Debug APK for testing: `npx tauri android build --debug --apk --target aarch64`.

**Release APK (to share or publish):** `npx tauri android build --apk --target aarch64` writes `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`. It's signed when `src-tauri/gen/android/keystore.properties` exists (gitignored):

```properties
storeFile=/absolute/path/to/pallanguzhi-release.jks
storePassword=…
keyAlias=pallanguzhi
keyPassword=…
```

Without that file, the release APK is unsigned and won't install. Every update must be signed with the **same key**, so back up the `.jks` and its password, and never commit them. To create a key: `keytool -genkeypair -keystore pallanguzhi-release.jks -storetype PKCS12 -alias pallanguzhi -keyalg RSA -keysize 4096 -validity 10000`.

Before each release, raise `version` in `src-tauri/tauri.conf.json`. Android only installs an update over an older version.

`src-tauri/gen/` is generated once by `tauri android init` / `tauri ios init` and is committed, because it holds native changes:

- `MainActivity.kt` pads the web view clear of the system bars and camera cutout, because many Android WebViews report `env(safe-area-inset-*)` as 0
- Android theme and splash: mustard, always light
- iOS `LaunchScreen.storyboard` and `UIUserInterfaceStyle: Light`

Don't re-run `init` without carrying these over.

### Multiplayer in the app (not working yet)

The app talks to the same Worker as the site, but two things on Cloudflare don't allow it yet:

- **Server origins.** The live Worker answers 403 to `tauri://localhost` (iOS) and `http://tauri.localhost` (Android). `server/wrangler.jsonc` already lists both, but that change is not deployed.
- **Turnstile.** The production widget refuses the app's hostname: error 110200 (domain not authorized), seen in the Android app. Adding the hostnames in the dashboard may fix Android, but it is unknown whether Turnstile accepts iOS's `tauri://` scheme. The alternative is a small HTTPS page on www.pallanguzhi.com that runs Turnstile and passes the token to the app.

Both are waiting on a backend decision. Until then the Multiplayer card in the app shows an error.

Invite links made in the app point to `https://www.pallanguzhi.com/?room=CODE`, so they work whether or not the app is installed. They don't open the app yet (no deep links).

### Testing on devices

- **Android:** `npx tauri android build --debug --apk --target aarch64`, then `adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`. Inspect the web view at `chrome://inspect`.
- **iOS simulator:** `npm run ios:dev`, or open `src-tauri/gen/apple/pallanguzhi.xcodeproj` in Xcode while `tauri ios dev` is running. Inspect it with Safari → Develop → Simulator.
- Check:
  - Android back: closes a sheet; in a live game, asks "Leave this game?"; in the tutorial or on the end screen, goes to the menu; on the menu, quits.
  - Guide links open the system browser.
  - Sound comes back after leaving and returning to the app.
  - Pinch does not zoom.
  - Airplane mode: fonts still load.
