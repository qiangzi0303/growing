"""One command: validate, commit, publish main, deploy Worker, verify signed APK.

--check performs local validation and read-only remote preflight; never releases.
--offline skips remote preflight and is only valid with --check.
"""
import argparse
from contextlib import contextmanager
import datetime as dt
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
import zipfile

import release_github as gh
from apk_limits import MAX_APK_BYTES
from release_verify import verify
from resource_release import classify_changes
import resource_bundle

REPO = Path(__file__).resolve().parents[1]
ROOT = REPO.parent
DATA = ROOT / '.nmai/releases'
SITES = ('https://007yx.com', 'https://growing-platform.qiangzi0303.workers.dev')
ACCOUNT = '6f0c4aab0809106135ea599bb0fa6f3e'
DATABASE = '4c05083b-7ab5-4175-b3d6-9ac944b61716'
BASE = 'repos/' + gh.REPO
# Reviewed public Vite defaults only; any content change requires another review.
PUBLIC_CONSOLE_ENV = {
    'console-web/.env': '611eb1709645f1173fd1af7314d7b90eb7cf2fac7c249d984ad364876b6d322d',
    'console-web/.env.prod': '95a41a63b0302ccce3f6282367575908b582ea0415f0f5a7d7b9182ead04ede3',
    'console-web/.env.test': '6b7d92d62ec70922261c47adabe1874a24054136f8810f3016c13a8d6b0dda05',
}


def public_console_env(path):
    expected = PUBLIC_CONSOLE_ENV.get(path.relative_to(REPO).as_posix())
    return bool(expected and path.is_file() and
                hashlib.sha256(path.read_bytes().replace(b'\r\n', b'\n')).hexdigest() == expected)


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    temporary.replace(path)


@contextmanager
def release_lock():
    DATA.mkdir(parents=True, exist_ok=True)
    with (DATA / 'release.lock').open('a+b') as stream:
        stream.seek(0)
        if os.name == 'nt':
            import msvcrt
            # Windows byte-range locks also prohibit reads by another process.
            if os.fstat(stream.fileno()).st_size == 0:
                stream.write(b'0')
                stream.flush()
            stream.seek(0)
            try:
                msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
            except OSError:
                raise RuntimeError('Another release process is running.') from None
        else:
            import fcntl
            fcntl.flock(stream, fcntl.LOCK_EX | fcntl.LOCK_NB)
        try:
            yield
        finally:
            stream.seek(0)
            if os.name == 'nt':
                msvcrt.locking(stream.fileno(), msvcrt.LK_UNLCK, 1)


