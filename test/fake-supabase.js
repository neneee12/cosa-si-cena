/* ---------- database finto ---------- */
const db = { users: {}, households: {}, members: [], personal: {}, parts: {}, n: 0 };
/* Come supabase/setup-parti.sql: la parte di casa è divisa in 4 righe (menu, spesa, frigo, casa) e
   households.state resta l'unione delle parti, tenuta allineata dai due trigger. */
const PARTS = ['menu', 'spesa', 'frigo', 'casa'], MINE = ['custom', 'rmeta', 'cols', 'memories', 'photos', 'updatedAt'];
const cp = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
const isO = v => !!v && typeof v === 'object' && !Array.isArray(v);
function partsOf(s0) {
  const s = cp(isO(s0) ? s0 : {}); MINE.forEach(k => delete s[k]);
  const o = { menu: {}, spesa: {}, frigo: {}, casa: {} };
  if (isO(s.week)) { const w = { ...s.week }; ['start', 'extras', 'checked'].forEach(k => { if (k in s.week) o.spesa[k] = s.week[k] }); delete w.extras; delete w.checked; o.menu = { week: w } }
  if ('fridge' in s) o.frigo = { fridge: s.fridge };
  Object.keys(s).forEach(k => { if (k !== 'week' && k !== 'fridge') o.casa[k] = s[k] });
  return cp(o);
}
function stateFromParts(hid) {
  const p = db.parts[hid] || {}, g = k => cp((p[k] || {}).state) || {};
  const o = { ...g('casa'), ...g('frigo') }, m = g('menu'), sp = g('spesa'); delete sp.start;
  if (isO(m.week)) o.week = { ...m.week, ...sp };
  return o;
}
const stable = v => Array.isArray(v) ? '[' + v.map(stable).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v);
const st = { mute: false, fn: null }; const pages = []; const files = {};
const isMember = (uid, hid) => db.members.some(m => m.user_id === uid && m.household_id === hid);
function pick(row, cols) { if (!cols || cols === '*') return { ...row }; const o = {}; cols.split(',').forEach(c => o[c.trim()] = row[c.trim()]); return o }
async function handle(req) {
  const { kind, uid } = req;
  if (kind === 'signup') { if (db.users[req.email]) return { error: { message: 'User already registered' } };
    const u = { id: 'u' + (++db.n), email: req.email }; db.users[req.email] = { ...u, password: req.password }; return { data: { user: u, session: { user: u } } } }
  if (kind === 'login') { const u = db.users[req.email]; if (!u || u.password !== req.password) return { error: { message: 'Invalid login credentials' } };
    const v = { id: u.id, email: u.email }; return { data: { user: v, session: { user: v } } } }
  if (kind === 'reset') { db.codes = db.codes || {}; if (db.users[req.email]) db.codes[req.email] = '482913'; return { data: {} } }
  if (kind === 'verify') { const c = (db.codes || {})[req.email]; if (!c || c !== req.token) return { error: { message: 'Token has expired or is invalid' } };
    delete db.codes[req.email]; const u = db.users[req.email], v = { id: u.id, email: u.email }; return { data: { user: v, session: { user: v } } } }
  if (kind === 'newpass') { const u = Object.values(db.users).find(x => x.id === uid); if (!u) return { error: { message: 'not authenticated' } }; u.password = req.password; return { data: { user: { id: u.id, email: u.email } } } }
  if (!uid) return { error: { message: 'not authenticated' } };
  if (kind === 'rpc') {
    if (req.name === 'create_household') {
      const m = db.members.find(m => m.user_id === uid); if (m) return { data: [db.households[m.household_id]] };
      const id = 'h' + (++db.n), h = { id, invite_code: 'AB' + (1000 + db.n), state: {}, updated_at: 0 };
      db.households[id] = h; db.parts[id] = {}; PARTS.forEach(k => db.parts[id][k] = { household_id: id, part: k, state: {}, updated_at: 0 });
      db.members.push({ household_id: id, user_id: uid }); return { data: [h] } }
    if (req.name === 'delete_my_account') {
      delete db.personal[uid]; const hs = db.members.filter(m => m.user_id === uid).map(m => m.household_id);
      db.members = db.members.filter(m => m.user_id !== uid); hs.forEach(h => { if (!db.members.some(m => m.household_id === h)) { delete db.households[h]; delete db.parts[h] } });
      Object.keys(db.users).forEach(e => { if (db.users[e].id === uid) delete db.users[e] }); return { data: null } }
    if (req.name === 'join_household') {
      const h = Object.values(db.households).find(h => h.invite_code === String(req.args.code || '').trim().toUpperCase());
      if (!h) return { error: { message: 'Codice non trovato' } };
      if (!isMember(uid, h.id)) db.members.push({ household_id: h.id, user_id: uid }); return { data: [h] } }
  }
  if (kind === 'fn') return st.fn ? { data: st.fn(req.name, req.body) } : { error: { message: 'no function' } };
  if (kind === 'st') {
    const parts = String(req.path || (req.paths || [])[0]).split('/'), home = parts[0];
    if (!isMember(uid, home)) return { error: { message: 'new row violates row-level security policy' } };
    if (req.op !== 'down' && parts[1] !== uid) return { error: { message: 'new row violates row-level security policy' } };
    if (req.op === 'up') { files[req.path] = req.data; return { data: { path: req.path } } }
    if (req.op === 'down') return files[req.path] ? { data: files[req.path] } : { error: { message: 'Object not found' } };
    if (req.op === 'ls') { const pre = req.path + '/'; return { data: Object.keys(files).filter(k => k.startsWith(pre)).map(k => ({ name: k.slice(pre.length) })) } }
    if (req.op === 'rm') { req.paths.forEach(p => delete files[p]); return { data: [] } }
  }
  const q = req.q;
  const fireAll = p => { if (!st.mute) for (const pg of pages) pg.evaluate(a => window.__rtFire && window.__rtFire(a), p).catch(() => {}) };
  if (q.table === 'household_parts') {
    let rows = Object.values(db.parts).flatMap(o => Object.values(o)).filter(r => isMember(uid, r.household_id) && q.filters.every(([k, v]) => String(r[k]) === String(v)));
    if (q.op === 'update') {
      const v = cp(q.values); if (Object.keys(v).some(k => k !== 'state' && k !== 'updated_at')) return { error: { message: 'permission denied for table household_parts' } };
      rows.forEach(r => Object.assign(r, v));
      rows.forEach(r => { const h = db.households[r.household_id]; h.state = stateFromParts(r.household_id); h.updated_at = Math.max((h.updated_at || 0) + 1, r.updated_at);
        fireAll({ table: 'household_parts', household_id: r.household_id, part: r.part, updated_at: r.updated_at }); fireAll({ table: 'households', id: h.id, updated_at: h.updated_at }) });
      return { data: q.ret ? rows.map(r => pick(r, q.ret)) : null } }
    if (q.op === 'insert') return { error: { message: 'permission denied for table household_parts' } };
    return { data: rows.map(r => pick(r, q.cols)) }
  }
  if (q.table === 'members') { let rows = db.members.filter(m => m.user_id === uid); if (q.limit) rows = rows.slice(0, q.limit); return { data: rows.map(r => pick(r, q.cols)) } }
  if (q.table === 'personal') {
    const fire = r => { if (!st.mute) for (const p of pages) p.evaluate(a => window.__rtFire && window.__rtFire(a), { table: 'personal', household_id: r.household_id, user_id: r.user_id, updated_at: r.updated_at }).catch(() => {}) };
    if (q.op === 'insert') {
      const v = q.values;
      if (v.user_id !== uid || !isMember(uid, v.household_id)) return { error: { message: 'new row violates row-level security policy for table "personal"' } };
      if (db.personal[uid]) return { error: { message: 'duplicate key value violates unique constraint "personal_pkey"' } };
      db.personal[uid] = JSON.parse(JSON.stringify(v)); fire(db.personal[uid]);
      return { data: q.ret ? [pick(db.personal[uid], q.ret)] : null } }
    let rows = Object.values(db.personal).filter(r => isMember(uid, r.household_id) && q.filters.every(([k, v]) => String(r[k]) === String(v)));
    if (q.op === 'update') {
      rows = rows.filter(r => r.user_id === uid); // RLS: solo la propria riga
      rows.forEach(r => Object.assign(r, JSON.parse(JSON.stringify(q.values))));
      rows.forEach(fire);
      return { data: q.ret ? rows.map(r => pick(r, q.ret)) : null } }
    return { data: rows.map(r => pick(r, q.cols)) }
  }
  if (q.table === 'households') {
    let rows = Object.values(db.households).filter(h => isMember(uid, h.id) && q.filters.every(([k, v]) => String(h[k]) === String(v)));
    if (q.op === 'update') {
      rows.forEach(h => { const old = stable(h.state); Object.assign(h, JSON.parse(JSON.stringify(q.values)));
        if ('state' in q.values && stable(h.state) !== old) { const np = partsOf(h.state), P = db.parts[h.id] = db.parts[h.id] || {};
          PARTS.forEach(k => { const r = P[k] = P[k] || { household_id: h.id, part: k, state: {}, updated_at: 0 };
            if (stable(r.state) !== stable(np[k])) { r.state = np[k]; r.updated_at = Math.max(r.updated_at + 1, h.updated_at || 0); fireAll({ table: 'household_parts', household_id: h.id, part: k, updated_at: r.updated_at }) } }) } });
      if (rows.length) fireAll({ table: 'households', id: rows[0].id, updated_at: rows[0].updated_at });
      return { data: q.ret ? rows.map(r => pick(r, q.ret)) : null } }
    if (q.single) return rows.length ? { data: pick(rows[0], q.cols) } : { error: { message: 'no rows' } };
    return { data: rows.map(r => pick(r, q.cols)) }
  }
  return { error: { message: 'unknown' } };
}
const FAKE = () => {
  const S = 'fake.session', ses = () => { try { return JSON.parse(localStorage.getItem(S)) } catch (e) { return null } };
  const call = o => window.fakeDb(JSON.stringify({ ...o, uid: (ses() || { user: {} }).user.id })).then(JSON.parse);
  const subs = [];
  window.__rtFire = p => subs.forEach(s => { if (p.table && s.t && p.table !== s.t) return; if (p.id ? s.f === 'id=eq.' + p.id : s.f === 'household_id=eq.' + p.household_id) s.cb({ new: p }) });
  function Q(t) { this.q = { table: t, op: 'select', filters: [] } }
  Q.prototype.select = function (c) { if (this.q.op === 'update' || this.q.op === 'insert') this.q.ret = c; else this.q.cols = c; return this };
  Q.prototype.limit = function (n) { this.q.limit = n; return this };
  Q.prototype.eq = function (k, v) { this.q.filters.push([k, v]); return this };
  Q.prototype.single = function () { this.q.single = true; return this };
  Q.prototype.update = function (o) { this.q.op = 'update'; this.q.values = o; return this };
  Q.prototype.insert = function (o) { this.q.op = 'insert'; this.q.values = o; return this };
  Q.prototype.then = function (a, b) { return call({ kind: 'q', q: this.q }).then(a, b) };
  window.CSC_FAKE_SUPABASE = {
    auth: {
      getSession: () => Promise.resolve({ data: { session: ses() } }),
      signUp: o => call({ kind: 'signup', email: o.email, password: o.password }).then(r => { if (r.data) localStorage.setItem(S, JSON.stringify(r.data.session)); return r }),
      signInWithPassword: o => call({ kind: 'login', email: o.email, password: o.password }).then(r => { if (r.data) localStorage.setItem(S, JSON.stringify(r.data.session)); return r }),
      resetPasswordForEmail: (email) => call({ kind: 'reset', email }),
      verifyOtp: o => call({ kind: 'verify', email: o.email, token: o.token }).then(r => { if (r.data) localStorage.setItem(S, JSON.stringify(r.data.session)); return r }),
      updateUser: o => call({ kind: 'newpass', password: o.password }),
      signOut: () => { localStorage.removeItem(S); return Promise.resolve({}) }
    },
    from: t => new Q(t),
    storage: { from: () => ({
      upload: (path, blob) => new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.readAsDataURL(blob) }).then(d => call({ kind: 'st', op: 'up', path, data: d })),
      download: path => call({ kind: 'st', op: 'down', path }).then(r => r.error ? r : fetch(r.data).then(x => x.blob()).then(b => ({ data: b }))),
      remove: paths => call({ kind: 'st', op: 'rm', paths }),
      list: dir => call({ kind: 'st', op: 'ls', path: dir })
    }) },
    rpc: (name, args) => call({ kind: 'rpc', name, args: args || {} }),
    functions: { invoke: (name, o) => call({ kind: 'fn', name, body: (o || {}).body }) },
    channel: () => { const c = { on: (ev, o, cb) => { subs.push({ t: o.table, f: o.filter, cb }); return c }, subscribe: f => { if (f) setTimeout(() => f('SUBSCRIBED'), 0); return c } }; return c },
    __raw: o => call(o),
    removeChannel: () => { subs.length = 0 }
  };
};


module.exports = { db, st, pages, files, handle, FAKE, partsOf, stateFromParts, stable };
