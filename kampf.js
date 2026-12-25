/* Talreich, Gefecht: Überfall mit Booten und Verteidigung des eigenen Dorfs.
   Läuft im Browser und auf dem Server mit gleichem Ergebnis: feste Zeitschritte, eigener Zufall, nur + - * / und Wurzel.
   Der Browser schickt nur die Befehle, der Server spielt sie nach und entscheidet. */
const KAMPF = (() => {
  const W = typeof WORLD !== 'undefined' ? WORLD : globalThis.WORLD, DT = .05, PLATZ = 12, MAXT = 3600, SICHT = 7, VERST = 60, SCHLUSS = 120;
  // Leben, Schaden je Sekunde, Reichweite, Traglast
  const ART = { m: { hp: 30, dmg: 6, r: 1.5, trag: 8 }, s: { hp: 60, dmg: 10, r: 1.5, trag: 6 }, b: { hp: 24, dmg: 8, r: 6.5, trag: 4 }, w: { hp: 45, dmg: 8, r: 1.5, trag: 6 } };
  const LADE = 80, dist = (a, b) => { const x = a.x - b.x, z = a.z - b.z; return Math.sqrt(x * x + z * z); };

  /* ---------- Ufer: wo Boote am Hauptort anlegen können ---------- */
  const quer = (ax, az, bx, bz, cx, cz, dx, dz) => { const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px); return o(ax, az, bx, bz, cx, cz) * o(ax, az, bx, bz, dx, dz) < 0 && o(cx, cz, dx, dz, ax, az) * o(cx, cz, dx, dz, bx, bz) < 0; };
  const GEO = {};
  function geo(i) {
    if (GEO[i]) return GEO[i]; const h = W.ter[i], F = [];   // Flussstücke in der Nähe: x, z, x, z, halbe Breite
    for (const s in W.seg) { const P = W.seg[s]; for (let n = 1; n < P.length; n++) { const a = P[n - 1], b = P[n], x = (a[0] + b[0]) / 2 - h.x, z = (a[1] + b[1]) / 2 - h.z; if (x * x + z * z < 1100) F.push([a[0], a[1], b[0], b[1], Math.max(a[2], b[2])]); } }
    const frei = (ax, az, bx, bz) => !F.some(f => quer(ax, az, bx, bz, f[0], f[1], f[2], f[3]));
    const nass = (x, z, r) => F.some(f => abst(x, z, f) < f[4] + r), L = [];
    for (const f of F) { const l = Math.sqrt((f[2] - f[0]) * (f[2] - f[0]) + (f[3] - f[1]) * (f[3] - f[1])) || 1; for (let d = 0; d < l; d += .5) {
      const px = f[0] + (f[2] - f[0]) * d / l, pz = f[1] + (f[3] - f[1]) * d / l; let nx = -(f[3] - f[1]) / l, nz = (f[2] - f[0]) / l; if (nx * (h.x - px) + nz * (h.z - pz) < 0) nx = -nx, nz = -nz;
      const x = px + nx * (f[4] + .5), z = pz + nz * (f[4] + .5), e = Math.sqrt((x - h.x) * (x - h.x) + (z - h.z) * (z - h.z)); if (e > 21 || nass(x, z, .3) || !frei(x, z, h.x, h.z)) continue; L.push({ x, z, nx, nz, e }); } }
    // zu einer Linie ordnen: beim nächsten Punkt beginnen und nach beiden Seiten weitergehen
    const kette = []; if (L.length) { let a = L.reduce((p, q) => q.e < p.e ? q : p); const rest = new Set(L); rest.delete(a); kette.push(a); for (const seite of [1, 0]) { let c = a; for (; ;) { let b = null, m = 2.6; for (const q of rest) { const w = dist(c, q); if (w < .3) { rest.delete(q); continue; } const v = kette.length > 1 ? kette[seite ? kette.length - 2 : 1] : null; if (v && dist(q, v) < dist(q, c)) continue; if (w < m) m = w, b = q; } if (!b) break; rest.delete(b); seite ? kette.push(b) : kette.unshift(b); c = b; } } }
    return GEO[i] = { h, F, ufer: kette, pal: pal(h, kette, nass) };
  }
  function abst(x, z, f) { const dx = f[2] - f[0], dz = f[3] - f[1], t = Math.max(0, Math.min(1, ((x - f[0]) * dx + (z - f[1]) * dz) / (dx * dx + dz * dz || 1))), a = x - f[0] - dx * t, b = z - f[1] - dz * t; return Math.sqrt(a * a + b * b); }
  // Plätze für Palisaden: eine Reihe zwischen Ufer und Rathaus, mit Lücken
  function pal(h, U, nass) {
    const L = []; for (const ab of [4.6, 2.4, 6.6]) { let v = null; for (const u of U) { if (u.e > 17.5 || u.e - ab < 6) continue; const k = (u.e - ab) / u.e, m = { x: h.x + (u.x - h.x) * k, z: h.z + (u.z - h.z) * k }; if (nass(m.x, m.z, 1.2) || v && dist(v, m) < 5.6 || L.some(q => dist(q, m) < 2)) continue; const tx = -(m.z - h.z), tz = m.x - h.x, l = Math.sqrt(tx * tx + tz * tz) || 1; L.push({ x: m.x, z: m.z, l: [m.x - tx / l * 2.3, m.z - tz / l * 2.3, m.x + tx / l * 2.3, m.z + tz / l * 2.3] }); v = m; } }
    return L.slice(0, 16);
  }
  const amUfer = (i, x, z) => { const U = geo(i).ufer; let b = 0, m = 1e9; U.forEach((u, n) => { const d = dist(u, { x, z }); if (d < m) m = d, b = n; }); return b; };
  // Ein Punkt an Land auf der Seite des Dorfs
  function anLand(i, x, z) {
    const G = geo(i), h = G.h; let dx = x - h.x, dz = z - h.z; const l = Math.sqrt(dx * dx + dz * dz); if (l > 19) x = h.x + dx * 19 / l, z = h.z + dz * 19 / l;
    if (G.F.some(f => quer(x, z, h.x, h.z, f[0], f[1], f[2], f[3]) || abst(x, z, f) < f[4] + .4) && G.ufer.length) { const u = G.ufer[amUfer(i, x, z)]; return { x: u.x + u.nx * .6, z: u.z + u.nz * .6 }; } return { x, z };
  }

  /* ---------- Ablauf ---------- */
  // Aufstellung im Trupp: Spirale, ohne sin und cos gerechnet
  const REIHE = (() => { const L = [[0, 0]], c = -.73736888, s = .67549294; let x = 1, z = 0; for (let i = 1; i < 60; i++) { const a = x * c - z * s, b = x * s + z * c; x = a; z = b; const r = .55 + .5 * Math.sqrt(i); L.push([x * r, z * r * .9]); } return L; })();
  const platz = (z, i) => ({ x: z.x + REIHE[i % 60][0], z: z.z + REIHE[i % 60][1] });
  function zufall(G) { G.s = (G.s + 0x6D2B79F5) | 0; let t = Math.imul(G.s ^ (G.s >>> 15), 1 | G.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const lebt = L => L.filter(m => m.hp > 0 && !m.fort), mitte = L => { if (!L.length) return null; let x = 0, z = 0; for (const m of L) x += m.x, z += m.z; return { x: x / L.length, z: z / L.length }; };
  const mann = (G, a, x, z, kr = 1) => ({ a, x: x + zufall(G) * 2.4 - 1.2, z: z + zufall(G) * 2 - 1, hp: ART[a].hp * kr, mx: ART[a].hp * kr, kr, last: 0, w: null, kd: zufall(G) * .5, id: G.id++ });
  const leute = (G, u, x, z, kr) => ['m', 's', 'b'].flatMap(a => Array.from({ length: u[a] || 0 }, () => mann(G, a, x, z, kr)));

  /* A: Aufstellung vom Server. art raub|schutz (wer führt: Angreifer oder Verteidiger), i Hauptort, seed, boote [{u, l}], kA/kV Kampfkraft,
     H Häuser [{k, w, m, x, z}], n Bürgerwehr, V Trupps des Dorfs [{u, x, z}], P Palisaden [Platz], ph Palisadenstärke, T Türme [{x, z, r, d}], eis */
  function neu(A, selbst = false) {
    const g = geo(A.i), G = { A, g, s: A.seed | 0, id: 0, n: 0, t: 0, fx: [], selbst, alarm: A.art === 'schutz', verst: false, ende: false, beute: A.H.map(() => 0), summe: 0 }, h = g.h;
    G.H = A.H.map(q => ({ ...q, v: q.m })); G.P = A.P.map(n => ({ n, l: g.pal[n].l, x: g.pal[n].x, z: g.pal[n].z, hp: A.ph, mx: A.ph })); G.T = A.T.map(t => ({ ...t, kd: 0 })); G.dorf = { x: h.x, z: h.z + 3.4 };
    G.B = A.boote.map((b, n) => { const u = g.ufer[b.l], T = { n, land: { x: u.x + u.nx * .8, z: u.z + u.nz * .8 }, boot: { x: u.x - u.nx * 1.5, z: u.z - u.nz * 1.5 }, l: b.l, auf: -1, heim: false, drin: false, da: A.art === 'raub' ? 0 : 9 + n * 5 }; T.ziel = { ...T.land }; T.m = []; T.u = b.u; T.start = (b.u.m || 0) + (b.u.s || 0) + (b.u.b || 0); return T; });
    G.V = A.V.map((v, n) => ({ n, ziel: { x: v.x, z: v.z }, post: { x: v.x, z: v.z }, m: leute(G, v.u, v.x, v.z, A.kV), u: v.u }));
    G.W = Array.from({ length: A.n }, () => mann(G, 'w', G.dorf.x, G.dorf.z, A.kV)); G.W.forEach((m, n) => { m.post = platz(G.dorf, n); m.jagd = n * 2 < A.n; });
    return G;
  }
  function geh(G, m, z, v) { const d = dist(m, z); m.geht = d > .2; if (!m.geht) return true; const q = Math.min(1, v * (m.last > 3 ? .82 : 1) * DT / d); m.x += (z.x - m.x) * q; m.z += (z.z - m.z) * q; for (const f of G.g.F) { const e = abst(m.x, m.z, f); if (e < f[4] + .2) { const u = G.g.ufer[amUfer(G.A.i, m.x, m.z)]; if (u) { m.x += u.nx * .12; m.z += u.nz * .12; } break; } } return false; }
  function hau(G, m, L) {
    let n = null, nd = 1e9; for (const f of L) { if (f.hp <= 0 || f.fort) continue; const d = dist(m, f); if (d < nd) nd = d, n = f; } if (!n) return null; const A = ART[m.a];
    if (nd <= A.r) { m.kd -= DT; m.geht = false; m.zu = n; if (m.kd <= 0) { m.kd = .5; n.hp -= A.dmg * m.kr * .5 * (.8 + zufall(G) * .4); G.fx.push({ x: n.x, z: n.z, t: .22, von: m.a === 'b' ? { x: m.x, z: m.z } : null }); if (n.hp <= 0) G.fx.push({ x: n.x, z: n.z, t: .8, tot: 1 }); } return true; } return { n, d: nd };
  }
  const wand = (G, m, z) => { const d = Math.max(.01, dist(m, z)), k = Math.min(1, .9 / d), x = m.x + (z.x - m.x) * k, y = m.z + (z.z - m.z) * k; return G.P.find(p => p.hp > 0 && quer(m.x, m.z, x, y, p.l[0], p.l[1], p.l[2], p.l[3])); };
  function brich(G, m, p) { p.hp -= DT * ART[m.a].dmg * m.kr * .55; m.geht = false; m.kd -= DT; if (m.kd < 0) { m.kd = .5; G.fx.push({ x: m.x, z: m.z, t: .2 }); } if (p.hp <= 0) G.fx.push({ x: p.x, z: p.z, t: .8, tot: 1 }); }
  const rest = G => LADE * G.B.length - G.summe - G.B.reduce((a, T) => a + lebt(T.m).reduce((b, m) => b + m.last, 0), 0);
  function nimm(G, m, j, k) { const h = G.H[j], q = Math.min(DT * (G.A.art === 'raub' ? .8 : .55), h.m, k * ART[m.a].trag - m.last, rest(G)); if (q <= 0) return false; m.last += q; (m.w ??= {})[j] = (m.w[j] || 0) + q; h.m -= q; return true; }
  function lade(G, T, m) { if (m.last) { for (const j in m.w) G.beute[j] += m.w[j]; G.summe += m.last; m.last = 0; m.w = null; } }

  // Befehl: [Schritt, Art, Trupp, x·10, z·10]. Art 0 hingehen, 1 Haus plündern (x = Nummer), 2 zum Boot, 3 alle zum Boot und weg
  function befehl(G, [, a, n, x, z]) {
    if (G.A.art === 'raub') { if (a === 3) { G.weg = true; for (const T of G.B) T.heim = true, T.auf = -1; return; } const T = G.B[n]; if (!T || G.weg || T.drin) return; if (a === 2) { T.heim = true; T.auf = -1; } else if (a === 1 && G.H[x]) { T.heim = false; T.auf = x; } else if (a === 0) { T.heim = false; T.auf = -1; T.ziel = anLand(G.A.i, x / 10, z / 10); } }
    else if (a === 0 && G.V[n]) { G.V[n].ziel = anLand(G.A.i, x / 10, z / 10); G.V[n].fest = true; if (!G.mut) { G.mut = true; for (const T of G.V) for (const m of T.m) m.kr *= 1.35; } }   // wer selbst führt, macht seinen Leuten Mut
  }
  // Ohne Führung holt jeder Trupp das nächste lohnende Haus und geht dann heim
  function allein(G, T) {
    const L = lebt(T.m), c = mitte(L); if (!c || T.heim) return; const v = L.reduce((a, m) => a + m.last, 0), k = L.reduce((a, m) => a + ART[m.a].trag, 0);
    if (L.length < T.start * .55 || v > k * .72) { T.heim = true; T.auf = -1; return; } if (T.auf >= 0 && G.H[T.auf].m > 2) return;
    let b = -1, bd = 1e9; G.H.forEach((h, j) => { if (h.m < 6 || G.B.some(o => o !== T && o.auf === j)) return; const d = dist(h, c) + (h.w === 'gold' ? 4 : 0); if (d < bd) bd = d, b = j; }); if (b < 0) { T.heim = true; T.auf = -1; } else T.auf = b;
  }
  function schritt(G) {
    if (G.ende) return; G.n++; G.t += DT; const A = G.A, raub = A.art === 'raub'; if (G.fx.length) { for (const f of G.fx) f.t -= DT; G.fx = G.fx.filter(f => f.t > 0); }
    for (const T of G.B) if (!T.da2 && G.t >= T.da) { T.da2 = true; T.m = leute(G, T.u, T.land.x, T.land.z, A.kA); }
    const an = G.B.flatMap(T => T.drin ? [] : lebt(T.m)), W_ = lebt(G.W), dorf = [...W_, ...G.V.flatMap(T => lebt(T.m))], posten = G.V.map(T => mitte(lebt(T.m))).filter(Boolean);
    if (!G.alarm && an.some(m => dist(m, G.g.h) < SICHT || posten.some(p => dist(m, p) < 4.5))) { G.alarm = true; G.ruf = 2.5; }
    if (raub && G.t >= VERST && !G.verst) { G.verst = G.alarm = true; G.ruf = 2.5; const c = { x: G.g.h.x * 2 - G.B[0].land.x, z: G.g.h.z * 2 - G.B[0].land.z }, f = dist(c, G.g.h) || 1, e = { x: G.g.h.x + (c.x - G.g.h.x) * 11 / f, z: G.g.h.z + (c.z - G.g.h.z) * 11 / f }; for (let n = 0; n < A.v; n++) { const m = mann(G, 'w', e.x, e.z, A.kV); m.post = platz(G.dorf, n); m.jagd = true; G.W.push(m); } } if (G.ruf > 0) G.ruf -= DT;
    /* Angreifer */
    for (const T of G.B) {
      if (T.drin || !T.da2) continue; const L = lebt(T.m); if (!L.length) { T.drin = T.tot = true; continue; } if (G.selbst || !raub) allein(G, T); if (raub && G.t >= SCHLUSS) { T.heim = true; T.auf = -1; G.weg = true; }
      const h = T.auf >= 0 ? G.H[T.auf] : null; if (T.heim) T.ziel = T.land; else if (h) T.ziel = { x: h.x, z: h.z + .8 }; const c = mitte(L), nah = h && !T.heim && dist(c, h) < 2.6;
      L.forEach((m, n) => {
        if (!T.heim) { const q = hau(G, m, dorf); if (q === true) return; if (q && q.d < (T.auf >= 0 ? 3 : 4.5) && m.a !== 'b' && m.last < 3) { const p = wand(G, m, q.n); return p ? brich(G, m, p) : geh(G, m, q.n, 2.9); } }
        const z = platz(T.ziel, n), p = wand(G, m, z); if (p) return brich(G, m, p); geh(G, m, z, 2.9); if (nah) nimm(G, m, T.auf, 1);
        if (T.heim && dist(m, T.land) < 2.4) lade(G, T, m); });
      if (T.heim && L.every(m => dist(m, T.land) < 2.6)) { for (const m of L) lade(G, T, m); if (G.weg || G.selbst || !raub) T.drin = true; else { T.heim = false; T.ziel = { ...T.land }; } }
      if (raub && h && !T.heim && h.m < .05) T.auf = -1;
    }
    /* Dorf: Trupps */
    for (const T of G.V) { const L = lebt(T.m), c = mitte(L); if (!c) continue; if (!T.fest || raub) { T.ziel = T.post; if (G.alarm) { let b = null, bd = raub ? 8 : 9; for (const m of an) { const d = dist(m, T.post); if (d < bd) bd = d, b = m; } if (b) T.ziel = b; } }
      L.forEach((m, n) => { const q = hau(G, m, an); if (q === true) return; if (q && q.d < 4.5 && m.a !== 'b') return geh(G, m, q.n, 2.4); geh(G, m, platz(T.ziel, n), raub ? 2.1 : 2.9); }); }
    /* Dorf: Bürgerwehr am Rathaus, die Hälfte jagt, der Rest bleibt, bis jemand nahe kommt */
    const amRat = an.some(m => dist(m, G.g.h) < 5.2);
    for (const m of W_) { const q = hau(G, m, an); if (q === true) continue; const jagt = G.alarm && q && (G.verst || (m.jagd || amRat) && dist(m, G.g.h) < 11 && q.d < 9); geh(G, m, jagt ? q.n : m.post, 2.1); }
    /* Türme */
    for (const t of G.T) { t.kd -= DT; if (t.kd > 0) continue; let b = null, bd = t.r; for (const m of an) { if (m.hp <= 0) continue; const d = dist(m, t); if (d < bd) bd = d, b = m; } if (b) { t.kd = .8; b.hp -= t.d; G.fx.push({ x: b.x, z: b.z, t: .25, von: { x: t.x, z: t.z, turm: 1 } }); if (b.hp <= 0) G.fx.push({ x: b.x, z: b.z, t: .8, tot: 1 }); } }
    if (G.B.every(T => T.drin) || G.n >= MAXT) G.ende = true;
  }
  function ergebnis(G) {
    const zahl = L => { const o = { m: 0, s: 0, b: 0 }; for (const m of L) if (m.a in o) o[m.a]++; return o; }, A = G.A, start = L => L.reduce((o, u) => { for (const k of 'msb') o[k] += u[k] || 0; return o; }, { m: 0, s: 0, b: 0 }), minus = (a, b) => ({ m: a.m - b.m, s: a.s - b.s, b: a.b - b.b });
    const lA = zahl(G.B.filter(T => T.drin && !T.tot).flatMap(T => T.m.filter(m => m.hp > 0))), lV = zahl(G.V.flatMap(T => lebt(T.m))), beute = {}; G.beute.forEach((n, j) => { const h = A.H[j], q = Math.round(n * h.f); if (q > 0) beute[h.w] = (beute[h.w] || 0) + q; });
    return { beute, buendel: G.summe, totA: minus(start(A.boote.map(b => b.u)), lA), totV: minus(start(A.V.map(v => v.u)), lV), da: lA, start: start(A.boote.map(b => b.u)), t: Math.round(G.t) };
  }
  // Ganzes Gefecht nachspielen. log: flache Liste der Befehle oder null (dann handelt der Trupp selbst)
  function spiele(A, log) {
    const G = neu(A, !log && A.art === 'raub'), L = []; for (let i = 0; log && i + 4 < log.length; i += 5) L.push(log.slice(i, i + 5)); let k = 0;
    while (!G.ende) { while (k < L.length && L[k][0] <= G.n) befehl(G, L[k++]); schritt(G); } return ergebnis(G);
  }
  return { ART, PLATZ, LADE, DT, SICHT, VERST, SCHLUSS, geo, amUfer, anLand, neu, schritt, befehl, ergebnis, spiele, lebt, mitte, dist };
})();
if (typeof module !== 'undefined') module.exports = KAMPF;
