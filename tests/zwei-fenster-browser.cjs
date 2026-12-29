// 1.74: Zwei Projekte gleichzeitig – Knopf „In neuem Fenster öffnen“, Strg + Klick in der Liste, jedes Fenster mit eigenen Apps,
// Speichern getrennt, Fenstertitel. Alle Daten erfunden. node tests/zwei-fenster-browser.cjs [chromium|webkit]
// SHOTS=<Ordner> legt ein Bild des Projektkopfs ab.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');

const name = process.argv[2] || 'chromium';
const root = path.join(__dirname, '..');
const A = '26.0142 Teststadt', B = '26.0150 Musterhausen';
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const errors = [];
let schritt = 'Start';

(async () => {
  const server = http.createServer((req, res) => {
    const weg = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (weg.startsWith('/labelkit/')){ res.writeHead(200, { 'content-type': TYP['.html'] }); res.end('<!doctype html><title>LabelKit Testziel</title>'); return; }   // nur das Fenster zählt
    const f = path.join(root, weg.replace(/^\/Projektzentrale\//, '').replace(/^\/+/, '') || 'index.html');
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/Projektzentrale/`;
  const browser = await playwright[name].launch(); require('./spektron-start-test.cjs')(browser);
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: process.env.SHOTS ? 2 : 1 });
  ctx.on('page', p => p.on('pageerror', e => errors.push(e.message)));
  const eins = await ctx.newPage();
  await eins.goto(url); await eins.waitForSelector('#btnInfo');
  const kann = await eins.evaluate(async () => {
    if (!('showDirectoryPicker' in window) || !navigator.storage || !navigator.storage.getDirectory) return false;
    try{ const r = await navigator.storage.getDirectory(); const h = await r.getFileHandle('probe', { create: true }); if (!h.createWritable) return false; await r.removeEntry('probe'); return true; }catch(e){ return false; }
  });
  if (!kann){ assert.deepEqual(errors, []); await browser.close(); server.close(); console.log(`OK (${name}, ohne Ordnerzugriff: nur Laden geprüft)`); return; }
  await eins.evaluate(async namen => {
    const archiv = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner', { create: true });
    for (const n of namen) await archiv.getDirectoryHandle(n, { create: true });
    window.showDirectoryPicker = async () => archiv;
  }, [A, B]);
  await eins.locator('#btnStart, #btnArchive').first().click();
  const aktiv = (p, n) => p.waitForFunction(n => { const e = document.querySelector('.proj.active'); return e && e.dataset.name === n && document.querySelector('#pj_objekt'); }, n, { timeout: 8000 });
  const labelkit = () => ctx.pages().filter(p => p.url().includes('/labelkit/')).map(p => new URLSearchParams(new URL(p.url()).hash.slice(1)).get('projekt')).sort();
  const oeffneLabelKit = async (p, erwartet) => { await p.locator('#goLabel').click();
    const bis = Date.now() + 5000; while (JSON.stringify(labelkit()) !== JSON.stringify(erwartet) && Date.now() < bis) await p.waitForTimeout(50);
    assert.deepEqual(labelkit(), erwartet); };

  schritt = 'Knopf im Projekt öffnet dasselbe Projekt in einem zweiten Fenster';
  await eins.locator(`.proj[data-name="${A}"]`).click(); await aktiv(eins, A);
  assert.match(await eins.title(), /^26\.0142 Teststadt – Projektzentrale /);
  if (process.env.SHOTS) await eins.screenshot({ path: path.join(process.env.SHOTS, 'projektkopf.png'), clip: { x: 0, y: 0, width: 1400, height: 420 } });
  let [zwei] = await Promise.all([ctx.waitForEvent('page'), eins.locator('#neuesFenster').click()]);
  await aktiv(zwei, A);
  assert.equal(await zwei.evaluate(() => window.opener), null, 'unabhängiges Fenster');
  assert.equal(new URL(zwei.url()).hash, '', 'Sprungadresse danach bereinigt');
  await zwei.close();

  schritt = 'Strg + Klick in der Liste: anderes Projekt im neuen Fenster, das erste bleibt stehen';
  [zwei] = await Promise.all([ctx.waitForEvent('page'), eins.locator(`.proj[data-name="${B}"]`).click({ modifiers: ['Control'] })]);
  await aktiv(zwei, B);
  await aktiv(eins, A);
  assert.match(await zwei.title(), /^26\.0150 Musterhausen – Projektzentrale /);

  schritt = 'jedes Fenster speichert in sein Projekt';
  for (const [p, t] of [[eins, 'Objekt A'], [zwei, 'Objekt B']]){ await p.locator('#pjAendern').click(); await p.locator('#pj_objekt').fill(t); }
  for (const p of [eins, zwei]) await p.waitForFunction(() => document.querySelector('#pjSave')?.classList.contains('ok'));
  const objekt = n => eins.evaluate(async n => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner')).getDirectoryHandle(n);
    return JSON.parse(await (await (await d.getFileHandle('_Projekt.json')).getFile()).text()).objekt; }, n);
  assert.equal(await objekt(A), 'Objekt A'); assert.equal(await objekt(B), 'Objekt B');

  schritt = 'jedes Fenster hat sein eigenes LabelKit';
  await oeffneLabelKit(eins, [A]);
  await oeffneLabelKit(zwei, [A, B]);
  await oeffneLabelKit(eins, [A, B]);   // noch einmal: dasselbe Fenster, kein drittes

  schritt = 'einfacher Klick wechselt wie bisher im selben Fenster';
  const vorher = ctx.pages().length;
  await zwei.locator(`.proj[data-name="${A}"]`).click(); await aktiv(zwei, A);
  assert.equal(ctx.pages().length, vorher);

  assert.deepEqual(errors, []);
  await browser.close(); server.close();
  console.log(`OK (${name}): Knopf, Strg + Klick, getrennt gespeichert, eigene App-Fenster, Fenstertitel`);
})().catch(e => { console.error(`FEHLER bei „${schritt}“:`, e); if (errors.length) console.error(errors); process.exit(1); });
