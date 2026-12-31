// 译林版七上 Unit 1，第 11–17 页。用同一题干的备选单选格式兼容旧注册器。
import {unitId} from './greetings.mjs'
function point(id,title,rule,pitfall,example,contrast,quiz,practice,oral){
 const [before,translation,after,afterZh,explain]=[...example,...contrast]
 const rows=quiz.map(([prompt,options,reason])=>[prompt,options.join('|'),reason])
 const fills=practice.map(([prompt,answer,other,why])=>{
  rows.push([prompt,[answer.replaceAll(';',', '),...other].join('|'),why])
  return [prompt,answer,why].join('|')
 })
 return {id,title,rule,pitfall,explain,sentence:before.replace(/[\[\]]/g,''),translation,
  demo:{type:'sentence',before,beforeZh:translation,after,afterZh,note:explain},
  animation:{kind:'compare',actors:['Millie','Simon'],labels:['读原句','看变化','说理由']},
  rows,fills,oral}
}
function lessonPack(id,title,pages,points,quiz,prompt,criteria,items){
 const lesson={id,title,pages,points:points.map(p=>p.rule),example:points.map(p=>p.sentence).join(' '),
  questions:quiz.map(([prompt,answer,wrong,explain],i)=>({prompt,options:i?[wrong,answer]:[answer,wrong],answer,explain})),
  recall:{prompt,criteria},oralDimensions:[['概念',25],['原理',20],['边界',20],['易混',15],['应用',20]]}
 const topic={id,title,explanation:points.map(p=>p.rule).join(' '),sentences:items.map(([title,zh,hint,explanation,...groups],i)=>{
  const chunks=groups.map(g=>g[1])
  return {id:unitId+'-'+id+'-s'+String(i+1).padStart(2,'0'),title,zh,hint,explanation,groups,chunks,en:chunks.join(' '),level:i<6?'基础':i<8?'提高':i===8?'难题':'综合应用'}
 })}
 return {lesson,topic,data:{lessons:{[id]:{tab:title,points}}},fills:Object.fromEntries(points.map(p=>[id+'.'+p.id,p.fills.join('\n')])),demos:Object.fromEntries(points.map(p=>[p.id,p.demo]))}
}
const forms=point('forms','主语换了，be 怎么选？',
 '介绍身份、事实或状态时，I 用 am，you、we、they 和复数名词用 are，he、she、it 和单数名词用 is。',
 'My friends 是复数。My friends’ school 的中心词是单数 school，要配 is。',
 ['[I am] in Class 1.','我在一班。'],['[My friends are] in Class 1.','我的朋友们在一班。','先找出是谁在一班。说话人只有自己时用 I am，换成几位朋友就用 are。'],[
 ['I ___ a new student.',['am','are','is'],'主语 I 对应 am。'],
 ['You ___ my classmate.',['are','is','am'],'即使只对一个人说，you 也用 are。'],
 ['My English name ___ Kate.',['is','are','am'],'一个名字，中心词 name 是单数。'],
 ['Kitty and Amy ___ friends.',['are','is','am'],'and 连接两个人。'],
 ['The boy in the photos ___ my brother.',['is','are','am'],'主语是 boy，photos 在修饰语中。']
 ],[
 ['用 be 的完整形式填空。She ___ twelve.','is',['are','am'],'she 用 is。'],
 ['用 be 补全。My teachers ___ kind.','are',['am','is'],'teachers 是复数。'],
 ['用 be 补全。My best friend and I ___ in Grade 7.','are',['am','is'],'两个人合起来就是 we。'],
 ['用 be 补全。The colour of the bags ___ blue.','is',['are','am'],'一个颜色用 is，不跟 bags 变化。'],
 ['用 be 补全。I ___ Lin. This ___ Ben. We ___ classmates.','am;is;are',['am, are, is','is, is, are'],'依次看 I、This、We。']
 ],[
 ['be 能介绍什么？','身份、状态等。'],['I 后面用哪个形式？','am。'],
 ['为什么 My name 后不用 am？','主语是 name。'],['为什么 you 指一个人也用 are？','you 的单复数均与 are 搭配。'],
 ['两位同学用什么代词？','they，包含自己时用 we。'],['一个人和他的两个朋友合起来用什么形式？','are。'],
 ['改正 I is twelve.','I am twelve.'],['改正 Her eyes is big.','Her eyes are big.'],
 ['介绍同桌的名字。','His name is Ben. 等。'],['说说你和同桌在哪个班。','We are in Class 1. 等。']
 ])
