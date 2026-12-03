package com.qiangzi0303.growing;

import org.junit.Test;
import static org.junit.Assert.*;

public class ResourceUpdatePolicyTest {
    @Test public void automaticChecksAreBoundedButManualChecksAreImmediate() {
        assertTrue(ResourceUpdatePolicy.shouldCheck(true, 100, 99));
        assertTrue(ResourceUpdatePolicy.shouldCheck(false, 100, 0));
        assertFalse(ResourceUpdatePolicy.shouldCheck(false, 100, 99));
        assertTrue(ResourceUpdatePolicy.shouldCheck(false, 21_600_100, 100));
        assertTrue(ResourceUpdatePolicy.shouldCheck(false, 90, 100));
    }
    @Test public void automaticDownloadNeedsUnmeteredWifi() {
        assertTrue(ResourceUpdatePolicy.autoDownload(true, false));
        assertFalse(ResourceUpdatePolicy.autoDownload(true, true));
        assertFalse(ResourceUpdatePolicy.autoDownload(false, false));
        assertFalse(ResourceUpdatePolicy.autoDownload(false, true));
    }
}
