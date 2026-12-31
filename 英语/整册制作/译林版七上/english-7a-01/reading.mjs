// 译林版七上 Unit 1, Reading, pp. 8–10. Short evidence lines retain textbook wording.
export const unitId='english-7a-01'
const evidence=(page,prompt,conclusion,rows)=>({
 type:'evidence',page,prompt,conclusion,
 lines:rows.map(([text,translation,reason,relevant=true])=>({text,translation,reason,relevant}))
})
const points=[
 {
  id:'speaker',title:'谁在向谁介绍同学？',
  rule:'先找到说话的人。I 指说话人，my 表示“我的”。This is 加姓名引出新人物，随后用 he 或 she 继续介绍。',
  sentence:'Here are my new classmates.',translation:'这些是我的新同学。',
  explain:'第 8 页开头，Millie 先说自己的名字、学校和班级。她引出同学后，段首的人名会变，但介绍人仍是 Millie。',
  pitfall:'I’m 12 years old. 只交代 Millie 的年龄。其他同学也在七年级，不能据此断定每个人都是十二岁。',
  animation:{kind:'sequence',actors:['Millie','Simon'],labels:['说出姓名','引出同学','转为第三人称']},
  demo:evidence(8,'谁是介绍人？哪一句标志着她开始介绍别人？','I 指 Millie。my new classmates 引出同学，This is Simon. 之后的 He 指 Simon。',[
   ["Hi! I'm Millie, a new student at Sunshine Middle School.",'嗨！我是米莉，阳光中学的新生。','开头 I 和姓名对应，确定说话人。'],
   ['I love reading.','我爱阅读。','仍在说自己的爱好，没有转向同学。',false],
   ['Here are my new classmates.','这些是我的新同学。','从 I 转到 my new classmates，介绍对象变化。'],
   ['This is Simon.','这是西蒙。','引出第一位同学，后面接 He。']
  ]),
  rows:[
   ['“I love reading.”中的 I 是谁？','Millie|Simon|Daniel','回到第一段，开头是 I’m Millie。'],
   ['Millie 介绍 Simon 后说 He is tall. 这里 He 指谁？','Simon|Daniel|Mr Wu','紧接 This is Simon.，没有转到另一个人物。'],
   ['哪一句最适合在介绍完自己后引出全体新同学？','Here are my new classmates.|I am twelve.|I love reading.','复数 classmates 引出接下来的多个人物。'],
   ['课文明确给出谁的年龄？','只有 Millie|所有同学|Simon 和 Daniel','同班并不能证明同龄。'],
   ['口头介绍“这是桑迪”，哪句能自然接下去？','She is tall and slim.|He wears glasses.|I am Simon.','Sandy 是后句 She 的指代对象。'],
   ['哪项是班级信息？','Class 1, Grade 7|Sunshine Middle School|twelve years old','先小范围的班，再大范围的年级。'],
   ['my new classmates 中 my 对应谁？','Millie|Sandy|Simon','从开头确认介绍人的身份。'],
   ['哪句可以是电话中的自我介绍？','This is Millie.|Here are my books.|These are my classmates.','电话中可以用 This is 报自己的名字。'],
   ['Simon 自己说 He is tall. 应把 He is 改为哪一组？','I am|I is|He am','主语和 be 动词一起变化。'],
   ['要说明说话人开始介绍别人，应找哪类信息？','介绍对象的变化|学校名称的长短|段落的字数','找表述对象改变的语句。']
  ],
  fills:[
   '用课文里的数字填班级：Class ___, Grade 7.|1/one|七年级一班，班号在前。',
   '补全原文中指明学校的单词：Sunshine Middle ___.|School|学校名称要写完整。',
   '用一个物主代词向别人介绍自己的同学：Here are ___ new classmates.|my|名词前用 my，表示我的。',
   'Simon 亲自介绍自己，把 He is tall. 改成两个完整的词加 tall：___ ___ tall.|I;am|说话人换成自己时，主语和动词均需变化。',
   'Millie 当面介绍 Daniel，用 This 开头，再用人称代词承接：___ is Daniel. ___ wears glasses.|This;He|先点名，再用 He 指代 Daniel。'
  ],
  oral:[
   ['第一段的 I 指谁？','Millie。'],['my classmates 指谁的同学？','Millie 的同学。'],
   ['如何找到 He is tall. 中的 He？','回看段首 This is Simon.'],['哪些词表明介绍对象变了？','my new classmates 或 This is Simon.'],
   ['可以推断四个人同龄吗？','不可以，仅知 Millie 的年龄。'],['This is 能在电话中介绍自己吗？','能，如 This is Millie.'],
   ['I is Millie. 错在哪里？','主语 I 配 am。'],['七年级一班怎么说？','Class 1, Grade 7.'],
   ['请用两句话介绍 Sandy 和她的头发。','This is Sandy. She has long hair.'],['你是 Simon，怎样自己说你个子高？','I am tall.']
  ]
 },
 {
  id:'clues',title:'哪句话能看出她有礼貌？',
  rule:'分清外貌、性格和行为。判断品质时，先找到谁做了什么，再解释这个行为能支持哪种评价。',
  sentence:'She always says “please” and “thank you”.',translation:'她总是说“请”和“谢谢”。',
  explain:'第 8 页评价 Sandy 很有礼貌。第 10 页的笔记补充了她常说的两句礼貌用语。外貌描述可以帮你认人，不能代替行为证据。',
  pitfall:'Daniel 戴眼镜和他乐于助人是两条不同信息。不能由眼镜推断人的性格或智力。',
  animation:{kind:'sequence',actors:['Sandy'],labels:['认识人物','寻找行为','解释品质']},
  demo:evidence(10,'在吴老师的笔记里，找出能说明 Sandy 有礼貌的具体行为。','说话时常用 please 和 thank you，是她待人有礼貌的具体表现。',[
   ['Sandy is a tall and slim girl with long hair.','桑迪个子高，身材苗条，留着长发。','这句话只描写外貌。',false],
   ['She is very polite.','她很有礼貌。','这是要说明的结论，尚未举例。',false],
   ['She always says “please” and “thank you”.','她总是说“请”和“谢谢”。','says 交代行为，always 表明这是习惯。']
  ]),
  rows:[
   ['哪项最能支持 Sandy is polite？','She often says thank you.|She has long hair.|She plays the piano well.','道谢是礼貌行为。'],
   ['课文中谁戴眼镜？','Daniel|Simon|Millie','Daniel 的介绍中有 wears glasses。'],
   ['Daniel is always ready to help others. 最能说明什么？','He is helpful.|He is tall.|He likes football.','愿意帮助别人对应 helpful。'],
   ['读到 Sandy is slim. 应记在哪一栏？','Looks|Age|Hobbies','slim 描述身材。'],
   ['“Simon is full of energy.” 应理解为哪一项？','他精力充沛。|他戴眼镜。|他喜欢科学。','energy 在这里表示精力。'],
   ['哪一个词形容有礼貌？','polite|slim|tall','后两项都描述外貌。'],
   ['Which is a description of looks?','He wears glasses.|He is helpful.|He enjoys reading.','眼镜是外貌线索。'],
   ['哪项是对人物品质的评价？','She is polite.|She says please.|She has long hair.','polite 直接概括品质。'],
   ['证据句中哪个词强调每次如此？','always|very|well','always 描述频率。'],
   ['哪项推断缺乏依据？','戴眼镜就一定聪明。|说谢谢体现礼貌。|主动帮忙体现热心。','眼镜不能证明智力。']
  ],
  fills:[
   '用 wear 的正确形式：Daniel ___ glasses.|wears|Daniel 是单数第三人称。',
   '写出 polite 对应的礼貌请求用语，首字母 p：___ sit down.|Please|Please 表示请。',
   '按课文补全固定搭配：Daniel is always ___ to help others.（乐意）|ready|be ready to do 表示愿意做。',
   '用 look 的名词形式和 character 填写表头：身材填在 ___ 栏，性格填在 ___ 栏。|looks;character|教材表格用复数 Looks 描述外貌。',
   '从 polite、helpful、slim 中各选一次：Sandy is tall and ___. She says “please”, so she is ___. Daniel helps others, so he is ___.|slim;polite;helpful|按外貌、礼貌用语、助人行为分别匹配。'
  ],
  oral:[
   ['Looks 栏填什么？','外貌，如 tall。'],['polite 描述哪类信息？','性格或待人方式。'],
   ['Sandy 有礼貌，证据是什么？','常说请和谢谢。'],['哪个行为支持 helpful？','乐意帮助他人。'],
   ['戴眼镜能证明聪明吗？','不能。'],['只说 She is polite. 是否已举例？','没有，只给了评价。'],
   ['slim 是长发吗？','不是，指苗条。'],['Daniel wear glasses. 怎样改？','改为 wears。'],
   ['说一句同学助人的具体行为。','She helps me with maths. 等。'],['把一句礼貌请求说完整。','Please open the door. 等。']
  ]
 },
 {
  id:'interests',title:'喜欢、常做和擅长有什么区别？',
  rule:'like 或 be interested in 说明兴趣，often 表示频率，can 加动词表示能力。判断时要看句子到底支持哪一层意思。',
  sentence:'She likes music and she can play the piano well.',translation:'她喜欢音乐，而且钢琴弹得好。',
  explain:'第 8 页的 and 连接两个信息。前半句说明 Sandy 喜欢什么，后半句才说明她会弹什么、弹得怎样。Daniel 对科学感兴趣，文中没有给出他的科学成绩。',
  pitfall:'often 不是 every day。看到常常做某事，不能擅自改成每天都做。',
  animation:{kind:'sequence',actors:['Simon','Sandy','Daniel'],labels:['找人物','圈关键词','限定结论']},
  demo:evidence(8,'哪一句同时给出了同一人的兴趣和演奏能力？','Sandy 喜欢音乐，也能把钢琴弹好。Daniel 的兴趣和 Simon 的习惯不能证明他们会演奏。',[
   ['He often plays football after school.','他放学后经常踢足球。','Simon 的活动及频率，与演奏无关。',false],
   ['She likes music and she can play the piano well.','她喜欢音乐，而且钢琴弹得好。','likes 说明兴趣，can 与 well 说明能力和程度。'],
   ['He is interested in science.','他对科学感兴趣。','Daniel 的兴趣是科学，没有提到乐器。',false]
  ]),
  rows:[
   ['根据课文，谁喜欢阅读？','Millie|Sandy|Simon','Millie 说自己爱阅读。'],
   ['Simon 放学后常做什么？','Play football.|Play the piano.|Read about science.','找 after school 前的动作。'],
   ['谁对科学感兴趣？','Daniel|Millie|Simon','Daniel 段落末句提到 science。'],
   ['哪一项说明能力？','She can play the piano.|She likes music.|She often listens to music.','can 表示会做。'],
   ['哪种改写超出了 often 的意思？','Simon plays football every day.|Simon often plays football.|Simon plays football after school quite often.','经常不等于每天。'],
   ['哪句能说明兴趣？','I like reading.|I am twelve.|I am tall.','like 可表达爱好。'],
   ['Daniel 对科学感兴趣，能直接推出什么？','He likes learning about science.|He always gets full marks.|He wins every science competition.','兴趣不能证明分数或名次。'],
   ['哪项是正确搭配？','play football|play the football 常规表示踢足球|play a football 常规表示踢足球','通常球类前不用冠词。'],
   ['哪个词说明钢琴弹得好？','well|the|and','well 修饰动作。'],
   ['哪个词表示频率？','often|can|likes','often 表示经常。']
  ],
  fills:[
   '按课文补全乐器名：Sandy can play the ___.|piano|她会弹钢琴。',
   '填介词：Daniel is interested ___ science.|in|固定搭配 be interested in。',
   '用 play 的正确形式：Simon often ___ football. Sandy can ___ the piano.|plays;play|前句第三人称单数，后句 can 接动词原形。',
   '用 good 和 well 各一次：Simon is ___ at sport. Sandy plays the piano ___.|good;well|be good at 用形容词，修饰 plays 用副词。',
   '用 like、often、can 各一次，按需变形：她喜欢音乐，经常练习，也会弹琴。She ___ music. She ___ practises. She ___ play the piano.|likes;often;can|先找兴趣，再找频率，最后找能力。'
  ],
  oral:[
   ['说出表示兴趣的一个短语。','be interested in 等。'],['often 表示什么？','经常，描述频率。'],
   ['哪部分说明 Sandy 会弹琴？','can play the piano。'],['从哪里找到 Daniel 的兴趣？','段末 interested in science。'],
   ['常踢球就等于每天踢球吗？','不等于。'],['爱音乐就能证明弹琴好吗？','不能，还需要能力证据。'],
   ['can plays 怎么改？','can play。'],['be good in sport 按课文怎么说？','be good at sport。'],
   ['用英语介绍 Millie 的爱好。','Millie loves reading.'],['用两句话区别自己的爱好和能力。','I like music. I can sing. 等。']
  ]
 }
]
export const lesson={
 id:'reading',title:'Welcome to Class 1, Grade 7!',pages:'8–10',
 points:points.map(p=>p.rule),example:points.map(p=>p.sentence).join(' '),
 questions:[
  {prompt:'谁在向读者介绍新同学？',options:['Millie','Sandy'],answer:'Millie',explain:'开头的自我介绍与 my new classmates 指向同一位说话人。'},
  {prompt:'有人说 Daniel 喜欢音乐。怎样根据课文纠正？',options:['He likes sport.','He is interested in science.'],answer:'He is interested in science.',explain:'段末写了 Daniel 的兴趣。喜欢音乐的是 Sandy。'}
 ],
 recall:{prompt:'任选一位课文中的同学，遮住姓名，用英语介绍外貌、性格和爱好。请同伴猜名字，再指出课文中支持你判断的词句。最后用同样的方法介绍一位朋友。',criteria:['姓名与描述对应','用具体行为说明性格','区分兴趣和能力','不猜测文中未给出的年龄','用自己的话介绍朋友']},
 oralDimensions:[['概念',25],['原理',20],['边界',20],['易混',15],['应用',20]]
}
export const data={lessons:{reading:{tab:'认识新同学',points}}}
export const fills=Object.fromEntries(points.map(p=>['reading.'+p.id,p.fills.join('\n')]))
export const demos=Object.fromEntries(points.map(p=>[p.id,p.demo]))
const items=[
 ['自报姓名','我叫米莉。','先说“我的名字”。','My 修饰 name，名字只有一个，用 is。',[['主语','My name'],['系动词','is'],['表语','Millie.']]],
 ['介绍同学','这是西蒙。','用 This 开头。','介绍身边的一位同学用 This is。',[['主语','This'],['系动词','is'],['表语','Simon.']]],
 ['表达爱好','米莉爱读书。','love 后面用动词的 -ing 形式。','Millie 是一个人，love 加 s。',[['主语','Millie'],['谓语','loves'],['宾语','reading.']]],
 ['描写外貌','桑迪又高又苗条。','用 and 连接两个特点。','tall 和 slim 都说明外貌，前面共用 is。',[['主语','Sandy'],['系动词','is'],['表语','tall and slim.']]],
 ['观察细节','丹尼尔戴着眼镜。','戴眼镜用 wear glasses。','主语是 Daniel，wear 变为 wears。',[['主语','Daniel'],['谓语','wears'],['宾语','glasses.']]],
 ['描述头发','她留着长发。','用 have 的第三人称单数形式。','头发作为整体用 hair，前面不用 a。',[['主语','She'],['谓语','has'],['宾语','long hair.']]],
 ['说明频率','西蒙经常踢足球。','often 放在实义动词前。','often 表示经常，不代表每天。球类运动前不加 the。',[['主语','Simon'],['频率','often'],['谓语','plays'],['宾语','football.']]],
 ['说明能力','她钢琴弹得很好。','can 后用原形。','乐器前用 the，well 说明弹得怎么样。',[['主语','She'],['谓语','can play'],['宾语','the piano'],['方式','very well.']]],
 ['举例说明性格','丹尼尔总是乐于帮助别人。','always 放在 is 后。','ready to help others 表示乐意帮助别人，可以作为性格描述。',[['主语','Daniel'],['系动词','is'],['频率','always'],['表语','ready to help others.']]],
 ['综合介绍','我的新同学对科学感兴趣。','先说“我的新同学”，再用 be interested in。','classmate 是单数，用 is。in 后面接感兴趣的学科。',[['主语','My new classmate'],['系动词','is'],['表语','interested in science.']]]
]
export const topic={id:lesson.id,title:lesson.title,explanation:'从人名出发，先找外貌和性格，再找爱好和能力。用完整句介绍身边的同学。',sentences:items.map(([title,zh,hint,explanation,groups],i)=>{
 const chunks=groups.map(g=>g[1])
 return {id:unitId+'-'+lesson.id+'-s'+String(i+1).padStart(2,'0'),title,zh,hint,explanation,groups,chunks,en:chunks.join(' '),level:i<6?'基础':i<8?'提高':i===8?'难题':'综合应用'}
})}
