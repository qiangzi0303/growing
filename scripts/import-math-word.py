"""Local, read-only extraction of the two authorized Word source collections.

DOCX equations are read as MathML or rendered from their embedded WMF previews.
No OCR, upload, or modification of the original documents is performed.
The old DOC must first be converted by Word to .nmai/tmp/math-word/11.docx.
Output is an inspection candidate set, not an automatically approved question bank.
"""
from pathlib import Path
from io import BytesIO
import hashlib,html,json,re,zipfile,sys,types,contextlib,io
import xml.etree.ElementTree as E
from PIL import Image
from bs4 import BeautifulSoup, NavigableString

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'.nmai/tmp/math-word'
ASSETS=OUT/'assets'
NS={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main','m':'http://schemas.openxmlformats.org/officeDocument/2006/math','a':'http://schemas.openxmlformats.org/drawingml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships','v':'urn:schemas-microsoft-com:vml'}
tag=lambda e:e.tag.split('}')[-1]
MTEF=None
reader=ROOT/'.nmai/tmp/mtef-reader'
if reader.exists():
    package=types.ModuleType('mtef_reader');package.__path__=[str(reader)];sys.modules['mtef_reader']=package
    from mtef_reader.mtef import MTEF

def latex(e):
    k=tag(e);get=lambda key:next((c for c in e if tag(c)==key),None)
    val=lambda key:latex(get(key)) if get(key) is not None else ''
    if k.endswith('Pr'):return ''
    if k=='t':return (e.text or '').replace('−','-').replace('×',r'\times ').replace('÷',r'\div ').replace('≤',r'\le ').replace('≥',r'\ge ').replace('≠',r'\ne ').replace('∞',r'\infty ').replace('∠',r'\angle ').replace('△',r'\triangle ')
    if k=='f':return r'\frac{'+val('num')+'}{'+val('den')+'}'
    if k=='rad':return r'\sqrt'+('['+val('deg')+']' if val('deg') else '')+'{'+val('e')+'}'
    if k in ['sSup','sSub','sSubSup']:return '{'+val('e')+'}'+('_{'+val('sub')+'}' if k!='sSup' else '')+('^{'+val('sup')+'}' if k!='sSub' else '')
    if k=='d':
        props=get('dPr');v={tag(c):c.get('{'+NS['m']+'}val') for c in props} if props is not None else {}
        esc=lambda c:'\\'+c if c in ['{','}'] else c or '.'
        return r'\left'+esc(v.get('begChr','('))+''.join(latex(c) for c in e if tag(c)=='e')+r'\right'+esc(v.get('endChr',')'))
    if k=='eqArr':return r'\begin{aligned}'+r'\\'.join(latex(c) for c in e if tag(c)=='e')+r'\end{aligned}'
    if k=='bar':return r'\overline{'+val('e')+'}'
    if k=='acc':return r'\widehat{'+val('e')+'}'
    return ''.join(latex(c) for c in e)

def math(e):
    kind=tag(e)
    get=lambda k:next((c for c in e if tag(c)==k),None)
    val=lambda k:math(get(k)) if get(k) is not None else '<mrow/>'
    if kind.endswith('Pr'):return ''
    if kind=='t':return '<mtext>'+html.escape(e.text or '')+'</mtext>'
    if kind=='f':return '<mfrac>'+val('num')+val('den')+'</mfrac>'
    if kind=='rad':
        degree=get('deg')
        return '<msqrt>'+val('e')+'</msqrt>' if degree is None or not ''.join(degree.itertext()).strip() else '<mroot>'+val('e')+val('deg')+'</mroot>'
    if kind in ['sSup','sSub','sSubSup']:
        name={'sSup':'msup','sSub':'msub','sSubSup':'msubsup'}[kind]
        return '<'+name+'>'+val('e')+(val('sub') if kind!='sSup' else '')+(val('sup') if kind!='sSub' else '')+'</'+name+'>'
    if kind=='d':
        props=get('dPr');vals={tag(c):c.get('{'+NS['m']+'}val') for c in props} if props is not None else {}
        return '<mrow><mo>'+html.escape(vals.get('begChr','('))+'</mo>'+''.join(math(c) for c in e if tag(c)=='e')+'<mo>'+html.escape(vals.get('endChr',')'))+'</mo></mrow>'
    if kind=='eqArr':return '<mtable>'+''.join('<mtr><mtd>'+math(c)+'</mtd></mtr>' for c in e if tag(c)=='e')+'</mtable>'
    if kind=='bar':return '<mover>'+val('e')+'<mo>¯</mo></mover>'
    if kind=='acc':
        props=get('accPr');mark='^'
        if props is not None:
            for c in props:
                if tag(c)=='chr':mark=c.get('{'+NS['m']+'}val','^')
        return '<mover>'+val('e')+'<mo>'+html.escape(mark)+'</mo></mover>'
    return '<mrow>'+''.join(math(c) for c in e)+'</mrow>'

def document(path):
    with zipfile.ZipFile(path) as z:
        rels={r.get('Id'):r.get('Target') for r in E.fromstring(z.read('word/_rels/document.xml.rels'))}
        def img(rid,element):
            target=rels.get(rid,'')
            if not target.startswith('media/'):return ''
            raw=z.read('word/'+target)
            im=Image.open(BytesIO(raw))
            if im.format in ['WMF','EMF']:im.load(dpi=192)
            im=im.convert('RGBA')
            digest=hashlib.sha256(im.tobytes()+str(im.size).encode()).hexdigest()[:20]
            dest=ASSETS/(digest+'.png')
            if not dest.exists():im.save(dest)
            # Word's preview is stored at 96 dpi; use the original display size.
            w,h=im.size
            if target.lower().endswith(('.wmf','.emf')):w/=2;h/=2
            style=element.get('style','')
            wm=re.search(r'width:([\d.]+)pt',style);hm=re.search(r'height:([\d.]+)pt',style)
            if wm and hm:w=float(wm[1])*96/72;h=float(hm[1])*96/72
            extent=element.find('.//{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}extent')
            if extent is not None:w=int(extent.get('cx'))/9525;h=int(extent.get('cy'))/9525
            return f'<img src="assets/{digest}.png" width="{round(w,2)}" height="{round(h,2)}" alt="题目公式或图形">'
        def render(e):
            k=tag(e)
            if k=='oMath':return html.escape(r'\('+latex(e)+r'\)')
            if k=='t':return html.escape(e.text or '')
            if k=='sym':
                value=int(e.get('{'+NS['w']+'}char','0'),16)
                return html.escape({0xF02D:'−',0xF0B3:'≥',0xF0A3:'≤',0xF0B9:'≠',0xF0D7:'×',0xF0B8:'÷',0xF0B0:'°'}.get(value,chr(value)))
            if k in ['pPr','rPr','instrText','del','bookmarkStart','bookmarkEnd']:return ''
            if k=='tab':return '　'
            if k=='br':return '<br>'
            if k in ['pict','object','drawing']:
                ole=next((c for c in e.iter() if tag(c)=='OLEObject'),None)
                if ole is not None and MTEF:
                    target=rels.get(ole.get('{'+NS['r']+'}id'),'')
                    if target.startswith('embeddings/'):
                        with contextlib.redirect_stdout(io.StringIO()):
                            parsed,error=MTEF.OpenBytes(z.read('word/'+target))
                            formula=parsed.Translate() if parsed and not error else None
                        if formula:
                            formula=formula.strip().strip('$').strip().replace(r'\sqrt[]',r'\sqrt')
                            return html.escape(r'\('+formula+r'\)')
                        return '<span data-unresolved="'+html.escape(target)+'">[待核对公式]</span>'
                images=[]
                for c in e.iter():
                    if tag(c)=='imagedata':images.append(img(c.get('{'+NS['r']+'}id'),next((a for a in e.iter() if tag(a)=='shape'),e)))
                    if tag(c)=='blip':images.append(img(c.get('{'+NS['r']+'}embed'),e))
                return ''.join(images)
            content=''.join(render(c) for c in e)
            if k=='r':
                align=e.find('w:rPr/w:vertAlign',NS)
                if align is not None:
                    a=align.get('{'+NS['w']+'}val');name='sup' if a=='superscript' else 'sub' if a=='subscript' else 'span'
                    content='<'+name+'>'+content+'</'+name+'>'
            return content
        root=E.fromstring(z.read('word/document.xml'))
        return ['<p>'+render(p)+'</p>' for p in root.findall('.//w:body//w:p',NS)]

def prefix_remove(markup,pattern):
    soup=BeautifulSoup(markup,'html.parser');plain=soup.get_text();match=re.match(pattern,plain)
    if not match:return markup,''
    left=match.end()
    for node in list(soup.find_all(string=True)):
        if not left:break
        text=str(node);count=min(len(text),left);node.replace_with(text[count:]);left-=count
    return str(soup),match[0]

def main():
    OUT.mkdir(exist_ok=True,parents=True);ASSETS.mkdir(exist_ok=True)
    files=sorted(p for folder in ['平面直角坐标系','二次根式'] for p in (ROOT/'数学'/folder).rglob('*.doc*') if not p.name.startswith('~$'))
    candidates=[];inventory=[]
    for i,path in enumerate(files):
        did=f'{i+1:02d}';actual=OUT/'11.docx' if path.suffix=='.doc' else path
        try:ps=document(actual)
        except Exception as e:
            inventory.append({'id':did,'file':str(path.relative_to(ROOT)),'error':str(e)});print(did,'ERROR',str(e));continue
        (OUT/(did+'-paragraphs.json')).write_text(json.dumps(ps,ensure_ascii=False),encoding='utf8')
        groups=[];current=None;section='';answer_section=False;occurrences={}
        for pi,p in enumerate(ps):
            text=BeautifulSoup(p,'html.parser').get_text().strip()
            if re.match(r'^(参考答案|答案解析|试题解析|答案与解析)',text):
                if current:groups.append(current);current=None
                answer_section=True;continue
            match=re.match(r'^(\d{1,3})\s*[．.、]|^(【(?:例|变式)[^】]+】)',text)
            if match:
                if current:groups.append(current)
                number=match[1] or match[2];occurrences[number]=occurrences.get(number,0)+1
                current={'id':did+'-'+str(number)+'-'+str(occurrences[number]),'document':path.relative_to(ROOT).as_posix(),'docId':did,'number':number,'section':section,'paragraph':pi,'answerSection':answer_section,'html':[p]}
            elif re.match(r'^(?:[一二三四五六七八九十][．、]|【(?:考点|题型|易错点|典型例题|课前热身|巩固提升|知识梳理)|知识点[．.])',text):
                if current:groups.append(current);current=None
                section=text
            elif current:current['html'].append(p)
        if current:groups.append(current)
        # Explicit solutions are authoritative. For repeated full-question solutions,
        # match the normalized question opening, not a reused printed number.
        answers=[g for g in groups if g['answerSection'] or any(x in ''.join(g['html']) for x in ['【解答】','【详解】','【答案】'])]
        questions=[g for g in groups if g not in answers]
        for q in questions:
            first=q['html'][0]
            body,number=prefix_remove(first,r'^\s*(?:\d{1,3}\s*[．.、]|【(?:例|变式)[^】]+】)\s*')
            body,points=prefix_remove(body,r'^\s*[（(]\d+分[）)]\s*')
            body,source=prefix_remove(body,r'^\s*[（(](?:\d{2,4}[^）)]*(?:·|年|考|练)[^）)]*)[）)]\s*')
            q['html'][0]=body;q['sourceNote']=source.strip()
            opening=re.sub(r'\s+','',BeautifulSoup(body,'html.parser').get_text())[:35]
            matched=None
            if any(a['answerSection'] for a in answers):matched=next((a for a in answers if a['number']==q['number'] and a['answerSection']),None)
            else:
                for a in answers:
                    if opening and opening in re.sub(r'\s+','',BeautifulSoup(a['html'][0],'html.parser').get_text()):matched=a;break
            q['promptHtml']=''.join(q.pop('html')).strip()
            q['text']=BeautifulSoup(q['promptHtml'],'html.parser').get_text(' ',strip=True)
            q['answerHtml']=''.join(matched['html']) if matched else ''
            q['answerText']=BeautifulSoup(q['answerHtml'],'html.parser').get_text(' ',strip=True)
            choice=bool(re.search(r'A\s*[．.、]',q['text']) and re.search(r'D\s*[．.、]',q['text']))
            key=re.search(r'(?:故选[：:]?\s*|^\d+[．.]\s*|【答案】\s*)([ABCD])',q['answerText'])
            q['type']='choice' if choice else 'solution'
            q['answer']=ord(key[1])-65 if choice and key else None
            candidates.append(q)
        inventory.append({'id':did,'file':path.relative_to(ROOT).as_posix(),'questions':len(questions),'answers':len(answers)})
        print(did,len(questions),'questions',len(answers),'answers',flush=True)
    (OUT/'word-candidates.json').write_text(json.dumps(candidates,ensure_ascii=False,indent=2),encoding='utf8')
    (OUT/'word-inventory.json').write_text(json.dumps(inventory,ensure_ascii=False,indent=2),encoding='utf8')
    (OUT/'word-catalog.txt').write_text('\n\n'.join(q['id']+' '+q['section']+' ['+q['type']+'] '+q['text'][:260]+' ANSWER '+str(q['answer']) for q in candidates),encoding='utf8')

if __name__=='__main__':main()