const negative=point('negative','否定一句话，not 放哪里？',
 '肯定句已有 am、is、are 时，把 not 放在它后面。is not 可缩写成 isn’t，are not 可缩写成 aren’t。',
 'I am not 可写成 I’m not。不要写 I don’t am，也不要把 I am not 缩成 I amn’t。',
 ['The windows [are] open.','窗户开着。'],['The windows [are not] open.','窗户没开。','主语和 be 的形式都保留，只在 are 后加 not，句意随之改变。'],[
 ['I am busy. 的否定句是哪一句？',["I’m not busy.","I not busy.","I don’t busy."],'am 后加 not。'],
 ['He ___ at home. 他说他在学校。',["isn’t","aren’t","am not"],'he 用 is，且人不在家。'],
 ['We are not late. 同义句是哪一句？',["We aren’t late.","We isn’t late.","We don’t late."],'are not 可合写。'],
 ['表示“它不是我的书包”用哪一句？',["It’s not my schoolbag.","It not my schoolbag.","It aren’t my schoolbag."],'It’s 表示 It is。'],
 ['哪句在结构上有误？',["They don’t are twins.","They aren’t twins.","They’re not twins."],'已有 are，否定时不借助 do。']
 ],[
 ['填一个词改为否定。I am ___ tired.','not',['no','don’t'],'not 放在 am 后。'],
 ['展开缩写。Tom isn’t shy. → Tom ___ ___ shy.','is;not',['are, not','not, is'],'isn’t 展开为 is not。'],
 ['展开缩写。They aren’t in our class. → They ___ ___ in our class.','are;not',['is, not','not, are'],'they 用 are。'],
 ['按“不是”补全，不用缩写。The girl with two bags ___ ___ my sister.','is;not',['are, not','am, not'],'看单数 girl。'],
 ['用完整形式说“我不是新生，但他们是”。I ___ ___ new, but they ___.','am;not;are',['am, not, is','are, not, are'],'两处主语不同，第二处省去了 new。']
 ],[
 ['not 放在 be 前还是后？','后面。'],['说出 are not 的缩写。','aren’t。'],
 ['She’s not 和 She isn’t 的意思有什么差别？','意思一致，缩写位置不同。'],['否定时要换掉主语吗？','不用。'],
 ['I am not 怎样缩写？','I’m not。'],['She likes art. 能直接在 likes 后加 not 吗？','不能，likes 是实义动词。'],
 ['改正 He not is shy.','He is not shy.'],['改正 We isn’t late.','We aren’t late.'],
 ['否认自己来自北京。','I am not from Beijing.'],['介绍两人不在同一个班。','They are not in the same class.']
 ])
const questions=point('questions','怎样提问和简短回答？',
 '把 be 移到主语前构成一般疑问句。回答用 Yes 或 No，加人称代词和对应的 be。注意根据说话人换代词。',
 '肯定简答保留完整的 be，如 Yes, I am.。问两个人 Are you ...?，两人一起回答用 we。',
 ['[You are] ready.','你准备好了。'],['[Are you] ready?','你准备好了吗？','把 are 提到句首，you 跟在后面。对方回答 Yes, I am. 时已换成自己的视角。'],[
 ['___ Amy your friend?',['Is','Am','Are'],'Amy 是一个人。'],
 ['问 Simon 一个人 Are you twelve? 他怎样肯定简答？',['Yes, I am.',"Yes, I’m.",'Yes, you are.'],'肯定简答末尾的 am 不缩写。'],
 ['Is your pen black? 选否定简答。',["No, it isn’t.","No, he isn’t.","No, they aren’t."],'一支笔用 it。'],
 ['Are Kitty and Amy here? 选肯定简答。',['Yes, they are.','Yes, she is.','Yes, we am.'],'用 they 代替两个人。'],
 ['你问 Am I late? 同桌怎样说“没有”？',["No, you aren’t.","No, I’m not.","No, he isn’t."],'对方用 you 指提问者。']
 ],[
 ['填 be。___ he your teacher?','Is',['Are','Am'],'he 用 is。'],
 ['将 They are happy. 改成问句。___ ___ happy?','Are;they',['Is, they','They, are'],'把 are 提前。'],
 ['用代词简答。Is Maths easy for you? Yes, ___ ___.','it;is',['they, are','he, is'],'学科名 Maths 指一门课。'],
 ['老师问你和同桌 Are you ready? 两人一起肯定简答。Yes, ___ ___.','we;are',['I, am','they, are'],'回答者包含自己和同桌。'],
 ['用完整形式和代词问答。___ your friends here? No, ___ ___ ___.','Are;they;are;not',['Is, they, are, not','Are, we, are, not'],'friends 是复数，用 they 回指。']
 ],[
 ['把 He is tall. 改成疑问句。','Is he tall?'],['简答通常由哪几部分构成？','Yes 或 No、代词和 be，否定加 not。'],
 ['别人问你时为什么用 I 回答？','说话人改变。'],['为何不答 Yes, I’m.？','肯定简答末尾的 be 需完整。'],
 ['问两个人时 you 要换成什么？','问句保留 you，两人答 we。'],['问一本书时如何指代？','it。'],
 ['改正 Is they nice?','Are they nice?'],['改正 No, she aren’t.','No, she isn’t.'],
 ['问老师是否在办公室。','Is the teacher in the office?'],['用英语回答自己是否准备好了。','Yes, I am. 或 No, I’m not.']
 ])
