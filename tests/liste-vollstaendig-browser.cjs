// Projektliste vollständig: node tests/liste-vollstaendig-browser.cjs [chromium|webkit]
// Jedes Projekt im Archiv steht genau einmal in der Liste – auch mit „Dr. Te“, „(Geb.)“, „Str.“ im Namen
// und auch dann, wenn es wegen seines Stands in einer anderen Gruppe steht (Nachbau einer Meldung vom 07.12.2026 mit erfundenen Daten).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');

const name = process.argv[2] || 'chromium';
const root = path.join(__dirname, '..');
// ohne Umlaute: OPFS in Chromium listet Namen mit „ö“ nicht auf (nur Testumgebung)
// Alle Namen, Nummern und Kürzel sind erfunden.
const ORDNER = [
  '26.0909 Musterring Fiktivstadt Abc', '26.0908 Testweg Beispielort Dr. Te', '26.0907 Probenstr. Testort (Geb.) Xyz',
  '26.0906 Erfundene Strasse 1 Musterhausen Dr. Te', '26.0905 Beispielstr. Fiktivstadt Abc', '26.0904 Laborstr. Probedorf Abc',
  '26.0903 Muster Str. Testheim Xyz', '26.0902 Probenstr. Testort Xyz', '26.0901 Am Testfeld Testheim Xyz',
];
const BEIM_LABOR = ['26.0908', '26.0907', '26.0906', '26.0903', '26.0902'];   // Laborauftrag da, noch keine Ergebnisse
const MA = { format: 'spektron-mitarbeiter', version: 1, personen: [
  { ordnerKuerzel: 'Abc', appKuerzel: 'Abc', name: 'Anna Beispiel', aktiv: true },
  { ordnerKuerzel: 'Xyz', appKuerzel: 'Xyz', name: 'Xaver Muster', aktiv: true },
  { ordnerKuerzel: 'Dr. Te', appKuerzel: 'Te', name: 'Dr. Tea Test', aktiv: true } ] };

