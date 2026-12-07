const L=require('../platform-web/learning-events.js');
module.exports=function(){
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k),key:i=>[...values.keys()][i],get length(){return values.size;}};
 const queue=L.create({storage,accountId:'test-student',send:async events=>({accepted:events.map(e=>e.id)})});
 const view={document:{hidden:false,body:null,hasFocus:()=>true,addEventListener(){},removeEventListener(){}},setInterval(){},addEventListener(){},removeEventListener(){}};
 return {learning:L.attach(view,queue),queue,events:()=>[...values.entries()].filter(([key])=>key.includes(':event:')).map(([,raw])=>JSON.parse(raw).event)};
};
