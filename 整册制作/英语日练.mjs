// 江南汇 137888 阅读 A、C，保留文章上下文，校正漏字和单复数。
const passages=[
 "What do English middle school students like to be? Some students say they want to be teachers or doctors. Some want to be singers or workers. But Kelly Brown, 14, wants to be a vegetarian (素食) cook. It is a new and interesting job. Kelly Brown wants to be a cook because she doesn’t eat things from animals. Now she has a problem. She can’t find a vegetarian cook on the computer, so she says she will be the first vegetarian cook and also the best one in the UK.\nKelly Brown has a website (网址) for herself and other people. It is www.theveggiechef.net. She makes cooking videos for people. “I don’t like to cook with things from animals,” she says. “I like to cook with vegetables.”\nNow her website is very popular and it helps many people a lot. Every day about 3,000 people learn to cook a healthy meal there. To thank her for helping animals, the organization PETA (善待动物组织) calls her a “Kind Kid”. Do you want to be a vegetarian cook like Kelly Brown?",
 "Samantha wanted to act in a play, but there was something wrong with her body and she couldn’t act like her friends. Now her dream comes true. She can play musicals(音乐剧) like her friends, thanks to the Penguin Project.\nIn the US, there is a theatre project for kids with the special need. It is the Penguin Project. Andy Morgan, a doctor and theatre fan, started it a few years ago. The kids with different developmental disorders(发育障碍), such as autism(孤独症), can join the project. They learn to play musicals with the help of teachers. They spend four months on each musical. More than 1,000 children took part in last year’s musicals.\nMorgan gave the example of an autistic boy. The boy had a hard time talking with others. At the beginning, the boy would just curl into a ball in the corner. But two years later, he became an excellent actor and had many friends. “They are not just learning acting skills. They are learning life skills,” a teacher said."
]
const wordsBySet=[
 ['greet','introduce','each other','go by','glad','same','hobby','friendly','energy','polite'],
 ['looks','character','pretty','shy','stay','match','luck','problem','weekend','be interested in']
]
const grammar=[
 [
  ['137888-一2','___ your friends in Class 1, Grade 7?','Are','主语 friends 是复数。'],
  ['137888-一4','The Greens ___ having lunch together now.','are','The Greens 指格林一家，按复数处理。'],
  ['137888-一6','___ everyone in your class good at dancing?','Is','everyone 作主语按第三人称单数处理。'],
  ['137888-四4','He is smart and always ready ___ (help) others.','to help','be ready to do sth 表示乐意做某事。']
 ],
 [
  ['137888-四1','One of the players ___ (be) my classmate Tom.','is','主语的中心词是 One。'],
  ['140568-58','I hear that one of your friends ___ (be) from Canada, right?','is','one of 后面虽有复数名词，谓语仍用单数。'],
  ['140568-59a','___ (be) you good at Maths?','Are','与 you 搭配用 are，疑问句中放句首。'],
  ['140568-60','Annie enjoys ___ (play) chess with her friends on Saturday evenings.','playing','enjoy 后接动词的 -ing 形式。']
 ]
]
const expressions=[
 [
  ['137888-五2','那边的女孩是 Kitty 和 Sandy。她们都喜欢运动。','The girls over there are Kitty and Sandy. They both like sport.','正确介绍两人、表达两人都喜欢运动各 0.5 分。'],
  ['137888-五3','我们的课不简单，但是我们喜欢它们。','Our lessons are not easy, but we enjoy them.','正确描述课程难度、用转折表达喜欢各 0.5 分。']
 ],
 [
  ['137888-五4','Sandy 是一个又高又瘦的长发女孩。','Sandy is a tall and slim girl with long hair.','描述高瘦、表达留长发各 0.5 分。'],
  ['137888-五5','她总是说“请”和“谢谢”。','She always says “please” and “thank you”.','主语与 always says 搭配正确、两个礼貌用语准确各 0.5 分。']
 ]
]
const reading=[
 [
  ['137888-三1','Kelly Brown is a 14-year-old student from ________.','A','开头介绍英国中学生，下文又提到 the UK。',['England','Australia','Canada','the USA']],
  ['137888-三2','What does Kelly Brown want to be?','C','首段写明她想成为素食厨师。',['A teacher.','A singer.','A cook.','A doctor.']],
  ['137888-三4','“www.theveggiechef.net” is a website for people to ________.','B','最后一段说人们在网站上学做健康餐。',['see Kelly’s photos','learn to cook','look after animals','be kind children']],
  ['137888-三5','What kind of videos does Kelly Brown make?','C','第二段中的 cooking videos 给出了答案。',['Studying.','Singing.','Cooking.','Dancing.']]
 ],
 [
  ['137888-三9','Samantha’s dream was to ________.','A','开头说明她希望能参加戏剧演出。',['act in a play','be good at singing like her friends','become a sports star','go out with her best friends']],
  ['137888-三10','Who might be a member of the Penguin Project?','D','第二段特别提到 autism。',['Mary, good at singing','Tom, good at dancing','Frank, a healthy boy','Helen, an autistic girl']],
  ['137888-三11','Which of the following is NOT true about the Penguin Project?','C','一千多指参加演出的孩子人数，并非音乐剧场数。',['It helps kids with the special need.','A doctor started it and he liked theatre.','It had more than 1,000 musicals last year.','It teaches kids how to perform in musicals.']],
  ['137888-三12','From the last paragraph, we can see the boy became ________ by acting in musicals.','B','男孩从缩在角落到成为出色的演员并结交朋友，可以推断他变得自信。',['funny','confident (自信的)','unhappy','worried']]
 ]
]
export function englishDaily(unitId,title,words){
 const revision=unitId+'-daily-v1'
 const sets=wordsBySet.map((list,r)=>{
  const setId=revision+'-'+(r+1)
  const dictation=list.map(word=>{
   const card=words.find(w=>w.word===word)
   return [unitId+'-word-'+word,card.meaning+' ___',word,card.meaning]
  })
  return [dictation,grammar[r],expressions[r],reading[r]].map((rows,k)=>{
   const kind=['words','grammar','expression','reading'][k],id=setId+'-'+kind
   const items=rows.map(([sourceQuestionId,prompt,answer,explanation,options],j)=>{
    const accepted=[answer]
    if(sourceQuestionId==='137888-五5')accepted.push('She always says "please" and "thank you".','She always says please and thank you.')
    if(sourceQuestionId==='137888-五2')accepted.push(answer.replace('sport.','sports.'))
    return {id:id+'-'+(j+1),unitId,sourceQuestionId,sourceId:k?'jnh-'+sourceQuestionId.split('-')[0]:unitId,
     kind:['exact','exact','text','choice'][k],points:[.2,.5,1,1][k],prompt,answer,accepted,explanation,options,
     rubric:k===2?explanation+'接受等义且语法正确的表达。':'答案正确得满分，否则 0 分。'}
   })
   return {id,setId,kind,unitId,bankRevision:revision,type:'fill',title:['单词默写','词汇与语法填空','基础表达','阅读理解'][k],
    points:[2,2,2,4][k],items,prompt:items.map(i=>i.prompt).join('\n'),passage:k===3?passages[r]:undefined}
  })
 })
 return {unitId,title:'Unit 1 '+title,revision,sets}
}
