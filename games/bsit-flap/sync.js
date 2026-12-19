'use strict';
/* BSIT Flap - Phase 2: IndexedDB storage and the pending-score queue.
   A score is only marked "synced" after the server answers with success.
   Records are never deleted. Sync stays off until config.js has an API_URL. */
const Store = (() => {
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('IndexedDB not available'));
      const r = indexedDB.open('bsit-flap', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore('meta', { keyPath: 'k' });
        d.createObjectStore('scores', { keyPath: 'submission_id' }).createIndex('status', 'status');
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(name, mode, fn) {
    return open().then(db => new Promise((res, rej) => {
      const t = db.transaction(name, mode), out = fn(t.objectStore(name));
      t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
      t.onerror = t.onabort = () => rej(t.error);
    }));
  }
  const uuid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 's-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  const loadPlayer = () => tx('meta', 'readonly', s => s.get('player'));
  async function api(body) {
    const url = (window.BSIT_CONFIG || {}).API_URL;
    if (!url) throw new Error('API_URL is empty');
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    let json = {}; try { json = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, json };
  }
  const all = () => tx('scores', 'readonly', s => s.getAll()).then(x => x || []);
  const pending = () => all().then(l => l.filter(r => r.status === 'pending').sort((a, b) => a.created_at.localeCompare(b.created_at)));

  function setStatus(id, status) {
    return tx('scores', 'readwrite', s => {
      const g = s.get(id);
      g.onsuccess = () => { if (g.result) { g.result.status = status; s.put(g.result); } };
    });
  }
  let busy = false;
  async function sync() {
    const url = (window.BSIT_CONFIG || {}).API_URL;
    if (!url || !navigator.onLine || busy) return;
    busy = true;
    try {
      const me = await loadPlayer().catch(() => null);
      for (const r of await pending()) {
        let resp;
        try {
          resp = await fetch(url, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'submit', submission_id: r.submission_id, player_id: r.player_id, nickname: (me && me.nick) || r.nickname, difficulty: r.difficulty, score: r.score })
          });
        } catch (e) { break; }                              /* network problem: keep pending, retry later */
        if (resp.ok) await setStatus(r.submission_id, 'synced');
        else if (resp.status === 409) { window.dispatchEvent(new Event('bsit-nick-conflict')); break; }  /* nickname taken: keep pending */
        else if (resp.status === 400 || resp.status === 422) await setStatus(r.submission_id, 'rejected');
        else break;                                         /* server busy or down: keep pending */
      }
    } catch (e) { /* storage problem: nothing is lost, try again next time */ }
    busy = false;
    window.dispatchEvent(new Event('bsit-sync'));
  }
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });
  addEventListener('load', sync);

  return {
    sync, pending, api, loadPlayer,
    savePlayer: (pid, nick) => tx('meta', 'readwrite', s => s.put({ k: 'player', pid, nick })),
    addScore: (difficulty, score, nickname, player_id) => tx('scores', 'readwrite', s => s.put({
      submission_id: uuid(), player_id, nickname, difficulty, score, created_at: new Date().toISOString(), status: 'pending'
    })),
    bests: () => all().then(l => l.reduce((o, r) => { o[r.difficulty] = Math.max(o[r.difficulty] || 0, r.score); return o; }, {}))
  };
})();
