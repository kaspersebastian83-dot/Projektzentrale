// Projektwechsel nach gescheitertem Speichern: node tests/wechsel-browser.cjs [chromium|webkit]
// Kann „_Projekt.json“ nicht geschrieben werden (Datei gesperrt, Recht entzogen …), dürfen die Eingaben beim Wechsel
// zu einem anderen Projekt nicht still verloren gehen: Projektzentrale fragt nach. Abbrechen bleibt im Projekt, die Eingabe bleibt stehen.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');

const name = process.argv[2] || 'chromium';
const root = path.join(__dirname, '..');
const A = '26.0142 Teststadt', B = '26.0150 Musterhausen';
let schritt = 'Start', seite = null;   // für die Fehlermeldung in CI: wo es hing und was zu sehen war

(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.css') ? 'text/css' : f.endsWith('.js') ? 'application/javascript' : 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await playwright[name].launch(); require('./spektron-start-test.cjs')(browser);
  const page = await (await browser.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); seite = page;
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  await page.waitForSelector('#btnInfo');
  const kann = await page.evaluate(async () => {
    if (!('showDirectoryPicker' in window) || !navigator.storage || !navigator.storage.getDirectory) return false;
    try{ const r = await navigator.storage.getDirectory(); const h = await r.getFileHandle('probe', { create: true }); if (!h.createWritable) return false; await r.removeEntry('probe'); return true; }catch(e){ return false; }
  });
  if (!kann){
    assert.deepEqual(errors, []);
    await browser.close(); server.close();
    console.log(`OK (${name}, ohne Ordnerzugriff: nur Laden geprüft)`);
    return;
  }
  await page.evaluate(async ([a, b]) => {
    const r = await navigator.storage.getDirectory();
    for await (const [n] of r.entries()) await r.removeEntry(n, { recursive: true });
    const archiv = await r.getDirectoryHandle('Mosaik Archivordner', { create: true });
    await archiv.getDirectoryHandle(a, { create: true }); await archiv.getDirectoryHandle(b, { create: true });
    await new Promise((res, rej) => { const q = indexedDB.open('mosaik-suite', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv');
      q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); const s = t.objectStore('kv'); s.put(archiv, 'archiv'); s.put([a], 'zuletzt'); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }; q.onerror = () => rej(q.error); });
  }, [A, B]);
  await page.reload(); await page.waitForSelector('#btnInfo');
  await page.evaluate(async () => { const r = await navigator.storage.getDirectory(); const a = await r.getDirectoryHandle('Mosaik Archivordner'); window.showDirectoryPicker = async () => a; });
  // Mit gespeichertem Ordner öffnet die Projektzentrale das Archiv selbst und wählt A vor. Nur ohne das den Ordner wählen –
  // ein zweites Öffnen (Kopfknopf) startet einen zweiten Scan, der A während der Eingabe erneut auswählt (Wettlauf im Test).
  await page.locator('.proj, #btnStart, #btnGrant').first().waitFor({ timeout: 8000 });
  if (await page.locator('#btnStart').count()) await page.locator('#btnStart').click();
  else if (await page.locator('#btnGrant').count()) await page.locator('#btnGrant').click();
  schritt = 'Projekt A aktiv';
  await page.locator('.proj.active').waitFor({ timeout: 8000 });
  assert.equal(await page.locator('.proj.active').getAttribute('data-name'), A);
  await page.locator('#pj_objekt').waitFor({ state: 'attached', timeout: 8000 });   // Detailansicht von A gezeichnet

  // 1.74.1: Solange B lädt, ist das Formular von A gesperrt – sonst landet die Eingabe in der _Projekt.json von B
  schritt = 'Eingabe während des Ladens';
  const pj = n => page.evaluate(async n => { const r = await navigator.storage.getDirectory(), a = await r.getDirectoryHandle('Mosaik Archivordner'), d = await a.getDirectoryHandle(n);
    for (const o of [await d.getDirectoryHandle('_Spektron').catch(() => null), d]) if (o) try{ return JSON.parse(await (await (await o.getFileHandle('_Projekt.json')).getFile()).text()); }catch(e){} return null; }, n);
  if (!(await page.locator('#pj_notizen').isVisible())) await page.locator('#pjBox > summary').click();
  await page.locator('#pj_notizen').click();
  await page.evaluate(b => { const P = FileSystemDirectoryHandle.prototype, echt = P.getFileHandle, frei = new Promise(r => { window.__frei = () => { P.getFileHandle = echt; r(); }; });
    P.getFileHandle = async function(n, ...x){ if (n === '_Projekt.json' && [b, '_Spektron'].includes(this.name)){ window.__wartet = true; await frei; } return echt.call(this, n, ...x); }; }, B);
  await page.locator(`.proj[data-name="${B}"]`).click();
  await page.waitForFunction(() => window.__wartet);
  assert.equal(await page.locator('#detail').evaluate(e => e.inert), true, 'gesperrt, solange B lädt');
  await page.locator('#pj_notizen').evaluate(e => e.focus()); await page.keyboard.type('Notiz zu A');
  await page.evaluate(() => window.__frei());
  await page.waitForFunction(() => !document.getElementById('detail').inert);
  await page.waitForTimeout(900);
  assert.ok(!((await pj(B)) || {}).notizen, 'nichts in B gelandet');
  // Versanddatum steht ohne „Neu einlesen“ in der Liste
  schritt = 'Versanddatum in der Liste';
  await page.evaluate(() => { for (const d of document.querySelectorAll('#detail details')) d.open = true; });
  await page.locator('#vtBox tr[data-k] .vtAn').first().check();
  await page.locator('#vtBox tr[data-k] .vtAm:not([disabled])').first().fill('2026-12-01');
  await page.waitForFunction(b => /Versandt/.test(document.querySelector(`.proj[data-name="${b}"] .stand`).textContent), B, { timeout: 5000 });
  await page.locator(`.proj[data-name="${A}"]`).first().click();
  await page.waitForFunction(() => document.querySelector('#detail h2')?.textContent.includes('26.0142') && !document.getElementById('detail').inert);
  await page.evaluate(b => { const k = 'spektron-liste-zuletzt'; localStorage.setItem(k, JSON.stringify(JSON.parse(localStorage.getItem(k) || '[]').filter(n => n !== b))); }, B);   // für die Prüfung unten: B gilt als noch nicht geöffnet

  // Speichern scheitert ab jetzt
  await page.evaluate(() => { FileSystemFileHandle.prototype.createWritable = async function(){ throw new DOMException('Die Datei ist von einem anderen Programm gesperrt.', 'NoModificationAllowedError'); }; });
  if (!(await page.locator('#pj_objekt').isVisible())) await page.locator('#pjBox > summary').click();
  await page.locator('#pj_objekt').fill('EFH, Musterweg 7');
  schritt = 'Speichern scheitert sichtbar (#pjSave.err)';
  await page.locator('#pjSave.err').waitFor({ timeout: 5000 });

  // Wechsel: Rückfrage, Abbrechen bleibt im Projekt mit der Eingabe
  schritt = 'Rückfrage beim ersten Wechsel';
  await page.locator(`.proj[data-name="${B}"]`).click();
  const dlg = page.locator('#dialog');
  await dlg.getByText('Änderungen nicht gespeichert').waitFor({ timeout: 5000 });
  assert.match(await dlg.textContent(), /Objekt \/ Adresse/);
  await page.locator('#dNo').click();
  assert.equal(await page.locator('.proj.active').getAttribute('data-name'), A);
  assert.equal(await page.locator('#pj_objekt').inputValue(), 'EFH, Musterweg 7');
  assert.ok(!(JSON.parse(await page.evaluate(() => localStorage.getItem('spektron-liste-zuletzt')) || '[]')).includes(B), 'abgebrochener Wechsel steht nicht unter „Zuletzt geöffnet“ (1.66.0)');

  // 1.74.2: Archivordner wechseln fragt ebenso, Abbrechen behält die Eingabe
  schritt = 'Rückfrage beim Wechsel des Archivordners';
  await page.locator('#btnArchive').click();
  await dlg.getByText('Änderungen nicht gespeichert').waitFor({ timeout: 5000 });
  await page.locator('#dNo').click();
  assert.equal(await page.locator('#pj_objekt').inputValue(), 'EFH, Musterweg 7');

  // „Trotzdem wechseln“ wechselt
  schritt = 'Rückfrage beim zweiten Wechsel';
  await page.locator(`.proj[data-name="${B}"]`).click();
  await dlg.getByText('Änderungen nicht gespeichert').waitFor({ timeout: 5000 });
  await page.locator('#dYes').click();
  await page.waitForFunction(b => { const e = document.querySelector('.proj.active'); return e && e.dataset.name === b; }, B, { timeout: 5000 });
  assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('spektron-liste-zuletzt')))[0], B, 'bestätigter Wechsel steht oben');

  // Ohne offene Änderungen keine Rückfrage
  await page.locator(`.proj[data-name="${A}"]`).click();
  await page.waitForFunction(a => { const e = document.querySelector('.proj.active'); return e && e.dataset.name === a; }, A, { timeout: 5000 });
  assert.equal(await dlg.getByText('Änderungen nicht gespeichert').count(), 0);

  assert.deepEqual(errors, []);

  // 1.74.1: Ordner von B inzwischen gelöscht oder umbenannt – B zeigt den Fehler, A bleibt nicht stehen
  schritt = 'Ordner weg';
  await page.evaluate(async b => { const r = await navigator.storage.getDirectory(); await (await r.getDirectoryHandle('Mosaik Archivordner')).removeEntry(b, { recursive: true }); }, B);
  await page.locator(`.proj[data-name="${B}"]`).first().click();
  await page.waitForFunction(() => { const d = document.getElementById('detail'); return d.querySelector('h2')?.textContent.includes('26.0150') && /nicht lesbar/.test(d.textContent) && !d.inert; }, null, { timeout: 5000 });

  await browser.close(); server.close();
  console.log(`OK (${name}): Rückfrage beim Wechsel nach gescheitertem Speichern, Abbrechen behält die Eingabe`);
})().catch(async e => {
  console.error(e);
  let zustand = '';
  try{ zustand = await seite.evaluate(() => ['pjSave=' + (document.getElementById('pjSave')?.className || '–') + ':' + (document.getElementById('pjSave')?.textContent || '').trim().slice(0, 60),
    'dialog=' + (document.getElementById('dlgBack')?.classList.contains('show') ? (document.getElementById('dialog')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160) : 'zu'),
    'aktiv=' + (document.querySelector('.proj.active')?.dataset.name || '–')].join(' | ')); }catch(_){ zustand = 'Seite nicht lesbar'; }
  console.log(`::error title=Browsertest Projektwechsel ${process.argv[2] || 'chromium'}::${schritt}: ${String(e && e.message || e).split('\n')[0]} · ${zustand}`); process.exit(1);
});
