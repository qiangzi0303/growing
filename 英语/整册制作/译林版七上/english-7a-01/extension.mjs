import {unitId, lesson} from './greetings.mjs'
const words=[
 ['greet','/ɡriːt/','vt.','和（某人）打招呼（或问好）','greet a friend','I greet my friend at the gate.','我在门口向朋友打招呼。','校门口两名学生挥手问好'],
 ['introduce','/ˌɪntrəˈdjuːs/','vt.','介绍','introduce yourself','Please introduce yourself to the class.','请向全班介绍你自己。','新同学面向全班展示姓名牌'],
 ['each other','/ˌiːtʃ ˈʌðə(r)/','pron.','互相','help each other','We help each other with English.','我们在英语学习中互相帮助。','两人轮流给对方纠正读音'],
 ['go by','','短语','叫作，被称为','go by Sam','My brother goes by Sam.','我哥哥平时叫萨姆。','少年指着自己喜欢的英文名'],
 ['glad','/ɡlæd/','adj.','高兴','be glad to do sth','I am glad to see you.','很高兴见到你。','旧友重逢，相视而笑'],
 ['same','/seɪm/','adj.','同一的，相同的','in the same class','We are in the same class.','我们在同一个班。','两张学生卡上写着相同的班级'],
 ['hobby','/ˈhɒbi/','n.','业余爱好','my favourite hobby','My favourite hobby is drawing.','我最喜欢的业余爱好是画画。','学生放学后在画本上画小鸟']
]
export const vocabulary=words.map(([word,ipa,pos,meaning,collocation,example,translation,caption])=>({
 wordId:unitId+'-'+word.replaceAll(' ','-'),word,ipa,pos,meaning,collocation,example,translation,caption,
 page:7,wordlist:149,plural:word==='hobby'?'hobbies':null
}))
const items=[
 ['早晨问候','早上好，陈老师！','问候放在称呼之前。','称呼前用逗号。',[['问候','Good morning,'],['称呼','Ms Chen!']]],
 ['我的姓名','我叫陈晨。','用“我的名字”作主语。','name 是单数。',[['主语','My name'],['系动词','is'],['表语','Chen Chen.']]],
 ['常用名','我平时叫克里斯。','用两个词组成的动词短语。','go by 后直接接名字。',[['主语','I'],['谓语','go by'],['称呼','Chris.']]],
 ['叫我什么','你可以叫我杰克。','找出动作的对象。','me 是宾语，Jack 说明称呼。',[['主语','You'],['谓语','can call'],['宾语','me'],['宾补','Jack.']]],
 ['见到你很高兴','我很高兴见到你。','系动词后先写感受。','glad 后用不定式说明原因。',[['主语','I'],['系动词','am'],['表语','glad'],['原因','to meet you.']]],
 ['同班','我们在同一个班里。','“相同的”前面有冠词。','we 后用 are。',[['主语','We'],['系动词','are'],['表语','in the same class.']]],
 ['放学后','放学后我和新朋友打招呼。','时间放在句尾。','greet 直接接问候的对象。',[['主语','I'],['谓语','greet'],['宾语','my new friends'],['时间','after school.']]],
 ['互相介绍','我们向彼此介绍自己。','先说介绍谁，再说向谁介绍。','ourselves 指我们自己，each other 表示彼此。',[['主语','We'],['谓语','introduce'],['宾语','ourselves'],['对象','to each other.']]],
 ['说说爱好','我和新同学有相同的爱好。','把两个人并列作主语。','并列主语用 have，same 前用 the。',[['主语','My new classmate and I'],['谓语','have'],['宾语','the same hobby.']]],
 ['新朋友的名字','她叫王月，但你可以叫她露西。','先说姓名，再用转折词引出称呼。','Her 修饰 name，her 还可作 call 的宾语。',[['主语','Her name'],['系动词','is'],['表语','Wang Yue,'],['连词','but'],['主语','you'],['谓语','can call'],['宾语','her'],['宾补','Lucy.']]]
]
export const topic={id:lesson.id,title:lesson.title,explanation:'按相遇时段打招呼，用完整句介绍姓名和称呼，再说说共同点。',
 sentences:items.map(([title,zh,hint,explanation,groups],i)=>{
  const chunks=groups.map(g=>g[1])
  return {id:unitId+'-'+lesson.id+'-s'+String(i+1).padStart(2,'0'),title,zh,hint,explanation,groups,chunks,en:chunks.join(' '),level:i<6?'基础':i<8?'提高':i===8?'难题':'综合应用'}
 })}
