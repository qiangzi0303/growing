// Staged data only. Never replace the Grade 8 numeric Unit 1 entry.
export const unitId = 'english-7a-01'
const greeting = {
  id:'time', title:'傍晚见面怎么说？',
  rule:'碰面时可按时段选 Good morning、Good afternoon 或 Good evening。朋友间可以只说 Morning! 等。Good night 通常用于告别或道晚安。',
  pitfall:'看到天黑就选 Good night 会忽略交际目的。先想是刚见面还是将分别。',
  sentence:'Good evening, Ms Li!', translation:'李老师，晚上好！',
  explain:'晚上七点，学生刚到校门口迎接老师。此时要开启交谈，用 evening。演出结束各自回家，才可以道晚安。',
  animation:{kind:'compare',actors:['Ms Li','Tim'],labels:['校门口相遇','一起看演出','散场分别']},
  demo:{type:'sentence',before:'Good [evening], Ms Li!',beforeZh:'李老师，晚上好！',after:'Good [night], Ms Li!',afterZh:'李老师，晚安！',note:'同一个晚上，第一句用于迎接老师，第二句用于分别。决定用词的还有见面或告别这一步。'},
  rows:[
    ['早上八点到校，怎样问候老师？','Good morning!|Good night!|Good evening!','八点到校是早晨见面。'],
    ['下午三点在图书馆遇见同学，选带时段的问候。','Good afternoon!|Good morning!|Good night!','下午见面用 afternoon。'],
    ['晚上七点第一次见到来访的客人，你说什么？','Good evening!|Good night!|Good afternoon!','客人刚到，先表示欢迎。'],
    ['准备睡觉时，怎样向家人道晚安？','Good night!|Good evening!|Good morning!','睡前道别用 night。'],
    ['朋友说 Morning! 他省去了哪个词？','Good|Very|Hello','Morning! 是 Good morning! 的口语简略形式。'],
    ['午后同学说 Afternoon! 你怎样用完整形式回应？','Good afternoon!|Good evening!|Good night!','根据前一句补全问候。'],
    ['晚上刚接通视频，先说哪句？','Good evening!|Good night!|See you tomorrow!','视频刚接通，谈话还没有结束。'],
    ['哪个场合最适合说 Good night？','睡前告别|早晨迎客|晚上迎客','用于结束交流或准备睡觉。'],
    ['不知道异地朋友当地时间，哪句开场最稳妥？','Hello!|Good morning!|Good night!','Hello 不依赖时段。'],
    ['晚会迎客和散场告别依次用哪两个词搭配 Good？','evening, night|night, evening|morning, afternoon','同一时段，先问候再道别。']
  ],
  fills:[
    '上午九点见到老师：Good ___, Mr Wu!|morning|上午用 morning。',
    '午后三点同学将 Good afternoon 简化为一个词：___!|Afternoon|只保留时段词。',
    '晚上八点迎接客人，用带时段的问候：Good ___!|evening|夜间相遇用 evening。',
    '将睡前对话中用错的 evening 改成一个词：Good ___, Mum!|night|道晚安用 Good night。',
    '晚上同一场活动，开场与散场各填一词。Good ___, everyone! / Good ___, see you tomorrow!|evening;night|先迎接大家，再道晚安。'
  ],
  oral:[
    ['说出下午见面时的完整问候。','Good afternoon.'],['Morning 在对话开头表示什么？','早上好。'],
    ['为何晚上见面和离开用词不同？','问候开启交谈，晚安常结束交谈。'],['把同学间的 Morning! 说完整。','Good morning!'],
    ['不清楚对方时区，用什么问候？','Hi 或 Hello 等。'],['晚上刚见面一定用 Good night 吗？','不用，Good evening 或 Hello 更合适。'],
    ['下午三点说 Good morning 有何问题？','时段不对，改用 afternoon。'],['Night! 与 Evening! 一般在什么时机说？','前者常告别，后者见面。'],
    ['用带时段的英语欢迎傍晚到访的林老师。','Good evening, Mr Lin! 等。'],['和朋友约好明早再见，现在睡觉，怎么说？','Good night! See you tomorrow. 等。']
  ]
}
const naming = {
  id:'name',title:'介绍姓名和常用称呼',
  rule:'I’m 或 My name is 后面接姓名。想让对方用另一个名字称呼你，可以说 You can call me … 或 I go by …。',
  pitfall:'call 后面用宾格 me，不能用主格 I。go by 后直接接常用名，不加 me。',
  sentence:'My name is Li Yue. You can call me May.',translation:'我叫李悦。你可以叫我梅。',
  explain:'第一句给出姓名，第二句告诉同学以后怎样称呼她。两句说的是同一个人。回应时可以说 Nice to meet you, May!',
  animation:{kind:'sequence',actors:['May','Ben'],labels:['姓名牌 Li Yue','想用的称呼 May','同学回应 May']},
  demo:{type:'sentence',before:'[You can call me] May.',beforeZh:'你可以叫我梅。',after:'[I go by] May.',afterZh:'我平时叫梅。',note:'前一句向听者提出称呼建议，后一句说明惯用名。人称从 you 换为 I，名字没有变。'},
  rows:[
    ['别人问 What’s your name? 最直接的回答是？','I’m Lin Tao.|I’m fine.|I’m twelve.','问的是姓名，不是身体状况或年龄。'],
    ['My name ___ Tom.','is|am|are','主语 name 是单数。'],
    ['You can call ___ Anna.','me|I|my','call 的宾语用 me。'],
    ['I go ___ Leo.','by|at|on','go by 接常用名。'],
    ['You can call me Lily. 她希望你怎样称呼她？','Lily|Lucy|Amy','call me 后的名字就是建议的称呼。'],
    ['介绍自己选哪一句？','I am Ken.|I is Ken.|Me am Ken.','主语 I 搭配 am。'],
    ['初次见面，对方说 Nice to meet you. 如何回应？','Glad to meet you too.|Good night.|My hobby is art.','too 表示我也如此。'],
    ['I go by Sue. 哪一句也能说明常用称呼？','You can call me Sue.|You can call Sue.|I call you Sue.','call me 表示称呼我。'],
    ['My name is Wang Lei. I go by Ray. 这里有几个说话人？','一个|两个|三个','两种名字都指说话人。'],
    ['同学说 I go by Ben. 怎样称呼他并问好？','Hello, Ben!|I am Ben.|My name is Ben.','点名问候他，不是介绍自己。']
  ],
  fills:[
    '用 be 的完整形式：I ___ Eva.|am|主语 I 用 am。',
    '用一个宾格代词表示“我”：You can call ___ Max.|me|动词 call 后用宾格。',
    '用介词补全“我平时叫乔”：I go ___ Joe.|by|go by 表示叫作。',
    '只改一处人称错误：You can call I Sam. 把 I 改为 ___。|me|I 作主语，me 作宾语。',
    '介绍姓名并说出常用名，各填一词：My name ___ Zhou Lin. I go ___ Lynn.|is;by|name 用 is，常用名由 go by 引出。'
  ],
  oral:[
    ['问陌生同学姓名可以怎么说？','What’s your name? 等。'],['I go by Amy 中 Amy 是什么？','说话人的常用名。'],
    ['为什么 My name is 中不用 am？','主语是 name，不是 I。'],['把 I go by Leo 换成给对方的建议。','You can call me Leo.'],
    ['我想介绍自己，I call you Ben 合适吗？','不合适，说的是我称呼对方。'],['I’m twelve 回答的是姓名吗？','不是，回答年龄。'],
    ['改正 You can call I Ann 并说明理由。','I 改 me，宾语用宾格。'],['I go by me Jim 应去掉哪个词？','去掉 me，by 后直接接名字。'],
    ['介绍自己的姓名和常用名。','姓名与称呼均明确，表达合理即可。'],['新同学说 I go by Pat，你如何用这个名字回应？','Nice to meet you, Pat! 等。']
  ]
}
const points=[greeting,naming]
export const lesson={
  id:'greetings',title:'初次见面，如何打招呼和介绍自己？',pages:'6–7',
  points:points.map(p=>p.rule),example:points.map(p=>p.sentence).join(' '),
  questions:[
    {prompt:'晚上到校观看演出，刚见到王老师。',options:['Good night, Mr Wang!','Good evening, Mr Wang!'],answer:'Good evening, Mr Wang!',explain:'见面用 evening。'},
    {prompt:'I go by Jack. 哪句表达了相近的称呼意愿？',options:['You can call me Jack.','I call you Jack.'],answer:'You can call me Jack.',explain:'me 指说话人。'}
  ],
  recall:{prompt:'傍晚在新生见面会上介绍自己，告诉同学如何称呼你，散场时再道别。解释两次问候为什么不同。',criteria:['按场合选择见面语和告别语','用自己的例子给出姓名和常用称呼','解释 call me 或 go by 的结构','说出把晚安用作迎客语的问题']},
  oralDimensions:[['概念',25],['原理',20],['边界',20],['易混',15],['应用',20]]
}
export const data={lessons:{greetings:{tab:'见面问候',points}}}
export const fills=Object.fromEntries(points.map(p=>['greetings.'+p.id,p.fills.join('\n')]))
export const demos=Object.fromEntries(points.map(p=>[p.id,p.demo]))
