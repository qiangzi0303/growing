// Use the same SV player in the offline lesson and in previously packaged classroom media.
export function withWhiteboardControls(html,controls){
 const bar=html.indexOf('id="lesson-controls"');
 if(bar!==-1){
  // Published SV lessons can embed an older copy. Replace only our marked
  // player block, keeping the engine before it and the classroom bridge after it.
  const start=html.lastIndexOf('<!-- Loaded inside the sandbox, after the lesson has installed its playback and resize handlers. -->',bar);
  if(start===-1||html.startsWith(controls,start))return html;
  const script=html.indexOf('<script>',bar);
  const end=html.indexOf('</script>',bar);
  if(script===-1||end<script||html.indexOf('<script>',start)!==script)return html;
  return html.slice(0,start)+controls+html.slice(end+'</script>'.length);
 }
 if(!html.includes('SV.preview(LESSON)')||!html.includes('window.lessonVideo')||!html.includes('</body>')){
  throw new Error('缺少白板视频播放引擎');
 }
 return html
  .replace(/<section class="lesson-reference">[\s\S]*?<\/section>/,'')
  // Show the opening board while idle. The actual playback clock still starts at zero.
  .replace(/seek\(t\);(\s+fill\.style\.width = knob\.style\.left)/,
   'seek(!playing && !dragging && t === 0 && big && !big.hidden ? (L.captions[0]?.at || 0) + 0.3 : t);$1')
  .replace('</body>',()=>controls+'</body>');
}
