(function(root,factory){
  if(typeof module==='object'&&module.exports){
    // 旧版八上实验、题库和音频工具按整册遍历。跨册消费者显式使用 allVolumes。
    const eight=[require('./physics-sound.js'),require('./physics-light.js'),require('./physics-lenses.js'),require('./physics-thermal.js'),require('./physics-motion.js')];
    module.exports=factory(...eight);
    let all;
    Object.defineProperty(module.exports,'allVolumes',{get(){return all||(all=factory(...eight,...require('./physics-lower.js'),...require('./physics-nine.js')));}});
  }
  else {root.GrowingPhysics=factory(root.GrowingPhysicsSound,root.GrowingPhysicsLight,root.GrowingPhysicsLenses,root.GrowingPhysicsThermal,root.GrowingPhysicsMotion);if(document.body?.dataset.subject==='physics'||document.documentElement.dataset.subject==='physics')root.GrowingKnowledge=root.GrowingPhysics;}
})(globalThis,(...chapters)=>{
 const lower=typeof module==='object'&&module.exports?null:globalThis.GrowingPhysicsLower;
 if(lower)chapters.push(...lower);
 const nine=typeof module==='object'&&module.exports?null:globalThis.GrowingPhysicsNine;
 if(nine)chapters.push(...nine);
 const data={version:'suke-physics8a-2025-1',title:'初中物理知识图谱',subjectName:'物理',scopeLabel:chapters.some(c=>c.term==='nineUpper')?'八上、八下与九上':'八上',chapters,nodes:chapters.flatMap(c=>c.nodes),edges:chapters.flatMap(c=>c.edges),questions:chapters.flatMap(c=>c.questions)};
 data.variableQuestionNodes=chapters.filter(c=>c.requiresSourceBank).flatMap(c=>c.nodes.map(n=>n.id));
 const trial=typeof module==='object'&&module.exports?require('./trial-source-adapter.js'):globalThis.GrowingTrialSourceAdapter;
 return trial?trial.apply(data):data;
});
