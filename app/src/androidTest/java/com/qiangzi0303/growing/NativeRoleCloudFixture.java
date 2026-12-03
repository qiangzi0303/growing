package com.qiangzi0303.growing;

import static org.junit.Assert.*;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.runner.lifecycle.ActivityLifecycleCallback;
import androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry;
import androidx.test.runner.lifecycle.Stage;
import androidx.webkit.WebViewCompat;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

/** Installs HTTP fixtures before MainActivity registers its production document-start bundle. */
final class NativeRoleCloudFixture implements AutoCloseable {
    private final Set<ViewGroup> groups = new HashSet<>();
    private final Set<WebView> installed = new HashSet<>();
    private final String script;
    private final ActivityLifecycleCallback lifecycle = (activity, stage) -> {
        if (activity instanceof MainActivity && stage == Stage.CREATED) {
            // prepare() posts showLearning to the UI queue after onCreate returns.
            View content = activity.findViewById(android.R.id.content);
            assertNotNull("MainActivity content root", content);
            watch(content);
        }
    };
    private final ViewGroup.OnHierarchyChangeListener hierarchy = new ViewGroup.OnHierarchyChangeListener() {
        @Override public void onChildViewAdded(View parent, View child) { watch(child); }
        @Override public void onChildViewRemoved(View parent, View child) { }
    };

    NativeRoleCloudFixture() throws Exception {
        try (InputStream input = InstrumentationRegistry.getInstrumentation().getContext().getAssets().open("native-role-cloud.js");
             ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[4096]; int count;
            while ((count = input.read(buffer)) != -1) bytes.write(buffer, 0, count);
            script = bytes.toString(StandardCharsets.UTF_8.name());
        }
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
            ActivityLifecycleMonitorRegistry.getInstance().addLifecycleCallback(lifecycle));
    }

    private void watch(View view) {
        if (view instanceof WebView) {
            WebView web = (WebView) view;
            if (installed.add(web)) {
                assertNull("Fixture must attach before the first navigation", web.getUrl());
                WebViewCompat.addDocumentStartJavaScript(web, script,
                    Collections.singleton("https://appassets.androidplatform.net"));
            }
        } else if (view instanceof ViewGroup && groups.add((ViewGroup) view)) {
            ViewGroup group = (ViewGroup) view;
            group.setOnHierarchyChangeListener(hierarchy);
            for (int i = 0; i < group.getChildCount(); i++) watch(group.getChildAt(i));
        }
    }

    void assertInstalled(WebView web) {
        assertTrue("Cloud mock must be installed by the pre-navigation hierarchy callback", installed.contains(web));
    }

    @Override public void close() {
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            ActivityLifecycleMonitorRegistry.getInstance().removeLifecycleCallback(lifecycle);
            for (ViewGroup group : groups) group.setOnHierarchyChangeListener(null);
            groups.clear(); installed.clear();
        });
    }
}
