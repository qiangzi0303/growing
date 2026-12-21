"""Offline behavior tests for signed, content-addressed resource releases."""
import base64
import hashlib
import json
import os
from pathlib import Path
import shutil
import tempfile
import unittest
import zipfile
from unittest.mock import patch
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa

import resource_bundle as bundle
import resource_ci
from resource_assets import stage_assets, copy_asset
from release_verify import asset_matches, verify_base_manifest
from resource_release import classify_changes


class ResourceBundleTests(unittest.TestCase):
    def setUp(self):
        temp_root = Path(os.environ.get('RESOURCE_TEST_ROOT',
            Path(__file__).resolve().parents[2] / '.nmai/tmp/resource-updates/pipeline'))
        temp_root.mkdir(parents=True, exist_ok=True)
        self.temp = tempfile.TemporaryDirectory(dir=temp_root)
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.assets = self.root / 'assets'
        for path in ('web/app-design/index.html', 'web/cloud/index.html', 'web/cloud/sync-core.js'):
            target = self.assets / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(b'<html>lesson</html>\r\n')
        self.key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        self.key_file = self.root / 'signing.pem'
        self.key_file.write_bytes(self.key.private_bytes(serialization.Encoding.PEM,
            serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))

    def test_base_lists_exact_bytes_and_excludes_frozen_scripts(self):
        result = bundle.base_manifest(self.assets)
        self.assertEqual(len(result['files']), 2)
        self.assertEqual(result['files'][0]['sha256'], hashlib.sha256(b'<html>lesson</html>\r\n').hexdigest())
        self.assertEqual(result['files'][0]['sizeBytes'], 21)

    def test_ci_retries_produce_identical_signed_bytes(self):
        for name in ('first', 'retry'):
            bundle.create_bundle(self.assets, self.root / name, 100, 1, 1, 'test', self.key_file,
                                 'a'*40, created_at='2026-12-02T12:00:00+00:00')
        for name in ('manifest.json', 'manifest.sig'):
            self.assertEqual((self.root/'first'/name).read_bytes(), (self.root/'retry'/name).read_bytes())

    def test_created_at_accepts_explicit_valid_dates_and_preserves_precision(self):
        dates = [
            '2026-12-02T12:34:56Z', '2026-12-02T12:34:56+08:00',
            '2026-12-02T12:34:56-05:30', '2026-12-02T12:34:56-00:00',
            '2026-12-02T12:34:56+17:59', '2026-12-02T12:34:56-17:59',
            '2026-12-02T12:34:56+18:00', '2026-12-02T12:34:56-18:00',
            '2000-02-29T23:59:59Z', '2024-02-29T00:00:00Z',
            '0001-01-01T00:00:00+18:00', '9999-12-31T23:59:59-18:00',
        ] + ['2026-12-02T12:34:56.' + '123456789'[:n] + zone
             for n in range(1, 10) for zone in ('Z', '+08:00', '-05:30')]
        public = base64.b64encode(self.key.public_key().public_bytes(
            serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
        for index, created_at in enumerate(dates):
            with self.subTest(created_at=created_at):
                output = self.root / ('date-' + str(index))
                bundle.create_bundle(self.assets, output, 100, 1, 1, 'test', self.key_file,
                                     'a'*40, created_at=created_at)
                loaded = bundle.signed_manifest((output/'manifest.json').read_bytes(),
                    (output/'manifest.sig').read_bytes(), {'test': public})
                self.assertEqual(loaded['createdAt'], created_at)

    def test_created_at_rejects_missing_zone_invalid_calendar_and_relaxed_iso_forms(self):
        manifest = dict(bundle.base_manifest(self.assets), resourceVersion=100,
            shellContract=1, minApkVersionCode=1, keyId='test', commit='a'*40, notes='')
        for created_at in (
            None, 123, '', '2026-12-02', '2026-12-02T12:34:56',
            '2026-12-02 12:34:56Z', '2026-12-02t12:34:56Z', '2026-12-02T12:34:56z',
            '20261202T123456Z', '2026-W49-3T12:34:56Z', '2026-336T12:34:56Z',
            '2026-12-02T12:34Z', '2026-12-02T12:34:56.Z',
            '2026-12-02T12:34:56.1234567890Z', '2026-12-02T12:34:56,1Z',
            '2026-12-02T12:34:56+0800', '2026-12-02T12:34:56+08',
            '2026-12-02T12:34:56+08:00:00', '2026-12-02T12:34:56+18:01',
            '2026-12-02T12:34:56-18:01', '2026-12-02T12:34:56+19:00',
            '2026-12-02T12:34:56-19:00', '2026-12-02T12:34:56+08:60',
            '2026-12-02T12:34:56+24:00', '2026-12-02T24:00:00Z',
            '2016-12-31T23:59:60Z', '2026-12-02T12:60:00Z',
            '2026-02-29T12:34:56Z', '1900-02-29T12:34:56Z', '2026-04-31T12:34:56Z',
            '2026-00-02T12:34:56Z', '2026-13-02T12:34:56Z', '2026-12-00T12:34:56Z',
            '0000-01-01T00:00:00Z', '+10000-01-01T00:00:00Z',
            ' 2026-12-02T12:34:56Z', '2026-12-02T12:34:56Z ',
            '2026-12-02T12:34:56Z\n', '２０２６-12-02T12:34:56Z',
        ):
            with self.subTest(created_at=created_at), self.assertRaisesRegex(ValueError, 'creation time'):
                bundle.validate_manifest(dict(manifest, createdAt=created_at))

    def test_build_fingerprint_ignores_order_but_detects_exact_byte_changes(self):
        files = bundle.base_manifest(self.assets)['files']
        expected = bundle.files_fingerprint(files)
        self.assertEqual(expected, bundle.files_fingerprint(list(reversed(files))))
        (self.assets / 'web/cloud/index.html').write_bytes(b'<html>lesson</html>\n')
        self.assertNotEqual(expected, bundle.files_fingerprint(bundle.base_manifest(self.assets)['files']))

    def test_generated_outputs_match_across_line_endings_without_rewriting_sources(self):
        linux = self.root / 'linux'
        shutil.copytree(self.assets, linux)
        for source in linux.rglob('*.html'):
            source.write_bytes(source.read_bytes().replace(b'\r\n', b'\n'))
        binary = b'\x89PNG\r\n\x00\xff'
        for source in (self.assets, linux):
            (source/'web/app-design/image.png').write_bytes(binary)
        windows_out = stage_assets(self.assets, self.root/'windows-generated')
        linux_out = stage_assets(linux, self.root/'linux-generated')
        expected = bundle.base_manifest(windows_out)
        self.assertEqual(expected, bundle.base_manifest(linux_out))
        self.assertEqual(expected, bundle.base_manifest(self.assets, canonical_text=True))
        self.assertEqual((self.assets/'web/app-design/index.html').read_bytes(), b'<html>lesson</html>\r\n')
        self.assertEqual((windows_out/'web/app-design/image.png').read_bytes(), binary)
        # The Worker uses the same copy helper, while the APK consumes the staged tree.
        web = self.root/'public/learn/app-design/index.html'
        copy_asset(self.assets/'web/app-design/index.html', web)
        self.assertEqual(web.read_bytes(), (windows_out/'web/app-design/index.html').read_bytes())
        self.assertTrue(asset_matches(self.assets/'web/app-design/index.html', web.read_bytes()))
        self.assertFalse(asset_matches(self.assets/'web/app-design/index.html', b'<html>lesson</html>\r\n'))
        apk = self.root/'canonical.apk'
        with zipfile.ZipFile(apk, 'w') as archive:
            for source in windows_out.rglob('*'):
                if source.is_file():
                    archive.write(source, 'assets/'+source.relative_to(windows_out).as_posix())
            archive.writestr('assets/resource-base-manifest.json', bundle.encode(expected))
        with zipfile.ZipFile(apk) as archive:
            self.assertEqual(verify_base_manifest(archive), len(expected['files']))
        (windows_out/'web/app-design/stale.txt').write_text('old', encoding='utf-8')
        stage_assets(self.assets, windows_out)
        self.assertFalse((windows_out/'web/app-design/stale.txt').exists())

    def test_staging_rejects_source_overlap_and_mislabeled_binary_text(self):
        with self.assertRaises(ValueError):
            stage_assets(self.assets, self.assets/'generated')
        with self.assertRaises(ValueError):
            stage_assets(self.assets, self.root)
        (self.assets/'web/app-design/bad.js').write_bytes(b'\xff\r\n')
        with self.assertRaises(UnicodeDecodeError):
            stage_assets(self.assets, self.root/'invalid-output')

    def test_ci_checks_deployed_bytes_before_publish_and_cleans_private_key(self):
        assets = self.root / 'app/src/main/assets'
        shutil.copytree(self.assets, assets)
        public = base64.b64encode(self.key.public_key().public_bytes(
            serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
        config = {'enabled': True, 'channel': 'preview', 'publicKeys': {'test': public},
                  'shellContract': 1, 'origin': 'https://learn.test'}
        (assets / 'resource-update-config.json').write_text(json.dumps(config), encoding='utf-8')
        fingerprint = bundle.files_fingerprint(bundle.base_manifest(assets, canonical_text=True)['files'])
        environment = {'EXPECTED_SHA': 'a'*40, 'GITHUB_SHA': 'a'*40, 'RESOURCE_CHANNEL': 'preview',
            'RUNNER_TEMP': str(self.root / 'runner'), 'RESOURCE_KEY_ID': 'test', 'RESOURCE_MIN_APK': '1',
            'RESOURCE_VERSION': '100', 'RESOURCE_MAX_APK': '', 'APK_RUN_ID': '',
            'RESOURCE_PUBLISH_TOKEN': 'test-only-token', 'RESOURCE_SIGNING_PRIVATE_KEY': self.key_file.read_text()}
        for expected in ('0'*64, fingerprint):
            with self.subTest(matches=expected == fingerprint), patch.dict(os.environ, dict(environment,
                    EXPECTED_ASSETS_SHA256=expected)), patch.object(resource_ci, 'REPO', self.root), \
                    patch.object(resource_ci.subprocess, 'run') as run, \
                    patch.object(resource_ci.subprocess, 'check_output', side_effect=lambda args, **kwargs:
                        '2026-12-02T12:00:00+00:00' if args[1] == 'show' else 'a'*40), \
                    patch.object(bundle, 'publish_bundle', return_value={'resourceVersion': 100}) as publish:
                if expected != fingerprint:
                    with self.assertRaisesRegex(ValueError, 'differ'):
                        resource_ci.main()
                    publish.assert_not_called()
                else:
                    resource_ci.main()
                    publish.assert_called_once()
                    run.assert_called_once_with(['python3', 'scripts/verify-assets.py'], cwd=self.root, check=True)
                    output = self.root / 'resource-release-metadata'
                    manifest = bundle.signed_manifest((output/'manifest.json').read_bytes(),
                        (output/'manifest.sig').read_bytes(), config['publicKeys'])
                    self.assertEqual(manifest['commit'], 'a'*40)
                self.assertFalse((self.root/'runner/resource-release/signing.pem').exists())

    def test_missing_entry_is_rejected(self):
        (self.assets / 'web/cloud/index.html').unlink()
        with self.assertRaises(ValueError): bundle.base_manifest(self.assets)

    def test_unsafe_duplicate_and_frozen_paths_rejected(self):
        entries = bundle.base_manifest(self.assets)['files']
        for path in ('web/../x', 'web//x', 'web/a\\b', 'web/a%2fb', '/web/a', 'web/cloud/sync-core.js', 'web/unsafe.dex', 'web/native.SO', 'web/bad\x85.txt'):
            with self.subTest(path=path), self.assertRaises(ValueError):
                bundle.validate_files(entries + [dict(entries[0], path=path)])
        with self.assertRaises(ValueError): bundle.validate_files(entries + [entries[0]])
        with self.assertRaises(ValueError): bundle.validate_files(entries + [dict(entries[0],path='web/other.txt',sizeBytes=1)])

    def test_empty_non_entry_allowed_and_limits_enforced(self):
        entries = bundle.base_manifest(self.assets)['files']
        bundle.validate_files(entries + [{'path':'web/empty.txt','sha256':hashlib.sha256(b'').hexdigest(),'sizeBytes':0}])
        for size in (-1, 25*1024*1024+1, True):
            with self.assertRaises(ValueError): bundle.validate_files(entries + [dict(entries[0], path='web/huge', sizeBytes=size)])

    def test_bundle_signature_and_deduplicated_objects(self):
        out = self.root / 'bundle'
        manifest = bundle.create_bundle(self.assets, out, 100, 1, 101, 'test', self.key_file, 'a'*40)
        raw = (out / 'manifest.json').read_bytes()
        self.key.public_key().verify((out / 'manifest.sig').read_bytes(), raw, padding.PKCS1v15(), hashes.SHA256())
        self.assertEqual(manifest['resourceVersion'], 100)
        self.assertEqual(len(list((out/'objects').iterdir())), 1)
        loaded = bundle.load_bundle(out)
        self.assertEqual(loaded[0], manifest)
        (out/'objects'/manifest['files'][0]['sha256']).write_bytes(b'corrupt')
        with self.assertRaises(ValueError): bundle.load_bundle(out)

    def test_version_and_range_validation(self):
        for version, minimum, maximum in [(0,1,None),(True,1,None),(1,0,None),(1,5,4),(2**53,1,None)]:
            with self.subTest(version=version,minimum=minimum), self.assertRaises(ValueError):
                bundle.create_bundle(self.assets,self.root/'out',version,1,minimum,'test',self.key_file,'a'*40, maximum=maximum)

    def test_private_key_must_match_trusted_config(self):
        public = base64.b64encode(self.key.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
        bundle.check_signing_key(self.key_file, 'test', {'test':public})
        with self.assertRaises(ValueError): bundle.check_signing_key(self.key_file, 'unknown', {'test':public})

    def test_classifier_resource_web_full_and_docs(self):
        self.assertEqual(classify_changes(['app/src/main/assets/web/app-design/test.html']), 'resources')
        self.assertEqual(classify_changes(['learning-ui/src/QuestionHelp.vue']), 'resources')
        self.assertEqual(classify_changes(['cloudflare/src/index.ts']), 'web')
        self.assertEqual(classify_changes(['docs/guide.md']), 'none')
        self.assertEqual(classify_changes(['app/src/main/assets/web/cloud/sync-core.js']), 'full')
        self.assertEqual(classify_changes(['platform-web/sync-core.js']), 'full')
        self.assertEqual(classify_changes(['app/src/main/java/Main.java']), 'full')
        self.assertEqual(classify_changes(['unknown/config.json']), 'full')
        self.assertEqual(classify_changes(['learning-ui/package.json']), 'full')
        self.assertEqual(classify_changes(['cloudflare/src/index.ts','learning-ui/src/QuestionHelp.vue']), 'resources')
        stamp = 'scripts/stamp_public_assets.py'
        self.assertEqual(classify_changes([stamp]), 'web')
        self.assertEqual(classify_changes([stamp, 'scripts/build-worker-assets.py']), 'resources')
        self.assertEqual(classify_changes([stamp, 'platform-web/sync-core.js']), 'full')

    def test_incremental_inputs_and_release_tools(self):
        for path in ('scripts/build-learning-ui.mjs', 'scripts/build-jiangnanhui-source-bank.cjs',
                     'data/english-daily/selection.json', 'scripts/build-english-daily.cjs',
                     'data/jiangnanhui-20261202/reviewed-sources.json', 'scripts/build-week13.cjs',
                     'platform-web/vendor/brand/logo.webp', 'app/src/main/assets/web/app-design/video.mp4'):
            with self.subTest(path=path):
                self.assertEqual(classify_changes([path]), 'resources')
                self.assertEqual(classify_changes([path, 'cloudflare/migrations/0038.sql']), 'resources')
        tools = ['scripts/resource_release.py', 'scripts/release.py', 'scripts/resource_ci.py',
                 'scripts/apk_limits.py', 'scripts/publish-apk.py', '.github/workflows/resource-release.yml',
                 'scripts/local-physics-media.mts', 'scripts/media-release-plan.mjs',
                 'scripts/package-physics-daily.mjs', 'scripts/physics-concept-package.mjs']
        self.assertEqual(classify_changes(tools), 'none')
        self.assertEqual(classify_changes(tools + ['cloudflare/src/releases.ts']), 'web')
        self.assertEqual(classify_changes(tools + ['learning-ui/src/PhysicsConceptVideo.vue']), 'resources')
        self.assertEqual(classify_changes(tools + ['scripts/unknown-generator.mjs']), 'full')
        self.assertEqual(classify_changes(tools + ['app/src/main/AndroidManifest.xml']), 'full')

    def test_publisher_skips_existing_bytes_and_activates_only_after_public_verification(self):
        out = self.root/'bundle'
        manifest = bundle.create_bundle(self.assets,out,100,1,101,'test',self.key_file,'a'*40)
        public = base64.b64encode(self.key.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
        calls=[]
        digest=manifest['files'][0]['sha256']
        def transport(path,method,body,authenticated):
            calls.append((path,method))
            if method=='HEAD': return 200,b'',{'Content-Length':str(manifest['files'][0]['sizeBytes']),'ETag':'"'+digest+'"'}
            if path.endswith('/publish'): return 201,b'{}',{}
            if path.endswith('.json'): return 200,(out/'manifest.json').read_bytes(),{}
            if path.endswith('.sig'): return 200,(out/'manifest.sig').read_bytes(),{}
            if '/latest?' in path: return 200,b'{"resourceVersion":100}',{}
            self.fail('Existing immutable resource bytes should not be downloaded again')
        report=bundle.publish_bundle(out,'https://learn.test','preview',{'test':public},'test-token',transport=transport)
        self.assertEqual(report['uploadedBytes'],0)
        self.assertEqual(sum(method=='HEAD' for _,method in calls),0)

    def test_one_html_edit_only_transfers_that_object(self):
        old, new = self.root/'old', self.root/'new'
        (self.assets/'web/app-design/video.mp4').write_bytes(b'unchanged video')
        bundle.create_bundle(self.assets, old, 100, 1, 126, 'test', self.key_file, 'a'*40)
        html = b'<main>New lesson</main>'
        (self.assets/'web/app-design/index.html').write_bytes(html)
        bundle.create_bundle(self.assets, new, 101, 1, 126, 'test', self.key_file, 'b'*40)
        public = base64.b64encode(self.key.public_key().public_bytes(
            serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
        active = 100
        uploads = []

        def transport(path, method, body, authenticated):
            nonlocal active
            if '/latest?' in path:
                self.assertIn('apkVersionCode=126&', path)
                return 200, json.dumps({'resourceVersion': active}).encode(), {}
            if '/manifests/' in path:
                folder = old if active == 100 else new
                return 200, (folder / ('manifest' + Path(path).suffix)).read_bytes(), {}
            if path.endswith('/publish'):
                self.assertEqual(uploads, [html])
                active = 101
                return 201, b'{}', {}
            self.assertTrue(path.endswith('/files/' + hashlib.sha256(html).hexdigest()))
            if method == 'HEAD':
                return 404, b'', {}
            if method == 'PUT':
                uploads.append(body)
                return 201, b'', {}
            return 200, uploads[0], {}

        report = bundle.publish_bundle(new, 'https://learn.test', 'stable', {'test': public},
                                       'test-token', transport=transport)
        self.assertEqual(report['uploadedBytes'], len(html))
        self.assertEqual(active, 101)

    def test_publisher_rejects_tampered_manifest_before_network(self):
        out=self.root/'bundle'
        bundle.create_bundle(self.assets,out,100,1,101,'test',self.key_file,'a'*40)
        raw=(out/'manifest.json').read_text(encoding='utf-8').replace('"resourceVersion":100','"resourceVersion":101')
        (out/'manifest.json').write_text(raw,encoding='utf-8')
        public=base64.b64encode(self.key.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
        with self.assertRaises(Exception):
            bundle.publish_bundle(out,'https://learn.test','preview',{'test':public},'test',transport=lambda *a:self.fail('No network before signature verification'))

    def test_apk_generated_base_manifest_matches_packaged_bytes(self):
        from release_verify import verify_base_manifest
        path=self.root/'assets.zip'
        value=bundle.base_manifest(self.assets)
        def write(contents):
            with zipfile.ZipFile(path,'w') as archive:
                for item in self.assets.rglob('*'):
                    if item.is_file(): archive.write(item,'assets/'+item.relative_to(self.assets).as_posix())
                archive.writestr('assets/resource-base-manifest.json',json.dumps(contents))
        write(value)
        with zipfile.ZipFile(path) as archive: self.assertEqual(verify_base_manifest(archive),2)
        extracted=self.root/'extracted'
        self.assertEqual(bundle.extract_apk_resources(path,extracted),value)
        self.assertEqual((extracted/'web/app-design/index.html').read_bytes(),b'<html>lesson</html>\r\n')
        self.assertFalse((extracted/'web/cloud/sync-core.js').exists())
        value['files'][0]['sha256']='0'*64
        write(value)
        with zipfile.ZipFile(path) as archive,self.assertRaises(RuntimeError): verify_base_manifest(archive)

    def test_first_publish_uploads_one_deduplicated_object_before_activation(self):
        out=self.root/'bundle'
        manifest=bundle.create_bundle(self.assets,out,100,1,101,'test',self.key_file,'a'*40)
        public=base64.b64encode(self.key.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
        activated=False
        calls=[]
        def transport(path,method,body,authenticated):
            nonlocal activated
            calls.append((path,method))
            if '/latest?' in path: return (200,b'{"resourceVersion":100}',{}) if activated else (204,b'',{})
            if method=='HEAD': return 404,b'',{}
            if method=='PUT':
                self.assertTrue(authenticated)
                self.assertEqual(hashlib.sha256(body).hexdigest(),manifest['files'][0]['sha256'])
                return 201,b'{}',{}
            if '/files/' in path: return 200,(out/'objects'/manifest['files'][0]['sha256']).read_bytes(),{}
            if path.endswith('/publish'):
                self.assertTrue(any('/files/' in p and m=='GET' for p,m in calls))
                payload=json.loads(body)
                self.assertEqual(payload['manifest'],(out/'manifest.json').read_text(encoding='utf-8'))
                activated=True
                return 201,b'{}',{}
            if path.endswith('.json'): return 200,(out/'manifest.json').read_bytes(),{}
            if path.endswith('.sig'): return 200,(out/'manifest.sig').read_bytes(),{}
            self.fail(path)
        report=bundle.publish_bundle(out,'https://learn.test','preview',{'test':public},'test-token',transport=transport)
        self.assertEqual(sum(m=='PUT' for _,m in calls),1)
        self.assertEqual(report['uploadedBytes'],manifest['files'][0]['sizeBytes'])

    def test_public_bytes_mismatch_never_activates(self):
        out=self.root/'bundle'
        bundle.create_bundle(self.assets,out,100,1,101,'test',self.key_file,'a'*40)
        public=base64.b64encode(self.key.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
        def transport(path,method,body,authenticated):
            if '/latest?' in path: return 204,b'',{}
            if method=='HEAD': return 404,b'',{}
            if method=='PUT': return 201,b'{}',{}
            if '/files/' in path: return 200,b'corrupt',{}
            self.fail('Must not activate corrupt public objects')
        with self.assertRaisesRegex(RuntimeError,'checksum'):
            bundle.publish_bundle(out,'https://learn.test','preview',{'test':public},'test-token',transport=transport)


if __name__ == '__main__': unittest.main()
