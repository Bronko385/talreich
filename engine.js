/* Talreich, 12-Wochen-Runde: Spielregeln ohne Grafik. S.t zählt Tage, ein Spieltag ist ein echter Tag. WORLD kommt aus world.js. */
const FL = (() => {
  const W = typeof WORLD !== 'undefined' ? WORLD : globalThis.WORLD, DAYS = 84, N = W.ter.length, AI = ['J', 'D', 'M', 'L'], ALL = ['P', ...AI], PROD = 1.35;
  const NAME = { P: 'Du', J: 'Jonas', D: 'Deniz', M: 'Mara', L: 'Lina' }, SEASON = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
  const GOODS = {
    holz: { n: 'Holz', p: 3 }, getreide: { n: 'Getreide', p: 2.2 }, mehl: { n: 'Mehl', p: 5 }, werkzeug: { n: 'Werkzeug', p: 14 },
    brot: { n: 'Brot', p: 9, w: 2 }, fisch: { n: 'Fisch', p: 4, w: 3 }, wolle: { n: 'Wolle', p: 4, w: 3 }, tuch: { n: 'Tuch', p: 13, w: 3 },
    bier: { n: 'Bier', p: 8, w: 4 }, erz: { n: 'Erz', p: 6, w: 7 }, eisen: { n: 'Eisen', p: 17, w: 7 }, schmuck: { n: 'Schmuck', p: 48, w: 8 },
  };
  const GK = Object.keys(GOODS), FOOD = ['getreide', 'mehl', 'brot', 'fisch'];
  const TYPE = {
    haupt: { n: 'Hauptort', slots: 7, k: {}, d: 'Dein Hauptort bringt Gold und wächst zur Stadt.' },
    wald: { n: 'Wald', slots: 4, b: 'saege', k: { saege: 1.5 }, d: 'Sägewerke liefern hier die Hälfte mehr.' },
    feld: { n: 'Ebene', slots: 4, b: 'feld', k: { feld: 1.5, schafe: 1.4 }, d: 'Felder und Schafe liefern hier deutlich mehr.' },
    berg: { n: 'Goldberg', slots: 4, b: 'mine', k: {}, d: 'Nur hier gibt es Minen und Erzgruben.' },
    fluss: { n: 'Flussaue', slots: 4, b: 'muehle', k: { muehle: 1.4, brauerei: 1.4, hammer: 1.3 }, d: 'Alles, was Wasserkraft braucht, läuft hier besser.' },
    kueste: { n: 'Küste', slots: 4, b: 'hafen', k: { hafen: 1.6, fischer: 1.6 }, d: 'Häfen und Fischer bringen hier deutlich mehr.' },
  };
  const NAMES = ['Birkenfurt', 'Jonasburg', 'Violahafen', 'Goldhain', 'Rotfels', 'Kranichwald', 'Steinegg', 'Moosgrund', 'Falkenau', 'Erlenbruch', 'Wolfshöh', 'Sonnfeld', 'Eichenrain', 'Otterbach', 'Hirschgrund', 'Dachsberg', 'Ahornfeld', 'Lerchenau', 'Krähenfels', 'Weidengrund', 'Espenau', 'Haselfeld', 'Rabenstein', 'Schilfufer', 'Amselried', 'Buchenhain', 'Dünenort', 'Fuchsbau', 'Gänsewiese', 'Muschelbucht', 'Nebelgrund', 'Quellenau', 'Reiherstrand', 'Silberberg', 'Tannenrück', 'Ulmenfeld', 'Vogelsang', 'Wiesental', 'Kaltenbach', 'Bärenklamm', 'Steinmark', 'Lindenau', 'Grünwies', 'Mühlfeld', 'Seehalde', 'Hohenrain', 'Biberau', 'Kieferneck', 'Nordhang', 'Adlerstein', 'Brunnthal', 'Distelfeld', 'Eulengrund', 'Finkenau', 'Glockenried', 'Heidewinkel', 'Igelsbach', 'Jägersruh', 'Kupferberg', 'Lachsfurt', 'Marderloch', 'Nussbaum'];
  const c3 = (gold, holz, werkzeug, x) => ({ gold, holz, werkzeug, ...x });
  // w: ab welcher Woche. near: muss am Wasser stehen. wet: steht unter 35 % Wasser still.
  const B = {
    feld: { n: 'Feld', g: 'Nahrung', c: c3(50, 10, 0), make: 'getreide', out: 24, hx: 2.7, hz: 2.6, d: 'Liefert Getreide, im Herbst am meisten. Braucht Wasser, wenn ein Fluss in der Nähe ist.' },
    muehle: { n: 'Mühle', g: 'Nahrung', c: c3(90, 30, 2), make: 'mehl', out: 22, from: 'getreide', use: 26, hx: 2, hz: 1.7, near: '2', wet: 1, d: 'Mahlt Getreide zu Mehl. Steht am Fluss und braucht 35 % Wasser.' },
    baecker: { n: 'Bäckerei', g: 'Nahrung', w: 2, c: c3(100, 35, 2), make: 'brot', out: 16, from: 'mehl', use: 15, hx: 2.1, hz: 1.9, craft: 1, d: 'Backt Brot aus Mehl. Deine Stadt isst davon.' },
    fischer: { n: 'Fischerhütte', g: 'Nahrung', w: 3, c: c3(80, 40, 0), make: 'fisch', out: 20, hx: 2.3, hz: 1.9, near: '23', d: 'Fängt Fisch, ein Ersatz für Brot. Steht am Wasser.' },
    brauerei: { n: 'Brauerei', g: 'Nahrung', w: 4, c: c3(130, 45, 4), make: 'bier', out: 15, from: 'getreide', use: 20, hx: 2.4, hz: 1.9, near: '2', wet: 1, craft: 1, d: 'Braut Bier aus Getreide und Flusswasser. Für größere Städte.' },
    saege: { n: 'Sägewerk', g: 'Handwerk', c: c3(70, 0, 0), make: 'holz', out: 24, hx: 2.1, hz: 1.9, d: 'Liefert Holz zum Bauen.' },
    schmiede: { n: 'Schmiede', g: 'Handwerk', c: c3(110, 40, 0), make: 'werkzeug', out: 7, from: 'holz', use: 9, hx: 1.9, hz: 1.6, craft: 1, d: 'Macht aus Holz teures Werkzeug.' },
    schafe: { n: 'Schafweide', g: 'Handwerk', w: 3, c: c3(80, 30, 0), make: 'wolle', out: 18, hx: 2.7, hz: 2.5, d: 'Liefert Wolle für die Weberei.' },
    weber: { n: 'Weberei', g: 'Handwerk', w: 3, c: c3(130, 45, 4), make: 'tuch', out: 11, from: 'wolle', use: 16, hx: 2.4, hz: 1.9, craft: 1, d: 'Webt Tuch aus Wolle. Handwerker in der Stadt brauchen es.' },
    erzgrube: { n: 'Erzgrube', g: 'Bergbau', w: 7, c: c3(150, 60, 6), make: 'erz', out: 18, hx: 2.2, hz: 2, only: 'berg', d: 'Fördert Erz. Nur auf einem Goldberg.' },
    hammer: { n: 'Hammerwerk', g: 'Bergbau', w: 7, c: c3(180, 70, 8), make: 'eisen', out: 10, from: 'erz', use: 15, hx: 2.2, hz: 1.8, near: '2', wet: 1, craft: 1, d: 'Schmiedet Eisen aus Erz. Wird vom Fluss angetrieben.' },
    mine: { n: 'Goldmine', g: 'Bergbau', c: c3(110, 35, 3), make: 'gold', out: 50, hx: 2.3, hz: 2, only: 'berg', d: 'Fördert Gold. Nur auf einem Goldberg.' },
    goldschmied: { n: 'Goldschmied', g: 'Bergbau', w: 8, c: c3(260, 60, 12), make: 'schmuck', out: 3.4, from: 'eisen', use: 3.4, hx: 1.9, hz: 1.8, craft: 1, d: 'Macht aus Eisen kostbaren Schmuck.' },
    speicher: { n: 'Speicher', g: 'Handel', c: c3(60, 35, 0), hx: 1.9, hz: 1.7, d: 'Jede Stufe schafft 300 mehr Platz je Ware.' },
    hafen: { n: 'Hafen', g: 'Handel', c: c3(120, 45, 3), make: 'gold', out: 12, hx: 2.2, hz: 1.7, near: '23', d: 'Bringt Gold und ein weiteres Boot. Muss am Wasser stehen.' },
    schule: { n: 'Gelehrtenhaus', g: 'Handel', w: 2, c: c3(120, 50, 3), hx: 2.3, hz: 1.8, d: 'Hier wird geforscht. Jede Stufe macht die Forschung 3 % schneller.' },
    kaserne: { n: 'Kaserne', g: 'Verteidigung', c: c3(110, 45, 5), hx: 2.1, hz: 1.9, d: 'Jede Stufe schafft Platz für 30 Mann.' },
    turm: { n: 'Wachturm', g: 'Verteidigung', c: c3(70, 35, 2), hx: 1.5, hz: 1.4, d: 'Stärkt die Verteidigung des Gebiets um 15 % je Stufe. Späher verraten Taktiken.' },
    burg: { n: 'Burg', g: 'Verteidigung', w: 9, c: c3(400, 150, 20, { eisen: 25 }), hx: 2.7, hz: 2.2, d: 'Mauern für das ganze Gebiet: 35 % mehr Verteidigung je Stufe. Im Winter unverzichtbar.' },
  };
  const BK = Object.keys(B), DAMC = c3(260, 110, 10), MAXL = 10, BT = [.17, .75, 2, 4, 6, 9, 12, 16, 22, 30].map(h => h / 24), GROW = 1.5;
  const U = {
    m: { n: 'Miliz', c: { gold: 15, werkzeug: 1 }, eat: .25, a: 1, v: 1.4, d: 'Günstig, stark in der Verteidigung' },
    s: { n: 'Söldner', c: { gold: 46, werkzeug: 2 }, eat: .5, a: 2.6, v: 2.6, d: 'Teuer, stark in beidem' },
    b: { n: 'Bogenschützen', w: 3, c: { gold: 34, holz: 12, werkzeug: 1 }, eat: .35, a: 1.4, v: 3.1, d: 'Die beste Verteidigung' },
    f: { n: 'Flussboote', w: 4, c: { gold: 80, holz: 50 }, eat: .5, a: 4, v: 1, d: 'Sehr stark in Gebieten am Fluss, nicht im Winter' },
    r: { n: 'Reiter', w: 5, c: { gold: 70, getreide: 40, werkzeug: 2 }, eat: .8, a: 3.5, v: 1.6, d: 'Stark im Angriff. Eine Truppe nur aus Reitern ist doppelt so schnell' },
    g: { n: 'Belagerungsgerät', w: 7, c: { gold: 150, holz: 80, eisen: 10 }, eat: .5, a: 1, v: .5, d: 'Hebt Türme und Burgen auf, verkürzt Belagerungen' },
  };
  const UK = Object.keys(U), TAC = ['Sturm', 'Flanke', 'Halten'];
  const FO = {
    w: ['Wasser', [['Bewässerung', 'Felder liefern 20 % mehr.'], ['Bessere Wasserräder', 'Mühlen, Brauereien und Hammerwerke liefern 20 % mehr.'], ['Dammbau', 'Dämme kosten 30 % weniger.'], ['Kanäle', 'In deinen Gebieten fällt das Wasser nie unter 35 %.'], ['Pegelwarte', 'Du siehst eine Woche voraus, wie viel Wasser kommt.'], ['Schleusen', 'Deine Boote sitzen nie mehr fest.'], ['Fischzucht', 'Fischer liefern 50 % mehr, auch im Winter.'], ['Stauseen', 'Jeder deiner Dämme bringt 60 Gold am Tag.']]],
    h: ['Handel', [['Buchhaltung', 'Du verkaufst 8 % teurer.'], ['Größere Boote', 'Boote und Karren laden 50 % mehr.'], ['Lagerhäuser', 'Gebäude sammeln 48 statt 24 Stunden lang Waren.'], ['Zunftordnung', 'Alle Handwerksbetriebe liefern 15 % mehr.'], ['Marktrecht', 'Deine Stadt zahlt 40 % mehr Steuern.'], ['Versicherung', 'Plünderer erbeuten nur halb so viel.'], ['Schlitten', 'Im Winter handelst du ohne Nachteil.'], ['Kontor in Übersee', 'Du verkaufst weitere 15 % teurer.']]],
    k: ['Krieg', [['Drill', 'Miliz und Bogenschützen kämpfen 20 % stärker.'], ['Palisaden', 'Alle deine Gebiete verteidigen sich 20 % besser.'], ['Späher', 'Du kennst immer die Taktik des Gegners.'], ['Feldküche', 'Deine Truppen essen 40 % weniger.'], ['Eilmarsch', 'Deine Truppen marschieren 30 % schneller.'], ['Rüstungen', 'Deine Angriffe sind 15 % stärker.'], ['Belagerungskunst', 'Belagerungen dauern einen Tag weniger.'], ['Festungsbau', 'Türme und Burgen wirken 40 % stärker.']]],
  };
  const foCost = n => Math.round(110 * Math.pow(1.85, n)), foTime = n => 1 / 3 + .55 * n;
  const HL = {
    kund: { n: 'Kundschafterin', p: 'Svea', jobs: [['erkunden', 'Umland erkunden', 'Bringt Fundstücke, manchmal etwas Seltenes.', .33], ['spaehen', 'Nachbarn ausspähen', 'Zwei Tage lang kennst du die Taktik jedes Gegners.', .25]] },
    bau: { n: 'Baumeister', p: 'Anton', jobs: [['eile', 'Bau beschleunigen', 'Der längste laufende Bau braucht nur noch halb so lang.', .5], ['damm', 'Damm verstärken', 'Drei Tage lang kann niemand deine Dämme sabotieren.', .5]] },
    haendl: { n: 'Händlerin', p: 'Yasmin', jobs: [['markt', 'Märkte bereisen', 'Einen Tag lang verkaufst du 15 % teurer.', .33], ['auftrag', 'Auftrag suchen', 'Findet einen Käufer, der weit über dem Preis zahlt.', .4]] },
    feld: { n: 'Feldherr', p: 'Konrad', jobs: [['fuehren', 'Truppen führen', 'Einen Tag lang kämpfst du 15 % stärker.', .25], ['drill', 'Rekruten holen', 'Bringt Miliz ohne Kosten.', .5]] },
  };
  const ORT = [
    { k: 'ruine', n: 'Alte Burgruine', d: 'Alle deine Gebiete verteidigen sich 15 % besser.' }, { k: 'kloster', n: 'Kloster', d: 'Deine Forschung läuft 25 % schneller.' },
    { k: 'salz', n: 'Salzmine', d: 'Deine Vorräte verderben im Winter nicht. Bringt 60 Gold am Tag.' }, { k: 'leucht', n: 'Leuchtturm', d: 'Du verkaufst 12 % teurer.' },
    { k: 'stein', n: 'Steinbruch', d: 'Türme, Burgen und Dämme kosten 30 % weniger.' }, { k: 'heil', n: 'Heilquelle', d: 'Ein Drittel deiner Verluste kehrt zurück.' },
    { k: 'zoll', n: 'Zollbrücke', d: 'Bringt 110 Gold am Tag aus Wegezoll.' }, { k: 'schleuse', n: 'Altes Schleusenwerk', d: 'Zählt in der Wertung Wasser wie ein Damm und zeigt kommende Pegel.' },
  ];
  const LAW = {
    tore: { n: 'Offene Tore', d: 'Bis Wochenende müssen alle Dämme offen bleiben.' }, frieden: { n: 'Landfrieden', d: 'Bis Wochenende greift niemand einen anderen an.' },
    markt: { n: 'Marktwoche', d: 'Bis Wochenende verkaufen alle 15 % teurer.' }, bau: { n: 'Gemeinsame Bauhütte', d: 'Bis Wochenende kostet Bauen 20 % weniger.' },
    steuer: { n: 'Wassersteuer', d: 'Wer Dämme hält, zahlt je Damm 80 Gold am Tag an die anderen.' }, acht: { n: 'Ächtung', d: 'Der Führende wird geächtet: Alle kämpfen gegen ihn 20 % stärker.' },
  };
  const GW = { wehr: { n: 'Das Große Wehr', d: 'Ein Bauwerk, das den ganzen Fluss ordnet.' }, messe: { n: 'Die Handelsmesse', d: 'Ein Markt, von dem man noch in hundert Jahren spricht.' } };
  const GWC = { gold: 4000, holz: 1500, werkzeug: 160, brot: 350, tuch: 180, bier: 220, eisen: 140, schmuck: 30 };
  const CITY = [null, { n: 'Dorf', pop: 30 }, { n: 'Großes Dorf', pop: 70, w: 1, t: .25, c: c3(350, 160, 12) }, { n: 'Marktflecken', pop: 130, w: 3, t: .6, c: c3(900, 350, 35, { brot: 60 }) }, { n: 'Stadt', pop: 210, w: 5, t: 1.2, c: c3(2200, 700, 80, { tuch: 80, bier: 60 }) }, { n: 'Residenz', pop: 320, w: 8, t: 2, c: c3(5000, 1300, 160, { tuch: 160, eisen: 80, schmuck: 15 }) }];
  const CHRON = [
    ['Die leeren Häuser', 'Als eure Wagen ins Tal rollen, stehen dort schon Grundmauern. Jemand hat hier gelebt und ist fortgegangen. Auf einem Türsturz steht nur: „Dem Wasser gehört das letzte Wort.“'],
    ['Räuber an der alten Straße', 'Im Wald brennen nachts Feuer. Die Räuber tragen Werkzeug mit einem Zeichen, das niemand kennt: ein Rad mit sieben Speichen.'],
    ['Das Rad mit den sieben Speichen', 'Beim Pflügen kommt ein Siegel zum Vorschein. Sieben Familien haben das Tal einst gemeinsam verwaltet. Fünf Namen sind noch lesbar.'],
    ['Der Weg nach Norden', 'Das Geröll am Pass ist geräumt. Dahinter liegen Dämme, größer als alles, was ihr gebaut habt. Wozu brauchte man so viel gestautes Wasser?'],
    ['Der Sommer, der nicht enden wollte', 'In einem trockenen Brunnen liegt ein Tagebuch. Es beschreibt eine Dürre und einen Streit: Zwei Familien schlossen ihre Tore und öffneten sie nicht mehr.'],
    ['Feuer', 'Nach dem Waldbrand steht ein Turm frei, den niemand kannte. Innen sind Striche in die Wand geritzt, einer für jeden Tag ohne Wasser. Es sind 91.'],
    ['Eisen', 'In den alten Stollen liegen Waffen neben Pflugscharen. Aus dem Streit um Wasser war ein Krieg geworden.'],
    ['Segel am Horizont', 'Der Kapitän des Handelsschiffs kennt das Tal aus Erzählungen seiner Großmutter. Sie war eine von denen, die gegangen sind.'],
    ['Die große Flut', 'Das Tagebuch endet im Herbst: „Heute Nacht brechen wir die Tore. Alle auf einmal.“ Die Flut nahm die Häuser mit. Darum stehen nur noch Grundmauern.'],
    ['Eis', 'Unter dem klaren Eis sieht man die Dächer des alten Dorfes. Wer lange genug hinschaut, erkennt die Straßen.'],
    ['Was bleibt', 'Die sieben Familien wollten ein Werk bauen, das das Wasser für alle ordnet. Die Pläne sind erhalten. Es fehlte nur jemand, der es zu Ende bringt.'],
    ['Das letzte Wort', 'Das Jahr geht zu Ende. Ob das Tal diesmal zusammenhält oder einem Einzigen gehört, schreibt ihr selbst in diese Chronik.'],
  ];
  const WEEK = ['Siedeln, Felder, Sägewerke und Mühlen', 'Forschung, Bäckerei und Hauptleute. Räuber lagern im Tal', 'Fischerei, Schafe und Tuch. Frühlingsmarkt am Wochenende', 'Der Norden ist offen. Der Talrat tritt zusammen, Hauptorte können belagert werden', 'Dammausbau und Saboteure. Der Pegel fällt auf den Tiefststand', 'Bündnisse. Vorsicht, Waldbrandgefahr', 'Erz, Eisen und Belagerungsgerät. Erntefest', 'Die Küste ist offen. Das große Handelsschiff legt an', 'Burgen. Am Ende der Woche droht die Herbstflut', 'Der Fluss friert zu: Truppen kommen überall hinüber', 'Das Große Werk kann begonnen werden', 'Die letzte Woche. Am Ende steht das Winterfest'];
  const NOM = [1, 1, .7, .7, 1.7, 1.7, .7, .7, 2.4, .6, .6, 3], SRC = { 0: 1, 2: .7, 6: .7, 9: .6 };
  const AGG = { J: 1.25, D: .7, M: .8, L: 1.1 }, BR = { J: ['w', 'k', 'h'], D: ['h', 'w', 'k'], M: ['h', 'k', 'w'], L: ['k', 'h', 'w'] };
  const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const R1 = (who, b, n) => S.pl[who].fo[b] >= n; // Forschung vorhanden?
  let S, out = [];
  const emit = (type, d = {}) => out.push({ type, ...d });
  const say = (txt, who = 'P', bad = false, ter) => { S.log.unshift({ t: S.t, txt, who, bad }); S.log.length = Math.min(S.log.length, 90); emit('say', { txt, who, bad, ter }); };
  const deed = txt => { S.deeds.unshift({ t: S.t, txt }); S.deeds.length = Math.min(S.deeds.length, 40); };

  /* ---------- Kalender ---------- */
  const day = () => Math.floor(S.t), week = (t = S.t) => Math.min(12, Math.floor(t / 7) + 1), season = (t = S.t) => Math.min(3, Math.floor(t / 21)), ice = () => S.t >= 63;
  const open = k => (k.w || 1) <= week();
  const night = (t = S.t) => { const h = (t % 1) * 24; return h >= 22 || h < 6; };
  const dayEnd = (t, d) => { let e = t + d; if (night(e)) e = Math.floor(e + .09) + .251; return e; }; // nachts kommt niemand an
  const seaWater = t => { const w = week(t); return w < 4 ? 1.1 : w === 4 ? .78 : w === 5 ? .56 : w === 6 ? .46 : w < 10 ? .95 : .7; };

  /* ---------- Karte ---------- */
  const REG = W.ter.map((t, i) => i < 5 || W.dams.some(d => d.ter.includes(i)) && t.z > -112 ? 0 : t.z < -97 ? 1 : t.t === 'kueste' || t.coast && t.z > 34 ? 2 : 0);
  const shut = i => REG[i] === 1 && S.t < 21 ? 4 : REG[i] === 2 && S.t < 49 ? 8 : 0;
  const ICE = W.ter.map((t, i) => [...new Set(t.pn)].filter(j => j >= 0 && !t.nb.includes(j)));
  const ORTE = (() => { // feste Plätze für besondere Orte und Räuber
    const used = new Set([0, 1, 2, 3, 4]), take = f => { let b = -1, v = -1e9; W.ter.forEach((t, i) => { if (used.has(i)) return; const x = f(t, i); if (x > v) v = x, b = i; }); used.add(b); return b; }, near = (x, z) => t => -Math.hypot(t.x - x, t.z - z), o = {};
    o.leucht = take(t => (t.coast ? 50 : 0) + t.x * .2); o.ruine = take(near(-30, -84)); o.kloster = take(near(4, -62)); o.salz = take(t => (t.t === 'berg' ? 40 : 0) - Math.hypot(t.x - 62, t.z - 8)); o.stein = take(t => (t.t === 'berg' ? 40 : 0) - Math.hypot(t.x + 62, t.z - 14)); o.heil = take(near(34, -20)); o.zoll = take(near(-12, 30)); o.schleuse = take(near(-40, -115)); o.r1 = take(near(26, -55)); o.r2 = take(near(-45, 2)); return o;
  })();
  const ortAt = i => ORT.find(o => ORTE[o.k] === i), hasOrt = (who, k) => S.ter[ORTE[k]].o === who;
  const terAt = (x, z) => { const c = W.lab[Math.floor((z - W.z0) / W.labs)]?.[Math.floor((x - W.x0) / W.labs)]; return !c || c === '.' ? -1 : c.charCodeAt(0) - 48; };
  const cell = (x, z) => W.grid[Math.round(z + 139.5)]?.[Math.round(x + 79.5)] || '0';
  const segAt = (x, z) => { for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 3], [-3, 3], [3, -3], [-3, -3], [4, 0], [-4, 0], [0, 4], [0, -4]]) { const c = W.gseg[Math.round(z + b + 139.5)]?.[Math.round(x + a + 79.5)]; if (c && c !== '.') return parseInt(c, 36); } return -1; };
  const HUBR = [5.5, 4.6];
  function canPlace(i, k, x, z) {
    const b = B[k], T = W.ter[i], ter = S.ter[i]; let near = !b.near, soft = 0, all = 0; if (b.only && T.t !== b.only) return 'Nur auf einem Goldberg';
    for (let a = -b.hx + .3; a <= b.hx; a += .9) for (let c = -b.hz + .3; c <= b.hz; c += .9) { const v = cell(x + a, z + c); all++; if (v === '0') return 'Hier ist kein Platz'; if (v === '4') soft++; if (terAt(x + a, z + c) !== i) return 'Außerhalb des Gebiets'; if (b.near && b.near.includes(v)) near = true; }
    if (soft > all * .34) return 'Hier ist kein Platz'; const r = T.t === 'haupt' ? HUBR : ortAt(i) || i === ORTE.r1 || i === ORTE.r2 ? [3.4, 2.4] : null;
    if (r && ((x - T.x) / (r[0] + b.hx * .75)) ** 2 + ((z - T.z) / (r[1] + b.hz * .75)) ** 2 < 1) return T.t === 'haupt' ? 'Zu nah am Hauptort' : 'Hier steht schon etwas';
    for (const o of ter.b) if (Math.abs(o.x - x) < B[o.k].hx + b.hx - .25 && Math.abs(o.z - z) < B[o.k].hz + b.hz - .1) return 'Hier steht schon etwas';
    if (i < 5 && ter.pal) for (const n of ter.pal) if (palTrifft(KAMPF.geo(i).pal[n], k, x, z)) return 'Hier steht eine Palisade';
    return near ? '' : 'Muss am Wasser stehen';
  }
  const palTrifft = (g, k, x, z) => Math.abs(g.x - x) < B[k].hx + 1.6 && Math.abs(g.z - z) < B[k].hz + 1;
  function spots(i, k) { const T = W.ter[i], L = []; for (let x = T.x - 14; x <= T.x + 14; x++) for (let z = T.z - 13; z <= T.z + 13; z++) if (!canPlace(i, k, x, z)) L.push([x, z]); return L; }
  function bestSpot(i, k, x0, z0) { const T = W.ter[i]; x0 ??= T.x; z0 ??= T.z + (i < 5 ? 5 : 1); let b = null, bd = 1e9; for (const p of spots(i, k)) { const d = Math.hypot(p[0] - x0, (p[1] - z0) * 1.2); if (d < bd) bd = d, b = p; } return b; }
  const edges = who => { const E = W.ter.map((t, i) => shut(i) ? [] : [...t.nb, ...(ice() ? ICE[i] : [])].filter(j => !shut(j))); S.dams.forEach((d, j) => { if (d.o === who && !d.end) { const [a, b] = W.dams[j].ter; if (b !== undefined && !shut(a) && !shut(b)) { E[a].includes(b) || E[a].push(b); E[b].includes(a) || E[b].push(a); } } }); return E; };
  const own = who => S.ter.map((t, i) => t.o === who ? i : -1).filter(i => i >= 0), hub = who => ALL.indexOf(who);
  const frontier = who => { const E = edges(who), s = new Set(); for (const i of own(who)) for (const j of E[i]) if (S.ter[j].o !== who) s.add(j); return [...s]; };
  function path(who, to) {
    const E = edges(who); for (const strict of [1, 0]) { const from = hub(who), prev = { [from]: -1 }, q = [from]; while (q.length) { const i = q.shift(); if (i === to) break; for (const j of E[i]) if (!(j in prev) && (j === to || !strict || S.ter[j].o === who)) { prev[j] = i; q.push(j); } } if (to in prev) { const P = []; for (let i = to; i !== -1; i = prev[i]) P.unshift(i); return P; } } return [from0(who), to];
  }
  const from0 = who => hub(who);
  function line(P) {
    const L = []; for (let n = 0; n < P.length - 1; n++) { const a = P[n], b = P[n + 1], k = Math.min(a, b) + '-' + Math.max(a, b); let r = W.road[k]; if (!r) { const d = W.dams.find(x => x.ter.includes(a) && x.ter.includes(b)), A = W.ter[a], C = W.ter[b]; if (d) { const c = Math.cos(d.ro) * (d.L + 1), s = -Math.sin(d.ro) * (d.L + 1), e = [[d.x - c, d.z - s], [d.x + c, d.z + s]]; if (Math.hypot(e[0][0] - A.x, e[0][1] - A.z) > Math.hypot(e[1][0] - A.x, e[1][1] - A.z)) e.reverse(); r = [[A.x, A.z], ...e, [C.x, C.z]]; } else r = [[A.x, A.z], [C.x, C.z]]; } else if (a > b) r = [...r].reverse(); L.push(...(n ? r.slice(1) : r)); } return L;
  }
  const len = L => { let s = 0; for (let i = 1; i < L.length; i++) s += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return s; };
  // Ein Marsch beginnt im eigenen Nachbargebiet, nicht im Hauptort
  const marschweg = (who, i) => line(path(who, i).slice(-2)), marsch = (L, who, u) => Math.max(.03, durOf(L, who, u) * .5), bootZeit = land => land ? .07 : .045;
  const durOf = (L, who, u) => clamp(len(L) / 220, .05, .5) * (R1(who, 'k', 5) ? .7 : 1) * (u && u.r && UK.every(k => k === 'r' || !u[k]) ? .5 : 1);

  /* ---------- Wasser ---------- */
  const down = s => { const L = []; for (let i = s; i >= 0; i = W.next[i]) L.push(i); return L; }, ORD = [0, 2, 6, 9, 1, 3, 7, 10, 4, 5, 8, 11];
  function flow(dt) {
    const f = Array(12).fill(0), sw = seaWater(S.t); for (const s of ORD) { f[s] += (SRC[s] || 0) * sw; let o = f[s]; S.dams.forEach((d, j) => { if (!d.o || d.end || W.dams[j].up !== s) return; if (d.broke > S.t) o *= 1.2; else if (!d.open) o *= .07; else if (season() === 1) o *= 1 + .12 * (d.l - 1); }); const n = W.next[s]; if (n >= 0) f[n] += o; }
    for (let s = 0; s < 12; s++) { const g = clamp(f[s] / NOM[s] + (S.rain > S.t ? .3 : 0), 0, 1); S.lvl[s] += clamp(g - S.lvl[s], -1.5 * dt, 2.4 * dt); }
  }
  const waterOf = i => { const s = W.ter[i].seg, v = s.length ? Math.max(...s.map(x => S.lvl[x])) : 1, o = S.ter[i].o; return o && R1(o, 'w', 4) ? Math.max(.36, v) : v; };
  const lvlAt = (who, s) => R1(who, 'w', 4) ? Math.max(.36, S.lvl[s]) : S.lvl[s];
  const damHurts = (j, who) => { const D = down(W.dams[j].dn); return own(who).some(i => W.ter[i].seg.length && W.ter[i].seg.every(s => D.includes(s))); };
  function boatRoute(who) {
    let best = null; for (const i of [hub(who), ...own(who)]) for (const s of W.ter[i].seg) { const D = down(s), wet = !ice() && (R1(who, 'w', 6) || D.every(x => S.lvl[x] >= .35)), T = W.ter[i]; let m = 1e9, at = 0; W.seg[s].forEach((p, n) => { const d = Math.hypot(p[0] - T.x, p[1] - T.z); if (d < m) m = d, at = n; }); if (m > 27) continue; const c = D.length + (wet ? 0 : 20) + (i === hub(who) ? 0 : 3) + m * .03; if (!best || c < best.c) best = { c, wet, segs: D, at }; } return best;
  }

  /* ---------- Spieler ---------- */
  const pl = who => S.pl[who], alive = who => !S.pl[who].out;
  const count = (who, k) => own(who).reduce((a, i) => a + S.ter[i].b.reduce((x, b) => x + (b.k === k && b.l ? b.l : 0), 0), 0);
  const num = (who, k) => own(who).reduce((a, i) => a + S.ter[i].b.filter(b => b.k === k && b.l).length, 0);
  const sold = who => .25 * (garr(who) + pl(who).u.m) + UK.reduce((a, k) => a + (k === 'm' ? 0 : pl(who).u[k] * 1.1), 0) + away(who) * .8;
  const wacht = who => Math.max(0, Math.round((own(who).length - 12) * .5)); // so viele Wachen braucht jedes Gebiet eines großen Reichs
  const top = who => Math.max(0, ...own(who).flatMap(i => S.ter[i].b.map(b => b.l)));
  const cap = who => 600 + 300 * count(who, 'speicher');
  const garr = who => own(who).reduce((a, i) => a + S.ter[i].g, 0), sum = u => UK.reduce((a, k) => a + (u[k] || 0), 0), zero = () => Object.fromEntries(UK.map(k => [k, 0]));
  const away = who => S.march.filter(m => m.who === who).reduce((a, m) => a + sum(m.u), 0) + S.siege.filter(x => x.by === who).reduce((a, x) => a + sum(x.u), 0) + (who === 'P' ? (S.heim || []).reduce((a, h) => a + sum(h.u), 0) + (S.kampf && S.kampf.who === 'P' ? S.kampf.boote.reduce((a, b) => a + sum(b.u), 0) : 0) : S.droht && S.droht.who === who ? S.droht.boote.reduce((a, b) => a + sum(b.u), 0) : 0);
  const troopMax = who => 10 + 30 * count(who, 'kaserne'), troops = who => sum(pl(who).u) + garr(who) + away(who);
  const slots = i => TYPE[W.ter[i].t].slots + (i < 5 ? S.pl[ALL[i]].city - 1 : 0);
  const law = k => S.law && S.law.k === k && S.law.until > S.t;
  function cost(k, l = 0, who = 'P') { const f = Math.pow(GROW, l) * Math.min(1.5, .6 + .12 * l + (l ? 0 : .1)) * (law('bau') ? .8 : 1) * (['turm', 'burg'].includes(k) && hasOrt(who, 'stein') ? .7 : 1), o = {}; for (const g in B[k].c) if (B[k].c[g]) o[g] = Math.round(B[k].c[g] * f * (g === 'gold' ? 1 : Math.pow(.88, l))); return o; }
  const scale = (c, f) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.round(v * f)]));
  const damCost = (who, l = 0) => scale(DAMC, Math.pow(2.2, l) * (R1(who, 'w', 3) ? .7 : 1) * (hasOrt(who, 'stein') ? .7 : 1));
  const settleCost = who => ({ gold: 70 + 38 * own(who).length, holz: 25 + 6 * own(who).length });
  const have = (p, k) => k === 'gold' ? p.gold : p.g[k], can = (p, c) => Object.entries(c).every(([k, n]) => have(p, k) >= n);
  const pay = (p, c) => { for (const k in c) if (k === 'gold') p.gold -= c[k]; else p.g[k] -= c[k]; };
  // Computergegner kaufen fehlende Waren auf dem Markt
  const buyIn = (p, c) => { let g = c.gold || 0; for (const k in c) if (k !== 'gold' && k !== 'holz' && k !== 'werkzeug') g += Math.max(0, c[k] - p.g[k]) * GOODS[k].p * 1.2; if (p.gold < g) return false; for (const k in c) if (k !== 'gold' && k !== 'holz' && k !== 'werkzeug') { const n = Math.max(0, c[k] - p.g[k]); p.gold -= n * GOODS[k].p * 1.2; p.g[k] += n; } return can(p, c); };
  const give = (who, k, n) => { const p = pl(who); if (k === 'gold') { p.gold += n; return n; } const x = clamp(n, 0, Math.max(0, cap(who) - p.g[k])); p.g[k] += x; return x; };
  const lf = l => l * (1 + .03 * (l - 1));
  function rate(i, b) {
    const d = B[b.k], o = S.ter[i].o; if (!d.make || !b.l || !o) return 0; const p = pl(o), se = season(); let r = d.out * PROD * lf(b.l) * (TYPE[W.ter[i].t].k[b.k] || 1) * (.85 + .3 * p.zuf);
    if (b.k === 'feld') { r *= [1, 1, 1.5, .3][se] * (R1(o, 'w', 1) ? 1.2 : 1); if (W.ter[i].seg.length) r *= clamp(waterOf(i) / .5, .3, 1); }
    if (b.k === 'fischer') r *= (R1(o, 'w', 7) ? 1.5 : 1) * (se === 3 && !R1(o, 'w', 7) ? .4 : 1); if (b.k === 'schafe' && se === 3) r *= .6; if (b.k === 'hafen' && se === 3) r *= .4;
    if (d.wet) { const s = segAt(b.x, b.z); if (s >= 0 && lvlAt(o, s) < .35) return 0; r *= (R1(o, 'w', 2) ? 1.2 : 1) * (se === 0 ? 1.15 : 1) * (ice() ? .6 : 1); }
    if (d.craft && R1(o, 'h', 4)) r *= 1.15; if (b.k === 'saege' && S.fire > S.t && W.ter[i].t === 'wald') r *= .3; if (S.siege.some(x => x.i === hub(o)) && i < 5) r = 0; return r;
  }
  // Jedes Gebäude zahlt am Tag Steuern, größere mehr, zufriedene Bewohner auch
  const STEUER = 10, hausSteuer = i => STEUER * S.ter[i].b.reduce((a, b) => a + Math.sqrt(b.l), 0) * (.25 + pl(S.ter[i].o).zuf), gebietGold = i => (i < 5 ? 60 + tax(S.ter[i].o) : 14) + hausSteuer(i);
  const tax = who => { const p = pl(who); return CITY[p.city].pop * (.25 + p.zuf) * 1.4 * (R1(who, 'h', 5) ? 1.4 : 1); };
  const needs = who => { const c = pl(who).city, n = CITY[c].pop, o = {}; if (c > 1) o.brot = n / 5; if (c > 2) o.tuch = n / 16; if (c > 3) o.bier = n / 9; if (c > 4) o.schmuck = n / 110; return o; };
  const worth = who => { const p = pl(who); let w = p.gold; for (const k of GK) w += p.g[k] * GOODS[k].p * .8; for (const i of own(who)) { w += W.ter[i].t === 'berg' ? 260 : 180; for (const b of S.ter[i].b) if (b.l) { const c = B[b.k].c, v = (c.gold + c.holz * 3 + c.werkzeug * 14 + (c.eisen || 0) * 17) * .75; w += v * (1 + (b.l > 1 ? 1.5 * GROW * (Math.pow(GROW, b.l - 1) - 1) / (GROW - 1) : 0)); } } S.dams.forEach(d => { if (d.o === who) w += 400 * d.l; }); return Math.round(w + [0, 0, 600, 2200, 5600, 12500][p.city]); };
  const power = (u, v, who, i) => UK.reduce((a, k) => a + (u[k] || 0) * (v ? U[k].v : U[k].a) * (k === 'f' && (ice() || i !== undefined && !W.ter[i].seg.length) ? .25 : 1) * ((k === 'm' || k === 'b') && who && R1(who, 'k', 1) ? 1.2 : 1), 0) * (who && !v && R1(who, 'k', 6) ? 1.15 : 1) * (who && !v ? 1 / (1 + .13 * (pl(who).mud || 0)) : 1) * (who === 'P' && S.deal.fuehren > S.t ? 1.15 + .03 * S.hl.feld.l : 1);
  function defence(i) {
    const t = S.ter[i], o = t.o; if (!o) return { who: null, men: t.mil, p: t.mil * 1.1, wall: 0, tw: 0 }; const tw = t.b.reduce((a, b) => a + (b.k === 'turm' ? b.l : 0), 0), bg = t.b.reduce((a, b) => a + (b.k === 'burg' ? b.l : 0), 0), r = {}; for (const k of UK) r[k] = Math.floor(pl(o).u[k] * (i < 5 ? .8 : .4));
    const wall = (tw * .15 + bg * .35) * (R1(o, 'k', 8) ? 1.4 : 1), u = { ...r, m: r.m + t.g }, base = i < 5 ? 12 + 10 * pl(o).city : 3; let x = (power(u, 1, o, i) + base) * (1 + (R1(o, 'k', 2) ? .2 : 0) + (hasOrt(o, 'ruine') ? .15 : 0)); if (S.ally && [o, S.ally].includes('P') && (o === 'P' || o === S.ally)) x *= 1.12;
    return { who: o, men: Math.round(sum(u)), p: x * (1 + wall), raw: x, wall, tw, bg };
  }
  const beats = (a, b) => a === b ? 0 : ((a + 1) % 3 === b ? 1 : -1);

  /* ---------- Ruhm und Wertungen ---------- */
  const score = {
    reich: { n: 'Reichtum', d: 'Gold, Waren, Gebäude und Stadt', f: worth }, land: { n: 'Land', d: 'Gebiete, besondere Orte zählen doppelt', f: w => own(w).length + ORT.filter(o => hasOrt(w, o.k)).length },
    wasser: { n: 'Wasser', d: 'Dämme, Wasserräder und Ufer', f: w => S.dams.reduce((a, d) => a + (d.o === w && !d.end ? 10 + 4 * d.l : 0), 0) + (hasOrt(w, 'schleuse') ? 14 : 0) + count(w, 'muehle') + count(w, 'brauerei') + count(w, 'hammer') + count(w, 'fischer') + own(w).filter(i => W.ter[i].seg.length).length },
    ansehen: { n: 'Ansehen', d: 'Verträge, Aufgaben, Rat und zufriedene Stadt', f: w => Math.round(pl(w).anh) },
  };
  const PTS = [5, 3, 2, 1, 0], table = k => ALL.map(w => ({ k: w, w: alive(w) ? score[k].f(w) : -1 })).sort((a, b) => b.w - a.w);
  const vassals = who => ALL.filter(k => S.pl[k].lord === who), ruhm = who => pl(who).ruhm + 15 * vassals(who).length;
  const rank = () => ALL.map(k => ({ k, w: ruhm(k), n: own(k).length, v: worth(k) })).sort((a, b) => b.w - a.w || b.v - a.v);
  // Vorschau: so stünde es, wenn die Jahreszeit jetzt endete
  const live = who => Object.keys(score).reduce((a, k) => a + PTS[table(k).findIndex(x => x.k === who)] * (season() === 3 ? 2 : 1), 0);
  const leader = () => ALL.filter(alive).map(k => [k, ruhm(k) + live(k)]).sort((a, b) => b[1] - a[1])[0][0];
  const honor = (who, n) => { pl(who).anh = Math.max(0, pl(who).anh + n); };

  function fresh(o = {}) {
    S = { v: 4, t: o.t0 ?? .3, start: o.t0 ?? .3, final: !!o.final, diff: o.diff || 1.35, ter: W.ter.map((t, i) => ({ o: null, g: 0, b: [], pend: {}, mil: Math.round(rnd(7, 13) + (REG[i] ? 14 : 0)), prot: 0 })), pl: {}, dams: W.dams.map(() => ({ o: null, open: true, end: 0, l: 1, broke: 0 })), lvl: Array(12).fill(1), price: Object.fromEntries(GK.map(k => [k, GOODS[k].p])), boats: [], march: [], siege: [], claim: [], deal: {}, ev: null, evNext: 1.6, evWeek: {}, log: [], deeds: [], quest: 0, heim: [], kampf: null, droht: null, stat: {}, tasks: [], taskDay: -1, wk: 0, sea: 0, goal: {}, rain: 0, fire: 0, fair: 0, nextHit: 5.3, law: null, vote: null, ally: null, kasse: 0, work: {}, hl: {}, auto: null, vac: { used: 0, until: 0 }, over: false, id: 1, res: [] };
    for (const k in HL) S.hl[k] = { x: 0, l: 1, job: null, end: 0 };
    for (const k of ALL) S.pl[k] = { gold: 420, g: Object.fromEntries(GK.map(g => [g, { holz: 150, getreide: 80, mehl: 30, werkzeug: 14 }[g] || 0])), u: { ...zero(), m: k === 'P' ? 0 : 4 }, city: 1, cityEnd: 0, zuf: .6, anh: 5, ruhm: 0, hist: [], fo: { w: 0, h: 0, k: 0 }, fr: null, lord: null, lordT: 0, rel: k === 'P' ? 0 : k === 'J' ? -4 : 8, cool: 0, think: rnd(.1, .4), hit: rnd(5.2, 7), next: 0 };
    ALL.forEach((k, i) => { S.ter[i].o = k; S.ter[i].g = k === 'P' ? 0 : 3; }); S.ter[ORTE.r1].mil = 26; S.ter[ORTE.r2].mil = 32; for (const x of ORT) S.ter[ORTE[x.k]].mil += 8;
    for (const [n, k] of ALL.entries()) for (const b of ['feld', 'saege', 'muehle']) { if (k === 'P' && b === 'muehle') continue; put(n, b); }
    S.ter[0].pend = { getreide: 25, gold: 18, holz: 14 }; S.dams[0].o = 'J'; S.dams[0].t = W.dams[0].ter.find(t => W.ter[1].nb.includes(t)) ?? W.dams[0].ter[0]; S.ter[S.dams[0].t].o = 'J'; S.ter[S.dams[0].t].g = 4; S.pl.J.next = 5; out = []; newTasks(); return S;
  }
  function put(i, k, l = 1) { const p = bestSpot(i, k); if (!p) return null; const b = { id: S.id++, k, l, x: p[0], z: p[1], r: Math.random() < .5 ? 0 : 1 }; S.ter[i].b.push(b); return b; }
  const stat = (k, n = 1) => { S.stat[k] = (S.stat[k] || 0) + n; for (const t of S.tasks) if (t.k === k && !t.ok) { t.n += n; if (t.n >= t.need) { t.ok = 1; emit('hint', { good: 1, txt: 'Tagesaufgabe geschafft. Hol dir die Belohnung im Rathaus.' }); } } };

  /* ---------- Überfälle mit Booten: ein Hauptort plündert den anderen. Das Gefecht selbst steht in kampf.js ---------- */
  const KA = ['m', 's', 'b'], RAUBZEIT = .02;   // so lange (Tage) darf ein begonnenes Gefecht offen bleiben, danach kämpfen die Trupps allein zu Ende
  // Wie viele Flussabschnitte liegen dazwischen? Geschlossene Dämme anderer Häuser sperren den Weg, im Winter geht es über das Eis.
  function flussweg(a, b) {
    const Z = W.ter[b].seg, D = {}, eis = ice(), zu = (x, y) => !eis && S.dams.some((d, j) => d.o && d.o !== ALL[a] && !d.end && !d.open && (W.dams[j].up === x && W.dams[j].dn === y || W.dams[j].up === y && W.dams[j].dn === x)); let L = W.ter[a].seg.slice(); L.forEach(s => { D[s] = 0; });
    while (L.length) { const M = []; for (const s of L) { if (Z.includes(s)) return D[s]; for (let n = 0; n < 12; n++) if (D[n] === undefined && (W.next[s] === n || W.next[n] === s) && !zu(s, n)) { D[n] = D[s] + 1; M.push(n); } } L = M; } return 99;
  }
  const anleger = who => Math.max(0, ...own(who).flatMap(i => S.ter[i].b.filter(b => b.k === 'hafen').map(b => b.l))), reichweite = who => ice() ? 9 : 1 + anleger(who) + (who !== 'P' && week() > 3 ? 1 : 0);
  // Warum geht ein Angriff zu Fuß gerade nicht? Leerer Text heißt: es geht. Die Oberfläche zeigt denselben Grund, bevor man tippt.
  function angriffNein(i, who = 'P', aim = 'raub') {
    const t = S.ter[i], p = pl(who); if (t.o === who) return 'Das Gebiet gehört dir schon.'; if (!frontier(who).includes(i) && !(i < 5 && S.siege.some(x => x.i === i && x.by === who))) return 'Das Gebiet grenzt nicht an deines.'; if (who === 'P' && t.o && i < 5 && aim !== 'belag') return 'Hauptorte überfällst du mit Booten.';
    if (t.o) { if (S.t < 5) return 'In den ersten fünf Tagen gilt Anfängerschutz.'; if (law('frieden')) return 'Der Talrat hat Landfrieden beschlossen.'; if (t.prot > S.t) return 'Das Gebiet steht noch unter Schutz.'; if (who === 'P' && S.ally === t.o) return 'Ihr seid verbündet.'; if (p.lord === t.o) return 'Dein Lehnsherr. Dafür brauchst du einen Aufstand.'; if (pl(t.o).lord === who) return 'Das ist dein Vasall.'; if (who === 'P' && S.vac.until > S.t) return 'Während des Urlaubs ruht dein Heer.'; if (S.siege.some(x => x.i === i)) return 'Dieser Ort wird schon belagert.'; if (aim === 'belag' && S.t < 21) return 'Belagerungen sind ab Woche 4 möglich.'; }
    if (night()) return 'Zwischen 22 und 6 Uhr zieht keine Truppe los.'; if (who === 'P' && S.march.filter(x => x.who === 'P' && !x.back).length >= 2) return 'Zwei deiner Truppen sind schon unterwegs.'; return '';
  }
  // Warum geht ein Überfall gerade nicht? Leerer Text heißt: es geht.
  function raubNein(i, who = 'P') {
    const d = ALL[i]; if (i > 4 || d === who || !alive(d)) return 'Dort gibt es nichts zu holen.'; if (S.t < 5) return 'In den ersten fünf Tagen gilt Anfängerschutz.'; if (law('frieden')) return 'Der Talrat hat Landfrieden beschlossen.'; if (S.vac.until > S.t) return 'Während des Urlaubs ruht dein Heer.';
    if (S.ally && [who, d].includes('P') && [who, d].includes(S.ally)) return 'Ihr seid verbündet.'; if (pl(who).lord === d) return 'Dein Lehnsherr. Dafür brauchst du einen Aufstand.'; if (pl(d).lord === who) return 'Das ist dein Vasall.'; if (S.siege.some(x => x.i === hub(who) || x.i === i)) return 'Solange belagert wird, fährt kein Kriegsboot.';
    const n = flussweg(hub(who), i); if (n > 90) return 'Ein geschlossener Damm sperrt den Fluss.'; if (n > reichweite(who)) return `Zu weit. Dafür brauchst du einen Anleger auf Stufe ${n - 1}.`; if ((S.ter[i].rp || 0) > S.t) return 'Nach dem letzten Überfall sind alle Speicher bewacht.'; return '';
  }
  const kraft = (who, v) => (R1(who, 'k', 1) ? 1.1 : 1) * (v ? (R1(who, 'k', 2) ? 1.15 : 1) * (hasOrt(who, 'ruine') ? 1.15 : 1) : (R1(who, 'k', 6) ? 1.15 : 1) * (who === 'P' && S.deal.fuehren > S.t ? 1.15 : 1));
  const palMax = who => pl(who).city + 1, PALC = { holz: 60 };
  // Was ein Dorf herzugeben hat: je Haus ein Teil der Vorräte
  function schaetze(i) {
    const p = pl(ALL[i]), q = R1(ALL[i], 'h', 6) ? .5 : 1, L = [], W0 = W.ter[i], n = {}; for (const b of S.ter[i].b) { let w = B[b.k].make; if (b.k === 'speicher') w = GK.slice().sort((x, y) => p.g[y] * GOODS[y].p - p.g[x] * GOODS[x].p)[0]; if (!b.l || !w || w === 'gold' || KAMPF.anLand(i, b.x, b.z).x !== b.x) continue; L.push({ k: b.k, w, r: b.k === 'speicher' ? 0 : rate(i, b), m: b.k === 'speicher' ? 60 : 45, x: b.x, z: b.z }); n[w] = (n[w] || 0) + 1; }
    const H = L.map(h => ({ ...h, f: Math.min((40 + 9 * S.t) / GOODS[h.w].p, Math.max(p.g[h.w] * .3 / n[h.w], i && h.r * .8)) * q / h.m })).filter(h => h.f * h.m >= 4); H.push({ k: 'haupt', w: 'gold', m: 90, x: W0.x, z: W0.z + 3.6, f: Math.min(150 + 38 * S.t, Math.max(20, p.gold * .15)) * q / 90 }); return H;
  }
  // Zwei Trupps aus der Reserve und die Bürgerwehr am Rathaus bewachen jeden Hauptort
  function wehr(i) {
    const who = ALL[i], p = pl(who), v = { m: Math.floor(p.u.m + S.ter[i].g), s: Math.floor(p.u.s), b: Math.floor(p.u.b) }, P = posten(i), T = P.map(q => ({ u: { m: 0, s: 0, b: 0 }, x: q.x, z: q.z })); const mx = 4 + 2 * p.city; let n = 0; for (let r = 0; n < mx && r < 40; r++) for (const k of ['s', 'b', 'm']) if (v[k] > 0 && n < mx) { v[k]--; T[n % 2].u[k]++; n++; } return T.filter(t => sum(t.u));
  }
  function posten(i) { const G = KAMPF.geo(i), h = G.h, U = G.ufer; return [0, 1].map(n => { const q = i === 0 && S.wehr && S.wehr[n]; if (q) return { x: q[0], z: q[1] }; const u = U[Math.floor(U.length * (n ? .68 : .32))], k = 6.5 / u.e; return { x: h.x + (u.x - h.x) * k, z: h.z + (u.z - h.z) * k }; }); }
  function lage(art, who, i, boote, neu = 0) {
    const d = ALL[i], t = S.ter[i], c = pl(d).city, T = t.b.filter(b => b.l && (b.k === 'turm' || b.k === 'burg')).map(b => ({ x: b.x, z: b.z, r: b.k === 'burg' ? 9 : 7.5 + .5 * b.l, d: (b.k === 'burg' ? 12 + 4 * b.l : 8 + 3 * b.l) * (R1(d, 'k', 8) ? 1.2 : 1) }));
    return { id: S.id++, art, who, def: d, i, neu, seed: Math.floor(Math.random() * 2147483647), boote, H: schaetze(i), n: 3 + c, v: 5 + 2 * c, V: wehr(i), P: (t.pal || []).slice(), ph: 180 + 30 * c, T, kA: kraft(who, 0), kV: kraft(d, 1), eis: ice(), bis: S.t + RAUBZEIT };
  }
  function abrechnen(A_, log) {
    const R = KAMPF.spiele(A_, log), a = pl(A_.who), d = pl(A_.def), t = S.ter[A_.i], loot = {}; for (const k in R.beute) { const da = Math.floor(have(d, k)), n = A_.i ? R.beute[k] : Math.min(R.beute[k], da), q = Math.min(n, da); if (n < 1) continue; if (k === 'gold') d.gold -= q; else d.g[k] -= q; loot[k] = n; }
    for (const k of KA) { let n = R.totV[k]; if (k === 'm') { const g = Math.max(0, n - d.u.m); t.g = Math.max(0, t.g - g); n -= g; } d.u[k] = Math.max(0, d.u[k] - n); }
    const ich = A_.who === 'P', weg = sum(R.da), wert = Object.entries(loot).reduce((x, [k, n]) => x + n * (k === 'gold' ? 1 : GOODS[k].p), 0), voll = A_.H.reduce((x, h) => x + h.f * h.m * (h.w === 'gold' ? 1 : GOODS[h.w].p), 0), res = { who: A_.who, def: A_.def, i: A_.i, loot, wert: Math.round(wert), voll: Math.round(voll), tot: sum(R.totA), start: sum(R.start), totV: sum(R.totV), da: weg, b: R.buendel };
    t.rp = S.t + (ich ? .5 : .6);
    if (ich) { const n = Math.min(3, flussweg(0, A_.i)); S.heim.push({ id: S.id++, t0: S.t, t: S.t + (12 + 6 * n) / 1440, u: R.da, loot }); d.rel -= 16; S.deal['frieden' + A_.def] = 0; if (d.hit > S.t + 1) d.hit = S.t + rnd(.4, 1); d.rache = 1; if (weg) stat('raub'); say(weg ? (wert > 1 ? `Überfall auf ${NAMES[A_.i]}: Deine Boote bringen Beute heim.` : `Überfall auf ${NAMES[A_.i]}: leider ohne Beute.`) : `Niemand kehrt aus ${NAMES[A_.i]} zurück.`, 'P', !weg); if (weg && wert > 250) deed(`Reiche Beute aus ${NAMES[A_.i]}.`); }
    else { R.da.m = Math.max(0, R.da.m - A_.neu); for (const k of KA) a.u[k] += R.da[k]; for (const k in loot) give(A_.who, k, loot[k]); a.rache = 0; a.rel += 4; if (wert < voll * .12) honor('P', 2); say(wert < voll * .12 ? `Überfall von ${NAME[A_.who]} abgewehrt.` : `${NAME[A_.who]} hat ${NAMES[0]} überfallen und Waren mitgenommen.`, 'P', wert >= voll * .12); }
    S.kampf = null; emit('raubende', { res }); return res;
  }

  /* ---------- Aktionen ---------- */
  const POOR = 'Dafür reichen deine Vorräte nicht.', BUSY = 'Alle Bautrupps haben zu tun, und mehr lässt sich nicht vormerken.';
  const A = {
    collect(i) {
      const t = S.ter[i]; let n = 0, full = false; for (const k in t.pend) { const v = Math.floor(t.pend[k]); if (v < 1) continue; const g = give('P', k, v); if (g < v * .5) full = true; t.pend[k] -= g; n += g; if (g > .5) emit('gain', { good: k, n: Math.round(g), ter: i }); }
      if (n > .5) stat('ernte'); else if (full) emit('hint', { txt: 'Dein Lager ist voll. Verkaufe etwas oder baue einen Speicher.' }); return n;
    },
    build(i, k, x, z, r, who = 'P') {
      const t = S.ter[i], p = pl(who); if (!t) return ''; if (t.o !== who) return 'Das Gebiet gehört dir nicht.'; if (!open(B[k])) return `${B[k].n} gibt es ab Woche ${B[k].w}.`; if (t.b.length >= slots(i)) return 'Alle Bauplätze im Gebiet sind belegt.';
      const e = canPlace(i, k, x, z); if (e) return e + '.'; const c = cost(k, 0, who); if (!can(p, c)) return POOR; if (who === 'P' && !baubar()) return BUSY; const vor = who === 'P' && busy() >= crews(); pay(p, c); t.b.push(vor ? { id: S.id++, k, l: 0, x, z, r, t0: S.t, end: 0, q: S.id++, qc: c } : { id: S.id++, k, l: 0, x, z, r, t0: S.t, end: S.t + BT[0] }); if (who === 'P') { emit('build', { x, z }); if (!vor) stat('bau'); } return '';
    },
    upgrade(i, id, who = 'P') {
      const b = S.ter[i]?.b.find(b => b.id === id), p = pl(who); if (!b || b.end || b.q) return b?.q ? 'Das ist schon vorgemerkt.' : 'Hier wird schon gebaut.'; if (b.l >= MAXL) return 'Höchste Stufe erreicht.'; const c = cost(b.k, b.l, who); if (who !== 'P') buyIn(p, c); if (!can(p, c)) return POOR; if (who === 'P' && !baubar()) return BUSY; const vor = who === 'P' && busy() >= crews();
      pay(p, c); if (vor) { b.q = S.id++; b.qc = c; return ''; } b.t0 = S.t; b.end = S.t + BT[b.l]; if (who === 'P') { emit('build', { x: b.x, z: b.z }); stat('bau'); } return '';
    },
    // Vorgemerkten Bau absagen: Alles Bezahlte kommt zurück
    absagen(i, id) { const t = S.ter[i], b = t?.b.find(b => b.id === id), p = pl('P'); if (!b?.q || t.o !== 'P') return 'Hier ist nichts vorgemerkt.'; for (const k in b.qc) k === 'gold' ? p.gold += b.qc[k] : p.g[k] += b.qc[k]; if (b.l) { delete b.q; delete b.qc; } else t.b = t.b.filter(x => x !== b); return ''; },
    raze(i, id) { const t = S.ter[i], b = t?.b.find(b => b.id === id); if (!b) return; if (b.q) { A.absagen(i, id); if (!b.l) return; } t.b = t.b.filter(x => x !== b); const c = cost(b.k); pl('P').gold += Math.round(c.gold * .3); give('P', 'holz', (c.holz || 0) * .3); emit('build', { x: b.x, z: b.z }); },
    city(who = 'P') { const p = pl(who), n = CITY[p.city + 1]; if (!n) return 'Deine Stadt ist vollendet.'; if (p.cityEnd) return 'Die Stadt wird schon ausgebaut.'; if (!open(n)) return `${n.n} wird ab Woche ${n.w} möglich.`; if (who !== 'P') buyIn(p, n.c); if (!can(p, n.c)) return POOR; pay(p, n.c); p.cityT0 = S.t; p.cityEnd = S.t + n.t; if (who === 'P') { const h = W.ter[0]; emit('build', { x: h.x, z: h.z }); stat('bau'); } return ''; },
    research(b, who = 'P') { const p = pl(who), n = p.fo[b]; if (p.fr) return 'Deine Gelehrten arbeiten schon.'; if (n > 7) return 'Alles erforscht.'; if (week() < 2) return 'Forschung gibt es ab Woche 2.'; if (!count(who, 'schule')) return 'Dafür brauchst du ein Gelehrtenhaus.'; if (p.gold < foCost(n)) return 'Dafür reicht dein Gold nicht.'; p.gold -= foCost(n); p.fr = { b, t0: S.t, end: S.t + foTime(n) / foSpeed(who) }; if (who === 'P') stat('forsch'); return ''; },
    settle(i, who = 'P') {
      const p = pl(who), c = settleCost(who), n = own(who).length; if (!S.ter[i]) return ''; if (shut(i)) return `Dieses Land öffnet sich in Woche ${shut(i)}.`; if (S.ter[i].o || S.claim.some(x => x.i === i)) return 'Das Gebiet ist nicht mehr frei.'; if (raub(i)) return 'Hier lagern Räuber. Du musst sie erst vertreiben.'; if (!frontier(who).includes(i)) return 'Das Gebiet grenzt nicht an deines.'; if (S.claim.some(x => x.who === who)) return 'Deine Siedler sind noch unterwegs.'; if (p.lord) return 'Als Vasall darfst du nicht siedeln.'; if (!can(p, c)) return POOR;
      pay(p, c); S.claim.push({ i, who, t0: S.t, end: S.t + settleTime(who) }); if (who === 'P') emit('claim', { i }); return '';
    },
    recruit(k, n, who = 'P') { const u = U[k], p = pl(who), c = scale(u.c, n); if (!open(u)) return `${u.n} gibt es ab Woche ${u.w}.`; if (troops(who) + n > troopMax(who)) return count(who, 'kaserne') ? 'Deine Kasernen sind voll.' : 'Du brauchst zuerst eine Kaserne.'; if (who !== 'P') buyIn(p, c); if (!can(p, c)) return POOR; pay(p, c); p.u[k] += n; if (who === 'P') { emit('recruit'); stat('rekrut', n); } return ''; },
    garrison(i, n, who = 'P') { const t = S.ter[i], p = pl(who); if (!t || t.o !== who) return ''; n = clamp(n, -t.g, p.u.m); t.g += n; p.u.m -= n; return n ? '' : 'Dafür fehlt dir Miliz in der Reserve.'; },
    attack(i, u, tac, who = 'P', aim = 'raub') {
      const t = S.ter[i], p = pl(who); if (!t) return ''; if (sum(u) < 1) return 'Wähle mindestens einen Mann aus.'; const e = angriffNein(i, who, aim); if (e) return e;
      const L = marschweg(who, i), help = who === 'P' && S.deal.help && S.deal.help !== t.o ? 15 : 0; if (help) S.deal.help = 0; u = { ...zero(), ...u }; for (const k of UK) { u[k] = Math.min(u[k], p.u[k]); p.u[k] -= u[k]; }
      let d = marsch(L, who, u); if (t.o === 'P') d = Math.max(d, .18); const end = t.o ? dayEnd(S.t, d) : S.t + d, o = { id: S.id++, who, i, u, help, tac, aim: i < 5 ? aim : '', L, p: 0, dur: end - S.t, vs: t.o }; o.etac = Math.floor(rnd(3)); const D = defence(i);
      o.hint = who === 'P' ? (R1('P', 'k', 3) || S.deal.spaehen > S.t || count('P', 'turm') && rnd() < .7 ? o.etac : -1) : (R1('P', 'k', 3) || S.deal.spaehen > S.t || D.tw && rnd() < .7 ? tac : -1);
      S.march.push(o); if (who === 'P') { if (t.o) { pl(t.o).rel -= 28; S.deal['frieden' + t.o] = 0; } emit('march', { i }); say(`Deine Truppe zieht nach ${NAMES[i]}.`); } else if (t.o === 'P') { emit('alarm', { id: o.id, i }); say(aim === 'belag' ? `Ich belagere ${NAMES[i]}, bis du aufgibst.` : `Ich hole mir ${NAMES[i]}!`, who, true, i); } return '';
    },
    // Überfall: zwei Boote mit Besatzung landen an Uferstelle l1 und l2. Danach läuft das Gefecht im Browser, kampfende bringt die Befehle.
    raubzug(i, u1, u2, l1, l2) {
      const p = pl('P'), e = raubNein(i); if (e) return e; if (!count('P', 'kaserne')) return 'Dafür brauchst du eine Kaserne.'; if (S.kampf) return 'Ein Gefecht läuft schon.'; if (S.heim.length) return 'Deine Kriegsboote sind noch auf dem Heimweg.';
      const U = KAMPF.geo(i).ufer, Bo = [[u1, l1], [u2, l2]].map(([u, l]) => ({ u: { m: u.m || 0, s: u.s || 0, b: u.b || 0 }, l: clamp(l, 0, U.length - 1) })).filter(b => sum(b.u)); if (!Bo.length) return 'Schick zuerst Krieger auf ein Boot.'; if (Bo.some(b => sum(b.u) > KAMPF.PLATZ)) return `In ein Boot passen ${KAMPF.PLATZ} Krieger.`; for (const k of KA) if (Bo.reduce((a, b) => a + b.u[k], 0) > p.u[k]) return 'So viele Krieger hast du nicht im Dorf.';
      for (const b of Bo) for (const k of KA) p.u[k] -= b.u[k]; S.besatz = [u1, u2].map(u => ({ m: u.m || 0, s: u.s || 0, b: u.b || 0 })); S.kampf = lage('raub', 'P', i, Bo); return '';
    },
    abwehr() { const d = S.droht; if (!d) return 'Gerade greift niemand an.'; if (S.kampf) return 'Ein Gefecht läuft schon.'; S.droht = null; S.kampf = lage('schutz', d.who, 0, d.boote, d.neu); return ''; },
    kampfende(log) { if (!S.kampf) return 'Das Gefecht ist schon entschieden.'; abrechnen(S.kampf, log); return ''; },
    palisade(n) { const t = S.ter[0], p = pl('P'), L = t.pal ??= [], g = KAMPF.geo(0).pal; if (!g[n]) return ''; if (L.includes(n)) { t.pal = L.filter(x => x !== n); give('P', 'holz', PALC.holz / 2); return ''; } if (L.length >= palMax('P')) return pl('P').city < 5 ? 'Für mehr Palisaden muss dein Hauptort wachsen.' : 'Mehr Palisaden passen nicht.'; if (t.b.some(b => palTrifft(g[n], b.k, b.x, b.z))) return 'Hier steht schon etwas.'; if (!can(p, PALC)) return POOR; pay(p, PALC); L.push(n); emit('build', { x: g[n].x, z: g[n].z }); return ''; },
    posten(n, x, z) { if (n !== 0 && n !== 1) return ''; const q = KAMPF.anLand(0, x, z), P = posten(0); S.wehr = P.map((p, m) => m === n ? [q.x, q.z] : [p.x, p.z]); return ''; },
    sally(tac) { const s = S.siege.find(x => x.i === 0), p = pl('P'); if (!s) return ''; if (sum(p.u) < 1) return 'Du hast keine Truppen in Reserve.'; breakSiege(s, { ...p.u }, 'P', tac); return ''; },
    ship(good, n, buy) {
      const p = pl('P'), bt = boats(); n = Math.min(Math.floor(n), bt.cap); if (!open(GOODS[good])) return 'Diese Ware gibt es noch nicht.'; if (S.siege.some(x => x.i === 0)) return 'Dein Hauptort wird belagert. Niemand kommt hinaus.'; if (S.boats.filter(b => b.who === 'P').length >= bt.n) return 'Alle Boote und Karren sind unterwegs.'; if (n < 1) return 'Es ist nichts geladen.'; const r = boatRoute('P'), land = !r || !r.wet;
      if (buy) { const c = kaufpreis(good, n, land); if (p.gold < c) return 'Dafür reicht dein Gold nicht.'; p.gold -= c; S.price[good] /= druck(good, n); } else { if (p.g[good] < n) return 'So viel hast du nicht.'; p.g[good] -= n; stat('handel', n); }
      S.boats.push({ id: S.id++, who: 'P', good, n, buy: !!buy, back: !!buy, p: 0, land, r: r && { segs: r.segs, at: r.at } }); emit('ship', { land }); return '';
    },
    sea(good) { const p = pl('P'), n = Math.min(200, Math.floor(p.g[good])); if (!(S.schiff > S.t)) return 'Das Schiff ist schon weitergesegelt.'; if (S.schiffN <= 0) return 'Der Laderaum ist voll.'; const m = Math.min(n, S.schiffN); if (m < 1) return 'Davon hast du nichts.'; p.g[good] -= m; S.schiffN -= m; const g = Math.round(m * GOODS[good].p * 1.6); p.gold += g; emit('sold', { gold: g }); say(`${m} ${GOODS[good].n} für ${g} Gold an das Handelsschiff verkauft.`); stat('handel', m); return ''; },
    damBuild(j, who = 'P') { const d = S.dams[j], t = W.dams[j].ter.find(i => S.ter[i].o === who), p = pl(who), c = damCost(who); if (d.o) return 'Hier steht schon ein Damm.'; if (t === undefined) return 'Du brauchst ein Gebiet am Ufer.'; if (!can(p, c)) return POOR; pay(p, c); Object.assign(d, { o: who, t, open: true, l: 1, t0: S.t, end: S.t + .35 }); if (who === 'P') emit('build', { x: W.dams[j].x, z: W.dams[j].z }); return ''; },
    damUp(j, who = 'P') { const d = S.dams[j], p = pl(who), c = damCost(who, d.l); if (d.o !== who || d.end || d.up) return ''; if (week() < 5) return 'Dämme lassen sich ab Woche 5 ausbauen.'; if (d.l > 2) return 'Höchste Stufe erreicht.'; if (!can(p, c)) return POOR; pay(p, c); d.up = S.t + .5 * d.l; if (who === 'P') stat('bau'); return ''; },
    gate(j, open, who = 'P') { const d = S.dams[j]; if (d.o !== who || d.end || d.open === open) return ''; if (!open && law('tore')) return 'Der Talrat verlangt offene Tore.'; if (!open && ice()) return 'Die Tore sind festgefroren.'; d.open = open; emit('gate', { j, open }); if (who === 'P') { const hit = AI.filter(k => damHurts(j, k)); if (!open) hit.forEach(k => { pl(k).rel -= 14; }); say(open ? 'Du öffnest die Tore.' : `Du schließt die Tore.${hit.length ? ` Das trifft ${hit.map(k => NAME[k]).join(' und ')}.` : ''}`); } return ''; },
    sabot(j, how) { const d = S.dams[j], p = pl('P'), o = d.o; if (week() < 5) return 'Saboteure gibt es ab Woche 5.'; if (!o || o === 'P' || d.end) return ''; if (p.gold < 150) return 'Saboteure kosten 150 Gold.'; if (d.sab > S.t) return 'Der Damm wird nach dem letzten Versuch scharf bewacht.'; p.gold -= 150; d.sab = S.t + 1.5; if (rnd() < .62) { pl(o).rel -= 8; if (how === 'bruch') crack(j, 'P'); else { d.open = !d.open; d.lock = S.t + 1; emit('gate', { j, open: d.open }); say(`Deine Saboteure haben die Tore von ${NAME[o]} ${d.open ? 'geöffnet' : 'geschlossen'}.`); } } else { pl(o).rel -= 30; honor('P', -3); say('Ich habe deine Leute erwischt. Das wirst du bereuen.', o, true); } return ''; },
    defend(id, tac) { const m = S.march.find(x => x.id === id); if (m) m.dtac = tac; },
    deal(who, id) { const d = deals(who).find(x => x.id === id); return !d || d.no ? d?.no || '' : d.go() || ''; },
    choose(i) { const e = S.ev, o = e && EV[e.k].opt(e)[i]; if (!o || o.no) return typeof o?.no === 'string' ? o.no : 'Das geht gerade nicht.'; S.ev = null; o.go(e); return ''; },
    job(h, j) { const x = S.hl[h]; if (week() < 2) return 'Hauptleute kommen in Woche 2.'; if (x.job) return `${HL[h].p} ist unterwegs.`; const q = HL[h].jobs[j]; if (q[0] === 'eile' && !longest()) return 'Gerade wird nichts gebaut.'; x.job = j; x.t0 = S.t; x.end = S.t + q[3]; stat('haupt'); return ''; },
    vote(v) { if (!S.vote) return ''; S.vote.v.P = v; return ''; },
    lobby(k) { const p = pl('P'), v = S.vote; if (!v || v.v.P === undefined) return 'Entscheide dich zuerst selbst.'; if (v.v[k] === v.v.P) return ''; if (v.lob?.[k]) return `${NAME[k]} lässt sich nicht mehr umstimmen.`; if (p.gold < 90) return 'Eine Stimme kostet 90 Gold.'; (v.lob ??= {})[k] = 1; if (rnd() < .5 + pl(k).rel / 100) { p.gold -= 90; pl(k).gold += 90; v.v[k] = v.v.P; say('Gut, meine Stimme hast du.', k); } else say('Meine Stimme ist nicht käuflich.', k, true); return ''; },
    bund(k) { const p = pl('P'), o = pl(k); if (week() < 6) return 'Bündnisse sind ab Woche 6 möglich.'; if (S.ally) return 'Du bist schon verbündet.'; if (p.lord || o.lord || o.out) return 'Das geht gerade nicht.'; if (o.cool > S.t) return `${NAME[k]} will gerade nicht reden.`; if (rnd() < .25 + o.rel / 55) { S.ally = k; S.kasse = 0; o.rel = Math.max(o.rel, 35); honor('P', 4); say('Gemeinsam sind wir stärker. Auf unser Bündnis!', k); deed(`Bündnis mit ${NAME[k]} geschlossen.`); } else { o.cool = S.t + 1; say('Dafür kennen wir uns noch nicht gut genug.', k, true); } return ''; },
    bruch() { const k = S.ally; if (!k) return; S.ally = null; S.kasse = 0; pl(k).rel = -40; honor('P', -10); say('Das vergesse ich dir nie.', k, true); deed(`Bündnis mit ${NAME[k]} gebrochen.`); },
    kasse(n) { const p = pl('P'); if (!S.ally) return ''; if (p.gold < n) return 'Dafür reicht dein Gold nicht.'; p.gold -= n; S.kasse += n * 2; pl(S.ally).gold -= Math.min(n, pl(S.ally).gold); pl(S.ally).rel += 3; return ''; },
    kauf(v) { const c = { soeld: 400, bau: 300 }[v]; if (!S.ally || S.kasse < c) return 'In der Kasse ist zu wenig Gold.'; if (v === 'bau' && !S.deal) return ''; S.kasse -= c; if (v === 'soeld') { pl('P').u.s += 12; say('Zwölf Söldner aus der gemeinsamen Kasse sind da.'); } else { for (const g of ['holz', 'werkzeug', 'brot', 'tuch', 'bier', 'eisen']) if (open(GOODS[g])) give('P', g, 300 / GOODS[g].p / 4); say(`${NAME[S.ally]} schickt Waren für deine Vorhaben.`); } return ''; },
    work(k) { if (week() < 11) return 'Das Große Werk beginnt in Woche 11.'; if (S.work.P) return ''; const p = pl('P'); if (p.lord) return 'Als Vasall darfst du kein Großes Werk bauen.'; S.work.P = newWork('P', k); deed(`Du beginnst: ${GW[k].n}.`); return ''; },
    deliver() { const w = S.work.P, p = pl('P'); if (!w || w.done) return ''; let n = 0; for (const k in GWC) { const x = Math.min(GWC[k] - w.in[k], Math.floor(have(p, k) * (k === 'gold' ? .9 : 1))); if (x > 0) { w.in[k] += x; n += x; if (k === 'gold') p.gold -= x; else p.g[k] -= x; } } if (!n) return 'Du hast nichts, was noch gebraucht wird.'; emit('build', { x: w.x, z: w.z }); return ''; },
    rise() { const p = pl('P'); if (!p.lord) return ''; if (S.t - p.lordT < 4) return 'Dafür ist es noch zu früh. Sammle erst Kräfte.'; if (p.riseT > S.t) return 'Nach dem letzten Versuch müssen deine Leute erst Mut fassen.'; return rise('P') ? '' : 'Der Aufstand ist gescheitert.'; },
    urlaub(n) { if (n > 10 - S.vac.used) return 'So viele Urlaubstage hast du nicht mehr.'; if (S.march.some(m => m.who === 'P' || S.ter[m.i].o === 'P') || S.siege.some(x => x.i === 0 || x.by === 'P')) return 'Solange gekämpft wird, geht das nicht.'; S.vac.used += n; S.vac.until = S.t + n; return ''; },
    crew() { const c = crewC(), p = pl('P'); if (!c) return 'Mehr als vier Bautrupps gibt es nicht.'; if (week() < 2) return 'Ab Woche 2 möglich.'; if (p.gold < c) return 'Dafür reicht dein Gold nicht.'; p.gold -= c; S.crew = crews() + 1; return ''; },
    task(i) { const t = S.tasks[i]; if (!t?.ok) return ''; const g = 60 + 20 * week(); pl('P').gold += g; honor('P', .7); emit('gain', { good: 'gold', n: g }); S.tasks.splice(i, 1); stat('aufgabe'); return ''; },
    auto(good, keep) { S.auto = good ? { good, keep } : null; },
  };
  const foSpeed = who => (1 + .03 * count(who, 'schule')) * (hasOrt(who, 'kloster') ? 1.25 : 1) * .97, settleTime = who => Math.min(.33, .01 * Math.pow(1.75, own(who).length - 1));
  const raub = i => (i === ORTE.r1 || i === ORTE.r2) && !S.ter[i].o && !S.ter[i].frei && S.t >= 7;
  const longest = () => { let b = null; for (const i of own('P')) for (const x of S.ter[i].b) if (x.end && (!b || x.end > b.end)) b = x; return b; };
  const busy = () => own('P').reduce((a, i) => a + S.ter[i].b.filter(b => b.end).length, 0) + S.dams.filter(d => d.o === 'P' && (d.end || d.up)).length;
  const queue = () => own('P').flatMap(i => S.ter[i].b.filter(b => b.q)).sort((a, b) => a.q - b.q), beginn = b => { if (own('P').some(i => S.ter[i].b.includes(b))) stat('bau'); b.t0 = S.t; b.end = S.t + BT[b.l]; delete b.q; delete b.qc; };
  // Ist kein Trupp frei, lässt sich je Trupp ein Bau vormerken
  const baubar = () => busy() < crews() || queue().length < crews();
  // So weit fällt der Preis nach einem Verkauf. Beim Einkauf steigt er genauso, und Einkaufen kostet immer mehr, als der Weiterverkauf bringt.
  const druck = (g, n) => Math.pow(.9965, n * GOODS[g].p / 5), kaufpreis = (g, n, land) => Math.round(n * S.price[g] * (1 + 1 / druck(g, n)) / 2 * Math.max(land ? 1.4 : 1.25, 1.1 * sellF('P', land)));
  const crews = () => S.crew || 2, crewC = () => crews() > 3 ? 0 : crews() > 2 ? 14000 : 3000;
  const boats = () => ({ n: 2 + num('P', 'hafen'), cap: Math.round((150 + 30 * count('P', 'hafen')) * (R1('P', 'h', 2) ? 1.5 : 1)) });
  const sellF = (who, land) => (1 + (R1(who, 'h', 1) ? .08 : 0) + (R1(who, 'h', 8) ? .15 : 0) + (hasOrt(who, 'leucht') ? .12 : 0) + (law('markt') ? .15 : 0) + (S.fair > S.t ? .3 : 0) + (who === 'P' && S.deal.markt > S.t ? .15 : 0)) * (land && !(ice() && R1(who, 'h', 7)) ? .85 : 1);
  function crack(j, by) { const d = S.dams[j]; d.broke = S.t + 2; d.open = true; const D = down(W.dams[j].dn); S.ter.forEach((t, i) => { if (t.o && W.ter[i].seg.some(s => D.includes(s))) { t.pend.getreide = 0; if (t.o !== 'P') pl(t.o).g.getreide *= .6; } }); emit('gate', { j, open: true }); emit('flut', { j }); say(`Der Damm bei ${NAMES[W.dams[j].ter[0]]} ist gebrochen. Die Felder darunter stehen unter Wasser.`, by || 'P', true); }
  function newWork(who, k) { const L = own(who); let s = null; B.werk ??= { hx: 4.3, hz: 3, c: {}, n: 'Großes Werk' }; for (const i of L) { const p = bestSpot(i, 'werk'); if (p) { s = [...p, i]; break; } } s ??= [W.ter[hub(who)].x + 9, W.ter[hub(who)].z + 6, hub(who)]; return { k, x: s[0], z: s[1], i: s[2], t0: S.t, in: Object.fromEntries(Object.keys(GWC).map(g => [g, 0])), done: 0 }; }
  const workP = w => { let a = 0, b = 0; for (const k in GWC) { const v = k === 'gold' ? 1 : GOODS[k].p; a += w.in[k] * v; b += GWC[k] * v; } return Math.min(a / b, (S.t - w.t0) / 5); };

  /* ---------- Verträge ---------- */
  function deals(k) {
    const o = pl(k), p = pl('P'), L = [], wait = o.out ? `${NAME[k]} ist ausgeschieden.` : o.cool > S.t ? `${NAME[k]} will gerade nicht reden.` : '', poor = n => p.gold < n ? 'Dir fehlt Gold.' : '', f = 1 + week() * .18, G = n => Math.round(n * f / 5) * 5;
    const no = t => { o.cool = S.t + .5; o.rel -= 4; say(t, k, true); }, yes = base => rnd() < base + o.rel / 110, dj = S.dams.findIndex((d, j) => d.o === k && !d.end && damHurts(j, 'P')), run = S.deal['wasser' + k] > S.t ? 'Der Vertrag läuft noch.' : '';
    if (dj >= 0 && !ice()) {
      const ok = days => { S.deal['wasser' + k] = S.t + days; S.deal['brk' + k] = rnd() < .28 ? S.t + days * rnd(.35, .8) : 0; o.rel += 8; honor('P', 1); A.gate(dj, true, k); }, a = G(60), b = G(130);
      L.push({ id: 'mehl', n: 'Mehl gegen Wasser', d: 'Die Tore bleiben 5 Tage offen.', c: a + ' Mehl', no: run || wait || (p.g.mehl < a ? 'Dir fehlt Mehl.' : ''), go() { if (yes(.62)) { p.g.mehl -= a; o.g.mehl += a; ok(5); say('Abgemacht. Das Wasser fließt fünf Tage.', k); } else no('Dein Mehl kannst du behalten.'); } });
      L.push({ id: 'gold', n: 'Gold gegen Wasser', d: 'Teurer, klappt aber fast immer. Gilt 5 Tage.', c: b + ' Gold', no: run || wait || poor(b), go() { if (yes(.92)) { p.gold -= b; o.gold += b; ok(5); say('Gold nehme ich immer. Tore auf!', k); } else no('Heute nicht.'); } });
    }
    const fr = G(90); L.push({ id: 'frieden', n: 'Friedenspakt', d: `${NAME[k]} greift dich 7 Tage nicht an.`, c: fr + ' Gold', no: S.ally === k ? 'Ihr seid verbündet.' : S.deal['frieden' + k] > S.t ? `Gilt noch ${Math.ceil(S.deal['frieden' + k] - S.t)} Tage.` : wait || poor(fr), go() { if (!yes(.85)) return no('Frieden? Nicht mit dir.'); p.gold -= fr; o.gold += fr; S.deal['frieden' + k] = S.t + 7; o.rel += 10; honor('P', 1); say('Sieben Tage Frieden. Mein Wort darauf.', k); } });
    const hi = G(110); L.push({ id: 'hilfe', n: 'Waffenhilfe', d: S.siege.some(x => x.i === 0) ? 'Kommt sofort und hilft, die Belagerung zu brechen.' : '15 Söldner begleiten deinen nächsten Angriff auf jemand anderen.', c: hi + ' Gold', no: S.deal.help ? 'Die Söldner stehen bereit.' : wait || poor(hi), go() { if (!yes(.7)) return no('Such dir andere Freunde.'); p.gold -= hi; o.gold += hi; o.rel += 5; const s = S.siege.find(x => x.i === 0 && x.by !== k); if (s) { say('Haltet durch, wir kommen!', k); breakSiege(s, { ...pl('P').u, s: pl('P').u.s + 15 }, 'P', Math.floor(rnd(3)), 15); } else { S.deal.help = k; say('Meine Leute warten auf dein Zeichen.', k); } } });
    const land = frontier('P').filter(i => S.ter[i].o === k && i > 4).sort((a, b) => S.ter[a].b.length - S.ter[b].b.length)[0];
    if (land !== undefined && !p.lord) { const c = G(320 + 160 * S.ter[land].b.reduce((a, b) => a + b.l, 0)); L.push({ id: 'land', n: `${NAMES[land]} kaufen`, d: `${TYPE[W.ter[land].t].n} an deiner Grenze, ${S.ter[land].b.length || 'keine'} Gebäude.`, c: c + ' Gold', no: wait || poor(c), go() { if (own(k).length < 4 || !yes(.45)) return no('Mein Land ist nicht zu verkaufen.'); p.gold -= c; o.gold += c; take(land, 'P', 0); say(`${NAMES[land]} gehört jetzt dir.`, k); } }); }
    const ge = G(60); L.push({ id: 'geschenk', n: 'Geschenk schicken', d: 'Verbessert eure Beziehung und dein Ansehen.', c: ge + ' Gold', no: wait && o.out ? wait : S.deal['gesch' + k] > S.t ? 'Heute schon beschenkt.' : poor(ge), go() { p.gold -= ge; o.gold += ge; o.rel = Math.min(70, o.rel + 14); o.cool = 0; S.deal['gesch' + k] = S.t + 1; honor('P', 1); stat('geschenk'); say('Das ist sehr großzügig.', k); } });
    return L;
  }

  /* ---------- Ereignisse ---------- */
  const gold = () => 60 + 35 * week();
  const EV = {
    handler: { who: 'P', ok: () => pl('P').g.werkzeug > 12, mk: () => ({ n: 10 + 4 * count('P', 'schmiede') }), t: 'Ein Händler sucht Werkzeug', d: e => `Er zahlt ${e.n * 21} Gold für ${e.n} Werkzeug. Das ist weit über dem Marktpreis.`, opt: e => [{ n: 'Verkaufen', d: `${e.n} Werkzeug`, no: pl('P').g.werkzeug < e.n, go() { pl('P').g.werkzeug -= e.n; pl('P').gold += e.n * 21; emit('gain', { good: 'gold', n: e.n * 21 }); } }, { n: 'Ablehnen', go() { } }] },
    regen: { who: 'P', ok: () => season() < 3, mk: () => ({}), t: 'Dunkle Wolken ziehen auf', d: () => 'Bald regnet es im ganzen Tal. Mit Gräben leitet ihr das Wasser auf eure Felder.', opt: () => [{ n: 'Gräben ziehen', d: '60 Holz', no: pl('P').g.holz < 60, go() { pl('P').g.holz -= 60; S.rain = S.t + 2; for (const i of own('P')) for (const b of S.ter[i].b) if (b.k === 'feld' && b.l) S.ter[i].pend.getreide = (S.ter[i].pend.getreide || 0) + 50 * b.l; say('Die Felder stehen prächtig.'); emit('rain'); } }, { n: 'Abwarten', d: 'nur mehr Wasser', go() { S.rain = S.t + 1; emit('rain'); } }] },
    bitte: { who: 'M', ok: () => AI.some(alive), mk: () => ({ w: pick(AI.filter(alive)), g: pick(['holz', 'getreide', 'mehl']), n: 40 + 15 * week() }), t: e => `${NAME[e.w]} bittet um ${GOODS[e.g].n}`, d: e => `Meine Vorräte sind leer. Hilf mir mit ${e.n} ${GOODS[e.g].n}, dann vergesse ich dir das nicht.`, opt: e => [{ n: 'Helfen', d: `${e.n} ${GOODS[e.g].n}`, no: pl('P').g[e.g] < e.n, go() { pl('P').g[e.g] -= e.n; pl(e.w).rel += 22; honor('P', 3); say('Danke. Auf dich ist Verlass.', e.w); } }, { n: 'Ablehnen', go() { pl(e.w).rel -= 8; say('Das merke ich mir.', e.w, true); } }] },
    siedler: { who: 'P', ok: () => !pl('P').lord && frontier('P').some(i => !S.ter[i].o && !raub(i)), mk: () => ({ i: pick(frontier('P').filter(i => !S.ter[i].o && !raub(i))), n: 60 + 20 * own('P').length }), t: 'Siedler suchen eine Heimat', d: e => `Sie wollen nach ${NAMES[e.i]} ziehen und sich dir anschließen. Dafür brauchen sie Verpflegung.`, opt: e => [{ n: 'Aufnehmen', d: `${e.n} Getreide`, no: pl('P').g.getreide < e.n || !!S.ter[e.i].o, go() { pl('P').g.getreide -= e.n; if (!S.ter[e.i].o) { take(e.i, 'P', 0); say(`${NAMES[e.i]} gehört jetzt dir.`); } } }, { n: 'Wegschicken', go() { } }] },
    streit: { who: 'P', ok: () => pl('P').city > 1, mk: () => ({ g: gold() }), t: 'Streit in deiner Stadt', d: e => `Bäcker und Müller beschuldigen sich gegenseitig, das Maß zu fälschen. Beide wollen dein Urteil.`, opt: e => [{ n: 'Entschädigen', d: `${e.g} Gold`, no: pl('P').gold < e.g, go() { pl('P').gold -= e.g; honor('P', 4); say('Die Stadt lobt dein Urteil.'); } }, { n: 'Strafe verhängen', d: `+ ${e.g} Gold`, go() { pl('P').gold += e.g; honor('P', -3); pl('P').zuf = Math.max(0, pl('P').zuf - .15); say('Das Urteil gilt als hart.', 'P', true); } }] },
    auftrag: { who: 'P', ok: () => 0, mk: () => ({}), t: 'Yasmin hat einen Käufer gefunden', d: e => `Er nimmt ${e.n} ${GOODS[e.g].n} und zahlt ${e.s} Gold, das Doppelte des üblichen Preises.`, opt: e => [{ n: 'Liefern', d: `${e.n} ${GOODS[e.g].n}`, no: pl('P').g[e.g] < e.n, go() { pl('P').g[e.g] -= e.n; pl('P').gold += e.s; honor('P', 1); emit('gain', { good: 'gold', n: e.s }); stat('handel', e.n); } }, { n: 'Ablehnen', go() { } }] },
    brand: { who: 'P', ok: () => 0, mk: () => ({ g: gold() }), t: 'Waldbrand!', d: () => 'Nach Wochen ohne Regen brennen die Wälder. Löschtrupps könnten deine Sägewerke retten.', opt: e => [{ n: 'Löschen', d: `${e.g} Gold`, no: pl('P').gold < e.g, go() { pl('P').gold -= e.g; honor('P', 3); S.fire = S.t + .5; say('Das Feuer ist gelöscht. Die Nachbarn danken dir.'); } }, { n: 'Brennen lassen', d: 'Sägewerke im Wald stehen 4 Tage still', go() { S.fire = S.t + 4; say('Der Wald brennt. Das Sägewerk steht still.', 'P', true); } }] },
    ernte: { who: 'P', ok: () => 0, mk: () => ({ n: 80 + 20 * pl('P').city }), t: 'Erntefest', d: () => 'Das ganze Tal feiert. Wer das größte Fest gibt, über den redet man noch im Winter.', opt: e => [{ n: 'Großes Fest', d: `${e.n} Brot`, no: pl('P').g.brot < e.n, go() { pl('P').g.brot -= e.n; honor('P', 10); pl('P').zuf = 1; S.deal.fest = S.t + 2; emit('fest'); say('Was für ein Fest! Zwei Tage lang arbeiten alle schneller.'); } }, { n: 'Kleine Feier', d: 'kostet nichts', go() { honor('P', 2); emit('fest'); } }] },
    flut: { who: 'P', ok: () => 0, mk: () => ({}), t: 'Die Herbstflut kommt', d: () => 'Es regnet seit Tagen. Geschlossene Dämme können brechen, und Felder am Ufer laufen voll.', opt: () => [{ n: 'Sandsäcke', d: '150 Holz', no: pl('P').g.holz < 150, go() { pl('P').g.holz -= 150; S.deal.sand = 1; flood(); } }, { n: 'Auf Glück hoffen', go() { flood(); } }] },
  };
  function flood() { S.rain = S.t + 2; emit('rain'); S.dams.forEach((d, j) => { if (d.o && !d.end && !d.open && rnd() < .7 - .2 * d.l) crack(j); }); for (const i of own('P')) if (W.ter[i].seg.length && !S.deal.sand) S.ter[i].pend.getreide = 0; say(S.deal.sand ? 'Die Sandsäcke haben gehalten.' : 'Das Wasser hat Getreide am Ufer mitgenommen.', 'P', !S.deal.sand); S.deal.sand = 0; }

  /* ---------- Besitz und Kampf ---------- */
  function take(i, who, g) { const t = S.ter[i]; t.o = who; t.g = g; t.pend = {}; S.claim = S.claim.filter(c => c.i !== i); S.dams.forEach(d => { if (d.o && d.t === i) { if (who) { d.o = who; } else { d.o = null; d.open = true; } } }); for (const k of ALL) if (S.work[k] && S.work[k].i === i && k !== who && !S.work[k].done) { delete S.work[k]; say(`Das Große Werk von ${NAME[k]} ist verloren.`, 'P', k === 'P'); } emit('own', { i, who }); if (who === 'P' && ortAt(i)) { say(`${ortAt(i).n}: ${ortAt(i).d}`); deed(`${ortAt(i).n} gewonnen.`); } }
  const lose = (u, la, who) => { const heal = who && hasOrt(who, 'heil') ? .67 : 1; let n = 0; for (const k of UK) { const x = Math.round(u[k] * la * heal); u[k] -= x; n += x; } return n; };
  function resolve(m) {
    const t = S.ter[m.i], D = defence(m.i); if (t.o === m.who || t.prot > S.t && t.o) { m.back = true; m.p = 0; m.dur = Math.max(.05, m.dur); return; }
    const dt = t.o === 'P' ? (m.dtac ?? 2) : m.etac, b = beats(m.tac, dt), f = x => x > 0 ? 1.35 : x < 0 ? .76 : 1, men = [sum(m.u) + m.help, D.men], ger = Math.min(1, (m.u.g || 0) * .2);
    const pa = power({ ...m.u, s: m.u.s + m.help }, 0, m.who, m.i) * f(b) * rnd(.93, 1.07) * (law('acht') && t.o === S.law.who ? 1.2 : 1), pd = Math.max(.5, (t.o ? D.raw * (1 + D.wall * (1 - ger)) : D.p) * f(-b) * rnd(.93, 1.07)), win = pa > pd, r = clamp(win ? pd / pa : pa / pd, 0, 1), la = win ? .08 + .3 * r : .45 + .2 * r, def = t.o;
    const res = { i: m.i, who: m.who, def, at: m.tac, dt, pa, pd, win, men, lost: [lose(m.u, la, m.who), 0], loot: {}, dam: S.dams.some(d => d.o === def && def && d.t === m.i), aim: m.aim };
    if (def) { const o = pl(def), k = win ? .3 : .1 + .12 * r, q = { ...o.u }; for (const z of UK) q[z] = Math.round(q[z] * (m.i < 5 ? .8 : .4)); const before = sum(q), n = lose(q, k * 1.6, def); for (const z of UK) o.u[z] -= Math.round(o.u[z] * (m.i < 5 ? .8 : .4)) - q[z]; const g = win && m.i > 4 ? t.g : Math.round(t.g * (win ? .6 : .35 * r)); t.g -= g; res.lost[1] = Math.min(men[1], n + g); } else res.lost[1] = win ? t.mil : Math.round(t.mil * .5 * r);
    if (!def && !win) t.mil = Math.max(3, t.mil - res.lost[1]);
    if (win && m.i < 5 && m.aim === 'belag') { const d = Math.max(1, 3 - (R1(m.who, 'k', 7) ? 1 : 0) - (m.u.g >= 3 ? 1 : 0)); S.siege.push({ i: m.i, by: m.who, u: { ...m.u }, t0: S.t, end: dayEnd(S.t, d) }); m.done = true; res.siege = d; emit('own', { i: m.i }); say(`${NAME[m.who]} ${m.who === 'P' ? 'belagerst' : 'belagert'} ${NAMES[m.i]}. ${def === 'P' ? 'Du hast' : 'Es bleiben'} etwa ${d} ${d > 1 ? 'Tage' : 'Tag'}.`, 'P', def === 'P'); }
    else if (win && m.i < 5) { const o = pl(def), q = (R1(def, 'h', 6) ? .09 : .18), gd = Math.round(o.gold * q); o.gold -= gd; m.loot = gd ? { gold: gd } : {}; for (const k of GK) { const n = Math.round(o.g[k] * q); if (n) { o.g[k] -= n; m.loot[k] = n; } } res.loot = m.loot; res.hub = true; t.prot = S.t + 3; const w = S.work[def]; if (w && !w.done) for (const k in w.in) w.in[k] = Math.round(w.in[k] * .85); }
    else if (win) { const stay = Math.min(m.u.m, Math.max(2, Math.round(m.u.m * .35))); m.u.m -= stay; if (raub(m.i)) { t.frei = 1; res.loot = { gold: 250, werkzeug: 15, holz: 80 }; m.loot = { ...res.loot }; honor(m.who, 8); if (m.who === 'P') deed(`Das Räuberlager in ${NAMES[m.i]} ist zerschlagen.`); } if (t.b.length > 1 && rnd() < .4) { const k = pick(t.b); k.l > 1 ? k.l-- : t.b = t.b.filter(z => z !== k); res.burn = B[k.k].n; } t.b.forEach(z => { if (!z.l) z.l = 1; z.end = 0; }); take(m.i, m.who, stay); t.prot = S.t + 2; res.got = true; }
    else t.prot = S.t + 1;
    if (def && win) pl(m.who).mud = (pl(m.who).mud || 0) + 1; const mine = m.who === 'P', mineD = def === 'P'; if (mine && win) stat('sieg'); if (mineD) S.nextHit = S.t + Math.max(.4, 3 - Math.max(0, own('P').length - 8) * .18);
    if (mine || mineD) { const good = mine ? win : !win; if (!res.siege) say(mine ? (win ? `Sieg in ${NAMES[m.i]}!` : `Dein Angriff auf ${NAMES[m.i]} ist gescheitert.`) : (win ? `${NAMES[m.i]} ist ${m.i < 5 ? 'geplündert' : 'verloren'}.` : `${NAMES[m.i]} hat standgehalten.`), 'P', !good); emit('battle', { res }); } else if (win && def && m.i > 4) say(`${NAMES[m.i]} gehört jetzt mir statt ${NAME[def]}.`, m.who);
    if (m.done) return; if (sum(m.u) > 0) { m.back = true; m.p = 0; m.help = 0; m.dur = marsch(m.L, m.who, m.u); } else m.done = true;
  }
  function breakSiege(s, u, who, tac, help = 0) {
    const a = power(u, 0, who, s.i) * rnd(.95, 1.05) * 1.1, d = power(s.u, 1, s.by, s.i) * rnd(.95, 1.05), et = Math.floor(rnd(3)), b = beats(tac, et), f = x => x > 0 ? 1.35 : x < 0 ? .76 : 1, win = a * f(b) > d * f(-b), r = clamp(win ? d / a : a / d, 0, 1), men = [Math.round(sum(u)), sum(s.u)], p = pl(who), q = { ...p.u };
    const l0 = lose(q, win ? .12 + .25 * r : .45, who); p.u = q; const l1 = lose(s.u, win ? .6 : .2 * r, s.by); if (win) { for (const k of UK) pl(s.by).u[k] += s.u[k]; S.siege = S.siege.filter(x => x !== s); S.ter[s.i].prot = S.t + 4; honor(who, 6); }
    if (who === 'P' || s.by === 'P') { emit('battle', { res: { i: s.i, who, def: s.by, at: tac, dt: et, pa: a, pd: d, win, men, lost: [l0, l1], loot: {}, sally: win ? 1 : 2 } }); say(who === 'P' ? (win ? 'Die Belagerung ist gebrochen!' : 'Der Ausfall ist gescheitert.') : win ? `${NAME[who]} hat deine Belagerung gebrochen.` : `${NAME[who]} kommt nicht durch deine Linien.`, 'P', (who === 'P') !== win); if (win && who === 'P') deed(`Belagerung durch ${NAME[s.by]} gebrochen.`); } return win;
  }
  function subdue(s) {
    const who = ALL[s.i], by = s.by, p = pl(who); for (const k of UK) pl(by).u[k] += s.u[k]; S.siege = S.siege.filter(x => x !== s);
    for (const v of vassals(who)) { S.pl[v].lord = by === v ? null : by; if (S.pl[v].lord === v) S.pl[v].lord = null; } if (p.lord === by) return; if (pl(by).lord === who) pl(by).lord = null;
    const L = own(who).filter(i => i > 4).sort((a, b) => Math.hypot(W.ter[a].x - W.ter[s.i].x, W.ter[a].z - W.ter[s.i].z) - Math.hypot(W.ter[b].x - W.ter[s.i].x, W.ter[b].z - W.ter[s.i].z)); (S.final ? L : L.slice(2)).forEach((i, n) => { if (n < 4) take(i, by, 2); else { take(i, null, 0); S.ter[i].mil = 10; } });
    p.u = zero(); if (S.ally && [who, by].includes('P') && [who, by].includes(S.ally)) S.ally = null;
    if (S.final) { p.out = true; S.ter[s.i].o = by; S.ter[s.i].g = 5; emit('own', { i: s.i, who: by }); say(`${NAME[who]} ${who === 'P' ? 'bist' : 'ist'} vernichtet.`, 'P', who === 'P'); } else { p.lord = by; p.lordT = S.t; S.ter[s.i].prot = S.t + 6; S.ter[s.i].g = 0; emit('own', { i: s.i, who }); say(who === 'P' ? `${NAME[by]} hat Birkenfurt eingenommen. Du bist jetzt Vasall.` : `${NAME[who]} ist jetzt Vasall von ${by === 'P' ? 'dir' : NAME[by]}.`, 'P', who === 'P'); }
    { const y = who === 'P' ? 'dich' : NAME[who]; deed(by === 'P' ? `Du ${S.final ? 'vernichtest' : 'unterwirfst'} ${y}.` : `${NAME[by]} ${S.final ? 'vernichtet' : 'unterwirft'} ${y}.`); if (S.final) pl(by).ruhm += 15; } emit('vasall', { who, by }); if (S.final && who === 'P') end(by, 'aus'); const rest = ALL.filter(k => k !== by && alive(k)); if (!S.over && rest.every(k => pl(k).lord === by)) end(by, 'herrschaft');
  }
  function rise(who) { const p = pl(who), l = p.lord, need = 18 + 12 * vassals(l).length, guard = power(pl(l).u, 1, l) * .35, me = power(p.u, 0, who) + 10 * p.city; const win = me * rnd(.8, 1.25) > Math.min(guard, need * 2.4); p.riseT = S.t + 4; if (win) { p.lord = null; S.ter[hub(who)].prot = S.t + 6; pl(who === 'P' ? l : who).rel -= 15; say(who === 'P' ? 'Der Aufstand ist geglückt. Du bist frei!' : `${NAME[who]} hat sich von ${l === 'P' ? 'dir' : NAME[l]} befreit.`, 'P', l === 'P'); deed(who === 'P' ? `Du befreist dich von ${NAME[l]}.` : `${NAME[who]} befreit sich von ${l === 'P' ? 'dir' : NAME[l]}.`); } else { for (const k of UK) p.u[k] = Math.floor(p.u[k] * .5); if (who === 'P' || l === 'P') say(who === 'P' ? 'Der Aufstand ist gescheitert.' : `Ein Aufstand von ${NAME[who]} ist gescheitert.`, 'P', who === 'P'); } return win; }
  function end(w, how) { if (S.over) return; S.over = true; S.win = w; S.how = how; emit('end', { rank: rank(), win: w, how }); }

  /* ---------- Computergegner ---------- */
  function think(k) { }

  /* ---------- Ziele, Aufgaben, Wochen ---------- */
  const Q = [
    { n: 'Ernte einsammeln', d: 'Tippe auf das goldene Zeichen über deinem Ort.', ok: () => S.stat.ernte, r: { gold: 60 } },
    { n: 'Ein Gebiet besiedeln', d: 'Tippe auf ein freies Nachbargebiet. Ein Goldberg lohnt sich.', ok: () => own('P').length > 1, r: { gold: 120, holz: 80 } },
    { n: 'Eine Mühle bauen', d: 'Tippe auf ein Plus am Fluss und wähle die Mühle.', ok: () => count('P', 'muehle'), r: { gold: 120 } },
    { n: 'Waren verkaufen', d: 'Tippe am Ufer auf dein Boot und schick eine Ladung los.', ok: () => S.stat.verkauft, r: { gold: 100 } },
    { n: 'Ein Gebäude auf Stufe 3', d: 'Tippe auf ein Gebäude und baue es aus.', ok: () => top('P') > 2, r: { gold: 120, holz: 80 } },
    { n: 'Vier Gebiete besitzen', d: 'Mehr Land heißt mehr Bauplätze.', ok: () => own('P').length > 3, r: { gold: 150, werkzeug: 10 } },
    { n: 'Deinen Hauptort vergrößern', d: 'Tippe auf dein Rathaus.', ok: () => pl('P').city > 1, r: { gold: 200, brot: 60 } },
    { n: 'Eine Kaserne bauen', d: 'Wer Truppen hat, wird ernst genommen.', ok: () => count('P', 'kaserne'), r: { gold: 120, werkzeug: 12 } },
    { n: '15 Mann anwerben', d: 'Tippe auf deine Kaserne. Truppen essen Mehl.', ok: () => troops('P') >= 15, r: { mehl: 80 } },
    { n: 'Ein Gebiet erobern', d: 'Tippe auf ein Nachbargebiet und plane den Angriff.', ok: () => S.stat.sieg, r: { gold: 250 } },
  ];
  const GOAL = [
    { n: 'Drei Gebiete besitzen', ok: () => own('P').length > 2 }, { n: 'Eine Forschung abschließen', ok: () => Object.values(pl('P').fo).some(x => x) }, { n: 'Marktflecken oder 100 Brot im Lager', ok: () => pl('P').city > 2 || pl('P').g.brot >= 100 }, { n: 'Ein Gebiet im Norden besitzen', ok: () => own('P').some(i => REG[i] === 1) },
    { n: 'Einen Damm besitzen', ok: () => S.dams.some(d => d.o === 'P' && !d.end) }, { n: 'Ein Bündnis schließen', ok: () => !!S.ally }, { n: '40 Eisen im Lager', ok: () => pl('P').g.eisen >= 40 }, { n: 'Ein Gebiet an der Küste besitzen', ok: () => own('P').some(i => REG[i] === 2) },
    { n: 'Eine Burg bauen', ok: () => count('P', 'burg') }, { n: '500 Vorräte für den Winter', ok: () => FOOD.reduce((a, k) => a + pl('P').g[k], 0) >= 500 }, { n: 'Ein Großes Werk beginnen', ok: () => !!S.work.P }, { n: 'Auf Platz 1 stehen', ok: () => leader() === 'P' },
  ];
  const TASK = { ernte: ['Viermal einsammeln', 4], bau: ['Zwei Bauaufträge geben', 2], handel: ['120 Waren verkaufen', 120], rekrut: ['10 Mann anwerben', 10], geschenk: ['Einem Nachbarn etwas schenken', 1], haupt: ['Zwei Hauptleute losschicken', 2], raub: ['Ein Dorf überfallen', 1] };
  function newTasks() { if (day() === S.taskDay) return; S.taskDay = day(); S.tasks = S.tasks.filter(t => t.ok || S.t - t.t < 3); const pool = Object.keys(TASK).filter(k => (k !== 'haupt' || week() > 1) && (k !== 'rekrut' && k !== 'raub' || count('P', 'kaserne')) && (k !== 'raub' || S.t > 5 && sum(pl('P').u) > 7) && !S.tasks.some(t => t.k === k && !t.ok)); for (let i = 0; i < 3 && pool.length && S.tasks.length < 9; i++) { const k = pool.splice(Math.floor(rnd(pool.length)), 1)[0]; S.tasks.push({ k, n: 0, need: TASK[k][1], t: day() }); } }
  function newWeek(w) {
    emit('week', { w }); w > 1 && say(`Woche ${w}: ${WEEK[w - 1]}.`); const at = (w - 1) * 7, V = (k, d) => { S.evWeek[k] = at + d; };
    if (w === 3) S.evWeek.fair = at + 5; if (w === 6) V('brand', 2.4); if (w === 7) V('ernte', 4.5); if (w === 8) { S.schiff = at + 6; S.schiffN = 1200; say('Das große Handelsschiff liegt sechs Tage lang vor der Küste und zahlt 60 % mehr.'); } if (w === 9) V('flut', 5.4); if (w === 10) { S.dams.forEach(d => { d.open = true; }); emit('dam', {}); S.boats.forEach(b => { b.land = true; }); }
    if (w > 3 && w < 12) { const K = Object.keys(LAW).filter(k => k !== S.lawLast && !(w > 9 && (k === 'tore' || k === 'steuer')) && !(k === 'acht' && leader() === 'P' && w < 6)), a = K.splice(Math.floor(rnd(K.length)), 1)[0], b = pick(K), ld = leader(); S.vote = { a, b, end: at + 3.5, v: {}, who: ld }; for (const k of AI) if (alive(k)) { const val = x => ({ tore: S.dams.some(d => d.o === k) ? -2 : 2, steuer: S.dams.some(d => d.o === k) ? -2 : 2, frieden: 1 - AGG[k] + (own(k).length < 8 ? 1 : 0), markt: k === 'D' ? 2 : .6, bau: 1, acht: ld === k ? -5 : 1.5 }[x] + rnd(-1.2, 1.2)); S.vote.v[k] = val(a) > val(b) ? 'a' : 'b'; } emit('vote'); say('Der Talrat tagt. Deine Stimme zählt bis zur Wochenmitte.'); }
    if (w > 5) { const A2 = AI.filter(k => alive(k) && !pl(k).lord && S.ally !== k); S.pact = A2.length > 1 && rnd() < .6 ? A2.sort((a, b) => ruhm(a) - ruhm(b)).slice(0, 2) : null; if (S.pact) say(`${NAME[S.pact[0]]} und ${NAME[S.pact[1]]} haben sich diese Woche verbündet.`); }
  }
  function closeVote() {
    const v = S.vote, n = { a: 0, b: 0 }, best = ALL.filter(alive).sort((a, b) => pl(b).anh - pl(a).anh)[0]; for (const k of ALL) if (v.v[k]) n[v.v[k]] += k === best ? 2 : 1; const w = n.a === n.b ? v.v[best] || 'a' : n.a > n.b ? 'a' : 'b', k = v[w]; S.law = { k, until: Math.ceil(S.t / 7) * 7, who: v.who }; S.lawLast = k; S.vote = null;
    if (v.v.P === w) honor('P', 3); else if (v.v.P) honor('P', 1); if (k === 'tore') S.dams.forEach((d, j) => { if (d.o && !d.open) { d.open = true; emit('gate', { j, open: true }); } }); say(`Der Talrat beschließt: ${LAW[k].n}. ${LAW[k].d}`); emit('law', { k, n }); deed(`Talrat: ${LAW[k].n}.`);
  }
  function endSeason(s) { const R = {}, mul = s === 3 ? 2 : 1; for (const k in score) { const T = table(k); R[k] = T; T.forEach((x, i) => { if (x.w >= 0) { pl(x.k).ruhm += PTS[i] * mul; } }); } const me = Object.keys(R).map(k => ({ k, r: R[k].findIndex(x => x.k === 'P'), w: R[k] })); S.res.push({ s, me: me.map(x => ({ k: x.k, r: x.r, top: x.w.slice(0, 3) })), sum: me.reduce((a, x) => a + PTS[x.r] * mul, 0) }); emit('season', { s }); deed(`Wertung ${SEASON[s]}: ${me.reduce((a, x) => a + PTS[x.r] * mul, 0)} Ruhm für dich.`); }

  /* ---------- Zeit ---------- */
  function step(dt) {
    if (S.over) return; S.t += dt; flow(dt); if (day() !== S.taskDay) newTasks(); const w = week(); if (w !== S.wk) { S.wk = w; newWeek(w); } const se = season(); if (se !== S.sea && S.t < DAYS) { endSeason(S.sea); S.sea = se; }
    const vac = S.vac.until > S.t;
    for (const who of ALL) {
      const p = pl(who), me = who === 'P', q = me ? 1 : S.diff, sp = me ? (S.deal.fest > S.t ? 1.6 : 1) : (p.bo || 1) * q; if (p.out || me && vac) continue; const hold = me ? (R1('P', 'h', 3) ? 2 : 1) : 1, sg = S.siege.some(x => x.i === hub(who));
      const n12 = Math.max(0, own(who).length - 12), inc = n => { n *= 1 - Math.min(.6, n12 * .04); if (p.lord && pl(p.lord)) { pl(p.lord).gold += n * .2; n *= .8; } return n; };
      for (const i of own(who)) {
        const t = S.ter[i], add = (k, n, mx) => { if (k === 'gold') n = inc(n); if (me) t.pend[k] = Math.max(t.pend[k] || 0, Math.min(mx, (t.pend[k] || 0) + n)); else give(who, k, n); }, g0 = (sg && i < 5 ? 0 : gebietGold(i)) * (me ? 1 : sp); add('gold', g0 * dt, g0 * hold);
        const mk = { gold: g0 * hold }; for (const b of t.b) { const r0 = rate(i, b); if (!r0) continue; let r = r0 * sp * dt; const d = B[b.k], mx = mk[d.make] = (mk[d.make] || 0) + r0 * hold; if (me && (t.pend[d.make] || 0) >= mx) continue; if (d.from) { const need = r * d.use / d.out, has = Math.min(need, p.g[d.from]); r *= need ? has / need : 1; p.g[d.from] -= has; } add(d.make, r, mx); }
        for (const b of t.b) if (b.q && !me) beginn(b); else if (b.end && S.t >= b.end) { b.l++; b.end = 0; emit('built', { x: b.x, z: b.z, me }); if (me) say(`${B[b.k].n} in ${NAMES[i]} ist fertig${b.l > 1 ? `, Stufe ${b.l}` : ''}.`); }
      }
      if (me) for (const b of queue()) { if (busy() >= crews()) break; beginn(b); }
      const ex = (hasOrt(who, 'salz') ? 60 : 0) + (hasOrt(who, 'zoll') ? 110 : 0) + (R1(who, 'w', 8) ? 60 * S.dams.filter(d => d.o === who).length : 0); p.gold += inc(ex) * dt;
      if (law('steuer')) { const n = S.dams.filter(d => d.o === who && !d.end).length; if (n) { const g = Math.min(p.gold, 80 * n * dt); p.gold -= g; for (const k of ALL) if (k !== who) pl(k).gold += g / 4; } }
      if (n12 > 2 && rnd() < dt * .05 * n12) { const nd = wacht(who), w = own(who).filter(i => i > 4 && S.ter[i].g < nd && S.ter[i].prot < S.t); if (w.length) { const i = pick(w); take(i, null, 0); S.ter[i].mil = Math.round(15 + S.t * .6); S.ter[i].prot = 0; if (me) say(`${NAMES[i]} ist abgefallen. Dort standen zu wenige Wachen.`, 'P', true); } }
      // Stadt versorgen
      const ne = needs(who); let got = 0, all = 0; for (const k in ne) { const n = ne[k] * dt; all++; let h = Math.min(n, p.g[k]); p.g[k] -= h; if (k === 'brot' && h < n) { const f = Math.min((n - h) * 1.4, p.g.fisch); p.g.fisch -= f; h += f / 1.4; } if (!me && h < n) { const c = (n - h) * GOODS[k].p * 1.2; if (p.gold > c + 60) { p.gold -= c; h = n; } } got += h / n; } const z = all ? .15 + .85 * got / all : .6; p.zuf += clamp(z - p.zuf, -.35 * dt, .5 * dt); if (p.zuf > .8) honor(who, .5 * (p.city - 1) * dt);
      if (p.cityEnd && S.t >= p.cityEnd) { p.cityEnd = 0; p.city++; honor(who, 5); emit('city', { who }); if (me) { say(`${NAMES[0]} ist jetzt: ${CITY[p.city].n}. Ein Bauplatz mehr ist frei.`); deed(`${NAMES[0]} wird ${CITY[p.city].n}.`); } }
      if (p.fr && S.t >= p.fr.end) { const b = p.fr.b, n = p.fo[b]++; p.fr = null; if (me) { say(`Erforscht: ${FO[b][1][n][0]}. ${FO[b][1][n][1]}`); emit('done'); } }
      if (p.mud) p.mud = Math.max(0, p.mud - .25 * dt); if (se === 3 && !hasOrt(who, 'salz')) for (const k of FOOD) p.g[k] *= 1 - .02 * dt;
      const kf = R1(who, 'k', 4) ? .6 : 1, eat = (garr(who) * U.m.eat + UK.reduce((a, k) => a + p.u[k] * U[k].eat, 0) + (away(who) * .4)) * kf * dt; p.g.mehl -= eat; p.gold = Math.max(0, p.gold - sold(who) * dt);
      if (p.g.mehl < 0) { const s = -p.g.mehl; p.g.mehl = 0; const f = Math.min(p.g.brot, s); p.g.brot -= f; if (f < s * .9) { p.hunger = (p.hunger || 0) + dt; if (p.hunger > 1) { p.hunger = 0; const l = lose(p.u, .12); if (l && me) say(`Kein Mehl mehr. ${l} Mann laufen davon.`, 'P', true); } } } else p.hunger = 0;
      if (!me) { p.rel += -p.rel * .02 * dt; if (S.t > p.think) think(who); } const wk = S.work[who]; if (wk && !wk.done && workP(wk) >= 1) { wk.done = S.t; p.ruhm += 15; emit('work', { who }); say(`${GW[wk.k].n} ist vollendet: 15 Ruhm für ${me ? 'dich' : NAME[who]}.`, 'P', !me); deed(`${me ? 'Du vollendest' : NAME[who] + ' vollendet'}: ${GW[wk.k].n}.`); }
    }
    for (const c of S.claim) if (S.t >= c.end) { c.done = true; if (!S.ter[c.i].o) { take(c.i, c.who, 0); if (c.who === 'P') say(`${NAMES[c.i]} gehört jetzt dir.`); } } S.claim = S.claim.filter(c => !c.done);
    S.dams.forEach((d, j) => { if (d.end && S.t >= d.end) { d.end = 0; emit('dam', { j }); if (d.o === 'P') say('Dein Damm steht. Du kannst die Tore schließen.'); } if (d.up && S.t >= d.up) { d.up = 0; d.l++; if (d.o === 'P') say(`Dein Damm ist jetzt auf Stufe ${d.l}.`); } });
    for (const k of GK) S.price[k] += (GOODS[k].p * (1 + .12 * Math.sin(S.t * .9 + k.length * 2 + k.charCodeAt(0))) * (se === 3 && FOOD.includes(k) ? 1.6 : se === 2 && k === 'getreide' ? .8 : 1) - S.price[k]) * Math.min(1, .9 * dt);
    for (const b of S.boats) {
      b.stuck = !b.land && b.r && !(b.who === 'P' && R1('P', 'w', 6)) && b.p > .04 && b.p < .9 && b.r.segs.some(s => S.lvl[s] < .24); if (b.stuck) continue; b.p += dt / bootZeit(b.land);
      if (b.p >= 1 && !b.back) { if (b.who === 'P') { const g = GOODS[b.good], drop = druck(b.good, b.n), s = Math.round(b.n * S.price[b.good] * (1 + drop) / 2 * sellF('P', b.land)); S.price[b.good] *= drop; pl('P').gold += s; S.stat.verkauft = 1; emit('sold', { gold: s }); b.auto || say(`${b.n} ${g.n} für ${s} Gold verkauft.`); } b.back = true; b.p = 0; b.n = 0; }
      else if (b.p >= 1) { if (b.buy && b.n) { const n = Math.round(give('P', b.good, b.n)); emit('gain', { good: b.good, n }); say(`Die Ladung ist da: ${n} ${GOODS[b.good].n}.`); } b.done = true; }
    } S.boats = S.boats.filter(b => !b.done);
    if (S.auto && !vac && S.boats.filter(b => b.who === 'P').length < boats().n) { const a = S.auto, n = Math.min(boats().cap, Math.floor(pl('P').g[a.good] - a.keep)); if (n >= 25 && !A.ship(a.good, n)) S.boats.at(-1).auto = 1; }
    if (!ice() && rnd() < dt * 9 && S.boats.length < 7) { const k = pick(AI.filter(alive)), r = k && boatRoute(k); if (r?.wet) S.boats.push({ id: S.id++, who: k, good: 'holz', n: 0, p: 0, back: false, r: { segs: r.segs, at: r.at } }); }
    for (const m of S.march) { m.p += dt / m.dur; if (m.p >= 1) { if (m.back) { const p = pl(m.who); for (const k of UK) p.u[k] += m.u[k]; if (m.loot) for (const k in m.loot) { const n = Math.round(give(m.who, k, m.loot[k])); if (n && m.who === 'P') emit('gain', { good: k, n }); } m.done = true; } else resolve(m); } } S.march = S.march.filter(m => !m.done);
    if (S.kampf && S.t > S.kampf.bis) abrechnen(S.kampf, null); if (S.droht && S.t >= S.droht.t && !S.kampf) { const d = S.droht; S.droht = null; if (raubNein(0, d.who) && !((S.ter[0].rp || 0) > S.t)) { for (const b of d.boote) for (const k of KA) pl(d.who).u[k] += b.u[k]; say(`${NAME[d.who]} ist umgekehrt.`); } else abrechnen(lage('schutz', d.who, 0, d.boote, d.neu), null); }
    for (const h of S.heim) if (S.t >= h.t) { h.done = 1; for (const k of KA) pl('P').u[k] += h.u[k]; for (const k in h.loot) { const n = Math.round(give('P', k, h.loot[k])); if (n) emit('gain', { good: k, n }); } if (sum(h.u)) say('Deine Kriegsboote sind zurück.'); } S.heim = S.heim.filter(h => !h.done);
    for (const s of [...S.siege]) if (S.t >= s.end && S.siege.includes(s)) subdue(s); if (S.over) return;
    for (const h in S.hl) { const x = S.hl[h]; if (x.job === null || S.t < x.end) continue; const j = HL[h].jobs[x.job][0], n = HL[h].p; x.job = null; x.x++; const l = Math.min(5, 1 + Math.floor(x.x / 5)); if (l > x.l) { x.l = l; say(`${n} ist jetzt Stufe ${l}.`); } hlDone(j, x.l, n); }
    if (S.ev && S.t > S.ev.until) { const e = S.ev; S.ev = null; const o = EV[e.k].opt(e); o[o.length - 1].go(e); }
    for (const k in S.evWeek) if (S.t >= S.evWeek[k] && !night()) { delete S.evWeek[k]; if (k === 'fair') { S.fair = S.t + 2; say('Frühlingsmarkt! Zwei Tage lang zahlen Händler 30 % mehr.'); } else { S.ev = { k, until: S.t + 1, ...EV[k].mk() }; emit('event'); } }
    if (!S.ev && S.t > S.evNext && !night() && !vac) { const c = Object.keys(EV).filter(k => k !== S.evLast && EV[k].ok()), k = pick(c); if (k) { S.ev = { k, until: S.t + .9, ...EV[k].mk() }; S.evLast = k; emit('event'); } S.evNext = S.t + rnd(1.6, 3); }
    if (S.t >= 7 && rnd() < dt * .12) for (const k of ['r1', 'r2']) if (raub(ORTE[k]) && !vac && frontier('P').includes(ORTE[k])) { const p = pl('P'), n = Math.round(p.gold * .05); if (n > 5) { p.gold -= n; say(`Räuber haben einen Karren überfallen. ${n} Gold sind weg.`, 'P', true); } break; }
    if (S.vote && S.t >= S.vote.end) closeVote(); if (S.law && S.law.until <= S.t) S.law = null;
    const q = Q[S.quest]; if (q && q.ok()) { S.quest++; for (const k in q.r) { const n = Math.round(give('P', k, q.r[k])); emit('gain', { good: k, n }); } emit('quest', { n: q.n }); } const g = GOAL[S.wk - 1]; if (g && !S.goal[S.wk] && g.ok()) { S.goal[S.wk] = 1; const n = 150 + 90 * S.wk; pl('P').gold += n; honor('P', 4); emit('gain', { good: 'gold', n }); emit('quest', { n: g.n }); }
    if (S.t >= DAYS) { endSeason(3); const r = rank(); end(r[0].k, 'ruhm'); }
  }
  function hlDone(j, l, n) {
    if (j === 'erkunden') { const r = rnd(), f = (.7 + .3 * l) * (1 + week() * .25); if (r < .12) { for (const k of ['schmuck']) give('P', k, 2 + l); say(`${n} hat einen alten Schatz gefunden: Schmuck!`); } else { const k = pick(GK.filter(g => open(GOODS[g]) && g !== 'schmuck')), m = Math.round(140 * f / GOODS[k].p); give('P', k, m); say(`${n} bringt ${m} ${GOODS[k].n} mit.`); if (r > .8) { honor('P', 2); say(`${n} hat unterwegs Freunde gewonnen. Dein Ansehen steigt.`); } } }
    else if (j === 'spaehen') { S.deal.spaehen = S.t + 2; say(`${n} kennt jetzt die Pläne der Nachbarn.`); } else if (j === 'eile') { const b = longest(); if (b) { b.end = S.t + (b.end - S.t) * (.55 - .05 * l); say(`${n} treibt den Bau voran: ${B[b.k].n} wird früher fertig.`); } } else if (j === 'damm') { S.dams.forEach(d => { if (d.o === 'P') d.sab = S.t + 3; }); say(`${n} hat deine Dämme gesichert.`); }
    else if (j === 'markt') { S.deal.markt = S.t + 1; say(`${n} hat neue Käufer gewonnen. Einen Tag lang verkaufst du teurer.`); } else if (j === 'auftrag') { const k = GK.filter(g => pl('P').g[g] > 15).sort((a, b) => pl('P').g[b] * GOODS[b].p - pl('P').g[a] * GOODS[a].p)[Math.floor(rnd(2))] || 'holz', m = Math.max(10, Math.round(Math.min(pl('P').g[k] * .35, (120 + 60 * week()) / GOODS[k].p))); if (!S.ev) { S.ev = { k: 'auftrag', g: k, n: m, s: Math.round(m * GOODS[k].p * (1.8 + .1 * l)), until: S.t + 1.5 }; emit('event'); } else say(`${n} kommt ohne Auftrag zurück.`); }
    else if (j === 'fuehren') { S.deal.fuehren = S.t + 1; say(`${n} hat die Truppen eingeschworen.`); } else if (j === 'drill') { const m = Math.min(4 + 2 * l + week(), Math.max(0, troopMax('P') - troops('P'))); pl('P').u.m += m; say(m ? `${n} bringt ${m} Mann Miliz mit.` : `${n} findet keinen Platz in den Kasernen.`); }
  }
  /* ---------- Verwalter: spielt beim Vorspringen für den Spieler ---------- */
  function deputy() { }
  const forecast = () => { const o = []; for (let i = 0; i < 2; i++) { const w = week() + i; if (w < 13) o.push([w, Math.round(clamp(seaWater((w - 1) * 7 + 1) / 1, 0, 1) * 100)]); } return o; };
  return { KAMPF, STEUER, gebietGold, druck, kaufpreis, queue, baubar, bootZeit, marsch, marschweg, lage_: lage, flussweg, reichweite, raubNein, angriffNein, schaetze, wehr, posten, palMax, PALC, palTrifft, DAYS, PROD, GOODS, GK, TYPE, NAMES, NAME, SEASON, B, BK, BT, MAXL, U, UK, TAC, AI, ALL, EV, Q, GOAL, TASK, A, HUBR, FO, foCost, foTime, foSpeed, HL, ORT, ORTE, ortAt, hasOrt, LAW, GW, GWC, CITY, CHRON, WEEK, REG, shut, raub, score, PTS, table, ruhm, live, leader, vassals, rank, week, season, ice, open, day, fresh, step, deals, worth, rate, tax, needs, cost, damCost, can, have, cap, night, own, hub, frontier, defence, power, beats, clamp, waterOf, damHurts, boatRoute, boats, busy, crews, crewC, count, num, garr, away, sum, zero, troopMax, troops, sold, wacht, slots, settleCost, settleTime, canPlace, spots, bestSpot, terAt, cell, segAt, down, line, path, durOf, pl, law, sellF, workP, forecast, deputy, W, get S() { return S; }, set S(x) { S = x; if (x) { x.heim ??= []; x.kampf ??= null; x.droht ??= null; } B.werk ??= { hx: 4.3, hz: 3, c: {}, n: 'Großes Werk' }; }, take() { const o = out; out = []; return o; } };
})();
if (typeof module !== 'undefined') module.exports = FL;
