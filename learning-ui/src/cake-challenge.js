// The cake story: follow the characters before identifying the structure.
export const cake = [
  {
    at:33, topic:'主谓 · 找主语',scene:'蛋糕快迟到了！从台词里抄出跑起来的那个人名。',
    passage:'Tom runs.',stem:'Who runs? ___',answer:'tom',display:'Tom',
    errors:{runs:'这个词告诉我们做了什么，问题问的是谁。',ben:'小白还没出场。只看这一句中出现的人名。'},
    hint:'把动作遮住，剩下的单词就是动作的发出者。',why:'Tom 是主语，runs 是谓语。没有宾语也能说清这件事。'
  },
  {
    at:75,topic:'主谓宾 · 动作对象',scene:'小黑做出了什么？选出完整的宾语。',
    passage:'Tom made a cake.',stem:'宾语是 ___。',choices:['Tom','a cake','made','made a cake'],answer:'a cake',
    errors:{Tom:'这是做东西的人。题目要找做出来的东西。',made:'这个词只表示动作。','made a cake':'你把动作也圈进去了，只留下回答“什么”的部分。'},
    hint:'试着问 What did Tom make? 保留名词前的冠词。',why:'Tom 做了一个蛋糕。made 表动作，a cake 整体是宾语。'
  },
  {
    at:126,topic:'双宾语 · 接收者',scene:'要给寿星写贺卡。抄出收到蛋糕的那个人名。',
    passage:'Tom made Ben a cake.',stem:'The cake is for ___.',answer:'ben',display:'Ben',
    errors:{tom:'这是做蛋糕的人。贺卡要写给收礼物的人。',cake:'这是礼物本身。题目找收礼物的人。'},
    hint:'动作后面紧挨着的那个人，和最后的礼物是两个不同角色。',why:'Ben 是间接宾语，表示给谁做。a cake 是直接宾语，表示做了什么。'
  },
  {
    at:157,topic:'主系表 · 状态',scene:'如果把笑脸贴到开心的人脸上，happy 在句子里是什么成分？',
    passage:'Ben is happy.',stem:'happy 是 ___。',choices:['主语','直接宾语','宾语补足语','表语'],answer:'表语',
    errors:{主语:'happy 描述一种状态，没有说是谁。',直接宾语:'句子没有一个动作作用在 happy 上。',宾语补足语:'先找找 is 后面有没有一个被描述的宾语。'},
    hint:'把 is 看成桥，桥后面的词说明桥前面的人怎么样。',why:'is 是系动词，happy 直接说明主语 Ben 的状态。'
  },
  {
    at:204,topic:'宾语补足语 · 描述谁',scene:'小黑又抢走了笑脸！抄出真正开心的人名。',
    passage:'Tom made Ben happy.',stem:'___ was happy.',answer:'ben',display:'Ben',
    errors:{tom:'句首的人让别人开心。找发生状态变化的人。',happy:'这是状态，空格里要填人物。',made:'这是表示“使”的动词。'},
    hint:'试着把 made 后面的两个词连成“某人很开心”。',why:'Ben 是宾语，happy 说明 Ben 的状态，是宾语补足语。'
  },
  {
    at:259,topic:'双宾语与宾补 · 关系',scene:'这次魔法只许选一个解释。小白和蛋糕是什么关系？',
    passage:'Tom made Ben a cake.',stem:'这句表示 ___。',choices:['小白变成蛋糕','小白做了蛋糕','小黑给小白做蛋糕','小黑吃掉蛋糕'],answer:'小黑给小白做蛋糕',
    errors:{小白变成蛋糕:'试着判断后面的名词是礼物，还是人物的新身份。',小白做了蛋糕:'谁发出了 made 这个动作？回到句首。',小黑吃掉蛋糕:'句中写的是制作，找不到吃掉的动作。'},
    hint:'用“给谁做了什么”检验人物和物品的关系。',why:'在生日情境中，Ben 收到 a cake。两者是两个宾语，蛋糕没有描述人的身份。'
  },
  {
    at:303,topic:'双宾语 · 宾格',scene:'小白说“她递给我一把剪刀”。用 I 的宾格填空。',
    stem:'She handed ___ a pair of scissors.',answer:'me',fallback:'请检查人称和格。这里要填第一人称单数的宾格。',
    errors:{i:'这是主格，适合当动作的发出者。',my:'这是表示所属的词，后面要跟所拥有的东西。',mine:'这个词表示“我的东西”，此处要填写接收者。'},
    hint:'想想“给我”在 give 后面怎样说。',why:'handed 后先放接收者 me，再放物品 a pair of scissors。一把剪刀也可以出现在双宾语句中。'
  },
  {
    at:329,topic:'主系表 · 感官动词',scene:'小黑想先吃蛋糕。用 good 的正确形式描述他的建议听起来怎么样。',
    stem:'His suggestion sounds really ___ (good).',answer:'good',fallback:'这里描述建议本身。检查形容词的拼写，不需要比较级。',
    errors:{well:'这里评价建议的性质，不是在描述听这个动作做得怎么样。',really:'表示程度的词已经有了，还缺评价本身。'},
    hint:'把 sounds 换成 is，试读这个评价。',why:'sounds 在这里是系动词。really 修饰形容词 good，good 说明主语 suggestion。'
  },
  {
    at:353,topic:'宾补 · 房间的状态',scene:'谁乱成了一团？选择能保留原句中状态关系的说法。',
    passage:'He found my room in a mess.',stem:'___ was in a mess.',
    choices:['he','my room','his room','the cake'],answer:'my room',display:'My room',
    errors:{he:'这是发现问题的人，不一定是状态混乱的人。','his room':'你找到了房间，但换了主人。检查原句的物主代词。','the cake':'故事里有蛋糕，句子里却没有这个信息。'},
    hint:'把 found 后面的名词短语与最后的状态连起来读。',why:'my room 是宾语，in a mess 说明它的状态，是宾语补足语。'
  },
  {
    at:371,topic:'综合 · 五种句型',scene:'换一道甜点收尾。老师让小黑选出“主语＋谓语＋宾语＋宾语补足语”的句子。',
    stem:'符合要求的是 ___。',choices:['We laughed','The pie tasted sweet','We made Sam a pie','The pie made Sam smile'],answer:'The pie made Sam smile',
    errors:{'We laughed':'这里只有发出动作的人和动作，找不到宾语。','The pie tasted sweet':'甜描述的是句首的主语。','We made Sam a pie':'人收到了一份甜点。试问甜点能否描述这个人做了什么。'},
    hint:'找一个人和一个由这个人做出的动作，把它们连成小句。',why:'Sam 是宾语，smile 是 Sam 做出的动作。Sam smiles. 能说通，所以 smile 是宾语补足语。'
  }
];
