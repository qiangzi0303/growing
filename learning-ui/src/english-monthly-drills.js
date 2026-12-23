// December Unit 7 grammar paper + Unit 5/6 dictation review. Minimal viable version:
// reuses the math/physics two-question retest pattern; unit-level granularity (no fine node ids yet).
export const drills = [
 {no:1, unit:'english-8a-07', node:'unit-daily', title:'双宾语和双宾补句型怎么判断',
  reason:'先看动词后面是不是“给谁什么”，再看补语是不是在说宾语是什么或怎么样。',
  lesson:'SVOO（双宾语）：give/show/tell + 人 + 物，意思是“给某人某物”。SVOC（宾补）：find/make/keep + 宾语 + 补语，补语说明宾语的状态。看到 and 连接的两个动词短语，要先确认哪个该用哪种结构，不能直接套用上一句的形式。',
  recall:'“给某人一本书”和“发现某人很友好”，这两种说法里动词后面各跟几个成分？'},
 {no:2, unit:'english-8a-07', node:'unit-daily', title:'系动词后面要接什么',
  reason:'系动词（look/sound/feel/taste/smell等）后面跟形容词做表语，不能跟副词。',
  lesson:'He looks happy（不是 happily）。系动词本身没有动作意义，是用来连接主语和表语的，表语说明主语的性质或状态，所以用形容词。',
  recall:'如果系动词后面出现了一个以 -ly 结尾的词，大概率是哪里错了？'},
 {no:3, unit:'english-8a-07', node:'unit-daily', title:'连词 and / or 怎么选',
  reason:'and 表并列递进，or 表选择或否定句中的“也不”。',
  lesson:'前后两个分句是同一方向的补充用 and；前后是两个可能性中选一个，或者否定句里表示“也不”用 or。先看前一句是不是否定句，否定句后面常接 or。',
  recall:'一个句子是肯定还是否定，会怎样影响 and 和 or 的选择？'},
 {no:4, unit:'english-8a-07', node:'unit-daily', title:'原因状语从句的词形变化',
  reason:'cause 是动词“导致”，caused 是过去分词作后置定语或谓语，要看句子时态和语态。',
  lesson:'pollution caused by cars 表示“由汽车导致的污染”，caused 在这里是过去分词作定语，等于 which is caused by。如果前面已经有了主语和谓语，这里多半要用分词形式而不是动词原形。',
  recall:'一个空前面已经有主语和谓语动词了，这个空还能再填一个动词原形吗？'},
 {no:5, unit:'english-8a-07', node:'unit-daily', title:'时态：一般过去时 vs 一般现在时',
  reason:'spoke 和 speaks 的选择要看整句话描述的是过去发生的事还是习惯性/客观事实。',
  lesson:'如果句子里有明确的过去时间状语，或者和前后句的过去时态呼应，就要用过去式 spoke；如果是在说一般规律或现在的状态，才用现在式 speaks。先找句子里或前后文里的时间线索。',
  recall:'判断用过去式还是现在式，第一步应该看什么？'},
 {no:6, unit:'english-8a-07', node:'unit-daily', title:'转折词 however 的位置和用法',
  reason:'however 表转折，前后分句意思相反或有对比，和 so（表因果）不是一回事。',
  lesson:'so 连接的是“因为...所以...”的因果关系；however 连接的是意思相反或形成对比的两句话，常用逗号隔开单独成句或插入句中。先判断前后两句话的逻辑关系是因果还是转折。',
  recall:'前后两句话如果意思相反，应该用 so 还是 however？'},
 {no:7, unit:'english-8a-07', node:'unit-daily', title:'介词 of / from 怎么选',
  reason:'“由...制成，看得出原材料”用 be made of；“由...制成，看不出原材料（经过化学变化）”用 be made from。',
  lesson:'木头做的桌子还能看出是木头，用 made of wood；纸是由木浆做的，已经看不出原来的样子，用 made from wood。先判断成品是否还能看出原材料的样子。',
  recall:'判断用 of 还是 from，关键要看什么？'},
 {no:8, unit:'english-8a-07', node:'unit-daily', title:'动名词作宾语的固定搭配',
  reason:'stop/enjoy/finish/practice 等动词后面接动名词（-ing）作宾语，不接动词原形。',
  lesson:'call calling 这种固定搭配要靠记忆，动词后面是否接 -ing 形式没有统一规则，但常见的 enjoy doing、practice doing、finish doing、stop doing 要专门记一类。',
  recall:'后面只能接 -ing 形式作宾语的动词，你能说出三个吗？'},
 {no:9, unit:'english-8a-07', node:'unit-daily', title:'反身代词 themselves 还是 them',
  reason:'当主语和宾语指向同一个对象时用反身代词 themselves；指向不同对象时用人称代词 them。',
  lesson:'先看这句话的主语和宾语是不是同一群"人/物"。如果宾语指的就是主语本身，必须用反身代词；如果宾语指的是另外一群人或物，用普通人称代词。',
  recall:'判断用反身代词还是普通代词，关键要看主语和宾语是不是同一个对象？'},
 {no:10, unit:'english-8a-07', node:'unit-daily', title:'名词单复数的词尾变化',
  reason:'difference 和 different 词性不同，根据空格前后的词性线索判断该填名词还是形容词。',
  lesson:'看空格前面是不是有冠词（a/an/the）或形容词性物主代词，这种情况后面大概率要填名词；如果空格前面是系动词或空格本身要修饰后面的名词，大概率要填形容词。',
  recall:'判断一个空该填名词还是形容词，可以看空格前面有没有什么词？'},
];

