import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {lessonSpace,withLessonKeys} from '../src/lesson-video-keys.js';

for (const local of [false,true]) {
  test(`Space toggles playback on size buttons in both normal and expanded views (${local?'local':'sandbox'})`, () => {
    const html = '<head></head><body><div id="stage"></div><button id="play"></button>' +
      '<div id="lesson-controls"><button class="full"></button><button class="zoom"></button></div>' +
      '<button id="fullscreen"></button><button id="zoom"></button><input><button id="mute"></button></body>';
    const {window} = new JSDOM(local ? html : withLessonKeys(html), {runScripts:'dangerously'});
    const doc = window.document;
    if (local) doc.addEventListener('keydown',lessonSpace,true);
    let clicks = 0;
    doc.getElementById('play').onclick = () => clicks++;
    const press = (selector, options={}) => doc.querySelector(selector).dispatchEvent(
      new window.KeyboardEvent('keydown',{code:'Space',key:' ',cancelable:true,bubbles:true,...options}));
    for (const selector of ['.full','.zoom','#fullscreen','#zoom']) {
      assert.equal(press(selector),false);
      assert.equal(press(selector,{repeat:true}),false);
      assert.equal(press(selector,{key:'Enter',code:'Enter'}),true);
    }
    assert.equal(clicks,4);
    doc.body.classList.add('wide');
    assert.equal(press('.zoom'),false);
    assert.equal(press('.zoom',{repeat:true}),false);
    assert.equal(clicks,5);
    doc.body.classList.remove('wide');
    doc.querySelector('#zoom').setAttribute('aria-pressed','true');
    assert.equal(press('#zoom'),false);
    doc.fullscreenElement = doc.documentElement;
    assert.equal(press('.full'),false);
    assert.equal(press('#fullscreen'),false);
    assert.equal(press('#fullscreen',{key:'Enter',code:'Enter'}),true);
    assert.equal(press('#fullscreen',{ctrlKey:true}),true);
    assert.equal(press('input'),true);
    assert.equal(press('#mute'),true);
    doc.querySelector('#stage').classList.add('assessing');
    assert.equal(press('#fullscreen'),true);
    assert.equal(clicks,8);
    window.close();
  });
}
