/* Talreich: Verbindung zum Server. Der Server rechnet die Welt, der Browser zeigt sie an. */
const NET = (() => {
  const C = window.TR_CONF, CODE = 'talreich-code';
  let code = null; try { code = localStorage.getItem(CODE); } catch { }
  const q = new URLSearchParams(location.search), TEST = q.has('testwelt'), CACHE = 'talreich-' + (TEST ? 'test' : 'live');
  const st = { seq: 0, test: TEST, admin: false, busy: false, wait: [], ev: [], v: C.v, on: null, last: 0, err: 0 };
  let key = null;   // Testschlüssel für automatische Tests (nur Testwelten)
  try { key = sessionStorage.getItem('tr-testkey'); } catch { }

  async function call(body) {
    const h = { 'Content-Type': 'application/json', apikey: C.key };
    if (key) h['x-test-key'] = key; else { if (!code) throw Object.assign(new Error('Bitte gib deinen Spielercode ein.'), { login: true }); h['x-spielcode'] = code; }
    const r = await fetch(C.url + '/functions/v1/spiel', { method: 'POST', headers: h, body: JSON.stringify({ ...body, test: TEST, since: st.seq, tz: -new Date().getTimezoneOffset() }) });
    const j = await r.json().catch(() => ({ error: 'Keine Antwort vom Server.' }));
    if (r.status === 401) { if (!key) forget(); throw Object.assign(new Error(j.error), { login: true }); }
    if (j.error) throw new Error(j.error);
    if (j.v && j.v !== C.v) update(j.v);
    st.test = j.test; st.admin = j.admin; st.v = j.v; st.last = Date.now(); st.err = 0;
    for (const x of j.events || []) if (x.n > st.seq) st.ev.push(x.e);
    st.seq = Math.max(st.seq, j.seq || 0);
    return j;
  }
  // Neue Version auf dem Server: Seite einmal frisch laden (am Zwischenspeicher vorbei).
  function update(v) {
    try { const [w, n, t] = (sessionStorage.getItem('tr-update') || '').split('|'); const k = w === v ? +n : 0; if (k >= 3 || Date.now() - (+t || 0) < 6e4) return; sessionStorage.setItem('tr-update', `${v}|${k + 1}|${Date.now()}`); } catch { return; }
    const u = new URL(location.href); u.searchParams.set('u', Date.now().toString(36)); location.replace(u.href);
  }
  const cache = s => { try { localStorage.setItem(CACHE, JSON.stringify({ S: s, seq: st.seq })); } catch { } };
  const cached = () => { try { const c = JSON.parse(localStorage.getItem(CACHE)); return c && c.S && c.S.ter ? c : null; } catch { return null; } };

  // Aktionen: lokal sofort zeigen, dann an den Server. Fehler kommen als Meldung zurück.
  let depth = 0;
  for (const n of Object.keys(FL.A)) {
    const f = FL.A[n];
    FL.A[n] = (...a) => { depth++; let r; try { r = f(...a); } finally { depth--; } if (!depth && !(typeof r === 'string' && r)) send({ n, a: a.map(x => x && typeof x === 'object' ? { ...x } : x) }); return r; };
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
    if (!key && !code) await login();
    const old = cached(); if (old) st.seq = old.seq || 0;
    let j = await call({ op: 'load' });
    while (j.more) { progress(j.state); j = await call({ op: 'load' }); }
    return { S: j.state, old: old?.S };
  }

  const forget = () => { code = null; try { localStorage.removeItem(CODE); localStorage.removeItem(CACHE); } catch { } };
  const keep = c => { code = c; try { localStorage.setItem(CODE, c); } catch { } };
  const pretty = c => c.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-');

  // Start ohne Code: neues Spiel (Code wird erzeugt und angezeigt) oder vorhandenen Code eingeben.
  function login() {
    return new Promise(done => {
      const d = document.createElement('div'); d.id = 'login';
      d.innerHTML = `<div class="lg pan"><h1>Talreich</h1><p>Fünf Häuser, ein Tal, zwölf Wochen.</p><button class="bt g w" id="lgn">Neues Spiel starten</button><p class="or">oder mit deinem Spielercode weiterspielen</p><input id="lgc" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"><button class="bt w" id="lgs">Weiterspielen</button><p id="lge" class="dn"></p></div>`;
      document.body.append(d); const $ = s => d.querySelector(s), msg = t => $('#lge').textContent = t, busy = on => d.querySelectorAll('button').forEach(b => b.disabled = on);
      $('#lgc').oninput = e => { const v = pretty(e.target.value).slice(0, 19); if (v !== e.target.value) e.target.value = v; };
      $('#lgs').onclick = async () => {
        const c = $('#lgc').value.replace(/[^A-Za-z0-9]/g, ''); if (c.length !== 16) return msg('Der Spielercode hat 16 Zeichen.');
        busy(true); keep(pretty(c)); try { await call({ op: 'load' }); d.remove(); done(); } catch (e) { forget(); msg(e.login ? 'Diesen Spielercode kennen wir nicht. Bitte prüfe ihn noch einmal.' : (e.message || 'Keine Verbindung zum Server.')); } finally { busy(false); }
      };
      $('#lgn').onclick = async () => {
        busy(true); let j; try { const r = await fetch(C.url + '/functions/v1/spiel', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.key }, body: JSON.stringify({ op: 'konto' }) }); j = await r.json(); } catch { j = { error: 'Keine Verbindung zum Server.' }; } busy(false);
        if (!j.code) return msg(j.error || 'Das hat nicht geklappt.');
        keep(j.code); showCode(j.code, true, () => { d.remove(); done(); });
      };
    });
  }
  // Code anzeigen: beim ersten Start und im Menü.
  function showCode(c, first, then) {
    const d = document.createElement('div'); d.id = 'login';
    d.innerHTML = `<div class="lg pan"><h1>${first ? 'Dein Spielercode' : 'Spielercode'}</h1><p>Mit diesem Code spielst du auf jedem Gerät weiter, zum Beispiel am PC und in der App auf dem Startbildschirm. ${first ? '<b>Schreib ihn dir auf oder mach ein Bildschirmfoto.</b> Ohne Code ist dein Tal verloren.' : 'Gib ihn niemandem, sonst kann er in deinem Namen spielen.'}</p><div class="code">${c}</div><button class="bt w" id="lgk">Code kopieren</button><button class="bt g w" id="lgo">${first ? 'Ich habe ihn notiert' : 'Fertig'}</button></div>`;
    document.body.append(d);
    d.querySelector('#lgk').onclick = async e => { try { await navigator.clipboard.writeText(c); e.target.textContent = 'Kopiert'; } catch { e.target.textContent = 'Bitte von Hand abschreiben'; } };
    d.querySelector('#lgo').onclick = () => { d.remove(); then?.(); };
  }
  const logout = () => { forget(); location.reload(); };
  return { st, start, poll, flush, op, send, cache, cached, logout, showCode: () => code && showCode(code, false), get code() { return code; }, get test() { return st.test; }, get admin() { return st.admin; } };
})();