const vowels=point('vowels','五个元音字母怎样读出字母音？',
 '把 name、he、bike、home、cute 当作参照，分别读 /eɪ/、/iː/、/aɪ/、/əʊ/、/juː/。先读出单词，再按听到的音归组。',
 '拼写相同不保证读音相同。have 中的 a 和 name 中的 a 不同。句末不额外读出 bike 末尾的 e。',
 ['I have a [cap].','我有一顶帽子。'],['I have a [cape].','我有一件披风。','cap 读 /kæp/，cape 读 /keɪp/。对照朗读，注意中间元音的变化。'],[
 ['哪个词的 a 和 name 中的 a 同音？',['grade','bag','cat'],'grade 和 name 都含 /eɪ/。'],
 ['哪个词的 e 和 he 中的 e 同音？',['these','pen','red'],'these 中第一个 e 读 /iː/。'],
 ['找出与 kite 同一元音组的词。',['white','sit','milk'],'white 和 kite 都含 /aɪ/。'],
 ['哪个词和 home 中的 o 同音？',['nose','not','hot'],'nose 和 home 的 o 都读 /əʊ/。'],
 ['哪个词开头的 u 和 cute 的 u 一样读 /juː/？',['use','up','under'],'use 的开头有 /j/ 的滑音。']
 ],[
 ['填一个元音字母，组成“游戏”。g___me','a',['i','u'],'game 与 name 同组。'],
 ['从 me、met 中选出和 she 元音相同的词。___','me',['met','men'],'me 和 she 都读长元音 /iː/。'],
 ['从 time、tin 中选出和 like 元音相同的词。___','time',['tin','tip'],'time 的 i 读 /aɪ/。'],
 ['按 home、cute 的元音顺序填词。词库：music, those。___ / ___','those;music',['music, those','those, those'],'those 的 o 读 /əʊ/，music 的 u 读 /juː/。'],
 ['按 name、bike、home 的元音顺序填词。词库：no, late, hi。___ / ___ / ___','late;hi;no',['hi, late, no','no, hi, late'],'分别是 /eɪ/、/aɪ/、/əʊ/。']
 ],[
 ['读出 name 中的元音。','/eɪ/。'],['读出 he 中的元音。','/iː/。'],
 ['why 和 bike 为什么可以归在同一元音组？','都有 /aɪ/。'],['怎样区分 cap 和 cape？','比较 /æ/ 与 /eɪ/。'],
 ['have 和 name 的 a 同音吗？','不同。'],['bike 尾部的 e 单独读吗？','不读。'],
 ['把 sit 放入 like 组对吗？','不对，sit 含 /ɪ/。'],['读 cute 时漏掉 /j/ 对吗？','不对，应读 /kjuːt/。'],
 ['举一个和 home 元音相同的词。','nose 等。'],['造一句含两个 /eɪ/ 的话。','My name is Kate.']
 ])
