"""Offline orchestration tests: no GitHub/Cloudflare writes are performed."""
import argparse
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import zipfile
from unittest.mock import Mock, patch

import release
from release_verify import asset_matches


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(dir=release.ROOT / '.nmai/tmp')
        self.addCleanup(self.temp.cleanup)
        self.args = argparse.Namespace(check=False, offline=False, message=None, wait_minutes=1, skip_tests=False)
        with patch.object(release, 'ROOT', Path(self.temp.name)):
            self.r = release.Release(self.args)
        self.r.logs = Path(self.temp.name) / 'logs'
        self.r.logs.mkdir()
        quiet = redirect_stdout(io.StringIO())
        quiet.__enter__()
        self.addCleanup(quiet.__exit__, None, None, None)
        self.r.state_path = Path(self.temp.name) / 'state.json'
        self.r.state = {}
        self.r.local_preflight = Mock()
        self.r.remote_preflight = Mock()
        self.r.validate = Mock()
        self.r.prepare_media = Mock()
        self.r.publish_media = Mock(return_value={'uploaded': 0, 'reused': 1})
        self.r.ensure_media_auth = Mock()
        self.r.unchanged = Mock()
        self.r.run = Mock(return_value='')
        self.r.live_check = Mock()
        self.r.has_config = Mock(return_value=False)
        # Offline orchestration fixtures must not depend on the live deployment switch.
        self.r.resource_config = Mock(return_value={'enabled': False})

        def git(*args):
            if args[:2] == ('rev-parse', 'HEAD'):
                return 'abc'
            if args[:2] == ('status', '--porcelain'):
                return ''
            return 'existing-author'

        self.r.git = Mock(side_effect=git)

    def test_resource_verification_identifies_the_public_client(self):
        self.r.state = {'resource_version':123}
        self.r.resource_config.return_value = dict(enabled=True, channel='stable',
            publicKeys={'main':'fixture-key'}, shellContract=1, origin='https://learn.test')
        self.r.wait_run = Mock(return_value={'id':42})
        manifest = dict(commit='abc', resourceVersion=123, shellContract=1,
                        minApkVersionCode=9, keyId='main')
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, 'w') as archive:
            for name, body in [('manifest.json', b'manifest'), ('manifest.sig', b'signature'),
                               ('report.json', b'{"resourceVersion":123}')]:
                archive.writestr(name, body)
        opener = Mock()
        def opened(url, timeout):
            headers = dict(opener.addheaders)
            self.assertEqual(headers['User-Agent'], 'Growing-Resource-Publisher/1.0')
            self.assertEqual(headers['X-Growing-Client'], '1')
            return io.BytesIO(b'manifest' if url.endswith('.json') else b'signature'
                             if url.endswith('.sig') else b'{"resourceVersion":123}')
        opener.open.side_effect = opened
        with patch.object(release, 'DATA', Path(self.temp.name)), \
                patch.object(release.gh, 'request', return_value={'artifacts':[dict(
                    name='resource-metadata-123', expired=False, archive_download_url='artifact')]}), \
                patch.object(release.gh, 'download', return_value=buffer.getvalue()), \
                patch.object(release.resource_bundle, 'signed_manifest', return_value=manifest), \
                patch.object(release.urllib.request, 'build_opener', return_value=opener):
            self.r.publish_resources('abc', minimum=9, apk_run_id=42)
        self.assertEqual(opener.open.call_count, 3)
        self.assertTrue(self.r.state['resources_published'])

    def test_existing_apk_is_verified_before_reuse_without_network(self):
        root = Path(self.temp.name)
        folder = root/'apk/build-9'
        folder.mkdir(parents=True)
        for name in ['update.json','release-identity.json','signature.txt','SHA256SUMS.txt','growing-1.0.9.apk']:
            (folder/name).write_bytes(b'fixture')
        with patch.object(release, 'ROOT', root), patch.object(release, 'verify') as verify, \
                patch.object(release.gh, 'request') as request:
            self.assertEqual(self.r.artifact({'run_number':9}), folder)
            verify.assert_called_once_with(release.REPO, folder, 9)
            request.assert_not_called()
            verify.side_effect = RuntimeError('corrupt APK')
            with self.assertRaisesRegex(RuntimeError, 'corrupt APK'):
                self.r.artifact({'run_number':9})

    def test_preflight_uses_structured_cloudflare_identity(self):
        self.r.wrangler = Mock(return_value=json.dumps({'account':release.ACCOUNT}))
        self.r.mode = 'web'
        with patch.object(release.gh, 'request', side_effect=[
                {'full_name':release.gh.REPO,'permissions':{'push':True}},
                {'object':{'sha':'abc'}}, {'secrets':[]}]):
            release.Release.remote_preflight(self.r)
        self.r.wrangler.assert_called_once_with('Cloudflare authentication (read only)', 'whoami', '--json')

    def test_default_commit_message_obeys_repository_hook(self):
        self.r.git.side_effect = lambda *a: 'M file' if a == ('status','--porcelain') else 'abc'
        self.r.mode = 'none'
        self.r.plan_mode = Mock(return_value='none')
        self.r.complete_non_apk = Mock()
        with patch.object(release.gh, 'publish', return_value='abc'):
            self.r.execute()
        command = next(c.args[1] for c in self.r.run.call_args_list if c.args[0]=='Commit project changes')
        self.assertTrue(command[-1].startswith('chore(release): publish '))

    def test_check_does_not_publish_or_record_release(self):
        self.args.check = True
        with patch.object(release.gh, 'publish') as publish, patch.object(release.gh, 'request') as request:
            self.r.execute()
        self.r.validate.assert_called_once()
        self.r.remote_preflight.assert_called_once()
        publish.assert_not_called()
        request.assert_not_called()
        self.r.run.assert_not_called()
        self.assertFalse(self.r.state_path.exists())
        self.r.prepare_media.assert_called_once()
        self.r.publish_media.assert_not_called()

    def test_only_reviewed_public_console_env_contents_are_allowed(self):
        for name in release.PUBLIC_CONSOLE_ENV:
            self.assertTrue(release.public_console_env(release.REPO / name), name)
        repo = Path(self.temp.name)
        env = repo / 'console-web/.env.prod'
        env.parent.mkdir()
        env.write_text('VITE_PRIVATE_TOKEN=must-not-be-published\n', encoding='utf-8')
        self.r.git = Mock(side_effect=['console-web/.env.prod', ''])
        with patch.object(release, 'REPO', repo):
            with self.assertRaisesRegex(RuntimeError, 'Private/configuration'):
                release.Release.check_changes(self.r)
            self.assertFalse(release.public_console_env(repo / 'console-web/.env.local'))
            self.assertFalse(release.public_console_env(repo / '.env'))

    def test_console_build_configuration_is_included_in_release_sources(self):
        required = ['console-web/.env', 'console-web/build/config/index.ts',
                    'console-web/build/plugins/index.ts']
        files = subprocess.check_output(['git', '-C', str(release.REPO), 'ls-files',
                                         '--cached', '--others', '--exclude-standard', '--', *required],
                                        timeout=30).decode().splitlines()
        self.assertTrue(set(required).issubset(files), 'Console configuration must not be ignored')

    def test_asset_verification_accepts_only_declared_text_line_endings(self):
        source = Path(self.temp.name) / 'page.html'
        source.write_bytes(b'<p>same</p>\r\n')
        self.assertTrue(asset_matches(source, b'<p>same</p>\n'))
        self.assertFalse(asset_matches(source, b'<p>changed</p>\n'))
        svg = source.with_suffix('.svg')
        svg.write_bytes(b'<svg>same</svg>\r\n')
        self.assertTrue(asset_matches(svg, b'<svg>same</svg>\n'))
        self.assertFalse(asset_matches(svg, b'<svg>changed</svg>\n'))
        config = source.with_suffix('.json')
        config.write_bytes(b'{"enabled":false}\r\n')
        self.assertTrue(asset_matches(config, b'{"enabled":false}\n'))
        self.assertFalse(asset_matches(config, b'{"enabled":true}\n'))
        binary = source.with_suffix('.png')
        binary.write_bytes(b'\x89PNG\r\n')
        self.assertTrue(asset_matches(binary, b'\x89PNG\r\n'))
        self.assertFalse(asset_matches(binary, b'\x89PNG\n'))

    def test_offline_check_does_not_access_remote(self):
        self.args.check = self.args.offline = True
        self.r.execute()
        self.r.remote_preflight.assert_not_called()

    def test_failed_validation_stops_before_commit(self):
        self.r.validate.side_effect = RuntimeError('test failed')
        with patch.object(release.gh, 'publish') as publish:
            with self.assertRaisesRegex(RuntimeError, 'test failed'):
                self.r.execute()
        self.r.run.assert_not_called()
        publish.assert_not_called()

    def test_failed_commit_stops_before_push(self):
        self.r.git.side_effect = lambda *a: 'M file' if a == ('status', '--porcelain') else 'existing-author'

        def run(title, *_args):
            if title == 'Commit project changes':
                raise RuntimeError('commit failed')
            return ''

        self.r.run.side_effect = run
        with patch.object(release.gh, 'publish') as publish:
            with self.assertRaisesRegex(RuntimeError, 'commit failed'):
                self.r.execute()
        publish.assert_not_called()

    def test_failed_migration_stops_before_deploy(self):
        self.r.wait_run = Mock(return_value={'html_url': 'web-ci'})
        self.r.wrangler = Mock(side_effect=RuntimeError('migration failed'))
        with patch.object(release.gh, 'publish', return_value='abc'), patch.object(release.time, 'sleep'):
            with self.assertRaisesRegex(RuntimeError, 'migration failed'):
                self.r.execute()
        self.r.wrangler.assert_called_once_with('Apply production D1 migrations', 'd1', 'migrations',
                                               'apply', 'growing-db', '--remote')
        self.assertFalse(self.r.state.get('deployed'))

    def test_completed_commit_is_verified_without_republishing(self):
        self.r.state = {'sha': 'abc', 'complete': True, 'artifact': self.temp.name, 'android_run_number': 8}
        with patch.object(release, 'verify') as verify, patch.object(release.gh, 'publish') as publish:
            self.r.execute()
        verify.assert_called_once()
        self.r.live_check.assert_called_once()
        self.r.publish_media.assert_called_once()
        publish.assert_not_called()

    def test_media_failure_prevents_success_even_for_completed_commit(self):
        self.r.state = {'sha': 'abc', 'complete': True, 'artifact': self.temp.name, 'android_run_number': 8}
        self.r.publish_media.side_effect = RuntimeError('media read-back failed')
        with patch.object(release, 'verify'), self.assertRaisesRegex(RuntimeError, 'media read-back failed'):
            self.r.execute()

    def test_media_publication_defaults_to_fast_without_download_readback(self):
        root = Path(self.temp.name)
        report = {'uploaded': 0, 'reused': 514, 'readBackVerification': False}
        report_path = root / '.nmai/releases/media/report.json'
        report_path.parent.mkdir(parents=True)
        report_path.write_text(json.dumps(report), encoding='utf-8')
        (report_path.parent / 'plan.json').write_text(json.dumps({'items': [{'key': ['new']}]}), encoding='utf-8')
        with patch.object(release, 'ROOT', root):
            self.assertEqual(release.Release.publish_media(self.r), report)
        command = self.r.run.call_args.args[1]
        self.assertEqual(command[-1], '--publish-fast')
        self.assertFalse(self.r.state['media_pending'])
        self.assertEqual(self.r.state['media_report'], report)

    def test_empty_media_queue_does_not_configure_remote_credentials(self):
        root = Path(self.temp.name)
        folder = root / '.nmai/releases/media'
        folder.mkdir(parents=True)
        (folder / 'plan.json').write_text('{"schemaVersion":2,"items":[]}', encoding='utf-8')
        (folder / 'report.json').write_text('{"uploaded":0,"reused":0}', encoding='utf-8')
        with patch.object(release, 'ROOT', root):
            release.Release.publish_media(self.r)
        self.r.ensure_media_auth.assert_not_called()

    def test_media_credential_is_piped_and_reused_without_printing(self):
        root = Path(self.temp.name)
        with patch.object(release, 'ROOT', root), patch.object(release.subprocess, 'run', return_value=Mock(returncode=0)) as run:
            release.Release.ensure_media_auth(self.r)
            credential = json.loads((root / '.nmai/releases/media/auth.json').read_text())
            self.assertTrue(credential['configured'])
            self.assertEqual(len(credential['token']), 64)
            self.assertNotIn(credential['token'], str(run.call_args.args))
            self.assertEqual(run.call_args.kwargs['input'], (credential['token'] + '\n').encode())
            release.Release.ensure_media_auth(self.r)
            self.assertEqual(run.call_count, 1)

    def test_failed_android_ci_stops_then_dispatches_new_version(self):
        run = {'id': 42, 'run_number': 8, 'run_attempt': 1, 'status': 'completed',
               'conclusion': 'failure', 'html_url': 'https://github.com/test/run/42'}
        self.r.runs = Mock(return_value=[run])
        with self.assertRaisesRegex(RuntimeError, 'CI failure'):
            self.r.wait_run('android-release.yml', 'abc')
        self.assertEqual(self.r.state['failed_android-release.yml'], '42:1')
        success = dict(run, id=43, run_number=9, conclusion='success')
        self.r.runs = Mock(side_effect=[[run], [success]])
        with patch.object(release.gh, 'request', return_value={'object': {'sha': 'abc'}}) as request, \
                patch.object(release.time, 'sleep'):
            result = self.r.wait_run('android-release.yml', 'abc')
        self.assertEqual(result['id'], 43)
        self.assertIn(unittest.mock.call(release.BASE + '/actions/workflows/android-release.yml/dispatches',
                                    'POST', {'ref': 'main', 'inputs': {'skip_tests': False}}),
                      request.call_args_list)

    def test_missing_web_ci_is_dispatched_only_once(self):
        success = {'id': 7, 'run_number': 9, 'status': 'completed', 'conclusion': 'success', 'html_url': 'ci'}
        self.r.runs = Mock(side_effect=[[], [], [success]])
        with patch.object(release.gh, 'request', return_value={'object': {'sha': 'abc'}}) as request, \
                patch.object(release.time, 'sleep'):
            self.r.wait_run('platform.yml', 'abc')
        writes = [c for c in request.call_args_list if len(c.args) > 1 and c.args[1] == 'POST']
        self.assertEqual(len(writes), 1)

    def test_resource_dispatch_uses_exact_inputs_and_ignores_other_versions(self):
        inputs = {'resource_version':'123', 'channel':'stable', 'min_apk':'1', 'max_apk':'',
                  'key_id':'main', 'apk_run_id':'', 'expected_sha':'abc'}
        self.r.state['resource_inputs'] = inputs
        other = {'display_title':'resource-122-stable-web'}
        success = {'display_title':'resource-123-stable-web', 'id':8, 'run_number':2,
                   'status':'completed', 'conclusion':'success', 'html_url':'ci'}
        self.r.runs = Mock(side_effect=[[other], [success]])
        with patch.object(release.gh, 'request', return_value={'object':{'sha':'abc'}}) as request, patch.object(release.time,'sleep'):
            self.r.wait_run('resource-release.yml', 'abc')
        self.assertIn(unittest.mock.call(release.BASE+'/actions/workflows/resource-release.yml/dispatches',
                          'POST', {'ref':'main','inputs':inputs}), request.call_args_list)

    def test_resume_waiting_retry_does_not_dispatch_twice(self):
        self.r.state = {'retry_android-release.yml': '42:1', 'failed_android-release.yml': '42:1'}
        failed = {'id': 42, 'run_number': 8, 'run_attempt': 1, 'status': 'completed',
                  'conclusion': 'failure', 'html_url': 'old'}
        success = dict(failed, id=43, run_number=9, conclusion='success')
        self.r.runs = Mock(side_effect=[[failed], [success]])
        with patch.object(release.gh, 'request') as request, patch.object(release.time, 'sleep'):
            self.r.wait_run('android-release.yml', 'abc')
        request.assert_not_called()

    def test_source_changes_abort_release(self):
        self.r.git.side_effect = lambda *a: 'abc' if a == ('rev-parse', 'HEAD') else 'M file'
        with self.assertRaisesRegex(RuntimeError, 'Source changed'):
            release.Release.unchanged(self.r, 'abc')

    def test_resumes_deployed_commit_and_saves_report(self):
        self.r.state = {'sha': 'abc', 'deployed': True, 'worker_version': 'existing-worker'}
        self.r.wait_run = Mock(side_effect=[{'html_url': 'web-ci'}, {'html_url': 'android-ci', 'run_number': 9}])
        self.r.artifact = Mock(return_value=Path(self.temp.name))
        self.r.wrangler = Mock()
        with patch.object(release.gh, 'publish', return_value='abc'), \
                patch.object(release.gh, 'request', return_value={'object': {'sha': 'abc'}}), \
                patch.object(release.time, 'sleep'), \
                patch.object(release, 'verify', return_value={'versionName': '1.0.9'}):
            self.r.execute()
        self.r.wrangler.assert_not_called()
        self.assertTrue(self.r.state['complete'])
        self.assertTrue((self.r.logs / 'release-report.json').is_file())

    def test_failed_process_returns_error_with_log(self):
        with self.assertRaisesRegex(RuntimeError, r'exit 7'):
            release.Release.run(self.r, 'Deliberate failure', [sys.executable, '-c', 'raise SystemExit(7)'])

    def test_enabled_full_release_publishes_resources_from_verified_apk_run(self):
        self.r.state = {'sha': 'abc', 'deployed': True}
        self.r.resource_config.return_value = {'enabled': True}
        self.r.resource_preflight = Mock()
        self.r.wait_run = Mock(side_effect=[{'html_url': 'web-ci'},
            {'html_url': 'android-ci', 'run_number': 9, 'id': 42}])
        folder = Path(self.temp.name)
        self.r.artifact = Mock(return_value=folder)
        self.r.publish_apk_resources = Mock(return_value={'resourceVersion': 123})
        with patch.object(release.gh, 'publish', return_value='abc'), \
                patch.object(release.gh, 'request', return_value={'object': {'sha': 'abc'}}), \
                patch.object(release.time, 'sleep'), \
                patch.object(release, 'verify', return_value={'versionName': '1.0.9'}):
            self.r.execute()
        self.r.publish_apk_resources.assert_called_once_with('abc', folder, 9, 42)
        self.assertEqual(self.r.state['report']['resources']['resourceVersion'], 123)
        self.assertTrue(self.r.state['complete'])

    def test_process_lock_prevents_concurrent_release_and_unlocks(self):
        data = Path(self.temp.name) / 'lock-data'
        command = [sys.executable, '-X', 'utf8', '-B', '-c',
                   'import sys;from pathlib import Path;sys.path.insert(0,' + repr(str(release.REPO / 'scripts')) + ');'
                   'import release;release.DATA=Path(' + repr(str(data)) + ');'
                   'lock=release.release_lock();lock.__enter__();lock.__exit__(None,None,None)']
        with patch.object(release, 'DATA', data):
            with release.release_lock():
                blocked = subprocess.run(command, capture_output=True, timeout=15, check=False)
                self.assertNotEqual(blocked.returncode, 0)
                self.assertIn(b'Another release process is running', blocked.stderr)
            unlocked = subprocess.run(command, capture_output=True, timeout=15, check=False)
            self.assertEqual(unlocked.returncode, 0, unlocked.stderr.decode(errors='replace'))

    def test_auto_resource_changes_require_enabled_configuration(self):
        self.args.mode = 'auto'
        self.r.state = {'sha': 'base', 'complete': True}
        self.r.changed_paths = Mock(return_value=['learning-ui/src/QuestionHelp.vue'])
        self.r.resource_config = Mock(return_value={'enabled': False})
        with self.assertRaisesRegex(RuntimeError, 'not enabled'):
            self.r.plan_mode()

    def test_auto_docs_and_backend_do_not_build_apk(self):
        self.args.mode = 'auto'
        self.r.state = {'sha': 'base', 'complete': True}
        self.r.changed_paths = Mock(return_value=['docs/guide.md'])
        self.assertEqual(self.r.plan_mode(), 'none')
        self.r.changed_paths.return_value = ['cloudflare/src/index.ts']
        self.assertEqual(self.r.plan_mode(), 'web')

    def test_resources_mode_cannot_hide_native_changes(self):
        self.args.mode = 'resources'
        self.r.changed_paths = Mock(return_value=['app/src/main/java/MainActivity.java'])
        with self.assertRaisesRegex(RuntimeError, 'full'):
            self.r.plan_mode()

    def test_auto_rechecks_built_files_and_keeps_the_installed_apk(self):
        self.args.mode = 'auto'
        self.r.state = {'sha': 'base', 'complete': True, 'mode': 'full', 'android_run_number': 126}
        self.r.resource_config.return_value = {'enabled': True}
        changes = ['scripts/build-learning-ui.mjs', 'learning-ui/src/StudentHome.vue',
                   'scripts/resource_release.py', 'scripts/resource_ci.py', 'scripts/release.py']
        self.r.changed_paths = Mock(side_effect=[changes, changes + [
            'app/src/main/assets/web/app-design/index.html', 'platform-web/vendor/learning-ui/LICENSES.txt']])
        self.r.resource_preflight = Mock()
        self.r.wait_run = Mock(return_value={'html_url': 'web-ci'})
        self.r.wrangler = Mock(return_value='')
        self.r.publish_resources = Mock(return_value={'resourceVersion': 127})
        self.r.site_health = Mock()
        self.r.artifact = Mock(side_effect=AssertionError('unexpected APK download'))
        with patch.object(release.gh, 'publish', return_value='abc'), patch.object(release.time, 'sleep'), \
                patch.object(release.gh, 'request', return_value={'object': {'sha': 'abc'}}), \
                patch.object(release.resource_bundle, 'base_manifest', return_value={'files': []}), \
                patch.object(release.resource_bundle, 'files_fingerprint', return_value='f'*64):
            self.r.execute()
        self.assertEqual(self.r.state['mode'], 'resources')
        self.assertEqual(self.r.state['last_apk_version'], 126)
        self.r.wait_run.assert_called_once_with('platform.yml', 'abc')
        self.r.publish_resources.assert_called_once_with('abc', verify_only=False)
        self.r.live_check.assert_not_called()

    def test_build_scripts_never_override_shell_changes(self):
        self.r.state = {'sha': 'base', 'complete': True}
        self.r.resource_config.return_value = {'enabled': True}
        for path in ('app/src/main/AndroidManifest.xml', 'app/build.gradle',
                     'app/src/main/assets/resource-update-config.json',
                     'app/src/main/assets/web/cloud/sync-core.js', 'platform-web/cloud-agent.js',
                     'app/src/main/java/MainActivity.java', 'scripts/unknown-build.py'):
            with self.subTest(path=path):
                self.r.changed_paths = Mock(return_value=['scripts/build-learning-ui.mjs', path])
                self.args.mode = 'auto'
                self.assertEqual(self.r.plan_mode(), 'full')
                self.args.mode = 'resources'
                with self.assertRaisesRegex(RuntimeError, 'full'):
                    self.r.plan_mode()

    def test_resource_resume_keeps_recorded_release_mode(self):
        self.args.mode = 'auto'
        self.r.state = {'sha':'abc','mode':'resources','resource_version':123}
        self.r.changed_paths = Mock(return_value=[])
        self.r.resource_config = Mock(return_value={'enabled': True})
        self.assertEqual(self.r.plan_mode(), 'resources')

    def test_resource_publish_without_deployed_fingerprint_does_not_dispatch(self):
        self.r.resource_config = Mock(return_value={'enabled': True, 'publicKeys': {'test': 'public'},
                                                    'channel': 'preview'})
        self.r.wait_run = Mock()
        with self.assertRaisesRegex(RuntimeError, 'fingerprint'):
            self.r.publish_resources('a'*40)
        self.r.wait_run.assert_not_called()

    def test_resource_resume_rejects_changed_dispatch_inputs(self):
        self.r.resource_config = Mock(return_value={'enabled': True, 'publicKeys': {'test': 'public'},
                                                    'channel': 'preview'})
        self.r.state = {'resource_version': 123, 'resource_assets_sha256': 'b'*64,
                        'resource_inputs': {'channel': 'stable'}}
        self.r.wait_run = Mock()
        with self.assertRaisesRegex(RuntimeError, 'inputs changed'):
            self.r.publish_resources('a'*40)
        self.r.wait_run.assert_not_called()

    def test_resource_release_never_waits_for_or_downloads_apk(self):
        self.args.mode='auto'
        self.r.plan_mode=Mock(return_value='resources')
        self.r.resource_preflight=Mock()
        self.r.state={'sha':'abc','mode':'resources','deployed':True}
        self.r.wait_run=Mock(return_value={'html_url':'web-ci'})
        self.r.publish_resources=Mock(return_value={'resourceVersion':123})
        self.r.site_health=Mock()
        self.r.artifact=Mock()
        with patch.object(release.gh,'publish',return_value='abc'),patch.object(release.time,'sleep'),patch.object(release.gh,'request',return_value={'object':{'sha':'abc'}}):
            self.r.execute()
        self.r.wait_run.assert_called_once_with('platform.yml','abc')
        self.r.artifact.assert_not_called()
        self.r.live_check.assert_not_called()
        self.assertTrue(self.r.state['complete'])

    def test_full_mode_after_resource_release_can_build_apk(self):
        self.args.mode='full'
        self.r.state={'sha':'abc','mode':'resources','complete':True,'deployed':True}
        self.r.wait_run=Mock(side_effect=[{'html_url':'web-ci'},{'html_url':'android-ci','run_number':9}])
        self.r.artifact=Mock(return_value=Path(self.temp.name))
        with patch.object(release.gh,'publish',return_value='abc'),patch.object(release.time,'sleep'),patch.object(release.gh,'request',return_value={'object':{'sha':'abc'}}),patch.object(release,'verify',return_value={'versionName':'1.0.9'}):
            self.r.execute()
        self.r.artifact.assert_called_once()


if __name__ == '__main__':
    unittest.main()
