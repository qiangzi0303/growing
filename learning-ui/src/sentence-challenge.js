// Follow the workbook explanations with parallel examples.
export const sentences = [
  {
    at:14,topic:'双宾语 · 接收者',scene:'叔叔给莉莉买了块新手表。抄出间接宾语。',
    passage:'Her uncle bought Lily a new watch.',stem:'The watch was for ___.',answer:'lily',display:'Lily',
    errors:{watch:'这是买来的东西。间接宾语指收东西的人。',uncle:'这是付钱的人，题目问收礼物的人。'},
    hint:'先找到 bought，再找它后面表示人的词。',why:'Lily 回答“给谁”，是间接宾语。a new watch 回答“买了什么”，是直接宾语。'
  },
  {
    at:102,topic:'双宾语 · 划分词组',scene:'学校给了学生一些手套。哪种切分能完整保留两个宾语？',
    passage:'The school offered us some gloves.',stem:'offered 后面应划分为 ___。',
    choices:['us some / gloves','us / some gloves','us / some / gloves','us some gloves 一整块'],answer:'us / some gloves',
    errors:{'us some / gloves':'some 说明手套的数量，应该和它修饰的名词一起读。','us / some / gloves':'数量词没有单独充当收到的物品。','us some gloves 一整块':'试着分开问“给谁”和“给了什么”。'},
    hint:'先确定接收者，再把礼物和它的修饰词一起圈起来。',why:'us 是接收者，some gloves 是物品。名词前的数量词属于同一个词组。'
  },
  {
    at:149,topic:'主谓 · 找谓语',scene:'抄出表示风的动作的一个单词，别把方式和时间一起抄进来。',
    passage:'The strong wind blew hard last night.',stem:'谓语动词是 ___。',answer:'blew',
    errors:{wind:'这是发出动作的事物。',hard:'这个词说明动作的程度。',blow:'意思对了，请保留原句里表示过去的形式。'},
    hint:'哪个词说出了风做了什么？保留原文拼写。',why:'blew 是 blow 的过去式。hard 和 last night 是状语，主干是 The wind blew。'
  },
  {
    at:192,topic:'主谓宾 · 宾语范围',scene:'小心，词很多不等于宾语很多。选出动词后的完整宾语。',
    passage:'The lake holds a large amount of water.',stem:'完整宾语是 ___。',
    choices:['water','a large amount','the lake','a large amount of water'],answer:'a large amount of water',
    errors:{water:'你找到了核心事物，但漏掉了说明数量的部分。','a large amount':'数量已经有了，还缺“什么东西”的信息。','the lake':'这是动作的主体，在 holds 前面。'},
    hint:'用一个代词代替 holds 后面的内容，看看哪些词应当一起被替换。',why:'a large amount of water 整体回答“容纳了什么”，它只占一个宾语位置。'
  },
  {
    at:239,topic:'主系表 · 系动词',scene:'从原句中抄出连接 the music 和 soft 的动词。',
    passage:'The music sounds very soft.',stem:'The music ___ very soft.',answer:'sounds',
    errors:{soft:'这是音乐的特点。',very:'这个词说明程度。',sound:'找对了动词，检查单数主语后的词尾。'},
    hint:'想一想哪一个词可以换成 is，句子的主干仍然成立。',why:'sounds 连接主语和它的特点。soft 是表语，very 只修饰 soft。'
  },
  {
    at:287,topic:'名词作表语',scene:'教练成了我们的朋友。句末的名词短语起什么作用？',
    passage:'Our coach became our friend.',stem:'our friend 是 ___。',
    choices:['表语','直接宾语','间接宾语','宾语补足语'],answer:'表语',
    errors:{直接宾语:'became 表示身份变化，没有作用到另一个对象上。',间接宾语:'句子中没有送东西或接收东西的人。',宾语补足语:'先检查 became 后有没有一个独立宾语供它补充说明。'},
    hint:'判断教练和朋友是同一个人还是两个人。',why:'became 是系动词，our friend 说明主语的新身份。名词短语也能作表语。'
  },
  {
    at:380,topic:'宾语补足语 · 形容词',scene:'抄出说明门处于什么状态的一个词。',
    passage:'We found the door open.',stem:'The door was ___.',answer:'open',
    errors:{door:'这是被描述的物品。',found:'这是我们做的动作。',opened:'这里描述的是状态，请保留原句词形。'},
    hint:'先找到 found 的宾语，再找描述它的词。',why:'open 说明 the door 是开着的，因此在原句中作宾语补足语。'
  },
  {
    at:487,topic:'宾语补足语 · 动作',scene:'把原句中真正做出 carry 这个动作的人选出来。',
    passage:'The teacher helped the boys carry the boxes.',stem:'___ carried the boxes with help.',
    choices:['the teacher','the boxes','the boys','the parents'],answer:'the boys',display:'The boys',
    errors:{'the teacher':'老师提供帮助。题目要找接受帮助并搬箱子的人。','the boxes':'箱子是被搬走的物品。','the parents':'原句没有提到家长。'},
    hint:'把 helped 后面的人和紧跟着的动作单独连成一句话。',why:'the boys 是 helped 的宾语，carry the boxes 补充说明男孩们做的动作。'
  },
  {
    at:596,topic:'综合 · 状态变化',scene:'天色渐暗。用括号里的词补全句子，表示天空变得怎么样。',
    stem:'The sky grew ___ (dark).',answer:'dark',fallback:'这里没有比较两个时刻的天色，检查描述天空的形容词原级。',
    errors:{darkly:'副词通常修饰动作。这里需要说明天空本身的状态。',darkness:'这是名词，题目需要表示天色变化的形容词。'},
    hint:'把 grew 换成 became，再找描述天空的形容词。',why:'grew 在这里表示“变得”，后接形容词 dark 作表语。句型是主系表。'
  },
  {
    at:645,topic:'综合 · 双宾语与宾补',scene:'两句话里都出现了 made 和 Mia。哪句表示米娅获得了新的身份？',
    passage:'① The club made Mia captain.\n② The club made Mia a cake.',
    stem:'符合要求的是 ___。',choices:['仅第②句','两句都是','两句都不是','仅第①句'],answer:'仅第①句',
    errors:{'仅第②句':'收到一样东西和成为某个角色是两种关系。',两句都是:'made 后面的两个名词不一定都在说明身份。',两句都不是:'试着分别说“米娅是队长”和“米娅是蛋糕”，哪句合理？'},
    hint:'能用“Mia is …”说清新身份的那一句，最后一个词作宾补。',why:'① 中 captain 说明 Mia 的身份，是宾补。② 中 Mia 是接收者，a cake 是收到的物品，构成双宾语。'
  }
];
