// 1.68: „Aufs Handy“ – Uhrzeit des Ortstermins (Termin 1 und weitere), QR-Code im Dialog, Handy-Seite „Spektron unterwegs“
// (Daten aus der Adresse lesen und sofort entfernen, Anzeige, Route, Anrufen, Liste, Löschen nach 30 Tagen, von Hand löschen,
// kaputter Code). Alle Projektdaten erfunden. node tests/handy-browser.cjs [chromium|webkit]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');

const name = process.argv[2] || 'chromium';
const root = path.join(__dirname, '..');
const HANDY = '26.0301 Handy Teststadt', UNSICHER = '26.0302 Unsicher Teststadt';
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const tag = n => new Date(Date.now() + n * 864e5).toLocaleDateString('sv-SE');   // Termine relativ zu heute (der Test läuft auch nächstes Jahr)
const errors = [];
let schritt = 'Start';

(async () => {
  const server = http.createServer((req, res) => {
    let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
    if (f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(root) || !fs.existsSync(f)){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const basis = `http://127.0.0.1:${server.address().port}/`;
  const browser = await playwright[name].launch(); require('./spektron-start-test.cjs')(browser);
  const page = await (await browser.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
  page.on('pageerror', e => errors.push('Projektzentrale: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('Projektzentrale console: ' + m.text()); });
  await page.goto(basis + 'index.html');
  await page.waitForSelector('#btnInfo');
  const kann = await page.evaluate(async () => {
    if (!('showDirectoryPicker' in window) || !navigator.storage || !navigator.storage.getDirectory || typeof CompressionStream === 'undefined') return false;
    try{ const r = await navigator.storage.getDirectory(); const h = await r.getFileHandle('probe', { create: true }); if (!h.createWritable) return false; await r.removeEntry('probe'); return true; }catch(e){ return false; }
  });
  if (!kann){ assert.deepEqual(errors, []); await browser.close(); server.close(); console.log(`OK (${name}, ohne Ordnerzugriff: nur Laden geprüft)`); return; }

  const handyDaten = { objekt: 'Einfamilienhaus, Musterstraße 12, 99999 Teststadt', auftraggeber: 'Muster Versicherung AG', schadennummer: 'SN-0000-1234',
    schadenereignis: 'Brand in der Küche', ortstermin: tag(1), ortsterminBezeichnung: 'Erstbegehung', sachverstaendiger: 'Dr. S. Kasper',
    weitereOrtstermine: [{ id: 't2', datum: tag(8), bezeichnung: 'Nachbeprobung', wer: 'Ka' }], ortsterminZaehler: 2,
    kontakte: 'ASP: Frau Probe 0999 333444', versicherungsnehmer: 'Familie Beispiel', notizen: 'Schlüssel bei der Nachbarin. <b>kein HTML</b>' };
  await page.evaluate(async pjs => {
    const r = await navigator.storage.getDirectory();
    for await (const [n] of r.entries()) await r.removeEntry(n, { recursive: true });
    const archiv = await r.getDirectoryHandle('Mosaik Archivordner', { create: true });
    for (const [n, daten] of pjs){
      const d = await archiv.getDirectoryHandle(n, { create: true });
      const w = await (await d.getFileHandle('_Projekt.json', { create: true })).createWritable();
      await w.write(JSON.stringify({ format: 'mosaik-projekt', version: 1, ...daten })); await w.close();
    }
    window.showDirectoryPicker = async () => archiv;
  }, [[HANDY, handyDaten], [UNSICHER, { objekt: 'EFH', ortstermin: tag(2) }]]);
  await page.locator('#btnStart, #btnArchive').first().click();
  const leseIn = n => page.evaluate(async n => { const p = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner')).getDirectoryHandle(n);
    return JSON.parse(await (await (await p.getFileHandle('_Projekt.json')).getFile()).text()); }, n);
  const gespeichert = () => page.waitForFunction(() => document.querySelector('#pjSave')?.classList.contains('ok'));
  const oeffne = async n => { await page.locator(`.proj[data-name="${n}"]`).click(); await page.locator('#pjBox').waitFor({ state: 'attached' }); };

  // 1) Uhrzeit von Termin 1: neben dem Datum, gespeichert als ortsterminUhrzeit, in der Terminliste gespiegelt
  schritt = 'Uhrzeit Termin 1';
  await oeffne(HANDY);
  await page.locator('#pjAendern').click();
  assert.equal(await page.locator('#pj_ortsterminUhrzeit').getAttribute('type'), 'time');
  assert.ok(await page.locator('#pj_ortsterminUhrzeit').evaluate(e => e.closest('label') === document.querySelector('#pj_ortstermin').closest('label')), 'im selben Feld wie das Datum');
  await page.locator('#pj_ortsterminUhrzeit').fill('09:30');
  await gespeichert();
  assert.equal((await leseIn(HANDY)).ortsterminUhrzeit, '09:30');
  assert.equal(await page.locator('#otT1Uhrzeit').innerText(), '09:30');

  // 2) Uhrzeit eines weiteren Termins: im Eintrag „uhrzeit“, leer → Feld fällt weg, sonst bleibt der Eintrag unverändert
  schritt = 'Uhrzeit weiterer Termin';
  await page.locator('#pj_ot_t2_uhrzeit').fill('14:00');
  await gespeichert();
  assert.deepEqual((await leseIn(HANDY)).weitereOrtstermine, [{ id: 't2', datum: tag(8), bezeichnung: 'Nachbeprobung', wer: 'Ka', uhrzeit: '14:00' }]);
  await page.locator('#pj_ot_t2_uhrzeit').fill('');
  await gespeichert();
  assert.deepEqual((await leseIn(HANDY)).weitereOrtstermine, [{ id: 't2', datum: tag(8), bezeichnung: 'Nachbeprobung', wer: 'Ka' }]);
  await page.locator('#pj_ot_t2_uhrzeit').fill('14:00');
  await gespeichert();

  // 3) „Aufs Handy“: QR-Code, Ziel, Termin; der Link trägt den Auszug hinter „#“
  schritt = 'Dialog Aufs Handy';
  await page.locator('#aufsHandy').click();
  await page.locator('#handyQr').waitFor();
  assert.equal(await page.locator('#handyZiel').innerText(), 'Musterstraße 12, 99999 Teststadt');
  assert.equal(await page.locator('#handyZielWarn').count(), 0);
  assert.match(await page.locator('#handyTermin').innerText(), /09:30 Uhr · Erstbegehung$/);
  const url = await page.locator('#dialog').evaluate(d => d.dataset.handyUrl);
  assert.ok(url.startsWith(basis + 'unterwegs/#p=1.'), url);
  const a = await page.evaluate(u => Unterwegs.auspacken(u.split('#')[1]), url);
  assert.equal(a.n, '26.0301');
  assert.deepEqual(a.t, [[tag(1), '09:30', 'Erstbegehung'], [tag(8), '14:00', 'Nachbeprobung']]);
  assert.equal(a.z, 'Musterstraße 12, 99999 Teststadt');
  assert.deepEqual(a.k, [['Ansprechpartner', 'ASP: Frau Probe 0999 333444'], ['Versicherungsnehmer', 'Familie Beispiel']]);
  assert.ok(a.st && a.st.some(([k]) => k === 'Proben'), 'Stand im Büro dabei');
  const qr = await page.locator('#handyQr').evaluate(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let schwarz = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] < 50) schwarz++; return { w: c.width, h: c.height, schwarz, ecke: [...c.getContext('2d').getImageData(0, 0, 1, 1).data] }; });
  assert.equal(qr.w, qr.h); assert.ok(qr.w >= 300, 'groß genug zum Scannen'); assert.ok(qr.schwarz > qr.w * qr.h / 5, 'Code gezeichnet');
  assert.deepEqual(qr.ecke, [255, 255, 255, 255], 'Ruhezone weiß');
  await page.locator('#dYes').click();
  assert.deepEqual(await leseIn(HANDY).then(d => d.ortsterminUhrzeit), '09:30', 'der Dialog schreibt nichts');

  // 4) Adresse nicht sicher erkannt → Hinweis im Dialog, Ziel ist der Schadenort
  schritt = 'unsichere Adresse';
  await oeffne(UNSICHER);
  await page.locator('#aufsHandy').click();
  await page.locator('#handyZielWarn').waitFor();
  await page.locator('#dYes').click();

  // 5) Handy: Link öffnen → gespeichert, Daten sofort aus der Adresse, Anzeige mit Route und Anrufen
  schritt = 'Handy öffnen';
  const handy = await (await browser.newContext({ viewport: { width: 390, height: 844 }, ...(name === 'chromium' ? { isMobile: true, hasTouch: true } : {}) })).newPage();
  handy.on('pageerror', e => errors.push('Handy: ' + e.message));
  handy.on('console', m => { if (m.type() === 'error') errors.push('Handy console: ' + m.text()); });
  handy.on('dialog', d => d.accept());
  await handy.goto(url);
  await handy.locator('#loeschen').waitFor();
  assert.equal(await handy.evaluate(() => location.hash), '', 'Daten nicht in der Adresse lassen');
  assert.match(await handy.locator('header h1').innerText(), /^26\.0301 /);
  assert.match(await handy.locator('.meldung').innerText(), /auf dem Handy gespeichert/);
  assert.equal(await handy.locator('#appleKarten').count(), 0, 'Android: nur Google Maps');
  assert.equal(await handy.locator('#iosHinweis, #iosWebapp').count(), 0);
  assert.equal(await handy.locator('[aria-label=Adresse] a.gross').getAttribute('href'), 'https://www.google.com/maps/dir/?api=1&destination=Musterstra%C3%9Fe%2012%2C%2099999%20Teststadt');
  assert.deepEqual(await handy.locator('a.tel').evaluateAll(l => l.map(a => a.getAttribute('href'))), ['tel:0999333444']);
  assert.match(await handy.locator('.notiz').innerText(), /<b>kein HTML<\/b>/, 'Notizen als Text, nie als HTML');
  assert.match(await handy.locator('main').innerText(), /09:30 Uhr · Erstbegehung[\s\S]*14:00 Uhr · Nachbeprobung/);
  // 1.71.0: Foto-App mit der Projekt-Nr. öffnen; Android ohne iPhone-Hinweis
  assert.equal(await handy.locator('#fotoApp').getAttribute('href'), basis + 'Bildumbenenner/vorort.html?nr=26.0301');
  assert.match(await handy.locator('#fotoApp').innerText(), /Fotos zu 26\.0301 aufnehmen/); assert.equal(await handy.locator('#nrKopieren').count(), 0);
  assert.doesNotMatch(await handy.locator('#fotoKarte').innerText(), /Safari/);
  assert.equal(await handy.evaluate(() => ['', '26.1', 'Muster', '26.0301/2', '<b>'].map(fotoKarte).filter(Boolean).length), 0, 'ohne gültige Projekt-Nr. keine Karte');
  if (process.env.SHOTS){ await handy.locator('#fotoKarte').scrollIntoViewIfNeeded(); await handy.screenshot({ path: path.join(process.env.SHOTS, 'unterwegs-android.png') }); }
  const gemerkt = await handy.evaluate(() => JSON.parse(localStorage.getItem('spektron-unterwegs')));
  assert.deepEqual(Object.keys(gemerkt.projekte), ['26.0301']);

  // 6) Liste: Zurück, Neuladen; abgelaufene Projekte (letzter Termin vor mehr als 30 Tagen) werden gelöscht
  schritt = 'Liste und Ablauf';
  await handy.locator('.zurueck').click();
  await handy.locator('.zeile[data-nr="26.0301"]').waitFor();
  await handy.evaluate(([alt, neu]) => { const o = JSON.parse(localStorage.getItem('spektron-unterwegs'));
    o.projekte['26.0399'] = { auszug: { f: 'su1', n: '26.0399', o: 'Alt', s: new Date().toISOString(), t: [[alt, '', '']] }, geholt: new Date().toISOString() };
    o.projekte['26.0398'] = { auszug: { f: 'su1', n: '26.0398', o: 'Bald', s: new Date().toISOString(), t: [[neu, '', '']] }, geholt: new Date().toISOString() };
    localStorage.setItem('spektron-unterwegs', JSON.stringify(o)); }, [tag(-31), tag(-29)]);
  await handy.reload();
  await handy.locator('.zeile').first().waitFor();
  assert.deepEqual(await handy.locator('.zeile').evaluateAll(l => l.map(z => z.dataset.nr)), ['26.0301', '26.0398'], 'kommender Termin oben, abgelaufener weg');
  assert.equal(await handy.evaluate(() => '26.0399' in JSON.parse(localStorage.getItem('spektron-unterwegs')).projekte), false);

  // 7) Kaputter Code: Meldung, nichts gespeichert, Adresse sauber
  schritt = 'kaputter Code';
  await handy.goto(basis + 'unterwegs/#p=1.ABCD');
  await handy.locator('.meldung.fehler').waitFor();
  assert.equal(await handy.evaluate(() => location.hash), '');
  assert.equal(await handy.locator('.zeile').count(), 2);

  // 7b) 1.74.1: beim Scannen schon abgelaufen – nicht gespeichert, aber mit Begründung
  schritt = 'beim Scannen abgelaufen';
  const altCode = await handy.evaluate(t => Unterwegs.packen(Unterwegs.auszug({ nr: '26.0397', ort: 'Testort' }, { ortstermin: t, objekt: 'Musterweg 1, 99999 Testort' }, [], new Date().toISOString())), tag(-31));
  await handy.goto('about:blank'); await handy.goto(basis + 'unterwegs/#' + altCode);
  await handy.locator('.meldung.fehler', { hasText: '26.0397 bleibt nicht auf dem Handy' }).waitFor();
  assert.equal(await handy.locator('.zeile').count(), 2);

  // 8) Von Hand löschen
  schritt = 'löschen';
  await handy.locator('.zeile[data-nr="26.0301"] button.auf').click();
  await handy.locator('#loeschen').click();
  await handy.locator('.meldung').waitFor();
  assert.deepEqual(await handy.locator('.zeile').evaluateAll(l => l.map(z => z.dataset.nr)), ['26.0398']);

  // 9) iPhone (1.69.0): Kennung eines iPhones – zusätzlich Apple Karten, Hinweise zu Safari (7 Tage, Home-Bildschirm)
  schritt = 'iPhone';
  if (name === 'chromium'){
    const { userAgent, viewport, deviceScaleFactor, isMobile, hasTouch } = playwright.devices['iPhone 15'];
    const iphoneCtx = await browser.newContext({ userAgent, viewport, deviceScaleFactor, isMobile, hasTouch });
    const iphone = await iphoneCtx.newPage();
    iphone.on('pageerror', e => errors.push('iPhone: ' + e.message));
    await iphone.goto(url);
    await iphone.locator('#loeschen').waitFor();
    assert.equal(await iphone.evaluate(() => location.hash), '');
    assert.equal(await iphone.locator('[aria-label=Adresse] a.gross:not(.zweit)').getAttribute('href'), 'https://www.google.com/maps/dir/?api=1&destination=Musterstra%C3%9Fe%2012%2C%2099999%20Teststadt', 'Google Maps bleibt oben');
    assert.equal(await iphone.locator('#appleKarten').getAttribute('href'), 'https://maps.apple.com/directions?destination=Musterstra%C3%9Fe%2012%2C%2099999%20Teststadt&mode=driving');
    assert.match(await iphone.locator('#appleKarten').innerText(), /Route in Apple Karten/);
    assert.match(await iphone.locator('#fotoKarte').innerText(), /in Safari[\s\S]*nimm besser das Symbol/);
    if (process.env.SHOTS) await iphone.screenshot({ path: path.join(process.env.SHOTS, 'unterwegs-iphone.png') });
    await iphoneCtx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(basis).origin });
    await iphone.locator('#nrKopieren').click(); await iphone.locator('#nrKopieren', { hasText: '✓ 26.0301 kopiert' }).waitFor();
    assert.equal(await iphone.evaluate(() => navigator.clipboard.readText()), '26.0301');
    await iphone.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('nein')); });
    await iphone.locator('#nrKopieren').click(); await iphone.locator('#nrKopieren', { hasText: 'Bitte abtippen: 26.0301' }).waitFor();
    await iphone.locator('.zurueck').click();
    assert.match(await iphone.locator('#iosHinweis').innerText(), /7 Tage[\s\S]*Web-App/);
    assert.equal(await iphone.locator('#iosWebapp').count(), 0);
    // als Web-App vom Home-Bildschirm gestartet: eigener Speicher → deutlicher Hinweis
    const webapp = await iphoneCtx.newPage();
    await webapp.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
    await webapp.goto(basis + 'unterwegs/');
    assert.match(await webapp.locator('#iosWebapp').innerText(), /in Safari an, nicht in dieser Home-Bildschirm-App/);
    // zu alter Browser (ohne DecompressionStream „deflate-raw“): klare Meldung statt „nicht lesbar“
    const alt = await iphoneCtx.newPage();
    await alt.addInitScript(() => { delete window.DecompressionStream; });
    await alt.goto(url);
    assert.match(await alt.locator('.meldung.fehler').innerText(), /zu alt[\s\S]*iOS 16\.4/);
    assert.equal(await alt.evaluate(() => location.hash), '', 'auch dann die Daten nicht in der Adresse lassen');
    await iphoneCtx.close();
  }

  assert.deepEqual(errors, []);
  await browser.close(); server.close();
  console.log(`OK (${name}): Uhrzeit Termin 1 und weitere, QR-Dialog, unsichere Adresse, Handy-Seite, Liste, Ablauf, kaputter Code, Löschen${name === 'chromium' ? ', iPhone (Apple Karten, Safari-Hinweise, alter Browser)' : ''}`);
})().catch(async e => { console.error(`FEHLER bei „${schritt}“:`, e); if (errors.length) console.error(errors); process.exit(1); });
