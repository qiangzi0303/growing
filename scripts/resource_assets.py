"""Deterministic generated assets; never rewrite authoring files or binary payloads."""
import argparse
from pathlib import Path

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


def stage_assets(source, output):
    source, output = Path(source), Path(output)
    if source.is_symlink() or output.is_symlink():
        raise ValueError('Asset directory symlinks are not supported')
    source, output = source.resolve(), output.resolve()
    if not source.is_dir() or source.is_relative_to(output) or output.is_relative_to(source):
        raise ValueError('Asset staging requires a source and a separate generated output directory')
    files = []
    for path in source.rglob('*'):
        if path.is_symlink():
            raise ValueError('Asset symlinks are not supported')
        if path.is_file():
            files.append(path)
    if output.exists() and any(path.is_symlink() for path in output.rglob('*')):
        raise ValueError('Generated asset symlinks are not supported')
    output.mkdir(parents=True, exist_ok=True)
    expected = set()
    for path in files:
        destination = output / path.relative_to(source)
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
    args = parser.parse_args()
    stage_assets(args.source, args.output)
    print('Deterministic assets staged.')
