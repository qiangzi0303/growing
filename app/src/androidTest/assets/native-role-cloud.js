(() => {
  window.qaDocumentId = Math.random();
  window.qaBeforeBootstrap = !window.GrowingCloudStorageState;
  window.qaFail = false;
  window.qaCalls = [];
  window.qaUnexpected = [];
  const original = window.fetch.bind(window);
  let profile;
  window.fetch = async (input, init = {}) => {
    const url = new URL(input instanceof Request ? input.url : String(input), location.href);
    if (!url.pathname.startsWith('/api/')) {
      if (url.origin === location.origin && url.pathname.startsWith('/assets/')) return original(input, init);
      qaUnexpected.push(url.href);
      throw Error('NativeRoleTest blocked unexpected network request: ' + url.href);
    }
    // bootstrap installs native localStorage after this fixture, before the first API call.
    profile ??= JSON.parse(localStorage.getItem('growing-cloud-session-v1') || 'null')?.user || {
      id: '00000000-0000-4000-8000-000000000001', username: 'qa', displayName: 'QA',
      role: 'Student', roleSelectionRequired: true
    };
    const path = url.pathname.slice(4);
    qaCalls.push(path);
    let code = 200, data = {};
    if (path === '/auth/me') {
      if (localStorage.getItem('growing-cloud-session-v1')) data = profile;
      else { code = 401; data = {error: '请登录'}; }
    } else if (path === '/auth/login') data = {token: 'a'.repeat(64), user: profile};
    else if (path === '/auth/role') {
      if (qaFail) { code = 503; data = {error: '保存失败，请重试'}; }
      else { profile = {...profile, role: JSON.parse(init.body).role, roleSelectionRequired: false}; data = profile; }
    } else if (['/student/state', '/student/parents', '/parent/children'].includes(path)) data = [];
    else if (path === '/student/rankings') data = {boards: []};
    return new Response(JSON.stringify(data), {status: code, headers: {'Content-Type': 'application/json'}});
  };
})();
