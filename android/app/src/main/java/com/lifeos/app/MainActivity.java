package com.lifeos.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.HashMap;
import java.util.Map;

/** Mostra a interface (os arquivos de dist/, dentro do APK) e a liga ao Android por Bridge. */
public final class MainActivity extends Activity {
    private static final String HOST = "lifeos.localhost";
    private static final int FILE = 1, BACKUP = 2, NOTIFY = 3, MIN_WEBVIEW = 117;
    private static final String CSP = "default-src 'self'; img-src 'self' https: data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' https://openlibrary.org; frame-src 'none'; base-uri 'self'; form-action 'self'";
    private static final Map<String, String> MIME = new HashMap<>();
    static {
        String[] m = {"html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "webmanifest", "application/manifest+json", "svg", "image/svg+xml",
                "png", "image/png", "jpg", "image/jpeg", "webp", "image/webp", "gif", "image/gif", "woff2", "font/woff2"};
        for (int i = 0; i < m.length; i += 2) MIME.put(m[i], m[i + 1]);
    }

    private FrameLayout root;
    private WebView web;
    private ValueCallback<Uri[]> chooser;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        PackageInfo engine = WebView.getCurrentWebViewPackage();
        if (engine == null || major(engine.versionName) < MIN_WEBVIEW) { askUpdate(); return; }

        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web);
        setContentView(root);
        edges();
        paint((getResources().getConfiguration().uiMode & 0x30) == 0x20);

        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.addJavascriptInterface(new Bridge(this), "LifeAndroid");
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Pickers());
        if (saved == null || web.restoreState(saved) == null) web.loadUrl("https://" + HOST + "/");
    }

    private static int major(String version) {
        try { return Integer.parseInt(version.split("\\.")[0]); } catch (RuntimeException e) { return MIN_WEBVIEW; }
    }

    private void askUpdate() {
        new AlertDialog.Builder(this).setTitle("Atualize o componente de internet do Android")
                .setMessage("O Life OS usa o \"Android System WebView\", e o deste celular está antigo. Atualize pela Play Store e abra o app de novo.")
                .setCancelable(false).setNegativeButton("Fechar", (d, w) -> finish())
                .setPositiveButton("Abrir Play Store", (d, w) -> { open(Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview")); finish(); }).show();
    }

    // ——— Aparência ———

    /** O conteúdo não fica sob as barras do sistema nem sob o teclado. */
    private void edges() {
        if (Build.VERSION.SDK_INT < 30) return;
        getWindow().setDecorFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener((v, all) -> {
            Insets i = all.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
    }

    @SuppressWarnings("deprecation")
    void paint(boolean dark) {
        if (root == null) return;
        int ground = Color.parseColor(dark ? "#0D1412" : "#EDF1EE");
        root.setBackgroundColor(ground);
        if (Build.VERSION.SDK_INT < 35) {
            getWindow().setStatusBarColor(ground);
            getWindow().setNavigationBarColor(ground);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            WindowInsetsController c = root.getWindowInsetsController();
            if (c == null) root.post(() -> { WindowInsetsController x = root.getWindowInsetsController(); if (x != null) x.setSystemBarsAppearance(dark ? 0 : light, light); });
            else c.setSystemBarsAppearance(dark ? 0 : light, light);
        } else getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    }

    void print() {
        ((PrintManager) getSystemService(Context.PRINT_SERVICE)).print("Life OS", web.createPrintDocumentAdapter("Life OS"), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
    }

    // ——— Ciclo de vida ———

    @Override protected void onStart() { super.onStart(); Alarms.visible = true; }
    @Override protected void onStop() { Alarms.visible = false; super.onStop(); }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); if (web != null) web.saveState(out); }
    @Override protected void onDestroy() { if (web != null) { root.removeView(web); web.destroy(); web = null; } super.onDestroy(); }

    /**
     * O WebView às vezes não avisa o Android que há um quadro novo quando a página muda de uma vez só, sem animação, e a tela
     * fica parada no quadro antigo. Pedir o redesenho logo depois do toque garante que o resultado apareça.
     */
    private final Runnable redraw = () -> { if (web != null) web.invalidate(); };

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        if (e.getActionMasked() == MotionEvent.ACTION_UP && root != null) for (int ms : new int[]{60, 200, 600}) root.postDelayed(redraw, ms);
        return super.dispatchTouchEvent(e);
    }

    @SuppressWarnings("deprecation")
    @SuppressLint("GestureBackNavigation")
    @Override
    public void onBackPressed() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("!!(window.lifeBack && window.lifeBack())", handled -> { if (!"true".equals(handled)) moveTaskToBack(true); else root.postDelayed(redraw, 100); });
    }

    private void open(Uri uri) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (ActivityNotFoundException e) { Toast.makeText(this, "Nenhum app abre este link.", Toast.LENGTH_LONG).show(); }
    }

    private void event(String name) { if (web != null) web.evaluateJavascript("window.lifeEvent && window.lifeEvent('" + name + "')", null); }

    // ——— Permissão e arquivos ———

    void askNotifications() {
        if (Build.VERSION.SDK_INT < 33) { event("permission"); return; }
        getPreferences(MODE_PRIVATE).edit().putBoolean("asked", true).apply();
        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFY);
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) { if (code == NOTIFY) event("permission"); }

    void pickBackup() { pick("*/*", BACKUP); }

    private boolean pick(String type, int code) {
        try {
            startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type), code);
            return true;
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "Nenhum app de arquivos encontrado.", Toast.LENGTH_LONG).show();
            return false;
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == FILE && chooser != null) {
            chooser.onReceiveValue(uri == null ? null : new Uri[]{uri});
            chooser = null;
        } else if (code == BACKUP && uri != null) {
            new Thread(() -> {
                try (InputStream in = getContentResolver().openInputStream(uri)) {
                    if (in == null) throw new IOException("vazio");
                    Files.copy(in, Db.get(this).picked.toPath(), StandardCopyOption.REPLACE_EXISTING);
                    runOnUiThread(() -> event("picked"));
                } catch (IOException | SecurityException e) {
                    runOnUiThread(() -> Toast.makeText(this, "Não consegui ler esse arquivo.", Toast.LENGTH_LONG).show());
                }
            }).start();
        }
    }

    private final class Pickers extends WebChromeClient {
        /** A primeira linha da pergunta vira título; o padrão do Android mostraria o endereço interno da página. */
        @Override
        public boolean onJsConfirm(WebView v, String url, String message, JsResult result) {
            String[] parts = message.split("\n\n", 2);
            AlertDialog.Builder b = new AlertDialog.Builder(MainActivity.this).setTitle(parts[0])
                    .setPositiveButton("Continuar", (d, w) -> result.confirm()).setNegativeButton("Cancelar", (d, w) -> result.cancel()).setOnCancelListener(d -> result.cancel());
            if (parts.length > 1) b.setMessage(parts[1]);
            b.show();
            return true;
        }

        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams params) {
            if (chooser != null) chooser.onReceiveValue(null);
            chooser = done;
            String[] accept = params.getAcceptTypes();
            // Extratos e backups chegam com tipos variados; filtrar por extensão esconderia arquivos bons.
            if (pick(accept.length > 0 && accept[0].startsWith("image/") ? "image/*" : "*/*", FILE)) return true;
            chooser = null;
            return false;
        }
    }

    // ——— Páginas ———

    private final class Pages extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            // Só a interface do app enxerga os dados: qualquer outro endereço abre no navegador.
            if (HOST.equals(r.getUrl().getHost()) && "https".equals(r.getUrl().getScheme())) return false;
            open(r.getUrl());
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath();
            try {
                if (path.startsWith("/files/")) {
                    String name = path.substring(7);
                    if (!Db.PHOTO.matcher(name).matches()) return reply(404, "text/plain", new ByteArrayInputStream(new byte[0]));
                    return reply(200, mime(name), new FileInputStream(new File(Db.get(MainActivity.this).photos, name)));
                }
                // Rotas da interface não têm extensão e recebem a página principal.
                if (!path.substring(path.lastIndexOf('/')).contains(".")) path = "/index.html";
                return reply(200, mime(path), getAssets().open("www" + path));
            } catch (IOException e) {
                return reply(404, "text/plain", new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            // O Android encerrou a página para liberar memória. Os dados já estão gravados; basta reabrir.
            recreate();
            return true;
        }

        private String mime(String name) {
            String m = MIME.get(name.substring(name.lastIndexOf('.') + 1));
            return m == null ? "application/octet-stream" : m;
        }

        private WebResourceResponse reply(int code, String mime, InputStream body) {
            Map<String, String> h = new HashMap<>();
            h.put("Content-Security-Policy", CSP);
            h.put("X-Content-Type-Options", "nosniff");
            h.put("Cache-Control", "no-cache");
            return new WebResourceResponse(mime, "utf-8", code, code == 200 ? "OK" : "Not Found", h, body);
        }
    }
}
