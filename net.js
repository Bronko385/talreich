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

  // Anmeldung mit E-Mail und Passwort: klappt auch in der App auf dem Startbildschirm (eigener Speicher).
  function login() {
    return new Promise(done => {
      const d = document.createElement('div'); d.id = 'login';
      d.innerHTML = `<div class="lg pan"><h1>Talreich</h1><p>Melde dich mit E-Mail und Passwort an.</p><input id="lgm" type="email" autocomplete="email" placeholder="deine@email.de"><input id="lgp" type="password" autocomplete="current-password" placeholder="Passwort (mind. 8 Zeichen)"><button class="bt g w" id="lgs">Anmelden</button><button class="bt w" id="lgn">Neues Konto anlegen</button><button class="lk" id="lgr">Passwort vergessen?</button><p id="lge" class="dn"></p></div>`;
      document.body.append(d); const $ = s => d.querySelector(s), msg = (t, ok) => { $('#lge').textContent = t; $('#lge').className = ok ? '' : 'dn'; };
      const val = () => { const m = $('#lgm').value.trim(), pw = $('#lgp').value; if (!/.+@.+\..+/.test(m)) { msg('Bitte eine gültige E-Mail eingeben.'); return null; } return { m, pw }; };
      const busy = on => d.querySelectorAll('button').forEach(b => b.disabled = on);
      const fin = () => { d.remove(); done(); };
      const why = e => /invalid login/i.test(e.message) ? 'E-Mail oder Passwort stimmt nicht.' : /not confirmed/i.test(e.message) ? 'Bitte bestätige zuerst deine E-Mail über den Link in der Mail.' : /rate|seconds|security purposes/i.test(e.message) ? 'Bitte warte kurz, bevor du es noch einmal versuchst.' : /password/i.test(e.message) ? 'Das Passwort braucht mindestens 8 Zeichen.' : 'Das hat nicht geklappt. Bitte versuche es noch einmal.';
      const back = location.origin + location.pathname;
      $('#lgs').onclick = async () => { const v = val(); if (!v) return; busy(true); const { error } = await sb.auth.signInWithPassword({ email: v.m, password: v.pw }); busy(false); if (error) return msg(why(error)); fin(); };
      $('#lgn').onclick = async () => { const v = val(); if (!v) return; if (v.pw.length < 8) return msg('Das Passwort braucht mindestens 8 Zeichen.'); busy(true); const { data, error } = await sb.auth.signUp({ email: v.m, password: v.pw, options: { emailRedirectTo: back } }); busy(false); if (error) return msg(why(error)); if (data.session) return fin(); msg(data.user?.identities?.length === 0 ? 'Für diese E-Mail gibt es schon ein Konto. Melde dich an oder tippe auf „Passwort vergessen?“.' : 'Fast geschafft: Bestätige deine E-Mail über den Link in der Mail. Danach meldest du dich hier an.', true); };
      $('#lgr').onclick = async () => { const v = val(); if (!v) return; busy(true); const { error } = await sb.auth.resetPasswordForEmail(v.m, { redirectTo: back }); busy(false); if (error) return msg(why(error)); msg('Wir haben dir eine Mail geschickt. Über den Link legst du ein neues Passwort fest, danach meldest du dich hier an.', true); };
      sb.auth.onAuthStateChange((e, s) => { if (s && e !== 'PASSWORD_RECOVERY' && document.body.contains(d)) fin(); });
    });
  }
  // Link aus "Passwort vergessen": neues Passwort festlegen.
  sb.auth.onAuthStateChange(e => {
    if (e !== 'PASSWORD_RECOVERY') return;
    const d = document.createElement('div'); d.id = 'login';
    d.innerHTML = `<div class="lg pan"><h1>Talreich</h1><p>Lege dein neues Passwort fest.</p><input id="lgp2" type="password" autocomplete="new-password" placeholder="Neues Passwort (mind. 8 Zeichen)"><button class="bt g w" id="lgu">Speichern</button><p id="lge2" class="dn"></p></div>`;
    document.body.append(d);
    d.querySelector('#lgu').onclick = async () => { const pw = d.querySelector('#lgp2').value; if (pw.length < 8) return d.querySelector('#lge2').textContent = 'Das Passwort braucht mindestens 8 Zeichen.'; const { error } = await sb.auth.updateUser({ password: pw }); if (error) return d.querySelector('#lge2').textContent = 'Das hat nicht geklappt. Bitte fordere einen neuen Link an.'; d.remove(); };
  });
  const logout = async () => { await sb.auth.signOut(); try { localStorage.removeItem(CACHE); } catch { } location.reload(); };
  return { st, start, poll, flush, op, send, cache, cached, logout, get test() { return st.test; }, get admin() { return st.admin; } };
})();
