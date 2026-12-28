/* 1.73.0 „Mein Tisch“, „Mappe abgegeben“, einmaliges Aufräumen und Kalender im echten Browser (erfundene Projekte in OPFS).
   node tests/tisch-browser.cjs [chromium] · TISCH_BILDER=<Ordner> legt Bildschirmfotos ab */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const pw = require('playwright');
const root = path.join(__dirname, '..'), bilder = process.env.TISCH_BILDER || '';
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };
// Nummer, Ort, Stand, Ortstermin
const P = [['99.9041', 'Musterweg Fiktivstadt', 'neu', '2026-12-29'], ['99.9040', 'Testallee Beispielort', 'neu', '2026-12-28'], ['99.9039', 'Ohnedatum Testort', 'neu', ''],
  ['99.9038', 'Probenring Testheim', 'labor', '2026-12-22'], ['99.9036', 'Am Musterfeld Probedorf', 'labor', '2026-12-21'], ['99.9035', 'Laborgasse Testort', 'bericht', '2026-12-17'],
  ['99.9033', 'Beispielplatz Musterhausen', 'ergebnis', '2026-12-16'], ['99.9032', 'Zweitgasse Testort', 'ergebnis', '2026-12-16'], ['99.9031', 'Fiktivstr. Testdorf', 'mitteilung', '2026-12-14'],
  ['99.9029', 'Erfundener Weg Neustadt', 'versandt', '2026-12-10'], ['99.9027', 'Hallenstr. Musterau', 'mitteilung', '2026-12-09'], ['99.9022', 'Kirchplatz Probstadt', 'buero', '2026-12-03'],
  ['99.9014', 'Seestr. Fiktivau', 'mitteilung', '2026-11-24']];
const ordner = nr => { const x = P.find(p => p[0] === nr); return `${nr} ${x[1]} Mu`; };

