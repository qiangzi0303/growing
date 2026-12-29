import units from './english-daily-units.json' with {type:'json'};
import seasons from './english-daily-unit6.json' with {type:'json'};

// [单元、该单元卷次、起始词、默写数、语法主题、语境题]，下标对应冲刺日。
const lessons=[
 [1,0,0,4,'主谓与句子成分',[
  ['指出主语：My sister sings well.','My sister','谁在唱歌？保留限定词 My。'],
  ['指出谓语动词：The leaves fall slowly.','fall','slowly 修饰动作。'],
  ['指出宾语：We protect animals.','animals','protect 的对象是 animals。'],
  ['指出表语：The sky looks clear.','clear','系动词 looks 后的形容词作表语。'],
  ['指出宾语补足语：The joke made us happy.','happy','happy 说明宾语 us 的状态。']]],
 null,null,
 [1,0,5,4,'名词复数',[
  ['These two ___ (boy) are brothers.','boys','元音字母加 y，直接加 s。'],
  ['Two ___ (lady) are at the door.','ladies','辅音字母加 y，变 y 为 ies。'],
  ['There are three ___ (box) here.','boxes','以 x 结尾加 es。'],
  ['The ___ (man) are carrying a piano.','men','man 的不规则复数是 men。'],
  ['Both ___ (family) live near the park.','families','both 后接可数名词复数。']]],
 [2,0,0,4,'一般现在时',[
  ['Lucy ___ (study) French every day.','studies','第三人称单数，变 y 为 ies。'],
  ['My father ___ (watch) the news every evening.','watches','以 ch 结尾加 es。'],
  ['___ your sister walk to school every day?（用 do 的适当形式）','Does','主语为第三人称单数。'],
  ['Tom does not ___ (eat) meat.','eat','does 后用原形。'],
  ['Each of us ___ (have) a notebook.','has','each 作主语时谓语用单数。']]],
 [2,1,1,4,'比较级',[
  ['My bag is ___ (light) than yours.','lighter','单音节形容词加 er。'],
  ['This room is ___ (big) than that one.','bigger','双写 g 再加 er。'],
  ['Today is ___ (hot) than yesterday.','hotter','双写 t 再加 er。'],
  ['This story is ___ (interesting) than that one.','more interesting','多音节形容词前加 more。'],
  ['I made ___ (few) mistakes than last time.','fewer','mistakes 可数，用 fewer。']]],
 [4,0,0,4,'一般过去时',[
  ['I ___ (see) a rainbow yesterday.','saw','see 的过去式是 saw。'],
  ['They ___ (make) a kite last Sunday.','made','make 的过去式是 made。'],
  ['We ___ (stop) at a shop on our way home yesterday.','stopped','双写 p 再加 ed。'],
  ['Did he ___ (finish) the model yesterday?','finish','did 后用动词原形。'],
  ['There ___ (be) two birds here a minute ago.','were','过去时，主语是复数。']]],
 null,
 [5,0,0,4,'动物与不规则复数',[
  ['A fox ran past two ___ (sheep).','sheep','sheep 单复数同形。'],
  ['Three ___ (deer) crossed the stream.','deer','deer 单复数同形。'],
  ['A pack of ___ (wolf) was resting.','wolves','wolf 变 f 为 ves。'],
  ['The farmer keeps six ___ (goose).','geese','goose 的复数是 geese。'],
  ['Both ___ (butterfly) landed on the same leaf.','butterflies','辅音字母加 y，变 y 为 ies。']]],
 [4,0,4,4,'介词搭配',[
  ['Jo is good ___ drawing.','at','be good at 擅长。'],
  ['We are proud ___ our team.','of','be proud of 为……自豪。'],
  ['Please listen ___ your teacher.','to','listen to 听。'],
  ['My sister is crazy ___ DIY.','about','be crazy about 热衷于。'],
  ['Thanks ___ helping me repair the desk.','for','thanks for 后接名词或动名词。']]],
 [1,1,0,4,'最高级',[
  ['Tom is the ___ (tall) in his class.','tallest','the 后用最高级。'],
  ['This is the ___ (easy) task of all.','easiest','变 y 为 i 再加 est。'],
  ['It was the ___ (bad) day of the trip.','worst','bad 的最高级是 worst。'],
  ['She is the ___ (careful) student in the team.','most careful','多音节形容词前加 most。'],
  ['One of the ___ (large) cities in China is Shanghai.','largest','one of the 后可接最高级和复数名词。']]],
 [6,0,0,1,'天气与词形',[
  ['It is ___ (cloud) today.','cloudy','cloud 加 y 变为形容词。'],
  ['The weather was ___ (sun) yesterday.','sunny','双写 n 再加 y。'],
  ['What a ___ (wind) day!','windy','用形容词修饰 day。'],
  ['It rained ___ (heavy) last night.','heavily','修饰动词用副词。'],
  ['The temperature ___ (drop) sharply last night.','dropped','过去时双写 p 再加 ed。']]],
 [6,1,0,0,'季节表达',[['Leaves turn yellow ___ autumn.（填时间介词）','in','季节前用 in。']]],
 null,
 [7,0,0,4,'动词不定式',[
  ['We hope ___ (see) a panda.','to see','hope to do。'],
  ['She decided ___ (join) the club.','to join','decide to do。'],
  ['I went there ___ (take) photos.（用不定式表目的）','to take','不定式表示目的。'],
  ['The teacher asked us ___ (keep) quiet.','to keep','ask sb to do。'],
  ['Dad told us ___ (not feed) the birds.','not to feed','tell sb not to do。']]],
 [6,0,1,4,'现在进行时',[
  ['Look! A bird ___ (fly) above us.','is flying','单数主语用 is。'],
  ['Listen! The girls ___ (sing).','are singing','复数主语用 are。'],
  ['I ___ (write) a letter right now.','am writing','去掉不发音的 e 再加 ing。'],
  ['Look! The children ___ (swim) in the pool.','are swimming','双写 m 再加 ing。'],
  ['Look! The dog ___ (lie) under the tree.','is lying','lie 变 ie 为 y 再加 ing。']]],
 [7,0,5,5,'连词辨析',[
  ['填 and 或 or：Would you like tea ___ coffee?（二选一）','or','选择关系用 or。'],
  ['填 but 或 so：It was cold, ___ we stayed inside.','so','后句为结果。'],
  ['填 but 或 because：We left early ___ it was snowing.','because','引出原因。'],
  ['填 and 或 or：Hurry up, ___ you will miss the bus.','or','表示否则。'],
  ['填 but 或 so：He was tired, ___ he kept walking.','but','前后为转折。']]],
 [8,0,0,5,'过去进行时',[
  ['I ___ (read) at eight last night.（过去进行时）','was reading','I 与 was 搭配。'],
  ['They ___ (play) football at that time yesterday.（过去进行时）','were playing','复数主语用 were。'],
  ['She ___ (cook) when the bell rang.（过去进行时）','was cooking','较长的背景动作用过去进行时。'],
  ['We ___ (run) when the storm began.（过去进行时）','were running','双写 n 再加 ing。'],
  ['What ___ you doing when I called?','were','you 与 were 搭配。']]],
 [6,1,0,5,'形容词与副词',[
  ['The soup tastes ___ (good).','good','感官系动词后接形容词。'],
  ['The sun shines ___ (bright).（用副词）','brightly','副词修饰 shines。'],
  ['The wind became ___ (strong).（用原级）','strong','become 后接形容词。'],
  ['Walk ___ (careful) on the ice.','carefully','副词修饰 walk。'],
  ['The child looked ___ (happy) at the gift and smiled.（用副词）','happily','look at 是动作。']]],
 [6,1,0,0,'句型辨析',[['写出基本句型：Snow covered the field.（SV、SVO 或 SVP）','SVO','covered 是及物动词，the field 是宾语。']]],
 [2,1,5,5,'动名词',[
  ['I enjoy ___ (read) after school.','reading','enjoy doing。'],
  ['She finished ___ (write) her report.','writing','finish doing。'],
  ['Would you mind ___ (close) the door?','closing','mind doing。'],
  ['They practise ___ (speak) English every day.','speaking','practise doing。'],
  ['We look forward to ___ (meet) you.','meeting','此处 to 是介词。']]],
 [1,1,5,5,'反身代词',[
  ['I made the cake by ___ (I).','myself','by oneself 表示独自。'],
  ['She taught ___ (she) French.','herself','主语和宾语为同一人。'],
  ['We enjoyed ___ (we) at the party.','ourselves','enjoy oneself 玩得开心。'],
  ['The boys hurt ___ (they) during the game.（他们自己）','themselves','复数反身代词。'],
  ['Help ___ (you) to some fruit, boys!','yourselves','称呼多人时用复数。']]],
 [7,1,0,5,'数量与主谓一致',[
  ['There ___ (be) some water in the bottle.（一般现在时）','is','water 为不可数名词。'],
  ['There ___ (be) two trees near the pond.（一般现在时）','are','trees 是复数。'],
  ['填 much 或 many：How ___ rain fell yesterday?','much','rain 为不可数名词。'],
  ['填 less 或 fewer：We planted ___ trees than last year.','fewer','trees 可数。'],
  ['The number of birds ___ (be) growing now.','is','主语的中心词是 number。']]],
 [5,0,5,4,'情态动词',[
  ['You should ___ (wear) a coat.','wear','should 后接原形。'],
  ['Birds can ___ (fly) long distances.','fly','can 后接原形。'],
  ['We must not ___ (leave) litter here.','leave','must not 后用原形。'],
  ['It may ___ (rain) later.','rain','may 后接动词原形。'],
  ['We had better ___ (not walk) on thin ice.','not walk','had better not do。']]],
 [8,1,0,5,'安全指令',[
  ['___ (keep) calm during a fire.（肯定祈使句）','Keep','以动词原形开头。'],
  ['Do not ___ (use) the lift.','use','do not 后接原形。'],
  ['Let us ___ (call) for help.','call','let sb do。'],
  ['Please ___ (be) careful near the river.','be','祈使句保留 be 原形。'],
  ['The sign says “No ___ (swim)”.','swimming','No 加动名词表示禁止。']]],
 [7,1,5,5,'自然主题句型',[
  ['判断句型：Birds sing.','SV','主语加不及物动词。'],
  ['判断句型：The forest looks green.','SVP','looks 为系动词。'],
  ['判断句型：Trees absorb water.','SVO','water 为宾语。'],
  ['判断句型：Dad gave me a plant.','SVOO','me 和 a plant 分别是间接、直接宾语。'],
  ['判断句型：Trees keep the air clean.','SVOC','clean 补充说明 the air。']]],
 [8,0,5,5,'时态综合',[
  ['The bus usually ___ (arrive) at eight.','arrives','一般现在时第三人称单数。'],
  ['We ___ (leave) the office an hour ago.','left','ago 提示一般过去时。'],
  ['Listen! Someone ___ (knock) at the door.','is knocking','someone 作单数。'],
  ['I ___ (wait) for the bus when it began to rain.（过去进行时）','was waiting','过去正在进行的动作。'],
  ['We ___ (visit) the museum tomorrow.（用 will）','will visit','will 后接原形。']]]
];

export function englishSets(day){
 const lesson=lessons[day];
 if(!lesson)return [];
 const [unit,round,start,count,title,grammar]=lesson;
 const book=unit===6?seasons:units['english-8a-0'+unit];
 const words=book.sets[round][0].items.slice(start,start+count).map(q=>[
  q.prompt.replace(/\s*___$/,'')+'（'+q.answer[0]+'…）',q.answer,q.explanation
 ]);
 return [
  ['Unit '+unit+' · 词汇默写',words],
  [title,grammar]
 ];
}
