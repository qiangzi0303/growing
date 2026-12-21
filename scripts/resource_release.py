"""Conservative release classification shared by the release coordinator and tests."""
from pathlib import PurePosixPath
from resource_bundle import FROZEN

ASSETS = 'app/src/main/assets/'
FROZEN_PATHS = {ASSETS + path for path in FROZEN} | {
    'platform-web/' + PurePosixPath(path).name for path in FROZEN
}
# Only reviewed web generators belong here. Their outputs are classified again after the build.
RESOURCE_INPUTS = {
    'scripts/build-learning-ui.mjs', 'scripts/build-worker-assets.py',
    'scripts/build-jiangnanhui-source-bank.cjs', 'scripts/build-english-daily.cjs',
    'scripts/build-week13.cjs', 'scripts/build-duck-catalog.cjs',
    'scripts/build-english-visual-atlas.cjs', 'scripts/build-thermal-source-bank.py',
    'scripts/sync-platform.py', 'scripts/sync-duck.py', 'scripts/vendor-math-format.cjs',
    'data/english-daily/selection.json', 'data/jiangnanhui-20261202/reviewed-sources.json',
}
RELEASE_TOOLS = {
    'release.bat', 'scripts/release.py', 'scripts/resource_release.py',
    'scripts/resource_ci.py', '.github/workflows/resource-release.yml',
    'scripts/release_github.py', 'scripts/release_verify.py',
    'scripts/apk_limits.py', 'scripts/publish-apk.py',
    # Local preview and separately queued lesson media, outside the Android assets.
    'scripts/local-physics-media.mts', 'scripts/media-release-plan.mjs',
    'scripts/package-physics-daily.mjs', 'scripts/physics-concept-package.mjs',
}


def classify_changes(paths):
    mode = 'none'
    for path in set(paths) - {''}:
        if path.startswith('docs/') or path == 'README.md' or path in RELEASE_TOOLS:
            continue
        if path in FROZEN_PATHS:
            return 'full'
        if (path in RESOURCE_INPUTS or path.startswith((ASSETS + 'web/', 'learning-ui/src/', 'platform-web/vendor/'))
                or (path.startswith('data/thermal-source/') and path.endswith('.json'))):
            mode = 'resources'
        elif path.startswith('platform-web/') and PurePosixPath(path).suffix in ('.html', '.css', '.js'):
            mode = 'resources'
        elif (path.startswith(('cloudflare/src/', 'cloudflare/migrations/', 'console-web/src/', 'server/'))
              or path in ('scripts/build-photo-learning-catalog.cjs', 'scripts/export-english-rules.cjs',
                          'scripts/stamp_public_assets.py')):
            if mode == 'none':
                mode = 'web'
        elif path.startswith(('learning-ui/test/', 'cloudflare/test/', 'console-web/test/')) or path.startswith('scripts/test_') or path.endswith(('.test.js', '.test.cjs', '.test.ts')):
            continue
        else:
            # Build configuration, native files and unknown inputs require an APK review/build.
            return 'full'
    return mode
