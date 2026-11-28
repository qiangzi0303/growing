/* Shared by classrooms and reports. Plurals follow the taught noun senses. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WordMasteryRules=api;})(globalThis,()=>{
  'use strict';
  const nounForms={
    friendship:'friendships',truth:'truths',joke:'jokes',teenager:'teenagers',person:'people|persons',thought:'thoughts',ponytail:'ponytails',seat:'seats',bit:'bits',sense:'senses',secret:'secrets',height:'heights',test:'tests',balloon:'balloons',danger:'dangers',feeling:'feelings',
    environment:'environments',drama:'dramas',French:'the French',German:'Germans',go:'goes',earthquake:'earthquakes',programme:'programmes|programs',rocket:'rockets',blog:'blogs',vacation:'vacations',textbook:'textbooks',American:'Americans',hamburger:'hamburgers',pizza:'pizzas',salad:'salads',chopstick:'chopsticks',movie:'movies',difference:'differences',lunchtime:'lunchtimes',cookie:'cookies',fork:'forks',spoon:'spoons',suggestion:'suggestions',facility:'facilities',uniform:'uniforms',
    mooncake:'mooncakes',shelf:'shelves',rose:'roses',handyman:'handymen',mistake:'mistakes','power cut':'power cuts',pipe:'pipes',course:'courses',mess:'messes',lamp:'lamps',can:'cans',mark:'marks',brush:'brushes',method:'methods',product:'products',workshop:'workshops',pattern:'patterns',roll:'rolls',joy:'joys',reason:'reasons',result:'results',glove:'gloves',button:'buttons',finger:'fingers',
    dolphin:'dolphins',eagle:'eagles',fox:'foxes',shark:'sharks',wolf:'wolves',zebra:'zebras',king:'kings',birth:'births','giant panda':'giant pandas',government:'governments',action:'actions','nature reserve':'nature reserves',effort:'efforts',whale:'whales','polar bear':'polar bears','meat-eater':'meat-eaters','blue whale':'blue whales',risk:'risks',rhino:'rhinos',horn:'horns',disaster:'disasters',illness:'illnesses',
    shower:'showers',memory:'memories',stream:'streams',pool:'pools',pile:'piles',crop:'crops',temperature:'temperatures',sofa:'sofas',snowman:'snowmen',snowball:'snowballs',effect:'effects',degree:'degrees',snowstorm:'snowstorms',order:'orders',sculpture:'sculptures',
    coral:'corals',reef:'reefs',penguin:'penguins',ecosystem:'ecosystems',climate:'climates',wetland:'wetlands',pond:'ponds',sponge:'sponges',kidney:'kidneys',lung:'lungs',ton:'tons',topic:'topics',system:'systems',cause:'causes',cover:'covers','red-crowned crane':'red-crowned cranes',project:'projects',sir:'sirs',madam:'madams',
    emergency:'emergencies',situation:'situations',office:'offices',coach:'coaches',road:'roads',accident:'accidents',typhoon:'typhoons',state:'states',fireman:'firemen',shake:'shakes',bomb:'bombs',shout:'shouts',fear:'fears',direction:'directions',brick:'bricks',voice:'voices',hat:'hats',policeman:'policemen',ache:'aches',postman:'postmen',airport:'airports',passport:'passports',report:'reports','bush fire':'bush fires',sign:'signs',wound:'wounds','tidal wave':'tidal waves',
    learner:'learners',lifetime:'lifetimes',journey:'journeys',inventor:'inventors',talent:'talents',century:'centuries',bookseller:'booksellers',storm:'storms',finding:'findings',invention:'inventions',success:'successes',Italian:'Italians',conversation:'conversations',page:'pages',record:'records',printer:'printers',slashie:'slashies',dialect:'dialects',sentence:'sentences',pronunciation:'pronunciations',text:'texts',speech:'speeches',spelling:'spellings',tourist:'tourists'
  };
  const normalize=x=>String(x??'').normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/…/g,'...').replace(/\s*\.\.\.\s*/g,' ... ').replace(/\s*-\s*/g,'-').replace(/\s+/g,' ').trim();
  function describe(w){const word=w.word??w.en,meaning=w.meaning??w.cn??'',pos=w.pos||[...new Set(meaning.match(/\b(?:linking\s+v|adj|adv|pron|prep|conj|abbr|det|vt|vi|v|n)\./g)||[])].join(' / ')||'短语';return {id:w.id,word,meaning,pos,plurals:/(^|[\s;/])n\./.test(pos)?(nounForms[word]||'').split('|').filter(Boolean):[]};}
  const variants={humour:['humor'],programme:['program'],'sec.':['sec']};
  const matches=(word,answer)=>typeof answer==='string'&&[word,...(variants[word]||[])].some(w=>normalize(w)===normalize(answer));
  const seven=(w,r)=>Array.isArray(r?.answers)&&r.answers.length===7&&r.answers.every(a=>matches(w.word??w.en,a));
  const validOral=r=>r&&typeof r.meaningPassed==='boolean'&&typeof r.posPassed==='boolean'&&typeof r.feedback==='string'&&r.feedback.trim().length>0&&Array.isArray(r.errors)&&r.errors.every(e=>typeof e==='string');
  const oralPassed=r=>validOral(r)&&r.meaningPassed&&r.posPassed&&!r.errors.length&&typeof r.answer==='string'&&r.answer.trim().length>0;
  function passed(w,r){const d=describe(w);return r?.protocol==='word-mastery-v2'&&seven(w,r)&&(!d.plurals.length||d.plurals.some(p=>normalize(p)===normalize(r.pluralAnswer)))&&oralPassed(r.oral);}
  function historical(w,r){return r?.protocol==='seven-recalls'&&seven(w,r);}
  function restore(w,raw){const r=raw&&typeof raw==='object'?raw:{};const answers=Array.isArray(r.answers)&&r.answers.length<=7&&r.answers.every(a=>matches(w.word??w.en,a))?r.answers.slice():[];return {answers,pluralAnswer:typeof r.pluralAnswer==='string'?r.pluralAnswer:'',draft:typeof r.draft==='string'?r.draft.slice(0,2000):'',...(validOral(r.oral)?{oral:r.oral}:{})};}
  function stage(w,r){if(!seven(w,r))return 'recall';const d=describe(w);return d.plurals.length&&!d.plurals.some(p=>normalize(p)===normalize(r.pluralAnswer))?'plural':'oral';}

  // Closed, reviewed equivalents. No substring, edit-distance or model-based grading.
  const meaningEquivalents=[
    ['友谊','友情'],['有耐心的','耐心的'],['诚实的','正直的'],['快乐的','高兴的','开心的'],
    ['关心他人的','体贴人的','关心别人的'],['不开心的','不高兴的','不快乐的'],['撒谎','说谎'],
    ['想法','主意'],['值得信赖的','值得信任的','可信赖的'],['小量','少量'],['有点儿','有点'],
    ['好笑的','滑稽的'],['幽默','幽默感'],['精力充沛的','充满活力的'],['保密','保守秘密'],
    ['身高','高度'],['测验','考查'],['害怕','恐惧'],['勇敢的','勇敢'],['点头','点头示意'],
    ['便宜的','价格低的'],['期待','期盼','盼望'],['大量','很多'],['注意','留意'],
    ['仔细地','小心地'],['课本','教材'],['搜索','查找','搜寻'],['完成','做好'],
    ['差异','不同','不同之处'],['勺','匙','勺子'],['建议','提议'],['此外','另外'],
    ['断电','停电'],['错误','差错'],['乱七八糟','一团糟'],['几乎','差不多','将近'],
    ['方法','办法'],['衣服','服装'],['理由','原因'],['结果','后果'],['减少','减小'],
    ['极小的','非常小的'],['特大的','巨大的'],['面对','面临'],['因此','所以'],
    ['生病的','患病的'],['偶尔地','偶尔','间或'],['收受','接受'],['疾病','病'],
    ['懒惰的','懒散的'],['小河','溪','溪流'],['水塘','池塘'],['结束','终止'],
    ['生长','发育','成长'],['湿的','潮的','潮湿的'],['阳光','日光'],['雪暴','暴风雪'],
    ['保存','存储','贮存'],['防止','阻止'],['回去','回来','返回'],['伤害','损害'],
    ['清除','清理'],['创建','建立','创造'],['系统','体系'],['解决','解答'],
    ['安然无恙','平安无事'],['无家可归的','没有家的'],['呼喊','喊叫'],['镇静','平静'],
    ['道路','路'],['着火','起火'],['扑灭','熄灭'],['猜测','估计'],['迄今为止','到目前为止'],
    ['伤口','伤'],['流血','出血'],['警告','告诫'],['喂养','提供食物'],['旅程','旅行'],
    ['天资','才能','天赋'],['世纪','百年'],['交谈','谈话'],['免费','不收费'],['数不尽的','无数的'],
    ['他们自己','她们自己','它们自己']
  ];
  const posNames={'名词':'n','形容词':'adj','副词':'adv','代词':'pron','介词':'prep','连词':'conj','限定词':'det','缩写':'abbr','缩略词':'abbr','缩写词':'abbr','短语':'phrase','词组':'phrase','动词':'v','及物动词':'vt','不及物动词':'vi','系动词':'linking v','连系动词':'linking v',noun:'n',adjective:'adj',adverb:'adv',pronoun:'pron',preposition:'prep',conjunction:'conj',determiner:'det',abbreviation:'abbr',verb:'v','linking verb':'linking v'};
  const posPattern=/\b(?:linking\s+(?:verb|v)|adjective|adverb|pronoun|preposition|conjunction|abbreviation|determiner|noun|verb|phrase|adj|adv|pron|prep|conj|abbr|det|vt|vi|v|n)\b\.?|不及物动词|及物动词|连系动词|系动词|形容词|缩略词|缩写词|限定词|副词|代词|介词|连词|名词|动词|缩写|短语|词组/gi;
  const posKey=text=>{const key=text.toLowerCase().replace(/\.$/,'').replace(/\s+/g,' ');return posNames[key]||key;};
  const compatible=(expected,actual)=>expected===actual||['vt','vi'].includes(expected)&&actual==='v'||expected==='v'&&['vt','vi'].includes(actual);
  const tidy=text=>String(text).normalize('NFKC').replace(/\s+/g,'').replace(/\.{3,}|…+/g,'…').replace(/[“”「」『』]/g,'');
  const meaningKey=text=>tidy(text);
  const scaffold=text=>text.trim().replace(/^[,;:。\s]+/,'').replace(/^(?:(?:这个词|该词|它|这)(?:的)?(?:词类|词性)?(?:是|为)|(?:词类|词性|中文意思|中文释义|意思|含义|释义)(?:是|为)|是|表示)\s*[:：]?\s*/,'');
  function splitOutside(text,separator){let depth=0,start=0;const parts=[];for(let i=0;i<text.length;i++){if(text[i]==='(')depth++;if(text[i]===')')depth=Math.max(0,depth-1);if(!depth&&separator.test(text[i])){parts.push(text.slice(start,i));start=i+1;}}parts.push(text.slice(start));return parts.filter(t=>t.trim());}
  function sections(text){
    text=String(text).normalize('NFKC');const tags=[...text.matchAll(posPattern)],result=[];let pos=[];
    if(!tags.length)return [{pos:[],body:text}];
    for(let i=0;i<tags.length;i++){
      pos.push(posKey(tags[i][0]));const body=text.slice(tags[i].index+tags[i][0].length,tags[i+1]?.index??text.length);
      if(i<tags.length-1&&!body.replace(/\band\b|[\s/、,;:和及与]/gi,''))continue;
      result.push({pos:[...new Set(pos)],body});pos=[];
    }
    const prefix=scaffold(text.slice(0,tags[0].index)).trim();
    if(prefix){if(result.length===1)result[0].body=prefix+';'+result[0].body;else result.unshift({pos:[],body:prefix});}
    return result;
  }
  function accepted(term,pos){
    // Parenthetical textbook notes (plural forms, region, optional wording) are not extra senses.
    const bare=term.replace(/\([^)]*\)/g,''),expanded=term.replace(/[()]/g,'');
    const forms=new Set([term,bare,expanded].map(meaningKey).filter(Boolean));
    for(const group of meaningEquivalents)if(group.some(text=>forms.has(meaningKey(text))))group.forEach(text=>forms.add(meaningKey(text)));
    if(pos.some(p=>p==='adj'||p==='adv'))for(const form of [...forms])if(/[的地]$/.test(form)&&form.length>1)forms.add(form.slice(0,-1));
    return forms;
  }
  function descriptionRubric(w){
    const d=describe(w),raw=sections(d.meaning);let groups;
    // These compact textbook entries assign different meanings to each listed part of speech.
    if(d.word==='north-east'&&d.meaning.includes('东北'))groups=sections('n. 东北；adj. 东北方的；adv. 向东北方');
    else if(d.word==='print'&&d.meaning.includes('印刷行业'))groups=sections('n. 印刷行业；v. 印刷');
    else if(d.word==='record'&&d.meaning.includes('录制'))groups=sections('v. 录制，记录；n. 记录，纪录');
    else if(d.word==='report'&&d.meaning.includes('传闻'))groups=sections('v. 报道，汇报；n. 报道，汇报；传闻');
    else if(d.word==='waste'&&d.meaning.includes('废料'))groups=sections('n. 浪费；废料');
    else if(d.word==='as'&&d.meaning.includes('因为'))groups=sections('conj. 当……时，随着；因为');
    else if(d.word==='rainfall'&&d.meaning.includes('降雨量'))groups=sections('n. 降雨量；下雨');
    else if(d.word==='themselves')groups=sections('pron. 他们自己，她们自己，它们自己');
    else groups=raw;
    const fallback=sections(d.pos)[0].pos;
    return groups.map(g=>({pos:g.pos.length?g.pos:fallback,senses:splitOutside(g.body,/[;；]/).map(sense=>{
      const terms=splitOutside(sense,/[,，、/]/),forms=new Set();
      for(const term of terms)for(const form of accepted(term.trim(),g.pos.length?g.pos:fallback))forms.add(form);
      // A qualifying object is essential to the taught meaning of manage.
      if(d.word==='manage'&&forms.has('完成')){forms.clear();['设法完成','设法做成','完成困难的事','完成(困难的事)'].forEach(x=>forms.add(x));}
      return forms;
    })})).filter(g=>g.senses.length);
  }
  function gradeDescription(w,answer){
    // Expand only this exact textbook shorthand; a bare "他们" is not a reflexive pronoun.
    if((w.word??w.en)==='themselves')answer=String(answer).replace(/他们\s*[／/]\s*她们\s*[／/]\s*它们自己/g,'他们自己');
    const rubric=descriptionRubric(w),input=sections(answer),expected=rubric.flatMap(g=>g.pos),actual=input.flatMap(g=>g.pos);
    const posPassed=expected.length>0&&expected.every(p=>actual.some(a=>compatible(p,a)))&&actual.every(a=>expected.some(p=>compatible(p,a)));
    const observed=rubric.map(g=>g.senses.map(()=>false));let unknown=false,misassigned=false,hasMeaning=false;
    for(const section of input){
      const tokens=splitOutside(section.body,/[,，;；、/。\n]/).map(t=>meaningKey(scaffold(t.trim()))).filter(Boolean);
      for(const token of tokens){
        hasMeaning=true;let known=false,assigned=false;
        rubric.forEach((g,i)=>g.senses.forEach((forms,j)=>{if(!forms.has(token))return;known=true;
          if(!section.pos.length||g.pos.some(p=>section.pos.some(a=>compatible(p,a)))){observed[i][j]=true;assigned=true;}
        }));
        if(!known)unknown=true;else if(!assigned)misassigned=true;
      }
      // Every claimed POS must have its own meaning, including shared-meaning entries.
      for(const a of section.pos){
        const relevant=rubric.flatMap((g,i)=>g.pos.some(p=>compatible(p,a))?g.senses.map((forms,j)=>({forms,i,j})):[]);
        if(!tokens.some(t=>relevant.some(r=>r.forms.has(t))))misassigned=true;
      }
    }
    // Each sense must be stated under each required POS (or once with both POS labels).
    const bound=rubric.every(g=>g.pos.every(p=>g.senses.every(forms=>input.some(s=>s.pos.some(a=>compatible(p,a))&&splitOutside(s.body,/[,，;；、/。\n]/).some(t=>forms.has(meaningKey(scaffold(t.trim()))))))));
    const covered=rubric.length>0&&observed.every(senses=>senses.every(Boolean));
    const meaningPassed=hasMeaning&&covered&&!unknown&&!misassigned&&(!posPassed||bound);
    const errors=[];
    if(!posPassed)errors.push('词类未写全或与本词不符，请检查。');
    if(unknown)errors.push('有词义表述暂时无法确认，请换成教材中的简短释义；多词类分行填写。');
    else if(misassigned||posPassed&&!bound&&covered)errors.push('请检查每个词类与词义的对应关系。');
    else if(!covered||!hasMeaning)errors.push('词义尚未覆盖完整，请补充。');
    return {meaningPassed,posPassed,meaningStatus:unknown?'unconfirmed':meaningPassed?'passed':'incomplete',feedback:errors.length?'请修改后重新提交。':'词义与词类正确。',errors,grader:'local-description-v1'};
  }
  return {describe,normalize,matches,seven,validOral,oralPassed,passed,historical,restore,stage,gradeDescription};
});
