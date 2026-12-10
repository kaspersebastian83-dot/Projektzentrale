// Gruppe „Zuletzt geöffnet“ oben in der Projektliste (1.66.0): node tests/zuletzt-gruppe-browser.cjs [chromium|webkit]
// Quelle ist die Liste „zuletzt“ in IndexedDB „mosaik-suite“ (Apps und Projektzentrale). Alle Namen sind erfunden.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');

const name = process.argv[2] || 'chromium';
const root = path.join(__dirname, '..');
const ORDNER = ['26.0918 Musterweg Fiktivstadt', '26.0917 Testallee Beispielort', '26.0916 Probenring Testheim', '26.0915 Am Musterfeld Probedorf',
  '26.0914 Laborgasse Testort', '26.0913 Beispielplatz Musterhausen', '26.0912 Fiktivstr. Testdorf', '26.0911 Erfundener Weg Beispielstadt'];
const [A, B, D, E, F, G, H, C] = ORDNER;   // C steht in der Nummernfolge ganz unten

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
    const page = await (await browser.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await page.waitForSelector('#btnInfo');
    const kann = await page.evaluate(async () => {
      try{ const r = await navigator.storage.getDirectory(); const h = await r.getFileHandle('probe', { create: true }); if (!h.createWritable) return false; await r.removeEntry('probe'); return 'showDirectoryPicker' in window; }catch(e){ return false; }
    });
    if (!kann){ assert.deepEqual(errors, []); console.log(`OK (${name}, ohne Ordnerzugriff: nur Laden geprüft)`); return; }

    const zuletztSetzen = z => page.evaluate(z => new Promise((res, rej) => { const q = indexedDB.open('mosaik-suite', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv');
      q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(z, 'zuletzt'); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }; q.onerror = () => rej(q.error); }), z);
    const zuletztLesen = () => page.evaluate(() => new Promise((res, rej) => { const q = indexedDB.open('mosaik-suite', 1);
      q.onsuccess = () => { const r = q.result.transaction('kv').objectStore('kv').get('zuletzt'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }; q.onerror = () => rej(q.error); }));
    await page.evaluate(async ordner => {
      const r = await navigator.storage.getDirectory();
      for await (const [n] of r.entries()) await r.removeEntry(n, { recursive: true });
      const archiv = await r.getDirectoryHandle('Mosaik Archivordner', { create: true });
      for (const n of ordner) await archiv.getDirectoryHandle(n, { create: true });
      window.showDirectoryPicker = async () => archiv;
    }, ORDNER);
    await zuletztSetzen([C, A, 'Gibt es nicht 99.9999']);
    await page.setViewportSize({ width: 1400, height: 480 });   // kurze Liste: das vorgewählte Projekt steht unten außer Sicht   // von einer App geführt; Unbekanntes wird übergangen

    const gruppe = () => page.evaluate(() => [...document.querySelectorAll('#list .zrow')].map(e => e.dataset.name));
    const ersteGruppe = () => page.evaluate(() => document.querySelector('#list .group')?.dataset.gruppe);
    const ohneZul = () => page.evaluate(() => [...document.querySelectorAll('#list .proj')].map(e => e.dataset.name));
    const oeffnen = async () => { await page.locator('#btnStart, #btnArchive').first().click(); await page.locator('.proj').first().waitFor();
      await page.waitForFunction(() => !document.querySelector('#list .chip.wait'), null, { timeout: 20000 }); await page.waitForTimeout(500); };
    await oeffnen();

    // 1. Beim Start: Gruppe ganz oben, Reihenfolge aus „zuletzt“; vorgewählt ist das neueste; jedes Projekt steht weiter in seiner Gruppe
    assert.equal(await ersteGruppe(), 'zuletzt');
    assert.match(await page.locator('#list .group[data-gruppe="zuletzt"]').textContent(), /^Zuletzt geöffnet · 2$/);
    assert.deepEqual(await gruppe(), [C, A]);
    assert.equal(await page.locator('.zrow.active').getAttribute('data-name'), C);
    assert.ok(await page.evaluate(() => { const w = document.getElementById('listWrap').getBoundingClientRect(), z = document.querySelector('#list .zrow').getBoundingClientRect(); return z.top >= w.top && z.bottom <= w.bottom; }), 'Gruppe bleibt nach dem Vorwählen im Blick (nicht zur Zeile weiter unten gescrollt)');
    for (const o of ORDNER) assert.equal((await ohneZul()).filter(n => n === o).length, 1, `${o} genau einmal außerhalb der Gruppe`);
    const eigen = () => page.evaluate(() => JSON.parse(localStorage.getItem('spektron-liste-zuletzt') || '[]'));
    assert.deepEqual(await zuletztLesen(), [C, A, 'Gibt es nicht 99.9999'], 'die Liste der Apps bleibt unberührt');

    // 2. Klick in der normalen Liste: Projekt rückt oben an die erste Stelle, auch im gemeinsamen Speicher
    await page.locator(`.proj[data-name="${B}"]`).click();
    await page.waitForTimeout(300);
    assert.deepEqual(await gruppe(), [B, C, A]);
    assert.deepEqual((await eigen()).slice(0, 3), [B, C, A]);
    assert.deepEqual(await zuletztLesen(), [C, A, 'Gibt es nicht 99.9999'], 'Klick in der Projektzentrale ändert „zuletzt“ der Apps nicht (FotoKit nimmt dessen erstes Projekt)');
    assert.equal(await page.locator('.zrow.active').getAttribute('data-name'), B, 'gewählt: Zeile oben');
    assert.equal(await page.locator('.proj.active').getAttribute('data-name'), B, 'gewählt: Zeile in der Gruppe (eindeutig)');

    // 3. Klick in der Gruppe selbst
    await page.locator(`.zrow[data-name="${A}"]`).click();
    await page.waitForTimeout(300);
    assert.deepEqual(await gruppe(), [A, B, C]);
    assert.match(await page.locator('#detail').textContent(), /26\.0918/);

    // 4. „Nach Nummer“: Gruppe bleibt oben, die Nummernreihe darunter vollständig
    await page.click('#btnNachNr');
    assert.equal(await ersteGruppe(), 'zuletzt');
    assert.deepEqual(await gruppe(), [A, B, C]);
    assert.deepEqual(await ohneZul(), ORDNER);
    await page.click('#btnNachNr');

    // 5. Suche: keine Gruppe, jeder Treffer einmal
    await page.fill('#q', '26.0917'); await page.waitForTimeout(200);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#list .proj')].map(e => e.dataset.name)), [B]);
    await page.fill('#q', ''); await page.waitForTimeout(200);
    assert.deepEqual(await gruppe(), [A, B, C]);

    // 6. In einer App geöffnet (Liste „zuletzt“ geändert) und zurück ins Fenster: Gruppe zieht nach, höchstens 6
    await zuletztSetzen([H, G, F, E, D, A, B, C]);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.waitForTimeout(300);
    assert.deepEqual(await gruppe(), [H, G, F, E, D, A]);
    await page.locator(`.proj[data-name="${C}"]`).click();
    await page.waitForTimeout(300);
    assert.deepEqual(await eigen(), [C, H, G, F, E, D], 'gespeichert höchstens 6');
    assert.deepEqual(await zuletztLesen(), [H, G, F, E, D, A, B, C]);

    // 7. Neu laden: Reihenfolge bleibt, das neueste ist vorgewählt
    await page.reload(); await page.waitForSelector('#btnInfo');
    await page.evaluate(async () => { const r = await navigator.storage.getDirectory(); const a = await r.getDirectoryHandle('Mosaik Archivordner'); window.showDirectoryPicker = async () => a; });
    await oeffnen();
    assert.deepEqual(await gruppe(), [C, H, G, F, E, D]);
    assert.equal(await page.locator('.zrow.active').getAttribute('data-name'), C);

    // 7b. Der zuletzt gesehene Kopf ist aus „zuletzt“ gefallen (sechs andere in den Apps geöffnet): deren Reihenfolge gilt
    await zuletztSetzen([B, A, D, E, F, G]);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.waitForTimeout(300);
    assert.deepEqual(await gruppe(), [B, A, D, E, F, G]);

    // 7c. Übungsrunden aus den Apps (LabelKit trägt sie in „zuletzt“ ein) kommen nicht in die eigene Liste
    await zuletztSetzen(['26.9901 ÜBUNG Musterweg Testheim', B, A, D, E, F, G]);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.waitForTimeout(300);
    assert.ok(!(await eigen()).some(n => /ÜBUNG/.test(n)), 'keine Übungsrunde gemerkt');
    assert.deepEqual(await gruppe(), [B, A, D, E, F, G]);

    // 8. Ohne Einträge: keine Gruppe
    await zuletztSetzen([]);
    await page.evaluate(() => { localStorage.removeItem('spektron-liste-zuletzt'); localStorage.removeItem('spektron-liste-zuletzt-suite'); });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#list .group[data-gruppe="zuletzt"]').count(), 0);
    assert.notEqual(await ersteGruppe(), 'zuletzt');

    // 9. (1.66.1) Übung: Die eigene Liste kennt keine Übungsrunden; steht eine vorn in „zuletzt“ der Apps, wird sie wie bis 1.65
    //    vorgewählt (sonst blieb in der Übung nach dem Neuladen nichts gewählt oder ein anderes Projekt)
    const RUNDE = '26.9901 ÜBUNG Musterweg Testheim';
    await page.evaluate(async r => { const a = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'); await a.getDirectoryHandle(r, { create: true }); }, RUNDE);
    await zuletztSetzen([RUNDE, A]);
    await page.evaluate(() => { localStorage.setItem('spektron-liste-zuletzt', JSON.stringify(['26.0001 Nicht in diesem Ordner'])); localStorage.setItem('spektron-liste-zuletzt-suite', JSON.stringify([])); });
    await page.reload(); await page.waitForSelector('#btnInfo');
    await page.evaluate(async () => { const r = await navigator.storage.getDirectory(); const a = await r.getDirectoryHandle('Mosaik Archivordner'); window.showDirectoryPicker = async () => a; });
    await oeffnen();
    assert.equal(await page.locator('.proj.active').getAttribute('data-name'), RUNDE, 'Übungsrunde aus „zuletzt“ vorgewählt');
    assert.ok(!(await gruppe()).includes(RUNDE), 'Übungsrunde nicht in der Gruppe');

    assert.deepEqual(errors, []);
    console.log(`OK (${name})`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