const meet=point('meet','怎样把两位朋友介绍给彼此？',
 '先叫听话人的名字，再用 This is 引出另一位，补上双方的关系或身份。然后交换介绍方向，给两个人留下打招呼的机会。',
 '逗号前是正在听的人。介绍好一方还要让另一方知道眼前的人是谁。',
 ['[Simon], this is Ms Lin.','西蒙，这位是林老师。'],['[Ms Lin], this is Simon.','林老师，这位是西蒙。','听话人和被介绍的人互换位置。接着可以说 Glad to meet you.'],[
 ['Ms Lin, this is Simon. 谁正在被介绍？',['Simon','Ms Lin','说话人自己'],'This is 后跟被介绍的人。'],
 ['Simon, this is our Music teacher. 谁在听？',['Simon','音乐老师','说话人自己'],'Simon 是称呼语。'],
 ['初次见面，怎样回应 Glad to meet you.？',['Glad to meet you too.','Good night.','See you tomorrow.'],'too 表示自己也很高兴。'],
 ['介绍同班同学时选哪个词？',['classmate','parent','teacher'],'classmate 说明同班关系。'],
 ['两个人都不认识对方，介绍完一位后接下来做什么？',['换方向介绍另一位','重复刚才的名字','只说自己的年龄'],'让双方都知道对方的身份。']
 ],[
 ['这是我的朋友。___ is my friend.','This',['These','Those'],'介绍眼前一个人用 This is。'],
 ['用一个词表示“也”。Glad to meet you ___.','too',['two','to'],'too 放在句尾。'],
 ['补齐固定表达。Glad ___ meet you.','to',['too','at'],'glad to do 表示很高兴做某事。'],
 ['向 Kim 介绍 Ben。两格只填人名。___, this is ___.','Kim;Ben',['Ben, Kim','Ben, Ben'],'听话人 Kim 在前。'],
 ['向 Amy 介绍 Leo，再反过来。Amy, this is ___. Leo, this is ___.','Leo;Amy',['Amy, Leo','Leo, Leo'],'第二次换听话人。']
 ],[
 ['This is 后面跟谁？','被介绍的人。'],['称呼语和正文之间用什么标点？','逗号。'],
 ['为什么要双向介绍？','让双方互相认识。'],['为什么加 my classmate？','交代关系。'],
 ['向老师介绍同学可以只说自己的年龄吗？','不行，需明确介绍对象。'],['介绍两个同学时能用 These are 吗？','可以。'],
 ['改正 This are Ben.','This is Ben.'],['改正 Glad too meet you.','Glad to meet you.'],
 ['把同桌介绍给老师。','Ms Li, this is my classmate Ben.'],['礼貌回应新朋友。','Glad to meet you too.']
 ])
const write=point('profile','怎样写一段有细节的自我介绍？',
 '先说姓名和班级，再挑一项爱好或特长，用一个日常活动作例子。可以用 I like doing、I am good at doing 或 I am interested in ...。',
 '喜欢一件事不一定擅长它。写自己的情况时换掉范文里的姓名和经历，逐句检查主语、动词和句末标点。',
 ['I [like] drawing.','我喜欢画画。'],['I [am good at] drawing.','我擅长画画。','第一句只表达喜好，第二句还说明能力。用 I often draw my dog. 补上一个具体画面。'],[
 ['哪句话直接写出了班级？',['I am in Class 2.','I am twelve.','I like running.'],'in Class 2 说明所在班级。'],
 ['只知道对方喜欢阅读，能确定什么？',['She likes reading.','She reads very fast.','She writes stories.'],'喜好不能推出能力。'],
 ['I am good at ___ .',['swimming','swim','to swim'],'介词 at 后可接动名词。'],
 ['I am interested ___ science.',['in','at','on'],'be interested in 是固定搭配。'],
 ['为 I love football. 选一个最贴切的细节。',['I play it after school.','I am in Class 1.','My bag is red.'],'运动时间能具体说明爱好。']
 ],[
 ['补全“我叫凯”。My ___ is Kai.','name',['age','class'],'介绍姓名用 name。'],
 ['用 read 的 -ing 形式填空。I love ___ books.','reading',['read','reads'],'read 直接加 ing。'],
 ['补全“擅长”。I am good ___ Maths.','at',['in','of'],'good at 接学科。'],
 ['用 dance 的 -ing 形式填空。I am interested in ___.','dancing',['danceing','danced'],'去掉不发音的 e 再加 ing。'],
 ['补全自我介绍。I ___ in Class 2. I am good ___ drawing and interested ___ art.','am;at;in',['am, in, at','is, at, in'],'I am、good at、interested in。']
 ],[
 ['介绍开头可以写哪些信息？','姓名、班级等。'],['如何表达对科学感兴趣？','I am interested in science.'],
 ['为什么在爱好后补例子？','让读者了解具体活动。'],['good at 后怎样接动词？','动词用 -ing 形式。'],
 ['喜欢就一定擅长吗？','不一定。'],['能把范文经历直接当作自己的经历吗？','不能，要写真实情况。'],
 ['改正 I interested in music.','I am interested in music.'],['改正 I am good at sing.','I am good at singing.'],
 ['用英文介绍班级和兴趣。','I am in Class 1. I like art.'],['为阅读爱好补充细节。','I read stories every evening.']
 ])
