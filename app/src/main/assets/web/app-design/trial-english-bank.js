/* Locally checked against the downloaded Word papers and their answer sheets.
 * Upload dates are metadata, never asserted examination dates. No generated items.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GrowingTrialEnglishBank=api;})(typeof window!=='undefined'?window:globalThis,()=>{
 'use strict';
 const VERSION='jiangnanhui-trial-20261130-v1',unitId='english-8a-01';
 const titles={'reading.evidence':'品质要有证据','reading.portrait':'把事例连成介绍','forms.regular':'短词加-er/-est','forms.spelling':'变y与双写','forms.irregular':'more与不规则变化','comparison.than':'两者比较与程度','comparison.range':'范围内选出最……','suffixes.word-feelings':'后缀与感受词','suffixes.friend-phrases':'交友搭配'};
 const source=(paper,n,page)=>({id:paper,url:'https://szzx100.cn/Item/'+paper+'.aspx',title:paper==='167983'?'8A Unit1 Friendship（易错综合练）':'8A Unit1《Friendship》单元测试卷（一）',sourceUploadedYear:paper==='167983'?2026:2025,uploadedAt:paper==='167983'?'2026-09-05':'2025-09-22',examYear:null,questionNumber:n,page,note:'上传于'+(paper==='167983'?'2026-09-05':'2025-09-22')+'；原卷未标注考试年份。已核对下载原卷及答案。'});
 const item=(paper,n,page,point,prompt,answer,explanation,options)=>({id:'jnh-english-'+paper+'-q'+n,bankRevision:VERSION,unitId,pointId:point,source:source(paper,n,page),knowledgePoints:[{id:point,title:titles[point]}],prompt,explanation,explain:explanation,level:'原卷题',...(options?{type:'choice',options,answer}:{type:'fill',answers:[[answer]]})});
 const lily='从方框中选择适当的单词或短语，填入其正确形式，每个单词或短语仅用一次。\nfriendship, honest, humorous, caring, get along with\n\nI have a best friend named Lily. She is an [39] girl. She never tells lies. She is also very [40] and often makes me laugh. She is [41] and always helps me when I’m in trouble. We [42] each other very well. I hope our [43] will last forever.';
 const lilyItem=(n,point,answer,explanation)=>({...item('167983',n,6,point,lily+'\n\n本题填写第'+n+'空：___',answer,explanation),passageId:'jnh-english-167983-cloze39-43',passage:lily,blankNumber:n});
 const points=Object.fromEntries(Object.keys(titles).map(key=>[key,[]]));
 points['reading.evidence']=[
  lilyItem(39,'reading.evidence','honest','She never tells lies（她从不说谎）是诚实的行为证据；honest的首音是元音，所以前面用an。'),
  lilyItem(40,'reading.evidence','humorous','often makes me laugh说明她经常逗我笑，支持humorous（幽默的）。'),
  lilyItem(41,'reading.evidence','caring','always helps me when I’m in trouble说明她关心并帮助朋友，选caring。'),
  item('154723',38,7,'reading.evidence','根据首字母提示填写完整单词：\nOur maths teacher is very h___ and he always makes us laugh in his class.','humorous','makes us laugh提供幽默的行为证据；形容词humorous作表语。请填写完整单词humorous。')
 ];
 points['forms.regular']=[item('154723',31,6,'forms.regular','He seems much ___ (骄傲) after he wins the match.','prouder','much修饰比较级。proud的比较级为prouder，意为“更骄傲”。')];
 points['forms.irregular']=[item('154723',7,2,'forms.irregular','完形填空第7题（保留所需原句）：\nBefore long, he became much ___ and he was able to go back to school again.',3,'后文说他能够重新上学，说明身体情况好转。much修饰比较级，选better（更好）。',['worse','higher','lower','better'])];
 points['comparison.than']=[item('154723',53,7,'comparison.than','Smiles and a helping hand can always make people ___ (close) than a language can.','closer','than提示比较级。close以e结尾，加-r成为closer，表示人与人更亲近。')];
 points['suffixes.friend-phrases']=[lilyItem(42,'suffixes.friend-phrases','get along with','get along with sb表示与某人相处；主语We，一般现在时用get along with。')];
 const passage='Friends are very important in everyone’s life because friends are always there when we need them. It’s great to have many friends, and I can’t think about my life without my friends.\n\nMy name’s Molly. I am tall enough but a little fat. My best friend is Lisa. When I first met her, I was five. She is one year older than me. Now we are in the same class—in the 8th grade. She is tall and quite thin. She has long curly blonde hair and blue eyes. I am not so beautiful. Sometimes I wish I could be as beautiful as she is.\n\nLisa and I like doing lots of things together and talking about different things. She always helps me with my math and I sometimes help her with her English and history. I had to make a report (报告) on science once, but I didn’t understand what the teacher said. The next day, I read it in front of the class. But the teacher told me that my report was wrong and all my classmates laughed at me. I felt very bad about myself. Lisa was the only one who didn’t laugh at me. She tried to be nicer than anybody else and made me happy.\n\nI am a shy person and sometimes I feel that people don’t understand me. Lisa is friendly and everybody loves her. She is also smart and she can deal with (解决) everything. I am happy to have a friend like her.';
 const reading=item('154723',24,5,'reading.evidence',passage+'\n\nWhich of the following words CANNOT describe Lisa?',0,'最后一段中的shy描述Molly；Lisa是friendly，everyone loves her支持popular，smart也有原文依据。不能用来描述Lisa的是Shy。',['Shy.','Friendly.','Popular.','Smart.']);
 const lessons={reading:[{...reading,answer:reading.options[reading.answer]}],forms:[],comparison:[],suffixes:[]};
 function installLessons(target){for(const l of target){if(!Object.hasOwn(lessons,l.id))throw Error('试点课程不匹配');l.questions=lessons[l.id].map(q=>({...q}));l.bankRevision=VERSION;l.questionIds=l.questions.map(q=>q.id);l.pointQuestionIds=Object.fromEntries(Object.entries(points).filter(([key])=>key.startsWith(l.id+'.')).map(([key,qs])=>[key.split('.')[1],qs.map(q=>q.id)]));delete l.legacyQuestionCount;}return target;}
 return {VERSION,unitId,points,lessons,installLessons};
});
