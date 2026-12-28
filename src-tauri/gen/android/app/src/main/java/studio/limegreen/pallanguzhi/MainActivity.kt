package studio.limegreen.pallanguzhi

import android.graphics.Color
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.content.ContextCompat
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  // Set by the page (mobile/mobile.js) once the menu is fully drawn. Until then the splash stays up:
  // the page's first paint, before its script has laid it out, is a bare cream box.
  @Volatile private var pageReady = false
  private val launchedAt = SystemClock.uptimeMillis()

  override fun onCreate(savedInstanceState: Bundle?) {
    val splash = installSplashScreen()
    // never longer than 5 s, so a slow or failed page can't leave the app stuck on the splash
    splash.setKeepOnScreenCondition { !pageReady && SystemClock.uptimeMillis() - launchedAt < 5000 }
    splash.setOnExitAnimationListener { provider ->
      provider.view.animate().alpha(0f).setDuration(180).withEndAction { provider.remove() }.start()
    }

    // Transparent system bars with dark icons: the window behind them is the game's mustard
    // (res/values/themes.xml), in light and dark mode alike.
    enableEdgeToEdge(
      statusBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
      navigationBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
    )
    super.onCreate(savedInstanceState)

    // Keep the web view clear of the status bar, navigation bar and camera cutout. Many Android
    // WebViews report env(safe-area-inset-*) as 0, so the page can't be trusted to do it itself.
    val content = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val safe = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
      view.setPadding(safe.left, safe.top, safe.right, safe.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    // A WebView is white until the page draws its first frame; paint it the game's mustard instead.
    webView.setBackgroundColor(ContextCompat.getColor(this, R.color.pz_mustard))
    // window.PallanguzhiNative.ready(): the only thing the page can call here, and it only lowers the splash
    webView.addJavascriptInterface(ReadyBridge(), "PallanguzhiNative")
  }

  inner class ReadyBridge {
    @JavascriptInterface
    fun ready() { pageReady = true }
  }
}