const grammar=lessonPack('grammar','一般现在时 I：am、is、are','11–12',[forms,negative,questions],[
 ['The girl in the photos ___ my friend.','is','are','girl 是单数。'],
 ['老师同时问你和同桌 Are you ready? 你们一起肯定简答。','Yes, we are.','Yes, I am.','两个人一起回答，用 we。']
 ],'先用 be 介绍同桌和自己。把其中一句改成否定句和一般疑问句，请同桌回答。解释 be 的选择和回答中人称的变化。',['识别主语','正确选用 be','not 位置','问句语序与简答'],[
 ['自己的状态','我准备好了。','以自己作主语。','I 搭配 am。',['主语','I'],['系动词','am'],['表语','ready.']],
 ['称赞同伴','你很友善。','主语指对方。','you 搭配 are。',['主语','You'],['系动词','are'],['表语','very kind.']],
 ['介绍老师','她是我们的英语老师。','our 放在科目之前。','she 用 is。',['主语','She'],['系动词','is'],['表语','our English teacher.']],
 ['描述教室','我们的教室很干净。','找一个教室。','classroom 是单数。',['主语','Our classroom'],['系动词','is'],['表语','clean.']],
 ['两人同行','本和我在同一个班。','先写同伴，再写自己。','两个主语用 and 连接，配 are。',['主语','Ben and I'],['系动词','are'],['地点','in the same class.']],
 ['否认迟到','他们没有迟到。','not 紧跟 be。','they 用 are。',['主语','They'],['否定','are not'],['表语','late.']],
 ['一位朋友','戴眼镜的男孩是我的朋友。','先把男孩描述完整。','with glasses 修饰 boy，不能决定 be 的形式。',['主语','The boy with glasses'],['系动词','is'],['表语','my friend.']],
 ['发问','你的同班同学们在这里吗？','把 be 放到开头。','classmates 是复数。',['提问','Are'],['主语','your classmates'],['地点','here?']],
 ['省略重复信息','我不累，但她累。','后半句省略形容词。','but 后只保留 she is。',['主语','I'],['否定','am not'],['表语','tired,'],['转折','but'],['简答','she is.']],
 ['一问一答','他们是新生吗？不，他们不是。','用代词简答。','问句倒装，答句恢复陈述语序。',['提问','Are they'],['身份','new students?'],['回应','No,'],['否定','they are not.']]
 ])
