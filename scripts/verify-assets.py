from pathlib import Path
import re

root=Path(__file__).resolve().parents[1]
web=root/'app/src/main/assets/web'
if any(p.is_file() for folder in web.rglob('*-source-documents') for p in folder.rglob('*')):
    raise SystemExit('Original paper documents must remain in the local download archive, outside app assets.')
launcher=(web/'app-design/course-duck.js').read_text(encoding='utf-8')
companion=(web/'app-design/companion-duck/index.html').read_text(encoding='utf-8')
if 'launcher.png' not in launcher or any(value in launcher for value in ('launcher-girl.png','girl-avatar.html','character=shared')):
    raise SystemExit('Companion must use the duck launcher without a girl preview iframe.')
if './duck.js?' not in companion or any(value in companion for value in ('girl-view.js','girl-mode','vendor/girl/')):
    raise SystemExit('Companion page must load the duck renderer and matching Three.js dependency.')
for name in ['course-duck.js','companion-duck/index.html','companion-duck/bootstrap.js','companion-duck/duck.js','companion-duck/classroom.js','companion-duck/realtime-client.js','companion-duck/lesson-session.js']:
    if not (web/'app-design'/name).is_file():raise SystemExit('Missing duck classroom asset: '+name)
for name in ['girl-avatar.html','girl-view.js','girl-renderer.js','girl.css','launcher-girl.png','vendor/girl/build/three.module.js','vendor/girl/build/three.core.js','vendor/girl/addons/loaders/GLTFLoader.js','vendor/girl/LICENSE','characters/girl/girl1_face.glb','characters/girl/girl1_walk.glb']:
    path=web/'app-design/companion-duck'/name
    if not path.is_file():raise SystemExit('Missing girl companion asset: '+name)
    if path.suffix=='.glb':
        import struct
        data=path.read_bytes()
        if len(data)<12 or data[:4]!=b'glTF' or struct.unpack_from('<I',data,8)[0]!=len(data):raise SystemExit('Invalid packaged GLB: '+name)
for name in ['server.py','duck-realtime.json']:
    if list((web/'app-design/companion-duck').rglob(name)):raise SystemExit('Private duck runtime must not be packaged: '+name)
for name in ['geometry-models.html','geometry-models.css','geometry-models.js','geometry-models-data.js','geometry-models-more.js','geometry-models-advanced.js']+['geometry-source-'+str(page)+'.webp' for page in range(1,9)]:
    if not (web/'app-design'/name).is_file():raise SystemExit('Missing geometry model asset: '+name)
for name in ['math-wrong-question-links.js','math-wrong-review.js']:
    if not (web/'app-design'/name).is_file():raise SystemExit('Missing unit wrong-question review asset: '+name)
for name in ['math-exam-midterm.html','math-exam-midterm-graph.html','math-exam-midterm-graph.js','math-exam-practice.html','math-exam-practice.css','math-exam-practice-data.js','math-exam-practice-links.js','math-exam-practice.js']:
    if not (web/'app-design'/name).is_file():raise SystemExit('Missing My papers asset: '+name)
if not (web/'app-design/english-visual-atlas.svg').is_file():raise SystemExit('Missing English SVG vocabulary atlas')
if not (web/'app-design/english-motion.js').is_file():raise SystemExit('Missing articulated English motion model')
if not (web/'app-design/english-motion-NOTICE.txt').is_file():raise SystemExit('Missing Xiaohei character attribution and license')
for name in ['english-visual-quiz.html','english-visual-quiz.js']:
    if not (web/'app-design'/name).is_file():raise SystemExit('Missing English visual quiz asset: '+name)
for name in ['math-format.js','math-format.css','vendor/katex/katex.min.js','vendor/katex/katex.min.css','vendor/katex/LICENSE.txt']:
    if not (web/'cloud'/name).is_file():raise SystemExit('Missing offline math typesetting asset: '+name)
if not (web/'app-design/math-wrong-questions-transcribed.js').is_file():raise SystemExit('Missing standard math question transcriptions')
for name in ['math-explore-lab.html','math-lab.css','math-lab-models.js','math-lab.js','triangle-centers.html','triangle-centers.css']:
    if not (web/'app-design'/name).is_file():raise SystemExit('Missing Math interactive asset: '+name)
for name in ['unit-summary.html','unit-summary.css','unit-summary-core.js','unit-summary.js','unit-summary-legacy.js']:
    if not (web/'app-design'/name).is_file():raise SystemExit('Missing unit summary asset: '+name)
for name in ['english-course.html','english-course.css','english-course.js','english-vocabulary.js','english-lessons.js','english-engine.js','word-mastery-rules.js','word-mastery.js','word-mastery.css','english-visual-lab.html','english-visual-lab.css','english-visual-lab.js','english-visual-data.js']:
    if not (web/'app-design'/name).is_file():raise SystemExit('Missing English learning asset: '+name)
for name in ['physics-course.html','physics-knowledge.html','physics-sound-lab.html','physics-explore-lab.html','physics-course.css','physics-builder.js','physics-data.js','physics-figures.js']+['physics-'+chapter+'.js' for chapter in ['sound','light','lenses','thermal','motion']]:
    if not (web/'app-design'/name).is_file():raise SystemExit('Missing Physics learning asset: '+name)
for name in ['app-design/index.html','app-design/home.css','app-design/units.html','app-design/study.html','app-design/knowledge.html','app-design/panorama.js','app-design/math-data.js','app-design/math-course.html','app-design/reward-engine.js','app-design/unit-rewards.js','word-ops-unit3/index.html']:
    path=web/name
    if not path.is_file():raise SystemExit('Missing required learning asset: '+name)
for path in web.rglob('*'):
    if path.is_file() and path.suffix in ('.html','.js','.css'):
        text=path.read_text(encoding='utf-8')
        if re.search(r'(?<![a-zA-Z0-9_-])sk-[a-zA-Z0-9_-]{12,}',text):raise SystemExit('Embedded API credential detected; publishing blocked.')
        if path.suffix=='.html':
            from urllib.parse import urlsplit,unquote
            for link in re.findall(r'<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"',text):
                url=urlsplit(link)
                if not url.scheme and url.path and not url.path.startswith('/'):
                    resolved=(path.parent/unquote(url.path)).resolve()
                    if not resolved.is_relative_to(web.resolve()) or not resolved.is_file():raise SystemExit('Missing local web dependency in '+path.name)
for pattern in ['*.jks','*.keystore','signing.json']:
    if list(root.glob('**/'+pattern)):raise SystemExit('Private signing material must not be in this repository.')
print('Offline learning assets present; no embedded API credentials or signing files.')
