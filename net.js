/* Talreich: Verbindung zum Server. Der Server rechnet die Welt, der Browser zeigt sie an. */
const NET = (() => {
  const C = window.TR_CONF, sb = supabase.createClient(C.url, C.key, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'implicit' } });
  const q = new URLSearchParams(location.search), TEST = q.has('testwelt'), CACHE = 'talreich-' + (TEST ? 'test' : 'live');
  const st = { seq: 0, test: TEST, admin: false, busy: false, wait: [], ev: [], v: C.v, on: null, last: 0, err: 0 };
  let key = null;   // Testschlüssel für automatische Tests (nur Testwelten)
  try { key = sessionStorage.getItem('tr-testkey'); } catch { }

  async function call(body) {
    const h = { 'Content-Type': 'application/json', apikey: C.key };
    if (key) h['x-test-key'] = key; else { const { data } = await sb.auth.getSession(); if (!data.session) throw Object.assign(new Error('Bitte melde dich an.'), { login: true }); h.Authorization = 'Bearer ' + data.session.access_token; }
    const r = await fetch(C.url + '/functions/v1/spiel', { method: 'POST', headers: h, body: JSON.stringify({ ...body, test: TEST, since: st.seq, tz: -new Date().getTimezoneOffset() }) });
    const j = await r.json().catch(() => ({ error: 'Keine Antwort vom Server.' }));
    if (r.status === 401) throw Object.assign(new Error(j.error), { login: true });
    if (j.error) throw new Error(j.error);
    st.test = j.test; st.admin = j.admin; st.v = j.v; st.last = Date.now(); st.err = 0;
    for (const x of j.events || []) if (x.n > st.seq) st.ev.push(x.e);
    st.seq = Math.max(st.seq, j.seq || 0);
    return j;
  }
  const cache = s => { try { localStorage.setItem(CACHE, JSON.stringify({ S: s, seq: st.seq })); } catch { } };
  const cached = () => { try { const c = JSON.parse(localStorage.getItem(CACHE)); return c && c.S && c.S.ter ? c : null; } catch { return null; } };

  // Aktionen: lokal sofort zeigen, dann an den Server. Fehler kommen als Meldung zurück.
  let depth = 0;
  for (const n of Object.keys(FL.A)) {
    const f = FL.A[n];
    FL.A[n] = (...a) => { depth++; let r; try { r = f(...a); } finally { depth--; } if (!depth && typeof r !== 'string') send({ n, a: a.map(x => x && typeof x === 'object' ? { ...x } : x) }); return r; };
  }
  const realTake = FL.take; FL.take = () => { realTake(); return st.ev.splice(0); };

  let timer = null;
  function send(a) { st.wait.push(a); clearTimeout(timer); timer = setTimeout(flush, 120); }
  async function flush() {
    if (st.busy || !st.wait.length) return; st.busy = true; const acts = st.wait.splice(0, 20);
    try { let j = await call({ op: 'act', acts }); while (j.busy) { j = await call({ op: 'load' }); if (!j.more) j = await call({ op: 'act', acts }); } (j.res || []).forEach(m => m && st.on?.msg(m)); st.on?.state(j.state); }
    catch (e) { st.on?.msg(e.message || 'Keine Verbindung zum Server.'); poll(); }
    finally { st.busy = false; if (st.wait.length) flush(); }
  }
  async function poll() {
    if (st.busy || st.wait.length) return; st.busy = true;
    try { let j = await call({ op: 'load' }); while (j.more) j = await call({ op: 'load' }); st.on?.state(j.state); }
    catch (e) { if (e.login) location.reload(); else if (++st.err === 3) st.on?.msg('Keine Verbindung zum Server. Ich versuche es weiter.'); }
    finally { st.busy = false; }
  }
  async function op(o, x, prog) { while (st.busy) await new Promise(r => setTimeout(r, 100)); st.busy = true; try { let j = await call({ op: o, ...x }); while (j.more) { prog?.(j.state); j = await call({ op: 'load' }); } st.on?.state(j.state); } catch (e) { st.on?.msg(e.message); } finally { st.busy = false; } }

  // Erster Start: anmelden, dann Welt laden (bei langer Abwesenheit in Etappen).
  async function start(progress) {
    if (!key) { const { data } = await sb.auth.getSession(); if (!data.session) await login(); }
    const old = cached(); if (old) st.seq = old.seq || 0;
    let j = await call({ op: 'load' });
    while (j.more) { progress(j.state); j = await call({ op: 'load' }); }
    return { S: j.state, old: old?.S };
  }

  function login() {
    return new Promise(done => {
      const d = document.createElement('div'); d.id = 'login';
      d.innerHTML = `<div class="lg pan"><h1>Talreich</h1><p>Melde dich mit deiner E-Mail an. Du bekommst einen Link zum Anmelden.</p><input id="lgm" type="email" autocomplete="email" placeholder="deine@email.de"><button class="bt g w" id="lgs">Anmelden</button><div id="lgc" hidden><p>Schau in dein Postfach und tippe auf den Link in der Mail. Öffne ihn am besten auf diesem Gerät. Hast du einen Code bekommen, kannst du ihn hier eingeben.</p><input id="lgk" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Code"><button class="bt g w" id="lgv">Bestätigen</button></div><p id="lge" class="dn"></p></div>`;
      document.body.append(d); const $ = s => d.querySelector(s), msg = t => $('#lge').textContent = t;
      $('#lgs').onclick = async () => { const m = $('#lgm').value.trim(); if (!/.+@.+\..+/.test(m)) return msg('Bitte eine gültige E-Mail eingeben.'); $('#lgs').disabled = true; const { error } = await sb.auth.signInWithOtp({ email: m, options: { emailRedirectTo: location.origin + location.pathname + location.search } }); $('#lgs').disabled = false; if (error) return msg(/rate|seconds/i.test(error.message) ? 'Bitte warte kurz, bevor du es noch einmal versuchst.' : 'Das hat nicht geklappt. Bitte versuche es noch einmal.'); msg(''); $('#lgc').hidden = false; $('#lgk').focus(); };
      $('#lgv').onclick = async () => { const { error } = await sb.auth.verifyOtp({ email: $('#lgm').value.trim(), token: $('#lgk').value.trim(), type: 'email' }); if (error) return msg('Der Code stimmt nicht oder ist abgelaufen.'); d.remove(); done(); };
      sb.auth.onAuthStateChange((e, s) => { if (s && document.body.contains(d)) { d.remove(); done(); } });
    });
  }
  const logout = async () => { await sb.auth.signOut(); try { localStorage.removeItem(CACHE); } catch { } location.reload(); };
  return { st, start, poll, flush, op, send, cache, cached, logout, get test() { return st.test; }, get admin() { return st.admin; } };
})();
