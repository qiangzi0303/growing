"""Build exact-byte resource manifests and publish signed incremental resources."""
import argparse
import base64
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import time
import urllib.error
import urllib.request
import zipfile
from urllib.parse import urlsplit

MAX_FILE = 25 * 1024 * 1024
MAX_TOTAL = 576 * 1024 * 1024
MAX_MANIFEST = 4 * 1024 * 1024
MAX_FILES = 10000
MAX_NUMBER = 9007199254740991
FROZEN = frozenset('web/cloud/' + name for name in (
    'sync-core.js', 'pomodoro-sync.js', 'learning-events.js', 'trial-question-manifest.js',
    'trial-question-reset.js', 'trial-question-client.js', 'cloud-agent.js'))
ENTRIES = {'web/app-design/index.html', 'web/cloud/index.html'}


def integer(value, minimum=1, maximum=MAX_NUMBER):
    return type(value) is int and minimum <= value <= maximum


def valid_path(path):
    return (isinstance(path, str) and path.startswith('web/') and len(path) <= 1024
            and not any(c in path for c in ('\\', '%', '?', '#', ':'))
            and not any(ord(c) < 32 or 127 <= ord(c) <= 159 or ord(c) >= 0xD800 and (ord(c) <= 0xDFFF or ord(c) > 0xFFFF) for c in path)
            and all(part not in ('', '.', '..') and not part.startswith('.') for part in path.split('/'))
            and not re.search(r'\.(?:dex|so|class|jar|apk|exe|dll)$', path, re.IGNORECASE)
            and path not in FROZEN)


def validate_files(files):
    if not isinstance(files, list) or not 1 <= len(files) <= MAX_FILES:
        raise ValueError('Invalid resource file count')
    seen, sizes, total = set(), {}, 0
    for entry in files:
        if not isinstance(entry, dict) or not valid_path(entry.get('path')):
            raise ValueError('Invalid or frozen resource path')
        path = entry['path']
        if path in seen or not re.fullmatch('[0-9a-f]{64}', str(entry.get('sha256', ''))):
            raise ValueError('Duplicate resource path or invalid SHA-256')
        size = entry.get('sizeBytes')
        if not integer(size, 0, MAX_FILE) or (path in ENTRIES and not size):
            raise ValueError('Invalid resource file size')
        if entry['sha256'] in sizes and sizes[entry['sha256']] != size:
            raise ValueError('The same resource hash cannot have different sizes')
        sizes[entry['sha256']] = size
        seen.add(path)
        total += size
    if total > MAX_TOTAL or not ENTRIES.issubset(seen):
        raise ValueError('Resource collection is too large or missing entry pages')
    return total


def validate_manifest(manifest):
    if not isinstance(manifest, dict) or type(manifest.get('schemaVersion')) is not int or manifest['schemaVersion'] != 1:
        raise ValueError('Unsupported manifest schema')
    for name in ('resourceVersion', 'shellContract', 'minApkVersionCode'):
        if not integer(manifest.get(name), maximum=MAX_NUMBER if name == 'resourceVersion' else 2147483647):
            raise ValueError('Invalid ' + name)
    maximum = manifest.get('maxApkVersionCode')
    if maximum is not None and (not integer(maximum, maximum=2147483647) or maximum < manifest['minApkVersionCode']):
        raise ValueError('Invalid APK compatibility range')
    if not re.fullmatch('[A-Za-z0-9._-]{1,80}', str(manifest.get('keyId', ''))):
        raise ValueError('Invalid signing key id')
    if not re.fullmatch('[a-f0-9]{40,64}', str(manifest.get('commit', ''))):
        raise ValueError('Invalid source commit')
    if not isinstance(manifest.get('notes'), str) or len(manifest['notes']) > 4000:
        raise ValueError('Invalid release notes')
    if not isinstance(manifest.get('createdAt'), str) or not re.fullmatch(
            r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}'
            r'(?:\.[0-9]{1,9})?(?:Z|[+-](?:(?:0[0-9]|1[0-7]):[0-5][0-9]|18:00))',
            manifest['createdAt']):
        raise ValueError('Invalid creation time')
    try:
        dt.datetime.fromisoformat(manifest['createdAt'].replace('Z', '+00:00'))
    except ValueError:
        raise ValueError('Invalid creation time') from None
    return validate_files(manifest.get('files'))


