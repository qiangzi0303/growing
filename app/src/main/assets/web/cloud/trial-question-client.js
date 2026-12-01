/* Inert until explicitly wired by a verified, installed three-unit question pack.
 * storage() must return the current account's logical Storage, including local markers.
 * identity() must include a generation that changes on login/logout/account switch.
 * Do not derive installedVersion() from a server response or a shell build constant.
 * This adapter only prepares a one-time migration. It deliberately has no cloud
 * restore filter: handwriting records have no supported question-bank version.
 * Cloud restore needs a server version boundary and question-ID mapping first.
 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GrowingTrialQuestionClient=factory();})(globalThis,()=>{
 'use strict';
 function create({reset,installedVersion=()=>null,installedManifest=()=>null,activeVersion=()=>null,identity=()=>null,storage}){
  let prepared=null;
  function current(){
   const account=identity();
   if(!reset?.VERSION||installedVersion()!==reset.VERSION||activeVersion()!==reset.VERSION||!account?.id||account.role!=='Student'||account.generation==null)return null;
   return JSON.stringify([account.id,account.generation]);
  }
  function ready(){const active=current();if(!active||active!==prepared){prepared=null;return false;}return true;}
  function prepare(){
   const active=current();
   if(!active){prepared=null;return {ready:false};}
   if(active===prepared)return {ready:true,changed:0};
   prepared=null;
   const result=reset.applyStorage(storage(),{manifest:installedManifest()});
   if(current()!==active)return {ready:false};
   prepared=active;return {...result,ready:true};
  }
  return {
   prepare,
   // The server rejects this bank until activation. Keep its local drafts out
   // of BOTH push and pull reconciliation, including an untracked first sync.
   deferSync:value=>!!reset?.VERSION&&installedVersion()===reset.VERSION&&activeVersion()!==reset.VERSION&&typeof value==='string'&&value.includes(reset.VERSION),
   headers:()=>ready()?{[reset.HEADER||'X-Growing-Question-Bank']:reset.VERSION}:{},
   invalidate:()=>{prepared=null;}
  };
 }
 return {create};
});
