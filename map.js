/* Karte. WebGL: Landschaft, Wasser, Besitzfarben, Tageszeit. Darüber eine 2D-Ebene für Gebäude, Boote, Truppen. */
// Bilder tragen einen Prüfwert in der Adresse (tools/build.js). Geändertes wird so sicher neu geladen, alles andere bleibt auf dem Gerät.
const BILD = f => 'img/' + f + (window.TR_H?.[f] ? '?' + window.TR_H[f] : '');
const MAP = (() => {
  const gl$ = document.getElementById('gl'), fx$ = document.getElementById('fx'), W = WORLD, ASP = .9375, CZ = -34.64, S5 = .76604, C5 = .64279;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, img = {}, cam = { x: .42, y: .5, z: 1400, to: null, vx: 0, vy: 0 };
  const COL = { P: '#3f97e0', J: '#f0692c', D: '#a855d8', M: '#f2c02e', L: '#e0305a' }, IDX = { P: 0, J: 1, D: 2, M: 3, L: 4 };
  let gl, c2, prog, U = {}, tex = {}, grob = 1, vw = 1, vh = 1, dpr = 1, inset = { t: 100, b: 69 }, wide = false;
  const hgt = (x, z) => { const a = Math.max(0, Math.min(158.99, x + 79.5)), b = Math.max(0, Math.min(198.99, z + 139.5)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, h = W.h; return Math.max(0, (h[j][i] * (1 - u) + h[j][i + 1] * u) * (1 - v) + (h[j + 1][i] * (1 - u) + h[j + 1][i + 1] * u) * v); };
  const uv = (x, z, y = hgt(x, z)) => [(x + 80) / 160, .5 + ((z - CZ) * S5 - y * C5) / 150];
  const scr = ([u, v]) => [(u - cam.x) * cam.z + vw / 2, (v - cam.y) * cam.z * ASP + vh / 2];
  const inv = (px, py) => [(px - vw / 2) / cam.z + cam.x, (py - vh / 2) / (cam.z * ASP) + cam.y];
  const world = (px, py) => { const [u, v] = inv(px, py), x = u * 160 - 80; let z = 0; for (let i = 0; i < 7; i++) z = ((v - .5) * 150 + hgt(x, z) * C5) / S5 + CZ; return [x, z]; };

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', TX = ['tD', 'tR', 'tM', 'tV', 'tP'];
  const FS = `precision highp float;
uniform vec2 uR;uniform vec3 uC;uniform vec4 uL;uniform float uA,uT,uN,uD,uS,uI,uW[13];uniform sampler2D tD,tR,tM,tV,tP;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fl(vec2 p,vec2 f,float t){float a=fract(t),b=fract(t+.5);return mix(n(p-f*a*3.),n(p+17.3-f*b*3.),abs(1.-2.*a));}
float lv(float s){float r=1.;for(int i=0;i<13;i++){if(abs(float(i)-s)<.5)r=uW[i];}return r;}
void main(){
 vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)-uR*.5;vec2 u=s/vec2(uC.z,uC.z*uA)+uC.xy;
 vec3 m=texture2D(tM,u).rgb;vec4 F=texture2D(tV,u);vec2 f=F.rg*2.-1.;
 vec4 R=texture2D(tR,u);vec3 c;
 if(m.r>.003||R.a>.003||uI>.01){   // teures Wasser nur, wo Wasser oder Flussbett ist
 float lev=1.;if(R.a>.003){
 vec2 st=vec2(1./432.,1./405.),g=u/st-.5,gi=floor(g),gf=g-gi;
 float w0=lv(floor(texture2D(tV,(gi+.5)*st).b*12.75+.5)),w1=lv(floor(texture2D(tV,(gi+vec2(1.5,.5))*st).b*12.75+.5)),w2=lv(floor(texture2D(tV,(gi+vec2(.5,1.5))*st).b*12.75+.5)),w3=lv(floor(texture2D(tV,(gi+1.5)*st).b*12.75+.5));
 lev=mix(mix(w0,w1,gf.x),mix(w2,w3,gf.x),gf.y);}
 float dry=R.a*(1.-smoothstep(.12,.75,lev))*(1.-uI);float wet=m.r*(1.-dry*.85)*(1.-uI);
 vec2 q=u*vec2(160.,150.);float a1=fl(q*1.5,f*1.3,uT*.34),a2=fl(q*vec2(1.2,3.6),f*vec2(1.3,3.4),uT*.46);
 vec2 o=(vec2(a1,a2)-.5)*wet*vec2(.0016,.00147);
 c=texture2D(tD,clamp((u+o-uL.xy)/uL.zw,.0006,.9994)).rgb;c=mix(c,texture2D(tR,u+o*.5).rgb,dry);
 float gs=smoothstep(.66,.80,a2)*wet;c+=gs*mix(vec3(.15,.19,.17),vec3(.05,.10,.17),uN);
 if(uI>.01){float ck=abs(n(q*.55+3.)-.5)*2.,ck2=abs(n(q*1.7+9.)-.5)*2.;float ic=m.r*uI*(1.-smoothstep(.905,.935,u.y));vec3 ib=mix(vec3(.66,.79,.87),vec3(.86,.93,.97),n(q*.9)*.7+n(q*3.)*.3);ib=mix(ib,vec3(.97,.99,1.),(1.-smoothstep(.0,.05,ck))*.75+(1.-smoothstep(.0,.04,ck2))*.35);c=mix(c,ib,ic*.78);}
 }else c=texture2D(tD,clamp((u-uL.xy)/uL.zw,.0006,.9994)).rgb;
 vec4 P=texture2D(tP,u);float gm=mix(m.g,1.,step(.72,P.a)*.42);vec3 pc=P.rgb/max(P.a,.01);float L=dot(c,vec3(.3,.6,.1));
 c=mix(c,mix(pc*(.35+L*1.05),pc,step(.72,P.a)*.5),P.a*gm*uS);
 if(uN<1.){float cl=smoothstep(.48,.82,n(u*vec2(6.,6.9)+vec2(uT*.016,uT*.005))*.65+n(u*vec2(15.,16.5)+uT*.03)*.35);c*=1.-.20*cl*(1.-uN);}
 L=dot(c,vec3(.3,.6,.1));vec3 ng=mix(vec3(L),c,.62)*vec3(.30,.40,.68)+vec3(.004,.010,.035);c=mix(c,ng,uN);
 c=mix(c,c*vec3(1.15,.90,.72)+vec3(.03,0.,0.),uD);gl_FragColor=vec4(c,1.);}`;

  function newTex(i) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [e, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, e, v); return t; }
  const put = (k, src, alpha) => { const i = TX.indexOf(k); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k]); const f = alpha ? gl.RGBA : gl.RGB; gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, src); };
  function initGL() {
    const opt = { antialias: false, alpha: false, powerPreference: 'high-performance' }; gl = gl$.getContext('webgl2', opt) || gl$.getContext('webgl', opt); if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
    const p = prog = gl.createProgram(); gl.bindAttribLocation(p, 0, 'p'); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, prog.buf = gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['uR', 'uC', 'uL', 'uA', 'uT', 'uN', 'uD', 'uS', 'uI', 'uW', ...TX]) U[k] = gl.getUniformLocation(p, k);
    TX.forEach((k, i) => { tex[k] = newTex(i); gl.uniform1i(U[k], i); }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.uniform1f(U.uA, ASP); c2 = STIFT.init(gl, sh); if (img.flow) put('tV', img.flow); blaetter();
  }
  /* ---- Stift: malt Figuren und Linien direkt auf die Grafikkarte ----
     Versteht genau die Befehle der 2D-Leinwand, die draw() braucht. Eine zweite Leinwand über der Karte kostete am iPhone jedes zweite Bild. */
  const STIFT = (() => {
    const MAX = 6000, F = 10, D = new Float32Array(MAX * F), bilder = new Map(), farben = new Map(); let g, P, Ub, uR, uK, buf, n = 0, cur = null, W_ = 1, H_ = 1, add = 0, nacht = 0, clip = null, path = [], disc = [];
    const V = 'attribute vec4 a;attribute vec4 b;attribute vec2 e;uniform vec2 r;varying vec2 u;varying vec4 c;varying vec2 k;void main(){u=a.zw;c=b;k=e;gl_Position=vec4(a.x/r.x*2.-1.,1.-a.y/r.y*2.,0.,1.);}';
    const FR = 'precision highp float;varying vec2 u;varying vec4 c;varying vec2 k;uniform sampler2D t;uniform float n;void main(){vec4 x=texture2D(t,u,-.6)*c.a;if(k.x>.5){float d=k.x<1.5?0.:k.x<2.5?length(u):abs(u.y);x=vec4(c.rgb,1.)*c.a*clamp((1.-d)*k.y+.5,0.,1.);}x.rgb=mix(x.rgb,vec3(.039,.071,.204)*x.a,n);gl_FragColor=x;}';
    const farbe = s => { let f = farben.get(s); if (!f) { if (farben.size > 400) farben.clear(); if (s[0] === '#') f = [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16) / 255).concat(1); else { f = s.match(/[\d.e-]+/g).map(Number); f = [f[0] / 255, f[1] / 255, f[2] / 255, f[3] ?? 1]; } farben.set(s, f); } return f; };
    const raus = () => { if (!n) return; g.bufferData(g.ARRAY_BUFFER, D.subarray(0, n * F), g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLES, 0, n); n = 0; };
    const v = (x, y, u, w, f, a, m, e) => { const i = n++ * F; D[i] = x; D[i + 1] = y; D[i + 2] = u; D[i + 3] = w; D[i + 4] = f[0]; D[i + 5] = f[1]; D[i + 6] = f[2]; D[i + 7] = f[3] * a; D[i + 8] = m; D[i + 9] = e; };
    const quad = (p, uv, f, a, m, e) => { if (n > MAX - 6) raus(); for (const i of [0, 1, 2, 0, 2, 3]) v(p[i][0], p[i][1], uv[i][0], uv[i][1], f, a, m, e); };
    const WEISS = [1, 1, 1, 1];
    // Blatt ohne Bildpunkte (Grafikkarte wurde zurückgesetzt, neues ist unterwegs): kurz nichts zeigen
    let nichts = null; const leer = () => { if (cur === nichts && cur) return; raus(); if (!nichts) { nichts = { width: 1, height: 1 }; const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); bilder.set(nichts, t); } g.bindTexture(g.TEXTURE_2D, bilder.get(nichts)); cur = nichts; };
    function bild(i) { let t = bilder.get(i); if (!t && i.blatt && !i.bm) return leer(); if (!t) { raus(); t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !i.bm); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i.bm || i); if (i.bm) { i.bm.close(); i.bm = null; } g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      const mip = !!g.texStorage2D; if (mip) g.generateMipmap(g.TEXTURE_2D); for (const [k, w] of [[g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, w); bilder.set(i, t); cur = i; } if (cur !== i) { raus(); g.bindTexture(g.TEXTURE_2D, t); cur = i; } }
    // Vieleck in Dreiecke zerlegen (Ohren abschneiden), reicht für Fahnen und Gebietsumrisse
    function flaeche(p, f, a) {
      const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); let I = p.map((_, i) => i), A = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; A += q[0] * r[1] - r[0] * q[1]; }); const sg = Math.sign(A) || 1;
      for (let guard = p.length * p.length; I.length > 2 && guard-- > 0;) { let ok = false; for (let i = 0; i < I.length; i++) { const x = p[I[(i || I.length) - 1]], y = p[I[i]], z = p[I[(i + 1) % I.length]]; if (kr(x, y, z) * sg < 0) continue; if (I.length > 3 && I.some(j => { const q = p[j]; return q !== x && q !== y && q !== z && kr(x, y, q) * sg > 0 && kr(y, z, q) * sg > 0 && kr(z, x, q) * sg > 0; })) continue; if (n > MAX - 3) raus(); for (const q of [x, y, z]) v(q[0], q[1], 0, 0, f, a, 1, 1); I.splice(i, 1); ok = true; break; } if (!ok) break; }
    }
    const T = {
      globalAlpha: 1, fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, lineJoin: '', dpr: 1,
      init(gl, sh) { g = gl; bilder.clear(); cur = nichts = null; n = 0; P = g.createProgram(); ['a', 'b', 'e'].forEach((k, i) => g.bindAttribLocation(P, i, k)); g.attachShader(P, sh(g.VERTEX_SHADER, V)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FR)); g.linkProgram(P); uR = g.getUniformLocation(P, 'r'); uK = g.getUniformLocation(P, 'n'); Ub = g.getUniformLocation(P, 't'); buf = g.createBuffer(); return T; },
      an(w, h, dpr) { W_ = w; H_ = h; T.dpr = dpr; g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, buf); for (const [i, c, o] of [[0, 4, 0], [1, 4, 16], [2, 2, 32]]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, c, g.FLOAT, false, F * 4, o); } g.uniform2f(uR, w, h); g.uniform1i(Ub, 5); g.uniform1f(uK, nacht = 0); g.activeTexture(g.TEXTURE5); if (cur) g.bindTexture(g.TEXTURE_2D, bilder.get(cur)); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); add = 0; },
      aus() { raus(); g.disable(g.BLEND); g.disableVertexAttribArray(1); g.disableVertexAttribArray(2); },
      nacht(k) { raus(); g.uniform1f(uK, nacht = k); }, laden(i) { g.activeTexture(g.TEXTURE5); bild(i); }, weg(i) { const t = bilder.get(i); if (t) { g.deleteTexture(t); bilder.delete(i); if (cur === i) cur = null; } },
      licht(on) { raus(); add = on; g.blendFuncSeparate(g.ONE, on ? g.ONE : g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE); },
      drawImage(i, a, b, c, d, x, y, w, h) { const B = i.naturalWidth || i.width, L = i.naturalHeight || i.height; if (x === undefined) { x = a; y = b; w = c; h = d; a = b = 0; c = B; d = L; } bild(i); const u0 = (a + .5) / B, u1 = (a + c - .5) / B, w0 = (b + .5) / L, w1 = (b + d - .5) / L; quad([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], [[u0, w0], [u1, w0], [u1, w1], [u0, w1]], WEISS, T.globalAlpha, 0, 0); },
      fillRect(x, y, w, h) { quad([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], [[0, 0], [0, 0], [0, 0], [0, 0]], farbe(T.fillStyle), T.globalAlpha, 1, 1); },
      beginPath() { path = []; disc = []; }, moveTo(x, y) { path.push([[x, y]]); }, lineTo(x, y) { path.length ? path.at(-1).push([x, y]) : path.push([[x, y]]); }, closePath() { const p = path.at(-1); if (p) p.zu = true; },
      arc(x, y, r) { disc.push([x, y, r, r, 0]); }, ellipse(x, y, a, b, w) { disc.push([x, y, a, b, w]); },
      fill() { const f = farbe(T.fillStyle), al = T.globalAlpha; for (const [x, y, a, b, w] of disc) { if (!(a > 0 && b > 0)) continue; const e = Math.min(a, b) * T.dpr, k = 1 + 1 / e, c = Math.cos(w), s = Math.sin(w), q = [[-k, -k], [k, -k], [k, k], [-k, k]]; quad(q.map(([i, j]) => [x + i * a * c - j * b * s, y + i * a * s + j * b * c]), q, f, al, 2, e); } for (const p of path) if (p.length > 2) flaeche(p, f, al); },
      stroke() { const f = farbe(T.strokeStyle), al = T.globalAlpha, r = T.lineWidth / 2, e = r * T.dpr, k = 1 + 1 / e; for (const p of path) for (let i = 0; i < p.length - (p.zu ? 0 : 1); i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; const dx = (b[0] - a[0]) / l * r, dy = (b[1] - a[1]) / l * r, o = p.length > 2 ? .4 : 0; quad([[a[0] - dx * o + dy * k, a[1] - dy * o - dx * k], [b[0] + dx * o + dy * k, b[1] + dy * o - dx * k], [b[0] + dx * o - dy * k, b[1] + dy * o + dx * k], [a[0] - dx * o - dy * k, a[1] - dy * o + dx * k]], [[0, -k], [0, -k], [0, k], [0, k]], f, al, 3, e); } },
      schnitt(y) { raus(); g.enable(g.SCISSOR_TEST); g.scissor(0, 0, g.drawingBufferWidth, Math.max(0, Math.round((H_ - y) * T.dpr))); }, frei() { raus(); g.disable(g.SCISSOR_TEST); },
    }; return T;
  })();
  // Alle Figurenblätter der Jahreszeit vorab auf die Grafikkarte, damit beim Spielen nichts nachlädt
  function blaetter() { if (!gl) return; const B = ['bld', 'bl2', 'hb2', 'ort', 'mov', 'leute'], an = new Set(B.map(sp).filter(Boolean)); for (const k of B) for (const i of [img[k], img[k + 'w']]) if (i && !an.has(i)) STIFT.weg(i); for (const i of an) STIFT.laden(i); }
  /* ---- Landschaft mit Dämmen ---- */
  let dams = [], tiles = new Map(), stamp = 0, sea = 0, iceK = 0; const SK = ['f', 's', 'h', 'w'], pre = () => SK[sea] + '/', sp = n => sea === 3 && img[n + 'w'] || img[n];
  const damImg = j => dams[j] && img['dam' + j + (dams[j] === 1 ? 'o' : 'c')];
  let damK = '', polK = '';   // Bilder nur neu malen und hochladen, wenn sich wirklich etwas geändert hat (jeder Serverstand ruft das auf)
  // Ein Bild auf die Grafikkarte, danach nur die Ausschnitte mit Dämmen neu malen. m(x, damm, j) malt in Bildpunkten des ganzen Bildes.
  function flicken(k, i, alpha, m) {
    put(k, i, alpha); const f = alpha ? gl.RGBA : gl.RGB, B = i.width, H = i.height, c = document.createElement('canvas'), x = c.getContext('2d');
    W.damr.forEach(([l, t, w, h], j) => {
      if (!dams[j]) return; const X = Math.max(0, Math.floor(l * B) - 1), Y = Math.max(0, Math.floor(t * H) - 1); c.width = Math.min(B, Math.ceil((l + w) * B) + 1) - X; c.height = Math.min(H, Math.ceil((t + h) * H) + 1) - Y;
      x.drawImage(i, -X, -Y); W.damr.forEach(([l, t, w, h], n) => { if (dams[n]) m(x, n, l * B - X, t * H - Y, w * B, h * H); }); x.globalCompositeOperation = 'source-over'; gl.texSubImage2D(gl.TEXTURE_2D, 0, X, Y, f, gl.UNSIGNED_BYTE, c);
    }); c.width = c.height = 0;
  }
  function setDams(list) {
    const k = sea + '|' + list.join(); if (k === damK) return; damK = k; dams = list; stamp++; const auf = (x, j, ...r) => { const i = damImg(j); i && x.drawImage(i, ...r); };
    if (gl) {
      // Kleine Karte nur, solange die große noch nicht da ist. Danach baut der Arbeiter die große mit den neuen Dämmen.
      if (!(klein && gross === true)) flicken('tD', img.day, false, auf);
      flicken('tR', img.dry, true, (x, ...r) => { x.globalCompositeOperation = 'destination-out'; auf(x, ...r); });
      flicken('tM', img.mask, false, (x, j, ...r) => x.drawImage(img['dam' + j + 'm'], ...r)); ganz();
    } else { const c = img.flat = document.createElement('canvas'), x = c.getContext('2d'); c.width = img.day.width; c.height = img.day.height; x.drawImage(img.day, 0, 0); W.damr.forEach(([l, t, w, h], j) => auf(x, j, l * c.width, t * c.height, w * c.width, h * c.height)); }
    fehlt();
  }
  // Scharfe Kacheln werden erst geladen, wenn man nah herangeht
  // Laden, Entpacken und das Einsetzen der Dämme laufen in einem eigenen Arbeiter. Er liefert fertige Streifen aus Bildpunkten,
  // davon geht je Bild nur einer auf die Grafikkarte. Eine ganze Kachel auf einmal hielt das iPhone 30 bis 60 ms an.
  const KW = 1728, KH = 1080, STR = 8, VORRAT = 16, SH = KH / STR; let frei = 1, arb = null, nr = 0; const warten = new Map();
  const ARBEITER = `const K=new Map();let c1,x1;const hol=async u=>{const r=await fetch(u);if(!r.ok)throw 0;return createImageBitmap(await r.blob())};
const V=new Map(),vor=u=>{if(!V.has(u)){const p=hol(u);p.catch(()=>0);V.set(u,p)}return V.get(u)};
let kette=Promise.resolve();onmessage=e=>{const p=vor(e.data[1]);if(e.data[0])kette=kette.then(()=>tu(e.data,p))};
async function tu([n,u,D,B,H,Z],p){try{let c=c1,x=x1;if(B!==${KW}||!c){c=new OffscreenCanvas(B,H);x=c.getContext('2d',{willReadFrequently:true});if(B===${KW}){c1=c;x1=x}}
V.delete(u);const b=await p;x.drawImage(b,0,0);b.close();for(const [q,l,o,w,h] of D){if(!K.has(q))K.set(q,await hol(q));x.drawImage(K.get(q),l,o,w,h)}
const S=[],h=H/Z;for(let i=0;i<Z;i++){const d=x.getImageData(0,i*h,B,h).data;S.push(new Uint8Array(d.buffer))}if(B!==${KW})c.width=c.height=0;postMessage([n,S],S.map(s=>s.buffer))}catch(f){postMessage([n,null])}}`;
  try { arb = window.OffscreenCanvas && new Worker(URL.createObjectURL(new Blob([ARBEITER], { type: 'text/javascript' }))); if (arb) { arb.onmessage = e => { const [n, b] = e.data; warten.get(n)?.(b); warten.delete(n); }; arb.onerror = () => { arb = null; for (const f of warten.values()) f(null); warten.clear(); }; } } catch { arb = null; }
  const daemme = (x, y) => W.damr.map((r, j) => [r, damImg(j)]).filter(([[l, o, w, h], i]) => i && l < (x + 1) / 4 && l + w > x / 4 && o < (y + 1) / 6 && o + h > y / 6).map(([[l, o, w, h], i]) => [i, (l * 4 - x) * KW, (o * 6 - y) * KH, w * 4 * KW, h * 6 * KH]);
  const geholt = new Set();   // Adressen, die der Arbeiter geladen hat (für sw.js)
  function holen(t, src, x, y) {
    if (t.lad) return; t.lad = true; const url = new URL(src, location.href).href; geholt.add(url); const st = stamp, D = daemme(x, y);
    // Ersatzweg für Browser ohne Zeichnen im Arbeiter
    const alt = () => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }).then(i => { const c = document.createElement('canvas'); c.width = KW; c.height = KH; const q = c.getContext('2d'); q.drawImage(i, 0, 0); for (const d of D) q.drawImage(...d); return [c]; });
    const p = arb ? new Promise(ok => { warten.set(++nr, ok); arb.postMessage([nr, url, D.map(([i, ...r]) => [i.src, ...r]), KW, KH, STR]); }).then(b => b || alt()) : alt();
    p.then(b => { t.lad = false; if (!t.tot && st === stamp) { t.bm = b; t.n = 0; t.bs = st; } }, () => setTimeout(() => { t.lad = false; }, 2000));
  }
  function tile(x, y) {
    const k = x + '' + y; let t = tiles.get(k); if (!t) { t = { st: -1, u: 0 }; tiles.set(k, t); } t.u = bild;
    if (t.st !== stamp) {
      if (t.bm && t.bs !== stamp) t.bm = null; if (!t.bm) holen(t, BILD(`${pre()}t${k}.webp`), x, y);
      else while (t.bm && frei > 0) {
        frei--; const s = t.bm[t.n]; gl.activeTexture(gl.TEXTURE0); if (!t.t) { t.t = newTex(0); gl.bindTexture(gl.TEXTURE_2D, t.t); if (gl.texStorage2D) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, KW, KH); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, KW, KH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); } else gl.bindTexture(gl.TEXTURE_2D, t.t);
        if (s instanceof Uint8Array) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, t.n * SH, KW, SH, gl.RGBA, gl.UNSIGNED_BYTE, s); else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, s);
        t.bm[t.n] = null; if (++t.n >= t.bm.length) { t.bm = null; t.st = stamp; t.da = true; }
      }
    }
    return t.da ? t : null;
  }
  // Die große Karte (2880 x 2700) sieht man beim Start am Handy nicht, dort liegen scharfe Kacheln darüber. Sie kommt deshalb erst
  // nach dem Start, ebenfalls in Streifen. gross: null = fehlt noch, true = auf der Grafikkarte, sonst in Arbeit
  const GB = 2880, GH = 2700, GS = 30; let klein = false, gross = null, bau = null, gn = 0;
  const ohne = () => { if (bau?.t && gl) gl.deleteTexture(bau.t); bau = null; };
  function ganz() {
    if (!klein || !gl || eilig) return; const n = ++gn; ohne();
    const L = W.damr.map((r, j) => [r, damImg(j)]).filter(e => e[1]).map(([[l, t, w, h], i]) => [i.src, l * GB, t * GH, w * GB, h * GH]);
    const alt = () => one('day', pre() + 'day.webp').then(([, i]) => { if (n !== gn) return; img.day = i; klein = false; damK = ''; setDams(dams); }, () => setTimeout(() => { if (n === gn) ganz(); }, 5000));
    if (!arb) return alt(); new Promise(ok => { warten.set(++nr, ok); const u = new URL(BILD(pre() + 'day.webp'), location.href).href; geholt.add(u); arb.postMessage([nr, u, L, GB, GH, GS]); }).then(b => { if (n !== gn) return; if (b) bau = { b, n: 0, t: null }; else alt(); });
  }
  function streifen() {
    const h = GH / GS; if (!bau.t) { bau.t = newTex(0); if (gl.texStorage2D) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, GB, GH); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GB, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); } else { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, bau.t); }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, bau.n * h, GB, h, gl.RGBA, gl.UNSIGNED_BYTE, bau.b[bau.n]); bau.b[bau.n] = null;
    if (++bau.n >= GS) { gl.deleteTexture(tex.tD); tex.tD = bau.t; bau = null; gross = true; }
  }
  // Dammbilder kommen erst, wenn ein Damm steht (oder nach dem Start in Ruhe)
  const holt = new Set(); function fehlt(alle) { for (let j = 0; j < 5; j++) for (const [v, n] of [['o', 1], ['c', 2]]) { const k = 'dam' + j + v, s = sea; if (img[k] || holt.has(k) || !(alle || dams[j] === n)) continue; holt.add(k); one(k, pre() + k + '.webp').then(([, i]) => { holt.delete(k); if (s !== sea) return fehlt(); img[k] = i; if (dams[j] === n) { damK = ''; setDams(dams); } }, () => setTimeout(() => holt.delete(k), 5000)); } }
  let bild = 0, ruhe = 0, lx = 0, ly = 0, lz = 0, fertig = false, eilig = true;   // laufende Bildnummer; gerade sichtbare Kacheln werden nie weggeworfen
  const spanne = (a, b, c, d) => { const L = []; for (let y = Math.max(0, Math.floor(b * 6)); y <= Math.min(5, Math.floor(d * 6)); y++) for (let x = Math.max(0, Math.floor(a * 4)); x <= Math.min(3, Math.floor(c * 4)); x++) L.push([x, y]); return L; };
  function ring(a, b, c, d) { const rx = (c - a) * .6, ry = (d - b) * .45, m = [(a + c) * 2, (b + d) * 3]; for (const [x, y] of spanne(a - rx, b - ry, c + rx, d + ry).sort((p, q) => Math.hypot(p[0] + .5 - m[0], p[1] + .5 - m[1]) - Math.hypot(q[0] + .5 - m[0], q[1] + .5 - m[1])).slice(0, VORRAT)) { const t = tiles.get(x + '' + y); if (t && t.st === stamp) { t.u = bild; continue; } if (t?.lad) { t.u = bild; break; } tile(x, y); break; } }
  function weg(k, t) { if (t.t && gl) gl.deleteTexture(t.t); t.tot = true; tiles.delete(k); }
  function trim() { if (tiles.size <= VORRAT) return; const L = [...tiles].filter(e => e[1].u !== bild).sort((a, b) => a[1].u - b[1].u); while (tiles.size > VORRAT && L.length) weg(...L.shift()); }
  /* ---- Besitzfarben und Grenzen ---- */
  let pol = null;
  function setOwners(ter) {
    const k = ter.map(t => (t.o || '') + (t.shut ? 1 : 0)).join(); if (k === polK) return; polK = k;
    pol = pol || document.createElement('canvas'); pol.width = 1728; pol.height = 1620; const x = pol.getContext('2d'), P = i => W.ter[i].poly.map(([u, v]) => [u * 1728, v * 1620]); x.lineJoin = x.lineCap = 'round';
    const pathOf = p => { x.beginPath(); p.forEach(([a, b], n) => n ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); };
    W.ter.forEach((t, i) => { const p = P(i); pathOf(p); if (ter[i].shut) { x.fillStyle = 'rgba(214,222,226,.62)'; x.fill(); } if (!ter[i].o) { x.strokeStyle = 'rgba(255,246,214,.34)'; x.lineWidth = 1.8; x.setLineDash([7, 8]); x.stroke(); x.setLineDash([]); } });
    W.ter.forEach((t, i) => {
      const o = ter[i].o; if (!o) return; const p = P(i), c = COL[o]; pathOf(p); x.globalAlpha = .34; x.strokeStyle = c; x.lineWidth = 16; x.stroke(); x.globalAlpha = 1; pathOf(p); x.save(); x.clip(); x.clearRect(0, 0, 1728, 1620); x.globalAlpha = .34; x.fillStyle = c; x.fillRect(0, 0, 1728, 1620);
      const seg = f => { x.beginPath(); p.forEach(([a, b], n) => { const q = p[(n + 1) % p.length], nb = t.pn[n], same = nb >= 0 && ter[nb].o === o; if (f === same) { x.moveTo(a, b); x.lineTo(...q); } }); };
      x.strokeStyle = c; seg(false); for (const [w, a] of [[46, .10], [28, .14], [14, .22]]) { x.lineWidth = w; x.globalAlpha = a; x.stroke(); } x.globalAlpha = 1; x.lineWidth = 15; x.strokeStyle = 'rgba(24,18,16,.80)'; x.stroke(); x.lineWidth = 10.5; x.strokeStyle = c; x.stroke();
      seg(true); x.lineWidth = 3; x.strokeStyle = 'rgba(255,250,232,.38)'; x.setLineDash([7, 8]); x.stroke(); x.setLineDash([]); x.restore();
    });
    if (gl) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); put('tP', pol, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
  }
  const BL = ['bld', 'bl2', 'hb2', 'ort'], vorab = new Map();
  // Figurenblätter packt der Browser nebenher aus, danach liegen sie nur noch auf der Grafikkarte (je 30 MB). img[k] kennt dann bloß die Maße.
  async function blatt(k) {
    const f = k + '.webp'; if (!gl || !window.createImageBitmap) return one(k, f);
    try { const r = await fetch(BILD(f)); if (!r.ok) throw 0; const bm = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply' }), b = { blatt: f, bm, width: bm.width, height: bm.height }; if (gl) STIFT.laden(b); return [k, b]; } catch { return one(k, f); }
  }
  // Für den Bauplan auf der 2D-Leinwand braucht es das Bild selbst
  const echte = new Map(); function echt(b) { if (!b.blatt) return b; let i = echte.get(b.blatt); if (!i) { echte.clear(); i = new Image(); i.src = BILD(b.blatt); echte.set(b.blatt, i); } return i.complete && i.naturalWidth ? i : null; }
  const one = (k, f) => { let p = vorab.get(f); if (!p) { p = new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => { }) : Promise.resolve()).then(() => ok(i)); i.onerror = () => { vorab.delete(f); no(Error('Bild fehlt: ' + f)); }; i.src = BILD(f); }); vorab.set(f, p); p.then(() => vorab.delete(f), () => { }); } return p.then(i => [k, i]); };
  // Alles, was eine Jahreszeit braucht: Landschaft, Trockenbett, stehende Dämme, Figurenblätter
  function seaSet(s, d) {
    const P = SK[s] + '/', R = [one('day', P + (klein ? 'tag' : 'day') + '.webp'), one('dry', P + 'dry.webp')]; d.forEach((v, j) => { if (v) { const k = 'dam' + j + (v === 1 ? 'o' : 'c'); R.push(one(k, P + k + '.webp')); } });
    for (const k of BL) { const n = s === 3 ? k + 'w' : k; if (!img[n]) R.push(blatt(n)); } return Promise.all(R);
  }
  function setzen(s, R) { for (let j = 0; j < 5; j++) for (const v of 'oc') delete img['dam' + j + v]; for (const [k, i] of R) img[k] = i; sea = s; gross = null; gn++; ohne(); damK = ''; for (const [k, x] of [...tiles]) weg(k, x); }
  let want = -1; async function setSeason(s) { if (s === sea || s === want) return; want = s; try { const R = await seaSet(s, dams); if (want !== s) return; const F = document.getElementById('fade'); F.style.opacity = 1; await new Promise(r => setTimeout(r, still ? 0 : 420)); setzen(s, R); setDams(dams); blaetter(); F.style.opacity = 0; } catch (e) { console.error(e); } want = -1; }
  // Läuft schon, während der Server noch rechnet. s und d (Jahreszeit, Dämme) sind vom letzten Besuch bekannt, z ist die Startansicht.
  async function load(s, d, z) {
    size(); go(...z); klein = !!arb && cam.to.z * dpr > 3300; dams = d; sea = s;
    if (klein) { Object.assign(cam, { x: cam.to.x, y: cam.to.y, z: cam.to.z }); clampCam(); for (const [x, y] of spanne(...inv(0, 0), ...inv(vw, vh))) arb.postMessage([0, new URL(BILD(`${pre()}t${x}${y}.webp`), location.href).href]); }
    try { initGL(); } catch (e) { console.error(e); gl = null; }
    const K = ['mask', ...[0, 1, 2, 3, 4].map(j => 'dam' + j + 'm')]; const Z = seaSet(s, d); Z.catch(() => { });
    const R = await Promise.all([blatt('mov'), blatt('leute'), blatt('karren'), ...K.map(k => one(k, k + '.webp')), one('flow', 'flow.png')]); for (const [k, i] of [...R, ...await Z]) img[k] = i;
    if (gl) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); put('tV', img.flow); blaetter(); }
    if (!gl && klein) { klein = false; img.day = (await one('day', pre() + 'day.webp'))[1]; }
    gl$.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; c2 = fx$.getContext('2d'); size(); }); gl$.addEventListener('webglcontextrestored', () => { tiles.clear(); gross = bau = null; damK = polK = ''; for (const k of ['mov', 'leute', 'karren', 'bau', 'bauw', 'trupp', ...BL, ...BL.map(k => k + 'w')]) if (img[k]?.blatt) blatt(k).then(([, b]) => { img[k] = b; }, () => { }); initGL(); size(); setDams(dams); setOwners(lastTer); });
  }
  let lastTer = [];
  // Auch ganz herausgezoomt bleibt in beide Richtungen Land zum Verschieben
  const minZ = () => Math.max(vw * 1.18, (vh - inset.t - inset.b) / ASP * 1.3);
  function clampCam() { cam.z = Math.max(minZ(), Math.min(cam.z, 3600)); const hx = vw / 2 / cam.z; cam.x = Math.max(hx, Math.min(1 - hx, cam.x)); const H = cam.z * ASP; cam.y = Math.max((vh / 2 - inset.t) / H, Math.min(1 - (vh / 2 - inset.b) / H, cam.y)); }
  function size() { const r = fx$.getBoundingClientRect(); vw = r.width || innerWidth; vh = r.height || innerHeight; dpr = Math.min(2, devicePixelRatio || 1) * grob; gl$.width = Math.round(vw * dpr); gl$.height = Math.round(vh * dpr); if (!gl && !c2) c2 = fx$.getContext('2d'); fx$.width = gl ? 1 : gl$.width; fx$.height = gl ? 1 : gl$.height; fx$.style.opacity = gl ? 0 : '';   /* mit Grafikkarte fängt fx nur noch die Finger auf */ wide = vw > 820; inset = wide ? { t: 0, b: 0 } : { t: 100, b: 69 }; clampCam(); }

  /* ---- Figuren ---- */
  const C = { ...W.cell, bl2: [297, 279, 139, 174], hb2: [532, 504, 252, 308], ort: [423, 432, 202.5, 279], leute: [70, 91, 35, 70], karren: [133, 133, 66.5, 80.5], bau: [297, 279, 139, 174], trupp: [105, 98, 52.5, 73.5] }, px = () => cam.z / 160; // Bildpunkte je Welteinheit
  const onS = (x, y, m) => x > -m && x < vw + m && y > -m && y < vh + m;
  function sprite(sheet, col, row, x, z, unit, o = {}) { const [cw, ch, ax, ay] = C[sheet], [sx, sy] = scr(uv(x, z, o.y)), s = px() / unit * (o.k || 1); if (!onS(sx, sy, cw * s)) return; c2.globalAlpha = o.a ?? 1; const f = o.links ? -1 : 1, y = sy - ay * s + (o.dy || 0), q = [o.src || sp(sheet), col * cw, row * ch, cw, ch]; if (f < 0 && !gl) { c2.save(); c2.translate(sx, 0); c2.scale(-1, 1); c2.drawImage(...q, -ax * s, y, cw * s, ch * s); c2.restore(); } else c2.drawImage(...q, sx - f * ax * s, y, f * cw * s, ch * s); c2.globalAlpha = 1; }   // links: gespiegelt
  const BK = ['feld', 'saege', 'muehle', 'schmiede', 'mine', 'speicher', 'hafen', 'kaserne', 'turm'], UB = 43.2 * .75, UH = 39 * .7 / .74, UM = 21, UO = 43.2 * .62 * .9 / .86;
  const BK2 = ['baecker', 'fischer', 'schafe', 'weber', 'erzgrube', 'hammer', 'brauerei', 'goldschmied', 'schule', 'burg'];
  const bcell = (o, k, r) => { const q = BK2.indexOf(k), n = q < 0 ? IDX[o] * 18 + r * 9 + BK.indexOf(k) : IDX[o] * 20 + r * 10 + q; return [n % 10, Math.floor(n / 10)]; }, bsh = k => BK2.includes(k) ? 'bl2' : 'bld';
  const bld = (o, b, opt) => { const [a, c] = bcell(o, b.k, b.r); sprite(bsh(b.k), a, c, b.x, b.z, UB, opt); };
  const ghostC = document.createElement('canvas'); let ghostK = '';
  function ghost(o, k, r, x, z, ok) { const [cw, ch] = C.bld, id = o + k + r + ok + sea, q = echt(sp(bsh(k))); if (!q) return; if (ghostK !== id) { ghostK = id; ghostC.width = cw; ghostC.height = ch; const g = ghostC.getContext('2d'), [a, b] = bcell(o, k, r); g.drawImage(q, a * cw, b * ch, cw, ch, 0, 0, cw, ch); g.globalCompositeOperation = 'source-atop'; g.fillStyle = ok ? 'rgba(120,255,150,.42)' : 'rgba(255,70,50,.55)'; g.fillRect(0, 0, cw, ch); } sprite('bld', 0, 0, x, z, UB, { src: ghostC, a: .9 }); }
  const shadow = (x, y, a, b, al = .28) => { c2.fillStyle = `rgba(20,16,30,${al})`; c2.beginPath(); c2.ellipse(x + a * .25, y, a, b, 0, 0, 7); c2.fill(); };
  // Palisade: angespitzte Pfähle, bei Schaden werden sie kürzer
  function zaun([x0, z0, x1, z1], k) { const s = px(), [a, b] = scr(uv(x0, z0)), [c, d] = scr(uv(x1, z1)); if (!onS((a + c) / 2, (b + d) / 2, 90)) return; const n = Math.max(6, Math.round(Math.hypot(c - a, d - b) / (.52 * s))), w = .29 * s, um = a > c; c2.lineJoin = 'round'; shadow((a + c) / 2, (b + d) / 2, Math.abs(c - a) / 2 + .4 * s, Math.abs(d - b) / 2 + .25 * s, .3); for (let j = 0; j <= n; j++) { const f = (d >= b ? j : n - j) / n, x = a + (c - a) * f, y = b + (d - b) * f, h = (1.55 + (j % 3) * .13) * (.3 + .7 * k) * s; c2.beginPath(); c2.moveTo(x - w, y); c2.lineTo(x - w, y - h + .35 * s); c2.lineTo(x, y - h); c2.lineTo(x + w, y - h + .35 * s); c2.lineTo(x + w, y); c2.closePath(); c2.fillStyle = j % 2 ? '#a8703c' : '#94602f'; c2.fill(); c2.strokeStyle = '#2a1a0c'; c2.lineWidth = Math.max(1, .09 * s); c2.stroke(); } }
  const head = (dx, dz) => ((Math.round(-Math.atan2(dz, dx) / (Math.PI / 8)) % 16) + 16) % 16;
  // Planwagen mit Pferd: 16 Laufbilder, weg = zurückgelegte Strecke, damit Hufe und Räder nicht rutschen; nach links gespiegelt
  const karren = (dx, dz, weg, x, z, k, y) => { const h = head(dx, dz), links = h > 4 && h < 12, p = Math.floor(weg / (1.329 * k) * 16) % 16; sprite('karren', (p + 16) % 16, links ? 12 - h : (h + 4) % 16, x, z, UM, { k, links, y }); };
  /* ---- Baustellen: Rohbau in 12 Schritten, Gerüst und Bautrupp. Die Blätter werden erst geholt, wenn irgendwo gebaut wird. ---- */
  const TR = { balken: 0, hammer: 1, hammer2: 2, saege: 3, leer: 4, leer1: 5, leer2: 6 };
  // Gebäude, die wie das gezeichnete Rohhaus aussehen: Versatz dazu und Größe des Gerüsts. Alle anderen wachsen selbst aus dem Boden.
  const ROH = { saege: [-.2, 0], muehle: [.2, .35, 1.2], schmiede: [-.2, .35], speicher: [-.4, .1], hafen: [-1.2, -.2], kaserne: [-.2, .2, 1.15], baecker: [0, 0], fischer: [-.9, -.35], weber: [-.55, -.35], hammer: [.1, .25, 1.1], brauerei: [-.4, -.15], goldschmied: [-.3, 0], schule: [-.55, .1] }, HOCH = { turm: [0, .2, .8], burg: [0, .5, 1.3], mine: [.3, .6, .9], erzgrube: [.3, .4, .9] }, HOF = { feld: [-1.37, -2.24, .66, -1.45], schafe: [-1.38, -1.34, .74, -.6] };
  const geholt2 = new Set(), stand = new Map();
  function bauBlatt() { const n = sea === 3 ? 'bauw' : 'bau'; for (const k of [n, 'trupp']) if (!img[k] && !geholt2.has(k)) { geholt2.add(k); blatt(k).then(([, i]) => { img[k] = i; }, () => setTimeout(() => geholt2.delete(k), 2e4)); } return !!(img[n] && img.trupp); }
  // Freier Fleck für einen Arbeiter: kein Baum, kein Wasser, kein Haus
  const platz = (t, i, b, x, z) => { for (const a of [-.5, .5, 1.5]) for (const c of [0, 1.3]) if ((W.grid[Math.round(z + c + 139.5)]?.[Math.round(x + a + 79.5)] || '0') === '0') return false; const w = W.ter[i]; if (i < 5 && ((x - w.x) / 5.8) ** 2 + ((z - w.z) / 4.4) ** 2 < 1) return false; return t.b.every(q => q === b || Math.abs(q.x - x) > FL.B[q.k].hx + .6 || Math.abs(q.z - z) > FL.B[q.k].hz + .5); };
  function baustelle(S, t, i, b, now, items, torch) {
    const o = t.o;
    const haus = a => items.push([b.z + 1.2, () => bld(o, b, a)]); let m = stand.get(b.id);
    if (!b.end && (b.l || !b.q)) { if (m && m.x === b.x && m.o === o && b.l > m.l && !m.f) { m.f = now; m.l = b.l; staub(b, 26, 1.5, .55, .75); } haus(m?.f && now - m.f < .35 && !m.alt ? { a: Math.min(1, .2 + (now - m.f) / .35) } : undefined); if (m?.f) { if (now - m.f < 9) abzug(b, now - m.f, items); else stand.delete(b.id); } return; }
    if (!m || m.f || m.x !== b.x) stand.set(b.id, m = { x: b.x, o, l: b.l, alt: b.l, p: -1, t: 0 }); m.o = o;
    const da = bauBlatt(), k = b.end ? Math.max(0, Math.min(1, (S.t - b.t0) / (b.end - b.t0))) : 0, R = ROH[b.k], F = HOF[b.k], H = R || HOCH[b.k] || F, r = F && b.k === 'feld' ? 0 : b.r ? 1 : 0, X = b.x + (H?.[0] || 0), Z = b.z + (H?.[1] || 0), g = H?.[2] || 1, bau = (p, a, q = 1) => p < 10 ? sprite('bau', p, r, X, Z, UB, { a, k: q }) : p < 12 ? sprite('bau', IDX[o] * 2 + p - 10, 2 + r, X, Z, UB, { a, k: q }) : sprite('bau', 10, p === 13 ? r : 2 + r, X, Z, UB, { a, k: q });
    let lage = 0;
    if (b.l) { haus(); if (H && !F && da) { lage = 2; items.push([b.z + 1.21, () => bau(13, 1, g)]); } }
    else if (R && da) {   // Neubau eines Hauses
      const p = Math.min(11, Math.floor(k * 12)); if (p !== m.p) { if (m.p >= 0) staub(b, 7, .9, .32, .38, p < 8 ? .3 : 2.2); m.v = m.p; m.p = p; m.t = now; } const f = Math.min(1, (now - m.t) / .28); lage = p < 4 ? 0 : p < 7 ? 1 : 2;
      items.push([b.z + 1.2, () => { if (f < 1 && m.v >= 0) bau(m.v); bau(p, m.v >= 0 ? f : 1); }]);
    } else if (F && da) {   // Feld und Weide: Der Hof wächst wie ein Haus, davor kommt Reihe für Reihe dazu
      const p = Math.min(9, Math.floor(k * 10)); lage = p < 4 ? 0 : p < 7 ? 1 : 2;
      items.push([b.z + 1.2, () => { bau(p, 1, g); if (k > .15) wachsen(o, b, 2.75 + (F[3] - 2.75) * Math.min(1, (k - .15) / .7), 0); }]);
    } else {   // Mine, Turm, Burg: das Gebäude wächst selbst aus dem abgesteckten Platz
      const q = Math.max(0, (k - .12) / .88); lage = da && q > .35 ? 2 : da && q > 0 ? 1 : 0;
      items.push([b.z + 1.2, () => { if (da) bau(k > .06 ? 1 : 0, 1, g); if (q) wachsen(o, b, 2.2, (b.k === 'burg' || b.k === 'turm' ? 7.5 : 5.5) * q); if (lage) bau(11 + lage, 1, g); }]);
    }
    if (da && b.end && cam.z > 1250) { m.w ??= [[-3.35, 3.85], [3.3, 3.5], [-4.3, 1.4], [3.9, 1.2]].find(([x, z]) => platz(t, i, b, b.x + x, b.z + z)) || 0; m.g ??= (F ? [3.6, 4.1] : [3.15, 3.7, 2.8]).find(z => [-1.2, .1, 1.4].every(x => platz(t, i, b, b.x + x, b.z + z))) || 0; trupp(b, m, X, Z, r, g, lage, still ? 0 : now + b.id * 1.7, items); } torch.push([X + 1.2, Z + 2.2]);
  }
  const tr = (items, was, x, z, ph, dx, dz, y, vor) => items.push([vor ?? z, () => { if (y === undefined) { const [a, c] = scr(uv(x, z)); if (!onS(a, c, 40)) return; shadow(a, c, .3 * px(), .13 * px()); } sprite('trupp', (dz >= 0 ? 0 : 16) + Math.floor(ph * 16) % 16, TR[was], x, z, UM, { k: .72, y, links: dx < 0 }); }]);
  // Zeigt vom Gebäude nur, was unter der Linie liegt: z vor der Mitte, h darüber
  function wachsen(o, b, z, h) { const y = scr(uv(b.x, b.z + z, hgt(b.x, b.z)))[1] - h * px() * .8; if (gl) { c2.schnitt(y); bld(o, b); c2.frei(); } else { c2.save(); c2.beginPath(); c2.rect(0, y, 4e3, 4e3); c2.clip(); bld(o, b); c2.restore(); } }
  function trupp(b, m, X, Z, r, g, lage, t, items) {
    // Zwei hämmern: erst am Boden, dann auf dem Gerüst (Lage 1 oder 2)
    for (const [i, a, was, v] of [[0, -.75, 'hammer', .95], [1, .85, 'hammer2', 1.1]]) { const x = X + a * g, z = Z + (1.02 + (lage ? .17 : .75)) * g + (r ? .25 : -.25) * a * g; tr(items, was, x, z, (t * v + i * .43) % 1, i ? -1 : 1, -1, lage ? hgt(X, Z) + (lage < 2 ? .98 : 2.12) * g : undefined, Math.max(z, b.z + 1.22)); }
    if (m.w) tr(items, 'saege', b.x + m.w[0], b.z + m.w[1], t * 1.05 % 1, 1, 1);
    // Einer trägt Balken vom Stapel zur Leiter und geht leer zurück; 0,96 Einheiten Weg je Zyklus
    if (!m.g) return; const ax = b.x - 1.2, az = b.z + m.g, ex = b.x + 1.45, ez = az - (r ? .3 : .8), T = Math.hypot(ex - ax, ez - az) / 1.05, u = t % (2 * T + 1.1), hin = u < T + .55, w = Math.max(0, Math.min(T, hin ? u : u - T - .55)), q = hin ? w / T : 1 - w / T, geht = w < T;
    tr(items, hin ? 'balken' : 'leer', ax + (ex - ax) * q, az + (ez - az) * q, geht ? (w * 1.05 / .96 + .05) % 1 : .28, hin ? 1 : -1, hin && geht ? -1 : 1);
  }
  // Fertig: Der Trupp schaut kurz auf sein Werk und zieht dann ab
  function abzug(b, e, items) { if (!img.trupp || cam.z <= 1250) return; [[-.75, 'hammer', 'leer1'], [.85, 'hammer2', 'leer2'], [-2.1, 'hammer2', 'leer2'], [1.9, 'leer', 'leer']].forEach(([dx, st, k], i) => { const w = Math.max(0, e - 1.5 - i * .25), x = b.x + dx, z = b.z + 2.5 + i % 2 * .35; if (w > 6) return; tr(items, w ? k : st, x + w * .92, z + w * .4, w ? (w / .96 + .05) % 1 : st === 'leer' ? .28 : 0, w || i % 2 === 0 ? 1 : -1, 1); }); }
  function staub(b, n, l, r, a, y) { if (still) return; for (let i = 0; i < n; i++) { const f = i % 13 - (n < 13 ? n / 2 : 6); puff(b.x + f * .34, b.z + 1.3, y ?? (i < 13 ? .2 : 1.6), { a, l, r, c: '218,202,166', vy: -.0011, vx: f * .00045 }); } }
  const lens = new WeakMap(); const L_ = P => { let l = lens.get(P); if (!l) { l = [0]; for (let i = 1; i < P.length; i++) l.push(l[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); lens.set(P, l); } return l; };
  function at(P, d) { const l = L_(P), T = l[l.length - 1]; d = Math.max(0, Math.min(T - .001, d)); let i = 1; while (l[i] < d) i++; const a = P[i - 1], b = P[i], f = (d - l[i - 1]) / (l[i] - l[i - 1] || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[0] - a[0], b[1] - a[1]]; }
  // Höhe auf einem Weg: Wo er das Flussbett quert, trägt die gewölbte Brücke (Senken bis 15 Einheiten zwischen zwei Ufern)
  const hoehen = new WeakMap(); function deck(P, d) {
    let H = hoehen.get(P); if (!H) {
      const n = Math.ceil(L_(P).at(-1) / .4), g = []; for (let i = 0; i <= n; i++) { const q = at(P, i * .4); g.push(hgt(q[0], q[1])); } H = g.slice();
      const ufer = g.map((_, i) => Math.min(Math.max(...g.slice(Math.max(0, i - 19), i + 1)), Math.max(...g.slice(i, i + 20))));
      for (let i = 1; i < n; i++) if (ufer[i] - g[i] > .3) { let a = i - 1, b = i; while (b < n && ufer[b] - g[b] > .3) b++; let tief = 0; for (let m = a; m <= b; m++) tief = Math.max(tief, ufer[m] - g[m]); if (tief > .9 && b - a < 38) for (let m = a; m <= b; m++) { const f = (m - a) / (b - a); H[m] = g[a] + (g[b] - g[a]) * f + .9 * (1 - (2 * f - 1) ** 4); } i = b; }
      hoehen.set(P, H);
    }
    const f = Math.max(0, d / .4), i = Math.min(H.length - 1, Math.floor(f)); return H[i] + ((H[i + 1] ?? H[i]) - H[i]) * (f - i);
  }
  const routes = {}; function riverLine(r) { const k = r.segs.join() + ':' + r.at; if (!routes[k]) { const L = []; r.segs.forEach((s, n) => L.push(...(n ? W.seg[s] : W.seg[s].slice(r.at)))); routes[k] = L.filter((p, i) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > .3); } return routes[k]; }
  const landL = {}; function landLine(i) { if (!landL[i]) { const t = W.ter[i], P = FL.path('P', W.ter.reduce((b, q, n) => q.coast && Math.hypot(q.x - t.x, q.z - t.z) < Math.hypot(W.ter[b].x - t.x, W.ter[b].z - t.z) ? n : b, W.ter.findIndex(q => q.coast))); landL[i] = FL.line(P); } return landL[i]; }
  function flag(x, z, o, h = 4.2, now = 0, y) { const [a, b] = scr(uv(x, z, y)), s = px(); if (!onS(a, b, 90)) return; c2.strokeStyle = '#4a3020'; c2.lineWidth = Math.max(1.2, .16 * s); c2.beginPath(); c2.moveTo(a, b); c2.lineTo(a, b - h * s * .64); c2.stroke(); c2.fillStyle = COL[o]; c2.strokeStyle = 'rgba(30,20,16,.75)'; c2.lineWidth = Math.max(.8, .07 * s); c2.beginPath(); const t = b - h * s * .64, w = 2.2 * s; c2.moveTo(a, t); for (let i = 1; i <= 6; i++) c2.lineTo(a + w * i / 6, t + Math.sin(now * 4 + i * 1.1 + x) * .13 * s * i / 6); for (let i = 6; i >= 0; i--) c2.lineTo(a + w * i / 6, t + .95 * s + Math.sin(now * 4 + i * 1.1 + x) * .13 * s * i / 6); c2.closePath(); c2.fill(); c2.stroke(); }
  const softs = {}; function soft(c) { if (softs[c]) return softs[c]; const o = document.createElement('canvas'); o.width = o.height = 64; const x = o.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, `rgba(${c},.9)`); g.addColorStop(.45, `rgba(${c},.5)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return softs[c] = o; }
  const puffs = [], sparks = []; const puff = (x, z, y, o = {}) => { if (puffs.length < 110) puffs.push({ p: uv(x, z, hgt(x, z) + y), t: 0, l: o.l || 3.2, r: o.r || .55, c: o.c || '232,224,208', a: o.a || .5, vx: o.vx ?? .0011, vy: o.vy ?? -.0023 }); };
  function burst(x, z, c = '255,214,110', n = 16) { if (still) return; const p = uv(x, z); for (let i = 0; i < n; i++) sparks.push({ p, t: 0, l: .5 + Math.random() * .5, vx: (Math.random() - .5) * 170, vy: -40 - Math.random() * 110, r: 2 + Math.random() * 3, c }); }
  let rain = 0, flash = 0, shake = 0, acc = 0, spin = 0; const lvl = Array(13).fill(1);

  /* ---- Bild zeichnen. V: Ansicht (Auswahl, Bauplan) ---- */
  // Boote und Karren brauchen Stunden bis ans Meer. Damit man sie fahren sieht, pendeln sie in sichtbarem Tempo zwischen Ort und Küste.
  // Neue Fahrten legen am Ufer ab, kurz vor der echten Ankunft geht es heim. Festsitzende Boote stehen an ihrem wirklichen Platz.
  const fahrt = new Map(), TEMPO = 2.4;
  function reise(b, P, dt, dock) {
    const T_ = L_(P).at(-1), wahr = (b.back ? 1 - b.p : b.p) * T_; if (b.stuck) { fahrt.delete(b.id); return [wahr, b.back ? -1 : 1]; }
    let f = fahrt.get(b.id); if (!f) {
      let a = 0; if (dock) { let m = 1e9; for (let x = 0; x < T_ * .4; x += .5) { const q = at(P, x), e = Math.hypot(q[0] - dock[0], q[1] - dock[1]); if (e < m) m = e, a = x; } }
      const neu = !b.back && b.p < .02; fahrt.set(b.id, f = { a, d: neu ? a : a + (T_ - a) * (.1 + b.id * .37 % .8), g: neu || b.id % 2 ? 1 : -1 }); }
    const rest = (1 - b.p) * FL.bootZeit(b.land) * 86400; if (b.back && rest < (f.d - f.a) / TEMPO + 20) f.g = -1;
    f.d += f.g * TEMPO * Math.min(dt, .1); const heim = b.back && rest < 40, u = heim ? f.a : f.a + Math.min(8, (T_ - f.a) * .2);
    if (f.d >= T_) { f.d = T_; f.g = -1; } else if (f.g < 0 && f.d <= u) { if (heim) f.d = u; else f.g = 1; }
    return [f.d, f.g];
  }
  function draw(S, dt, now, V) {
    const h = (S.t % 1) * 24, N = (V.gef.an ? .4 : 1) * (1 - Math.min(1, Math.max(0, Math.min((h - 5.2) / 1.6, (21.8 - h) / 1.6)))), dusk = V.gef.an ? 0 : Math.max(0, 1 - Math.abs(h - 6.6) / 1.6, 1 - Math.abs(h - 20) / 2) * .8;
    iceK += ((FL.ice() && sea === 3 ? 1 : 0) - iceK) * Math.min(1, dt * 2); for (let i = 0; i < 12; i++) lvl[i] += (S.lvl[i] - lvl[i]) * Math.min(1, dt * 3);
    if (cam.to) { const k = Math.min(1, dt * 5.5), t = cam.to; cam.z *= Math.pow(t.z / cam.z, k); cam.x += (t.x - cam.x) * k; cam.y += (t.y - cam.y) * k; if (Math.abs(t.z / cam.z - 1) < .003 && Math.hypot(t.x - cam.x, t.y - cam.y) < .0008) cam.to = null; }
    if (cam.vx || cam.vy) { cam.x += cam.vx * dt / cam.z; cam.y += cam.vy * dt / (cam.z * ASP); const f = Math.exp(-dt * 3.6); cam.vx *= f; cam.vy *= f; if (Math.hypot(cam.vx, cam.vy) < 12) cam.vx = cam.vy = 0; }
    clampCam(); if (shake > 0) shake -= dt; const sx = shake > 0 ? Math.sin(now * 60) * shake * 5 : 0, T = still ? 0 : now;
    if (gl) {
      gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, prog.buf); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.viewport(0, 0, gl$.width, gl$.height); gl.uniform2f(U.uR, gl$.width, gl$.height); gl.uniform3f(U.uC, cam.x + sx / cam.z, cam.y, cam.z * dpr); gl.uniform1f(U.uT, T % 600); gl.uniform1f(U.uN, N); gl.uniform1f(U.uD, dusk); gl.uniform1f(U.uS, V.build ? .55 : 1); gl.uniform1f(U.uI, iceK); gl.uniform1fv(U.uW, lvl);
      const nah = cam.z * dpr > 3300, K = [], [a, b] = inv(0, 0), [c, d] = inv(vw, vh); let voll = nah && !(shake > 0) && a >= 0 && b >= 0 && c <= 1 && d <= 1; bild++; ruhe = cam.x === lx && cam.y === ly && cam.z === lz ? ruhe + 1 : 0; lx = cam.x; ly = cam.y; lz = cam.z; frei = eilig ? STR : ruhe ? 2 : 1;
      if (nah) { for (const [x, y] of spanne(a, b, c, d)) { const t = tile(x, y); if (t) K.push([t, x, y]); else voll = false; } if (voll && frei > 0 && !bau) ring(a, b, c, d); trim(); } if (bau && frei > 0) streifen(); fertig = !nah || K.length === spanne(a, b, c, d).length;
      if (!voll) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.tD); gl.uniform4f(U.uL, 0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }   // unter lauter scharfen Kacheln wäre die grobe Karte doppelte Arbeit
      if (K.length) { gl.enable(gl.SCISSOR_TEST); for (const [t, x, y] of K) { const p = scr([x / 4, y / 6]), q = scr([(x + 1) / 4, (y + 1) / 6]), l = Math.round((p[0] - sx) * dpr), r = Math.round((q[0] - sx) * dpr), o = Math.round(p[1] * dpr), u = Math.round(q[1] * dpr); gl.scissor(l, gl$.height - u, r - l, u - o); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform4f(U.uL, x / 4, y / 6, .25, 1 / 6); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.SCISSOR_TEST); }
    }
    if (gl) { c2.an(vw, vh, dpr); c2.nacht(N * .56); } else { c2.setTransform(dpr, 0, 0, dpr, 0, 0); c2.clearRect(0, 0, vw, vh); }
    if (!gl && img.flat) { const [x, y] = scr([0, 0]); c2.drawImage(img.flat, x, y, cam.z, cam.z * ASP); c2.globalAlpha = .5; c2.drawImage(pol, x, y, cam.z, cam.z * ASP); c2.globalAlpha = 1; }
    const s = px(), day = 1 - N, items = [], torch = [], glows = [];
    // Boote
    if (V.moor && !V.gef.an) { const [mx, mz] = V.moor, [a, c] = scr(uv(mx, mz, .6)); c2.fillStyle = 'rgba(8,30,36,.30)'; c2.beginPath(); c2.ellipse(a, c + .1 * s, 2.2 * s, .9 * s, 0, 0, 7); c2.fill(); sprite('mov', 1, IDX.P, mx, mz, UM, { y: .6, k: 1, dy: Math.sin(now * 2) * .05 * s }); }
    for (const k of fahrt.keys()) if (!S.boats.some(b => b.id === k)) fahrt.delete(k);
    for (const b of S.boats) {
      if (b.land || !b.r || iceK > .5) continue; const P = riverLine(b.r), [d, g] = reise(b, P, dt, b.who === 'P' && V.dock), q = at(P, d), l = Math.hypot(q[2], q[3]) || 1, o = g < 0 ? -.75 : .6, x = q[0] - q[3] / l * o, z = q[1] + q[2] / l * o; b.pos = [x, z]; const [a, c] = scr(uv(x, z, .6)); if (onS(a, c, 80)) { c2.fillStyle = 'rgba(8,30,36,.30)'; c2.beginPath(); c2.ellipse(a, c + .1 * s, 2 * s, .8 * s, 0, 0, 7); c2.fill(); sprite('mov', head(q[2] * g, q[3] * g), IDX[b.who], x, z, UM, { y: .6, k: .82, dy: b.stuck ? .1 * s : Math.sin(now * 2 + b.id) * .05 * s }); }
    }
    // Auswahl
    if (V.sel >= 0) { const p = W.ter[V.sel].poly; c2.beginPath(); p.forEach((q, n) => { const [a, b] = scr(q); n ? c2.lineTo(a, b) : c2.moveTo(a, b); }); c2.closePath(); { c2.fillStyle = `rgba(255,243,176,${.10 + .05 * Math.sin(now * 3)})`; c2.fill(); } c2.lineJoin = 'round'; c2.strokeStyle = 'rgba(42,28,16,.85)'; c2.lineWidth = 6; c2.stroke(); c2.strokeStyle = '#ffe9a0'; c2.lineWidth = 3; c2.stroke(); }
    // Gebäude und Orte
    S.ter.forEach((t, i) => {
      const w = W.ter[i]; if (i < 5) { items.push([w.z + 2.8, () => sprite('hb2', IDX[t.o] ?? i, S.pl[FL.ALL[i]].city - 1, w.x, w.z, UH)]); glows.push([w.x, w.z, 4.4, t.o]); } else { const O = FL.ORT.findIndex(q => FL.ORTE[q.k] === i), camp = FL.raub(i); if (O >= 0) items.push([w.z + 1, () => sprite('ort', O % 4, Math.floor(O / 4), w.x, w.z, UO)]); else if (camp) { items.push([w.z + 1, () => sprite('ort', 0, 2, w.x, w.z, UO)]); glows.push([w.x, w.z + 1.6, 3.4, 1]); } if (t.o) items.push([w.z + 1.1, () => flag(w.x + (O >= 0 ? 4 : 0), w.z + (O >= 0 ? 1.6 : 0), t.o, 4.2, now)]); if (O === 3) glows.push([w.x, w.z - 8, 6, 1]); }
      for (const b of t.b) { baustelle(S, t, i, b, now, items, torch);
        if (b.l && b.k !== 'feld') glows.push([b.x, b.z, 1.9, t.o]);
        if (cam.z > 1250 && day > .3 && b.l) {   // Dorfleute gehen in gleichmäßigem Schritt zum Rathaus und zurück, an beiden Enden kurze Rast. Schritt und Weg passen zusammen (0,95 Einheiten je Zyklus), sonst rutschen die Füße
          const X = (w.x - b.x) * .8, Z = (w.z + (i < 5 ? 4.4 : 0) - b.z) * .8, l = Math.hypot(X, Z); if (l > .5) { const T = l / .85, u = (now + b.id * 7.3) % (2 * T + 5), hin = u < T + 2.5, v = Math.max(0, Math.min(T, hin ? u : 2 * T + 2.5 - u)), geht = v > 0 && v < T, g = v / T, x = b.x + X * g + 1.2, z = b.z + 1.6 + Z * g, r = hin ? 1 : -1; items.push([z, () => man(x, z, 10 + b.id % 3, .9, geht ? .01 + (hin ? v : T - v) * 5.62 : 0, X * r, Z * r)]); } } }
    });
    for (const k of FL.ALL) { const w = S.work[k]; if (!w) continue; const q = w.done ? 1 : FL.workP(w), f = w.done ? 2 : q < .45 ? 0 : 1; items.push([w.z + 2.4, () => { sprite('ort', 1 + f, 2, w.x, w.z, UO * .92); flag(w.x - 4.6, w.z + 2, k, 4.6, now); }]); if (w.done) glows.push([w.x, w.z, 6, 1]); }
    for (const q of S.siege) { const w = W.ter[q.i]; for (const [a, b] of [[-8.4, 3.4], [7.6, 4.6], [-1, 7.6]]) { items.push([w.z + b + 1, () => { sprite('ort', 0, 2, w.x + a, w.z + b, UO, { k: .62 }); flag(w.x + a + 1.8, w.z + b, q.by, 3.4, now); }]); torch.push([w.x + a, w.z + b + 1]); } for (let n = 0; n < 9; n++) { const a = n * .42 + .6, x = w.x + 8.6 * Math.cos(a), z = w.z + 7.4 * Math.sin(a); items.push([z, () => man(x, z, n % 3 ? IDX[q.by] : 5 + IDX[q.by], 1.05)]); } }
    S.dams.forEach((d, j) => { const D = W.dams[j]; if (!d.o) return; if (d.end) { items.push([D.z, () => flag(D.x, D.z, d.o, 4, now, D.y)]); return; } for (const q of [-1, 1]) { const a = q * (D.L + .4); items.push([D.z + 1, () => flag(D.x + Math.cos(D.ro) * a, D.z - Math.sin(D.ro) * a, d.o, 3, now, D.y + 5.6)]); } glows.push([D.x, D.z, 3, d.o]); });
    for (const c of S.claim) { const w = W.ter[c.i], k = (S.t - c.t0) / (c.end - c.t0); items.push([w.z, () => flag(w.x, w.z, c.who, 1 + 3.2 * k, now)]); }
    const man = (x, z, col, k = 1, ph = 0, dx = 1, dz = 1, y, al) => { const [a, b] = scr(uv(x, z, y)); if (!onS(a, b, 30)) return; if (y === undefined && !al) shadow(a, b, .34 * k * s, .15 * k * s); sprite('leute', ph ? (dz >= 0 ? 0 : 16) + Math.floor(ph / Math.PI * 8) % 16 : 32, col, x, z, UM, { k: k * .88, y, a: al, links: ph && dx < 0 }); };
    // Karren zwischen eigenen Gebieten
    for (const k in W.road) { const [a, b] = k.split('-').map(Number), o = S.ter[a].o; if (!o || o !== S.ter[b].o || day < .25) continue; const P = W.road[k], T_ = L_(P).at(-1), f = (now * 1.1 / T_ + (a * 7 + b * 3) % 10 / 10) % 2, g = f > 1 ? 2 - f : f, q = at(P, g * T_), e = f > 1 ? -1 : 1; items.push([q[1], () => karren(q[2] * e, q[3] * e, g * T_ * e, q[0], q[1], .72, deck(P, g * T_))]); }
    for (const b of S.boats) if (b.land && b.who === 'P') { const P = landLine(0), [d, e] = reise(b, P, dt), q = at(P, d); b.pos = [q[0], q[1]]; items.push([q[1], () => karren(q[2] * e, q[3] * e, d * e, q[0], q[1], .95, deck(P, d))]); }
    // Palisaden der Hauptorte. Im Gefecht zeichnet gefecht.js die angegriffenen selbst.
    for (let i = 0; i < 5; i++) if (S.ter[i].pal && V.gef.zaunWeg !== i) for (const n of S.ter[i].pal) { const p = KAMPF.geo(i).pal[n]; if (p) items.push([p.z, () => zaun(p.l, 1)]); }
    V.gef.bild({ items, man, zaun, boot(x, z, who, dx, dz, t) { const [a, c] = scr(uv(x, z, .6)); if (!onS(a, c, 80)) return; c2.fillStyle = 'rgba(8,30,36,.30)'; c2.beginPath(); c2.ellipse(a, c + .1 * s, 2.2 * s, .9 * s, 0, 0, 7); c2.fill(); sprite('mov', head(dx, dz), IDX[who], x, z, UM, { y: .6, k: 1, dy: Math.sin(t * 2) * .05 * s }); } }, dt);
    // Truppen
    for (const m of S.march) {
      const P = m.L, T_ = L_(P).at(-1), d = (m.back ? 1 - m.p : m.p) * T_, all = FL.sum(m.u) + (m.help || 0), n = Math.max(3, Math.min(27, Math.round(all * .5))), sN = Math.round(n * (all - m.u.m) / Math.max(1, all)), c = IDX[m.who]; const q0 = at(P, d); m.pos = [q0[0], q0[1]];
      for (let i = 0; i < n; i++) { const r = Math.floor(i / 3), e = i % 3 - 1, dd = d - (m.back ? -1 : 1) * r * 1.35; if (dd < 0 || dd > T_) continue; const q = at(P, dd), l = Math.hypot(q[2], q[3]) || 1, x = q[0] - q[3] / l * e * 1.05, z = q[1] + q[2] / l * e * 1.05; items.push([z, () => man(x, z, i < sN ? 5 + c : c, 1.1, 1 + now * 5.4 + i * 2, q[2] * (m.back ? -1 : 1), q[3] * (m.back ? -1 : 1))]); if (i % 6 === 1) torch.push([x, z]); }
      items.push([q0[1] + .01, () => flag(q0[0] + .6, q0[1], m.who, 4, now)]);
    }
    items.sort((a, b) => a[0] - b[0]); for (const i of items) i[1]();
    // Rauch
    acc += dt; if (acc > .3 && !still && cam.z > 1100) { acc = 0; S.ter.forEach((t, i) => { if (!t.o) return; if (i < 5 && Math.random() < .6) puff(W.ter[i].x + 1.5, W.ter[i].z - 1.5, 5.5, { a: .32 }); for (const b of t.b) if (b.l && b.k === 'schmiede') puff(b.x - .9, b.z - .8, 4.4, { c: '150,142,138', a: .55 }); else if (b.l && b.k === 'baecker' && Math.random() < .6) puff(b.x - 1.62, b.z - .35, 2.5, { a: .4, l: 2.6, r: .26 }); }); S.dams.forEach((d, j) => { if (d.o && !d.end && d.open) { const D = W.dams[j]; puff(D.x + Math.sin(D.ro) * 3 + Math.random() * 2 - 1, D.z + Math.cos(D.ro) * 3, .2, { c: '242,250,250', a: .4, l: 1.3, r: .6, vx: 0, vy: -.0009 }); } }); }
    for (const p of puffs) { p.t += dt; p.p[0] += p.vx * dt * (1 + p.t); p.p[1] += p.vy * dt; const k = p.t / p.l, [x, y] = scr(p.p), q = p.r * (.7 + k * 2.4) * s; c2.globalAlpha = p.a * (1 - k) * Math.min(1, p.t * 4); c2.drawImage(soft(p.c), x - q, y - q, q * 2, q * 2); } c2.globalAlpha = 1; for (let i = puffs.length; i--;) if (puffs[i].t > puffs[i].l) puffs.splice(i, 1);
    if (gl) c2.nacht(0); if (N > .02) { if (gl) c2.licht(1); else { c2.globalCompositeOperation = 'source-atop'; c2.fillStyle = `rgba(10,18,52,${N * .56})`; c2.fillRect(0, 0, vw, vh); c2.globalCompositeOperation = 'lighter'; } const G = (x, z, r, a, y = 1.4) => { const [u, v] = scr(uv(x, z, hgt(x, z) + y)), q = r * s; if (!onS(u, v, q)) return; c2.globalAlpha = a * N; c2.drawImage(soft('255,176,84'), u - q, v - q, q * 2, q * 2); }; for (const [x, z, r, o] of glows) if (o) { G(x, z, r, .30); G(x, z + .6, r * .45, .34); } for (const [x, z] of torch) G(x, z, 2.4, .5); c2.globalAlpha = 1; if (gl) c2.licht(0); else c2.globalCompositeOperation = 'source-over'; }
    for (const p of sparks) { p.t += dt; const [x, y] = scr(p.p), k = p.t / p.l; c2.fillStyle = `rgba(${p.c},${1 - k})`; c2.beginPath(); c2.arc(x + p.vx * p.t, y + p.vy * p.t + 70 * p.t * p.t, p.r * (1 - k * .5), 0, 7); c2.fill(); } for (let i = sparks.length; i--;) if (sparks[i].t > sparks[i].l) sparks.splice(i, 1);
    if (rain > 0) { rain -= dt; c2.strokeStyle = `rgba(200,225,235,${Math.min(.45, rain * .3)})`; c2.lineWidth = 1.4; c2.beginPath(); for (let i = 0; i < 120; i++) { const x = (i * 97.3 + now * 260) % (vw + 80) - 40, y = (i * 53.9 + now * 1150 + i * i) % (vh + 60) - 30; c2.moveTo(x, y); c2.lineTo(x - 4, y + 19); } c2.stroke(); }
    if (sea === 3 && !still) { c2.fillStyle = 'rgba(255,255,255,.82)'; c2.beginPath(); for (let i = 0; i < 90; i++) { const v = .5 + (i % 7) / 7, x = ((i * 127.1 + now * 14 * v + Math.sin(now * .8 + i) * 16 - cam.x * cam.z * .5 * v) % (vw + 20) + vw + 20) % (vw + 20) - 10, y = ((i * 71.7 + now * 34 * v - cam.y * cam.z * .5 * v) % (vh + 20) + vh + 20) % (vh + 20) - 10, r = .8 + v * 1.1; c2.moveTo(x + r, y); c2.arc(x, y, r, 0, 7); } c2.fill(); }
    if (sea === 0 && !still) { for (let i = 0; i < 16; i++) { const v = .6 + (i % 5) / 6, x = ((i * 157.1 + now * 22 * v - cam.x * cam.z * .6 * v) % (vw + 20) + vw + 20) % (vw + 20) - 10, y = ((i * 91.7 + now * 17 * v + Math.sin(now + i * 2) * 14 - cam.y * cam.z * .6 * v) % (vh + 20) + vh + 20) % (vh + 20) - 10; c2.fillStyle = i % 3 ? 'rgba(250,200,212,.85)' : 'rgba(255,245,240,.85)'; c2.beginPath(); c2.ellipse(x, y, 3, 1.7, now * v + i, 0, 7); c2.fill(); } }
    if (flash > 0) { flash -= dt; c2.fillStyle = `rgba(255,240,200,${Math.max(0, flash)})`; c2.fillRect(0, 0, vw, vh); }
    if (gl) c2.aus();
  }
  // Kamera: Punkt in die freie Fläche über dem Blatt legen
  function go(x, z, zoom, sheet = 0) { const zz = Math.max(minZ(), Math.min(3600, zoom || cam.z)), p = uv(x, z), cy = wide ? vh / 2 : (inset.t + (vh - Math.max(inset.b, sheet))) / 2, cx = wide && sheet ? vw / 2 + 190 : vw / 2; const hx = vw / 2 / zz, H = zz * ASP; cam.to = { z: zz, x: Math.max(hx, Math.min(1 - hx, p[0] - (cx - vw / 2) / zz)), y: Math.max((vh / 2 - inset.t) / H, Math.min(1 - (vh / 2 - inset.b) / H, p[1] - (cy - vh / 2) / H)) }; }
  return { ASP, load, size, draw, get grob() { return grob; }, set grob(v) { grob = v; size(); }, get gpu() { return !!gl; },
    // Hinter dem Ladebild: warten, bis die Ansicht scharf ist und die Grafikkarte alles übernommen hat (höchstens 5 Sekunden)
    async bereit() { if (cam.to) { Object.assign(cam, { x: cam.to.x, y: cam.to.y, z: cam.to.z, to: null }); clampCam(); } const ende = performance.now() + 5000, b0 = bild, pause = () => new Promise(r => setTimeout(r, 30)); while (gl && performance.now() < ende && !(fertig && bild > b0 + 4)) await pause(); if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); const b1 = bild; while (gl && performance.now() < ende && bild < b1 + 3) await pause(); eilig = false; ganz(); setTimeout(() => fehlt(true), 4000); },
    // Falls die Jahreszeit seit dem letzten Besuch gewechselt hat: noch hinter dem Ladebild tauschen
    holte: () => geholt, async jahr(s, d) { if (s === sea) { for (const [k, i] of await Promise.all(d.map((v, j) => [v, 'dam' + j + (v === 1 ? 'o' : 'c')]).filter(([v, k]) => v && !img[k]).map(([, k]) => one(k, pre() + k + '.webp')))) img[k] = i; return; } setzen(s, await seaSet(s, d)); blaetter(); }, cam, scr, inv, uv, hgt, world, COL, setDams, setSeason, get sea() { return sea; }, setOwners(t) { lastTer = t; setOwners(t); }, clampCam, minZ, burst, puff, go, rain(s) { rain = s; }, shake(s) { if (!still) { shake = s; flash = .3; } }, fx$, get vw() { return vw; }, get vh() { return vh; }, get wide() { return wide; }, zoom(f, x, y) { const a = inv(x, y); cam.z *= f; clampCam(); const b = inv(x, y); cam.x += a[0] - b[0]; cam.y += a[1] - b[1]; cam.to = null; clampCam(); } };
})();
