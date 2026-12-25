/* Talreich, Gefecht auf der Karte: Boote beladen, landen, Beute holen, das eigene Dorf verteidigen.
   Gerechnet wird in kampf.js. Hier stehen Bild und Bedienung, der Server bekommt am Ende die Liste der Befehle. */
const GEF = (() => {
  const K = KAMPF, W = WORLD, ART = [['m', 'miliz'], ['s', 'soeldner'], ['b', 'bogen']], IDX = { P: 0, J: 1, D: 2, M: 3, L: 4 };
  let H, el = {}, x, ph = '', i = 0, G = null, log = [], acc = 0, zeit = 0, wahl = 0, crew = null, laeufer = [], B = [], zieh = null, alt = {}, hint = '', hintT = 0, weg = [], eis = false;
  const S = () => FL.S, P = () => FL.pl('P'), I = k => H.I(k), sum = u => u.m + u.s + u.b, dorf = k => { const n = FL.NAME[k]; return n + (/s$/.test(n) ? '’' : 's') + ' Dorf'; };
  const frei = k => Math.floor(P().u[k]) - crew[0][k] - crew[1][k], schiff = () => eis ? 'Trupp' : 'Boot';
  const uhr = t => { const s = Math.ceil(Math.max(0, t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const waren = o => Object.entries(o).filter(q => q[1] >= 1).sort((a, b) => b[1] * (b[0] === 'gold' ? 1 : FL.GOODS[b[0]].p) - a[1] * (a[0] === 'gold' ? 1 : FL.GOODS[a[0]].p)).slice(0, 4).map(([k, n]) => `<span class="wr">${I(k)}${H.num(n)}</span>`).join('') || 'nichts';
  const scr = (a, b, h = 0) => MAP.scr(MAP.uv(a, b, MAP.hgt(a, b) + h)), px = () => MAP.cam.z / 160;

  /* ---- Aufbau ---- */
  function init(h) {
    H = h; const g = document.getElementById('game'); for (const [id, tag] of [['gc', 'canvas'], ['gk', 'div'], ['gf', 'div'], ['gg', 'div']]) { const e = el[id] = document.createElement(tag); e.id = id; e.className = 'gef'; e.hidden = true; g.append(e); } x = el.gc.getContext('2d');
    for (const id of ['gf', 'gg']) el[id].addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-g]'); if (!b || b.disabled) return; TU[b.dataset.g](b.dataset.v); ui(); });
    el.gc.addEventListener('pointerdown', ab); el.gc.addEventListener('pointermove', be); el.gc.addEventListener('pointerup', auf); el.gc.addEventListener('pointercancel', () => { zieh = null; }); addEventListener('resize', () => { if (ph) setTimeout(blick, 60); });
  }
  function an(p, n) { ph = p; i = n; zieh = null; hint = ''; document.body.classList.add('gefecht'); el.gc.hidden = false; eis = FL.ice(); alt = {}; ui(); blick(); }
  function aus() { ph = ''; G = null; B = []; weg = []; laeufer = []; document.body.classList.remove('gefecht'); for (const k in el) el[k].hidden = true; H.zurueck(); }
  // Ausschnitt so wählen, dass Dorf und Ufer zwischen Kopf und Fuß passen
  function blick() {
    if (!ph) return; const h = W.ter[i], U = K.geo(i).ufer, X = [h.x - 6, h.x + 6], Z = [h.z - 8, h.z + 6]; for (const u of U) if (u.e < 14.5) { X.push(u.x - u.nx * 4.6); Z.push(u.z - u.nz * 4); } for (const b of S().ter[i].b) if (K.dist(b, h) < 13) { X.push(b.x - 1.5, b.x + 1.5); Z.push(b.z - 3, b.z + 1); }
    const a = Math.min(...X), b = Math.max(...X), c = Math.min(...Z), d = Math.max(...Z), unten = MAP.wide ? 0 : el.gf.offsetHeight + 24, oben = MAP.wide ? 0 : 76, z = Math.max(1500, Math.min(3000, MAP.vw / (b - a) * 160 * .98, (MAP.vh - unten - oben) / ((d - c) * .766 / 150 * MAP.ASP)));
    MAP.go((a + b) / 2, (c + d) / 2, z, 0); const t = MAP.cam.to, p = MAP.uv((a + b) / 2, (c + d) / 2); if (t) { t.x = p[0]; t.y = p[1] + ((unten - oben) / 2) / (t.z * MAP.ASP); }
  }

  /* ---- Schritte ---- */
  function laden(n) {
    const a = P().u, m = { m: Math.floor(a.m), s: Math.floor(a.s), b: Math.floor(a.b) }, v = S().besatz; crew = [0, 1].map(() => ({ m: 0, s: 0, b: 0 }));
    if (v) for (const q of [0, 1]) for (const [k] of ART) { const z = Math.min(v[q][k], m[k]); crew[q][k] = z; m[k] -= z; }
    else for (let r = 0; r < 48; r++) { const q = r % 2, k = ['s', 'm', 'b', 'm'].find((k, j) => m[k] > 0 && j >= Math.floor(r / 2) % 3) || ART.map(q => q[0]).find(k => m[k] > 0); if (!k || sum(crew[q]) >= K.PLATZ) continue; crew[q][k]++; m[k]--; }
    const U = K.geo(0).ufer, o = U.reduce((b, u, j) => u.e < U[b].e ? j : b, 0); B = [-6, 6].map((d, j) => { const u = U[Math.max(0, Math.min(U.length - 1, o + d))]; return { n: j, x: u.x - u.nx * 1.7, z: u.z - u.nz * 1.7, u }; }); wahl = sum(crew[0]) < K.PLATZ ? 0 : 1; laeufer = []; ziel = n; an('laden', 0);
  }
  let ziel = 1; const tor = () => { const b = S().ter[0].b.find(b => b.k === 'kaserne' && b.l), w = W.ter[0]; return b ? { x: b.x, z: b.z + 2 } : { x: w.x, z: w.z + 4 }; };
  function landung() { G = null; const U = K.geo(ziel).ufer; B = [.3, .7].map((f, n) => { const l = Math.floor(U.length * f), u = U[l]; return { n, l, x: u.x - u.nx * 2.8, z: u.z - u.nz * 2.8, land: false, leer: !sum(crew[n]) }; }).filter(b => !b.leer); an('landung', ziel); }
  function anlegen(b, l) { const U = K.geo(ziel).ufer, o = B.find(q => q !== b && q.land); if (o && Math.abs(o.l - l) < 6) l = o.l + (l >= o.l && o.l + 6 < U.length || o.l < 6 ? 6 : -6); l = Math.max(0, Math.min(U.length - 1, l)); const u = U[l]; Object.assign(b, { l, land: true, x: u.x - u.nx * 1.5, z: u.z - u.nz * 1.5 }); H.ton('tap'); if (B.every(q => q.land)) start('raub'); }
  // Der Server stellt beide Seiten auf. Erst seine Aufstellung zählt.
  async function start(art) {
    ph = 'warten'; ui(); const f = await NET.sicher(() => art === 'raub' ? FL.A.raubzug(ziel, crew[0], crew[1], B.find(b => b.n === 0)?.l ?? 0, B.find(b => b.n === 1)?.l ?? 0) : FL.A.abwehr());
    if (f || !S().kampf) { H.fehler(f || 'Keine Verbindung zum Server. Bitte versuche es gleich noch einmal.'); return aus(); }
    G = K.neu(S().kampf); log = []; acc = 0; weg = []; wahl = 0; for (const T of G.B) T.p = null; an(art, G.A.i); if (art === 'schutz') H.ton('alarm');
  }
  function schutz() { eis = FL.ice(); probe(); an('bereit', 0); }
  function probe() { const V = FL.wehr(0); G = K.neu({ art: 'schutz', i: 0, seed: 7, boote: [], H: [], n: 3 + P().city, v: 0, V, P: [], ph: 1, T: [], kA: 1, kV: 1 }); G.alarm = false; wahl = 0; }
  function ende() {
    ph = 'ende'; const A = G.A, R = K.ergebnis(G), raub = A.art === 'raub', da = sum(R.da), tot = sum(raub ? R.totA : R.totV), st = raub ? sum(R.start) : A.V.reduce((a, v) => a + sum(v.u), 0), wert = Object.entries(R.beute).reduce((a, [k, n]) => a + n * (k === 'gold' ? 1 : FL.GOODS[k].p), 0), voll = A.H.reduce((a, h) => a + h.f * h.m * (h.w === 'gold' ? 1 : FL.GOODS[h.w].p), 0), q = wert / Math.max(1, voll), L = [...log];
    const Z = raub ? [['Erbeutet', waren(R.beute)], ['Verluste', tot ? `${tot} von ${st} Kriegern` : 'keine'], [`Häuser von ${FL.NAME[A.def]}`, 'unbeschädigt'], [`${FL.NAME[A.def]} weiß Bescheid`, '<i>Rache möglich</i>']] : [['Gestohlen', waren(R.beute)], [`${FL.NAME[A.who]} verliert`, `${sum(R.totA)} von ${sum(R.start)} Leuten`], ['Deine Verluste', tot ? `${tot} von ${st} Kriegern` : 'keine']];
    const [t, u] = raub ? !da ? ['Alle verloren', 'Zu lange geblieben. Geh beim nächsten Mal früher zum Boot.'] : [q > .4 ? 'Fette Beute!' : q > .15 ? 'Gute Beute!' : 'Magere Beute', eis ? 'Deine Krieger sind auf dem Heimweg.' : 'Deine Boote sind auf dem Heimweg.'] : q < .06 ? ['Angriff abgewehrt!', `${FL.NAME[A.who]} zieht fast leer wieder ab.`] : q < .16 ? ['Gut gehalten', 'Ein paar Waren sind weg. Deine Häuser stehen noch.'] : ['Sie sind entkommen', `${FL.NAME[A.who]} hat Waren mitgenommen. Deine Häuser stehen noch.`];
    H.ton(raub ? da && q > .1 ? 'win' : 'lose' : q < .16 ? 'win' : 'lose'); ui(); gross(raub ? 'raub' : 'burg', t, u, Z); (async () => { for (let n = 0; n < 8; n++) { const f = await NET.sicher(() => n ? (NET.send({ n: 'kampfende', a: [L] }), '') : FL.A.kampfende(L)); if (!/Verbindung/.test(f)) return; await new Promise(r => setTimeout(r, 3000)); } H.fehler('Keine Verbindung zum Server. Dein Ergebnis kommt an, sobald du wieder online bist.'); })();
  }
  const gross = (ic, t, u, Z) => { el.gg.innerHTML = `<div><div class="med">${I(ic)}</div><h2>${t}</h2><p>${u}</p>${Z.map(([a, b]) => `<div class="kz"><span>${a}</span><b>${b}</b></div>`).join('')}<button class="kb" data-g="fertig">Weiter</button></div>`; el.gg.hidden = false; };
  // Ergebnis eines Überfalls, den die Trupps ohne den Spieler abgewehrt haben
  function bericht(r) { const n = FL.NAME[r.who], q = r.wert / Math.max(1, r.voll); return `<h2>${q < .12 ? 'Überfall abgewehrt' : `${n} hat dich überfallen`}</h2><p>${q < .12 ? `Deine Trupps haben ${n} vertrieben.` : 'Deine Trupps haben allein gekämpft. Führst du sie selbst, sind sie stärker.'}</p><div class="gkz"><span>Gestohlen</span><b>${waren(r.loot)}</b></div><div class="gkz"><span>${n} verliert</span><b>${r.tot} von ${r.start} Leuten</b></div><div class="gkz"><span>Deine Verluste</span><b>${r.totV || 'keine'}</b></div><div class="duo"><button class="bt" data-a="ok">Weiter</button><button class="bt g" data-a="dorfschutz">Dorf schützen</button></div>`; }

  const TU = {
    boot(v) { wahl = +v; H.ton('tap'); }, wahl(v) { wahl = +v; H.ton('tap'); }, zurueck: aus, fertig: aus, laden() { laden(ziel); }, los() { if (sum(crew[0]) + sum(crew[1])) landung(); }, heim() { cmd(3, 0, 0, 0); },
    mehr(k) { if (frei(k) < 1 || sum(crew[wahl]) >= K.PLATZ) return; crew[wahl][k]++; H.ton('tap'); const t = tor(), b = B[wahl]; laeufer.push({ a: k, x: t.x, z: t.z, zx: b.u.x, zz: b.u.z, ph: Math.random() * 6 }); },
    weniger(k) { if (!crew[wahl][k]) return; crew[wahl][k]--; H.ton('tap'); const t = tor(), b = B[wahl]; laeufer.push({ a: k, x: b.u.x, z: b.u.z, zx: t.x, zz: t.z, ph: Math.random() * 6 }); },
    kampf() { if (S().droht) start('schutz'); },
  };
  function cmd(a, n, b, c) { if (!G || G.ende || log.length > 2900) return; const q = [G.n, a, n, Math.round(b), Math.round(c)]; log.push(...q); K.befehl(G, q); H.ton('tap'); }
  const sage = t => { hint = t; hintT = 3; };

  /* ---- Tafeln oben und unten ---- */
  function set(id, h, k = '') { const e = el[id]; e.hidden = !h; if (alt[id] !== h) { e.innerHTML = h; alt[id] = h; } const c = 'gef ' + k; if (e.className !== c) e.className = c; }
  const kopf = (ic, t, u, r = '', rot) => set('gk', `<div class="med">${I(ic)}</div><div><b>${t}</b><small>${hint || u}</small></div>${r ? `<div class="r">${r}</div>` : ''}`, rot ? 'rot' : '');
  function ui() {
    if (!ph) return; const d = FL.ALL[ziel];
    if (ph === 'laden') { const c = crew[wahl], pp = ART.flatMap(([k, ic]) => Array(c[k]).fill(ic)); kopf(eis ? 'heer' : 'boot', 'Wer kommt mit?', `Überfall auf ${dorf(d)}`);
      set('gf', `<div class="krow">${[0, 1].map(b => `<button class="kk ${b === wahl ? 'ist' : ''}" data-g="boot" data-v="${b}">${schiff()} ${b + 1}<small>${sum(crew[b])} von ${K.PLATZ}</small></button>`).join('')}</div><div class="pips">${Array.from({ length: K.PLATZ }, (_, n) => pp[n] ? `<i class="v">${I(pp[n])}</i>` : '<i></i>').join('')}</div>${ART.filter(([k]) => k !== 'b' || FL.open(FL.U.b)).map(([k, ic]) => { const f = frei(k); return `<div class="kw">${I(ic)}<span>${FL.U[k].n}<small>${f > 0 ? `noch ${f} im Dorf` : Math.floor(P().u[k]) ? 'alle dabei' : 'keine angeworben'}</small></span><button data-g="weniger" data-v="${k}" aria-label="${FL.U[k].n} weniger" ${c[k] ? '' : 'disabled'}>−</button><b>${c[k]}</b><button class="g" data-g="mehr" data-v="${k}" aria-label="${FL.U[k].n} mehr" ${f > 0 && sum(c) < K.PLATZ ? '' : 'disabled'}>+</button></div>`; }).join('')}<div class="krow"><button class="kb leise kurz" data-g="zurueck">Zurück</button><button class="kb" data-g="los" ${sum(crew[0]) + sum(crew[1]) ? '' : 'disabled'}>${eis ? 'Losziehen' : 'Losfahren'}</button></div>`); }
    if (ph === 'landung') { const n = B.filter(b => b.land).length, w = eis ? 'Trupps' : 'Boote'; kopf(eis ? 'heer' : 'boot', `Zieh die ${w} ans Ufer`, n ? `Noch ein ${schiff()}` : 'Im roten Kreis sieht dich die Wache'); set('gf', `<p>${n ? `Zieh auch ${eis ? 'den zweiten Trupp' : 'das zweite Boot'} an Land.` : 'Lande nah an der Beute, aber nicht zu nah an der Wache.'}</p><button class="kb leise" data-g="laden">Zurück</button>`); }
    if (ph === 'warten') { kopf('uhr', 'Gleich geht es los', 'Die Trupps machen sich bereit'); set('gf', ''); }
    if (ph === 'raub') { const n = Math.round(G.summe), v = K.LADE * G.B.length, rot = G.alarm; kopf('raub', G.t >= K.SCHLUSS ? 'Alle ziehen ab!' : G.verst ? 'Verstärkung ist da!' : G.alarm ? 'Die Wache kommt!' : G.t < 6 ? 'Tippe auf ein Haus' : `Überfall auf ${FL.NAME[G.A.def]}`, G.verst ? 'Bringt die Beute in Sicherheit' : 'Verstärkung kommt in', G.verst ? '' : uhr(K.VERST - G.t), rot);
      set('gf', `<div class="zl"><span>${eis ? 'Beute in Sicherheit' : 'Beute im Boot'}</span><span>${n >= v - 1 ? 'voll' : Math.round(n / v * 100) + ' % voll'}</span></div><div class="balken"><i style="width:${n / v * 100}%"></i></div><div class="krow">${G.B.map((T, j) => { const L = K.lebt(T.m), tr = L.reduce((a, m) => a + m.last, 0), kann = L.reduce((a, m) => a + K.ART[m.a].trag, 0); return `<button class="kk ${wahl === j ? 'ist' : ''}" data-g="wahl" data-v="${j}" ${T.tot || T.drin ? 'disabled' : ''}>Trupp ${j + 1}, ${L.length} Mann<small>${T.tot ? 'verloren' : T.drin ? eis ? 'auf dem Heimweg' : 'im Boot' : T.heim ? eis ? 'bringt Beute fort' : 'läuft zum Boot' : T.auf >= 0 ? tr > kann * .95 ? 'voll beladen' : 'holt ' + (G.H[T.auf].w === 'gold' ? 'Gold' : FL.GOODS[G.H[T.auf].w].n) : tr > 1 ? 'trägt Beute' : 'wartet'}</small></button>`; }).join('')}</div><button class="kb" data-g="heim" ${G.weg ? 'disabled' : ''}>${I(eis ? 'fahne' : 'boot')}${G.weg ? 'Alle ziehen ab' : eis ? 'Alle heim' : 'Alle zum Boot und weg'}</button>`); }
    if (ph === 'bereit') { const n = (S().ter[0].pal || []).length, m = FL.palMax('P'), t = S().ter[0].b.filter(b => b.l && (b.k === 'turm' || b.k === 'burg')).length, z = G.V.reduce((a, T) => a + T.m.length, 0), D = S().droht;
      kopf('burg', 'Dein Dorf schützen', D ? `${FL.NAME[D.who]} kommt in ${H.hrs(D.t - S().t)}` : 'Tippe auf die gestrichelten Plätze', '', !!D);
      set('gf', `<div class="krow"><div class="kk">${H.pali}Palisade<small>${n} von ${m}, je ${I('holz')}${FL.PALC.holz}</small></div><div class="kk">${I('turm')}Turm<small>${t ? t + ' gebaut' : 'auf einem Bauplatz'}</small></div><div class="kk">${I('heer')}Trupps<small>${z ? 'zieh sie hin' : 'keine Krieger'}</small></div></div>${D ? `<p>Führst du deine Trupps selbst, kämpfen sie stärker. Ohne dich halten sie allein Wache.</p><div class="krow"><button class="kb leise kurz" data-g="fertig">Später</button><button class="kb" data-g="kampf">Jetzt verteidigen</button></div>` : '<button class="kb" data-g="fertig">Fertig</button>'}`); }
    if (ph === 'schutz') { const da = G.B.some(T => T.da2), weg_ = G.B.every(T => T.drin || !T.da2 && 0); kopf('fahne', `${FL.NAME[G.A.who]} überfällt dich!`, weg_ ? 'Sie ziehen ab' : da ? 'Zieh deine Trupps zu den Räubern' : eis ? 'Sie kommen über das Eis' : 'Die Boote kommen den Fluss herauf', '', true);
      set('gf', G.V.length ? `<div class="krow">${G.V.map((T, j) => { const L = K.lebt(T.m); return `<button class="kk ${wahl === j ? 'ist' : ''}" data-g="wahl" data-v="${j}" ${L.length ? '' : 'disabled'}>Trupp ${j + 1}<small>${L.length ? L.length + ' Mann' : 'gefallen'}</small></button>`; }).join('')}</div>` : '<p>Nur die Bürgerwehr steht am Rathaus. Mit Kriegern aus der Kaserne hältst du mehr auf.</p>'); }
    if (ph === 'ende') { set('gf', ''); set('gk', ''); }
  }

  /* ---- Eingabe ---- */
  const punkt = e => { const [a, b] = MAP.world(e.clientX, e.clientY); return { x: a, z: b, sx: e.clientX, sy: e.clientY }; }, nah = (p, a, b, h = 0) => { const [u, v] = scr(a, b, h); return Math.hypot(u - p.sx, v - p.sy); };
  const trupps = () => !G ? [] : ph === 'raub' ? G.B : G.V, fest = T => K.mitte(K.lebt(T.m));
  function ab(e) {
    if (e.button) return; const p = punkt(e); try { el.gc.setPointerCapture(e.pointerId); } catch { }
    if (ph === 'landung') { const b = B.filter(b => !b.land).sort((a, b) => nah(p, a.x, a.z) - nah(p, b.x, b.z))[0]; zieh = b ? { b, p, weit: nah(p, b.x, b.z) > 60 } : null; return; }
    if (!trupps().length && ph !== 'bereit') return; const T = trupps().map((T, j) => ({ T, j, c: T.drin ? null : fest(T) })).filter(q => q.c).map(q => ({ ...q, d: nah(p, q.c.x, q.c.z, .6) })).filter(q => q.d < 40).sort((a, b) => a.d - b.d)[0]; zieh = T ? { T: T.T, j: T.j, p, s: p } : { tipp: 1, p, s: p };
  }
  function be(e) {
    if (!zieh) return; const p = punkt(e); zieh.p = p; if (zieh.b) { if (zieh.weit) return; const U = K.geo(i).ufer, l = K.amUfer(i, p.x, p.z), u = U[l], d = Math.hypot(p.x - u.x, p.z - u.z), land = (p.x - u.x) * u.nx + (p.z - u.z) * u.nz > -1.8; zieh.l = l; zieh.auf = d < 6; Object.assign(zieh.b, land ? { x: u.x - u.nx * 1.7, z: u.z - u.nz * 1.7 } : { x: u.x - u.nx * Math.min(4, d), z: u.z - u.nz * Math.min(4, d) }); }
    else if (zieh.T && Math.hypot(p.sx - zieh.s.sx, p.sy - zieh.s.sy) > 12) { zieh.an = true; wahl = zieh.j; }
  }
  function auf(e) {
    if (!zieh) return; const z = zieh, p = punkt(e); zieh = null; if (z.b) { const l = K.amUfer(i, p.x, p.z), u = K.geo(i).ufer[l]; if (Math.hypot(p.x - u.x, p.z - u.z) < (z.weit ? 3 : 6)) anlegen(z.b, l); else sage('Zieh es ganz ans Ufer'); return ui(); }
    if (z.T && z.an) { befiehl(z.j, p); return ui(); }
    if (z.T) { const c = fest(z.T), d = c ? nah(p, c.x, c.z, .6) : 0, h = ph === 'raub' && haus(p), q = ph === 'bereit' && K.geo(0).pal.some(q => nah(p, q.x, q.z, .8) < Math.min(20, d)); if (!q && !(h && h.d < 34 && (h.d < d || z.j === wahl))) { wahl = z.j; H.ton('tap'); return ui(); } }
    if (ph === 'bereit') { const L = K.geo(0).pal.map((q, n) => ({ n, d: nah(p, q.x, q.z, .8) })).sort((a, b) => a.d - b.d)[0]; if (L && L.d < 34) { const f = FL.A.palisade(L.n); if (f) { H.fehler(f); sage(f); } else H.ton('build'); return ui(); } }
    const T = trupps()[wahl]; if (T && !T.drin && K.lebt(T.m).length) befiehl(wahl, p); ui();
  }
  const haus = p => G.H.map((h, n) => ({ n, h, d: Math.min(nah(p, h.x, h.z, 1), nah(p, h.x, h.z, h.k === 'haupt' ? 1 : 3.4)) })).filter(q => q.h.m >= 1).sort((a, b) => a.d - b.d)[0];
  function befiehl(j, p) {
    if (ph === 'raub') { const T = G.B[j]; if (G.weg) return; if (nah(p, T.boot.x, T.boot.z) < 40) return cmd(2, j, 0, 0); const h = haus(p); if (h && h.d < 42) cmd(1, j, h.n, 0); else cmd(0, j, p.x * 10, p.z * 10); return; }
    if (ph === 'schutz') return cmd(0, j, p.x * 10, p.z * 10);
    if (ph === 'bereit') { const q = K.anLand(0, p.x, p.z); K.befehl(G, [0, 0, j, q.x * 10, q.z * 10]); const f = FL.A.posten(j, Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10); f ? H.fehler(f) : H.ton('tap'); }
  }

  /* ---- Bild: Figuren und Boote liegen in der Karte (map.js), Zeichen und Schrift darüber ---- */
  function takt(dt) {
    zeit += dt; if (hintT > 0 && (hintT -= dt) <= 0) { hint = ''; ui(); } for (const m of laeufer) { const d = Math.hypot(m.zx - m.x, m.zz - m.z), q = Math.min(1, 6 * dt / Math.max(.01, d)); m.x += (m.zx - m.x) * q; m.z += (m.zz - m.z) * q; if (d < .3) m.weg = true; } laeufer = laeufer.filter(m => !m.weg);
    if (!G || !['raub', 'schutz', 'bereit'].includes(ph)) return; acc = Math.min(.3, acc + dt); while (acc >= K.DT && ph) { acc -= K.DT; for (const T of [...G.B, ...G.V, { m: G.W }]) for (const m of T.m) { m.vx = m.x; m.vz = m.z; } const v = [G.alarm, G.verst]; K.schritt(G); if (ph === 'bereit') { G.ende = false; G.n = 0; continue; } if (ph === 'raub' && (!v[0] && G.alarm || !v[1] && G.verst)) H.ton('alarm'); if (G.ende) { ende(); break; } }
    uiT += dt; if (uiT > .2) { uiT = 0; ui(); }
  }
  let uiT = 0; const lage = m => { const f = ph === 'raub' || ph === 'schutz' || ph === 'bereit' ? Math.min(1, acc / K.DT) : 1; return m.vx === undefined ? [m.x, m.z] : [m.vx + (m.x - m.vx) * f, m.vz + (m.z - m.vz) * f]; };
  // V: Werkzeug aus map.js. Hängt alles, was hinter Häusern verschwinden kann, in die Reihenfolge der Karte.
  function bild(V, dt) {
    if (!ph) return; takt(dt); if (!ph) return; const { items, man, boot } = V, zeile = (k, who = 'P') => (k === 's' ? 5 : k === 'b' ? 13 : 0) + IDX[who];
    // Eigene und Fremde schimmern durch Häuser und Bäume, damit man sie nie aus den Augen verliert
    const zeig = (m, who) => { const [a, b] = lage(m), f = al => man(a, b, zeile(m.a, who), 1.7, m.geht ? zeit * 8.2 + (m.id || 0) + .1 : 0, m.x - (m.vx ?? m.x), m.z - (m.vz ?? m.z), undefined, al); items.push([b, () => f()], [b + 400, () => f(.93)]); };
    if (ph === 'laden') { B.forEach((b, j) => { if (!eis) items.push([b.z - .6, () => boot(b.x, b.z, 'P', -b.u.nz, b.u.nx, zeit + j)]); const L = ART.flatMap(([k]) => Array(crew[j][k]).fill(k)); L.forEach((k, n) => { const a = eis ? b.u.x + (n % 4) * .8 - 1.2 : b.x + (n % 6) * .5 - 1.3, c = eis ? b.u.z + Math.floor(n / 4) * .8 : b.z + Math.floor(n / 6) * .45 - .25; items.push([c + .5, () => man(a, c, zeile(k), .95, 0, 1, 1, eis ? undefined : .8)]); }); }); for (const m of laeufer) items.push([m.z, () => man(m.x, m.z, zeile(m.a), 1.7, zeit * 8.2 + m.ph, m.zx - m.x, m.zz - m.z)]); }
    if (ph === 'landung' || ph === 'warten' && B.length) { const U = K.geo(ziel).ufer; B.forEach(b => { const u = U[K.amUfer(ziel, b.x, b.z)]; if (eis) { for (let n = 0; n < 6; n++) items.push([b.z + n * .2, () => man(b.x + n % 3 * .9 - .9, b.z + Math.floor(n / 3) * .9, 0, 1.3)]); } else items.push([b.z - .5, () => boot(b.x, b.z, 'P', -u.nz, u.nx, zeit + b.n)]); }); }
    if (!G || !['raub', 'schutz', 'bereit', 'ende'].includes(ph)) return; const A = G.A;
    G.P.forEach(p => { if (p.hp > 0) items.push([p.z, () => V.zaun(p.l, p.hp / p.mx)]); });
    if (!eis) G.B.forEach((T, j) => { const U = G.g.ufer, u = U[T.l]; let a = T.boot.x, b = T.boot.z, dx = -u.nz, dz = u.nx; const fahr = k => { const e = T.l > U.length / 2 ? U.length - 1 : 0, f = T.l + (e - T.l) * k, q = U[Math.round(f)], v = U[Math.max(0, Math.min(U.length - 1, Math.round(f) + (e ? -3 : 3)))]; a = q.x - q.nx * (1.5 + k * 1.4); b = q.z - q.nz * (1.5 + k * 1.4); dx = v.x - q.x; dz = v.z - q.z; }; if (T.tot && T.drin) { /* herrenloses Boot bleibt liegen */ } else if (T.drin) { T.ab = (T.ab || 0) + dt; if (T.ab > 5) return; fahr(Math.min(1, T.ab / 5)); dx = -dx; dz = -dz; } else if (G.t < T.da) fahr(Math.min(1, (T.da - G.t) / T.da)); items.push([b - .5, () => boot(a, b, A.who, dx, dz, zeit + j)]); });
    for (const T of G.B) if (!T.drin) for (const m of K.lebt(T.m)) zeig(m, A.who); for (const T of G.V) for (const m of K.lebt(T.m)) zeig(m, A.def || 'P'); for (const m of K.lebt(G.W)) zeig(m, A.def || 'P');
  }
  /* Zeichen über der Karte */
  function ring(a, b, r, st, f, d) { const [u, v] = scr(a, b), q = r * px(); x.beginPath(); x.ellipse(u, v, q, q * .72, 0, 0, 7); if (f) { x.fillStyle = f; x.fill(); } x.setLineDash(d || []); x.strokeStyle = 'rgba(20,14,6,.65)'; x.lineWidth = 5; x.stroke(); x.strokeStyle = st; x.lineWidth = 2.6; x.stroke(); x.setLineDash([]); }
  function pfeil(a, b, c, d, col) { const [p, q] = scr(a, b), [u, v] = scr(c, d); if (Math.hypot(u - p, v - q) < 26) return; const w = Math.atan2(v - q, u - p); x.lineCap = 'round'; for (const [f, l] of [['rgba(20,14,6,.75)', 7], [col, 4.2]]) { x.beginPath(); x.moveTo(p, q); x.lineTo(u, v); x.setLineDash([1, 11]); x.strokeStyle = f; x.lineWidth = l; x.stroke(); } x.setLineDash([]); x.save(); x.translate(u, v); x.rotate(w); x.beginPath(); x.moveTo(12, 0); x.lineTo(-6, -9); x.lineTo(-2, 0); x.lineTo(-6, 9); x.closePath(); x.strokeStyle = '#241c14'; x.lineWidth = 3; x.stroke(); x.fillStyle = col; x.fill(); x.restore(); }
  const sym = {}; function symbol(k, f) { const n = k + f; if (!sym[n]) { const q = document.getElementById('i-' + k), m = sym[n] = new Image(); m.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="${q.getAttribute('viewBox')}" fill="${f}">${q.innerHTML}</svg>`); } return sym[n]; }
  const breit = t => { x.font = '700 14.5px "Source Sans 3", sans-serif'; return Array.isArray(t) ? x.measureText(t[1]).width / 2 + 20 : x.measureText(t).width / 2 + 10; };
  function schild(u, v, t, art = '') { const w = breit(t); u = Math.max(w + 6, Math.min(MAP.vw - w - 6, u)); x.beginPath(); x.roundRect(u - w, v - 13, w * 2, 26, 13); x.fillStyle = art === 'rot' ? '#7d2a14' : art === 'gold' ? '#f0c468' : '#1a332f'; x.fill(); x.lineWidth = 1.7; x.strokeStyle = art === 'rot' ? '#f0a56e' : art === 'gold' ? '#2a1a06' : '#d8b765'; x.stroke(); x.fillStyle = art === 'gold' ? '#2a1a06' : '#f6edd8'; x.textAlign = 'center'; x.textBaseline = 'middle'; if (Array.isArray(t)) { const m = symbol(t[0], art === 'gold' ? '#2a1a06' : '#f0c468'); if (m.complete && m.naturalWidth) x.drawImage(m, u - w + 8, v - 9, 18, 18); x.fillText(t[1], u + 10, v + 1); } else x.fillText(t, u, v + 1); }
  function zeichen(m, feind) {
    const [a, b] = lage(m), [u, v] = scr(a, b), s = px() / 13;
    if (m.last > 1) { const q = Math.min(1, m.last / 8); x.fillStyle = '#e8d3a2'; x.strokeStyle = '#2a1a06'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(u - 7 * s, v - 16 * s, (2.8 + 2.4 * q) * s, (3.4 + 2.6 * q) * s, -.3, 0, 7); x.fill(); x.stroke(); }
    if (m.hp < m.mx - .1) { x.fillStyle = '#1a120a'; x.fillRect(u - 9, v - 35 * s, 18, 4.5); x.fillStyle = feind ? '#ff8a5c' : '#8fe08a'; x.fillRect(u - 8, v - 35 * s + 1, 16 * Math.max(0, m.hp / m.mx), 2.5); }
  }
  function oben() {
    if (!ph) return; const c = el.gc, d = Math.min(2, devicePixelRatio || 1), w = Math.round(MAP.vw * d), h = Math.round(MAP.vh * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, MAP.vw, MAP.vh); const puls = 1 + Math.sin(zeit * 4) * .06, T_ = [];
    const text = (a, b, hh, t, art) => T_.push([a, b, hh, t, art]);
    if (ph === 'laden') B.forEach((b, j) => { if (j === wahl) ring(b.x, b.z, 3.6 * puls, '#ffd873'); text(b.x, b.z + 2.6, 0, `${schiff()} ${j + 1}`, j === wahl ? 'gold' : ''); });
    if (ph === 'landung') { const D = W.ter[i], U = K.geo(i).ufer; ring(D.x, D.z, K.SICHT, '#ff8a5c', 'rgba(255,110,60,.10)', [7, 7]); text(D.x, D.z - 6.5, 2, 'Hier sieht dich die Wache', 'rot'); x.lineCap = x.lineJoin = 'round'; for (const [f, l] of [['rgba(20,14,6,.5)', 12], ['rgba(255,216,115,.85)', 6]]) { x.beginPath(); let v = null; for (const u of U) { const [a, b] = scr(u.x, u.z); v && Math.hypot(a - v[0], b - v[1]) < 45 ? x.lineTo(a, b) : x.moveTo(a, b); v = [a, b]; } x.strokeStyle = f; x.lineWidth = l; x.stroke(); }
      for (const h of FL.schaetze(i)) text(h.x, h.z, h.k === 'haupt' ? 1 : 3.4, [h.w, H.num(h.m * h.f)], ''); B.forEach(b => { if (!b.land) { ring(b.x, b.z, 3 * puls, '#ffd873'); if (zieh?.b === b && !zieh.weit) { const u = U[zieh.l ?? b.l]; pfeil(b.x, b.z, u.x + u.nx, u.z + u.nz, '#ffd873'); } } text(b.x, b.z + 2.5, 0, `${schiff()} ${b.n + 1}`, 'gold'); }); }
    if (G && ph !== 'ende' && ph !== 'warten') { const raub = ph === 'raub', A = G.A;
      if (raub && !G.alarm) ring(G.g.h.x, G.g.h.z, K.SICHT, '#ff8a5c', 'rgba(255,110,60,.08)', [7, 7]);
      if (ph === 'bereit') { const L = S().ter[0].pal || [], voll = L.length >= FL.palMax('P'); K.geo(0).pal.forEach((p, n) => { if (L.includes(n) || voll || S().ter[0].b.some(b => FL.palTrifft(p, b.k, b.x, b.z))) return; const [a, b] = scr(p.l[0], p.l[1]), [e, f] = scr(p.l[2], p.l[3]); x.lineCap = 'round'; for (const [q, l] of [['rgba(20,14,6,.6)', 13], ['#ffd873', 8]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(e, f); x.setLineDash([2, 13]); x.strokeStyle = q; x.lineWidth = l; x.stroke(); } x.setLineDash([]); const [g, o] = scr(p.x, p.z), r = 14 * puls; x.beginPath(); x.arc(g, o, r, 0, 7); x.fillStyle = '#f0c468'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#2a1a06'; x.stroke(); x.beginPath(); x.moveTo(g - 6, o); x.lineTo(g + 6, o); x.moveTo(g, o - 6); x.lineTo(g, o + 6); x.lineWidth = 3; x.stroke(); }); }
      for (const t of ph === 'bereit' ? S().ter[0].b.filter(b => b.l && (b.k === 'turm' || b.k === 'burg')).map(b => ({ x: b.x, z: b.z, r: b.k === 'burg' ? 9 : 7.5 + .5 * b.l })) : G.T) ring(t.x, t.z, t.r, raub ? 'rgba(255,138,92,.6)' : 'rgba(143,208,255,.6)', '', [4, 9]);
      trupps().forEach((T, j) => { const L = K.lebt(T.m), c = K.mitte(L); if (!c || T.drin) return; const an = j === wahl, col = an ? '#ffd873' : '#8fd0ff'; ring(c.x, c.z, 1.6 + L.length * .08, col, an ? 'rgba(255,216,115,.16)' : ''); const z = zieh?.T === T && zieh.an ? zieh.p : T.ziel; pfeil(c.x, c.z, z.x, z.z, col); text(c.x, c.z + 2.6, 0, String(j + 1), an ? 'gold' : ''); });
      for (const T of G.B) if (!T.drin) for (const m of K.lebt(T.m)) zeichen(m, !raub); for (const T of [...G.V, { m: G.W }]) for (const m of K.lebt(T.m)) zeichen(m, raub);
      if (ph !== 'bereit') for (const h of G.H) if (h.m * h.f >= 1 && (raub || h.m < h.v - .5 || G.B.some(T => T.auf === G.H.indexOf(h)))) text(h.x, h.z, h.k === 'haupt' ? 7.5 : h.k === 'feld' ? 3 : 5.2, [h.w, H.num(h.m * h.f)], raub ? G.B.some(T => !T.drin && G.H[T.auf] === h) ? 'gold' : '' : h.m < h.v - .5 ? 'rot' : '');
      if (G.ruf > 0) text(G.g.h.x, G.g.h.z - 6, 3, G.verst ? 'Verstärkung!' : 'Alarm!', 'rot');
      for (const f of G.fx) { const [u, v] = scr(f.x, f.z, .8); if (f.von) { const [a, b] = scr(f.von.x, f.von.z, f.von.turm ? 5 : .9); x.strokeStyle = '#2a1a0c'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(a + (u - a) * .3, b + (v - b) * .3); x.lineTo(u, v); x.stroke(); } x.globalAlpha = Math.max(0, Math.min(1, f.t * 5)); if (f.tot) { x.fillStyle = '#f6edd8'; x.beginPath(); x.arc(u, v - (.8 - f.t) * 20, 6, 0, 7); x.fill(); } else { x.strokeStyle = '#fff3c4'; x.lineWidth = 2.4; x.beginPath(); for (let i = 0; i < 6; i++) { const w = i * 1.047; x.moveTo(u + Math.cos(w) * 4, v + Math.sin(w) * 4); x.lineTo(u + Math.cos(w) * 9, v + Math.sin(w) * 9); } x.stroke(); } x.globalAlpha = 1; } }
    // Schilder zuletzt, ohne einander zu verdecken
    const R = []; for (const [a, b, hh, t, art] of T_.sort((p, q) => (q[4] === 'rot') - (p[4] === 'rot') || (q[4] === 'gold') - (p[4] === 'gold'))) { let [u, v] = scr(a, b, hh); const l = breit(t) + 1; for (const [c, o] of [[0, 0], [0, -20], [l, -8], [-l, -8], [0, 28], [l, 14], [-l, 14], [0, -40]]) if (!R.some(q => Math.abs(q[0] - u - c) < q[2] + l && Math.abs(q[1] - v - o) < 27)) { u += c; v += o; break; } R.push([u, v, l]); schild(u, v, t, art); }
  }
  // Nach einem Abbruch (App geschlossen): das offene Gefecht zu Ende bringen
  async function offen() { if (ph || !S().kampf) return; await NET.sicher(() => FL.A.kampfende(null)); }
  return { init, laden, schutz, offen, bericht, bild, oben, dorf, waren, get an() { return ph; }, get zaunWeg() { return ph && G && ph !== 'bereit' && G.P.length ? i : -1; }, get G() { return G; }, cmd, get B() { return B; }, get ziel() { return ziel; }, scr, blick, set zeit(v) { zeit = v; } };
})();