(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'application/javascript' : 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await playwright[name].launch(); require('./spektron-start-test.cjs')(browser);
  try{
    const page = await (await browser.newContext({ viewport: { width: 1400, height: 700 } })).newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await page.waitForSelector('#btnInfo');
    const kann = await page.evaluate(async () => {
      try{ const r = await navigator.storage.getDirectory(); const h = await r.getFileHandle('probe', { create: true }); if (!h.createWritable) return false; await r.removeEntry('probe'); return 'showDirectoryPicker' in window; }catch(e){ return false; }
    });
    if (!kann){ assert.deepEqual(errors, []); console.log(`OK (${name}, ohne Ordnerzugriff: nur Laden geprüft)`); return; }

    await page.evaluate(async ([ordner, beimLabor, ma]) => {
      const r = await navigator.storage.getDirectory();
      for await (const [n] of r.entries()) await r.removeEntry(n, { recursive: true });
      const archiv = await r.getDirectoryHandle('Mosaik Archivordner', { create: true });
      const schreibe = async (dir, n, t) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
      await schreibe(archiv, '_Spektron-Mitarbeiter.json', JSON.stringify(ma));
      for (const n of ordner){
        const p = await archiv.getDirectoryHandle(n, { create: true }), nr = n.slice(0, 7);
        if (beimLabor.includes(nr)){
          const lab = await p.getDirectoryHandle('Laboraufträge', { create: true });
          await schreibe(lab, `${nr}_07.12.2026_Daten.json`, JSON.stringify({ projekt: { nr }, pn98Proben: [] }));
        }
      }
      window.showDirectoryPicker = async () => archiv;
    }, [ORDNER, BEIM_LABOR, MA]);

    await page.locator('#btnStart, #btnArchive').first().click();
    await page.locator('.proj').first().waitFor();
    await page.waitForFunction(() => !document.querySelector('#list .chip.wait') && !document.querySelector('#list .group[data-gruppe="lesen"]'), null, { timeout: 20000 });
    await page.waitForTimeout(600);   // verzögertes Neuzeichnen nach Gruppenwechsel abwarten

    const liste = () => page.evaluate(() => [...document.querySelectorAll('#list .proj')].map(e => ({ name: e.dataset.name, gruppe: e.dataset.gruppe })));
    const pruefeVollstaendig = async (wo) => {
      const l = await liste(), namen = l.map(x => x.name);
      for (const o of ORDNER) assert.equal(namen.filter(n => n === o).length, 1, `${wo}: „${o}“ steht genau einmal in der Liste`);
      assert.equal(namen.length, ORDNER.length, `${wo}: keine Zeile zu viel`);
      return l;
    };
    // 1) Gruppiert (Standard): alle 9 da, aber nach Stand getrennt – genau das Bild aus der Meldung
    const l = await pruefeVollstaendig('Gruppiert');
    assert.equal(await page.locator('#list .count').first().textContent(), '9 von 9 Projekten');
    const nrIn = g => l.filter(x => x.gruppe === g).map(x => x.name.slice(0, 7));
    assert.deepEqual(nrIn('dich'), ['26.0909', '26.0905', '26.0904', '26.0901']);
    assert.deepEqual(nrIn('laeuft'), BEIM_LABOR);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#list .group')].map(g => g.textContent)),
      ['Braucht dich · 4', 'Läuft – Labor oder Büro sind dran · 5']);
    // Kürzel und Ort richtig gelesen („Dr. Te“ mit Punkt und Leerzeichen, „(Geb.)“ bleibt im Ort)
    const ortVon = n => page.locator(`.proj[data-name="${n}"] .ort`).textContent();
    assert.equal((await ortVon(ORDNER[1])).trim(), 'Testweg Beispielort Dr. Te');
    assert.equal(await page.locator(`.proj[data-name="${ORDNER[1]}"] .wer`).textContent(), 'Dr. Te');
    assert.equal(await page.locator(`.proj[data-name="${ORDNER[2]}"] .wer`).textContent(), 'Xyz');
    assert.match(await ortVon(ORDNER[2]), /^Probenstr\. Testort \(Geb\.\) /);
    // Gruppenüberschriften bleiben beim Scrollen stehen
    assert.equal(await page.locator('#list .group[data-gruppe="laeuft"]').evaluate(e => getComputedStyle(e).position), 'sticky');

    // 2) „Nach Nummer“: eine Reihe, höchste Nummer oben, ohne Lücken; bleibt nach Neuladen
    assert.equal(await page.getAttribute('#btnNachNr', 'aria-pressed'), 'false');
    await page.click('#btnNachNr');
    assert.equal(await page.getAttribute('#btnNachNr', 'aria-pressed'), 'true');
    let reihe = (await pruefeVollstaendig('Nach Nummer')).map(x => x.name);
    assert.deepEqual(reihe, ORDNER);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#list .group')].map(g => g.textContent)), ['Nach Projektnummer · 9']);
    assert.equal(await page.locator('.proj .stand').first().textContent(), 'Proben erfassen');   // Stand steht weiter in jeder Zeile
    await page.locator(`.proj[data-name="${ORDNER[1]}"] .stand`).textContent().then(t => assert.equal(t, 'Beim Labor'));
    await page.reload(); await page.waitForSelector('#btnInfo');
    assert.equal(await page.getAttribute('#btnNachNr', 'aria-pressed'), 'true');
    await page.locator('#btnStart, #btnArchive').first().click();
    await page.locator('.proj').first().waitFor();
    await page.waitForFunction(() => !document.querySelector('#list .chip.wait'), null, { timeout: 20000 });
    reihe = (await pruefeVollstaendig('Nach Nummer, neu geladen')).map(x => x.name);
    assert.deepEqual(reihe, ORDNER);
    await page.click('#btnNachNr');   // zurück zur Gruppierung
    assert.deepEqual(nrIn('laeuft'), (await pruefeVollstaendig('wieder gruppiert')).filter(x => x.gruppe === 'laeuft').map(x => x.name.slice(0, 7)));

    // Suche nach Nummer findet jedes Projekt
    for (const o of ORDNER){
      await page.fill('#q', o.slice(0, 7));
      await page.waitForTimeout(150);
      const n = await page.evaluate(() => [...document.querySelectorAll('#list .proj')].map(e => e.dataset.name));
      assert.deepEqual(n, [o], `Suche ${o.slice(0, 7)}`);
    }
    assert.deepEqual(errors, []);
    console.log(`OK (${name})`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