(async () => {
  const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html');
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(''); }
    r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await pw[process.argv[2] || 'chromium'].launch(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox'] } : {});
  const errors = [];
  try{
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 1080 }, deviceScaleFactor: bilder ? 2 : 1, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { window.SPEKTRON_START_TEST = '99.9000'; localStorage.setItem('willkommen-gelesen', '1');
      window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'); });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.clock.install({ time: new Date('2026-12-28T09:00:00+01:00') });
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`); await page.waitForSelector('#btnInfo');
    await page.evaluate(async P => {
      const r = await navigator.storage.getDirectory(), a = await r.getDirectoryHandle('Mosaik Archivordner', { create: true });
      const sub = async (d, ...n) => { for (const x of n) d = await d.getDirectoryHandle(x, { create: true }); return d; };
      const put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
      window.T = { a, sub, put, lesen: async (o, n = '_Projekt.json') => JSON.parse(await (await (await (await a.getDirectoryHandle(o)).getFileHandle(n)).getFile()).text()) };
      await put(a, '_Spektron-Mitarbeiter.json', JSON.stringify({ format: 'spektron-mitarbeiter', version: 1, personen: [{ ordnerKuerzel: 'Mu', appKuerzel: 'Mu', name: 'Max Muster', aktiv: true }, { ordnerKuerzel: 'Ben', appKuerzel: 'Ben', name: 'Ben Test', aktiv: true }] }));
      for (const [nr, ort, z, t] of P){
        const d = await sub(a, `${nr} ${ort} Mu`), pj = { format: 'mosaik-projekt', version: 1, objekt: 'EFH, Musterweg 1', nutzung: 'Wohnen', auftraggeber: 'Muster Versicherung AG', schadendatum: '2026-11-01', ortstermin: t, sachverstaendiger: 'M. Muster', fremdesFeld: { bleibt: true } };
        if (z === 'versandt') pj.verteiler = { versicherung: { an: true, versandt: '2099-01-01' } };   // nach dem Dateidatum der Mitteilung
        await put(d, '_Projekt.json', JSON.stringify(pj)); if (z === 'neu') continue;
        await put(await sub(d, 'Laboraufträge'), `${nr}_PAK_${+t.slice(8)}.${+t.slice(5, 7)}.2026_Laborübergabe.xls`, 'x'); if (z === 'labor') continue;
        const l = await sub(d, 'Laborergebnisse'); await put(l, 'AR-1.pdf', '%PDF'); if (z === 'ergebnis') continue;
        const f = await (await l.getFileHandle('AR-1.pdf')).getFile();
        await put(l, '_Ergebnisse.json', JSON.stringify({ format: 'spektron-ergebnisse', version: 1, vollstaendig: true, offen: [], stand: `AR-1.pdf|${f.size}|${f.lastModified}` }));
        await put(await sub(d, 'Pläne'), 'Plan.probenplan', '{}'); if (z === 'bericht') continue;
        await put(await sub(d, 'Mitteilungen'), `1._Mitteilung_${nr}.docx`, 'x');
        if (z === 'buero') await BueroAufgaben.aufgabeAnlegen(d, { art: 'gutachten', von: 'Mu', word: `Mitteilungen/1._Mitteilung_${nr}.docx`, empfaenger: [{ gruppe: 'versicherung', label: 'Auftraggeber', details: 'Muster AG' }] });
      }
      await sub(a, '99.9037 Andersort Ben'); await sub(a, '99.9034 Ohneperson Testort'); await sub(a, '98.0007 Früher Mu');
    }, P);

    const start = async () => { await page.locator('#btnStart, #btnArchive').first().click(); await page.locator('.proj').first().waitFor(); await ruhe(); };
    const ruhe = async () => { await page.waitForFunction(() => !document.querySelector('#list .chip.wait') && !document.querySelector('#list [data-gruppe=lesen]') && !document.querySelector('#tischAuf[disabled]')); await page.waitForTimeout(700); };
    const neuLesen = async () => { await page.locator('#btnRescan').click(); await page.waitForTimeout(300); await ruhe(); };
    const gruppe = key => page.locator(`#list .group[data-gruppe="${key}"] > span`).first().innerText().then(t => t.toLowerCase());
    const zeilen = () => page.locator('#list .proj').evaluateAll(l => l.map(e => e.querySelector('.nr').textContent));
    const zeile = nr => page.locator(`.proj[data-name^="${nr}"]`).first();
    const text = nr => zeile(nr).locator('.stand').innerText();
    const punkt = nr => zeile(nr).locator('.dot').getAttribute('class');
    const reiter = a => page.locator(`.ansichten button[data-ansicht=${a}]`);
    const pj = nr => page.evaluate(o => T.lesen(o), ordner(nr));
    const bild = async (n, el) => { if (bilder) await (el || page).screenshot({ path: path.join(bilder, n + '.png') }); };

    // 1. Ohne „Ich bin …“: alle Projekte nach Nummer; „Mein Tisch“ fragt nach dem Kürzel
    await start();
    assert.equal(await reiter('alle').getAttribute('aria-pressed'), 'true');
    assert.equal(await gruppe('nr'), 'nach projektnummer · 15'); assert.equal((await zeilen())[0], '99.9041'); assert.ok((await zeilen()).includes('99.9037'));
    await reiter('tisch').click(); assert.match(await page.locator('#list').innerText(), /Wer bist du\?/);
    await page.evaluate(() => localStorage.removeItem('spektron-liste-ansicht'));

    // 2. Mit Kürzel ist „Mein Tisch“ die Vorgabe: nur meine, nach Nummer; versandt und beim Büro liegen nicht da
    await page.selectOption('#ich', 'Mu'); await ruhe();
    assert.equal(await reiter('tisch').getAttribute('aria-pressed'), 'true'); assert.equal(await reiter('tisch').innerText(), 'Mein Tisch · 11');
    assert.equal(await gruppe('tisch'), 'auf meinem tisch · 11');
    assert.deepEqual(await zeilen(), ['99.9041', '99.9040', '99.9039', '99.9038', '99.9036', '99.9035', '99.9033', '99.9032', '99.9031', '99.9027', '99.9014']);
    assert.equal(await text('99.9031'), 'Bericht fertig – Mappe abgeben'); assert.equal(await zeile('99.9041').locator('.otag').innerText(), '29.12.');
    assert.equal(await page.locator('#list .wer').count(), 0, 'eigenes Kürzel steht nicht in jeder Zeile');
    assert.equal((await page.locator('#abToggle').innerText()).toLowerCase(), 'abgegeben · 2'); await page.locator('#abToggle').click();
    assert.equal(await text('99.9029'), 'Versandt · Abrechnung offen'); assert.match(await punkt('99.9029'), /g-weg/);
    assert.equal(await text('99.9022'), 'Beim Büro'); assert.match(await punkt('99.9022'), /g-laeuft/); await page.locator('#abToggle').click();

    // Ohne zuständige Person: zugeklappt darunter, mit dem Kürzel liegt es auf dem Tisch
    assert.equal((await page.locator('#niemandToggle').innerText()).toLowerCase(), 'niemand zuständig · 1'); await page.locator('#niemandToggle').click(); assert.equal((await zeilen()).at(-1), '99.9034');
    await zeile('99.9034').click(); await page.locator('#zust').selectOption('Mu'); await page.waitForFunction(() => /· 12/.test(document.querySelector('.ansichten button[data-ansicht=tisch]').innerText));
    assert.equal(await page.locator('#niemandToggle').count(), 0); assert.ok((await zeilen()).includes('99.9034'));
    await page.locator('#zust').selectOption({ index: 0 }); await page.locator('#niemandToggle').waitFor(); await page.locator('#niemandToggle').click(); assert.equal((await zeilen()).length, 11);

    // 3. Einmal aufräumen: nichts vorgewählt, Nummer tippen + Enter hakt an, Rest wird abgegeben
    await page.locator('#heuteLink').click(); await page.locator('#tischAnfang').evaluate(e => { for (let p = e; p; p = p.parentElement) p.scrollTop = 0; }); await bild('1-vorher', page.locator('#listWrap'));
    await page.locator('#tischAuf').click();
    assert.equal(await page.locator('#taListe input:checked').count(), 0); assert.equal(await page.locator('#taOk').innerText(), '0 bleiben, 11 abgegeben');
    const hake = async t => { await page.fill('#taSuche', t); await page.press('#taSuche', 'Enter'); };
    await hake('903'); assert.match(await page.locator('#taInfo').innerText(), /^7 Treffer/); assert.equal(await page.locator('#taListe input:checked').count(), 0);
    await hake('12345'); assert.match(await page.locator('#taInfo').innerText(), /^Nicht dabei/);
    for (const nr of ['9041', '9040', '9039', '9038', '9036', '9035', '9033']) await hake(nr);
    assert.match(await page.locator('#taInfo').innerText(), /Angehakt: 99\.9033/);
    await page.locator('#taListe label', { hasText: '99.9031' }).click(); await bild('2-aufraeumen');
    assert.equal(await page.locator('#taOk').innerText(), '8 bleiben, 3 abgegeben'); await page.locator('#taOk').click();
    await page.locator('#taZurueck').waitFor();
    assert.match(await page.locator('#banner').innerText(), /3 Mappen abgegeben, 8 auf deinem Tisch/);
    assert.deepEqual(await zeilen(), ['99.9041', '99.9040', '99.9039', '99.9038', '99.9036', '99.9035', '99.9033', '99.9031']);
    let d = await pj('99.9032'); assert.equal(d.mappe.weg, true); assert.equal(d.mappe.von, 'Mu'); assert.equal(d.mappe.berichte, 1); assert.equal(d.mappe.termine, 0);
    assert.deepEqual(d.fremdesFeld, { bleibt: true }); assert.equal(d.ortstermin, '2026-12-16'); assert.equal((await pj('99.9033')).mappe, undefined, 'was bleibt, wird nicht beschrieben');
    // Rückgängig nimmt genau das zurück, dann noch einmal
    await page.locator('#taZurueck').click(); await page.waitForFunction(() => /Zurückgenommen/.test(document.querySelector('#banner').textContent));
    assert.equal((await zeilen()).length, 11); assert.equal((await pj('99.9032')).mappe, undefined); assert.equal(await page.locator('#tischAnfang').count(), 1);
    await page.locator('#tischAuf').click(); for (const nr of ['9041', '9040', '9039', '9038', '9036', '9035', '9033', '9031']) await hake(nr); await page.locator('#taOk').click(); await page.locator('#taZurueck').waitFor();
    assert.equal(await page.locator('#tischAnfang').count(), 0, 'nur einmal'); assert.equal(await page.locator('#tischNeu').count(), 1);
    assert.equal((await page.locator('#abToggle').innerText()).toLowerCase(), 'abgegeben · 5');
    await page.evaluate(() => { document.querySelector('#banner').className = ''; }); await bild('3-mein-tisch', page.locator('#listWrap'));

    // 4. Im Projekt: Bericht fertig → „Mappe abgegeben ✓“ ist der eine Hauptknopf; ein Klick, Punkt weg
    await zeile('99.9031').click(); await page.locator('#mappeAb').waitFor();
    assert.match(await page.locator('#jetzt').innerText(), /Bericht ist fertig – Mappe abgeben/); assert.equal(await page.locator('#jetzt .primary').count(), 1); assert.equal(await page.locator('#mappeKnopf').count(), 0);
    assert.match(await page.locator('#jetztGo').innerText(), /Ans Büro übergeben/); await page.waitForTimeout(700); await bild('4-projekt');
    assert.equal(await page.locator('#bueroPanel [data-ab-entwurf]').isVisible(), false, 'kein Entwurf: der Knopf „Entwurf ist fertig“ steht nicht da');
    await page.locator('#mappeAb').click(); await page.locator('#mappeZurueck').waitFor();
    assert.match(await page.locator('#jetzt').innerText(), /Mappe abgegeben[\s\S]*Am 28\.12\.2026 \(Mu\)/); assert.ok(!(await zeilen()).includes('99.9031'));
    assert.equal(await reiter('tisch').innerText(), 'Mein Tisch · 7'); await bild('5-abgegeben');
    await page.locator('#abToggle').click(); assert.equal(await text('99.9031'), 'Mappe abgegeben 28.12.'); assert.match(await punkt('99.9031'), /g-weg/); await page.locator('#abToggle').click();
    await page.locator('#mappeZurueck').click(); await page.locator('#mappeAb').waitFor(); assert.ok((await zeilen()).includes('99.9031')); assert.equal((await pj('99.9031')).mappe.weg, false);
    await page.locator('#mappeAb').click(); await page.locator('#mappeZurueck').waitFor();
    // anderer Stand: der Knopf steht im Kopf; fremdes Projekt: kein Knopf
    await zeile('99.9036').click(); await page.locator('#mappeKnopf').waitFor(); assert.equal(await page.locator('#mappeKnopf').innerText(), 'Mappe abgegeben');
    await page.fill('#q', '9037'); await page.press('#q', 'Enter'); await page.waitForFunction(() => /Andersort/.test(document.querySelector('#detail h2').textContent)); await page.waitForTimeout(500);
    assert.equal(await page.locator('#mappeKnopf').count(), 0);
    // Suche findet auch Abgegebenes, Fremdes und Altes, egal in welcher Ansicht
    await page.fill('#q', '9031'); assert.deepEqual(await zeilen(), ['99.9031']); await page.fill('#q', '98.0007'); assert.deepEqual(await zeilen(), ['98.0007']);
    await reiter('tisch').click(); assert.equal(await page.inputValue('#q'), ''); assert.equal(await gruppe('tisch'), 'auf meinem tisch · 7');

    // 5. Von selbst wieder da: neuer Prüfbericht, Rückfrage vom Büro, neuer Ortstermin
    await page.evaluate(async ([a, b, c]) => {
      await T.put(await T.sub(T.a, a, 'Laborergebnisse'), 'AR-2.pdf', '%PDF');
      const h = await T.a.getDirectoryHandle(b), id = (await BueroAufgaben.aufgabeAnlegen(h, { art: 'gutachten', von: 'Mu', word: 'x.docx', empfaenger: [{ gruppe: 'versicherung', label: 'Auftraggeber', details: 'Muster AG' }] })).id;
      await BueroAufgaben.vermerken(h, { aufgabe: id, schritt: 'frage', text: 'Welche Anlage?', von: 'Ben' });
      const x = await T.lesen(c); x.weitereOrtstermine = [{ id: 't2', datum: '2027-01-12', bezeichnung: 'Nachbeprobung' }]; x.ortsterminZaehler = 2; await T.put(await T.a.getDirectoryHandle(c), '_Projekt.json', JSON.stringify(x));
    }, ['99.9032', '99.9027', '99.9014'].map(ordner));
    await neuLesen();
    assert.equal(await text('99.9032'), 'Wieder da: Neuer Prüfbericht'); assert.match(await punkt('99.9032'), /g-dich/);
    assert.equal(await text('99.9027'), 'Wieder da: Rückfrage vom Büro'); assert.equal(await text('99.9014'), 'Wieder da: Neuer Ortstermin'); assert.equal(await zeile('99.9014').locator('.otag').innerText(), '12.01.2027');
    assert.ok(!(await zeilen()).includes('99.9031'));
    // noch einmal abgeben: der neue Stand gilt
    await zeile('99.9032').click(); await page.locator('#mappeKnopf').click(); await page.locator('#mappeZurueck').waitFor(); assert.equal((await pj('99.9032')).mappe.berichte, 2);
    await neuLesen(); assert.ok(!(await zeilen()).includes('99.9032'));

    // 6. Kalender: Monatsblatt, Tag wählen, blättern, ohne Datum
    await reiter('kalender').click(); assert.equal(await page.locator('#kalMonat').innerText(), 'Dezember 2026');
    assert.equal(await page.locator('.kal i').count(), 5); assert.match(await page.locator('.kal-tag.jetzt-tag').innerText(), /^28\.\s*9040$/);
    assert.match(await page.locator('#kal-2026-12-16').innerText(), /9033\s*9032/); assert.equal((await zeilen()).length, 11);
    await page.locator('#kal-2026-12-16').focus(); await page.keyboard.press('Enter');
    assert.equal(await gruppe('tag'), 'ortstermin am mi 16.12. · 2'); assert.deepEqual(await zeilen(), ['99.9033', '99.9032']); assert.equal(await page.evaluate(() => document.activeElement.id), 'kal-2026-12-16', 'Fokus bleibt');
    await page.locator('#btnArchive').evaluate(() => document.activeElement.blur()); await bild('6-kalender', page.locator('#listWrap'));
    await page.locator('#kalVor').click(); assert.equal(await page.locator('#kalMonat').innerText(), 'Januar 2027'); assert.deepEqual(await zeilen(), ['99.9014']);
    await page.locator('#kalHeute').click(); await page.locator('#kalZurueck').click(); assert.deepEqual(await zeilen(), ['99.9014'], 'erster Termin im November'); await page.locator('#kalHeute').click();
    assert.equal((await page.locator('#ohneToggle').innerText()).toLowerCase(), 'ohne ortstermin · 1'); await page.locator('#ohneToggle').click(); assert.equal((await zeilen()).at(-1), '99.9039');
    // Datum im Projekt eingetragen: steht gleich im Kalender
    await zeile('99.9039').click(); await page.locator('#pjAendern').click(); await page.fill('#pj_ortstermin', '2026-12-30'); await page.locator('#pj_ortstermin').dispatchEvent('change');
    await page.locator('#kal-2026-12-30').waitFor(); assert.equal(await page.locator('#ohneToggle').count(), 0);
    // Alle: Kolleginnen und Kollegen dabei, „Zuletzt geöffnet“ obenauf; die Wahl bleibt nach dem Neuladen
    await reiter('alle').click(); assert.match(await gruppe('zuletzt'), /^zuletzt geöffnet/); assert.ok((await zeilen()).includes('99.9037')); assert.equal(await page.locator('#heuteLink').count(), 1);
    await page.reload(); await start(); assert.equal(await reiter('alle').getAttribute('aria-pressed'), 'true');

    // 7. Schreiben scheitert: Meldung, nichts verschwindet
    await reiter('tisch').click(); await zeile('99.9036').click(); await page.locator('#mappeKnopf').waitFor(); await page.waitForTimeout(500);
    await page.evaluate(() => { window.__cw = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.createWritable = async () => { throw new DOMException('gesperrt', 'NoModificationAllowedError'); }; });
    await page.locator('#mappeKnopf').click(); await page.waitForFunction(() => /nicht gespeichert/.test(document.querySelector('#banner').textContent));
    assert.ok((await zeilen()).includes('99.9036')); assert.equal(await page.locator('#mappeKnopf').innerText(), 'Mappe abgegeben');
    await page.evaluate(() => { FileSystemFileHandle.prototype.createWritable = window.__cw; });
    assert.deepEqual(errors, []);
    console.log('tisch-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
