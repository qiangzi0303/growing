package com.qiangzi0303.growing;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.URLConnection;
import java.util.Collections;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/** Native update UI remains reachable when the classroom page cannot start. */
final class ResourceUpdateController implements AutoCloseable {
    private static final ExecutorService WORKER = Executors.newSingleThreadExecutor();
    private static final AtomicBoolean RUNNING = new AtomicBoolean();
    private static volatile boolean initialized;
    private static ResourceStore store;
    private static ResourceUpdater.Config config;
    private static ResourceUpdater transport;
    private static String startupError;
    private final Activity activity;
    private final AppUpdater apk;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final SharedPreferences preferences;
    private boolean started, closed, healthy, recoveryShown, transitioning;
    private AlertDialog dialog;
    private Runnable deferred;

    ResourceUpdateController(Activity activity, AppUpdater apk) {
        this.activity = activity; this.apk = apk;
        preferences = activity.getSharedPreferences("resource-updates-ui-v1", Context.MODE_PRIVATE);
        apk.setResourceBusy(this::busy);
    }
    void prepare(Runnable ready) {
        if (initialized) {
            handler.post(() -> { if (!closed && !activity.isFinishing() && !activity.isDestroyed()) ready.run(); });
            return;
        }
        Context application = activity.getApplicationContext();
        WORKER.execute(() -> {
            initialize(application);
            handler.post(() -> { if (!closed && !activity.isFinishing() && !activity.isDestroyed()) ready.run(); });
        });
    }
    private static synchronized void initialize(Context context) {
        if (initialized) return;
        try (InputStream input = context.getAssets().open("resource-update-config.json")) {
            config = ResourceUpdater.Config.parse(ResourceStore.read(input, 32768));
            if (!config.enabled) return;
            ResourceManifest base;
            try (InputStream baseline = context.getAssets().open("resource-base-manifest.json")) {
                base = ResourceManifest.baseline(ResourceStore.read(baseline, ResourceManifest.MAX_MANIFEST_BYTES));
            }
            ResourceStore candidate = new ResourceStore(new File(context.getFilesDir(), "resource-updates"), base,
                path -> context.getAssets().open(path), config.publicKeys, config.shellContract, BuildConfig.VERSION_CODE);
            candidate.beginSession();
            store = candidate;
            transport = new ResourceUpdater(store, config, BuildConfig.VERSION_CODE);
        } catch (Exception error) {
            startupError = "学习内容更新暂不可用，已使用安装包内置课堂。";
            store = null; transport = null;
        } finally { initialized = true; }
    }
    boolean enabled() { return config != null && config.enabled; }
    boolean busy() { return RUNNING.get() || dialog != null || transitioning; }
    String versionLabel() {
        if (store == null) return "内置学习内容";
        try {
            String current = store.currentVersion() == 0 ? "内置学习内容" : "学习内容 " + store.currentVersion();
            return current + (store.pendingVersion() > 0 ? "（更新已就绪）" : "");
        } catch (IOException e) { return "内置学习内容"; }
    }
    void onStart() {
        if (closed) return;
        started = true;
        if (deferred != null) { Runnable action = deferred; deferred = null; present(action); }
        else handler.postDelayed(() -> { if (started && !closed) check(false); }, 4000);
    }
    void onStop() { started = false; }
    private void present(Runnable action) {
        if (closed || activity.isFinishing() || activity.isDestroyed()) return;
        if (!started) { deferred = action; return; }
        if (apk.busy()) { handler.postDelayed(() -> present(action), 1000); return; }
        action.run();
    }
    private void showDialog(AlertDialog window) {
        dialog = window;
        window.setOnDismissListener(d -> {
            if (dialog == window) dialog = null;
            handler.post(this::resumeApk);
        });
        window.show();
    }
    private void afterDismiss(android.content.DialogInterface window, Runnable action) {
        transitioning = true;
        window.dismiss();
        handler.post(() -> { transitioning = false; present(action); });
    }
    void check(boolean manual) {
        if (closed) return;
        if (transport == null) {
            if (manual) message(startupError != null ? startupError : "此安装包尚未启用学习内容更新，请检查应用更新。");
            return;
        }
        if (busy() || apk.busy()) { if (manual) message("正在处理更新，请稍候。"); return; }
        if (store.pendingVersion() > 0) { if (manual) message("学习内容已准备好，下次应用完整启动时生效。"); return; }
        long now = System.currentTimeMillis();
        if (!ResourceUpdatePolicy.shouldCheck(manual, now, preferences.getLong("lastCheck", 0))) return;
        if (!RUNNING.compareAndSet(false, true)) return;
        preferences.edit().putLong("lastCheck", now).apply();
        if (manual) message("正在检查学习内容更新…");
        WORKER.execute(() -> {
            ResourceUpdater.Update update = null; String error = null;
            try { update = transport.check(); }
            catch (IOException | RuntimeException e) { error = "学习内容检查失败，当前课堂仍可使用，请稍后重试。"; }
            final ResourceUpdater.Update result = update; final String failure = error;
            handler.post(() -> {
                RUNNING.set(false);
                present(() -> {
                    if (failure != null) { if (manual) message(failure); resumeApk(); return; }
                    if (result == null) { if (manual) message("当前学习内容已是可用的最新版本。"); resumeApk(); return; }
                    if (automaticNetwork()) download(result, false);
                    else {
                        showDialog(new AlertDialog.Builder(activity).setTitle("学习内容更新")
                            .setMessage(String.format(Locale.CHINA, "本次需下载约 %.2f MB。当前不是免费 Wi-Fi，是否继续？\n下载后在下次应用完整启动时生效。", result.downloadBytes / 1_000_000d))
                            .setPositiveButton("下载", (d, w) -> afterDismiss(d, () -> download(result, true))).setNegativeButton("稍后", null).create());
                    }
                });
            });
        });
    }
    private boolean automaticNetwork() {
        ConnectivityManager manager = (ConnectivityManager) activity.getSystemService(Context.CONNECTIVITY_SERVICE);
        if (manager == null) return false;
        NetworkCapabilities network = manager.getNetworkCapabilities(manager.getActiveNetwork());
        return network != null && ResourceUpdatePolicy.autoDownload(network.hasTransport(NetworkCapabilities.TRANSPORT_WIFI), manager.isActiveNetworkMetered());
    }
    private void download(ResourceUpdater.Update update, boolean consent) {
        if (!consent && !automaticNetwork()) { message("网络已变化，稍后可手动下载更新。"); resumeApk(); return; }
        if (!RUNNING.compareAndSet(false, true)) return;
        WORKER.execute(() -> {
            String message;
            try { transport.download(update, () -> consent || automaticNetwork()); message = "学习内容已准备好，下次应用完整启动时生效。"; }
            catch (IOException | RuntimeException error) { message = "更新未完成，旧课堂仍可使用。请检查网络及存储空间后重试。"; }
            final String result = message;
            handler.post(() -> { RUNNING.set(false); present(() -> message(result)); resumeApk(); });
        });
    }
    void showMenu() {
        present(this::showMenuNow);
    }
    private void showMenuNow() {
        if (busy() || apk.busy()) { message("正在处理更新，请稍候。"); return; }
        showDialog(new AlertDialog.Builder(activity).setTitle("更新与恢复 · " + versionLabel())
            .setItems(new String[]{"检查学习内容更新", "检查应用更新（" + BuildConfig.VERSION_NAME + "）", "恢复上一版学习内容"}, (d, which) -> {
                afterDismiss(d, () -> {
                    if (which == 0) check(true);
                    else if (which == 1) apk.check(true);
                    else confirmRestore();
                });
            }).setNegativeButton("关闭", null).create());
    }
    private void confirmRestore() {
        if (store == null) { message("当前使用安装包内置课堂。"); return; }
        showDialog(new AlertDialog.Builder(activity).setTitle("恢复学习内容")
            .setMessage("将在下次应用完整启动时恢复上一版或内置课堂，不删除账号、成绩和草稿。")
            .setPositiveButton("安排恢复", (d, w) -> afterDismiss(d, this::restore))
            .setNegativeButton("取消", null).create());
    }
    private void restore() {
        if (!RUNNING.compareAndSet(false, true)) { message("请等待正在进行的更新完成。"); return; }
        WORKER.execute(() -> {
            String result;
            try { store.restorePrevious(); result = "已安排恢复，请保存作答后完整退出并重新启动应用。"; }
            catch (IOException | RuntimeException error) { result = "恢复状态未能保存，请检查存储空间。"; }
            final String notice = result;
            handler.post(() -> { RUNNING.set(false); present(() -> message(notice)); resumeApk(); });
        });
    }
    WebResourceResponse load(String path) {
        if (store == null) return null;
        if (!path.startsWith("web/") || ResourceManifest.isFrozenPath(path)) return null;
        try {
            if (!ResourceManifest.isResourcePath(path)) return missing();
            InputStream input = store.open(path);
            if (input == null) return missing();
            String mime = path.endsWith(".js") || path.endsWith(".mjs") ? "application/javascript" : URLConnection.guessContentTypeFromName(path);
            if (mime == null) mime = "application/octet-stream";
            return new WebResourceResponse(mime, "UTF-8", 200, "OK", Collections.singletonMap("Cache-Control", "no-store"), input);
        } catch (IOException error) { handler.post(() -> showRecovery(true)); return missing(); }
    }
    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", Collections.singletonMap("Cache-Control", "no-store"), new ByteArrayInputStream(new byte[0]));
    }
    void bootStarted() {
        if (store == null) return;
        try { store.markBootStarted(); }
        catch (IOException e) { showRecovery(true); }
        handler.postDelayed(() -> { if (!healthy && !closed) showRecovery(false); }, 15000);
    }
    void pageFinished(WebView view, String url) {
        probeReady(view, url, 0);
    }
    private void probeReady(WebView view, String url, int attempt) {
        if (store == null || closed || healthy || url == null || !url.equals(view.getUrl())
                || !url.startsWith("https://appassets.androidplatform.net/assets/web/")) return;
        // Both local DOM rendering and native storage must work. Network/AI requests
        // are deliberately excluded. Students must reach the actual lesson home.
        view.evaluateJavascript("(()=>{try{if(document.readyState!=='complete'||!window.GrowingNative||JSON.parse(GrowingNative.keys()).ok!==true)return false;"
            + "if(location.pathname.includes('/app-design/'))return !!window.GrowingStudentPages&&!!document.querySelector('[data-student-vue] a,[data-student-vue] button');"
            + "const session=JSON.parse(localStorage.getItem('growing-cloud-session-v1')||'null');"
            + "if(session?.user?.role==='Student'&&session.user.id===GrowingNative.identityAccount())return false;"
            + "return !!window.GrowingCloud&&!!document.querySelector('#app form,#app button,#app a')"
            + "}catch(e){return false}})()", result -> {
            if (closed || healthy || !url.equals(view.getUrl())) return;
            if (!"true".equals(result)) {
                if (attempt < 30) handler.postDelayed(() -> probeReady(view, url, attempt + 1), 1000);
                return;
            }
            try { store.markHealthy(); healthy = true; }
            catch (IOException error) { showRecovery(true); }
        });
    }
    private void showRecovery(boolean damaged) {
        if ((!damaged && healthy) || recoveryShown || closed) return;
        present(() -> {
        if ((!damaged && healthy) || recoveryShown) return;
        if (busy() || apk.busy()) { handler.postDelayed(() -> showRecovery(damaged), 1000); return; }
        recoveryShown = true;
        showDialog(new AlertDialog.Builder(activity).setTitle(damaged ? "学习内容读取失败" : "课堂未能正常启动")
            .setMessage("可以恢复上一版学习内容，账号和学习记录会保留。")
            .setPositiveButton("恢复学习内容", (d, w) -> afterDismiss(d, this::confirmRestore)).setNegativeButton("稍后", null).create());
        });
    }
    private void resumeApk() { if (started && !closed && !busy()) apk.onStart(); }
    private void message(String text) { Toast.makeText(activity, text, Toast.LENGTH_LONG).show(); }
    @Override public void close() { closed = true; deferred = null; if (dialog != null) { dialog.dismiss(); dialog = null; } }
}
