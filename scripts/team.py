"""Local development helpers. No remote writes or release actions."""
import argparse
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

REPO = Path(__file__).resolve().parents[1]
SHARED = REPO / 'workspace/skills'
SECRET = re.compile(rb'sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')


def git(*args):
    return subprocess.check_output(['git', '-C', str(REPO), *args])


def skills():
    folders = sorted(p for p in SHARED.iterdir() if p.is_dir())
    if not folders:
        raise SystemExit('缺少 workspace/skills')
    for folder in folders:
        if not folder.resolve().is_relative_to(SHARED.resolve()) or not any(
                p.is_file() and p.name.lower() == 'skill.md' for p in folder.iterdir()):
            raise SystemExit(f'技能目录异常或缺少入口 {folder.name}')
    return folders


def link_skills():
    target = REPO / '.nmai/skills'
    if not target.resolve().is_relative_to(REPO):
        raise SystemExit('本地技能目录位于仓库外，请检查已有链接')
    pending = []
    for folder in skills():
        link = target / folder.name
        if os.path.lexists(link):
            if link.resolve() != folder.resolve():
                raise SystemExit(f'保留同名本地技能，请先人工比对 {link}')
        else:
            pending.append((link, folder))
    target.mkdir(parents=True, exist_ok=True)
    for link, folder in pending:
        if os.name == 'nt':
            subprocess.run(['cmd.exe', '/d', '/c', 'mklink', '/J', str(link), str(folder)], check=True)
        else:
            link.symlink_to(folder, target_is_directory=True)
    print(f'新增技能链接 {len(pending)} 个。请在 NumaAI 重新加载当前项目技能。')


def install(console):
    for name in ('learning-ui', 'cloudflare'):
        folder = REPO / name
        modules = folder / 'node_modules'
        if os.path.lexists(modules):
            print(f'{name} 已有依赖，保留原目录。如锁文件变化，请在该目录手动运行 npm ci。')
            continue
        subprocess.run([shutil.which('npm.cmd' if os.name == 'nt' else 'npm') or 'npm',
                        'ci', '--no-audit', '--no-fund'], cwd=folder, check=True)
    if console:
        subprocess.run([shutil.which('pnpm.cmd' if os.name == 'nt' else 'pnpm') or 'pnpm',
                        'install', '--frozen-lockfile'], cwd=REPO / 'console-web', check=True)
    link_skills()


def check():
    if Path(git('rev-parse', '--show-toplevel').decode().strip()).resolve() != REPO:
        raise SystemExit('Git 根目录不匹配')
    if git('ls-files', '-u'):
        raise SystemExit('请先解决合并冲突')
    for name in ('data/jiangnanhui-20261222-physics8b/reviewed-sources.json',
                 'learning-ui/package-lock.json', 'cloudflare/package-lock.json',
                 'app/src/main/assets/web/app-design/student-pages.js', 'AGENTS.md', 'UI-SKILLS.md'):
        if not (REPO / name).is_file():
            raise SystemExit(f'缺少 {name}')
    staged = git('diff', '--cached', '--no-renames', '--name-only', '-z').decode().split('\0')[:-1]
    changed = git('diff', '--cached', '--no-renames', '--diff-filter=ACMT', '--name-only', '-z').decode()
    for name in filter(None, changed.split('\0')):
        p = Path(name.lower())
        if (set(p.parts) & {'.nmai', 'node_modules', 'private', '.wrangler', '__pycache__'}
                or p.name.startswith(('.env', '.dev.vars'))
                or p.name in {'signing.json', 'local.properties', 'keystore.properties'}
                or p.suffix in {'.jks', '.key', '.pem', '.pfx', '.p12', '.keystore', '.sqlite', '.db'}
                or SECRET.search(git('show', ':' + name))):
            raise SystemExit(f'暂存区疑似包含私有数据或凭据，请检查 {name}')
    other = git('ls-files', '--others', '--exclude-standard', '-z').count(b'\0')
    print(f'共享技能 {len(skills())} 个，已暂存 {len(staged)} 项，未跟踪 {other} 项。')
    if other:
        print('请用 git status -uall 核对遗漏文件，尤其是新题库和技能资源。')
    return staged


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['init', 'skills', 'check', 'pull', 'commit'])
    parser.add_argument('--console', action='store_true')
    args = parser.parse_args()
    if args.action == 'init':
        install(args.console)
    elif args.action == 'skills':
        link_skills()
    elif args.action == 'pull':
        if git('status', '--porcelain'):
            raise SystemExit('工作区有改动，请先处理后再拉取。')
        subprocess.run(['git', '-C', str(REPO), 'pull', '--ff-only'], check=True)
        link_skills()
    elif args.action == 'commit':
        staged = check()
        if not staged:
            raise SystemExit('请先用 git add 暂存本次要提交的文件。')
        print('\n'.join(staged))
        message = input('仅本地提交以上文件。输入提交说明，留空取消 > ').strip()
        if message:
            subprocess.run(['git', '-C', str(REPO), 'commit', '-m', message], check=True)
    else:
        check()


if __name__ == '__main__':
    try:
        main()
    except (OSError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