class Release:
    def __init__(self, args):
        self.args = args
        self.logs = ROOT / '.nmai/tmp/releases' / dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f')
        self.logs.mkdir(parents=True)
        self.number = 0
        self.env = dict(os.environ, PYTHONUTF8='1', PYTHONUNBUFFERED='1',
                        PYTHONDONTWRITEBYTECODE='1',
                        WRANGLER_SEND_METRICS='false', CLOUDFLARE_ACCOUNT_ID=ACCOUNT,
                        GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never', CI='true')
        self.node = shutil.which('node') or r'D:\AI\numa\node-v22.18.0-win-x64\node.exe'
        self.env['PATH'] = os.pathsep.join([str(Path(sys.executable).parent),
                                          str(Path(self.node).parent), self.env.get('PATH', '')])
        self.state_path = DATA / 'state.json'
        self.state = json.loads(self.state_path.read_text(encoding='utf-8')) if self.state_path.exists() else {}
        self.mode = 'full'

    def resource_config(self):
        path = REPO / 'app/src/main/assets/resource-update-config.json'
        return json.loads(path.read_text(encoding='utf-8')) if path.exists() else {'enabled': False}

    def changed_paths(self):
        baseline = self.state.get('sha') if self.state.get('complete') else self.state.get('base_sha')
        # A rename must also expose the removed path, especially for frozen shell files.
        names = set(self.git('diff', '--no-renames', '--name-only', '-z', baseline or 'HEAD').split('\0'))
        names.update(self.git('ls-files', '--others', '--exclude-standard', '-z').split('\0'))
        return sorted(names - {''})

    def plan_mode(self):
        requested = getattr(self.args, 'mode', 'auto')
        if requested == 'full':
            return 'full'
        paths = self.changed_paths()
        detected = classify_changes(paths)
        if not paths and self.state.get('sha') == self.git('rev-parse', 'HEAD'):
            detected = self.state.get('mode', 'full')
        elif not self.state.get('sha'):
            detected = 'full'
        if requested == 'resources' and detected not in ('resources', 'none'):
            raise RuntimeError('These changes require --mode full or auto; resources mode cannot hide native/backend changes')
        result = 'resources' if requested == 'resources' else detected
        if result == 'resources' and self.resource_config().get('enabled') is not True:
            raise RuntimeError('Resource updates are not enabled. Configure the signed resource service or use --mode full.')
        return result

    def resource_preflight(self):
        config = self.resource_config()
        if self.mode not in ('resources', 'full') or config.get('enabled') is not True:
            return
        if config.get('origin') not in SITES or config.get('channel') not in ('stable', 'preview'):
            raise RuntimeError('Resource origin or channel is not configured for this project')
        keys = config.get('publicKeys', {})
        key_id = self.env.get('RESOURCE_SIGNING_KEY_ID') or next(iter(keys), None)
        if not key_id or key_id not in keys:
            raise RuntimeError('Configure a trusted resource public key before publishing')
        worker = json.loads((REPO / 'cloudflare/wrangler.jsonc').read_text(encoding='utf-8'))
        if not any(item.get('binding') == 'RESOURCE_FILES' for item in worker.get('r2_buckets', [])):
            raise RuntimeError('RESOURCE_FILES R2 binding is not configured')

    def publish_resources(self, sha, minimum=None, verify_only=False, apk_run_id=None):
        config = self.resource_config()
        if config.get('enabled') is not True:
            raise RuntimeError('Resource updates are not enabled')
        version = self.state.get('resource_version') or getattr(self.args, 'resource_version', None) or time.time_ns() // 1_000_000
        minimum = getattr(self.args, 'min_apk', None) or minimum or self.state.get('last_apk_version') or 1
        key_id = self.env.get('RESOURCE_SIGNING_KEY_ID') or next(iter(config['publicKeys']))
        inputs = {'resource_version': str(version), 'channel': config['channel'], 'min_apk': str(minimum),
                  'max_apk': '', 'key_id': key_id, 'apk_run_id': str(apk_run_id or ''), 'expected_sha': sha,
                  'expected_assets_sha256': '' if apk_run_id else self.state.get('resource_assets_sha256', '')}
        if not apk_run_id and not inputs['expected_assets_sha256']:
            raise RuntimeError('Missing deployed resource fingerprint; cannot activate unverified CI bytes')
        if self.state.get('resource_inputs') and self.state['resource_inputs'] != inputs:
            raise RuntimeError('Resource release inputs changed during resume')
        self.record(resource_version=version, resource_inputs=inputs)
        run = self.wait_run('resource-release.yml', sha)
        artifacts = gh.request(BASE + '/actions/runs/' + str(run['id']) + '/artifacts')['artifacts']
        selected = [a for a in artifacts if a['name'] == 'resource-metadata-' + str(version) and not a['expired']]
        if len(selected) != 1:
            raise RuntimeError('Resource metadata artifact missing or expired')
        folder = DATA / 'resource-metadata' / str(version)
        folder.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(io.BytesIO(gh.download(selected[0]['archive_download_url']))) as archive:
            if sorted(archive.namelist()) != ['manifest.json', 'manifest.sig', 'report.json']:
                raise RuntimeError('Unexpected resource metadata artifact entries')
            if any(i.file_size > resource_bundle.MAX_MANIFEST for i in archive.infolist()):
                raise RuntimeError('Resource metadata artifact exceeds size limit')
            raw, signature = archive.read('manifest.json'), archive.read('manifest.sig')
            manifest = resource_bundle.signed_manifest(raw, signature, config['publicKeys'])
            if not apk_run_id and resource_bundle.files_fingerprint(manifest['files']) != inputs['expected_assets_sha256']:
                raise RuntimeError('Signed CI resources differ from deployed website build')
            if (manifest['commit'] != sha or manifest['resourceVersion'] != version or
                    manifest['shellContract'] != config['shellContract'] or manifest['minApkVersionCode'] != minimum or
                    manifest['keyId'] != key_id or 'maxApkVersionCode' in manifest):
                raise RuntimeError('Resource CI manifest does not match requested release')
            report = json.loads(archive.read('report.json'))
            opener = urllib.request.build_opener(resource_bundle.NoRedirect())
            opener.addheaders = [('User-Agent', 'Growing-Resource-Publisher/1.0'),
                                 ('X-Growing-Client', '1'), ('Cache-Control', 'no-cache')]
            for suffix, expected in (('.json', raw), ('.sig', signature)):
                with opener.open(config['origin'] + '/updates/resources/manifests/' + str(version) + suffix, timeout=60) as response:
                    if response.read(resource_bundle.MAX_MANIFEST + 1) != expected:
                        raise RuntimeError('Public resource manifest differs from signed CI artifact')
            query = '?shellContract=' + str(config['shellContract']) + '&apkVersionCode=' + str(minimum) + '&channel=' + config['channel']
            with opener.open(config['origin'] + '/updates/resources/latest' + query, timeout=60) as response:
                if json.loads(response.read(16384)).get('resourceVersion') != version:
                    raise RuntimeError('Resource release is not the active compatible version')
            archive.extractall(folder)
        self.record(resources_published=True, resource_bundle=str(folder), resource_report=report)
        return report

    def publish_apk_resources(self, sha, folder, run_number, run_id):
        return self.publish_resources(sha, minimum=run_number, apk_run_id=run_id)

    def run(self, title, command, cwd=REPO, timeout=900):
        self.number += 1
        log = self.logs / f'{self.number:02d}.log'
        print(f'[{self.number:02d}] {title}', flush=True)
        # Full output goes to a file: no huge stack/data-URI dumps in the terminal.
        with log.open('wb') as output:
            try:
                process = subprocess.run([str(s) for s in command], cwd=cwd, env=self.env,
                                         stdout=output, stderr=subprocess.STDOUT, timeout=timeout, check=False)
            except subprocess.TimeoutExpired:
                raise RuntimeError(f'{title} timed out; see {log}') from None
        if process.returncode:
            raise RuntimeError(f'{title} failed (exit {process.returncode}); see {log}')
        return log.read_text(encoding='utf-8', errors='replace')

    def git(self, *args):
        result = subprocess.run(['git', '-C', str(REPO), *args], env=self.env,
                                capture_output=True, timeout=60, check=False)
        if result.returncode:
            raise RuntimeError('Git check failed: ' + ' '.join(args[:2]))
        return result.stdout.decode('utf-8').strip()

    def wrangler(self, title, *args):
        return self.run(title, [self.node, 'node_modules/wrangler/bin/wrangler.js', *args], REPO / 'cloudflare')

    def record(self, **values):
        self.state.update(values)
        save(self.state_path, self.state)

    def prepare_media(self):
        self.run('Prepare queued media only (no historical scan)',
                 [self.node, REPO / 'cloudflare/node_modules/tsx/dist/cli.mjs',
                  REPO / 'scripts/media-release.mts', '--prepare'], timeout=1800)

    def publish_media(self):
        # Runs even when Git HEAD was already released: media lives outside growing/.
        plan = json.loads((ROOT / '.nmai/releases/media/plan.json').read_text(encoding='utf-8'))
        if plan.get('items'):
            self.ensure_media_auth()
        self.record(media_pending=True)
        self.run('Publish incremental media (4 parallel uploads, no read-back)',
                 [self.node, REPO / 'cloudflare/node_modules/tsx/dist/cli.mjs',
                  REPO / 'scripts/media-release.mts', '--publish-fast'], timeout=14400)
        report = json.loads((ROOT / '.nmai/releases/media/report.json').read_text(encoding='utf-8'))
        self.record(media_report=report, media_pending=False)
        return report

    def ensure_media_auth(self):
        path = ROOT / '.nmai/releases/media/auth.json'
        value = json.loads(path.read_text(encoding='utf-8')) if path.exists() else {'token': secrets.token_hex(32)}
        if not re.fullmatch('[a-f0-9]{64}', value.get('token', '')):
            raise RuntimeError('Invalid local media publishing credential')
        if value.get('configured'):
            return
        # Save before remote setup so an interrupted setup retries the same credential.
        save(path, value)
        log = self.logs / 'media-credential-setup.log'
        with log.open('wb') as output:
            result = subprocess.run([self.node, 'node_modules/wrangler/bin/wrangler.js',
                                     'secret', 'put', 'MEDIA_PUBLISH_TOKEN'],
                                    input=(value['token'] + '\n').encode(), cwd=REPO / 'cloudflare',
                                    env=self.env, stdout=output, stderr=subprocess.STDOUT,
                                    timeout=120, check=False)
        if result.returncode:
            raise RuntimeError('Media credential setup failed; see ' + str(log))
        value['configured'] = True
        save(path, value)
        print('Media publisher credential configured (not printed).', flush=True)

    def local_preflight(self):
        if not (REPO / '.git').exists() or Path(self.git('rev-parse', '--show-toplevel')).resolve() != REPO:
            raise RuntimeError('Unexpected repository directory')
        if self.git('branch', '--show-current') != 'main':
            raise RuntimeError('Switch to main before releasing; no automatic branch changes are made.')
        if self.git('remote', 'get-url', 'origin') not in (
                'https://github.com/' + gh.REPO + '.git', 'git@github.com:' + gh.REPO + '.git'):
            raise RuntimeError('Unexpected Git remote')
        if self.git('ls-files', '-u'):
            raise RuntimeError('Resolve Git conflicts before releasing')
        for name in ('MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply'):
            if (REPO / '.git' / name).exists():
                raise RuntimeError('Finish the pending Git operation before releasing')
        config = json.loads((REPO / 'cloudflare/wrangler.jsonc').read_text(encoding='utf-8'))
        if (config['name'] != 'growing-platform' or not config.get('workers_dev') or
                config['d1_databases'][0]['database_id'] != DATABASE or
                config['kv_namespaces'][0]['id'] != 'd4791757e7614d3f91d25e069610de66' or
                not any(r['pattern'] == '007yx.com/*' for r in config.get('routes', []))):
            raise RuntimeError('Cloudflare release target changed; review configuration first')
        if importlib.util.find_spec('cryptography') is None:
            raise RuntimeError('Install cryptography in this Python environment before releasing')
        self.run('Node runtime', [self.node, '--version'])
        for name in ('typescript/bin/tsc', 'tsx/dist/cli.mjs', 'wrangler/bin/wrangler.js'):
            if not (REPO / 'cloudflare/node_modules' / name).is_file():
                raise RuntimeError('Cloudflare dependencies missing. Run npm ci in growing/cloudflare first.')
        self.check_changes()

    def check_changes(self):
        names = set(self.git('diff', '--name-only', '-z', 'HEAD').split('\0'))
        names.update(self.git('ls-files', '--others', '--exclude-standard', '-z').split('\0'))
        for name in names - {''}:
            path = REPO / name
            if not path.resolve().is_relative_to(REPO):
                raise RuntimeError('Changed path escapes the repository')
            if (path.suffix.lower() in ('.jks', '.keystore', '.p12', '.pem', '.key', '.pfx') or
                    path.name in ('signing.json', 'keystore.properties', 'local.properties') or
                    (path.name.startswith(('.env', '.dev.vars')) and not public_console_env(path)) or '.nmai' in path.parts):
                raise RuntimeError('Private/configuration file would be committed: ' + name)
            if path.is_file():
                content = path.read_bytes()
                if re.search(rb'(?:sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)', content):
                    raise RuntimeError('Possible embedded credential in changed file: ' + name)

    def remote_preflight(self):
        repo = gh.request(BASE)
        if repo['full_name'] != gh.REPO or not repo.get('permissions', {}).get('push'):
            raise RuntimeError('GitHub credentials do not grant push permission to the expected repository')
        remote = gh.request(BASE + '/git/ref/heads/main')['object']['sha']
        self.git('merge-base', '--is-ancestor', remote, 'HEAD')
        secrets = {item['name'] for item in gh.request(BASE + '/actions/secrets?per_page=100')['secrets']}
        required = {'ANDROID_KEYSTORE_BASE64', 'ANDROID_KEYSTORE_PASSWORD', 'ANDROID_KEY_ALIAS',
                    'ANDROID_KEY_PASSWORD', 'APK_PUBLISH_TOKEN'} if self.mode == 'full' else set()
        if self.mode in ('full', 'resources') and self.resource_config().get('enabled') is True:
            required.update({'RESOURCE_SIGNING_PRIVATE_KEY', 'RESOURCE_PUBLISH_TOKEN'})
        if not required.issubset(secrets):
            raise RuntimeError('Missing CI secrets: ' + ', '.join(sorted(required - secrets)))
        who = self.wrangler('Cloudflare authentication (read only)', 'whoami', '--json')
        if ACCOUNT not in who:
            raise RuntimeError('Cloudflare login does not include the configured account')

    def validate(self):
        if self.mode == 'none':
            self.check_changes()
            return
        if self.args.skip_tests:
            print('FAST RELEASE: tests skipped by explicit request; building assets only.', flush=True)
            for script in ('sync-platform.py', 'build-worker-assets.py', 'verify-assets.py'):
                self.run(script, [sys.executable, REPO / 'scripts' / script])
            self.check_changes()
            return
        self.run('Release orchestration tests (offline)', [sys.executable, '-B', REPO / 'scripts/test_release.py'])
        self.run('Incremental media queue tests (offline)', [self.node, '--test', REPO / 'scripts/media-release-queue.test.mjs'])
        self.run('Resource release tests (offline)', [sys.executable, '-B', REPO / 'scripts/test_resource_bundle.py'])
        self.run('APK distribution tests (offline)', [sys.executable, '-B', REPO / 'scripts/test_publish_apk.py'])
        self.run('GitHub transport tests (offline)', [sys.executable, '-B', REPO / 'scripts/test_release_github.py'])
        console = REPO / 'console-web'
        self.run('Console TypeScript check', [self.node, 'node_modules/vue-tsc/bin/vue-tsc.js',
                                             '--noEmit', '--skipLibCheck'], console)
        # Bound UI-test contention and allow rendering time on busy release machines.
        self.run('Console behavior tests', [self.node, 'node_modules/vitest/vitest.mjs', 'run',
                                            '--maxWorkers=2', '--testTimeout=15000'], console)
        for script in ('sync-platform.py', 'build-worker-assets.py', 'verify-assets.py'):
            self.run(script, [sys.executable, REPO / 'scripts' / script])
        tests = ['test-platform', 'realtime.test', 'handwriting.test', 'unit-summary.test', 'rewards.test', 'year8.test', 'math-lab.test', 'math-format.test', 'fraction-grading.test', 'panorama.test',
                 'english.test', 'english-visual.test', 'english-motion.test', 'physics.test', 'course-tools.test', 'course-ai.test',
                 'trial-source-bank.test', 'trial-english-bank.test']
        self.run('Web, handwriting and curriculum tests',
                 [self.node, '--test', *[REPO / 'scripts' / (name + '.cjs') for name in tests]])
        for script in ('test-speech.cjs', 'test-ai.cjs'):
            self.run(script, [self.node, REPO / 'scripts' / script])
        cloud = REPO / 'cloudflare'
        self.run('TypeScript compile check', [self.node, 'node_modules/typescript/bin/tsc', '--noEmit'], cloud)
        self.run('Worker behavior tests', [self.node, 'node_modules/tsx/dist/cli.mjs', '--test',
                 '--test-concurrency=1', *sorted(cloud.glob('test/*.test.ts'))], cloud)
        self.wrangler('Worker bundle (local dry run)', 'deploy', '--dry-run', '--outdir', '.wrangler/release-check')
        self.run('Git whitespace check', ['git', '-C', REPO, 'diff', '--check', 'HEAD'])
        self.check_changes()

    def unchanged(self, sha):
        if self.git('rev-parse', 'HEAD') != sha or self.git('status', '--porcelain'):
            raise RuntimeError('Source changed during release. Stop editing and rerun the batch file.')

    def runs(self, workflow, sha):
        values = gh.request(BASE + '/actions/workflows/' + workflow + '/runs?head_sha=' + sha + '&per_page=100')
        return [r for r in values['workflow_runs'] if r['head_sha'] == sha and r['head_branch'] == 'main']

    def wait_run(self, workflow, sha):
        deadline = time.monotonic() + self.args.wait_minutes * 60
        last = None
        requested_retry = self.state.get('retry_' + workflow)
        while time.monotonic() < deadline:
            self.unchanged(sha)
            runs = self.runs(workflow, sha)
            if workflow == 'resource-release.yml':
                i = self.state['resource_inputs']
                title = 'resource-' + i['resource_version'] + '-' + i['channel'] + '-' + (i['apk_run_id'] or 'web')
                runs = [r for r in runs if r.get('display_title') == title]
            if not runs:
                # Some paths do not trigger Web CI. Dispatch once, bound to main after checking its SHA.
                key = 'dispatched_' + workflow
                if not self.state.get(key):
                    if gh.request(BASE + '/git/ref/heads/main')['object']['sha'] != sha:
                        raise RuntimeError('Remote main changed during release')
                    gh.request(BASE + '/actions/workflows/' + workflow + '/dispatches', 'POST',
                               {'ref': 'main', 'inputs': self.state['resource_inputs'] if workflow == 'resource-release.yml' else {'skip_tests': self.args.skip_tests}})
                    self.record(**{key: True})
                status = 'waiting for workflow to start'
            else:
                run = max(runs, key=lambda r: (r['run_number'], r.get('run_attempt', 1)))
                status = str(run['id']) + ': ' + run['status']
                if run['status'] == 'completed':
                    if run['conclusion'] != 'success':
                        failure = str(run['id']) + ':' + str(run.get('run_attempt', 1))
                        key = 'failed_' + workflow
                        if failure == requested_retry:
                            time.sleep(25)
                            continue
                        if self.state.get(key) == failure:
                            if gh.request(BASE + '/git/ref/heads/main')['object']['sha'] != sha:
                                raise RuntimeError('Remote main changed before CI retry')
                            if workflow == 'android-release.yml':
                                # A job rerun could rebuild different APK bytes under an existing immutable version/tag.
                                gh.request(BASE + '/actions/workflows/' + workflow + '/dispatches', 'POST',
                                           {'ref': 'main', 'inputs': self.state['resource_inputs'] if workflow == 'resource-release.yml' else {'skip_tests': self.args.skip_tests}})
                            else:
                                gh.request(BASE + '/actions/runs/' + str(run['id']) + '/rerun-failed-jobs', 'POST')
                            requested_retry = failure
                            self.record(**{'retry_' + workflow: failure})
                            print('CI retry requested after: ' + run['html_url'], flush=True)
                            time.sleep(25)
                            continue
                        self.record(**{key: failure})
                        raise RuntimeError('CI ' + str(run['conclusion']) + ': ' + run['html_url'] +
                                           ' (rerun this batch to retry CI; a failed Android build gets a new version)')
                    print('CI passed: ' + run['html_url'], flush=True)
                    return run
            if status != last:
                print(workflow + ' - ' + status, flush=True)
                last = status
            time.sleep(25)
        raise RuntimeError('CI wait timed out. Rerun the batch to resume the same commit.')

    def artifact(self, run):
        folder = ROOT / 'apk' / ('build-' + str(run['run_number']))
        required = ['update.json', 'release-identity.json', 'signature.txt', 'SHA256SUMS.txt',
                    'growing-1.0.' + str(run['run_number']) + '.apk']
        if all((folder / name).is_file() for name in required):
            verify(REPO, folder, run['run_number'])
            print('Reusing verified local APK artifact: ' + str(folder), flush=True)
            return folder
        artifacts = gh.request(BASE + '/actions/runs/' + str(run['id']) + '/artifacts')['artifacts']
        wanted = 'growing-signed-apk-' + str(run['run_number'])
        selected = [a for a in artifacts if a['name'] == wanted and not a['expired']]
        if len(selected) != 1:
            raise RuntimeError('Signed APK artifact missing/expired: ' + run['html_url'])
        folder.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(io.BytesIO(gh.download(selected[0]['archive_download_url']))) as archive:
            for entry in archive.infolist():
                target = (folder / entry.filename).resolve()
                if not target.is_relative_to(folder.resolve()) or entry.file_size > MAX_APK_BYTES:
                    raise RuntimeError('Unsafe APK artifact archive entry')
            archive.extractall(folder)
        return folder

    def live_check(self, folder):
        for site in SITES:
            self.run('Public APK and update manifest: ' + site,
                     [sys.executable, REPO / 'scripts/publish-apk.py', '--manifest', folder / 'update.json',
                      '--site', site, '--verify-only'])
            for route in ('/', '/api/health'):
                req = urllib.request.Request(site + route, headers={'User-Agent': 'Growing-Release-Check/1.0'})
                with urllib.request.urlopen(req, timeout=60) as response:
                    if response.status != 200:
                        raise RuntimeError('Site health check failed: ' + site + route)

    def site_health(self):
        for site in SITES:
            for route in ('/', '/api/health'):
                request = urllib.request.Request(site + route, headers={'User-Agent': 'Growing-Release-Check/1.0'})
                with urllib.request.urlopen(request, timeout=60) as response:
                    if response.status != 200:
                        raise RuntimeError('Site health check failed: ' + site + route)

    def complete_non_apk(self, sha, web=None):
        media = self.publish_media()
        report = {'commit': sha, 'mode': self.mode, 'sites': SITES, 'logs': str(self.logs)}
        if self.mode == 'resources':
            report['resources'] = self.publish_resources(sha, verify_only=self.state.get('complete', False))
        if self.mode != 'none':
            self.site_health()
        self.unchanged(sha)
        if gh.request(BASE + '/git/ref/heads/main')['object']['sha'] != sha:
            raise RuntimeError('Remote main changed before final verification')
        if web:
            report['webCI'] = web['html_url']
        report['workerVersion'] = self.state.get('worker_version')
        report['media'] = media
        save(self.logs / 'release-report.json', report)
        self.record(complete=True, report=report)
        print('RELEASE COMPLETE: ' + self.mode + ' (no new APK)\nReport: ' + str(self.logs / 'release-report.json'), flush=True)

    def execute(self):
        print('Logs: ' + str(self.logs), flush=True)
        self.local_preflight()
        self.prepare_media()
        self.mode = self.plan_mode()
        if not self.args.offline:
            self.remote_preflight()
        self.validate()
        self.mode = self.plan_mode()
        print('Release mode: ' + self.mode, flush=True)
        self.resource_preflight()
        if self.args.check:
            print('CHECK PASSED. No commit, push, migration, deploy or workflow dispatch was performed.', flush=True)
            return
        if self.git('status', '--porcelain'):
            self.run('Stage project changes', ['git', '-C', REPO, 'add', '-A'])
            # Use existing repository identity without modifying local/global Git configuration.
            name = self.git('config', '--get', 'user.name') if self.has_config('user.name') else self.git('log', '-1', '--format=%an')
            email = self.git('config', '--get', 'user.email') if self.has_config('user.email') else self.git('log', '-1', '--format=%ae')
            message = self.args.message or 'chore(release): publish ' + dt.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            if self.args.skip_tests and '[skip tests]' not in message:
                message += ' [skip tests]'
            self.run('Commit project changes', ['git', '-C', REPO, '-c', 'user.name=' + name,
                     '-c', 'user.email=' + email, 'commit', '-m', message])
        sha = self.git('rev-parse', 'HEAD')
        self.unchanged(sha)
        if self.state.get('sha') != sha:
            previous = self.state
            self.state = {'sha': sha, 'mode': self.mode,
                          'base_sha': previous.get('sha') if previous.get('complete') else previous.get('base_sha'),
                          'last_apk_version': previous.get('android_run_number', previous.get('last_apk_version'))}
            self.record()
        if self.state.get('mode', 'full') != self.mode:
            self.record(complete=False, mode=self.mode)
        if self.state.get('complete'):
            if self.state.get('mode', 'full') != 'full':
                self.mode = self.state['mode']
                self.complete_non_apk(sha)
                return
            folder = Path(self.state['artifact'])
            verify(REPO, folder, self.state['android_run_number'])
            self.live_check(folder)
            self.publish_media()
            print('Already released this commit; public checks passed. No new APK version created.', flush=True)
            return
        print('Publishing commit ' + sha, flush=True)
        if gh.publish(REPO) != sha:
            raise RuntimeError('Published Git SHA mismatch')
        if self.mode == 'none':
            self.complete_non_apk(sha)
            return
        # Allow push-triggered runs to appear before considering workflow_dispatch.
        time.sleep(15)
        web = self.wait_run('platform.yml', sha)
        self.unchanged(sha)
        before_deploy = resource_bundle.base_manifest(REPO / 'app/src/main/assets', canonical_text=True) if self.mode == 'resources' else None
        if before_deploy is not None:
            fingerprint = resource_bundle.files_fingerprint(before_deploy['files'])
            previous = self.state.get('resource_assets_sha256')
            if previous and previous != fingerprint:
                raise RuntimeError('Resource bytes changed since the original deployment; refusing resume')
            self.record(resource_assets_sha256=fingerprint)
        if not self.state.get('deployed'):
            self.wrangler('Apply production D1 migrations', 'd1', 'migrations', 'apply', 'growing-db', '--remote')
            self.ensure_media_auth()
            deploy = self.wrangler('Deploy production Worker and website', 'deploy')
            match = re.search(r'Current Version ID:\s*([0-9a-f-]{36})', deploy)
            self.record(deployed=True, worker_version=match.group(1) if match else 'see deploy log')
        if before_deploy is not None and before_deploy != resource_bundle.base_manifest(REPO / 'app/src/main/assets', canonical_text=True):
            raise RuntimeError('Resource build bytes changed during website deployment; resource version was not activated')
        if self.mode != 'full':
            self.complete_non_apk(sha, web)
            return
        media = self.publish_media()
        android = self.wait_run('android-release.yml', sha)
        self.unchanged(sha)
        folder = self.artifact(android)
        report = verify(REPO, folder, android['run_number'])
        self.live_check(folder)
        if self.resource_config().get('enabled') is True:
            report['resources'] = self.publish_apk_resources(sha, folder, android['run_number'], android['id'])
        self.unchanged(sha)
        if gh.request(BASE + '/git/ref/heads/main')['object']['sha'] != sha:
            raise RuntimeError('Remote main changed before final verification')
        report.update(commit=sha, webCI=web['html_url'], androidCI=android['html_url'],
                      workerVersion=self.state.get('worker_version'), sites=SITES, logs=str(self.logs))
        report['media'] = media
        save(self.logs / 'release-report.json', report)
        self.record(complete=True, artifact=str(folder), android_run_number=android['run_number'], report=report)
        print('RELEASE COMPLETE: ' + report['versionName'] + '\nWebsite: ' + SITES[0] +
              '\nAPK: ' + SITES[0] + '/downloads/growing-' + report['versionName'] + '.apk' +
              '\nReport: ' + str(self.logs / 'release-report.json'), flush=True)

    def has_config(self, key):
        return subprocess.run(['git', '-C', str(REPO), 'config', '--get', key],
                              capture_output=True, timeout=20, check=False).returncode == 0


def main():
    if not ((ROOT / '一键提交发布.bat').is_file() and (ROOT / 'app-design/student-pages.js').is_file()):
        print('Release requires the configured publishing workspace. See 协同开发说明.md.')
        return 1
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Validate without publishing')
    parser.add_argument('--offline', action='store_true', help='Skip remote preflight (requires --check)')
    parser.add_argument('--message', help='Optional Git commit message; default includes local time')
    parser.add_argument('--mode', choices=('auto', 'resources', 'full'), default='auto', help='Choose resources/web/native changes automatically, or explicitly publish resources/full APK')
    parser.add_argument('--resource-version', type=int, help='Optional globally increasing resource id; default is current UTC milliseconds, persisted for retries')
    parser.add_argument('--min-apk', type=int, help='Minimum compatible APK version for the resource manifest')
    parser.add_argument('--skip-tests', action='store_true', help='Build and publish without local or CI tests')
    parser.add_argument('--fast-media', action='store_true', help='Compatibility option; media always uses 4 parallel workers without whole-file download verification')
    parser.add_argument('--wait-minutes', type=int, default=60, help='CI wait limit per workflow')
    args = parser.parse_args()
    if args.offline and not args.check:
        parser.error('--offline requires --check')
    if args.wait_minutes < 1:
        parser.error('--wait-minutes must be positive')
    try:
        with release_lock():
            Release(args).execute()
        return 0
    except KeyboardInterrupt:
        print('STOPPED. Rerun the batch to resume.', flush=True)
        return 130
    except Exception as error:
        # Safe summary only, never print arbitrary stack traces or request bodies.
        print('RELEASE STOPPED: ' + str(error), flush=True)
        return 1


if __name__ == '__main__':
    sys.exit(main())
