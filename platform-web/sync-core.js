/* New local edits upload against their baseline; concurrent or untracked data uses the cloud. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GrowingSync=factory();})(globalThis,()=>{
  const allowed=key=>['growing-math-lessons-v1','growing-physics-lessons-v1','growing-english-source-lessons-v1','fraction-minute-v1','wordops_8A_unit3'].includes(key)||/^growing-(english-course|unit-rewards)-v1:(english-(?:[78][ab]-0[1-8]|9a-0[1-8]|9b-0[1-4])|math-(?:7a-0[1-6]|7b-(?:0[7-9]|1[0-2])|8[ab]-\d{2}|9a-0[1-4]|9b-0[5-8])|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4]|9b-1[5-8]))$/.test(key)||/^growing-activity-v1:[a-f0-9-]{36}$/.test(key);
  const oral=/^growing-oral-v1:(?:math-(?:7a-0[1-6]|7b-(?:0[7-9]|1[0-2])|8[ab]-\d{2}|9a-0[1-4]|9b-0[5-8])|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4]|9b-1[5-8])|english-(?:[78][ab]-0[1-8]|9a-0[1-8]|9b-0[1-4])):[a-zA-Z0-9_-]{1,96}(?::[a-zA-Z0-9_-]{1,96})?$/;
  const courseAllowed=key=>allowed(key)||oral.test(key)||/^growing-unit-chat-v1:(?:math-(?:7a-0[1-6]|7b-(?:0[7-9]|1[0-2])|8[ab]-\d{2}|9a-0[1-4]|9b-0[5-8])|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4]|9b-1[5-8])|english-(?:[78][ab]-0[1-8]|9a-0[1-8]|9b-0[1-4])):(?:draft|\d{13}-[a-f0-9-]{36})$/.test(key);
  function syncAllowed(key){return courseAllowed(key)||/^growing-english-(?:doubts|sentences)-v1:english-(?:[78][ab]-0[1-8]|9a-0[1-8]|9b-0[1-4])$/.test(key)||/^growing-diagnosis-(?:year8|physics)-v1:(?:math-(?:7a-0[1-6]|7b-(?:0[7-9]|1[0-2])|8a-0[1-5]|8b-(?:0[6-9]|1[01])|9a-0[1-4]|9b-0[5-8])|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4]|9b-1[5-8]))$/.test(key)||/^growing-diagnosis-v1:(math-(?:7a-0[1-6]|7b-(?:0[7-9]|1[0-2])|8a-0[1-5]|8b-(?:0[6-9]|1[01])|9a-0[1-4]|9b-0[5-8])|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4]|9b-1[5-8]))$/.test(key)||/^growing-handwriting-v1:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(key);}
  function clean(key,value){if(value===null)return null;const data=JSON.parse(value);if(key==='fraction-minute-v1')delete data.connection;return JSON.stringify(data);}
  function restore(key,value,previous){if(key!=='fraction-minute-v1'||value===null)return value;const next=JSON.parse(value),old=JSON.parse(previous||'{}');if(old.connection)next.connection=old.connection;return JSON.stringify(next);}
  function plan(local,remote,base){
    const actions=[];
    for(const key of new Set([...Object.keys(local),...Object.keys(remote),...Object.keys(base)])){
      if(!syncAllowed(key))continue;
      const value=local[key]??null,server=remote[key]||{value:null,revision:0},before=base[key];
      if(value===server.value){actions.push({key,type:'same',server});continue;}
      if(!before||server.revision!==before.revision||value===before.value)actions.push({key,type:'pull',server});
      else if(server.revision===before.revision)actions.push({key,type:'push',server,value});
    }
    return actions;
  }
  return {allowed:syncAllowed,plan,clean,restore};
});
