// The game is the website's own JavaScript (staged by mobile/build.mjs). Rust only hosts it.
use tauri::{plugin::Builder as PluginBuilder, Manager, Runtime, Url};
use tauri_plugin_opener::OpenerExt;

/// The website page that runs Turnstile for multiplayer, embedded in an iframe (mobile/mobile.js).
/// Only this exact URL may load in the app: the rest of the site (the guide pages) opens in the
/// browser. Keep in step with frame-src in tauri.conf.json.
const VERIFY_URL: &str = "https://www.pallanguzhi.com/app-verify";

/// Frames the verify page itself loads: the Turnstile widget.
const EMBEDDED_HOSTS: &[&str] = &["challenges.cloudflare.com"];

/// Is this the verify page? Exact match, ignoring only query and fragment. A test build may name a
/// local copy at compile time (PZ_TEST_VERIFY, see README); normal builds can't load anything else.
fn is_verify_page(url: &Url) -> bool {
    let mut page = url.clone();
    page.set_query(None);
    page.set_fragment(None);
    page.as_str() == VERIFY_URL || option_env!("PZ_TEST_VERIFY").is_some_and(|test| page.as_str() == test)
}

/// Is this the app's own page? iOS serves it from tauri://localhost, Android from
/// http://tauri.localhost (the dev server is proxied through the same origins on mobile).
fn is_app_url(url: &Url) -> bool {
    url.scheme() == "tauri" || url.host_str() == Some("tauri.localhost")
}

/// Last line of defence behind mobile/mobile.js: nothing may navigate the game's web view
/// away from the game. Web links open in the system browser instead; anything else is dropped.
/// On iOS this also sees iframe loads, hence the about:/data:/blob: and EMBEDDED_HOSTS cases.
fn navigation_guard<R: Runtime>() -> tauri::plugin::TauriPlugin<R> {
    PluginBuilder::new("navigation-guard")
        .on_navigation(|webview, url| {
            if is_app_url(url) || is_verify_page(url) || matches!(url.scheme(), "about" | "data" | "blob") {
                return true;
            }
            if matches!(url.host_str(), Some(h) if EMBEDDED_HOSTS.contains(&h)) {
                return true;
            }
            if matches!(url.scheme(), "https" | "http") {
                // Not inline: on Android this hook runs on the UI thread, and the opener waits for
                // that same thread, so calling it here freezes the app ("isn't responding").
                let app = webview.app_handle().clone();
                let url = url.to_string();
                std::thread::spawn(move || {
                    let _ = app.opener().open_url(url, None::<&str>);
                });
            }
            false
        })
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // opens the site's guide pages and other links in the system browser
        .plugin(tauri_plugin_opener::init())
        .plugin(navigation_guard())
        .run(tauri::generate_context!())
        .expect("error while running the Pallanguzhi app");
}
