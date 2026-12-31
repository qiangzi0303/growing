"""从项目根运行。仅恢复归档路径，已有文件不同则停止。"""
import argparse
import hashlib
import json
import re
import subprocess
import zipfile
from pathlib import Path, PurePosixPath

root = Path.cwd().resolve()
index = json.loads((root / '整册制作/视频归档.json').read_text('utf8'))
bucket = 'growing-resource-files'
if index['bucket'] != bucket or index['schema'] != 1:
    raise ValueError('归档版本或存储桶不匹配')


def save(path, content):
    if not path.resolve().is_relative_to(root):
        raise ValueError(path)
    if path.exists():
        if path.read_bytes() != content:
            raise FileExistsError(f'本地内容不同，保留原文件：{path}')
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('xb') as out:
        out.write(content)


def restore(row, cache, offline):
    unit, sha = row['unit'], row['sha256']
    if not re.fullmatch(r'(math-[79][ab]|physics-[89][ab])-\d{2}', unit):
        raise ValueError(unit)
    if not re.fullmatch('[0-9a-f]{64}', sha) or row['key'] != f'course-archive/20261231/{unit}/{sha}.zip':
        raise ValueError(unit)
    file = cache / (unit + '.zip')
    if not file.exists() and not offline:
        subprocess.run(['node', 'cloudflare/node_modules/wrangler/bin/wrangler.js',
                        'r2', 'object', 'get', bucket + '/' + row['key'], '--remote',
                        '--config', 'cloudflare/wrangler.jsonc', '--file', str(file)], check=True)
    if file.stat().st_size != row['size'] or hashlib.sha256(file.read_bytes()).hexdigest() != sha:
        raise ValueError(f'压缩包校验失败：{unit}')
    nodes = set(row['nodes'])
    local = PurePosixPath('整册制作/本地课堂/七上')
    with zipfile.ZipFile(file) as z:
        for name in z.namelist():
            path = PurePosixPath(name)
            if path.is_absolute() or '..' in path.parts or ':' in name or '\\' in name:
                raise ValueError(name)
            if unit.startswith('math-'):
                if path.parent == local / 'seven-lessons' and path.stem in nodes and path.suffix == '.html':
                    pass
                elif not (path.parent.parent == PurePosixPath('数学/知识点视频') / unit
                          and path.parent.name in nodes and path.name in ('lesson.html', 'timeline.json')):
                    raise ValueError(name)
                save(root / path, z.read(name))
            else:
                lower = unit.startswith('physics-8b')
                rel = path.relative_to(local / ('physics-8b' if lower else 'physics-9'))
                node = rel.parts[0]
                if node not in nodes:
                    raise ValueError(name)
                version = 'local-20261230' if lower else 'local-20261231'
                save(root / '物理/知识点视频' / unit / node / version / 'concept' / Path(*rel.parts[1:]), z.read(name))
    print(unit, len(nodes))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--offline', action='store_true', help='使用已下载的章压缩包')
    parser.add_argument('--cache', default='.nmai/tmp/course-archive')
    args = parser.parse_args()
    cache = Path(args.cache).resolve()
    if not cache.is_relative_to(root):
        raise ValueError('缓存须在项目内')
    cache.mkdir(exist_ok=True, parents=True)
    for item in index['archives']:
        restore(item, cache, args.offline)
