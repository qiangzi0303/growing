(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GrowingPomodoroSync = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const terminal = phase => phase === 'finished' || phase === 'stopped';
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const identity = record => record.unitId + '/' + record.round.id;
  const older = (round, previous) => previous && (round.lastAt < previous.lastAt || (terminal(previous.phase) && !terminal(round.phase)));
  function mergePending(previous, incoming) {
    const rank = round => ['learning', 'ready', 'break', 'finished', 'stopped'].indexOf(round.phase);
    const a = previous.round, b = incoming.round;
    // Keep one internally consistent timer snapshot, rather than mixing elapsed
    // and pause fields from two devices. Observation time can advance separately.
    const endedA = a.phase !== 'learning', endedB = b.phase !== 'learning';
    const retain = endedA !== endedB ? endedA : a.elapsedMs !== b.elapsedMs ? a.elapsedMs > b.elapsedMs : rank(a) !== rank(b) ? rank(a) > rank(b) : a.lastAt > b.lastAt;
    const newest = retain ? previous : incoming;
    const items = new Map();
    const at = item => Number.isFinite(item.updatedAt) ? item.updatedAt : Number.isFinite(item.at) ? item.at : 0;
    for (const item of [...previous.round.items, ...incoming.round.items]) {
      const key = item.id || JSON.stringify(item), prior = items.get(key);
      if (!prior || at(item) >= at(prior)) items.set(key, item);
    }
    return { ...newest, round: { ...newest.round, lastAt: Math.max(a.lastAt, b.lastAt), items: [...items.values()] } };
  }
  function create(options) {
    const { storage, accountId, send } = options;
    const storageKey = 'growing-pomodoro-outbox-v1:' + accountId;
    let error = '', syncing = false;
    const digest = options.digest || (async text => {
      const bytes = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
    });
    function active() { if (options.active && !options.active()) throw Error('学习账号会话已失效'); }
    function read() {
      const raw = storage.getItem(storageKey);
      if (raw === null) return { version: 1, pending: {}, acked: {}, lastSyncedAt: null };
      const state = JSON.parse(raw);
      if (!object(state) || state.version !== 1 || !object(state.pending) || !object(state.acked)) throw Error('番茄补传存档损坏');
      for (const [id, record] of Object.entries(state.pending)) {
        validate(record.round);
        if (!record.subject || !record.unitId || identity(record) !== id) throw Error('番茄补传记录损坏');
      }
      for (const value of Object.values(state.acked)) {
        if (!object(value) || typeof value.digest !== 'string' || !Number.isFinite(value.lastAt) || typeof value.phase !== 'string') throw Error('番茄同步凭据损坏');
      }
      return state;
    }
    function write(state) { active(); storage.setItem(storageKey, JSON.stringify(state)); }
    function status() {
      let state;
      try { state = read(); } catch (e) { error = String(e.message || e); }
      return { pending: state ? Object.keys(state.pending).length : 0, syncing, error, lastSyncedAt: state ? state.lastSyncedAt : null };
    }
    function notify() { if (options.onChange) { try { options.onChange(status()); } catch (_) { /* UI observers cannot break persistence. */ } } }
    function fail(e) { error = String(e.message || e); notify(); return false; }
    function validate(round) {
      if (!object(round) || typeof round.id !== 'string' || !round.id || typeof round.phase !== 'string' ||
          !Number.isFinite(round.createdAt) || !Number.isFinite(round.lastAt) || round.createdAt < 0 || round.lastAt < round.createdAt ||
          !Number.isFinite(round.elapsedMs) || round.elapsedMs < 0 || !Array.isArray(round.items)) throw Error('番茄记录格式无效');
    }
    function extract(key, value) {
      const english = /^growing-english-course-v1:(english-(?:[78][ab]-0[1-8]|9a-0[1-8]|9b-0[1-4]))$/.exec(key);
      const subject = english ? 'english' : key === 'growing-math-lessons-v1' ? 'math' : key === 'growing-physics-lessons-v1' ? 'physics' : null;
      if (!subject || value === null) return [];
      const doc = JSON.parse(value);
      if (!object(doc)) throw Error('课程存档格式无效');
      if (doc.pomodoro === undefined) return [];
      if (!object(doc.pomodoro)) throw Error('课程番茄存档格式无效');
      const states = english ? [[english[1], doc.pomodoro]] : Object.entries(doc.pomodoro);
      const result = [];
      for (const [unitId, state] of states) {
        if (!object(state) || (state.unitId !== undefined && state.unitId !== unitId) || !Array.isArray(state.rounds)) throw Error('课程番茄轮次格式无效');
        for (const round of state.rounds) { validate(round); result.push({ subject, unitId, round }); }
      }
      return result;
    }
    function capture(key, value) {
      try {
        active();
        const records = extract(key, value), state = read();
        let changed = false;
        for (let record of records) {
          const id = identity(record), pending = own(state.pending, id) ? state.pending[id] : null;
          const ack = own(state.acked, id) ? state.acked[id] : null;
          if (pending) record = mergePending(pending, record);
          // A stale document may still contain a newly returned grading result.
          // The server merges it without regressing the acknowledged round clock.
          else if (older(record.round, ack) && !record.round.items.length) continue;
          if (pending && JSON.stringify(pending) === JSON.stringify(record)) continue;
          Object.defineProperty(state.pending, id, { value: record, enumerable: true, writable: true, configurable: true });
          changed = true;
        }
        if (changed) write(state);
        error = ''; notify(); return true;
      } catch (e) { return fail(e); }
    }
    function scan(entries) {
      let success = true;
      try { for (const [key, value] of entries) if (!capture(key, value)) success = false; }
      catch (e) { return fail(e); }
      return success;
    }
    async function flush() {
      if (syncing) return false;
      syncing = true; error = ''; notify();
      try {
        active();
        const snapshot = Object.values(read().pending), queued = [];
        for (const record of snapshot) {
          active();
          const body = JSON.stringify(record), hash = await digest(body);
          active();
          const state = read(), id = identity(record), ack = own(state.acked, id) ? state.acked[id] : null;
          if (ack && ack.digest === hash) {
            if (own(state.pending, id) && JSON.stringify(state.pending[id]) === body) { delete state.pending[id]; write(state); }
          } else queued.push({ record, body, hash });
        }
        const batches = []; let batch = [];
        const size = list => new TextEncoder().encode(JSON.stringify({ records: list.map(entry => entry.record) })).length;
        for (const entry of queued) {
          if (size([entry]) > 512000) { error = '单轮番茄记录过大，已保留等待补传'; continue; }
          if (batch.length === 20 || size(batch.concat(entry)) > 512000) { batches.push(batch); batch = []; }
          batch.push(entry);
        }
        if (batch.length) batches.push(batch);
        for (const entries of batches) {
          active();
          const response = await send(entries.map(entry => entry.record));
          active();
          if (!response || !Array.isArray(response.accepted)) throw Error('番茄同步响应无效');
          const accepted = new Set(response.accepted), state = read();
          let changed = false;
          for (const entry of entries) {
            const id = identity(entry.record);
            if (!accepted.has(id)) continue;
            const round = entry.record.round, prior = own(state.acked, id) ? state.acked[id] : null;
            Object.defineProperty(state.acked, id, { value: { digest: entry.hash, lastAt: older(round, prior) ? prior.lastAt : round.lastAt, phase: older(round, prior) ? prior.phase : round.phase }, enumerable: true, configurable: true, writable: true });
            if (own(state.pending, id) && JSON.stringify(state.pending[id]) === entry.body) delete state.pending[id];
            changed = true;
          }
          if (changed) { state.lastSyncedAt = new Date().toISOString(); write(state); }
        }
        return Object.keys(read().pending).length === 0;
      } catch (e) { return fail(e); }
      finally { syncing = false; notify(); }
    }
    return { capture, scan, flush, status };
  }
  return { create };
});
