package com.qiangzi0303.growing;

import static org.junit.Assert.*;
import android.app.AlertDialog;
import android.content.Intent;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.lang.reflect.Field;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Run on an Android device; compilation alone does not verify lifecycle behavior. */
@RunWith(AndroidJUnit4.class)
public class ResourceUpdateControllerTest {
    private ActivityScenario<MainActivity> launch() {
        Intent intent = new Intent(InstrumentationRegistry.getInstrumentation().getTargetContext(), MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ActivityScenario<MainActivity> scenario = ActivityScenario.launch(intent);
        scenario.onActivity(this::closeOwnedControllers);
        return scenario;
    }

    private void closeOwnedControllers(MainActivity activity) {
        // Use a real target-process Activity, but isolate the controllers under
        // test from the Activity's automatic update checks. No production test API.
        try {
            for (String name : new String[]{"resources", "updater"}) {
                Field field = MainActivity.class.getDeclaredField(name);
                field.setAccessible(true);
                AutoCloseable owned = (AutoCloseable) field.get(activity);
                if (owned != null) owned.close();
            }
        } catch (Exception error) { throw new AssertionError(error); }
    }

    private AlertDialog dialog(ResourceUpdateController controller) {
        try {
            Field field = ResourceUpdateController.class.getDeclaredField("dialog");
            field.setAccessible(true);
            return (AlertDialog) field.get(controller);
        } catch (ReflectiveOperationException e) { throw new AssertionError(e); }
    }

    @Test public void menuBlocksApkChecksAndCloseDismissesWindow() {
        try (ActivityScenario<MainActivity> scenario = launch()) {
            scenario.onActivity(activity -> {
                try (AppUpdater apk = new AppUpdater(activity);
                     ResourceUpdateController controller = new ResourceUpdateController(activity, apk)) {
                    controller.onStart();
                    controller.showMenu();
                    assertTrue("Visible resource menu must hold the APK update guard", controller.busy());
                    AlertDialog window = dialog(controller);
                    assertNotNull(window);
                    assertTrue(window.isShowing());
                    apk.check(false);
                    assertFalse("APK check must wait while resource UI owns the screen", apk.busy());
                    controller.close();
                    assertFalse("Destroying the controller must dismiss its native window", window.isShowing());
                    assertFalse(controller.busy());
                }
            });
        }
    }

    @Test public void backgroundMenuWaitsForForegroundAndCloseCancelsDeferredUi() {
        try (ActivityScenario<MainActivity> scenario = launch()) {
            scenario.onActivity(activity -> {
                try (AppUpdater apk = new AppUpdater(activity);
                     ResourceUpdateController controller = new ResourceUpdateController(activity, apk)) {
                    controller.onStart();
                    controller.onStop();
                    controller.showMenu();
                    AlertDialog window = dialog(controller);
                    assertTrue("Background controller must not show a window", window == null || !window.isShowing());
                    controller.onStart();
                    window = dialog(controller);
                    assertNotNull("Deferred menu should appear on foreground entry", window);
                    assertTrue(window.isShowing());
                    controller.close();
                    controller.onStart();
                    assertFalse("Closed controller must not resurrect a window", window.isShowing());
                }
            });
        }
    }

    @Test public void prepareCompletesOnMainThread() throws Exception {
        CountDownLatch ready = new CountDownLatch(1);
        AtomicReference<ResourceUpdateController> controller = new AtomicReference<>();
        AtomicReference<AppUpdater> apk = new AtomicReference<>();
        try (ActivityScenario<MainActivity> scenario = launch()) {
            try {
                scenario.onActivity(activity -> {
                    apk.set(new AppUpdater(activity));
                    controller.set(new ResourceUpdateController(activity, apk.get()));
                    controller.get().prepare(() -> {
                        assertEquals(android.os.Looper.getMainLooper(), android.os.Looper.myLooper());
                        ready.countDown();
                    });
                });
                assertTrue("Resource preparation timed out", ready.await(15, TimeUnit.SECONDS));
            } finally {
                scenario.onActivity(activity -> {
                    if (controller.get() != null) controller.get().close();
                    if (apk.get() != null) apk.get().close();
                });
            }
        }
    }

    @Test public void recreatedControllerDoesNotWaitForDownloadWorker() throws Exception {
        CountDownLatch initialized = new CountDownLatch(1), occupied = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1), recreatedReady = new CountDownLatch(1);
        AtomicReference<ResourceUpdateController> controller = new AtomicReference<>();
        AtomicReference<AppUpdater> apk = new AtomicReference<>();
        Field workerField = ResourceUpdateController.class.getDeclaredField("WORKER");
        workerField.setAccessible(true);
        java.util.concurrent.ExecutorService worker = (java.util.concurrent.ExecutorService) workerField.get(null);
        try (ActivityScenario<MainActivity> scenario = launch()) {
            try {
                scenario.onActivity(activity -> {
                    apk.set(new AppUpdater(activity));
                    controller.set(new ResourceUpdateController(activity, apk.get()));
                    controller.get().prepare(initialized::countDown);
                });
                assertTrue(initialized.await(15, TimeUnit.SECONDS));
                worker.execute(() -> {
                    occupied.countDown();
                    try { release.await(15, TimeUnit.SECONDS); }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                });
                assertTrue(occupied.await(5, TimeUnit.SECONDS));
                scenario.onActivity(activity -> { controller.get().close(); apk.get().close(); });
                scenario.recreate();
                scenario.onActivity(activity -> {
                    closeOwnedControllers(activity);
                    apk.set(new AppUpdater(activity));
                    controller.set(new ResourceUpdateController(activity, apk.get()));
                    controller.get().prepare(recreatedReady::countDown);
                });
                assertTrue("Activity recreation must not queue behind an ongoing download", recreatedReady.await(2, TimeUnit.SECONDS));
            } finally {
                release.countDown();
                scenario.onActivity(activity -> {
                    if (controller.get() != null) controller.get().close();
                    if (apk.get() != null) apk.get().close();
                });
            }
        }
    }
}
