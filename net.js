/* Talreich: Verbindung zum Server. Der Server rechnet die Welt, der Browser zeigt sie an. */
const NET = (() => {
  const C = window.TR_CONF, CODE = 'talreich-code';
  let code = null; try { code = localStorage.getItem(CODE); } catch { }
  const q = new URLSearchParams(location.search), TEST = q.has('testwelt'), CACHE = 'talreich-' + (TEST ? 'test' : 'live');
  const st = { seq: 0, test: TEST, admin: false, busy: false, wait: [], ev: [], v: C.v, on: null, last: 0, err: 0 };
  let name = null;  // Name des eigenen Reichs, kommt vom Server
  let key = null;   // Testschlüssel für automatische Tests (nur Testwelten)
  try { key = sessionStorage.getItem('tr-testkey'); } catch { }

  async function call(body) {
    const h = { 'Content-Type': 'application/json', apikey: C.key };
    if (key) h['x-test-key'] = key; else { if (!code) throw Object.assign(new Error('Bitte gib deinen Spielercode ein.'), { login: true }); h['x-spielcode'] = code; }
    const r = await fetch(C.url + '/functions/v1/spiel', { method: 'POST', headers: h, signal: AbortSignal.timeout?.(20000), body: JSON.stringify({ ...body, test: TEST, since: st.seq, mess: st.mess?.(), lade: st.lade, tz: -new Date().getTimezoneOffset() }) });
    if (st.lade) st.lade = undefined;
    const j = await r.json().catch(() => ({ error: 'Keine Antwort vom Server.' }));
    if (r.status === 401) { if (!key) forget(); throw Object.assign(new Error(j.error), { login: true }); }
    if (j.error) throw new Error(j.error);
    if (j.v && j.v !== C.v) update(j.v);
    st.test = j.test; st.admin = j.admin; if (j.name) name = j.name; st.v = j.v; st.last = Date.now(); st.err = 0;
    for (const x of j.events || []) if (x.n > st.seq && !(body.op === 'act' && NOW.has(x.e.act))) st.ev.push(x.e);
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
  // Planbare Aktionen zeigen ihre Wirkung (Münzen, Klang) sofort; der Server schickt sie dann nicht noch einmal.
  const NOW = new Set(['collect', 'build', 'upgrade', 'raze', 'absagen', 'research', 'settle', 'recruit', 'garrison', 'kasse', 'kauf', 'task', 'crew', 'damBuild', 'damUp', 'gate', 'ship', 'work', 'deliver', 'palisade', 'posten']), realTake = FL.take;
  let depth = 0;
  for (const n of Object.keys(FL.A)) {
    const f = FL.A[n];
    FL.A[n] = (...a) => { const top = !depth, fx = top && NOW.has(n); if (fx) realTake(); depth++; let r; try { r = f(...a); } finally { depth--; } if (fx) st.ev.push(...realTake()); if (top && !(typeof r === 'string' && r)) send({ n, a: a.map(x => Array.isArray(x) ? x.slice() : x && typeof x === 'object' ? { ...x } : x) }); return r; };
  }
  FL.take = () => { realTake(); return st.ev.splice(0); };

  let timer = null;
  function send(a) { st.wait.push(a); clearTimeout(timer); timer = setTimeout(flush, 20); }
  // Warten schon neue Aktionen, wäre dieser Stand veraltet (Getanes käme kurz zurück). Die nächste Antwort bringt den richtigen.
  const zeig = s => { if (!st.wait.length) st.on?.state(s); };
  // Eine Aktion ausführen und warten, bis der Server geantwortet hat. Leerer Text heißt: angenommen.
  async function sicher(f) { const ruhe = async () => { while (st.busy || st.wait.length) await new Promise(r => setTimeout(r, 40)); }; await ruhe(); st.still = true; st.nein = 'Keine Verbindung zum Server.'; try { const r = f(); if (typeof r === 'string' && r) return r; await ruhe(); return st.nein; } finally { st.still = false; } }
  async function flush() {
    if (st.busy || !st.wait.length) return; st.busy = true; const acts = st.wait.splice(0, 20);
    try { let j = await call({ op: 'act', acts }); while (j.busy) { j = await call({ op: 'load' }); if (!j.more) j = await call({ op: 'act', acts }); } if (st.still) st.nein = (j.res || []).find(m => m) || ''; else (j.res || []).forEach(m => m && st.on?.msg(m)); zeig(j.state); }
    catch (e) { if (!st.still) st.on?.msg(e.message || 'Keine Verbindung zum Server.'); setTimeout(poll, 500); }
    finally { st.busy = false; if (st.wait.length) flush(); }
  }
  async function poll() {
    if (st.busy || st.wait.length) return; st.busy = true;
    try { let j = await call({ op: 'load' }); while (j.more) j = await call({ op: 'load' }); zeig(j.state); }
    catch (e) { if (e.login) location.reload(); else if (++st.err === 3) st.on?.msg('Keine Verbindung zum Server. Ich versuche es weiter.'); }
    finally { st.busy = false; if (st.wait.length) flush(); }
  }
  async function op(o, x, prog) { while (st.busy) await new Promise(r => setTimeout(r, 100)); st.busy = true; try { let j = await call({ op: o, ...x }); while (j.more) { prog?.(j.state); j = await call({ op: 'load' }); } st.on?.state(j.state); } catch (e) { st.on?.msg(e.message); } finally { st.busy = false; } }

  // Erster Start: anmelden, dann Welt laden (bei langer Abwesenheit in Etappen).
  async function start(progress) {
    if (!key && !code) await login();
    const old = cached(); if (old) st.seq = old.seq || 0;
    let j = await call({ op: 'load' });
    if (!key && !j.name) await askName(false);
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
      $('#lgn').onclick = () => { d.remove(); askName(true).then(done); };
    });
  }
  // Reichsname: beim neuen Spiel (legt dann das Konto an), für ältere Spielstände ohne Namen und im Menü.
  const okName = v => { const n = v.replace(/\s+/g, ' ').trim(); return n.length < 3 || n.length > 20 ? 'Der Name braucht 3 bis 20 Zeichen.' : /^[\p{L}][\p{L}\p{M}\p{N} '’.-]*$/u.test(n) ? '' : 'Bitte nur Buchstaben, Zahlen, Leerzeichen und Bindestrich.'; };
  function askName(first, again) {
    return new Promise(done => {
      const d = document.createElement('div'); d.id = 'login';
      d.innerHTML = `<div class="lg pan"><h1>${first ? 'Dein Reich' : again ? 'Reich umbenennen' : 'Wie heißt dein Reich?'}</h1><p>${first ? 'Wie soll dein Reich heißen? ' : again ? '' : 'Ab jetzt trägt jedes Reich einen Namen. '}Alle im Tal sehen ihn auf der Karte und in der Rangliste.</p><input id="lgname" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="zum Beispiel Falkenrode" value="${again && name ? name.replace(/"/g, '&quot;') : ''}"><p class="hint">3 bis 20 Zeichen</p><button class="bt g w" id="lgok">${first ? 'Weiter' : 'Speichern'}</button>${first || again ? '<button class="lk" id="lgx">Zurück</button>' : ''}<p id="lge" class="dn"></p></div>`;
      document.body.append(d); const $ = s => d.querySelector(s), msg = t => $('#lge').textContent = t, inp = $('#lgname');
      inp.focus(); inp.oninput = () => msg(''); inp.onkeydown = e => { if (e.key === 'Enter') $('#lgok').click(); };
      if ($('#lgx')) $('#lgx').onclick = () => { d.remove(); if (first) login().then(done); else done(); };
      $('#lgok').onclick = async () => {
        const n = inp.value.replace(/\s+/g, ' ').trim(), bad = okName(n); if (bad) return msg(bad);
        d.querySelectorAll('button').forEach(b => b.disabled = true); msg('');
        let j; try { const h = { 'Content-Type': 'application/json', apikey: C.key }; if (!first) { if (key) h['x-test-key'] = key; else h['x-spielcode'] = code; }
          const r = await fetch(C.url + '/functions/v1/spiel', { method: 'POST', headers: h, body: JSON.stringify({ op: first ? 'konto' : 'name', name: n }) }); j = await r.json(); } catch { j = { error: 'Keine Verbindung zum Server.' }; }
        d.querySelectorAll('button').forEach(b => b.disabled = false);
        if (first) { if (!j.code) return msg(j.error || 'Das hat nicht geklappt.'); keep(j.code); name = n; d.remove(); showCode(j.code, true, done); }
        else { if (!j.name) return msg(j.error || 'Das hat nicht geklappt.'); name = j.name; d.remove(); done(name); }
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
  return { st, start, poll, flush, send, sicher, op, cache, cached, logout, showCode: () => code && showCode(code, false), get code() { return code; }, get name() { return name; }, rename: () => askName(false, true), get test() { return st.test; }, get admin() { return st.admin; } };
})();
