"""Initialize a concept lesson or run a logged EduLab build stage."""
import argparse
from datetime import datetime
import json
import os
import re
from pathlib import Path
import shutil
import subprocess
import sys

SKILL = Path(__file__).resolve().parents[1]
WORKSPACE = SKILL.parents[2]
STAGES = ('init', 'check', 'preview', 'audio', 'asr', 'motion', 'stills', 'video')


def resolve_project(value):
    project = (WORKSPACE / value).resolve()
    if not project.is_relative_to(WORKSPACE) or project == WORKSPACE:
        raise ValueError('Project must be a subdirectory of this workspace.')
    return project


def init_concept(project):
    """Use the Chinese lesson player, keeping the solution runtime separate."""
    target = project / 'concept'
    runtime = SKILL / 'assets/runtime'
    shutil.copytree(SKILL / 'assets/concept', target, ignore=shutil.ignore_patterns('__pycache__', '*.pyc'))
    shutil.copytree(runtime / 'fonts', target / 'fonts')
    for name in ('phys.js', 'pron.py', 'render.mjs'):
        shutil.copy2(runtime / name, target / name)
    # The version directory identifies this lesson even after the files are moved.
    key = 'physics:end:' + project.relative_to(WORKSPACE).as_posix()
    quiz = target / 'quiz.js'
    source = quiz.read_text(encoding='utf-8')
    quiz.write_text(source.replace('"__EXAM_STORAGE_KEY__"', json.dumps(key)), encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stage', choices=STAGES)
    parser.add_argument('--project', required=True)
    parser.add_argument('--with-solution', action='store_true', help='Also create a separate solution project.')
    parser.add_argument('--lecture-only', action='store_true', help='No exam when the four reviewed questions are pending.')
    parser.add_argument('--engine', choices=('edge', 'glm'), default='edge')
    parser.add_argument('--voice', help='Override the selected engine voice.')
    parser.add_argument('--speed', type=float, default=0.95)
    args = parser.parse_args()
    project = resolve_project(args.project)
    if args.stage == 'init':
        if project.exists():
            raise ValueError('Destination already exists; initialization never overwrites work.')
        project.mkdir(parents=True)
        init_concept(project)
        if args.with_solution:
            shutil.copytree(SKILL / 'assets/runtime', project / 'solution', ignore=shutil.ignore_patterns('__pycache__', '*.pyc'))
        if args.lecture_only:
            entry = project / 'concept/index.html'
            html = entry.read_text(encoding='utf-8')
            html = re.sub(r'<button id="examEntry".*?</button>', '', html, flags=re.S)
            html = re.sub(r'<section id="exam".*?</section>|<link rel="stylesheet" href="quiz.css">', '', html)
            html = re.sub(r'<script src="recall-voice.js".*?<script src="player.js"', '<script src="player.js"', html, flags=re.S)
            entry.write_text(html, encoding='utf-8')
        for name in ('LICENSE.edulab', 'NOTICE'):
            shutil.copy2(SKILL / name, project / name)
        print(f'Initialized runtime only: {project}')
        print('Author episode.json, script.json, storyboard.md and anim.js in concept/. Run poster.py on concept/ after audio.')
        if args.lecture_only:
            print('Lecture only. Record the missing daily set and diagnosis in the production ledger.')
            return 0
        print('Set the concept/index.html title. Export the daily quiz with node .nmai/skills/physics-concept-video/scripts/daily-quiz.mjs --lesson <unitId> <nodeId> <version> <sceneIndices>.')
        print('Prepare lesson.json, atoms.json, bank.json and diagnosis.json in production/ per references/teaching.md.')
        print('After audio, run node .nmai/skills/physics-concept-video/scripts/diagnosis.mjs <lesson-directory>.')
        return 0

    required = ('episode.json', 'script.json', 'anim.js', 'build_audio.py', 'render.mjs')
    missing = [name for name in required if not (project / name).is_file()]
    if missing:
        raise ValueError('Missing authored/runtime files: ' + ', '.join(missing))
    env = os.environ.copy()
    env['PYTHONUTF8'] = '1'
    env['TTS_ENGINE'] = args.engine
    if args.engine == 'edge':
        env['EDGE_VOICE'] = args.voice or 'zh-CN-YunxiNeural'
    elif args.voice:
        env['GLM_VOICE'] = args.voice
    if not 0.5 <= args.speed <= 2:
        raise ValueError('Speed must be between 0.5 and 2.')
    env['GLM_SPEED'] = str(args.speed)
    ffmpeg = env.get('FFMPEG') or shutil.which('ffmpeg')
    if not ffmpeg:
        try:
            import imageio_ffmpeg
            ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
        except ImportError:
            pass
    if not ffmpeg or not Path(ffmpeg).is_file():
        raise ValueError('FFmpeg missing: provide FFMPEG or install FFmpeg into PATH.')
    env['FFMPEG'] = str(ffmpeg)
    if args.stage in ('motion', 'stills', 'video'):
        playwright = Path(env.get('EDULAB_PLAYWRIGHT') or WORKSPACE / '.nmai/skills/edu-math-video/lesson/node_modules/playwright')
        if not (playwright / 'package.json').is_file():
            raise ValueError('Shared Playwright missing; set EDULAB_PLAYWRIGHT to the installed package directory.')
        env['EDULAB_PLAYWRIGHT'] = str(playwright.resolve())
        node = shutil.which('node')
        if not node:
            raise ValueError('Node.js is not on PATH.')
        command = [node, str(project / 'render.mjs'), args.stage]
        if args.stage == 'stills':
            command.append('auto')
    else:
        command = [sys.executable, '-P', str(project / 'build_audio.py')]
        if args.stage != 'audio':
            command.append('--' + args.stage)
    logs = WORKSPACE / '.nmai/tmp/physics-concept-video'
    logs.mkdir(parents=True, exist_ok=True)
    log = logs / f'{datetime.now():%Y%m%d-%H%M%S-%f}-{args.stage}.log'
    with log.open('wb') as output:
        result = subprocess.run(command, cwd=WORKSPACE, env=env, stdout=output, stderr=subprocess.STDOUT)
    if result.returncode == 0 and args.stage in ('preview', 'audio'):
        timeline = project / 'build/timeline.json'
        (project / 'build/timeline.js').write_text('window.TIMELINE=' + timeline.read_text(encoding='utf-8') + ';', encoding='utf-8')
    print(f'{args.stage}: exit {result.returncode}; full log: {log}')
    return result.returncode


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (OSError, ValueError) as error:
        print(f'ERROR: {error}', file=sys.stderr)
        raise SystemExit(1)