def encode(value):
    raw = (json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n').encode('utf-8')
    if len(raw) > MAX_MANIFEST:
        raise ValueError('Resource manifest exceeds 4 MiB')
    return raw


def base_manifest(assets, canonical_text=False):
    assets = Path(assets).resolve()
    if canonical_text:
        from resource_assets import asset_sources, asset_bytes
        with asset_sources(assets) as sources:
            return _manifest(sources, asset_bytes)
    return _manifest(_web_files(assets), Path.read_bytes)


def _web_files(assets):
    files = []
    for path in sorted((assets / 'web').rglob('*')):
        if path.is_symlink():
            raise ValueError('Resource symlinks are not supported')
        if not path.is_file():
            continue
        name = path.relative_to(assets).as_posix()
        if not path.resolve().is_relative_to(assets):
            raise ValueError('Unsafe resource file path')
        files.append((name, path))
    return dict(files)


def _manifest(sources, read):
    files = []
    for name, path in sorted(sources.items()):
        if not name.startswith('web/') or name in FROZEN:
            continue
        if not valid_path(name):
            raise ValueError('Unsafe resource file path')
        if path.stat().st_size > MAX_FILE:
            raise ValueError('Resource exceeds 25 MiB: ' + name)
        content = read(path)
        files.append({'path': name, 'sha256': hashlib.sha256(content).hexdigest(), 'sizeBytes': len(content)})
    validate_files(files)
    return {'schemaVersion': 1, 'files': files}


def files_fingerprint(files):
    """Platform-independent identity of an exact-byte resource collection."""
    validate_files(files)
    return hashlib.sha256(encode(sorted(files, key=lambda entry: entry['path']))).hexdigest()


def extract_apk_resources(apk, output):
    """Use the signed CI APK's exact resource bytes for full-release resource bundles."""
    output = Path(output)
    if output.exists() and any(output.iterdir()):
        raise ValueError('APK resource extraction requires a new empty directory')
    output.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(apk, metadata_encoding='utf-8') as archive:
        from release_verify import verify_base_manifest
        verify_base_manifest(archive)
        for item in archive.infolist():
            if not item.filename.startswith('assets/web/') or item.is_dir():
                continue
            path = item.filename[len('assets/'):]
            if path in FROZEN:
                continue
            if not valid_path(path) or item.file_size > MAX_FILE:
                raise ValueError('Unsafe resource in APK')
            target = output / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(archive.read(item))
    return base_manifest(output)


def load_private_key(path):
    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import rsa
    key = serialization.load_pem_private_key(Path(path).read_bytes(), password=None)
    if not isinstance(key, rsa.RSAPrivateKey) or not 2048 <= key.key_size <= 8192:
        raise ValueError('A 2048–8192 bit RSA resource signing key is required')
    return key


def check_signing_key(path, key_id, trusted):
    from cryptography.hazmat.primitives import serialization
    key = load_private_key(path)
    actual = base64.b64encode(key.public_key().public_bytes(
        serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)).decode('ascii')
    if trusted.get(key_id) != actual:
        raise ValueError('Resource signing key does not match the configured trusted public key')
    return key


def create_bundle(assets, output, version, contract, minimum, key_id, key_file, commit, notes='', maximum=None, created_at=None):
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.asymmetric import padding
    manifest = dict(base_manifest(assets), resourceVersion=version, shellContract=contract,
                    minApkVersionCode=minimum, keyId=key_id, commit=commit, notes=notes,
                    createdAt=created_at or dt.datetime.now(dt.timezone.utc).isoformat())
    if maximum is not None:
        manifest['maxApkVersionCode'] = maximum
    validate_manifest(manifest)
    output = Path(output)
    if (output / 'manifest.json').exists():
        raise ValueError('Bundle already exists; verify and reuse it instead of replacing its version')
    signature = load_private_key(key_file).sign(encode(manifest), padding.PKCS1v15(), hashes.SHA256())
    (output / 'objects').mkdir(parents=True, exist_ok=True)
    for entry in manifest['files']:
        data = (Path(assets) / entry['path']).read_bytes()
        if len(data) != entry['sizeBytes'] or hashlib.sha256(data).hexdigest() != entry['sha256']:
            raise ValueError('Resource changed while creating bundle: ' + entry['path'])
        (output / 'objects' / entry['sha256']).write_bytes(data)
    (output / 'manifest.sig').write_bytes(signature)
    (output / 'manifest.json').write_bytes(encode(manifest))
    return manifest


def signed_manifest(raw, signature, public_keys=None):
    if len(raw) > MAX_MANIFEST or not 1 <= len(signature) <= 1024:
        raise ValueError('Invalid manifest or signature size')
    manifest = json.loads(raw.decode('utf-8'))
    validate_manifest(manifest)
    if public_keys is not None:
        from cryptography.hazmat.primitives import hashes, serialization
        from cryptography.hazmat.primitives.asymmetric import padding, rsa
        public = public_keys.get(manifest['keyId'])
        if not public:
            raise ValueError('Unknown resource signing key')
        key = serialization.load_der_public_key(base64.b64decode(public, validate=True))
        if not isinstance(key, rsa.RSAPublicKey) or not 2048 <= key.key_size <= 8192:
            raise ValueError('Invalid trusted RSA public key')
        key.verify(signature, raw, padding.PKCS1v15(), hashes.SHA256())
    return manifest


def load_bundle(folder, public_keys=None):
    folder = Path(folder)
    raw = (folder / 'manifest.json').read_bytes()
    signature = (folder / 'manifest.sig').read_bytes()
    manifest = signed_manifest(raw, signature, public_keys)
    for entry in manifest['files']:
        data = (folder / 'objects' / entry['sha256']).read_bytes()
        if len(data) != entry['sizeBytes'] or hashlib.sha256(data).hexdigest() != entry['sha256']:
            raise ValueError('Bundle object does not match its manifest')
    return manifest, raw, signature


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *_args, **_kwargs):
        return None


