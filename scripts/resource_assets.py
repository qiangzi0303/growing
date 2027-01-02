"""Deterministic generated assets; never rewrite authoring files or binary payloads."""
import argparse
from contextlib import contextmanager
from pathlib import Path
import subprocess
import tempfile

REPO = Path(__file__).resolve().parents[1]
APP_ASSETS = REPO / 'app/src/main/assets'

TEXT_TYPES = frozenset({'.html', '.css', '.js', '.mjs', '.cjs', '.json', '.svg', '.xml', '.txt', '.webmanifest', '.map'})


def asset_bytes(source):
    source = Path(source)
    content = source.read_bytes()
    if source.suffix.lower() in TEXT_TYPES:
        # These are UTF-8 web documents. Do not silently modify mislabeled binary data.
        content.decode('utf-8')
        return content.replace(b'\r\n', b'\n')
    return content


def copy_asset(source, destination):
    source, destination = Path(source), Path(destination)
    content = asset_bytes(source)
    destination.parent.mkdir(parents=True, exist_ok=True)
    if not destination.exists() or destination.read_bytes() != content:
        destination.write_bytes(content)


def _files(root):
    for path in root.rglob('*'):
        if path.is_symlink():
            raise ValueError('Asset symlinks are not supported')
        if path.is_file():
            yield path.relative_to(root).as_posix(), path


@contextmanager
def asset_sources(source, *, local_media=False):
    """Use the same course overlay for Gradle, resource updates and APK verification."""
    source = Path(source).resolve()
    files = dict(_files(source))
    if source != APP_ASSETS:
        yield files
        return
    generated = REPO / 'app/build/generated'
    generated.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='courses-', dir=generated) as directory:
        command = ['node', '整册制作/生成本地课堂.mjs', '--app', directory]
        if local_media:
            command.append('--local-media')
        subprocess.run(command, cwd=REPO, check=True, stdout=subprocess.DEVNULL)
        files.update(_files(Path(directory)))
        yield files


def stage_assets(source, output, *, local_media=False):
    source, output = Path(source), Path(output)
    if source.is_symlink() or output.is_symlink():
        raise ValueError('Asset directory symlinks are not supported')
    source, output = source.resolve(), output.resolve()
    if not source.is_dir() or source.is_relative_to(output) or output.is_relative_to(source):
        raise ValueError('Asset staging requires a source and a separate generated output directory')
    if output.exists() and any(path.is_symlink() for path in output.rglob('*')):
        raise ValueError('Generated asset symlinks are not supported')
    output.mkdir(parents=True, exist_ok=True)
    expected = set()
    with asset_sources(source, local_media=local_media) as files:
        for name, path in files.items():
            destination = output / name
            expected.add(destination)
            copy_asset(path, destination)
    # Only files in this dedicated generated output are removed; source is untouched.
    for path in output.rglob('*'):
        if path.is_file() and path not in expected:
            path.unlink()
    return output


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', required=True)
    parser.add_argument('--output', required=True)
    parser.add_argument('--local-media', action='store_true', help='Include restored lessons for local debug builds only')
    args = parser.parse_args()
    stage_assets(args.source, args.output, local_media=args.local_media)
    print('Deterministic assets staged.')
