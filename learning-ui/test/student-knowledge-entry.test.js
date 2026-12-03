import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM, ResourceLoader, VirtualConsole} from 'jsdom';

const assets = new URL('../../app/src/main/assets/', import.meta.url);
const bootstrap = await readFile(new URL('bootstrap.js', assets), 'utf8');
const tick = () => new Promise(resolve => setTimeout(resolve, 30));

class LocalAssets extends ResourceLoader {
  fetch(url) {
    const path = new URL(url).pathname;
    if (!path.startsWith('/assets/')) throw Error('Unexpected resource: ' + path);
    // The account/companion shell is covered separately; execute the complete course entry.
    if (path.endsWith('/course-duck.js') || path.endsWith('/native-menu.js')) return Promise.resolve(Buffer.from(''));
    return readFile(new URL(path.slice('/assets/'.length), assets));
  }
}

async function openCourse(route, native) {
  const user = {id:'entry-test-student', role:'Student', roleSelectionRequired:false};
  const records = new Map([
    ['growing-cloud-session-v1', JSON.stringify({token:'entry-test-token', user})],
    ['growing-cloud-binding-v1', user.id],
    ['existing-draft', 'keep this draft'],
  ]);
  let identity = user.id, bridge;
  const errors = [], requests = [], ok = value => JSON.stringify({ok:true, value});
  const console = new VirtualConsole();
  console.on('jsdomError', error => { if (error.type !== 'css parsing') errors.push(error.message); });
  const dom = new JSDOM(await readFile(new URL('web/app-design/' + route.split('?')[0], assets), 'utf8'), {
    url:'https://appassets.androidplatform.net/assets/web/app-design/' + route,
    runScripts:'dangerously', resources:new LocalAssets(), pretendToBeVisual:true, virtualConsole:console,
    beforeParse(w) {
      w.ResizeObserver = class { observe() {} disconnect() {} };
      w.matchMedia = () => ({matches:false, addListener() {}, removeListener() {}});
      w.HTMLElement.prototype.scrollIntoView = function() {};
      w.fetch = async (...args) => { requests.push(args); return {ok:true, json:async () => ({student:{id:user.id}})}; };
      if (!native) return;
      w.GrowingNative = {
        get:key => ok(records.get(key) ?? null),
        put:(key,value) => { records.set(key,value); return ok(); },
        remove:key => { records.delete(key); return ok(); },
        keys:() => ok([...records.keys()]),
        identityAccount:() => identity, cloudApiUrl:() => 'https://api.test',
      };
      w.eval(bootstrap);
      bridge = w.GrowingStudentKnowledge;
    },
  });
  return {w:dom.window, records, errors, requests, bridge, switchAccount:() => { identity = 'another-student'; }};
}

async function mounted(w) {
  for (let i=0; i<200; i++) {
    const fallback = w.document.querySelector('[data-student-fallback]');
    assert.equal(fallback?.textContent ?? null, null, 'real entry must not fall back');
    if (w.document.querySelector('.student-knowledge.is-panorama svg')) return;
    await tick();
  }
  assert.fail('real entry did not mount the panorama');
}

for (const native of [true, false]) {
  for (const route of [
    'knowledge.html?chapter=math-8b-09&node=factor&mode=panorama&range=year',
    'physics-knowledge.html?chapter=physics-8a-01&mode=panorama&range=year',
  ]) test(`real knowledge entry: ${native ? 'Android bootstrap' : 'web'} ${route}`, async () => {
    const s = await openCourse(route, native), w = s.w;
    try {
      await mounted(w);
      assert.ok(w.document.querySelectorAll('[data-pan-node]').length > 1);
      if (native) {
        assert.equal(w.GrowingStudentKnowledge, s.bridge, 'page must preserve the native archive bridge');
        await s.bridge.studentKnowledge('math-8b-09');
        assert.equal(s.requests.length, 1);
      }
      const node = [...w.document.querySelectorAll('[data-pan-node]')].find(n => n.getAttribute('aria-pressed') !== 'true');
      node.dispatchEvent(new w.MouseEvent('click', {bubbles:true, detail:0}));
      await tick();
      assert.equal(new URL(w.location.href).searchParams.get('node'), node.dataset.panNode);
      w.dispatchEvent(new w.PageTransitionEvent('pagehide', {persisted:true}));
      assert.equal(w.document.querySelector('[data-student-vue]'), null);
      w.dispatchEvent(new w.PageTransitionEvent('pageshow', {persisted:true}));
      await mounted(w);
      assert.equal(w.document.querySelectorAll('[data-student-vue]').length, 1);
      assert.equal(s.records.get('existing-draft'), 'keep this draft');
      assert.deepEqual(s.errors, []);
      if (native) {
        s.switchAccount();
        await assert.rejects(() => s.bridge.studentKnowledge(), /学生云账号/);
        assert.equal(s.requests.length, 1, 'changed account must not reach the API');
        w.dispatchEvent(new w.Event('storage'));
        await tick();
        assert.equal(w.document.querySelector('[data-student-vue]'), null);
        assert.match(w.document.querySelector('[data-student-fallback]').textContent, /学习会话已变更/);
      }
    } finally {
      w.dispatchEvent(new w.Event('pagehide'));
      w.close();
    }
  });
}
