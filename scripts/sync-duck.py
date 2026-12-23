"""Refresh public companion assets without copying the local proxy or private config."""
from pathlib import Path
import shutil

repo = Path(__file__).resolve().parents[1]
source = repo.parent / 'app-design/companion-duck'
target = repo / 'app/src/main/assets/web/app-design/companion-duck'
updated = 0
if source.is_dir() and (repo.parent / '一键提交发布.bat').is_file() and (source.parent / 'student-pages.js').is_file():
    for path in source.rglob('*'):
        character_asset = path.relative_to(source).as_posix() in ('characters/girl/girl1_rig.glb', 'characters/girl/girl1_walk.glb', 'characters/girl/girl1_face.glb')
        if not path.is_file() or (path.suffix not in ('.html', '.css', '.js', '.svg', '.txt') and path.name not in ('launcher.png', 'launcher-girl.png', 'LICENSE') and not character_asset) or any(p in ('tests', '__pycache__') for p in path.parts):
            continue
        output = target / path.relative_to(source)
        if not output.is_file() or output.read_bytes() != path.read_bytes():
            output.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, output)
            updated += 1
    # Keep the shared launcher in sync without overwriting newer packaged courses.
    for name in ('course-duck.js', 'course-duck.css'):
        path = source.parent / name
        output = target.parent / name
        if path.is_file() and (not output.is_file() or output.read_bytes() != path.read_bytes()):
            shutil.copyfile(path, output)
            updated += 1
print(f'Public duck assets refreshed: {updated} files. Private configuration excluded.')