def publish_bundle(folder, site, channel, public_keys, token, verify_only=False, transport=None):
    uri = urlsplit(site)
    if uri.scheme != 'https' or not uri.hostname or uri.username or uri.password or uri.path not in ('', '/') or uri.query or uri.fragment:
        raise ValueError('Resource site must be an HTTPS origin')
    if channel not in ('stable', 'preview') or (not verify_only and not token):
        raise ValueError('A valid channel and RESOURCE_PUBLISH_TOKEN are required')
    manifest, raw, signature = load_bundle(folder, public_keys)
    opener = urllib.request.build_opener(NoRedirect())

    def send(path, method='GET', body=None, authenticated=False):
        if transport:
            return transport(path, method, body, authenticated)
        headers = {'User-Agent': 'Growing-Resource-Publisher/1.0', 'X-Growing-Client': '1', 'Cache-Control': 'no-cache'}
        if authenticated:
            headers['Authorization'] = 'Bearer ' + token
        if body is not None:
            headers['Content-Type'] = 'application/json' if method == 'POST' else 'application/octet-stream'
        for attempt in range(4):
            try:
                req = urllib.request.Request(site.rstrip('/') + path, data=body, method=method, headers=headers)
                with opener.open(req, timeout=60) as response:
                    data = response.read(MAX_FILE + 1)
                    if len(data) > MAX_FILE:
                        raise ValueError('Resource server response exceeds size limit')
                    return response.status, data, dict(response.headers)
            except urllib.error.HTTPError as error:
                if error.code == 404:
                    return 404, b'', {}
                if error.code not in (429, 500, 502, 503, 504) or attempt == 3:
                    raise RuntimeError(f'Resource endpoint HTTP {error.code}: {method} {path}') from None
            except (urllib.error.URLError, TimeoutError, ConnectionError):
                if attempt == 3:
                    raise RuntimeError('Resource endpoint network failure: ' + path) from None
            time.sleep((2, 5, 10)[attempt])
        raise RuntimeError('Resource endpoint request failed')

    latest_path = '/updates/resources/latest?shellContract=' + str(manifest['shellContract']) + '&apkVersionCode=' + str(manifest['minApkVersionCode']) + '&channel=' + channel
    previous_objects = {}
    status, data, _ = send(latest_path)
    if status == 200:
        previous = json.loads(data)
        version = previous.get('resourceVersion')
        if not integer(version) or version > manifest['resourceVersion']:
            raise RuntimeError('Cannot publish an older resource version')
        prefix = '/updates/resources/manifests/' + str(version)
        json_status, previous_raw, _ = send(prefix + '.json')
        sig_status, previous_sig, _ = send(prefix + '.sig')
        if json_status != 200 or sig_status != 200:
            raise RuntimeError('Current signed resource manifest is unavailable')
        trusted = signed_manifest(previous_raw, previous_sig, public_keys)
        if trusted['resourceVersion'] != version or trusted['shellContract'] != manifest['shellContract']:
            raise RuntimeError('Current resource manifest identity mismatch')
        previous_objects = {entry['sha256']: entry['sizeBytes'] for entry in trusted['files']}
    elif status != 204:
        raise RuntimeError('Resource service is unavailable or not configured')
    uploaded, checked = 0, set()
    for entry in manifest['files']:
        sha = entry['sha256']
        if sha in checked:
            continue
        checked.add(sha)
        # Prior signed releases establish immutable object identity. The server rechecks
        # the full object directory on activation; only new objects need network transfer.
        if previous_objects.get(sha) == entry['sizeBytes']:
            continue
        path = '/updates/resources/files/' + sha
        status, _, headers = send(path, 'HEAD')
        if status == 404 and not verify_only:
            data = (Path(folder) / 'objects' / sha).read_bytes()
            status, _, _ = send('/api/resource-releases/files/' + sha, 'PUT', data, True)
            if status not in (200, 201):
                raise RuntimeError('Resource upload was not accepted')
            uploaded += len(data)
            status, data, _ = send(path)
            if status != 200 or len(data) != entry['sizeBytes'] or hashlib.sha256(data).hexdigest() != sha:
                raise RuntimeError('Public resource checksum mismatch: ' + sha)
        elif status != 200:
            raise RuntimeError('Resource object unavailable: ' + sha)
        else:
            metadata = {k.lower(): v for k, v in headers.items()}
            if metadata.get('content-length') != str(entry['sizeBytes']) or metadata.get('etag') != '"' + sha + '"':
                raise RuntimeError('Existing immutable resource metadata mismatch: ' + sha)
    if not verify_only:
        body = json.dumps({'manifest': raw.decode('utf-8'), 'signature': base64.b64encode(signature).decode('ascii'), 'channel': channel}, ensure_ascii=False).encode('utf-8')
        status, _, _ = send('/api/resource-releases/publish', 'POST', body, True)
        if status not in (200, 201):
            raise RuntimeError('Resource release activation failed')
    prefix = '/updates/resources/manifests/' + str(manifest['resourceVersion'])
    for suffix, expected in (('.json', raw), ('.sig', signature)):
        status, data, _ = send(prefix + suffix)
        if status != 200 or data != expected:
            raise RuntimeError('Published resource manifest or signature mismatch')
    status, data, _ = send(latest_path)
    if status != 200 or json.loads(data).get('resourceVersion') != manifest['resourceVersion']:
        raise RuntimeError('The published resource version is not current for its compatibility branch')
    return {'resourceVersion': manifest['resourceVersion'], 'files': len(manifest['files']),
            'uniqueObjects': len(checked), 'uploadedBytes': uploaded, 'commit': manifest['commit'], 'channel': channel}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    base = sub.add_parser('base')
    base.add_argument('--assets', type=Path, required=True)
    base.add_argument('--output', type=Path, required=True)
    build = sub.add_parser('bundle')
    build.add_argument('--assets', type=Path, required=True)
    build.add_argument('--output', type=Path, required=True)
    build.add_argument('--version', type=int, required=True)
    build.add_argument('--shell-contract', type=int, required=True)
    build.add_argument('--min-apk', type=int, required=True)
    build.add_argument('--max-apk', type=int)
    build.add_argument('--key-id', required=True)
    build.add_argument('--key-file', type=Path, required=True)
    build.add_argument('--commit', required=True)
    build.add_argument('--notes', default='')
    publish = sub.add_parser('publish')
    publish.add_argument('--bundle', type=Path, required=True)
    publish.add_argument('--site', required=True)
    publish.add_argument('--channel', choices=('stable', 'preview'), default='preview')
    publish.add_argument('--config', type=Path, required=True)
    publish.add_argument('--verify-only', action='store_true')
    args = parser.parse_args()
    if args.command == 'base':
        value = base_manifest(args.assets)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_bytes(encode(value))
        print('Base resource files:', len(value['files']))
    elif args.command == 'bundle':
        value = create_bundle(args.assets, args.output, args.version, args.shell_contract, args.min_apk,
                              args.key_id, args.key_file, args.commit, args.notes, args.max_apk)
        print('Resource bundle created:', value['resourceVersion'], 'files:', len(value['files']))
    else:
        config = json.loads(args.config.read_text(encoding='utf-8'))
        if config.get('enabled') is not True or config.get('origin', '').rstrip('/') != args.site.rstrip('/'):
            raise ValueError('Resource updates are not enabled for this origin')
        print(json.dumps(publish_bundle(args.bundle, args.site, args.channel, config['publicKeys'],
                                      os.environ.get('RESOURCE_PUBLISH_TOKEN', ''), args.verify_only)))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print('Resource release stopped: ' + str(error), file=sys.stderr)
        sys.exit(1)
