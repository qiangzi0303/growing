"""CI-only resource release; signing material never leaves runner temporary storage."""
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import zipfile

import release_github as gh
from apk_limits import MAX_APK_BYTES
import resource_bundle as bundle
from resource_assets import stage_assets
from release_verify import verify

REPO = Path(__file__).resolve().parents[1]


def apk_assets(run_id, sha, scratch):
    run = gh.request('repos/' + gh.REPO + '/actions/runs/' + str(int(run_id)))
    if (run['head_sha'] != sha or run['conclusion'] != 'success' or
            run['path'] != '.github/workflows/android-release.yml' or run['head_branch'] != 'main'):
        raise ValueError('APK run does not identify a successful same-commit Android release')
    artifacts = gh.request('repos/' + gh.REPO + '/actions/runs/' + str(run['id']) + '/artifacts')['artifacts']
    selected = [a for a in artifacts if a['name'] == 'growing-signed-apk-' + str(run['run_number']) and not a['expired']]
    if len(selected) != 1:
        raise ValueError('Expected signed APK artifact missing')
    filename = 'growing-1.0.' + str(run['run_number']) + '.apk'
    with zipfile.ZipFile(io.BytesIO(gh.download(selected[0]['archive_download_url']))) as archive:
        for entry in archive.infolist():
            if not (scratch / entry.filename).resolve().is_relative_to(scratch.resolve()) or entry.file_size > MAX_APK_BYTES:
                raise ValueError('Unsafe APK artifact entry')
        archive.extractall(scratch)
    verify(REPO, scratch, run['run_number'])
    apk = scratch / filename
    assets = scratch / 'apk-assets'
    bundle.extract_apk_resources(apk, assets)
    return assets, run['run_number']


def main():
    sha = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=REPO, text=True).strip()
    if sha != os.environ['EXPECTED_SHA'] or sha != os.environ['GITHUB_SHA']:
        raise ValueError('Resource workflow commit mismatch')
    config = json.loads((REPO / 'app/src/main/assets/resource-update-config.json').read_text())
    if not config.get('enabled') or config['channel'] != os.environ['RESOURCE_CHANNEL']:
        raise ValueError('Resource updates/channel not enabled in committed configuration')
    scratch = Path(os.environ['RUNNER_TEMP']) / 'resource-release'
    scratch.mkdir(parents=True, exist_ok=True)
    key = scratch / 'signing.pem'
    try:
        key.write_text(os.environ.pop('RESOURCE_SIGNING_PRIVATE_KEY'), encoding='utf-8')
        key.chmod(0o600)
        key_id = os.environ['RESOURCE_KEY_ID']
        bundle.check_signing_key(key, key_id, config['publicKeys'])
        minimum = int(os.environ['RESOURCE_MIN_APK'])
        assets = REPO / 'app/src/main/assets'
        if os.environ.get('APK_RUN_ID'):
            assets, apk_version = apk_assets(os.environ['APK_RUN_ID'], sha, scratch)
            if minimum < apk_version:
                raise ValueError('Full resource release must require its APK version')
        else:
            subprocess.run(['node', 'scripts/build-learning-ui.mjs'], cwd=REPO, check=True)
            subprocess.run(['python3', 'scripts/sync-platform.py'], cwd=REPO, check=True)
            subprocess.run(['python3', 'scripts/verify-assets.py'], cwd=REPO, check=True)
            assets = stage_assets(assets, scratch / 'canonical-assets')
            expected = os.environ.get('EXPECTED_ASSETS_SHA256')
            if not expected or bundle.files_fingerprint(bundle.base_manifest(assets)['files']) != expected:
                raise ValueError('CI resource bytes differ from the deployed website build; refusing activation')
        created = subprocess.check_output(['git', 'show', '-s', '--format=%cI', sha], cwd=REPO, text=True).strip()
        folder = scratch / 'bundle'
        bundle.create_bundle(assets, folder, int(os.environ['RESOURCE_VERSION']), config['shellContract'],
            minimum, key_id, key, sha, maximum=int(os.environ['RESOURCE_MAX_APK']) if os.environ.get('RESOURCE_MAX_APK') else None,
            created_at=created)
        report = bundle.publish_bundle(folder, config['origin'], config['channel'], config['publicKeys'], os.environ['RESOURCE_PUBLISH_TOKEN'])
        output = REPO / 'resource-release-metadata'
        output.mkdir(exist_ok=True)
        for name in ('manifest.json', 'manifest.sig'):
            shutil.copyfile(folder / name, output / name)
        (output / 'report.json').write_text(json.dumps(report), encoding='utf-8')
    finally:
        key.unlink(missing_ok=True)


if __name__ == '__main__':
    main()
