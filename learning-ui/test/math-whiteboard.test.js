import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withWhiteboardControls} from '../src/math-whiteboard.js';

const controls=readFileSync(new URL('../src/math-whiteboard-controls.html',import.meta.url),'utf8');
const engine='<body><script>SV.preview(LESSON);window.lessonVideo={};</script>';
const bridge='<script>parent.postMessage("math-lesson-embed","*")</script></body>';
const bundled='<!-- Loaded inside the sandbox, after the lesson has installed its playback and resize handlers. -->\r\n'+
 '<style>#lesson-controls{opacity:1}</style>\r\n<div id="lesson-controls"><button>旧版</button></div>\r\n<script>oldPlayer()</script>';

test('packaged player uses current controls once and preserves the lesson and messaging bridge',()=>{
 const updated=withWhiteboardControls(engine+bundled+bridge,controls);
 assert.ok(updated===engine+controls+bridge);
 assert.ok(withWhiteboardControls(updated,controls)===updated);
});

test('an unpackaged whiteboard gets one control bar and keeps its original audio',()=>{
 const html=engine+'<audio id="audio"></audio>'+bridge;
 const updated=withWhiteboardControls(html,controls);
 assert.ok(updated===html.replace('</body>',()=>controls+'</body>'));
 assert.ok(withWhiteboardControls(updated,controls)===updated);
});

test('leave unrelated players with their own controls untouched',()=>{
 const html='<body><div id="lesson-controls"></div><script>customPlayer()</script></body>';
 assert.equal(withWhiteboardControls(html,controls),html);
});
