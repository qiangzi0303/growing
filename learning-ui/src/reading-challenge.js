// Unit 6, Seasons. Short excerpts and transfer tasks follow the Remotion lesson.
// Sources: 171110 reading A, 158049 cloze, and the two lesson transfer tasks.
export const reading = [
  {
    at:51, topic:'阅读 · 谚语含义', scene:'图书馆只剩两个免费课程名额。哪种做法体现了这句谚语的意思？',
    passage:'“Make hay while the sun shines.” You can only dry hay on sunny days.',
    stem:'Mia should ___ while places are available.',
    choices:['buy some hay','sign up now','wait for summer','check the weather'], answer:'sign up now',
    errors:{'buy some hay':'你抓住了草料这个物品。想想农民为什么要趁晴天行动。','wait for summer':'季节是故事背景。等到夏天，名额还一定在吗？','check the weather':'晴天是农民需要的条件。换成米娅，她现在拥有什么机会？'},
    hint:'把晴天和剩下的名额放在一起想，哪种行动能把握机会？',why:'晴天和剩余名额都可能很快消失。sign up now 表示趁有机会马上报名。'
  },
  {
    at:133, topic:'阅读 · 栏目判断', scene:'四个网页栏目中，哪个最适合这段介绍？',
    passage:'Every season brings special things—flowers in spring, sunshine in summer, colourful leaves in autumn, and snow in winter.',
    stem:'Find this article under ___.',choices:['history','health','technology','nature'],answer:'nature',
    errors:{history:'春夏秋冬有顺序，但文中没有讲过去的事件。',health:'阳光可能让你想到健康，原文还写了花、树叶和雪。',technology:'找找文中有没有发明、设备或技术应用的证据。'},
    hint:'四季里列出的事物有什么共同点？',why:'花、阳光、彩叶和雪是四季的自然现象，四个栏目中 nature 最合适。'
  },
  {
    at:163,topic:'阅读 · 文章主旨',scene:'把开头和结尾连起来看，哪一个标题能覆盖两处信息？',
    passage:'People have created fun sayings and expressions about these seasons. … Seasonal sayings and expressions are like little bits of wisdom in fun words.',
    stem:'The best title is “___”.',
    choices:['冬季的雪','晴天怎样晒草','四季谚语里的生活智慧','四季的天气记录'],answer:'四季谚语里的生活智慧',
    errors:{冬季的雪:'这只写了一个季节，开头提到的是多个季节。',晴天怎样晒草:'这是夏季的一个例子，不能概括另外三个季节。',四季的天气记录:'范围覆盖了四季，但还缺少结尾 wisdom 所表达的内容。'},
    hint:'标题要同时照顾 sayings 和 wisdom 两个词。',why:'开头点明季节表达，结尾说明这些表达蕴含智慧。两处线索一起决定主旨。'
  },
  {
    at:253,topic:'完形 · 跨段定位',scene:'找出最后一站，照抄材料中的一个英文地名。',
    passage:'I live in Malaysia. … Last winter, I went to America with my family. Our last stop was California.',
    stem:'Our last stop was ___.',answer:'california',display:'California',
    errors:{malaysia:'这是作者居住的地方，题目问旅行的最后一站。',america:'这是旅行到达的国家。再找更具体的地点。'},
    hint:'定位 last stop，检查后面的地名拼写。',why:'作者住在 Malaysia，去了 America，最后一站由 last stop 明确指出。'
  },
  {
    at:314,topic:'完形 · 下句照应',scene:'根据后一句，在空格中填一个表示天气现象的名词。',
    passage:'I love rainy days because after it rains, I can enjoy the blue sky and the fresh air.',
    stem:'It has a tropical climate with a lot of ___.',answer:'rain',
    errors:{rainy:'意思方向对了，但填进去的是形容词。of 后面还缺一个名词。',rains:'你抄到了后一句的谓语。这里说的是总体降水量。',snow:'后面描述了作者喜欢的天气，看看实际写的是哪一种。'},
    hint:'从描述天气的形容词找出相应的不可数名词。',why:'rainy days 和 after it rains 都指向降雨。a lot of 后用表示雨水的名词 rain。'
  },
  {
    at:354,topic:'完形 · 前后段照应',scene:'作者在家乡见雪的频率是多少？注意两段写的是不同地点。',
    passage:'At home, even winter is very warm. … In California, it was my first time to see snow.',
    stem:'Back home, I had ___ seen snow before that trip.',
    choices:['often','never','always','sometimes'],answer:'never',
    errors:{often:'经常见到过，就很难解释后文的第一次。',always:'这是频率很高的说法。请回到加州的经历找依据。',sometimes:'哪怕偶尔见过一次，也会影响后文 first time 的含义。'},
    hint:'假如这趟旅行是第一次，那么出发前见过几次？',why:'加州是第一次见雪，所以此前在家乡一次也没有见过。这里有证据支持 never。'
  },
  {
    at:432,topic:'完形 · 并列动词',scene:'用括号内的词补全拍照的动作，注意前面两个动词。',
    stem:'I ran in the snow, made snowballs and ___ (take) photos.',answer:'took',
    errors:{take:'搭配正确。再比较 ran 和 made 的时间。',taken:'这个形式需要相应的助动词，前面两个动作都是独立的过去式。',taked:'时间判断正确，但这里的动词不规则变化。'},
    hint:'and 连接三个并列动作，最后一个也要用过去式。',why:'ran、made 和 took 讲同一次过去的经历。take photos 变为 took photos。'
  },
  {
    at:485,topic:'完形 · 时间表达',scene:'用 spend 或 stay 的过去式填空。两种意思都符合这段游记。',
    passage:'Last winter, my aunt drove us to a park to ski. We played in the snow all day.',
    stem:'We ___ the whole day in the park.',answer:'spent',also:['stayed'],
    errors:{spend:'动词意思通顺，但这是去年冬天的经历。',stay:'可以表达停留。再检查故事发生的时间。',cost:'这里的主语是人，讲一家人在公园做了什么。',paid:'后面是时长，文中没有付款这件事。'},
    hint:'一个词表示度过这段时间，另一个表示在这里停留。任选其一，检查过去式。',why:'spent 表示度过一天，stayed 表示待了一整天。the whole day 可直接作时间状语，两种都成立。'
  },
  {
    at:519,topic:'完形 · 让步关系',scene:'填入以 a 开头的连词，突出累了却依然玩得开心。',
    stem:'___ I was tired, I had a lot of fun.',answer:'although',display:'Although',fallback:'请检查首字母和拼写。空格需要能引出让步从句的连词。',
    errors:{because:'累不是开心的原因。想想后半句是否出乎意料。',but:'这里空格在第一句的开头。比较一下连接词在两句话之间的情况。',though:'意思成立。本题限定以 a 开头，请换用同义连词。',and:'两件事之间有预期落差，单纯并列没有表达出来。'},
    hint:'找一个能引出“虽然很累”这个从句、以 a 开头的连词。',why:'Although 引出让步从句，后面直接接主句。英语里这里不再另加 but。'
  },
  {
    at:641,topic:'迁移 · 句间转折',scene:'这次空格在两句话之间。摔倒后还想再试，哪个词最能突出反差？',
    stem:'I fell twice, ___ I still wanted to try again.',choices:['so','because','but','or'],answer:'but',
    errors:{so:'摔倒不是想再试的直接原因。still 提醒你结果出乎意料。',because:'后半句没有解释摔倒的原因。',or:'摔倒和想再试都发生了，不是二选一。'},
    hint:'比较前半句的困难和后半句的坚持，找表示转折的并列连词。',why:'still 表示仍然。but 连接两句，突出摔倒了却还想再试。'
  }
];