// Minimal retest: two short questions per drill, values vary by round to discourage memorizing answers.
function choice(prompt,answer,others,why,shift){
 const options=[answer,...others];
 const index=shift%options.length;
 return {prompt,options:options.slice(index).concat(options.slice(0,index)),answer,why};
}
export function checks(no,round){
 const pick=(prompt,right,others,why)=>choice(prompt,right,others,why,(round+no)*7);
 switch(no){
  case 1:
   return [
    pick('“老师教给我们很多知识。” 这句话的谓语动词后面要跟几个成分？','两个（教给谁 + 教什么）',['一个','三个','不确定'],'teach sb sth 是双宾语结构。'),
    pick('“大家都发现这个方法很有效。” 这句话里 find 后面的 effective 是在修饰什么？','宾语(this method)的状态',['谓语动词','主语','整个句子'],'这是宾补结构，补语说明宾语的状态。')
   ];
  case 2:
   return [
    pick('He looks ___ today.（他今天看起来很开心）','happy',['happily','happiness','happying'],'系动词后接形容词作表语。'),
    pick('This cake tastes ___.（这个蛋糕尝起来很甜）','sweet',['sweetly','sweetness','sweeten'],'系动词 taste 后面接形容词。')
   ];
  case 3:
   return [
    pick('I like apples ___ bananas.（我喜欢苹果和香蕉）','and',['or','but','so'],'并列的两件事用 and。'),
    pick("I don't like apples ___ bananas.（我不喜欢苹果，也不喜欢香蕉）",'or',['and','but','so'],'否定句中“也不”用 or。')
   ];
  case 4:
   return [
    pick('The air pollution ___ by cars is serious.（由汽车导致的空气污染很严重）','caused',['cause','causing','to cause'],'过去分词作后置定语，表示被动。'),
    pick('Problems ___ by plastic waste are getting worse.（由塑料垃圾导致的问题越来越严重）','caused',['cause','causes','causing'],'同样是过去分词作定语。')
   ];
  case 5:
   return [
    pick('Yesterday, he ___ (speak) to the class about the environment.','spoke',['speaks','speaking','has spoken'],'yesterday 提示用一般过去时。'),
    pick('Usually, she ___ (speak) softly to the students.','speaks',['spoke','speaking','spoken'],'usually 提示一般现在时表习惯。')
   ];
  case 6:
   return [
    pick('He studied hard, ___ he passed the exam.（因果关系）','so',['however','but','or'],'前后是因果关系用 so。'),
    pick('He studied hard. ___, he failed the exam.（转折关系）','However',['So','And','Or'],'前后意思相反，用 however 表转折。')
   ];
  case 7:
   return [
    pick('This table is made ___ wood.（还能看出是木头）','of',['from','by','with'],'成品还能看出原材料用 of。'),
    pick('Paper is made ___ wood.（已经看不出是木头了）','from',['of','by','with'],'经过加工看不出原材料用 from。')
   ];
  case 8:
   return [
    pick('Please stop ___ (talk) and listen to me.','talking',['talk','talked','to talk'],'stop doing sth 表示停止正在做的事。'),
    pick('We should practice ___ (speak) English every day.','speaking',['speak','spoke','to speak'],'practice doing 是固定搭配。')
   ];
  case 9:
   return [
    pick('The students enjoyed ___ (they) at the party.（他们自己玩得开心）','themselves',['them','their','theirs'],'主语和宾语指同一群人，用反身代词。'),
    pick('The teacher asked ___ (they) to be quiet.（老师让别的学生安静，不是老师自己）','them',['themselves','their','theirs'],'宾语指的是另一群人，用普通代词。')
   ];
  case 10:
   return [
    pick('There is a big ___ (different) between the two photos.','difference',['different','differently','differences'],'冠词 a 后面要跟名词单数。'),
    pick('The two answers are quite ___ (different).','different',['difference','differently','differences'],'系动词 are 后面要跟形容词作表语。')
   ];
  default: throw Error('未找到该题的复测题');
 }
}
