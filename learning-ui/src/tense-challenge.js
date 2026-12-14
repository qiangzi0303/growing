// Stop just before the film puts each worked example on the board.
// The exercises use different verbs so that the examples never supply the answer.
export const questions = [
  {
    at:40.7, topic:'一般现在时', scene:'每天早上，闹钟一响，小黑就把它藏起来。',
    stem:'Xiaohei ___ his alarm clock every morning.', answer:'hides',
    choices:['hide','hid','hides','is hiding'],
    errors:{hide:'时间判断对了。主语是小黑一个人，动词还要和主语配合。',hid:'这是过去式，句子说的是每天的习惯。','is hiding':'这个形式像在直播。every morning 强调的是反复发生。'},
    hint:'把 Xiaohei 换成 he，再检查动词的词尾。', why:'every morning 表示习惯。Xiaohei 是第三人称单数，hide 加 s。'
  },
  {
    at:74.4, topic:'一般过去时', scene:'昨天，小黑居然把闹钟带到了学校。',
    stem:'He ___ (take) his alarm clock to school yesterday.', answer:'took',
    errors:{take:'这是原形。yesterday 把事情放在了过去。',taked:'时间判断对了，但这个动词不按加 ed 的规则变化。',taken:'这是过去分词，不能单独在这里作谓语。'},
    hint:'事情昨天就结束了。回想这个不规则动词的第二种形式。', why:'yesterday 指向已结束的过去，take 的过去式是 took。'
  },
  {
    at:109, topic:'一般将来时', scene:'小黑向妈妈保证，明天他一定会早起。',
    stem:'“I promise I ___ up early tomorrow!”', answer:'will get',
    choices:['got','will get','will gets','have got'],
    errors:{got:'这是回顾过去，可明天还没到。','will gets':'时间看对了。助动词后面的动词不再随人称变化。','have got':'这是说到现在已有的结果。承诺指向将来。'},
    hint:'先找明天，再看表示将来的助动词后面是否保留了原形。', why:'从现在看明天，用 will 加动词原形。get up 表示起床。'
  },
  {
    at:140.6, topic:'现在进行时', scene:'快看，小黑正在追那只抢走作业的鹅！',
    stem:'Look! He ___ (run) after the goose now.', answer:'is running',
    errors:{running:'只有动作部分，前面还缺与 he 搭配的 be 动词。','is runing':'时间和助动词都选对了。检查重读闭音节末尾的辅音。',runs:'这个形式说的是习惯。Look! 提醒你看正在发生的事。','are running':'动作写对了，主语 he 只有一个人。'},
    hint:'用现在的 be 动词和动词的进行形式。注意末尾辅音要双写。', why:'he 搭配 is。run 双写 n 再加 ing，合起来是 is running。'
  },
  {
    at:171.6, topic:'过去进行时', scene:'昨天八点，妈妈进门时，小黑正躲在桌子底下写作业。',
    stem:'He ___ his homework when Mum walked in.', answer:'was doing',
    choices:['is doing','has done','were doing','was doing'],
    errors:{'is doing':'进行的状态对了，时间却还在现在。妈妈是昨天进门的。','has done':'这里要描述进门那一刻正在做什么，并非到现在的结果。','were doing':'时间和状态都对了，再看看 he 是单数还是复数。'},
    hint:'妈妈进门是一个时间点，写作业是当时正在持续的背景动作。', why:'walked in 把镜头定在过去。主语是 he，用 was doing 描述当时的动作。'
  },
  {
    at:207.7, topic:'过去将来时', scene:'上周一小黑说，他第二天会把鹅送回农场。用情态动词转述当时的承诺。',
    stem:'He said he ___ (send) the goose back the next day.', answer:'would send',
    errors:{'will send':'你站在现在看将来。这里要站在他上周说话的时刻往后看。','would sent':'前面已经表示了从过去看将来，后面的动词要保留原形。',sent:'这表示送回去的动作已经发生。这里转述的是当时的计划。'},
    hint:'把直接引语里的 will 换成过去形式，后面接原形。', why:'said 是过去的起点，the next day 比它晚。用 would send。'
  },
  {
    at:244.9, topic:'现在完成时', scene:'到现在为止，那只鹅已经吃掉三本练习册了。',
    stem:'The goose ___ three workbooks so far.', answer:'has eaten',
    choices:['has eaten','ate','have eaten','has ate'],
    errors:{ate:'这是一般过去时。so far 统计的是直到现在的总数。','have eaten':'过去分词对了，但主语是那一只鹅。','has ate':'助动词选对了，后面需要过去分词，不能用过去式。'},
    hint:'判断主语单复数，再找表示“吃”的第三种动词形式。', why:'so far 表示截至现在，单数主语用 has，eat 的过去分词是 eaten。'
  },
  {
    at:287, topic:'过去完成时', scene:'昨晚小黑回到家时，鹅早已离开。用完成时强调先后。',
    stem:'By the time he got home, the goose ___ (leave).', answer:'had left',
    errors:{left:'这个词单独使用只表过去。题目要求突出在他到家前就已完成。','has left':'你把参照点放在了现在。小黑到家也是过去的事。','had leaved':'参照点找对了。这个动词的过去分词是不规则变化。'},
    hint:'找到过去的参照点 got home，再用过去的助动词和过去分词。', why:'先离开，后到家。got home 已在过去，比它更早的动作写作 had left。'
  },
  {
    at:324.8, topic:'综合 · 习惯与此刻', scene:'平时妈妈做饭，今天镜头一转，小黑正在下厨。',
    stem:'Mum usually cooks, but right now Xiaohei ___ dinner.', answer:'is making',
    choices:['makes','made','is making','was making'],
    errors:{makes:'你跟着前半句的 usually 走了。but 后面换了时间。',made:'这是过去式。right now 指的是此时此刻。','was making':'进行状态正确，但这里没有过去的时间点。'},
    hint:'只看 but 后面的主语和时间，想想直播镜头里的动作。', why:'usually 只管前半句。后半句 right now 强调此刻，用 is making。'
  },
  {
    at:339.4, topic:'综合 · 两个过去动作', scene:'昨天，小黑端出晚餐之前，鹅就已经把甜点偷走了。用完成时突出更早的动作。',
    stem:'The goose ___ (steal) the dessert before he served dinner.', answer:'had stolen',
    errors:{stole:'这个词只表示过去，题目还要求突出之前就已经完成。','has stolen':'别站在现在回看。端出晚餐已经是过去的事。','had stole':'时间选对了，后面要用过去分词，不能用过去式。'},
    hint:'先圈出 served，再回想 steal 三种形式里的最后一种。', why:'偷走甜点早于 served dinner。用 had 加 steal 的过去分词 stolen。'
  }
];

