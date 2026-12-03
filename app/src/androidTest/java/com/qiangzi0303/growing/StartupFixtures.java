package com.qiangzi0303.growing;

import static org.junit.Assert.*;
import android.os.Looper;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.EditText;
import androidx.test.core.app.ActivityScenario;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Predicate;

/** Activity launch can finish while resource preparation still owns the loading screen. */
final class StartupFixtures {
    static void login(ActivityScenario<MainActivity> scenario) throws InterruptedException {
        await(scenario, "native login username field", view -> view instanceof EditText
            && "用户名".equals(String.valueOf(view.getContentDescription())));
    }

    static void webView(ActivityScenario<MainActivity> scenario) throws InterruptedException {
        await(scenario, "learning WebView", view -> view instanceof WebView);
    }

    private static void await(ActivityScenario<MainActivity> scenario, String expected,
                              Predicate<View> condition) throws InterruptedException {
        assertNotEquals("Startup polling must not block the main thread", Looper.getMainLooper(), Looper.myLooper());
        long deadline = SystemClock.elapsedRealtime() + 15_000;
        AtomicBoolean ready = new AtomicBoolean();
        while (true) {
            scenario.onActivity(activity -> ready.set(contains(activity.getWindow().getDecorView(), condition)));
            if (ready.get()) return;
            long remaining = deadline - SystemClock.elapsedRealtime();
            if (remaining <= 0) {
                fail("Startup timed out after 15000 ms waiting for " + expected);
            }
            Thread.sleep(Math.min(50, remaining));
        }
    }

    private static boolean contains(View view, Predicate<View> condition) {
        if (condition.test(view)) return true;
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                if (contains(group.getChildAt(i), condition)) return true;
            }
        }
        return false;
    }
}
