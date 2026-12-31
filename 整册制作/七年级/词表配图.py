"""只在本地课堂引用教材插图和本页语境。以原始课本书页为索引。"""
from pathlib import Path
import json,pymupdf as fitz,io,re
from PIL import Image
root=Path('整册制作/七年级')
art=root/'art'
art.mkdir(exist_ok=True)
cards=json.loads((root/'words.json').read_text(encoding='utf8'))
entries={}
for term,book in [('a','上'),('b','下')]:
 path=next(Path('教材').glob('3.*/*译林版*/*七年级'+book+'册*.pdf'))
 doc=fitz.open(path)
 def images(page):
  choices=[]
  for x,_,w,h,*_ in page.get_images():
   if min(w,h)<190 or max(w,h)>min(w,h)*3.4:continue
   boxes=page.get_image_rects(x)
   if boxes:choices.append((x,w*h,boxes[0]))
  return choices
 for unit,words in cards.items():
  if unit[9]!=term:continue
  start=[6,18,30,42,56,68,80,92][int(unit[-1])-1]
  entries[unit]={}
  for w in words:
   i=w['page']
   word=w['word']
   page=doc[i]
   found=page.search_for(word)
   pics=images(page)
   if not pics:i=start;pics=images(doc[i]);found=[]
   if not pics:continue
   def rank(pic):
    x,size,box=pic
    if not found:return -size
    point=found[0]
    return min(abs(box.y1-point.y0),abs(box.y0-point.y1))+abs((box.x0+box.x1-point.x0-point.x1)/2)
   x,_,_=min(pics,key=rank)
   dest=art/f'{term}-{x}.webp'
   if not dest.exists():
    image=Image.open(io.BytesIO(doc.extract_image(x)['image'])).convert('RGB')
    image.thumbnail((510,510))
    image.save(dest,quality=86)
   text=' '.join(page.get_text().split())
   matches=[s for s in re.split(r'(?<=[.?!])\s+',text) if re.search(r'(?<![a-z])'+re.escape(word)+r'(s|es|ed|ing)?\b',s,re.I) and 14<len(s)<110 and re.match(r'^[A-Z]',s) and not re.search(r'[_|/]| {3,}|\d \d',s)]
   entries[unit][word]=dict(file=dest.name,page=i,context=min(matches,key=len) if matches else '')
print('cards',sum(len(a) for a in entries.values()),'illustrations',len(list(art.glob('*.webp'))))
(root/'插图.json').write_text(json.dumps(entries,ensure_ascii=False,indent=1),encoding='utf8')
