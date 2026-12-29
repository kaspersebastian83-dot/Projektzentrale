// 1.61: Übung „Lernen durch Machen“ im echten Browser – node tests/uebung-browser.cjs [chromium]
// Erfundenes Archiv im OPFS (zwei echte Projekte, Mitarbeiterliste, Skalen, BerichtKit-Einstellungen, Unterschriften, _TeamKit).
//  0. Ohne Übung wie 1.61.0 (Git-Historie, gleiche Adresse): Liste, Fortschritt, Durchlaufzeiten, Auslastung, _Projekt.json eines
//     echten Projekts (öffnen schreibt nichts; eine Änderung schreibt dieselbe Datei bis auf Zeit und Fassung); kein Band.
//  1. Anlegen ohne „Ich bin …“: Rückfrage, dann „Wer bist du?“ → Übungsordner, Kopien (ohne Unterschriften), Runde 26.9901 mit
//     _Spektron, Projektdaten (uebung: true, alle Pflichtangaben), LabelKit-Datei, 8 Fotos, Grundriss; Band; Liste nur Übung; AidKit #uebung.
//  2. Echtes LabelKit (../labelkit, gleiche Adresse) öffnet die Vorlage: „PAK-Wischproben 3 erfasst“, Asbest nicht „unvollständig“.
//  3. Übung beenden → echtes Archiv, „zuletzt“ ohne Übungsnamen, Band weg; „Andere Ordner“ ohne _Spektron-Uebung.
//  4. Fortsetzen: derselbe Eintrag wechselt zur vorhandenen Runde, nichts Neues.
//  5. Zurücksetzen: nur die Runde weg, Gegenfälle bleiben (Name ohne „ÜBUNG “, ohne Kennzeichen, fremdes Kürzel), neue Runde 26.9902.
//  6. Zwei Fenster: Beenden im einen, Zurücksetzen im anderen gleichzeitig → echtes Archiv unverändert; ein altes Fenster folgt in die
//     Übung und wieder hinaus; Zurücksetzen ohne „Ich bin …“ verweigert; Archivordner von Hand wählen beendet die Übung.
//  7. Echtes Archiv byte-gleich (alle Dateien vorher/nachher) bis auf den neuen Ordner _Spektron-Uebung; keine Skriptfehler.
// 1.62 (Nebentour BelegKit): erfundene BelegKit-Einstellungen im Archiv → Kopie im Übungsordner byte-gleich; Zeitdatei des erfundenen
//     Probenehmers „MUSTER“ in _Spektron/BelegKit der Runde; Kachel „Abrechnung“ weiter „Noch keine Zeiten erfasst“. Mit ../aufwandkit
//     daneben echtes BelegKit: „Alle Kollegen“ mit MUSTER 5 Std., Asbest aus den kopierten Einstellungen zugeordnet (kein gelber Hinweis).
//     Zurücksetzen ohne Einstellungen im Archiv → alte Kopie weg; mit „Muster“ als App-Kürzel in der Mitarbeiterliste → keine Zeitdatei.
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), http = require('node:http'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const playwright = require('playwright');
const name = process.argv[2] || 'chromium', root = path.join(__dirname, '..'), STAND_VOR = '3f2042c';   // 1.63: Vergleich „ohne Übung“ mit 1.62.1
const LK = path.join(root, '..', 'labelkit'), AWK = path.join(root, '..', 'aufwandkit');
const FK = ['bildumbenenner', 'Bildumbenenner'].map(n => path.join(root, '..', n)).find(d => fs.existsSync(path.join(d, 'index.html'))) || '';
// 1.63 (Nebentour „Zweiter Ortstermin“): Teil 2c – zweiter Termin über die Oberfläche → Knopf „Fotos für Termin 2 anlegen“ → Ordner
//     „Fotos/fotos Ric <TT.MM>“ mit 4 Fotos; Knopf weg, kein Überschreiben (auch andere Schreibweise), nur mit uebung: true; Vorlage mit
//     Datum JJJJ-MM-TT; mit ../bildumbenenner echtes FotoKit „Datum im Ordnernamen“, mit ../labelkit keine gelbe Datumszeile.
const R1 = '26.0612 Teststraße Köln Ric', R2 = '26.0613 Beispielweg Bonn Luc', RUNDE1 = '26.9901 ÜBUNG Musterstraße Musterstadt Ric', RUNDE2 = '26.9902 ÜBUNG Musterstraße Musterstadt Ric';
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const errors = [];
let altRoot = '';
const lkDa = fs.existsSync(path.join(LK, 'index.html')), awDa = fs.existsSync(path.join(AWK, 'index.html')), fkDa = !!FK;
// Erfundene BelegKit-Einstellungen (keine echten Preise): mit Asbestposition und Sätzen für 3.002, damit die Kopie sichtbar wirkt
const EINST = { format: 'aufwandkit-einstellungen', version: 1,
  positionen: [{ key: 'lab-asbest', titel: 2, nr: '2.010', text: 'Asbestanalyse(n)', einheit: '', preis: '7,00' }],
  zuordnung: { 'pak-wisch': 'lab-pak', 'pak-material': 'lab-pak', 'chlorid-wisch': 'lab-chlorid-wisch', 'brandgeruch': '-', 'asbest-material': 'lab-asbest' },
  personen: [{ kuerzel: 'RIC', name: 'Rita Beispiel', rolle: 'Sachverständiger' }], saetze: { seite: '1,00', foto: '0,50', pauschale: '3,00' }, erfunden: 'Testdaten' };
const EINST_TEXT = '\uFEFF' + JSON.stringify(EINST, null, 2) + '\r\n';   // mit BOM und CRLF: die Kopie muss byte-gleich sein, nicht nur gleich gelesen
(async () => {
  try{ altRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pz-1.61.0-')); execFileSync('sh', ['-c', `git -C "${root}" archive ${STAND_VOR} | tar -x -C "${altRoot}"`]); }
  catch(e){ if (process.env.GIT_HISTORIE_PFLICHT) throw e; altRoot = ''; console.log('(Projektzentrale 1.61.0 nicht in der Git-Historie – Vergleich übersprungen)'); }
  if (!lkDa){ if (process.env.LABELKIT_PFLICHT) throw Error('LabelKit fehlt neben der Projektzentrale (../labelkit)'); console.log('(LabelKit nicht daneben – LabelKit-Teil übersprungen)'); }
  if (!fkDa){ if (process.env.FOTOKIT_PFLICHT) throw Error('FotoKit fehlt neben der Projektzentrale (../bildumbenenner)'); console.log('(FotoKit nicht daneben – FotoKit-Teil übersprungen)'); }
  if (!awDa){ if (process.env.AUFWANDKIT_PFLICHT) throw Error('BelegKit fehlt neben der Projektzentrale (../aufwandkit)'); console.log('(BelegKit nicht daneben – BelegKit-Teil übersprungen)'); }
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.startsWith('/teamkit/') || p.startsWith('/aidkit/')){ res.writeHead(200, { 'content-type': TYP['.html'] }); return res.end('<!doctype html><title>Testziel</title>'); }
    const [base, rel] = p.startsWith('/pz/') ? [root, p.slice(4)] : p.startsWith('/alt/') && altRoot ? [altRoot, p.slice(5)] : p.startsWith('/labelkit/') && lkDa ? [LK, p.slice(10)] : p.startsWith('/aufwandkit/') && awDa ? [AWK, p.slice(12)] : p.startsWith('/bildumbenenner/') && fkDa ? [FK, p.slice(16)] : [null, ''];
    const f = base && path.join(base, rel || 'index.html');
    if (!f || !f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = p => `http://127.0.0.1:${server.address().port}${p}`;
  const browser = await playwright[name].launch(); require('./spektron-start-test.cjs')(browser, '26.0560');
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: 'block', timezoneId: 'Europe/Berlin', locale: 'de-DE' });
  await ctx.addInitScript(() => { try{ localStorage.setItem('willkommen-gelesen', '1'); }catch(e){} });
  const geoeffnet = [];
  ctx.on('page', p => { p.on('pageerror', e => errors.push(e.message)); p.on('framenavigated', f => { if (f === p.mainFrame()) geoeffnet.push(f.url()); }); });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  try{
    await page.goto(url('/pz/manifest.webmanifest'));
    const kann = await page.evaluate(async () => { try{ const r = await navigator.storage.getDirectory(); const h = await r.getFileHandle('probe', { create: true }); if (!h.createWritable) return false; await r.removeEntry('probe'); return true; }catch(e){ return false; } });
    if (!kann){ console.log(`OK (${name}, ohne Ordnerzugriff übersprungen)`); return; }
    // ---- erfundenes Archiv ----
    await page.evaluate(async ([R1, R2, EINST_TEXT]) => {
      const root = await navigator.storage.getDirectory(); for await (const [k] of root.entries()) await root.removeEntry(k, { recursive: true });
      const A = await root.getDirectoryHandle('Mosaik Archivordner', { create: true });
      const put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const sub = async (d, ...t) => { for (const x of t) d = await d.getDirectoryHandle(x, { create: true }); return d; };
      await put(A, '_Spektron-Mitarbeiter.json', JSON.stringify({ format: 'spektron-mitarbeiter', version: 1, personen: [{ ordnerKuerzel: 'Ric', appKuerzel: 'Ric', name: 'Rita Beispiel', aktiv: true }, { ordnerKuerzel: 'Luc', appKuerzel: 'Luc', name: 'Lukas Muster', aktiv: true }] }, null, 2));
      await put(A, '_Spektron-Skalen.json', '{"format":"spektron-skalen","version":1,"erfunden":true}');
      await put(A, '_Spektron-BerichtKit.json', '{"format":"spektron-berichtkit-einstellungen","version":1,"labor":"Erfundenes Labor"}');
      await put(A, '_AufwandKit-Einstellungen.json', EINST_TEXT);
      await put(await sub(A, '_Spektron-Unterschriften'), 'Ric.png', 'keine echte Unterschrift');
      await put(await sub(A, '_TeamKit'), 'beitraege.json', '[]');
      const projekt = async (name, d) => {
        const p = await sub(A, name); for (const s of ['Fotos', 'Pläne', 'Laboraufträge', 'Laborergebnisse', 'Mitteilungen', 'Emails', 'Rechnung Labore']) await sub(p, s);
        await put(await sub(p, '_Spektron'), '_Projekt.json', JSON.stringify({ format: 'mosaik-projekt', version: 1, projektnummer: name.slice(0, 7), objekt: 'Erfunden', nutzung: 'Wohnen', ...d }, null, 2));
        return p;
      };
      const p1 = await projekt(R1, { ortstermin: '2026-11-20', auftraggeber: 'Erfundene AG', schadendatum: '2026-11-18', sachverstaendiger: 'Rita Beispiel' });
      const id = 'aufgabe-26-0612-1';
      await put(await sub(p1, '_Spektron', 'Buero', 'aufgaben'), id + '.json', JSON.stringify({ format: 'spektron-buerokit', version: 1, typ: 'aufgabe', id, erstellt: '2026-11-25T09:00:00.000Z', von: 'Ric', projekt: { name: R1, nr: '26.0612' }, art: 'gutachten', word: 'Mitteilungen/1._Mitteilung_26.0612.docx', empfaenger: [] }));
      await put(await sub(p1, 'Laboraufträge'), '26.0612_PAK_2026-11-20_Laborübergabe.xls', 'erfunden');
      await projekt(R2, { ortstermin: '2026-11-21' });
      await new Promise((ok, no) => { const r = indexedDB.open('mosaik-suite', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => no(r.error);
        r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'); const s = t.objectStore('kv'); s.put(A, 'archiv'); s.put([R1], 'zuletzt'); t.oncomplete = () => { r.result.close(); ok(); }; }; });
    }, [R1, R2, EINST_TEXT]);
    const kv = k => page.evaluate(k => new Promise(ok => { const r = indexedDB.open('mosaik-suite', 1); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => { const v = q.result; r.result.close(); ok(v && v.kind ? v.name : v === undefined ? null : v); }; }; }), k);
    /** Alle Dateien des echten Archivs (Pfad → SHA-256), ohne den Übungsordner. */
    const abbild = () => page.evaluate(async () => {
      const A = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'), o = {};
      const lauf = async (d, pfad) => { for await (const [n, h] of d.entries()){ const p = pfad + '/' + n;
        if (pfad === '' && n === '_Spektron-Uebung') continue;
        if (h.kind === 'directory'){ o[p + '/'] = 'Ordner'; await lauf(h, p); }
        else o[p] = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await (await h.getFile()).arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join(''); } };
      await lauf(A, ''); return o;
    });
    const liesDatei = (...t) => page.evaluate(async t => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
      try{ for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x); const f = await (await d.getFileHandle(t.at(-1))).getFile(); return { text: await f.text(), size: f.size, bytes: [...new Uint8Array(await f.slice(0, 4).arrayBuffer())] }; }catch(e){ return null; } }, t);
    const liste = (...t) => page.evaluate(async t => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
      try{ for (const x of t) d = await d.getDirectoryHandle(x); const o = []; for await (const [n, h] of d.entries()) o.push(n + (h.kind === 'directory' ? '/' : '')); return o.sort(); }catch(e){ return null; } }, t);
    const hash = (...t) => page.evaluate(async t => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
      try{ for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x); return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await (await (await d.getFileHandle(t.at(-1))).getFile()).arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join(''); }catch(e){ return null; } }, t);
    const KOPIEN = ['_AufwandKit-Einstellungen.json', '_Spektron-BerichtKit.json', '_Spektron-Mitarbeiter.json', '_Spektron-Skalen.json'];
    let vorher = await abbild();
    const listeFertig = async () => { await page.locator('.proj').first().waitFor(); await page.waitForFunction(() => ![...document.querySelectorAll('.proj')].some(e => e.dataset.gruppe === 'lesen'), null, { timeout: 15000 }); };

    // ---- 0. Ohne Übung wie 1.61.0 (1.62: Vergleich mit dem Stand vor diesem Zweig; bis 1.61 mit 1.60.0) ----
    const stand = async (basis) => {
      await page.goto(url(basis)); await listeFertig();
      const r = { liste: (await page.locator('#list .proj').evaluateAll(l => l.map(e => e.dataset.name))).sort().join('\n') };   // 1.73: neue Ansichten – gleich bleiben muss, welche Projekte „Alle“ zeigt
      await page.evaluate(() => { localStorage.setItem('spektron-ich', 'Ric'); localStorage.setItem('spektron-liste-ansicht', 'alle'); }); await page.reload(); await listeFertig();
      if (await page.locator('#heuteLink').count()) await page.locator('#heuteLink').click();
      await page.locator('.fortschritt').waitFor(); r.fortschritt = await page.locator('.fortschritt').innerHTML();
      await page.locator('#btnMehr').click(); await page.locator('#goDurch').click();
      await page.waitForFunction(() => /Alle Projekte|keine|Noch/i.test(document.getElementById('dialog').textContent) && !/werden gelesen|Lese /.test(document.getElementById('dialog').textContent), null, { timeout: 15000 });
      r.durchlauf = await page.locator('#dialog').innerHTML(); await page.keyboard.press('Escape');
      await page.locator('#btnMehr').click(); await page.locator('#btnAusl').click(); await page.waitForTimeout(600);
      r.auslastung = await page.locator('#dialog').innerHTML(); await page.keyboard.press('Escape');
      const pjVor = (await liesDatei(R1, '_Spektron', '_Projekt.json')).text;
      await page.locator(`.proj[data-name="${R1}"]`).click(); await page.locator('#jetzt').waitFor(); await page.waitForTimeout(800);
      r.offenUnveraendert = (await liesDatei(R1, '_Spektron', '_Projekt.json')).text === pjVor;
      await page.evaluate(() => { const t = document.getElementById('pj_notizen'); t.value = 'Notiz aus dem Test'; t.dispatchEvent(new Event('input', { bubbles: true })); });
      await page.waitForFunction(() => true); await page.waitForTimeout(2500);
      const pj = JSON.parse((await liesDatei(R1, '_Spektron', '_Projekt.json')).text);
      r.pjNachher = JSON.stringify({ ...pj, geaendert: 'ZEIT', geaendertMit: String(pj.geaendertMit).replace(/\d+\.\d+\.\d+$/, 'X') });
      // zurück auf den Anfangsstand der Datei (für die zweite Fassung und das Abbild)
      await page.evaluate(async ([R1, t]) => { const d = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner')).getDirectoryHandle(R1)).getDirectoryHandle('_Spektron');
        const w = await (await d.getFileHandle('_Projekt.json')).createWritable(); await w.write(t); await w.close(); try{ await d.removeEntry('_Projekt_Sicherungen', { recursive: true }); }catch(e){} }, [R1, pjVor]);
      await page.evaluate(() => { localStorage.removeItem('spektron-ich'); localStorage.removeItem('spektron-liste-ansicht'); });
      r.band = await page.locator('#uebungBand').count();
      return r;
    };
    const neu = await stand('/pz/');
    assert.equal(neu.band, 0, 'ohne Übung kein Band');
    assert.equal(neu.offenUnveraendert, true, 'Projekt öffnen schreibt nichts');
    assert.match(neu.fortschritt, /2 Projekte im Büro/);
    if (altRoot){
      const alt = await stand('/alt/');
      for (const k of ['liste', 'fortschritt', 'durchlauf', 'auslastung', 'offenUnveraendert', 'pjNachher']) assert.equal(neu[k], alt[k], `ohne Übung wie vor diesem Zweig: ${k}`);
    }
    // „Heute für dich“ (mit Kürzel und ohne): kleiner Link zur Übung
    await page.evaluate(() => localStorage.setItem('spektron-ich', 'Ric'));
    await page.goto(url('/pz/')); await listeFertig(); await page.locator('#heuteLink').click();
    assert.equal(await page.locator('[data-uebung]').count(), 1, 'Link auf der Startseite');
    assert.match(await page.locator('.heute-uebung').textContent(), /Übung: ein Brandschaden zum Üben/);
    vorher = await abbild();   // Stand nach Teil 0 (die Änderung dort legt wie immer „BITTE NICHT ANFASSEN.txt“ an) – ab hier byte-gleich
    await page.evaluate(() => { localStorage.removeItem('spektron-ich'); localStorage.removeItem('spektron-uebung-zaehler:ric'); });
    await page.reload(); await listeFertig();

    // 1.74.1: „Wer bist du?“ mit Esc geschlossen – der Knopf geht danach wieder
    await page.locator('#btnMehr').click(); await page.locator('#btnUebung').click(); await page.locator('#dYes', { hasText: 'Anlegen und wechseln' }).click();
    await page.locator('#uebIch').waitFor(); await page.keyboard.press('Escape'); await page.locator('#uebIch').waitFor({ state: 'detached' });

    // ---- 1. Anlegen (ohne „Ich bin …“) ----
    await page.locator('#btnMehr').click();
    assert.equal(await page.locator('#btnUebung').textContent(), '🎓 Übung: ein Brandschaden zum Üben');
    await page.locator('#btnUebung').click(); await page.locator('#dYes').waitFor();
    assert.match(await page.locator('#dialog').textContent(), /Übungsordner anlegen und dorthin wechseln\? Deine echten Projekte siehst du erst wieder nach ‚Übung beenden‘\./);
    await page.locator('#dYes', { hasText: 'Anlegen und wechseln' }).click();
    await page.locator('#uebIch').waitFor();
    assert.match(await page.locator('#dialog h3').textContent(), /Wer bist du\?/);
    await page.locator('#uebIch').selectOption('Ric'); await page.locator('#dYes', { hasText: 'Weiter' }).click();
    await page.locator('#uebungBand').waitFor({ timeout: 20000 });
    await page.waitForFunction(n => document.querySelector('.proj.active')?.dataset.name === n, RUNDE1, { timeout: 15000 });
    assert.equal((await page.locator('#uebungBand').textContent()).replace(/\s+/g, ' ').trim(), 'ÜBUNG – du arbeitest im Übungsordner·Übung zurücksetzen·Übung beenden');
    assert.equal(await page.locator('#archiveName').textContent(), 'Übung Ric');
    assert.deepEqual(await page.locator('.proj').evaluateAll(es => es.map(e => e.dataset.name)), [RUNDE1], 'Liste nur die Übung');
    await page.waitForFunction(() => /Übung bereit: 26\.9901 ÜBUNG Musterstraße Musterstadt Ric/.test(document.getElementById('banner').textContent), null, { timeout: 10000 });
    assert.equal(await page.evaluate(() => localStorage.getItem('spektron-ich')), 'Ric', '„Ich bin …“ gesetzt');
    for (let i = 0; i < 50 && !geoeffnet.some(u => /\/aidkit\/#uebung$/.test(u)); i++) await page.waitForTimeout(100);
    assert.ok(geoeffnet.some(u => /\/aidkit\/#uebung$/.test(u)), 'Handbuch beim Kapitel „uebung“ geöffnet: ' + geoeffnet.join(', '));
    assert.equal(await kv('archiv'), 'Übung Ric'); assert.equal(await kv('archiv-echt'), 'Mosaik Archivordner');
    assert.deepEqual(await liste('_Spektron-Uebung'), ['Übung Ric/']);
    assert.deepEqual(await liste('_Spektron-Uebung', 'Übung Ric'), [RUNDE1 + '/', ...KOPIEN], 'Kopien (1.62: mit BelegKit-Einstellungen), keine Unterschriften/_TeamKit');
    for (const n of KOPIEN){ assert.ok(await hash(n)); assert.equal(await hash('_Spektron-Uebung', 'Übung Ric', n), await hash(n), 'Kopie byte-gleich: ' + n); }
    const U1 = ['_Spektron-Uebung', 'Übung Ric', RUNDE1];
    assert.deepEqual(await liste(...U1), ['Emails/', 'Fotos/', 'Laboraufträge/', 'Laborergebnisse/', 'Mitteilungen/', 'Pläne/', 'Rechnung Labore/', '_Spektron/']);
    assert.deepEqual(await liste(...U1, '_Spektron'), ['BITTE NICHT ANFASSEN.txt', 'BelegKit/', 'LabelKit/', '_Projekt.json', '_Projekt_Sicherungen/'], 'wie jedes Spektron-Projekt (Sicherung von project-store.js); 1.62: BelegKit/');
    assert.equal(await liste(...U1, 'Abrechnung'), null, 'kein alter Ort „Abrechnung“');
    const pj = JSON.parse((await liesDatei(...U1, '_Spektron', '_Projekt.json')).text);
    assert.equal(pj.uebung, true); assert.equal(pj.format, 'mosaik-projekt'); assert.equal(pj.projektnummer, '26.9901'); assert.equal(pj.schadenort, 'ÜBUNG Musterstraße Musterstadt');
    assert.equal(pj.sachverstaendiger, 'Rita Beispiel'); assert.equal(pj.schadennummer, 'ÜBUNG-0001');
    for (const k of ['objekt', 'nutzung', 'auftraggeber', 'schadendatum', 'ortstermin', 'sachverstaendiger']) assert.ok(pj[k], 'Pflichtangabe ' + k);
    assert.equal(await page.locator('#pflichtFehlt:visible').count(), 0, 'keine fehlende Pflichtangabe');
    const lkd = JSON.parse((await liesDatei(...U1, '_Spektron', 'LabelKit', '26.9901_Daten.json')).text);
    assert.equal(lkd.projekt.nr, '26.9901'); assert.equal(lkd.proben.length, 3); assert.equal(lkd.asbestProben.length, 1);
    // 1.63 (Z-T10): Probenahmedatum JJJJ-MM-TT wie LabelKits eigene Proben; Brandgeruch-Datum TT.MM.JJJJ (so schreibt LabelKit es)
    assert.ok([...lkd.proben, ...lkd.asbestProben].every(p => p.datum === pj.ortstermin), 'Probenahmedatum = Ortstermin (JJJJ-MM-TT)');
    if (lkd.brandgeruchProben.length) assert.equal(lkd.brandgeruchDatum, pj.ortstermin.split('-').reverse().join('.'));
    const fotos = await liste(...U1, 'Fotos'), tag = pj.ortstermin.replace(/-/g, '');
    assert.deepEqual(fotos, [0, 1, 2, 3, 4, 5, 6, 7].map(i => `IMG_${tag}_${1000 + i}.jpg`));
    for (const f of fotos){ const d = await liesDatei(...U1, 'Fotos', f); assert.deepEqual(d.bytes.slice(0, 3), [0xff, 0xd8, 0xff], 'JPEG ' + f); assert.ok(d.size > 15000 && d.size < 200000, `Größe ${f}: ${d.size}`); }
    const dim = await page.evaluate(async t => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'); for (const x of t) d = await d.getDirectoryHandle(x);
      const b = await createImageBitmap(await (await d.getFileHandle((await (async () => { for await (const [n] of d.entries()) return n; })()))).getFile()); return [b.width, b.height]; }, [...U1, 'Fotos']);
    assert.deepEqual(dim, [1600, 1200]);
    assert.match((await liesDatei(...U1, 'Pläne', 'Grundriss EG ÜBUNG.svg')).text, /ÜBUNG – erfundener Grundriss EG, Musterstraße 12/);
    // 1.62: Zeitdatei des erfundenen Probenehmers – nur im BelegKit-Ort der Runde, genau wie BelegKit schreibt
    assert.deepEqual(await liste(...U1, '_Spektron', 'BelegKit'), ['Aufwand_MUSTER.json']);
    const mz = { format: 'aufwandkit-zeiten', version: 1, projekt: '26.9901', kuerzel: 'MUSTER', eintraege: [{ id: 'uebung-pn-1', datum: pj.ortstermin, art: 'ort', rolle: 'Probenehmer',
      stunden: '5', km: '', spesen: '1', hotelAnzahl: '', hotelBetrag: '', notiz: 'ÜBUNG – vorbereitet (erfundener Probenehmer)' }] };
    assert.equal((await liesDatei(...U1, '_Spektron', 'BelegKit', 'Aufwand_MUSTER.json')).text, JSON.stringify(mz, null, 2) + '\n', 'Zeitdatei MUSTER');
    // Kachel „Abrechnung“ liest nur gespeicherte Stände – unverändert
    await page.waitForFunction(() => /\S/.test(document.querySelector('[data-kachel="abrechnung"] [data-ktext]')?.textContent || ''), null, { timeout: 10000 });
    assert.equal((await page.locator('[data-kachel="abrechnung"] [data-ktext]').textContent()).trim(), 'Noch keine Zeiten erfasst', 'Kachel „Abrechnung“ unverändert');
    assert.deepEqual(await abbild(), vorher, 'echtes Archiv unverändert (bis auf _Spektron-Uebung)');

    // ---- 2. Echtes LabelKit öffnet die Vorlage ----
    if (lkDa){
      const lk = await ctx.newPage();
      await lk.goto(url('/labelkit/#projekt=' + encodeURIComponent(RUNDE1)));
      await lk.waitForFunction(() => typeof PROJEKTORDNER !== 'undefined' && PROJEKTORDNER.state.proj?.nr === '26.9901', null, { timeout: 20000 });
      await lk.locator('#lk-kacheln .lk-kachel[data-art]').first().waitFor();
      const kacheln = await lk.locator('#lk-kacheln .lk-kachel[data-art]').evaluateAll(es => es.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
      assert.ok(kacheln.some(t => /^PAK-Wischproben ?3 erfasst/.test(t)), 'Kachel PAK: ' + kacheln.join(' | '));
      assert.ok(kacheln.some(t => /^Asbestproben ?1 erfasst/.test(t)), 'Kachel Asbest: ' + kacheln.join(' | '));
      assert.ok(kacheln.every(t => !/unvollständig/.test(t)), 'keine Kachel „unvollständig“: ' + kacheln.join(' | '));
      if (lkd.brandgeruchProben.length) assert.ok(kacheln.some(t => /^Brandgeruch ?3 erfasst/.test(t)), 'Kachel Brandgeruch: ' + kacheln.join(' | '));
      await lk.close();
      assert.deepEqual(await kv('zuletzt'), [RUNDE1, R1], 'LabelKit führt die Übung in „zuletzt“');
    }
    // ---- 2b. Echtes BelegKit im Übungsprojekt (1.62): MUSTER unter „Alle Kollegen“, Einstellungen aus der Kopie ----
    if (awDa){
      const aw = await ctx.newPage();
      await aw.goto(url('/aufwandkit/?projekt=' + encodeURIComponent(RUNDE1)));
      await aw.waitForFunction(() => /›/.test(document.getElementById('projekt').textContent), null, { timeout: 20000 });
      await aw.locator('button[data-tab="zeiten"]').waitFor({ timeout: 15000 }); await aw.locator('button[data-tab="zeiten"]').click();
      await aw.locator('#kollegen table').waitFor({ timeout: 10000 });
      const kol = await aw.locator('#kollegen tbody tr').evaluateAll(rs => rs.map(r => [...r.cells].map(c => c.textContent.trim())));
      const muster = kol.find(z => z[0] === 'MUSTER');
      assert.ok(muster, 'Alle Kollegen: MUSTER – ' + JSON.stringify(kol));
      assert.equal(muster[1], '5', 'MUSTER: 5 Std. Ortstermin – ' + JSON.stringify(muster));
      await aw.locator('button[data-tab="einst"]').click();
      assert.match(await aw.locator('#inhalt .kopfzeile .m').first().textContent(), /gilt für alle Projekte · _AufwandKit-Einstellungen\.json im Archivordner/, 'Einstellungen aus der Kopie');
      await aw.locator('button[data-tab="abrechnung"]').click();
      const abr = (await aw.locator('#inhalt').textContent()).replace(/\s+/g, ' ');
      assert.doesNotMatch(abr, /keiner Position zugeordnet/, 'kein Asbest-Hinweis');
      assert.match(abr, /2\.010 ?Asbestanalyse\(n\) ?LabelKit: 1 Asbest – Materialproben ?1/, 'Asbest auf der Position aus den kopierten Einstellungen');
      assert.match(abr, /1\.006 ?Probenehmer ?Zeiten \(Ortstermin\) ?5 ?Std\./, 'Probenehmer 5 Std. in Titel 1');
      await aw.close();
      assert.deepEqual(await liste(...U1, '_Spektron', 'BelegKit'), ['Aufwand_MUSTER.json'], 'BelegKit öffnen schreibt nichts');
      assert.equal(await hash('_Spektron-Uebung', 'Übung Ric', '_AufwandKit-Einstellungen.json'), await hash('_AufwandKit-Einstellungen.json'), 'Kopie unverändert');
    }

    // ---- 2c. 1.63: zweiter Ortstermin – „Fotos für Termin 2 anlegen“ (Z-T4), FotoKit erkennt den Ordner, LabelKit ohne gelbe Datumszeile ----
    {
      const heuteIso = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
      const ORD2 = `fotos Ric ${heuteIso.slice(8, 10)}.${heuteIso.slice(5, 7)}`, tag2 = heuteIso.replace(/-/g, '');
      const FOTOS2 = [0, 1, 2, 3].map(i => `IMG_${tag2}_${2000 + i}.jpg`), fotos8 = await liste(...U1, 'Fotos');
      assert.equal(await page.locator('#uebFotos2').count(), 0, 'ohne zweiten Termin kein Knopf');
      // Termin 2 wie der Kollege: Projektdaten → „+ Weiterer Ortstermin“ → Bezeichnung, Datum (erst dann gespeichert)
      if (!await page.locator('#pjBox').evaluate(d => d.open)) await page.locator('#pjBox > summary').click();
      await page.locator('#otNeu').click(); await page.locator('#pj_ot_t2_datum').waitFor();
      await page.locator('#pj_ot_t2_bezeichnung').fill('Freimessung');
      assert.equal(await page.locator('#uebFotos2').count(), 0, 'Termin ohne Datum (Entwurf): kein Knopf');
      await page.locator('#pj_ot_t2_datum').fill(heuteIso);
      await page.locator('#uebFotos2').waitFor({ timeout: 15000 });
      assert.equal((await page.locator('#uebungBand').textContent()).replace(/\s+/g, ' ').trim(), 'ÜBUNG – du arbeitest im Übungsordner·Fotos für Termin 2 anlegen·Übung zurücksetzen·Übung beenden');
      const pj2 = JSON.parse((await liesDatei(...U1, '_Spektron', '_Projekt.json')).text);
      assert.deepEqual(pj2.weitereOrtstermine.map(t => [t.id, t.datum, t.bezeichnung]), [['t2', heuteIso, 'Freimessung']]);
      // zweites Fenster mit demselben Stand: Knopf da – nach dem Anlegen im ersten ist es veraltet und darf nichts doppelt schreiben
      const alt = await ctx.newPage();
      await alt.goto(url('/pz/')); await alt.locator('#uebungBand').waitFor();
      await alt.waitForFunction(n => document.querySelector('.proj.active')?.dataset.name === n, RUNDE1, { timeout: 15000 }).catch(async () => { await alt.locator(`.proj[data-name="${RUNDE1}"]`).click(); });
      await alt.locator('#uebFotos2').waitFor({ timeout: 15000 });
      await page.bringToFront();
      await page.locator('#uebFotos2').click();
      await page.waitForFunction(o => document.getElementById('banner').textContent.includes(`4 Übungsfotos in „Fotos/${o}“ angelegt – in FotoKit dem Termin zuordnen.`), ORD2, { timeout: 15000 });
      assert.deepEqual(await liste(...U1, 'Fotos'), [...fotos8, ORD2 + '/'].sort(), 'nur der neue Unterordner in „Fotos“');
      assert.deepEqual(await liste(...U1, 'Fotos', ORD2), FOTOS2);
      for (const f of FOTOS2){ const d = await liesDatei(...U1, 'Fotos', ORD2, f); assert.deepEqual(d.bytes.slice(0, 3), [0xff, 0xd8, 0xff], 'JPEG ' + f); assert.ok(d.size > 15000 && d.size < 200000, `Größe ${f}: ${d.size}`); }
      await page.waitForFunction(() => !document.getElementById('uebFotos2'), null, { timeout: 5000 });
      const h0 = await Promise.all(FOTOS2.map(f => hash(...U1, 'Fotos', ORD2, f)));
      const banner = pg => pg.locator('#banner').textContent();
      const leeren = pg => pg.evaluate(() => { document.getElementById('banner').textContent = ''; });   // alte Meldung weg, damit das Warten die neue sieht
      await alt.bringToFront(); await leeren(alt); await alt.locator('#uebFotos2').click({ noWaitAfter: true }).catch(() => {});   // Fokus kann den Knopf schon entfernt haben
      await alt.waitForFunction(() => /\S/.test(document.getElementById('banner').textContent) || !document.getElementById('uebFotos2'), null, { timeout: 10000 }); await alt.waitForTimeout(500);
      assert.ok(!(await banner(alt)).includes('angelegt –'), 'zweites Fenster legt nichts an: ' + await banner(alt));
      if (/gibt es schon/.test(await banner(alt))) assert.match(await banner(alt), new RegExp(`„Fotos/${ORD2.replace(/\./g, '\\.')}“ gibt es schon – nichts angelegt\.`));
      assert.equal(await alt.locator('#uebFotos2').count(), 0, 'zweites Fenster: Knopf weg');
      assert.deepEqual(await Promise.all(FOTOS2.map(f => hash(...U1, 'Fotos', ORD2, f))), h0, 'nichts überschrieben');
      // gleicher Name in anderer Schreibweise (Windows: Groß/klein egal) zählt als vorhanden – Knopf erscheint nicht, nichts hineingeschrieben
      const fotosDirTun = (was, o) => page.evaluate(async ([U1, was, o]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'); for (const x of [...U1, 'Fotos']) d = await d.getDirectoryHandle(x);
        if (was === 'weg') await d.removeEntry(o, { recursive: true }); else await d.getDirectoryHandle(o, { create: true }); }, [U1, was, o]);
      await fotosDirTun('weg', ORD2);
      await alt.evaluate(() => window.dispatchEvent(new Event('focus'))); await alt.locator('#uebFotos2').waitFor({ timeout: 10000 });   // Ordner fehlt → Knopf
      await fotosDirTun('an', ORD2.toUpperCase());
      await leeren(alt); await alt.locator('#uebFotos2').click();
      await alt.waitForFunction(() => /gibt es schon – nichts angelegt/.test(document.getElementById('banner').textContent), null, { timeout: 10000 });
      assert.deepEqual(await liste(...U1, 'Fotos', ORD2.toUpperCase()), [], 'nichts in den vorhandenen Ordner geschrieben');
      await fotosDirTun('weg', ORD2.toUpperCase());
      // nur in einer Runde mit Übungs-Kennzeichen: Projektdaten inzwischen ohne „uebung: true“ → nichts angelegt
      const pjText = (await liesDatei(...U1, '_Spektron', '_Projekt.json')).text;
      await alt.evaluate(() => window.dispatchEvent(new Event('focus'))); await alt.locator('#uebFotos2').waitFor({ timeout: 10000 });
      // „focus“ liest auch die Projektdaten neu. Ist das erst nach dem Schreiben unten fertig, sieht es „uebung: false“ und nimmt den
      // Knopf vor dem Klick weg (CI-Lauf 14.12.2026 auf main, Zeitfrage). Darum erst abwarten, bis das Neulesen durch ist.
      await alt.waitForTimeout(1500); await alt.locator('#uebFotos2').waitFor({ timeout: 10000 });
      const pjSchreiben = t => page.evaluate(async ([U1, t]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'); for (const x of [...U1, '_Spektron']) d = await d.getDirectoryHandle(x);
        const w = await (await d.getFileHandle('_Projekt.json')).createWritable(); await w.write(t); await w.close(); }, [U1, t]);
      await pjSchreiben(JSON.stringify({ ...JSON.parse(pjText), uebung: false }, null, 2));
      await leeren(alt); await alt.locator('#uebFotos2').click();
      await alt.waitForFunction(() => /Fotos für Termin 2 nicht angelegt: .*Projektdaten ohne Übungs-Kennzeichen – nichts angelegt/.test(document.getElementById('banner').textContent), null, { timeout: 10000 });
      assert.deepEqual(await liste(...U1, 'Fotos'), fotos8, 'ohne Kennzeichen: kein Ordner');
      await pjSchreiben(pjText);
      await alt.close();
      // wieder anlegen – dieselben Fotos wie beim ersten Mal (gleiche Rechnung)
      await page.bringToFront(); await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.locator('#uebFotos2').waitFor({ timeout: 10000 }); await leeren(page); await page.locator('#uebFotos2').click();
      await page.waitForFunction(() => /4 Übungsfotos in/.test(document.getElementById('banner').textContent), null, { timeout: 15000 });
      assert.deepEqual(await Promise.all(FOTOS2.map(f => hash(...U1, 'Fotos', ORD2, f))), h0, 'gleiche Fotos');
      // abgebrochener Lauf (Fotos fehlen, eine leere Datei): Knopf erscheint wieder und ergänzt nur die fehlenden; vorhandene bleiben byte-gleich
      const ordTun = (was, f) => page.evaluate(async ([U1, o, was, f]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'); for (const x of [...U1, 'Fotos', o]) d = await d.getDirectoryHandle(x);
        if (was === 'weg') await d.removeEntry(f); else { const w = await (await d.getFileHandle(f, { create: true })).createWritable(); await w.write(was === 'leer' ? '' : 'fremd'); await w.close(); } }, [U1, ORD2, was, f]);
      const knopfNachFokus = async () => { await leeren(page); await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.locator('#uebFotos2').waitFor({ timeout: 10000 }); };
      await ordTun('weg', FOTOS2[2]); await ordTun('weg', FOTOS2[3]); await ordTun('leer', FOTOS2[1]);
      await knopfNachFokus(); await page.locator('#uebFotos2').click();
      await page.waitForFunction(o => document.getElementById('banner').textContent.includes(`3 Übungsfotos in „Fotos/${o}“ angelegt (1 war schon da) – in FotoKit dem Termin zuordnen.`), ORD2, { timeout: 15000 });
      assert.deepEqual(await liste(...U1, 'Fotos', ORD2), FOTOS2);
      assert.deepEqual(await Promise.all(FOTOS2.map(f => hash(...U1, 'Fotos', ORD2, f))), h0, 'ergänzt: gleiche Fotos, das vorhandene unverändert');
      // fremde Datei im Ordner: nie anfassen – kein Knopf, nichts geschrieben
      await ordTun('weg', FOTOS2[3]); await ordTun('fremd', 'notiz.txt');
      await leeren(page); await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.waitForTimeout(1500);
      assert.equal(await page.locator('#uebFotos2').count(), 0, 'fremde Datei im Ordner: kein Knopf');
      assert.deepEqual(await liste(...U1, 'Fotos', ORD2), [...FOTOS2.slice(0, 3), 'notiz.txt'].sort());
      await ordTun('weg', 'notiz.txt');
      await knopfNachFokus(); await page.locator('#uebFotos2').click();
      await page.waitForFunction(o => document.getElementById('banner').textContent.includes(`1 Übungsfoto in „Fotos/${o}“ angelegt (3 waren schon da)`), ORD2, { timeout: 15000 });
      assert.deepEqual(await Promise.all(FOTOS2.map(f => hash(...U1, 'Fotos', ORD2, f))), h0, 'gleiche Fotos');
      await page.waitForFunction(() => !document.getElementById('uebFotos2'), null, { timeout: 5000 });
      assert.deepEqual(await abbild(), vorher, 'echtes Archiv unverändert (bis auf _Spektron-Uebung)');
      // echtes FotoKit: Termin des neuen Ordners „Datum im Ordnernamen“
      if (fkDa){
        const fk = await ctx.newPage();
        await fk.goto(url('/bildumbenenner/index.html#projekt=' + encodeURIComponent(RUNDE1)));
        await fk.waitForFunction(o => [...document.querySelectorAll('#list .fk-ordner')].some(e => e.querySelector('.o-name')?.textContent === o && e.querySelector('.o-frage')), ORD2, { timeout: 25000 });
        const kopf = await fk.locator('#list .fk-ordner').evaluateAll((es, o) => es.filter(e => e.querySelector('.o-name').textContent === o).map(e => e.querySelector('.o-frage').textContent.replace(/\s+/g, ' ').trim())[0], ORD2);
        assert.match(kopf, new RegExp(`Ortstermin am ${heuteIso.slice(8, 10)}\\.${heuteIso.slice(5, 7)}\\.${heuteIso.slice(0, 4)} \\(Freimessung\\)\\? \\(Datum im Ordnernamen\\)`), 'FotoKit: ' + kopf);
        assert.equal(await fk.locator('#list .row').count(), 12, '8 + 4 Fotos');
        await fk.close();
      }
      // echtes LabelKit mit zwei Terminen: keine gelbe Zeile „Probenahmedatum passt zu keinem Ortstermin“ (Vorlage JJJJ-MM-TT)
      if (lkDa){
        const lk = await ctx.newPage();
        await lk.goto(url('/labelkit/#projekt=' + encodeURIComponent(RUNDE1)));
        await lk.waitForFunction(() => typeof PROJEKTORDNER !== 'undefined' && PROJEKTORDNER.state.proj?.nr === '26.9901', null, { timeout: 20000 });
        await lk.waitForFunction(() => typeof ortstermineAlle === 'function' && ortstermineAlle().length === 2, null, { timeout: 15000 });
        await lk.locator('#lk-kacheln .lk-kachel[data-art]').first().waitFor();
        for (const art of ['pak', 'asbest']){
          await lk.locator(`#lk-kacheln .lk-kachel[data-art="${art}"]`).click(); await lk.waitForTimeout(400);
          assert.equal(await lk.evaluate(a => typeof datumOhneTermin === 'function' ? datumOhneTermin(a).length : -1, art), 0, 'LabelKit: kein Probendatum ohne Termin (' + art + ')');
        }
        assert.doesNotMatch(await lk.evaluate(() => document.body.innerText), /Probenahmedatum passt zu keinem Ortstermin/, 'keine gelbe Datumszeile');
        await lk.close();
      }
      assert.deepEqual(await abbild(), vorher, 'echtes Archiv unverändert nach FotoKit/LabelKit');
    }

    // ---- 3. Übung beenden ----
    await page.locator('#uebEnde').click();
    await page.waitForFunction(() => !document.getElementById('uebungBand'), null, { timeout: 15000 }); await listeFertig();
    assert.equal(await page.locator('#archiveName').textContent(), 'Mosaik Archivordner');
    assert.equal(await page.locator('.ansichten [data-ansicht=tisch]').getAttribute('aria-pressed'), 'true', 'nach der Übung wieder der eigene Tisch');
    await page.locator('.ansichten [data-ansicht=alle]').click();
    assert.deepEqual((await page.locator('.proj').evaluateAll(es => es.map(e => e.dataset.name))).sort(), [R1, R2]);
    assert.equal(await kv('archiv'), 'Mosaik Archivordner'); assert.equal(await kv('archiv-echt'), null, 'archiv-echt gelöscht');
    assert.deepEqual(await kv('zuletzt'), [R1], '„zuletzt“ ohne Übungsnamen, Format: Liste von Namen');
    const andere = await page.locator('#list').evaluate(l => [...l.querySelectorAll('.group')].filter(g => /Andere Ordner/.test(g.textContent)).map(g => g.nextElementSibling.textContent));
    assert.deepEqual(andere, ['_Spektron-Unterschriften · _TeamKit'], '„Andere Ordner“ ohne _Spektron-Uebung');
    assert.ok((await liste(...U1, '_Spektron', 'LabelKit')).includes('26.9901_Daten.json'), 'Beenden löscht nichts');
    assert.deepEqual(await abbild(), vorher);

    // ---- 4. Fortsetzen ----
    await page.locator('#btnMehr').click(); await page.locator('#btnUebung').click(); await page.locator('#dYes').waitFor();
    assert.match(await page.locator('#dialog').textContent(), /Deine Übung „26\.9901 ÜBUNG Musterstraße Musterstadt Ric“ ist noch da\. Dorthin wechseln\?/);
    await page.locator('#dYes', { hasText: 'Wechseln' }).click();
    await page.locator('#uebungBand').waitFor(); await page.waitForFunction(n => document.querySelector('.proj.active')?.dataset.name === n, RUNDE1);
    assert.deepEqual(await liste('_Spektron-Uebung', 'Übung Ric'), [RUNDE1 + '/', ...KOPIEN], 'nichts neu angelegt');

    // ---- 5. Zurücksetzen mit Gegenfällen ----
    const G_NAME = '26.9901-Kopie ÜBUNG Musterstraße Musterstadt Ric', G_OHNE = '26.9901 ÜBUNG ohne Kennzeichen Ric', G_LUC = '26.9901 ÜBUNG Musterstraße Musterstadt Luc';
    await page.evaluate(async ([a, b, c]) => {
      const A = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'), U = await A.getDirectoryHandle('_Spektron-Uebung');
      const put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const mk = async (eltern, name, pj) => { const p = await eltern.getDirectoryHandle(name, { create: true }); const s = await p.getDirectoryHandle('_Spektron', { create: true }); await put(s, '_Projekt.json', JSON.stringify(pj)); };
      const ric = await U.getDirectoryHandle('Übung Ric');
      await mk(ric, a, { format: 'mosaik-projekt', version: 1, uebung: true });
      await mk(ric, b, { format: 'mosaik-projekt', version: 1 });
      await mk(await U.getDirectoryHandle('Übung Luc', { create: true }), c, { format: 'mosaik-projekt', version: 1, uebung: true });
    }, [G_NAME, G_OHNE, G_LUC]);
    const skalen = (await liesDatei('_Spektron-Skalen.json')).text, maText = (await liesDatei('_Spektron-Mitarbeiter.json')).text;
    // 1.62: Einstellungen fehlen im Archiv → alte Kopie weg; jemand mit App-Kürzel „Muster“ → keine Zeitdatei (Kürzel-Schutz)
    await page.evaluate(async ma => { const A = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'); await A.removeEntry('_Spektron-Skalen.json'); await A.removeEntry('_AufwandKit-Einstellungen.json');
      const o = JSON.parse(ma); o.personen.push({ ordnerKuerzel: 'Mus', appKuerzel: 'Muster', name: 'Max Erfunden', aktiv: true });
      const w = await (await A.getFileHandle('_Spektron-Mitarbeiter.json')).createWritable(); await w.write(JSON.stringify(o, null, 2)); await w.close(); }, maText);
    await page.locator('#uebReset').click(); await page.locator('#dYes').waitFor();
    const frage = await page.locator('#dialog').textContent();
    assert.match(frage, /Gelöscht werden in _Spektron-Uebung\\Übung Ric/); assert.match(frage, /26\.9901 ÜBUNG Musterstraße Musterstadt Ric/);
    assert.match(frage, /Bleibt liegen.*26\.9901-Kopie ÜBUNG.*heißt nicht „26\.99NN ÜBUNG …“.*26\.9901 ÜBUNG ohne Kennzeichen Ric – Projektdaten ohne Übungs-Kennzeichen/s);
    assert.match(frage, /neue Runde an: 26\.9902 ÜBUNG Musterstraße Musterstadt Ric/);
    await page.locator('#dYes', { hasText: 'Zurücksetzen' }).click();
    await page.waitForFunction(() => /Übung zurückgesetzt/.test(document.getElementById('banner').textContent), null, { timeout: 20000 });
    await page.waitForFunction(n => document.querySelector('.proj.active')?.dataset.name === n, RUNDE2);
    assert.deepEqual(await liste('_Spektron-Uebung', 'Übung Ric'), [G_OHNE + '/', G_NAME + '/', RUNDE2 + '/', '_Spektron-BerichtKit.json', '_Spektron-Mitarbeiter.json'].sort(), 'nur die Runde gelöscht; Skalen und BelegKit-Einstellungen fehlen im Archiv → alte Kopien weg');
    assert.equal(await liste('_Spektron-Uebung', 'Übung Ric', RUNDE2, '_Spektron', 'BelegKit'), null, 'Kürzel-Schutz: „Muster“ in der Mitarbeiterliste → keine Zeitdatei, kein BelegKit-Ordner');
    await page.evaluate(async ([skalen, ma, einst]) => { const A = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
      for (const [n, t] of [['_Spektron-Skalen.json', skalen], ['_Spektron-Mitarbeiter.json', ma], ['_AufwandKit-Einstellungen.json', einst]]){ const w = await (await A.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); } }, [skalen, maText, EINST_TEXT]);
    assert.deepEqual(await liste('_Spektron-Uebung', 'Übung Luc'), [G_LUC + '/'], 'fremdes Kürzel unberührt');
    assert.equal(JSON.parse((await liesDatei('_Spektron-Uebung', 'Übung Ric', RUNDE2, '_Spektron', '_Projekt.json')).text).schadennummer, 'ÜBUNG-0002');
    assert.ok(await liesDatei('_Spektron-Uebung', 'Übung Ric', RUNDE2, '_Spektron', 'LabelKit', '26.9902_Daten.json'));
    assert.deepEqual(await abbild(), vorher);

    // ---- 6. Zwei Fenster: Beenden im einen, Zurücksetzen im anderen (Wettlauf) – nichts landet im echten Archiv ----
    const zwei = await ctx.newPage();
    await zwei.goto(url('/pz/')); await zwei.locator('#uebungBand').waitFor();
    assert.equal(await zwei.locator('#archiveName').textContent(), 'Übung Ric', 'neues Fenster öffnet die Übung mit Band');
    await page.locator('#uebEnde').click();
    await page.waitForFunction(() => !document.getElementById('uebungBand'), null, { timeout: 15000 });
    await zwei.bringToFront();
    await Promise.all([zwei.evaluate(() => window.dispatchEvent(new Event('focus'))), zwei.locator('#uebReset').click().catch(() => {})]);
    if (await zwei.locator('#dYes', { hasText: 'Zurücksetzen' }).waitFor({ timeout: 3000 }).then(() => true, () => false)) await zwei.locator('#dYes', { hasText: 'Zurücksetzen' }).click();
    await zwei.waitForTimeout(1500); await zwei.evaluate(() => window.dispatchEvent(new Event('focus')));
    await zwei.waitForFunction(() => !document.getElementById('uebungBand') && document.getElementById('archiveName').textContent === 'Mosaik Archivordner', null, { timeout: 15000 });
    assert.deepEqual(await abbild(), vorher, 'Wettlauf Beenden/Zurücksetzen: echtes Archiv unverändert');
    assert.deepEqual(await liste('_Spektron-Uebung', 'Übung Ric'), [G_OHNE + '/', G_NAME + '/', RUNDE2 + '/', '_Spektron-BerichtKit.json', '_Spektron-Mitarbeiter.json'].sort(), 'Übungsordner unverändert');
    // altes Fenster (echtes Archiv) folgt in die Übung, wenn sie woanders beginnt
    await page.bringToFront(); await page.locator('#btnMehr').click(); await page.locator('#btnUebung').click(); await page.locator('#dYes', { hasText: 'Wechseln' }).click();
    await page.locator('#uebungBand').waitFor();
    await zwei.bringToFront(); await zwei.evaluate(() => window.dispatchEvent(new Event('focus')));
    await zwei.locator('#uebungBand').waitFor({ timeout: 15000 });
    // „Ich bin …“ leer: Zurücksetzen verweigert
    await page.evaluate(() => localStorage.removeItem('spektron-ich'));
    await page.bringToFront(); await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.waitForTimeout(800);
    await page.locator('#uebReset').click(); await page.locator('#dYes', { hasText: 'OK' }).waitFor({ timeout: 8000 }).catch(async e => { console.log(await page.locator('#banner').textContent(), await page.evaluate(() => [document.getElementById('archiveName').textContent, !!document.getElementById('uebungBand')])); throw e; });
    assert.match(await page.locator('#dialog').textContent(), /niemand bei „Ich bin …“ gewählt/); await page.locator('#dYes').click();
    await page.evaluate(() => localStorage.setItem('spektron-ich', 'Ric'));
    // Hand-Wahl beendet die Übung; das andere Fenster folgt beim Zurückkommen
    await page.evaluate(async () => { const A = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'); window.showDirectoryPicker = async () => A; });
    await page.locator('#btnArchive').click();
    await page.waitForFunction(() => !document.getElementById('uebungBand') && document.getElementById('archiveName').textContent === 'Mosaik Archivordner', null, { timeout: 15000 });
    assert.equal(await kv('archiv-echt'), null, 'Hand-Wahl: archiv-echt gelöscht'); assert.equal(await kv('archiv'), 'Mosaik Archivordner');
    assert.ok(!(await kv('zuletzt') || []).some(n => /^26\.99\d\d ÜBUNG /.test(n)), 'Hand-Wahl: „zuletzt“ ohne Übung');
    await zwei.bringToFront(); await zwei.evaluate(() => window.dispatchEvent(new Event('focus')));
    await zwei.waitForFunction(() => !document.getElementById('uebungBand') && document.getElementById('archiveName').textContent === 'Mosaik Archivordner', null, { timeout: 15000 });
    await zwei.close();
    // Fenster ohne Übung bleibt still: Fokus liest nichts Neues
    await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.waitForTimeout(400);
    assert.equal(await page.locator('#uebungBand').count(), 0);

    // ---- 7. Echtes Archiv byte-gleich, keine Skriptfehler ----
    assert.deepEqual(await abbild(), vorher, 'echtes Archiv byte-gleich (alle Dateien) bis auf _Spektron-Uebung');
    assert.deepEqual(errors, []);
    console.log(`OK (${name}): ohne Übung wie 1.62.1${altRoot ? '' : ' (Vergleich übersprungen)'}, anlegen (mit BelegKit-Einstellungen und Probenehmer MUSTER), ${lkDa ? 'LabelKit öffnet die Vorlage, ' : ''}Fotos für Termin 2${fkDa ? ' (FotoKit: Datum im Ordnernamen)' : ''}, ${awDa ? 'BelegKit zeigt MUSTER und rechnet mit der Kopie, ' : ''}beenden, fortsetzen, zurücksetzen mit Gegenfällen, zweites Fenster, Hand-Wahl – Archiv byte-gleich`);
  }catch(e){
    console.error(e); console.error('Seitenfehler:', errors);
    console.log(`::error title=Browsertest Übung ${name}::${String(e && e.message || e).split('\n')[0]}`);
    process.exitCode = 1;
  }finally{ await browser.close(); server.close(); if (altRoot) fs.rmSync(altRoot, { recursive: true, force: true }); }
})();
