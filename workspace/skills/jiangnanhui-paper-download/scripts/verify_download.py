"""Offline inspection of downloaded exam files; never extracts or executes them."""
import argparse
import hashlib
import json
import os
import stat
import sys
import zipfile
from pathlib import Path, PurePosixPath, PureWindowsPath


def project_path(value):
    root = Path.cwd().resolve()
    target = (root / value).resolve()
    if not target.is_relative_to(root):
        raise ValueError('Path must stay inside the current project')
    return target


def inspect_file(file):
    size = file.stat().st_size
    if not size:
        raise ValueError('Empty download')
    with file.open('rb') as stream:
        head = stream.read(1024)
        stream.seek(0)
        digest = hashlib.file_digest(stream, 'sha256').hexdigest()
    suffix = file.suffix.lower()
    result = {'file': file.relative_to(Path.cwd().resolve()).as_posix(),
              'bytes': size, 'sha256': digest, 'contentVerified': False}
    if suffix in ('.zip', '.docx'):
        if not head.startswith(b'PK') or not zipfile.is_zipfile(file):
            raise ValueError('Invalid ZIP/DOCX container; may be an HTML error page')
        with zipfile.ZipFile(file) as archive:
            names, seen, total = [], set(), 0
            for entry in archive.infolist():
                name = entry.filename.replace('\\', '/')
                parts = PurePosixPath(name).parts
                windows = PureWindowsPath(name)
                if not name or name.startswith('/') or windows.drive or '..' in parts or any(':' in p for p in parts):
                    raise ValueError('Archive contains an unsafe path')
                is_reserved = getattr(os.path, 'isreserved', lambda p: PureWindowsPath(p).is_reserved())
                if any(p.endswith((' ', '.')) or is_reserved(p) for p in parts):
                    raise ValueError('Archive contains a Windows-ambiguous path')
                mode = entry.external_attr >> 16
                if stat.S_ISLNK(mode) or (stat.S_IFMT(mode) not in (0, stat.S_IFREG, stat.S_IFDIR)):
                    raise ValueError('Archive contains a link or special entry')
                key = '/'.join(parts).casefold()
                if key in seen:
                    raise ValueError('Archive contains duplicate normalized paths')
                seen.add(key)
                if entry.flag_bits & 1:
                    raise ValueError('Encrypted archive needs separate authorized handling')
                total += entry.file_size
                if total > 512 * 1024 * 1024:
                    raise ValueError('Archive exceeds the 512 MiB inspection limit; inspect separately')
                names.append(name)
            if suffix == '.docx' and not {'[Content_Types].xml', 'word/document.xml'}.issubset(names):
                raise ValueError('ZIP does not contain the required Word document parts')
            if archive.testzip() is not None:
                raise ValueError('Archive CRC check failed')
            result.update(format='docx' if suffix == '.docx' else 'zip',
                          verificationLevel='container-crc-and-paths', members=names)
    else:
        signatures = {'.rar': (b'Rar!\x1a\x07\x00', b'Rar!\x1a\x07\x01\x00'),
                      '.doc': (bytes.fromhex('d0cf11e0a1b11ae1'),), '.pdf': (b'%PDF-',)}
        if suffix not in signatures:
            raise ValueError('Unsupported extension; inspect with a format-specific tool')
        if not head.startswith(signatures[suffix]):
            raise ValueError('File signature does not match extension; may be an HTML error page')
        result.update(format=suffix[1:], verificationLevel='signature-only')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file')
    parser.add_argument('--item-id', required=True, type=int)
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    if args.item_id <= 0:
        parser.error('--item-id must be a positive resource ID')
    safe_output = None
    try:
        source, output = project_path(args.file), project_path(args.output)
        if source == output:
            raise ValueError('Report must not overwrite the original download')
        safe_output = output
        result = {'ok': True, 'id': str(args.item_id),
                  **inspect_file(source)}
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
        print(json.dumps({'ok': True, 'report': str(output),
                          'verificationLevel': result['verificationLevel']}, ensure_ascii=False))
        return 0
    except (OSError, ValueError, RuntimeError, zipfile.BadZipFile) as exc:
        failure = {'ok': False, 'id': str(args.item_id), 'error': str(exc)}
        if safe_output is not None:
            try:
                safe_output.parent.mkdir(parents=True, exist_ok=True)
                safe_output.write_text(json.dumps(failure, ensure_ascii=False, indent=2), encoding='utf-8')
            except OSError:
                failure['reportWriteFailed'] = True
        print(json.dumps(failure, ensure_ascii=False), file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
