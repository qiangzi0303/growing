const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

// Execute the actual script passed to WebView, rather than matching its text.
const controller = fs.readFileSync(path.join(__dirname, '../app/src/main/java/com/qiangzi0303/growing/ResourceUpdateController.java'), 'utf8');
const probe = controller.slice(controller.indexOf('private void probeReady('));
const argument = probe.match(/view\.evaluateJavascript\(([\s\S]*?), result ->/)[1];
const script = [...argument.matchAll(/"(?:\\.|[^"\\])*"/g)].map(match => JSON.parse(match[0])).join('');
function ready({ pathname = '/assets/web/app-design/index.html', mounted = false, cloudControl = false,
    bridge = true, bridgeOk = true, loading = false, student = false, corruptSession = false } = {}) {
    const native = { keys: () => JSON.stringify({ ok: bridgeOk }), identityAccount: () => 'student-a' };
    const sandbox = {
        window: { GrowingStudentPages: {}, GrowingCloud: {}, GrowingNative: bridge ? native : undefined },
        GrowingNative: native,
        document: { readyState: loading ? 'loading' : 'complete', querySelector: selector => {
            if (selector.startsWith('[data-student-vue]')) return mounted ? {} : null;
            if (selector.startsWith('#app ')) return cloudControl ? {} : null;
            throw Error('Unexpected DOM lookup: ' + selector);
        } },
        location: { pathname },
        localStorage: { getItem: () => corruptSession ? 'invalid JSON' : student ? JSON.stringify({ user: { role: 'Student', id: 'student-a' } }) : null }
    };
    return vm.runInNewContext(script, sandbox, { timeout: 1000 });
}

test('registered classroom module without mounted controls is not healthy', () => assert.equal(ready(), false));
test('mounted local classroom and working native storage are healthy', () => assert.equal(ready({ mounted: true }), true));
test('mounted classroom cannot hide failed native storage', () => assert.equal(ready({ mounted: true, bridgeOk: false }), false));
test('missing native bridge is not healthy', () => assert.equal(ready({ mounted: true, bridge: false }), false));
test('loading document is not healthy', () => assert.equal(ready({ mounted: true, loading: true }), false));
test('cloud student transit controls do not prematurely confirm the release', () => assert.equal(ready({ pathname: '/assets/web/cloud/index.html', student: true, cloudControl: true }), false));
test('cloud network/loading placeholder without local controls is not healthy', () => assert.equal(ready({ pathname: '/assets/web/cloud/index.html' }), false));
test('rendered cloud login is healthy independently of network requests', () => assert.equal(ready({ pathname: '/assets/web/cloud/index.html', cloudControl: true }), true));
test('malformed cloud session cannot confirm a release', () => assert.equal(ready({ pathname: '/assets/web/cloud/index.html', cloudControl: true, corruptSession: true }), false));
