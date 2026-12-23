// 1.63.1 (Fehlersuche Dezember, Lauf 2, G1): Kein Entwurf geht als fertiges Gutachten ans Büro – node tests/entwurf-browser.cjs [chromium]
// Erfundenes Archiv im OPFS, Word-Dateien echt aus BerichtKits Modulen (tests/fixtures/kennzeilen, erfundene Beispieldaten).
//  1.63.2: Kachel „Bericht“, „Jetzt dran“ und Zeile mit nur einem Entwurf (A, C, L); Esc bricht die Lücken-Rückfrage ab (E).
//  A  2. Mitteilung nur als Entwurf (BerichtKit „Entwurf herunterladen“, Kopfzeilen ENTWURF + Vorläufig, keine Lücke) neben der schon
//     übergebenen 1. → nicht vorgewählt, „bitte wählen“; von Hand gewählt → Rückfrage „Entwurf“, „Abbrechen“ vorn; Esc, Abbrechen und
//     „Trotzdem übergeben“; Satz „Vorläufig“ in Rückfrage und Meldung. Dazu Kachel, „Jetzt dran“ und Zeile (ab 1.63.2 geprüft).
//  B  eine Mitteilung als fertige Datei und als neuerer Entwurf → die fertige ist vorgewählt (1.63.0: der Entwurf); Entwurf von Hand → Rückfrage.
//  C  nur ein Entwurf → „bitte die Mitteilung wählen“ mit Satz zu Entwürfen; von Hand → Rückfrage Entwurf, danach wie immer die Lücken.
//  D  ÜBUNG-Datei außerhalb der Übung → Rückfrage „Übung“ (Abbrechen vorn), danach die Lücken wie immer.
//  E  Vorläufig mit Lücken → Satz in der Lücken-Rückfrage und in der Meldung; F Vorläufig ohne Lücken → kein Dialog, Satz in der Meldung.
//  G/H/I  normaler Bericht mit Lücken, ohne Lücken, nicht lesbar → genau wie Projektzentrale 1.63.0 (Git-Historie, gleiche Daten in einem
//     eigenen Browser-Kontext): Auswahl, Hinweis, Dialog, Meldung, Büroaufgabe.
//  L  fertige 2. Mitteilung und neuerer Entwurf derselben Nummer → die fertige vorgewählt, Anlagen-Liste (BerichtKit) und Büroaufgabe zu ihr.
//  M  ÜBUNG + ENTWURF außerhalb der Übung → eine Rückfrage mit beiden Sätzen; Klick neben den Dialog = Abbrechen.
//  Ü  echte Übung über die Oberfläche: ÜBUNG-Datei → keine Übungs-Rückfrage (nur Lücken wie immer); ÜBUNG + ENTWURF → nur die Entwurfs-Rückfrage.
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), http = require('node:http'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const playwright = require('playwright');
const name = process.argv[2] || 'chromium', root = path.join(__dirname, '..'), STAND_VOR = 'cfce523';   // Projektzentrale 1.63.0
const FIX = path.join(__dirname, 'fixtures', 'kennzeilen'), fix = n => fs.readFileSync(path.join(FIX, n)).toString('base64');
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const P = {
  A: '26.0620 Entwurfweg Teststadt Ste', B: '26.0621 Zweidateien Teststadt Ste', C: '26.0622 Nurentwurf Teststadt Ste', D: '26.0623 Uebungsdatei Teststadt Ste',
  E: '26.0624 Vorlaeufig Teststadt Ste', F: '26.0625 Vorlaeufigfertig Teststadt Ste', G: '26.0626 Normal Teststadt Ste', H: '26.0627 Fertig Teststadt Ste', I: '26.0628 Unlesbar Teststadt Ste',
  L: '26.0629 Zweifach Teststadt Ste', M: '26.0630 Uebungentwurf Teststadt Ste',
};
const nr = k => P[k].slice(0, 7);
// je Projekt: Word-Dateien in „Mitteilungen“ in dieser Reihenfolge geschrieben (OPFS: Änderungszeit = Schreibzeit, die letzte ist die neueste)
const DATEIEN = {
  A: [['1._Mitteilung_26.0620.docx', 'fertig.docx'], ['2._Mitteilung_26.0620_ENTWURF.docx', 'entwurf-vorlaeufig.docx']],
  B: [['1._Mitteilung_26.0621.docx', 'fertig.docx'], ['1._Mitteilung_26.0621_ENTWURF.docx', 'entwurf.docx']],
  C: [['1._Mitteilung_26.0622_ENTWURF.docx', 'entwurf.docx']],
  D: [['1._Mitteilung_26.0623.docx', 'uebung.docx']],
  E: [['1._Mitteilung_26.0624.docx', 'vorlaeufig-luecken.docx']],
  F: [['1._Mitteilung_26.0625.docx', 'vorlaeufig.docx']],
  G: [['1._Mitteilung_26.0626.docx', 'ohne.docx']],
  H: [['1._Mitteilung_26.0627.docx', 'fertig.docx']],
  I: [['1._Mitteilung_26.0628.docx', null]],   // keine Word-Datei (Text) – „Word-Datei nicht geprüft“ wie bisher
  // L (Review): 2. Mitteilung fertig gespeichert (BerichtKit-Eintrag mit Prüfbericht) und danach ein neuerer Entwurf derselben Nummer
  L: [['1._Mitteilung_26.0629.docx', 'fertig.docx'], ['2._Mitteilung_26.0629.docx', 'fertig.docx'], ['2._Mitteilung_26.0629_ENTWURF.docx', 'entwurf-vorlaeufig.docx']],
  M: [['1._Mitteilung_26.0630.docx', 'uebung-entwurf.docx']],   // ÜBUNG + ENTWURF außerhalb der Übung, Name ohne „Entwurf“
};
const B64 = {}; for (const l of Object.values(DATEIEN)) for (const [, f] of l) if (f && !B64[f]) B64[f] = fix(f);
const errors = [];
let altRoot = '';

(async () => {
  try{ altRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pz-1.63.0-')); execFileSync('sh', ['-c', `git -C "${root}" archive ${STAND_VOR} | tar -x -C "${altRoot}"`]); }
  catch(e){ if (process.env.GIT_HISTORIE_PFLICHT) throw e; altRoot = ''; console.log('(Projektzentrale 1.63.0 nicht in der Git-Historie – Vergleich übersprungen)'); }
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.startsWith('/teamkit/') || p.startsWith('/aidkit/') || p.startsWith('/lektorkit/')){ res.writeHead(200, { 'content-type': TYP['.html'] }); return res.end('<!doctype html><title>Testziel</title>'); }
    const [base, rel] = p.startsWith('/pz/') ? [root, p.slice(4)] : p.startsWith('/alt/') && altRoot ? [altRoot, p.slice(5)] : [null, ''];
    const f = base && path.join(base, rel || 'index.html');
    if (!f || !f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = p => `http://127.0.0.1:${server.address().port}${p}`;
  const browser = await playwright[name].launch(); require('./spektron-start-test.cjs')(browser, '26.0560');

  /** Neuer Kontext mit eigenem OPFS und erfundenem Archiv; Seite auf `basis` (/pz/ oder /alt/). */
  async function kontext(basis, projekte){
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: 'block', timezoneId: 'Europe/Berlin', locale: 'de-DE' });
    await ctx.addInitScript(() => { try{ localStorage.setItem('willkommen-gelesen', '1'); localStorage.setItem('spektron-ich', 'Ste'); }catch(e){} });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(basis + ': ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push(basis + ' console: ' + m.text()); });
    page.on('dialog', d => { errors.push('natives Dialogfenster: ' + d.message()); d.dismiss(); });
    await page.goto(url(basis + 'manifest.webmanifest'));
    const kann = await page.evaluate(async () => { try{ const r = await navigator.storage.getDirectory(); const h = await r.getFileHandle('probe', { create: true }); if (!h.createWritable) return false; await r.removeEntry('probe'); return true; }catch(e){ return false; } });
    if (!kann) return null;
    await page.evaluate(async ([P, DATEIEN, B64, keys]) => {
      const root = await navigator.storage.getDirectory(); for await (const [k] of root.entries()) await root.removeEntry(k, { recursive: true });
      const A = await root.getDirectoryHandle('Mosaik Archivordner', { create: true });
      const put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const sub = async (d, ...t) => { for (const x of t) d = await d.getDirectoryHandle(x, { create: true }); return d; };
      const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      await put(A, '_Spektron-Mitarbeiter.json', JSON.stringify({ format: 'spektron-mitarbeiter', version: 1, personen: [{ ordnerKuerzel: 'Ste', appKuerzel: 'Ste', name: 'Stefan Beispiel', aktiv: true }] }, null, 2));
      for (const k of keys){
        const name = P[k], p = await sub(A, name);
        for (const s of ['Fotos', 'Pläne', 'Laboraufträge', 'Laborergebnisse', 'Mitteilungen', 'Emails', 'Rechnung Labore']) await sub(p, s);
        await put(await sub(p, '_Spektron'), '_Projekt.json', JSON.stringify({ format: 'mosaik-projekt', version: 1, projektnummer: name.slice(0, 7), objekt: 'Erfundenes Objekt, Musterweg 1, 12345 Teststadt',
          nutzung: 'Wohnen', auftraggeber: 'Erfundene Versicherung AG, z. Hd. Frau Beispiel, Beispielallee 1, 12345 Musterstadt', schadendatum: '2026-11-18', ortstermin: '2026-11-20', sachverstaendiger: 'Stefan Beispiel' }, null, 2));
        const m = await sub(p, 'Mitteilungen');
        for (const [n, f] of DATEIEN[k]){ await put(m, n, f ? bytes(B64[f]) : 'kein Word – erfundener Platzhalter'); await new Promise(r => setTimeout(r, 30)); }
      }
      for (const k of ['A', 'L']) if (keys.includes(k)){   // 1. Mitteilung von A und L liegt schon beim Büro
        const nr = P[k].slice(0, 7), id = 'aufgabe-' + nr.replace('.', '-') + '-1';
        await put(await sub(A, P[k], '_Spektron', 'Buero', 'aufgaben'), id + '.json', JSON.stringify({ format: 'spektron-buerokit', version: 1, typ: 'aufgabe', id, erstellt: '2026-11-25T09:00:00.000Z', von: 'Ste',
          projekt: { name: P[k], nr }, art: 'gutachten', titel: 'Gutachten', word: `Mitteilungen/1._Mitteilung_${nr}.docx`, empfaenger: [{ gruppe: 'auftraggeber', label: 'Auftraggeber', details: 'Erfundene Versicherung AG' }], anlagen: [] }));
      }
      for (const k of ['A', 'C']) if (keys.includes(k)){   // 1.63.2: Laborauftrag und vollständig übernommene Ergebnisse – dann ist der Bericht dran
        const nr = P[k].slice(0, 7);
        await put(await sub(A, P[k], 'Laboraufträge'), nr + '_PAK_2026-11-20_Laborübergabe.xls', 'erfunden');
        await put(await sub(A, P[k], 'Laborergebnisse'), '_Ergebnisse.json', JSON.stringify({ format: 'spektron-ergebnisse', version: 1, vollstaendig: true, offen: [], berichte: [], stand: '' }));
      }
      if (keys.includes('L')){   // BerichtKit hat die fertige 2. Mitteilung mit Prüfbericht gespeichert; den Entwurf kennt es nicht (heruntergeladen)
        await put(await sub(A, P.L, 'Laborergebnisse'), 'AR-629-2026-2-01.pdf', '%PDF erfunden');
        await put(await sub(A, P.L, '_Spektron', 'BerichtKit'), '_BerichtKit.json', JSON.stringify({ format: 'spektron-bericht', version: 1, projekt: '26.0629', form: {},
          berichte: [{ datei: '2._Mitteilung_26.0629.docx', am: '2026-12-02T09:00:00.000Z', von: 'Ste', art: 'asbest', mitteilung: 2, anlagen: ['Laborergebnisse/AR-629-2026-2-01.pdf'] }] }));
      }
      await new Promise((ok, no) => { const r = indexedDB.open('mosaik-suite', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => no(r.error);
        r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(A, 'archiv'); t.oncomplete = () => { r.result.close(); ok(); }; }; });
    }, [P, DATEIEN, B64, projekte]);
    await page.goto(url(basis)); await listeFertig(page);
    return page;
  }
  const listeFertig = async page => { await page.locator('.proj').first().waitFor(); await page.waitForFunction(() => ![...document.querySelectorAll('.proj')].some(e => e.dataset.gruppe === 'lesen'), null, { timeout: 15000 }); };
  /** Projekt wählen, warten bis „Ans Büro“ gelesen ist, Formular aufklappen. */
  async function waehlen(page, n){
    await page.locator(`.proj[data-name="${n}"]`).click();
    await page.waitForFunction(n => document.querySelector('.proj.active')?.dataset.name === n && document.querySelector('#bueroPanel')?.dataset.projekt === n
      && !/Wird gelesen/.test(document.querySelector('#bueroPanel [data-ab-stand]')?.textContent || 'Wird gelesen')
      && document.querySelector('#bueroPanel [data-ab-word]')?.options.length > 0, n, { timeout: 15000 });
    await page.waitForTimeout(300);
    if (!await page.locator('#bueroPanel [data-ab-form]').evaluate(e => e.open)) await page.locator('#bueroPanel [data-ab-summary]').click();
  }
  const formular = page => page.evaluate(() => { const s = document.querySelector('#bueroPanel [data-ab-word]'), h = document.querySelector('#bueroPanel [data-ab-word-hinweis]');
    return { wert: s.value, optionen: [...s.options].map(o => [o.value, o.textContent.split(' · ')[0], o.disabled]), hinweis: h.hidden ? '' : h.textContent, warn: h.classList.contains('warn') }; });
  /** „Ans Büro übergeben“ klicken und die Dialoge der Reihe nach beantworten ('ja' | 'nein' | 'esc' | 'daneben'). → { dialoge, meldung, fehler } */
  async function uebergeben(page, antworten = []){
    const dialoge = [], los = page.locator('#bueroPanel [data-ab-los]');
    await los.click();
    let ruhig = 0;
    for (let i = 0; i < 400; i++){
      await page.waitForTimeout(50);
      if (await page.locator('#dlgBack.show').count()){
        await page.waitForTimeout(80);
        const d = await page.evaluate(() => ({ titel: document.querySelector('#dialog h3').textContent, text: document.querySelector('#dialog .m').innerText.replace(/\s+\n/g, '\n').trim(),
          html: document.querySelector('#dialog .m').innerHTML, knoepfe: [...document.querySelectorAll('#dialog .btns button')].map(b => [b.textContent, b.classList.contains('primary')]),
          fokus: document.activeElement && document.activeElement.closest('#dialog') ? document.activeElement.textContent : '' }));
        dialoge.push(d);
        const a = antworten.shift();
        if (a === 'ja') await page.locator('#dYes').click(); else if (a === 'esc') await page.keyboard.press('Escape');
        else if (a === 'daneben') await page.mouse.click(4, 4); else await page.locator('#dNo').click();
        ruhig = 0; continue;
      }
      const frei = await los.evaluate(b => !b.disabled).catch(() => false);
      const meldung = await page.locator('#bueroPanel [data-ab-msg]').textContent().catch(() => '');
      if (frei && meldung) break;
      if (frei && ++ruhig > 20) break;
    }
    return { dialoge, meldung: await page.locator('#bueroPanel [data-ab-msg]').textContent(), fehler: await page.locator('#bueroPanel [data-ab-msg]').evaluate(e => e.classList.contains('err')) };
  }
  /** Büroaufgaben des Projekts (ohne Kennungen und Zeit). */
  const aufgaben = (page, n) => page.evaluate(async n => {
    try{ let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
      for (const x of [n, '_Spektron', 'Buero', 'aufgaben']) d = await d.getDirectoryHandle(x);
      const o = []; for await (const [, h] of d.entries()) if (h.kind === 'file'){ const a = JSON.parse(await (await h.getFile()).text()); delete a.id; delete a.erstellt; (a.empfaenger || []).forEach(e => delete e.id); o.push(a); }
      return o.sort((a, b) => String(a.word).localeCompare(String(b.word)));
    }catch(e){ return []; } }, n);
  const kachel = page => page.evaluate(() => ({ bericht: document.querySelector('[data-kachel="bericht"] .kn')?.textContent + ' · ' + (document.querySelector('[data-kachel="bericht"] [data-ktext]')?.textContent || ''), jetzt: (document.getElementById('jetzt')?.innerText || '').replace(/\s+/g, ' ').trim(),
    zeile: (document.getElementById('mtZeile') && !document.getElementById('mtZeile').hidden ? document.getElementById('mtZeile').innerText : '').replace(/\s+/g, ' ').trim() }));

  try{
    const page = await kontext('/pz/', Object.keys(P));
    if (!page){ console.log(`OK (${name}, ohne Ordnerzugriff übersprungen)`); return; }
    const ENTWURF_SATZ = 'BerichtKit hat ihn nur als Entwurf herausgegeben, weil noch etwas gesperrt war.';
    const VORL = 'Hinweis: Der Bericht ist als „Vorläufig“ gekennzeichnet.';

    // ---- A: 2. Mitteilung nur als Entwurf, 1. beim Büro ----
    await waehlen(page, P.A);
    // 1.63.2 (Entscheidung Frage 3): Zeile „nur Entwurf (nicht versenden)“, „Jetzt dran“ führt zu „Entwurf ist fertig“ (die 1. ist fertig → Haken bleibt)
    assert.deepEqual(await kachel(page), { bericht: 'Bericht ✓ · 2. Mitteilung · nur Entwurf (nicht versenden)', jetzt: 'JETZT DRAN Gutachten schreiben Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken Entwurf ist fertig →',
      zeile: '1. Mitteilung beim Büro 2. Mitteilung nur Entwurf (nicht versenden) + 3. Mitteilung beginnen … Bezug der 2. Mitteilung: nicht zugeordnet · zuordnen …' }, 'A: Kachel, Jetzt dran, Zeile');
    {const f = await formular(page);
      assert.equal(f.wert, '?', 'A: der Entwurf ist nicht vorgewählt');
      assert.deepEqual(f.optionen, [['?', '– bitte die Word-Datei wählen –', true], ['Mitteilungen/2._Mitteilung_26.0620_ENTWURF.docx', '2._Mitteilung_26.0620_ENTWURF.docx', false]], 'A: Entwurf bleibt wählbar');
      assert.equal(f.hinweis, 'Bitte die Word-Datei der 2. Mitteilung auswählen – Entwürfe und Vorlagen („2._Mitteilung_26.0620_ENTWURF.docx“) werden nicht von selbst gewählt.');
      assert.equal(f.warn, true);}
    assert.equal(await page.locator('#bueroPanel [data-ab-summary]').textContent(), '2. Mitteilung ans Büro übergeben');
    assert.equal(await page.locator('#bueroPanel [data-ab-lektor]').isHidden(), true, 'A: ohne Wahl kein LektorKit-Link');
    {const r = await uebergeben(page);
      assert.deepEqual(r.dialoge, [], 'A: ohne Wahl kein Dialog');
      assert.equal(r.meldung, 'Bitte die Word-Datei der 2. Mitteilung auswählen – ein Entwurf wird nicht von selbst gewählt.'); assert.equal(r.fehler, true);
      assert.equal((await aufgaben(page, P.A)).length, 1, 'A: nichts übergeben');}
    await page.locator('#bueroPanel [data-ab-word]').selectOption('Mitteilungen/2._Mitteilung_26.0620_ENTWURF.docx');
    assert.equal((await formular(page)).hinweis, '', 'A: von Hand gewählt – kein Hinweis');
    // Esc = Abbrechen (und der Knopf ist danach wieder frei)
    {const r = await uebergeben(page, ['esc']);
      assert.equal(r.dialoge.length, 1);
      const d = r.dialoge[0];
      assert.equal(d.titel, 'Entwurf – nicht versenden');
      assert.equal(d.text, `„2._Mitteilung_26.0620_ENTWURF.docx“ ist ein Entwurf (Kopfzeile „ENTWURF – nicht versenden“). ${ENTWURF_SATZ}\n${VORL}\nTrotzdem ans Büro übergeben?`);
      assert.deepEqual(d.knoepfe, [['Abbrechen', true], ['Trotzdem übergeben', false]], 'A: „Abbrechen“ hervorgehoben');
      assert.equal(d.fokus, 'Abbrechen', 'A: „Abbrechen“ hat den Fokus (Enter = Abbrechen)');
      assert.equal(r.meldung, ''); assert.equal((await aufgaben(page, P.A)).length, 1, 'A: Esc übergibt nichts');
      assert.equal(await page.locator('#bueroPanel [data-ab-los]').isEnabled(), true, 'A: nach Esc wieder klickbar');}
    {const r = await uebergeben(page, ['nein']);
      assert.equal(r.dialoge.length, 1); assert.equal((await aufgaben(page, P.A)).length, 1, 'A: Abbrechen übergibt nichts');}
    {const r = await uebergeben(page, ['ja']);
      assert.equal(r.dialoge.length, 1, 'A: keine Lücken → nur die Entwurfs-Rückfrage');
      assert.equal(r.meldung, '✓ Ans Büro übergeben – erscheint jetzt in BüroKit. ' + VORL); assert.equal(r.fehler, false);
      const a = await aufgaben(page, P.A);
      assert.deepEqual(a.map(x => x.word), ['Mitteilungen/1._Mitteilung_26.0620.docx', 'Mitteilungen/2._Mitteilung_26.0620_ENTWURF.docx'], 'A: „Trotzdem übergeben“ übergibt den Entwurf');}

    // ---- B: fertige Datei und neuerer Entwurf derselben Mitteilung ----
    await waehlen(page, P.B);
    {const f = await formular(page);
      assert.equal(f.wert, 'Mitteilungen/1._Mitteilung_26.0621.docx', 'B: die fertige Datei ist vorgewählt, nicht der neuere Entwurf');
      assert.deepEqual(f.optionen.map(o => o[1]), ['– keine Word-Datei –', '1._Mitteilung_26.0621_ENTWURF.docx', '1._Mitteilung_26.0621.docx'], 'B: beide wählbar');
      assert.equal(f.hinweis, '');}
    await page.locator('#bueroPanel [data-ab-word]').selectOption('Mitteilungen/1._Mitteilung_26.0621_ENTWURF.docx');
    {const r = await uebergeben(page, ['nein']);
      assert.deepEqual(r.dialoge.map(d => d.titel), ['Entwurf – nicht versenden'], 'B: von Hand gewählter Entwurf → Rückfrage');
      assert.equal(r.dialoge[0].text, `„1._Mitteilung_26.0621_ENTWURF.docx“ ist ein Entwurf (Kopfzeile „ENTWURF – nicht versenden“). ${ENTWURF_SATZ}\nTrotzdem ans Büro übergeben?`, 'B: ohne Satz zu „Vorläufig“');
      assert.deepEqual(await aufgaben(page, P.B), []);}
    await page.locator('#bueroPanel [data-ab-word]').selectOption('Mitteilungen/1._Mitteilung_26.0621.docx');
    {const r = await uebergeben(page);
      assert.deepEqual(r.dialoge, [], 'B: fertige Datei ohne Lücken → kein Dialog'); assert.equal(r.meldung, '✓ Ans Büro übergeben – erscheint jetzt in BüroKit');
      assert.deepEqual((await aufgaben(page, P.B)).map(x => x.word), ['Mitteilungen/1._Mitteilung_26.0621.docx']);}

    // ---- C: nur ein Entwurf ----
    await waehlen(page, P.C);
    // 1.63.2: nur ein Entwurf → Kachel ohne Haken, „Jetzt dran“ führt zu „Entwurf ist fertig“ statt zum Übergeben
    assert.deepEqual(await kachel(page), { bericht: 'Bericht · Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken', jetzt: 'JETZT DRAN Gutachten schreiben Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken Entwurf ist fertig →', zeile: '' }, 'C: Kachel, Jetzt dran');
    assert.equal(await page.locator('#jetztGo').getAttribute('data-aktion'), 'entwurf', 'C: Knopf „Entwurf ist fertig“ (1.72.0, tests/entwurf-fertig-browser.cjs)');
    {const f = await formular(page);
      assert.equal(f.wert, '?', 'C: nichts vorgewählt');
      assert.equal(f.hinweis, 'Bitte die Mitteilung auswählen – in „Mitteilungen“ ist keine fertige, noch nicht übergebene Mitteilung erkennbar (Entwürfe und Anlagen werden nie vorgewählt).');}
    {const r = await uebergeben(page); assert.deepEqual(r.dialoge, []); assert.match(r.meldung, /^Bitte die Mitteilung auswählen/); assert.deepEqual(await aufgaben(page, P.C), []);}
    await page.locator('#bueroPanel [data-ab-word]').selectOption('Mitteilungen/1._Mitteilung_26.0622_ENTWURF.docx');
    {const r = await uebergeben(page, ['ja', 'ja']);
      assert.deepEqual(r.dialoge.map(d => d.titel), ['Entwurf – nicht versenden', 'Noch Lücken im Gutachten'], 'C: erst Entwurf, dann wie immer die Lücken');
      assert.doesNotMatch(r.dialoge[1].text, /Vorläufig/);
      assert.equal(r.meldung, '✓ Ans Büro übergeben – erscheint jetzt in BüroKit');
      assert.deepEqual((await aufgaben(page, P.C)).map(x => x.word), ['Mitteilungen/1._Mitteilung_26.0622_ENTWURF.docx']);}

    // ---- D: ÜBUNG-Datei außerhalb der Übung ----
    await waehlen(page, P.D);
    assert.equal((await formular(page)).wert, 'Mitteilungen/1._Mitteilung_26.0623.docx', 'D: vorgewählt wie bisher (der Name sagt nichts)');
    {const r = await uebergeben(page, ['nein']);
      assert.equal(r.dialoge.length, 1); const d = r.dialoge[0];
      assert.equal(d.titel, 'Übung – kein echtes Gutachten');
      assert.equal(d.text, '„1._Mitteilung_26.0623.docx“ ist eine Übung (Kopfzeile „ÜBUNG – kein echtes Gutachten“). Sie stammt aus einem Übungsprojekt und ist kein echtes Gutachten.\nTrotzdem ans Büro übergeben?');
      assert.deepEqual(d.knoepfe, [['Abbrechen', true], ['Trotzdem übergeben', false]]); assert.equal(d.fokus, 'Abbrechen');
      assert.deepEqual(await aufgaben(page, P.D), [], 'D: Abbrechen übergibt nichts');}
    {const r = await uebergeben(page, ['ja', 'ja']);
      assert.deepEqual(r.dialoge.map(d => d.titel), ['Übung – kein echtes Gutachten', 'Noch Lücken im Gutachten']);
      assert.deepEqual((await aufgaben(page, P.D)).map(x => x.word), ['Mitteilungen/1._Mitteilung_26.0623.docx']);}

    // ---- E: Vorläufig mit Lücken; F: Vorläufig ohne Lücken ----
    await waehlen(page, P.E);
    {const r = await uebergeben(page, ['esc']);   // 1.63.2: Esc bricht auch die Lücken-Rückfrage ab (bis 1.63.1 blieb der Knopf grau)
      assert.deepEqual(r.dialoge.map(d => d.titel), ['Noch Lücken im Gutachten'], 'E: kein eigener Dialog für „Vorläufig“');
      assert.equal(await page.locator('#bueroPanel [data-ab-los]').isEnabled(), true, 'E: nach Esc wieder klickbar');
      assert.match(r.dialoge[0].text, /\nHinweis: Der Bericht ist als „Vorläufig“ gekennzeichnet\.\nSchon ausgefüllt\? .*\nTrotzdem ans Büro übergeben\?$/, 'E: Satz in der Lücken-Rückfrage, vor der Frage');
      assert.deepEqual(await aufgaben(page, P.E), []);}
    {const r = await uebergeben(page, ['ja']); assert.equal(r.meldung, '✓ Ans Büro übergeben – erscheint jetzt in BüroKit. ' + VORL); assert.equal((await aufgaben(page, P.E)).length, 1);}
    await waehlen(page, P.F);
    {const r = await uebergeben(page);
      assert.deepEqual(r.dialoge, [], 'F: Vorläufig ohne Lücken → kein Dialog');
      assert.equal(r.meldung, '✓ Ans Büro übergeben – erscheint jetzt in BüroKit. ' + VORL, 'F: Satz in der Meldung');
      assert.equal((await aufgaben(page, P.F)).length, 1);}

    // ---- L (Review): fertige 2. Mitteilung und neuerer Entwurf derselben Nummer – vorgewählt die fertige, Anlagen aus BerichtKit zu ihr ----
    await waehlen(page, P.L);
    {const f = await formular(page);
      assert.equal(f.wert, 'Mitteilungen/2._Mitteilung_26.0629.docx', 'L: die fertige 2. Mitteilung, nicht der neuere Entwurf'); assert.equal(f.hinweis, '');
      assert.match(await page.locator('#mtZeile').innerText(), /In „Mitteilungen“ liegen 2 Word-Dateien mit der Nummer 2: .* – übergeben wird die neueste fertige Datei, Entwürfe nicht\./, 'L: Satz in der Zeile (1.63.2)');
      assert.match((await kachel(page)).bericht, /2\. Mitteilung · noch nicht übergeben$/, 'L: fertige Datei da → „noch nicht übergeben“');
      const karte = await page.locator('#bueroPanel [data-mt-karte]').innerText();
      assert.match(karte, /AR-629-2026-2-01\.pdf[^\n]*aus BerichtKit/, 'L: Anlagen-Liste gehört zur fertigen Datei (BerichtKit-Eintrag), nicht zum Entwurf: ' + karte);}
    {const r = await uebergeben(page);
      assert.deepEqual(r.dialoge, [], 'L: fertige Datei ohne Lücken → kein Dialog');
      const a = (await aufgaben(page, P.L)).find(x => /^Mitteilungen\/2\./.test(x.word));
      assert.equal(a && a.word, 'Mitteilungen/2._Mitteilung_26.0629.docx'); assert.deepEqual(a.anlagen, ['Laborergebnisse/AR-629-2026-2-01.pdf'], 'L: Prüfbericht laut BerichtKit in der Büroaufgabe');}

    // ---- M: ÜBUNG + ENTWURF außerhalb der Übung – eine Rückfrage mit beiden Sätzen; Klick daneben = Abbrechen ----
    await waehlen(page, P.M);
    {const r = await uebergeben(page, ['daneben']);
      assert.deepEqual(r.dialoge.map(d => d.titel), ['Entwurf – nicht versenden']);
      assert.equal(r.dialoge[0].text, `„1._Mitteilung_26.0630.docx“ ist ein Entwurf (Kopfzeile „ENTWURF – nicht versenden“). ${ENTWURF_SATZ}\nAußerdem steht oben „ÜBUNG – kein echtes Gutachten“: Er stammt aus einem Übungsprojekt.\nTrotzdem ans Büro übergeben?`);
      assert.deepEqual(await aufgaben(page, P.M), [], 'M: Klick daneben übergibt nichts');
      assert.equal(await page.locator('#bueroPanel [data-ab-los]').isEnabled(), true, 'M: danach wieder klickbar');}

    // ---- G/H/I: normaler Bericht – genau wie 1.63.0 ----
    const normal = async (pg, k, antworten) => { await waehlen(pg, P[k]); const f = await formular(pg); const r = await uebergeben(pg, antworten);
      return JSON.stringify({ f, dialoge: r.dialoge.map(({ titel, html, knoepfe }) => ({ titel, html, knoepfe })), meldung: r.meldung, fehler: r.fehler, aufgaben: await aufgaben(pg, P[k]) }); };
    const neuN = { G: await normal(page, 'G', ['ja']), H: await normal(page, 'H', []), I: await normal(page, 'I', ['ja']) };
    assert.match(neuN.G, /Noch Lücken im Gutachten/); assert.match(neuN.I, /Word-Datei nicht geprüft/); assert.doesNotMatch(neuN.H, /"dialoge":\[\{/);
    for (const k of ['G', 'H', 'I']) assert.match(neuN[k], /✓ Ans Büro übergeben – erscheint jetzt in BüroKit"/, k + ': übergeben, ohne Satz');
    if (altRoot){
      const alt = await kontext('/alt/', ['G', 'H', 'I']);
      const altN = { G: await normal(alt, 'G', ['ja']), H: await normal(alt, 'H', []), I: await normal(alt, 'I', ['ja']) };
      for (const k of ['G', 'H', 'I']) assert.equal(neuN[k], altN[k], `${k}: normaler Bericht genau wie 1.63.0 (Auswahl, Hinweis, Dialog, Meldung, Büroaufgabe)`);
      // A in 1.63.0 (Befund G1, festgehalten): der Entwurf ist vorgewählt und geht ohne Rückfrage ans Büro
      const altA = await kontext('/alt/', ['A']);
      await waehlen(altA, P.A);
      assert.equal((await formular(altA)).wert, 'Mitteilungen/2._Mitteilung_26.0620_ENTWURF.docx', '1.63.0: Entwurf vorgewählt');
      assert.match((await kachel(altA)).zeile, /2\. Mitteilung Entwurf/, '1.63.0: Zeile „Entwurf“');
      {const r = await uebergeben(altA);
        assert.deepEqual(r.dialoge, [], '1.63.0: ohne Rückfrage'); assert.equal(r.meldung, '✓ Ans Büro übergeben – erscheint jetzt in BüroKit');
        assert.deepEqual((await aufgaben(altA, P.A)).map(x => x.word), ['Mitteilungen/1._Mitteilung_26.0620.docx', 'Mitteilungen/2._Mitteilung_26.0620_ENTWURF.docx'], '1.63.0: Entwurf beim Büro');}
      await altA.context().close(); await alt.context().close();
    }

    // ---- Ü: echte Übung über die Oberfläche ----
    await page.locator('#btnMehr').click(); await page.locator('#btnUebung').click(); await page.locator('#dYes').waitFor();
    await page.locator('#dYes', { hasText: 'Anlegen und wechseln' }).click();
    await page.locator('#uebungBand').waitFor({ timeout: 20000 });
    const RUNDE = '26.9901 ÜBUNG Musterstraße Musterstadt Ste';
    await page.waitForFunction(n => document.querySelector('.proj.active')?.dataset.name === n, RUNDE, { timeout: 15000 });
    const uebLegen = (n, f) => page.evaluate(async ([R, n, b64]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
      for (const x of ['_Spektron-Uebung', 'Übung Ste', R, 'Mitteilungen']) d = await d.getDirectoryHandle(x);
      const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await w.close(); }, [RUNDE, n, f]);
    await uebLegen('1._Mitteilung_26.9901.docx', fix('uebung.docx'));
    await page.reload(); await listeFertig(page); await page.locator('#uebungBand').waitFor();
    const uebAufgaben = () => page.evaluate(async R => { try{ let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
      for (const x of ['_Spektron-Uebung', 'Übung Ste', R, '_Spektron', 'Buero', 'aufgaben']) d = await d.getDirectoryHandle(x);
      const o = []; for await (const [, h] of d.entries()) o.push(JSON.parse(await (await h.getFile()).text()).word); return o.sort(); }catch(e){ return []; } }, RUNDE);
    await waehlen(page, RUNDE);
    assert.equal((await formular(page)).wert, 'Mitteilungen/1._Mitteilung_26.9901.docx');
    {const r = await uebergeben(page, ['ja']);
      assert.deepEqual(r.dialoge.map(d => d.titel), ['Noch Lücken im Gutachten'], 'Ü: in der Übung keine Übungs-Rückfrage, Lücken wie immer');
      assert.equal(r.meldung, '✓ Ans Büro übergeben – erscheint jetzt in BüroKit');
      assert.deepEqual(await uebAufgaben(), ['Mitteilungen/1._Mitteilung_26.9901.docx']);}
    await uebLegen('2._Mitteilung_26.9901_ENTWURF.docx', fix('uebung-entwurf.docx'));
    await page.reload(); await listeFertig(page); await page.locator('#uebungBand').waitFor(); await waehlen(page, RUNDE);
    assert.equal((await formular(page)).wert, '?', 'Ü: Entwurf auch in der Übung nicht vorgewählt');
    await page.locator('#bueroPanel [data-ab-word]').selectOption('Mitteilungen/2._Mitteilung_26.9901_ENTWURF.docx');
    {const r = await uebergeben(page, ['nein']);
      assert.deepEqual(r.dialoge.map(d => d.titel), ['Entwurf – nicht versenden'], 'Ü: Entwurf auch in der Übung');
      assert.doesNotMatch(r.dialoge[0].text, /ÜBUNG/, 'Ü: ohne Satz zur Übung');
      assert.deepEqual(await uebAufgaben(), ['Mitteilungen/1._Mitteilung_26.9901.docx']);}
    await page.locator('#uebEnde').click(); await page.waitForFunction(() => !document.getElementById('uebungBand'));

    assert.deepEqual(errors, [], 'keine Skriptfehler');
    console.log(`OK entwurf-browser (${name}): A Entwurf als 2. Mitteilung, B fertig vor Entwurf, C nur Entwurf, D Übung außerhalb, E/F Vorläufig, G/H/I wie 1.63.0${altRoot ? '' : ' (ohne Vergleich)'}, Übung`);
  }finally{ await browser.close(); server.close(); if (altRoot) fs.rmSync(altRoot, { recursive: true, force: true }); }
})().catch(e => { console.error(e); if (errors.length) console.error('Skriptfehler:', errors); process.exit(1); });
