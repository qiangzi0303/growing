from pathlib import Path
import json,re
d=Path(__file__).parent
words={}
for l in (d/'词表.txt').read_text(encoding='utf8').splitlines():
 if l.startswith('#'):
  unit='english-8b-0'+l[1:]
  words[unit]=[]
  continue
 page,row=l.split(' ',1)
 for token in row.split('|'):
  value=token.lstrip('*').replace('sb/sth','sb or sth').split('/')
  name,meaning=value[0],value[-1]
  assert len(value) in (2,3),token
  words[unit].append(dict(word=name,meaning=meaning,optional=token.startswith('*'),page=int(page),phonetic=value[1] if len(value)==3 else ''))
for k,v in words.items():print(k,len(v),len(set(w['word'] for w in v)))
examples=[re.sub(r'[\[\]]','',line.split('|')[i]) for line in (d/'微课.txt').read_text(encoding='utf8').splitlines() if '|' in line for i in (3,5)]
(d/'examples.json').write_text(json.dumps(examples),encoding='utf8')
(d/'words.json').write_text(json.dumps(words,ensure_ascii=False,indent=1),encoding='utf8')
