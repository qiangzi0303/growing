package com.qiangzi0303.growing;

final class ResourceUpdatePolicy {
    private ResourceUpdatePolicy() {}
    static boolean shouldCheck(boolean manual, long now, long last) {
        return manual || last == 0 || now < last || now - last >= 6 * 60 * 60 * 1000;
    }
    static boolean autoDownload(boolean wifi, boolean metered) { return wifi && !metered; }
}
