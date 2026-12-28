// The game is the website's own JavaScript (staged by mobile/build.mjs). Rust only hosts it.
use tauri::{plugin::Builder as PluginBuilder, Manager, Runtime, Url};
use tauri_plugin_opener::OpenerExt;

/// Frames the game may load inside the app besides its own pages: Cloudflare Turnstile
/// (multiplayer's "are you a person" check). Keep in step with frame-src in tauri.conf.json.
const EMBEDDED_HOSTS: &[&str] = &["challenges.cloudflare.com"];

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
            if is_app_url(url) || matches!(url.scheme(), "about" | "data" | "blob") {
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
