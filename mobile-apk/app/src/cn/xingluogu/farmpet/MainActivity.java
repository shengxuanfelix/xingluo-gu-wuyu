package cn.xingluogu.farmpet;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/* =========================================================
   极简 WebView 壳：把 mobile/www 打在 assets 里，用虚拟
   http://localhost 源提供服务（与 Capacitor Android 同款）。
   移动版的「全屏」不是桌面那套 100vw 宽屏布局，而是横屏沉浸：
   原生切方向 + immersive sticky 收起状态栏/导航栏，
   网页侧只做等比缩放居中。
   ========================================================= */
public class MainActivity extends Activity {

    private static final String HOST = "localhost";
    private static final String BASE = "http://" + HOST + "/";
    private static final int REQ_FILE = 1001;

    private WebView web;
    private ValueCallback<Uri[]> fileCb;
    private long lastBack = 0L;
    private volatile boolean fullState = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);

        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setUserAgentString(s.getUserAgentString() + " XingluoguAndroid/2.7.0");
        WebView.setWebContentsDebuggingEnabled(true);

        /* 原生方向桥：只暴露手机真实具备的能力，不伪造桌面 petAPI */
        web.addJavascriptInterface(new ShellBridge(), "XingluoguShell");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return serve(req.getUrl());
            }
        });

        /* 导入存档：让 <input type=file> 在 WebView 里真能选文件 */
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb,
                                            FileChooserParams params) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try {
                    Intent i = params.createIntent();
                    i.setType("*/*");
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(Intent.createChooser(i, "选择存档文件"), REQ_FILE);
                    return true;
                } catch (Exception e) {
                    fileCb = null;
                    return false;
                }
            }
        });

        /* 导出存档：浏览器分支用的是 Blob + <a download>，WebView 不会自动落盘 */
        web.setDownloadListener(new DownloadListener() {
            public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
                if (url == null || !url.startsWith("blob:")) return;
                final String js =
                    "(async function(){try{var r=await fetch(" + jsQuote(url) + ");" +
                    "var b=await r.blob();" +
                    "return await new Promise(function(res){var f=new FileReader();" +
                    "f.onload=function(){res(String(f.result).split(',')[1]||'')};" +
                    "f.onerror=function(){res('')};f.readAsDataURL(b);});" +
                    "}catch(e){return ''}})()";
                web.evaluateJavascript(js, new ValueCallback<String>() {
                    public void onReceiveValue(String value) {
                        if (value == null) return;
                        String b64 = value.replace("\"", "").trim();
                        if (b64.length() < 32) return;
                        try {
                            byte[] data = Base64.decode(b64, Base64.DEFAULT);
                            File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                            if (dir == null) dir = getFilesDir();
                            File out = new File(dir, "xingluogu-save-"
                                + System.currentTimeMillis() + ".json");
                            FileOutputStream fos = new FileOutputStream(out);
                            fos.write(data);
                            fos.close();
                            Toast.makeText(MainActivity.this,
                                "存档已导出：" + out.getAbsolutePath(),
                                Toast.LENGTH_LONG).show();
                        } catch (Exception e) {
                            Toast.makeText(MainActivity.this, "导出失败",
                                Toast.LENGTH_SHORT).show();
                        }
                    }
                });
            }
        });

        applyImmersive();
        web.loadUrl(BASE + "index.html");
    }

    /* ---------- 移动版「全屏」= 横屏沉浸 ---------- */
    private class ShellBridge {
        @JavascriptInterface
        public void setOrientation(final String mode) {
            runOnUiThread(new Runnable() {
                public void run() {
                    if ("landscape".equals(mode))
                        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
                    else if ("portrait".equals(mode))
                        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT);
                    else
                        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                    applyImmersive();
                }
            });
        }

        @JavascriptInterface
        public void setFullState(boolean on) { fullState = on; }

        @JavascriptInterface
        public boolean isShell() { return true; }
    }

    private void applyImmersive() {
        if (Build.VERSION.SDK_INT < 19) return;
        getWindow().getDecorView().setSystemUiVisibility(
              View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onConfigurationChanged(Configuration cfg) {
        super.onConfigurationChanged(cfg);
        applyImmersive();
        if (web == null) return;
        /* configChanges 里声明了 orientation，Activity 不会重建；
           但 WebView 尺寸要等旋转动画结束才稳定，分三次重算缩放 */
        web.evaluateJavascript("window.__fxFit&&window.__fxFit()", null);
        web.postDelayed(new Runnable() {
            public void run() { web.evaluateJavascript("window.__fxFit&&window.__fxFit()", null); }
        }, 260);
        web.postDelayed(new Runnable() {
            public void run() { web.evaluateJavascript("window.__fxFit&&window.__fxFit()", null); }
        }, 620);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applyImmersive();
    }

    /* ---------- 虚拟站点：assets/www → http://localhost/ ---------- */
    private WebResourceResponse serve(Uri u) {
        if (u == null || !HOST.equals(u.getHost())) return null;
        String path = u.getPath();
        if (path == null || path.length() == 0 || path.equals("/")) path = "/index.html";
        if (path.indexOf("..") >= 0) return notFound();
        try {
            InputStream in = getAssets().open("www" + path);
            String mime = mimeOf(path);
            boolean text = mime.startsWith("text/") || mime.indexOf("javascript") >= 0
                        || mime.indexOf("json") >= 0 || mime.indexOf("manifest") >= 0;
            Map<String, String> h = new HashMap<String, String>();
            h.put("Cache-Control", "no-store");
            h.put("Access-Control-Allow-Origin", "*");
            return new WebResourceResponse(mime, text ? "UTF-8" : null, 200, "OK", h, in);
        } catch (Exception e) {
            return notFound();
        }
    }

    private static WebResourceResponse notFound() {
        Map<String, String> h = new HashMap<String, String>();
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", h,
            new ByteArrayInputStream("404".getBytes()));
    }

    private static String mimeOf(String p) {
        String q = p.toLowerCase();
        if (q.endsWith(".html") || q.endsWith(".htm")) return "text/html";
        if (q.endsWith(".js"))   return "application/javascript";
        if (q.endsWith(".css"))  return "text/css";
        if (q.endsWith(".json")) return "application/json";
        if (q.endsWith(".webmanifest")) return "application/manifest+json";
        if (q.endsWith(".png"))  return "image/png";
        if (q.endsWith(".jpg") || q.endsWith(".jpeg")) return "image/jpeg";
        if (q.endsWith(".gif"))  return "image/gif";
        if (q.endsWith(".webp")) return "image/webp";
        if (q.endsWith(".svg"))  return "image/svg+xml";
        if (q.endsWith(".mp3"))  return "audio/mpeg";
        if (q.endsWith(".ogg"))  return "audio/ogg";
        if (q.endsWith(".wav"))  return "audio/wav";
        if (q.endsWith(".woff2")) return "font/woff2";
        if (q.endsWith(".woff")) return "font/woff";
        if (q.endsWith(".ttf"))  return "font/ttf";
        return "application/octet-stream";
    }

    private static String jsQuote(String s) {
        return "'" + s.replace("\\", "\\\\").replace("'", "\\'") + "'";
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_FILE) {
            Uri[] r = null;
            if (res == RESULT_OK && data != null && data.getData() != null) {
                r = new Uri[]{ data.getData() };
            }
            if (fileCb != null) {
                fileCb.onReceiveValue(r);
                fileCb = null;
            }
        }
    }

    @Override
    public void onBackPressed() {
        /* 横屏全屏下，返回键先回竖屏，再谈退出 */
        if (fullState && web != null) {
            web.evaluateJavascript("window.__fxExitFull&&window.__fxExitFull()", null);
            return;
        }
        long now = System.currentTimeMillis();
        if (now - lastBack < 2200) {
            super.onBackPressed();
            return;
        }
        lastBack = now;
        Toast.makeText(this, "再按一次退出", Toast.LENGTH_SHORT).show();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }
}
