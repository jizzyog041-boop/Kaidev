package com.syntaxcode.ide

import android.annotation.SuppressLint
import android.graphics.Color
import android.os.Bundle
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView

class MainActivity : ComponentActivity() {
    private var ideWebView: WebView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.rgb(24, 24, 24)
        window.navigationBarColor = Color.rgb(24, 24, 24)
        window.decorView.systemUiVisibility = 0

        setContent {
            MaterialTheme {
                Surface(modifier = Modifier.fillMaxSize(), color = androidx.compose.ui.graphics.Color(0xFF1E1E1E)) {
                    SynTaxWebApp { webView -> ideWebView = webView }
                }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Composable
    private fun SynTaxWebApp(onWebViewCreated: (WebView) -> Unit) {
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { context ->
                WebView(context).apply {
                    setBackgroundColor(Color.rgb(30, 30, 30))
                    settings.javaScriptEnabled = true
                    settings.domStorageEnabled = true
                    settings.allowFileAccess = true
                    settings.allowContentAccess = false
                    settings.loadsImagesAutomatically = true
                    settings.setSupportZoom(false)
                    settings.textZoom = 100
                    settings.javaScriptCanOpenWindowsAutomatically = false
                    settings.setSupportMultipleWindows(false)
                    settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
                    webChromeClient = object : WebChromeClient() {
                        override fun onConsoleMessage(message: ConsoleMessage): Boolean {
                            android.util.Log.d(
                                "SynTaxWeb",
                                "${message.message()} (${message.sourceId()}:${message.lineNumber()})"
                            )
                            return true
                        }
                    }
                    webViewClient = object : WebViewClient() {
                        override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                            val url = request?.url ?: return true
                            // Keep the JavaScript bridge on the trusted bundled IDE page.
                            return !(url.scheme == "file" && url.toString().startsWith("file:///android_asset/"))
                        }
                    }
                    addJavascriptInterface(AndroidBridge(this@MainActivity, this), "SynTax")
                    onWebViewCreated(this)
                    loadUrl("file:///android_asset/index.html")
                }
            },
            update = { view -> onWebViewCreated(view) }
        )
    }

    override fun onDestroy() {
        ideWebView?.apply {
            stopLoading()
            removeJavascriptInterface("SynTax")
            destroy()
        }
        ideWebView = null
        super.onDestroy()
    }
}