const sounds=lessonPack('pronunciation','语音 I：五个元音字母的读音','13',[vowels],[
 ['与 face 的 a 读音相同的是哪一个？','late','cat','late 中 a 读 /eɪ/。'],
 ['哪组词的重读元音相同？','white, bike','white, sit','white 和 bike 都含 /aɪ/。']
 ],'用五个例词分别读出元音字母的字母音，举一对只差词尾 e 的词，说明元音发生了什么变化。',['五组读音','读出例词','比较不同拼写','不用拼写代替实际读音'],[
 ['名字','我的名字叫凯特。','留意两处长 a。','name 和 Kate 都含 /eɪ/。',['主语','My name'],['系动词','is'],['表语','Kate.']],
 ['问候','他认识我。','宾语用 me。','he 和 me 都有 /iː/。',['主语','He'],['谓语','knows'],['宾语','me.']],
 ['白色风筝','我喜欢这只白风筝。','颜色放在名词前。','like、white 和 kite 都含 /aɪ/。',['主语','I'],['谓语','like'],['宾语','this white kite.']],
 ['回家','我们回家。','home 前不加 to。','go 与 home 读出 /əʊ/。',['主语','We'],['谓语','go'],['方向','home.']],
 ['音乐','这些学生喜欢音乐。','these 后用复数。','students 和 music 中 u 都读 /juː/。',['主语','These students'],['谓语','love'],['宾语','music.']],
 ['球赛','比赛开始晚了。','用 late 表示晚。','game 和 late 含相同元音。',['主语','The game'],['谓语','starts'],['时间','late.']],
 ['自行车','她骑白色自行车。','动词用第三人称单数。','rides、white 和 bike 的 i 同音。',['主语','She'],['谓语','rides'],['宾语','a white bike.']],
 ['可爱的小猫','那些猫很可爱。','用 those 指远处的多只猫。','those 和 cute 分别含 /əʊ/ 与 /juː/。',['主语','Those cats'],['系动词','are'],['表语','cute.']],
 ['使用电脑','我们在学校使用电脑。','用 use 作谓语。','use、computers 中的 u 都含 /juː/。',['主语','We'],['谓语','use'],['宾语','computers'],['地点','at school.']],
 ['放学之后','凯特和我骑车回家。','先说两个人。','Kate、ride、home 依次含 /eɪ/、/aɪ/、/əʊ/。',['主语','Kate and I'],['谓语','ride'],['交通工具','our bikes'],['方向','home.']]
 ])
const integration=lessonPack('integration','综合运用：介绍朋友和自己','14–17',[meet,write],[
 ['Kim, this is Leo. 谁是听话人？','Kim','Leo','开头的称呼语表明在对谁说话。'],
 ['要表达“我擅长跳舞”，应当怎样写？','I am good at dancing.','I like dancing.','good at 描述能力。']
 ],'向一位朋友介绍另一位，再交换角色问候。用自己的姓名、班级、爱好和一个日常细节写一段自我介绍，检查标点和代词。',['介绍双方','合适的问候','用细节支持主题','人称与标点'],[
 ['介绍新朋友','这是我的新朋友埃米。','This 放在开头。','介绍一个人用 is。',['主语','This'],['系动词','is'],['表语','my new friend Amy.']],
 ['外貌观察','基蒂留着长发。','用 have 的第三人称单数。','hair 作为整体不用复数。',['主语','Kitty'],['谓语','has'],['宾语','long hair.']],
 ['说爱好','她喜欢跳舞。','注意去掉词尾 e。','dance 变 dancing。',['主语','She'],['谓语','likes'],['宾语','dancing.']],
 ['称呼老师','林老师，这是西蒙。','称呼后停顿。','逗号分隔称呼和正文。',['称呼','Ms Lin,'],['介绍','this is'],['姓名','Simon.']],
 ['回应新朋友','我也很高兴见到你。','回应对方时加上“也”。','too 放在句尾，表示自己也有同感。',['主语','I'],['系动词','am'],['表语','glad'],['补充','to meet you'],['回应','too.']],
 ['班级信息','我在七年级二班。','先班后年级。','具体班级与年级首字母大写。',['主语','I'],['系动词','am'],['班级','in Class 2,'],['年级','Grade 7.']],
 ['体育特长','我擅长游泳。','介词后用 -ing。','swim 双写 m 后加 ing。',['主语','I'],['搭配','am good at'],['活动','swimming.']],
 ['个人兴趣','我对计算机科学感兴趣。','记住 interested 后的介词。','be interested in 表示对某事有兴趣。',['主语','I'],['搭配','am interested in'],['学科','Computer Science.']],
 ['补上例子','周末我经常和哥哥下棋。','频率放在实义动词之前。','play chess 不加 the。',['主语','I'],['频率','often'],['活动','play chess'],['同伴','with my brother'],['时间','at the weekend.']],
 ['从爱好到细节','我喜欢画画，所以我每天画一只小鸟。','用 so 说明结果。','so 后面另起一个主谓完整的分句。',['爱好','I love drawing,'],['连接','so'],['主语','I'],['活动','draw a bird'],['时间','every day.']]
 ])
export const more=[grammar,sounds,integration]
