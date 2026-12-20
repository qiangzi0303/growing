// Use the same SV player in the offline lesson and in previously packaged classroom media.
export function withWhiteboardControls(html,controls){
 if(html.includes('id="lesson-controls"'))return html;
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
