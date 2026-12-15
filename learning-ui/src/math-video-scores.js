export const validScore=value=>Number.isInteger(value)&&value>=0&&value<=100;

// Keep the original single score as the oldest entry. It has no completion date.
const pending=new Map();
export function videoScores(studentId,video,points){
 const key='math-video-history-v1:'+studentId+':'+video.id;
 const queue=pending.get(key)||[];
 if(validScore(points)){
  queue.unshift({points,at:Date.now()});
  pending.set(key,queue);
 }
 let saved=[];
 try{
  const raw=localStorage.getItem(key);
  if(raw!==null){
   const rows=JSON.parse(raw);
   saved=rows.filter(row=>validScore(row?.points)&&(row.at===null||Number.isSafeInteger(row.at)&&row.at>0&&row.at<=8640000000000000));
  }else{
   const old=localStorage.getItem('math-example-score-v1:'+studentId+':'+video.mediaId);
   if(old?.trim()&&validScore(Number(old)))saved=[{points:Number(old),at:null}];
  }
  if(queue.length){
   localStorage.setItem(key,JSON.stringify([...queue,...saved]));
   pending.delete(key);
  }
 }catch{console.warn('本机视频成绩暂不可用');}
 return [...queue,...saved];
}
