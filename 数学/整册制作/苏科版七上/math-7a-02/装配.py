from pathlib import Path
import sys
import json,base64
here=Path(__file__).parent
controls=Path('learning-ui/src/math-whiteboard-controls.html').read_text(encoding='utf8')
template=(here/'讲解模板.html').read_text(encoding='utf8')
for unit in json.loads((here/'课程.json').read_text(encoding='utf8')):
    if sys.argv[1:] and unit['id'] not in sys.argv[1:]:continue
    work=Path('.nmai/tmp/signed7-dec30')/unit['id']
    data=json.loads((work/'timing.json').read_text())
    data['meta']=dict(knowledgeId=unit['id'],version='20261230-1',clip=unit['clip'],title=unit['title'],section=unit['section'])
    data['scenes']=[]
    for at,title,*_ in data['beats']:
        if not data['scenes'] or data['scenes'][-1]['title']!=title:
            data['scenes'].append(dict(at=at,title=title))
    out=Path('数学/知识点视频/math-7a-02')/unit['id']
    out.mkdir(parents=True,exist_ok=True)
    page=template.replace('__TITLE__',unit['title']).replace('__DATA__',json.dumps(data,ensure_ascii=False)).replace('__SOUND__',base64.b64encode((work/'audio.mp3').read_bytes()).decode()).replace('__CONTROLS__',controls)
    (out/'lesson.html').write_text(page,encoding='utf8')
    (out/'timeline.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
    print(unit['id'],round(data['duration'],1))
