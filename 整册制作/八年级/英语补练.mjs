import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {day} from '../七年级/英语编课.mjs'
const read=file=>readFileSync(file,'utf8')
const text=`A good learner asks [questions].|善学者会提问。|Practice makes [perfect].|熟能生巧。|复数名词和第三人称单数要按句意判断。
We read the text aloud.|我们大声朗读课文。|She wrote the story herself.|她自己写了这个故事。|副词和反身代词。
He reads [more] slowly than I do.|他读得比我慢。|She taught [herself] French.|她自学了法语。|多音节副词的比较级用 more。动作由本人完成时注意反身代词的人称。
Please repeat the sentence.|请重复这句话。|We can learn from our mistakes.|我们可以从错误中学习。|注意动词原形和物主代词。
[Fold] the paper in half.|把纸对折。|[Tie] the ends together.|把两端系在一起。|肯定祈使句以动词原形开头。
He made a mistake.|他犯了个错误。|We made a small box.|我们做了一个小盒子。|注意过去式。
You should [wear] gloves.|你应该戴手套。|You had better [ask] for help.|你最好求助。|should 和 had better 后接动词原形。
Keep the table clean.|保持桌面清洁。|Read the instructions first.|先读说明书。|注意祈使句。
Pandas live [on] bamboo.|熊猫以竹子为食。|Some animals are [at] risk.|有些动物处于危险之中。|live on 和 at risk 都是固定搭配。
Please protect wild animals.|请保护野生动物。|The young panda was tiny.|这只熊猫宝宝很小。|注意动词形式。
We decided [to] help.|我们决定帮忙。|Let the bird [fly] away.|让鸟飞走。|decide 后用带 to 的不定式，let 后的宾语补足语省略 to。
The number began to rise.|数量开始上升。|People built a nature reserve.|人们建了一个自然保护区。|注意动词形式。`
const readings=`Mary|the language lab|Monday morning|improve her pronunciation|She records a short speech and listens to it twice. Then she marks the words that sound unclear.|He can speak more [clearly] now.|他现在说话能更清楚了。
David|the town library|Friday evening|look for a biography|He finds a book about an inventor. He writes down two questions before he starts to read.|We made the cards [ourselves].|我们自己做了卡片。
Helen|the workshop|Saturday morning|build a shelf|She measures the wood first. Her teacher checks each mark before cutting the boards.|You should not [touch] the blade.|你不应该碰刀片。
Simon|the art room|Tuesday afternoon|make a cloth bag|He chooses two colours and draws a pattern. A classmate helps him sew on a pocket.|Do not [waste] paper.|不要浪费纸张。
May|the nature reserve|Sunday morning|watch birds|She stays on the path and uses binoculars. She leaves before the birds return to their nests.|We saw a family of [foxes] near the trees.|我们看到树旁有一家狐狸。
Peter|the school hall|Thursday afternoon|give a talk about whales|He shows a map of the ocean. The map helps his friends understand why whales travel so far.|The teacher asked us [to] listen.|老师请我们听。`.split('\n').map(s=>s.split('|'))
export function upperDaily(){
 const win={};win.window=win
 for(const f of ['english-vocabulary','english-lessons','english-unit3-data'])runInNewContext(read('app/src/main/assets/web/app-design/'+f+'.js'),win)
 const original=JSON.parse(read('learning-ui/src/english-daily-units.json'))
 return [3,4,5].map((number,j)=>{
  const id='english-8a-0'+number,title=['To be a good learner','Hands-on fun','Wild animals'][j]
  const saved=original[id]?.sets||[]
  const used=new Set(saved.flatMap(qs=>qs[0].items.map(i=>i.answer)))
  const words=win.GrowingEnglishVocabulary[number].filter(w=>!used.has(w.word))
  const rows=text.split('\n').slice(j*4,j*4+4).map(s=>{
   const [en,zh,en2,zh2,rule]=s.split('|')
   return ['',rule,rule,en,zh,en2,zh2]
  })
  const gapRow=[
   ['','','','My sister runs [faster] than I do.','我姐姐跑得比我快。','The boys enjoyed [themselves].','男孩们玩得很开心。'],
   ['','','','[Cut] along the line.','沿着线剪。'],
   ['','','','We went there to [see] birds.','我们去那里是为了看鸟。']
  ][j]
  gapRow[1]=['用 faster 表示更快，enjoy oneself 表示玩得开心。','祈使句用动词原形。','不定式表示目的。'][j]
  rows.push(gapRow)
  const daily=day({id,title,number,words,rows,roundCount:2-saved.length},j,readings)
  daily.sets=[...saved,...daily.sets.slice(0,2-saved.length)]
  return daily
 })
}
