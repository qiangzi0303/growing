"""Conservative release classification shared by the release coordinator and tests."""
from pathlib import PurePosixPath
from resource_bundle import FROZEN

ASSETS = 'app/src/main/assets/'


def classify_changes(paths):
    mode = 'none'
    frozen_sources = {'platform-web/' + PurePosixPath(path).name for path in FROZEN}
    for path in set(paths) - {''}:
        if path.startswith('docs/') or path in ('README.md',):
            continue
        if path in frozen_sources or path in {ASSETS + name for name in FROZEN}:
            return 'full'
        if path.startswith(ASSETS + 'web/') or path.startswith('learning-ui/src/'):
            mode = 'resources'
        elif path.startswith('platform-web/') and PurePosixPath(path).suffix in ('.html', '.css', '.js'):
            mode = 'resources'
        elif path.startswith(('cloudflare/src/', 'cloudflare/migrations/', 'console-web/src/', 'server/')):
            if mode == 'none':
                mode = 'web'
        elif path.startswith(('learning-ui/test/', 'cloudflare/test/', 'console-web/test/')) or path.startswith('scripts/test_') or path.endswith(('.test.js', '.test.cjs', '.test.ts')):
            continue
        else:
            # Build configuration, native files and unknown inputs require an APK review/build.
            return 'full'
    return mode
