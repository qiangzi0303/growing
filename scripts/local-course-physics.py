"""Index only classroom-ready physics concept files for the shared local preview."""
import hashlib
import json
import re


def index(repo, project):
    physics=project/'物理'
    here=physics/'整册制作/苏科版八下2025'
    media=physics/'知识点视频'
    if not media.resolve().is_relative_to(project) or not here.resolve().is_relative_to(project):
        return {}, {}
    catalog={}
    paths={}
    # 八上使用独立打包的概念课件。只开放目录中版本匹配的播放器，不挂载题解或制作目录。
    upper_file=repo/'learning-ui/src/physics-media-catalog.json'
    upper=json.loads(upper_file.read_text(encoding='utf8')) if upper_file.is_file() else {}
    for key,record in upper.items():
        unit=record['unitId']
        if not re.fullmatch('physics-8a-0[1-5]',unit) or not re.fullmatch('phy-[a-z0-9-]+',key):continue
        folder=media/unit/key/'v1'/'packaged'
        player=folder/'concept.html'
        info=folder/'manifest.json'
        if not all(f.is_file() and f.resolve().is_relative_to(media.resolve()) for f in (player,info)):continue
        try:
            manifest=json.loads(info.read_text(encoding='utf8'))
            if (manifest['unitId'],manifest['nodeId'],manifest['question']['id'])!=(unit,key,record['questionId']):continue
            digest=manifest['concept']['sha256']
            if not re.fullmatch('[a-f0-9]{64}',digest) or player.stat().st_size!=manifest['concept']['sizeBytes']:continue
        except (OSError, ValueError, KeyError, TypeError):
            continue
        url=f'/p8a/{unit}/{key}/{digest}/concept.html'
        paths[url]=player
        catalog[key]={'unitId':unit,'packageHash':digest,'contentHash':record['contentHash']}
    for name,filename in [('paper','第十章综合练习卷.pdf'),('answers','第十章综合练习参考答案.pdf')]:
        target=here/filename
        if target.is_file() and target.resolve().parent==here:
            paths['/p8b/10/'+name+'.pdf']=target
    for entry in sorted(media.glob('physics-8b-??/phy-*/local-????????/production/lesson.json')):
        if not entry.resolve().is_relative_to(media.resolve()):continue
        try:
            lesson=json.loads(entry.read_text(encoding='utf8'))
        except (OSError, ValueError):
            continue
        if not isinstance(lesson,dict) or not isinstance(lesson.get('nodeId'),str):continue
        folder=entry.parent.parent
        key=lesson['nodeId']
        if not re.fullmatch('phy-[a-z-]+',key) or folder.parent.name!=key:continue
        if not re.fullmatch(r'local-\d{8}',folder.name) or lesson.get('unitId')!=folder.parents[1].name:continue
        p=folder/'concept'
        required=['index.html','engine.js','anim.js','player.js','intro.webp','build/mix.wav','build/timeline.js']
        if lesson.get('mode')!='lecture-only':required.append('diagnosis-map.js')
        files={}
        for pattern in ['index.html','intro.webp','*.js','*.css','daily-*.png','daily-*.jpg','daily-*.jpeg','daily-*.webp','build/mix.wav','build/timeline.js','fonts/*.ttf','fonts/*.woff2']:
            for f in p.glob(pattern):
                if f.resolve().is_relative_to(media.resolve()) and f.is_file():files[f.relative_to(p).as_posix()]=f
        if not all(name in files and files[name].stat().st_size for name in required):continue
        # 只登记最新完整版本，历史配套题及解题视频不进课堂。
        prefix='/p8b/'+key+'/concept/'
        if key in catalog:
            for url in list(paths):
                if url.startswith(prefix):del paths[url]
        paths.update({prefix+name:f for name,f in files.items()})
        version=hashlib.sha256()
        for name,f in sorted(files.items()):
            stat=f.stat()
            version.update(f'{name}:{stat.st_size}:{stat.st_mtime_ns}\n'.encode())
        prefix+=version.hexdigest()[:16]+'/'
        paths.update({prefix+name:f for name,f in files.items()})
        catalog[key]={'concept':prefix+'index.html'}
    return catalog, paths
