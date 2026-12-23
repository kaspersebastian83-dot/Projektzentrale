// 1.72.0: Knopf „Entwurf ist fertig“ – node tests/entwurf-fertig-browser.cjs [chromium]
// Erfundenes Archiv im OPFS; Word-Dateien echt aus BerichtKits Modulen (tests/fixtures/kennzeilen, erfundene Beispieldaten).
//  A  Entwurf ohne Lücken → ein Klick in „Jetzt dran“: fertiger Name, Entwurf weg, Vermerk in _BerichtKit.json unter „berichte“, Datei gewählt,
//     Anlage angehakt, danach „Ans Büro übergeben“ ohne Rückfrage.
//  B  Entwurf mit Lücken → Rückfrage mit Liste; Esc ändert nichts, „Trotzdem fertig“ legt ab (Lückenzahl im Vermerk).
//  C  rote Kopfzeile „ENTWURF – nicht versenden“ → wird nicht fertig, Hinweis auf BerichtKit.   D  fertige Datei da → nichts überschrieben.
//  E  Datei noch in Word offen → Rückfrage, „Abbrechen“ vorn.   F  2. Mitteilung als Entwurf neben der übergebenen 1.
//  G  Entwurf direkt übergeben → Rückfrage „heißt noch Entwurf“.   H  von Hand umbenannt → Anlage trotzdem angehakt.
//  I  nicht lesbar → Rückfrage.   J  Entwurf mit eigenem Namen → kein Knopf.   K  anderes Fenster schreibt gerade → wartet, überschreibt nichts.
//  L  kurzer Lesefehler → nichts bleibt liegen, zweiter Klick klappt.   M  Lesefehler bleibt → Hinweis auf die leere Datei, sie wird nicht von selbst gelöscht.
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const playwright = require('playwright');
const name = process.argv[2] || 'chromium', root = path.join(__dirname, '..'), fix = n => fs.readFileSync(path.join(__dirname, 'fixtures', 'kennzeilen', n)).toString('base64');
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const P = Object.fromEntries(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'].map((k, i) => [k, `99.90${10 + i} Entwurfprobe${k} Teststadt Ste`])), nr = k => P[k].slice(0, 7);
const ew = (k, n = 1) => `${n}._Mitteilung_${nr(k)}_ENTWURF.docx`, fe = (k, n = 1) => `${n}._Mitteilung_${nr(k)}.docx`;
const DATEIEN = {
  A: [[ew('A'), 'fertig.docx']], B: [[ew('B'), 'ohne.docx']], C: [[ew('C'), 'entwurf.docx']], D: [[fe('D'), 'fertig.docx'], [ew('D'), 'ohne.docx']],
  E: [[ew('E'), 'fertig.docx'], ['~$' + ew('E').slice(2), null]], F: [[fe('F'), 'fertig.docx'], [ew('F', 2), 'fertig.docx']], G: [[ew('G'), 'fertig.docx']],
  H: [[fe('H'), 'fertig.docx']], I: [[ew('I'), null]], J: [['1._Mitteilung Entwurf Ste.docx', 'fertig.docx']], K: [[ew('K'), 'fertig.docx']], L: [[ew('L'), 'fertig.docx']], M: [[ew('M'), 'fertig.docx']],
};
const B64 = {}; for (const l of Object.values(DATEIEN)) for (const [, f] of l) if (f) B64[f] = fix(f);
const vermerk = (k, n = 1) => ({ datei: fe(k, n), entwurf: ew(k, n), am: '2026-12-02T09:00:00.000Z', von: 'Ste', art: 'brand', mitteilung: n, anlagen: [`Pläne/Probenplan-${k}.pdf`], luecken: 4 });
const BK = Object.fromEntries(Object.keys(P).filter(k => k !== 'J').map(k => [k, { format: 'spektron-bericht', version: 1, projekt: nr(k), art: 'brand', form: { labor: 'Labor L' }, berichte: [], entwuerfe: [vermerk(k, k === 'F' ? 2 : 1)] }]));
let teile = 0; const ok = t => { teile++; console.log('ok –', t); };
(async () => {
  const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/pz\//, '') || 'index.html');
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const basis = `http://127.0.0.1:${server.address().port}/pz/`, errors = [];
  const browser = await playwright[name].launch(); require('./spektron-start-test.cjs')(browser, '26.0560');
  try{
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: 'block', timezoneId: 'Europe/Berlin', locale: 'de-DE' });
    await ctx.addInitScript(() => { try{ localStorage.setItem('willkommen-gelesen', '1'); localStorage.setItem('spektron-ich', 'Ste'); }catch(e){} });
    const page = await ctx.newPage(); page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await page.goto(basis + 'manifest.webmanifest');
    const kann = await page.evaluate(async () => { try{ const r = await navigator.storage.getDirectory(), h = await r.getFileHandle('probe', { create: true }); if (!h.createWritable) return false; await r.removeEntry('probe'); return true; }catch(e){ return false; } });
    if (!kann){ console.log(`OK (${name}, ohne Ordnerzugriff übersprungen)`); return; }
    await page.evaluate(async ([P, DATEIEN, B64, BK]) => {
      const A = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner', { create: true });
      const put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const sub = async (d, ...t) => { for (const x of t) d = await d.getDirectoryHandle(x, { create: true }); return d; };
      await put(A, '_Spektron-Mitarbeiter.json', JSON.stringify({ format: 'spektron-mitarbeiter', version: 1, personen: [{ ordnerKuerzel: 'Ste', appKuerzel: 'Ste', name: 'Stefan Beispiel', aktiv: true }] }));
      for (const [k, ordner] of Object.entries(P)){
        const nr = ordner.slice(0, 7), p = await sub(A, ordner);
        for (const s of ['Fotos', 'Pläne', 'Laboraufträge', 'Laborergebnisse', 'Mitteilungen', 'Emails', 'Rechnung Labore']) await sub(p, s);
        await put(await sub(p, '_Spektron'), '_Projekt.json', JSON.stringify({ format: 'mosaik-projekt', version: 1, projektnummer: nr, objekt: 'Erfundenes Objekt, Musterweg 1, 12345 Teststadt', nutzung: 'Wohnen',
          auftraggeber: 'Erfundene Versicherung AG, z. Hd. Frau Beispiel, Beispielallee 1, 12345 Musterstadt', schadendatum: '2026-11-18', ortstermin: '2026-11-20', sachverstaendiger: 'Stefan Beispiel' }));
        await put(await sub(p, 'Laboraufträge'), nr + '_PAK_2026-11-20_Laborübergabe.xls', 'erfunden');
        await put(await sub(p, 'Laborergebnisse'), '_Ergebnisse.json', JSON.stringify({ format: 'spektron-ergebnisse', version: 1, vollstaendig: true, offen: [], berichte: [], stand: '' }));
        await put(await sub(p, 'Pläne'), `Probenplan-${k}.pdf`, '%PDF erfunden');
        if (BK[k]) await put(await sub(p, '_Spektron', 'BerichtKit'), '_BerichtKit.json', JSON.stringify(BK[k], null, 1));
        for (const [n, f] of DATEIEN[k]){ await put(await sub(p, 'Mitteilungen'), n, f ? Uint8Array.from(atob(B64[f]), c => c.charCodeAt(0)) : 'erfundener Platzhalter'); await new Promise(r => setTimeout(r, 20)); }
      }
      const id = 'aufgabe-F-1', nrF = P.F.slice(0, 7);   // 1. Mitteilung von F liegt schon beim Büro
      await put(await sub(A, P.F, '_Spektron', 'Buero', 'aufgaben'), id + '.json', JSON.stringify({ format: 'spektron-buerokit', version: 1, typ: 'aufgabe', id, erstellt: '2026-11-25T09:00:00.000Z', von: 'Ste', projekt: { name: P.F, nr: nrF },
        art: 'gutachten', titel: 'Gutachten', word: `Mitteilungen/1._Mitteilung_${nrF}.docx`, empfaenger: [{ gruppe: 'auftraggeber', label: 'Auftraggeber', details: 'Erfundene Versicherung AG' }], anlagen: [] }));
      await new Promise((ok, no) => { const r = indexedDB.open('mosaik-suite', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => no(r.error);
        r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(A, 'archiv'); t.oncomplete = () => { r.result.close(); ok(); }; }; });
    }, [P, DATEIEN, B64, BK]);
    await page.goto(basis); await page.locator('.proj').first().waitFor(); await page.waitForFunction(() => ![...document.querySelectorAll('.proj')].some(e => e.dataset.gruppe === 'lesen'));
    const bereit = n => page.waitForFunction(n => document.querySelector('.proj.active')?.dataset.name === n && document.querySelector('#bueroPanel')?.dataset.projekt === n
      && !/Wird gelesen/.test(document.querySelector('#bueroPanel [data-ab-stand]')?.textContent || 'Wird gelesen') && document.querySelector('#bueroPanel [data-ab-word]')?.options.length > 0, n);
    const waehlen = async k => { await page.locator(`.proj[data-name="${P[k]}"]`).click(); await bereit(P[k]); await page.waitForTimeout(400); };
    const stand = () => page.evaluate(() => { const q = s => document.querySelector('#bueroPanel ' + s), b = q('[data-ab-entwurf]'), t = e => (e?.innerText || '').replace(/\s+/g, ' ').trim();
      return { jetzt: t(document.getElementById('jetzt')), aktion: document.getElementById('jetztGo')?.dataset.aktion, kachel: t(document.querySelector('[data-kachel="bericht"] .kn')), offen: q('[data-ab-form]').open, wert: q('[data-ab-word]').value,
        block: b && !b.hidden ? t(b) : '', msg: q('[data-ab-msg]').textContent, err: q('[data-ab-msg]').classList.contains('err'), anl: [...document.querySelectorAll('[data-ab-anl-rel]:checked')].map(e => e.dataset.abAnlRel) }; });
    const lies = k => page.evaluate(async n => { let p = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'); p = await p.getDirectoryHandle(n);
      const dateien = {}; for await (const f of (await p.getDirectoryHandle('Mitteilungen')).values()) dateien[f.name] = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await (await f.getFile()).arrayBuffer()))].slice(0, 8).join();
      const s = await p.getDirectoryHandle('_Spektron'); let bk = null, auf = [];
      try{ bk = JSON.parse(await (await (await (await s.getDirectoryHandle('BerichtKit')).getFileHandle('_BerichtKit.json')).getFile()).text()); }catch(e){}
      try{ for await (const f of (await (await s.getDirectoryHandle('Buero')).getDirectoryHandle('aufgaben')).values()) auf.push(JSON.parse(await (await f.getFile()).text())); }catch(e){}
      return { dateien, bk, auf: auf.map(a => [a.word, a.anlagen]).sort() }; }, P[k]);
    /** Knopf drücken, Dialoge beantworten ('ja' | 'nein' | 'esc'), warten bis fertig → Dialoge */
    const klick = async (sel, antworten = []) => { const dialoge = []; await page.locator(sel).click();
      for (let ruhe = 0; ruhe < 12;){ await page.waitForTimeout(50);
        if (!await page.locator('#dlgBack.show').count()){ ruhe = await page.locator('#bueroPanel [data-ab-los]').isDisabled() ? 0 : ruhe + 1; continue; }
        dialoge.push(await page.evaluate(() => ({ titel: document.querySelector('#dialog h3').textContent, text: document.querySelector('#dialog .m').innerText.replace(/\s+/g, ' ').trim(), knoepfe: [...document.querySelectorAll('#dialog .btns button')].map(b => b.textContent + (b.classList.contains('primary') ? '*' : '')) })));
        const a = antworten.shift(); if (a === 'ja') await page.locator('#dYes').click(); else if (a === 'esc') await page.keyboard.press('Escape'); else await page.locator('#dNo').click(); ruhe = 0; }
      return dialoge; };
    const FERTIG = '[data-ab-fertig]', TEXT = 'Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken';

    await waehlen('A');
    { const vor = await lies('A'), s = await stand();
      assert.equal(s.jetzt, `JETZT DRAN Gutachten schreiben ${TEXT} Entwurf ist fertig →`); assert.equal(s.aktion, 'entwurf'); assert.equal(s.kachel, 'Brandbericht', 'Kachel ohne Haken'); assert.equal(s.offen, true, 'Formular offen'); assert.equal(s.wert, '?');
      assert.equal(s.block, `„${ew('A')}“ ist noch ein Entwurf. In Word fertig geschrieben und gespeichert? Entwurf ist fertig Prüft auf offene Lücken und legt den Bericht als „${fe('A')}“ ab.`);
      assert.deepEqual(await klick('#jetztGo'), [], 'ohne Lücken keine Rückfrage');
      const nach = await lies('A'), t = await stand();
      assert.deepEqual(nach.dateien, { [fe('A')]: vor.dateien[ew('A')] }, 'gleicher Inhalt, Entwurf weg');
      const { entwurf, ...b } = vermerk('A'); assert.deepEqual(nach.bk, (({ entwuerfe, ...x }) => ({ ...x, berichte: [{ ...b, luecken: 0 }] }))(BK.A));
      assert.equal(t.msg, `✓ Fertig: „${fe('A')}“ – jetzt ans Büro übergeben`); assert.equal(t.err, false); assert.equal(t.wert, 'Mitteilungen/' + fe('A')); assert.equal(t.block, ''); assert.deepEqual(t.anl, ['Pläne/Probenplan-A.pdf']);
      assert.equal(t.kachel, 'Brandbericht ✓'); assert.equal(t.aktion, 'uebergeben');
      assert.deepEqual(await klick('#bueroPanel [data-ab-los]'), [], 'Übergabe ohne Rückfrage'); assert.deepEqual((await lies('A')).auf, [['Mitteilungen/' + fe('A'), ['Pläne/Probenplan-A.pdf']]]);
      ok('Ohne Lücken: ein Klick, fertiger Name, Vermerk, Anlage angehakt, Übergabe ohne Rückfrage'); }

    await waehlen('B');
    { const vor = await lies('B'), d = await klick('#bueroPanel ' + FERTIG, ['esc']);
      assert.equal(d.length, 1); assert.equal(d[0].titel, 'Noch Lücken im Entwurf'); assert.match(d[0].text, /enthält noch .*gelb markierte Lücke.*Schon ausgefüllt\? Dann in Word nur noch die gelbe Markierung entfernen und speichern\. Trotzdem als fertig ablegen\?$/); assert.deepEqual(d[0].knoepfe, ['Abbrechen*', 'Trotzdem fertig']);
      assert.deepEqual(await lies('B'), vor, 'Esc ändert nichts');
      assert.equal((await klick('#bueroPanel ' + FERTIG, ['ja'])).length, 1); const n = await lies('B');
      assert.deepEqual(Object.keys(n.dateien), [fe('B')]); assert.ok(n.bk.berichte[0].luecken > 0); ok('Mit Lücken: Rückfrage mit Liste, Esc ändert nichts, „Trotzdem fertig“ legt ab'); }

    for (const [k, titel, text, knoepfe] of [['C', 'Bericht ist noch gesperrt', /Kopfzeile „ENTWURF – nicht versenden“.*In BerichtKit nachsehen, was noch fehlt, und den Bericht neu speichern/, ['Abbrechen*', 'BerichtKit öffnen']], ['E', 'Noch in Word offen?', /erst in Word speichern und schließen/, ['Abbrechen*', 'Trotzdem weiter']], ['I', 'Word-Datei nicht geprüft', /ließ sich nicht auf offene Lücken prüfen/, ['Abbrechen*', 'Trotzdem fertig']]]){
      await waehlen(k); const vor = await lies(k), d = await klick('#jetztGo', ['nein']);
      assert.equal(d.length, 1, k); assert.equal(d[0].titel, titel); assert.match(d[0].text, text); assert.deepEqual(d[0].knoepfe, knoepfe); assert.deepEqual(await lies(k), vor, k + ': Abbrechen ändert nichts'); assert.equal(await page.locator('#bueroPanel ' + FERTIG).isEnabled(), true); }
    ok('Rote Kopfzeile, in Word offen, nicht lesbar: Rückfrage, Abbrechen ändert nichts');

    await waehlen('D');
    { const vor = await lies('D'); let s = await stand(); assert.equal(s.wert, 'Mitteilungen/' + fe('D')); assert.equal(s.block, '', 'fertige Datei gewählt: kein Block');
      await page.locator('#bueroPanel [data-ab-word]').selectOption('Mitteilungen/' + ew('D')); assert.deepEqual(await klick('#bueroPanel ' + FERTIG), []); s = await stand();
      assert.equal(s.err, true); assert.equal(s.msg, `Nicht abgelegt: „${fe('D')}“ gibt es schon in „Mitteilungen“ und wird nicht überschrieben. Die alte Datei erst umbenennen oder löschen, dann noch einmal klicken.`);
      assert.deepEqual(await lies('D'), vor); ok('Fertige Datei schon da: nichts überschrieben, Satz sagt was zu tun ist'); }

    await waehlen('F');
    { const vor = await lies('F'); assert.equal((await stand()).aktion, 'entwurf'); assert.deepEqual(await klick('#jetztGo'), []); const n = await lies('F'), s = await stand();
      assert.deepEqual(n.dateien, { [fe('F')]: vor.dateien[fe('F')], [fe('F', 2)]: vor.dateien[ew('F', 2)] }); assert.equal(s.wert, 'Mitteilungen/' + fe('F', 2)); assert.equal(s.aktion, 'uebergeben'); assert.deepEqual(n.auf, vor.auf);
      ok('2. Mitteilung als Entwurf neben der übergebenen 1.: nur die 2. wird fertig und gewählt'); }

    await waehlen('G');
    { await page.locator('#bueroPanel [data-ab-word]').selectOption('Mitteilungen/' + ew('G')); const d = await klick('#bueroPanel [data-ab-los]', ['nein']);
      assert.equal(d.length, 1); assert.equal(d[0].titel, 'Noch ein Entwurf'); assert.equal(d[0].text, `„${ew('G')}“ heißt noch „Entwurf“. Ist der Bericht fertig, erst „Entwurf ist fertig“ klicken – dann bekommt er seinen fertigen Namen. Trotzdem ans Büro übergeben?`);
      assert.deepEqual(d[0].knoepfe, ['Abbrechen*', 'Trotzdem übergeben']); assert.deepEqual((await lies('G')).auf, []); ok('Entwurf direkt übergeben: Rückfrage'); }

    await waehlen('H');
    { const s = await stand(); assert.equal(s.wert, 'Mitteilungen/' + fe('H')); assert.deepEqual(s.anl, ['Pläne/Probenplan-H.pdf']); assert.equal(s.kachel, 'Brandbericht ✓'); assert.equal(s.block, ''); ok('Von Hand umbenannt: Anlage trotzdem angehakt'); }

    // Sofort nach dem Neuladen geklickt, bevor „Mitteilungen“ für das Formular gelesen ist (Fund des Kettentests): der Klick geht nicht verloren
    await waehlen('G');
    await page.addInitScript(() => { if (sessionStorage.langsam){ const lesen = FileSystemDirectoryHandle.prototype.getDirectoryHandle; FileSystemDirectoryHandle.prototype.getDirectoryHandle = async function(...a){ if (a[0] === 'Pläne') await new Promise(r => setTimeout(r, 1500)); return lesen.apply(this, a); }; } });
    await page.evaluate(() => { sessionStorage.langsam = '1'; }); await page.reload();
    await page.waitForFunction(() => document.getElementById('jetztGo')?.dataset.aktion === 'entwurf' && /Wird gelesen/.test(document.querySelector('#bueroPanel [data-ab-stand]')?.textContent || ''), null, { polling: 10 });
    await page.locator('#jetztGo').click(); await page.locator('#bueroPanel [data-ab-msg]').filter({ hasText: '✓ Fertig: ' }).waitFor(); assert.deepEqual(Object.keys((await lies('G')).dateien), [fe('G')]); ok('Klick, bevor alles gelesen ist: wird trotzdem ausgeführt');
    await page.evaluate(() => { delete sessionStorage.langsam; }); await page.reload(); await page.locator('.proj').first().waitFor();

    // Ein anderes Fenster (BerichtKit oder Projektzentrale) schreibt gerade in dieses Projekt und legt dabei den fertigen Bericht an (Review #122)
    await waehlen('K');
    { await page.evaluate(n => new Promise(da => { navigator.locks.request('berichtkit:projekt:' + n, () => { da(); return new Promise(r => { window.sperreFrei = r; }); }); }), P.K);
      await page.locator('#jetztGo').click(); await page.waitForTimeout(700); assert.deepEqual(Object.keys((await lies('K')).dateien), [ew('K')], 'wartet auf das andere Fenster');
      await page.evaluate(async ([n, f]) => { const a = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'), m = await (await a.getDirectoryHandle(n)).getDirectoryHandle('Mitteilungen');
        const w = await (await m.getFileHandle(f, { create: true })).createWritable(); await w.write('aus dem anderen Fenster'); await w.close(); }, [P.K, fe('K')]);
      const vor = await lies('K'); await page.evaluate(() => window.sperreFrei());
      await page.locator('#bueroPanel [data-ab-msg]').filter({ hasText: 'gibt es schon' }).waitFor(); assert.deepEqual(await lies('K'), vor); ok('Anderes Fenster schreibt gerade: wartet, danach nichts überschrieben'); }

    // Die eben angelegte Datei lässt sich nicht lesen (Netzlaufwerk, Virenscanner; Fund Dr. S, #122)
    await page.evaluate(() => { const g = FileSystemFileHandle.prototype.getFile; window.leseFehler = { name: '', n: 0 };
      FileSystemFileHandle.prototype.getFile = async function(){ if (this.name === leseFehler.name && leseFehler.n-- > 0) throw new DOMException('could not be read', 'NotReadableError'); return g.call(this); }; });
    const stoeren = (k, n) => page.evaluate(x => { [leseFehler.name, leseFehler.n] = x; }, [fe(k), n]);
    await waehlen('L');
    { const vor = await lies('L'); await stoeren('L', 1); assert.deepEqual(await klick('#jetztGo'), []); const s = await stand();
      assert.equal(s.err, true); assert.equal(s.msg, 'Nicht abgelegt: Die Datei ließ sich gerade nicht lesen. Der Entwurf ist unverändert – bitte noch einmal klicken.'); assert.deepEqual(await lies('L'), vor, 'keine leere fertige Datei');
      await klick('#jetztGo'); assert.deepEqual((await lies('L')).dateien, { [fe('L')]: vor.dateien[ew('L')] }); ok('Kurzer Lesefehler: nichts bleibt liegen, zweiter Klick legt ab'); }
    await waehlen('M');
    { const vor = await lies('M'); await stoeren('M', 1e6); await klick('#bueroPanel ' + FERTIG); let s = await stand(); await stoeren('M', 0);
      assert.equal(s.err, true); assert.equal(s.msg, `Nicht abgelegt: Die Datei ließ sich gerade nicht lesen. Der Entwurf ist unverändert. Unter „${fe('M')}“ liegt aber vielleicht noch eine leere Datei: Bitte in „Mitteilungen“ nachsehen und sie löschen, wenn sie 0 KB hat. Dann noch einmal klicken.`);
      const mitte = await lies('M'); assert.deepEqual(Object.keys(mitte.dateien).sort(), [ew('M'), fe('M')].sort()); assert.equal(mitte.dateien[ew('M')], vor.dateien[ew('M')]);
      await klick('#bueroPanel ' + FERTIG); s = await stand(); assert.equal(s.msg, `Nicht abgelegt: Unter „${fe('M')}“ liegt in „Mitteilungen“ eine leere Datei (0 KB), wahrscheinlich von einem abgebrochenen Versuch. Bitte diese leere Datei löschen, dann noch einmal klicken. Der Entwurf ist unverändert.`);
      assert.deepEqual(await lies('M'), mitte, 'nicht von selbst gelöscht'); ok('Lesefehler bleibt: Hinweis nennt die leere Datei, nichts ungeprüft gelöscht'); }

    await waehlen('J');
    { const s = await stand(); assert.equal(s.aktion, 'berichtkit'); assert.equal(s.block, ''); ok('Entwurf mit eigenem Namen: kein Knopf, wie bisher'); }
    assert.deepEqual(errors, [], 'keine Seitenfehler'); console.log(`entwurf-fertig-browser: ${teile} Teile bestanden.`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
