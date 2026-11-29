// 1.59: Rechnung „später – mit der nächsten Mitteilung“ (BüroKit 1.12.0) in der Projektzentrale – node tests/rechnung-spaeter-browser.cjs [chromium]
// Erfundene Projekte im OPFS-Archiv, Aufgaben und Haken mit dem echten Modul (buero-aufgaben.js):
//  1. „26.0981 Spaeter Ka“: zwei Mitteilungen versandt, 1. „später“, 2. abgerechnet („Nein, nur diese Mitteilung“) → Kachel Abrechnung
//     „Rechnung später – kommt mit der nächsten Mitteilung (vorgemerkt …, Nad)“, Büro-Karte nennt die Vormerkung, Liste „Läuft“, nicht „Abgeschlossen“
//  2. „26.0983 Mit Ka“: 1. mit der Rechnung der 2. abgehakt → „abgerechnet … mit der 2. Mitteilung“, Projekt „Abgeschlossen“
//  3. „26.0982 Einmal Ka“ (eine Mitteilung, Rechnung offen, ohne „später“): Kacheln, Büro-Karte und Listenzeile wie Projektzentrale 1.58.0
//     (Git-Historie, gleiche Adresse); Öffnen schreibt keine Datei
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), http = require('node:http'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const playwright = require('playwright');
const name = process.argv[2] || 'chromium', root = path.join(__dirname, '..'), STAND_1_58 = 'ac3aee9';
const SP = '26.0981 Spaeter Ka', MIT = '26.0983 Mit Ka', EIN = '26.0982 Einmal Ka';
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };
const errors = [];
let altRoot = '';
(async () => {
  try{ altRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pz-1.58.0-')); execFileSync('sh', ['-c', `git -C "${root}" archive ${STAND_1_58} | tar -x -C "${altRoot}"`]); }
  catch(e){ if (process.env.GIT_HISTORIE_PFLICHT) throw e; altRoot = ''; console.log('(Projektzentrale 1.58.0 nicht in der Git-Historie – Vergleich übersprungen)'); }
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const [base, rel] = p.startsWith('/pz/') ? [root, p.slice(4)] : p.startsWith('/alt/') && altRoot ? [altRoot, p.slice(5)] : [null, ''];
    if (p.startsWith('/teamkit/')){ res.writeHead(200, { 'content-type': TYP['.html'] }); return res.end('<!doctype html><title>TeamKit Testziel</title>'); }
    const f = base && path.join(base, rel || 'index.html');
    if (!f || !f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = p => `http://127.0.0.1:${server.address().port}${p}`;
  const browser = await playwright[name].launch();
  try{
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      window.SPEKTRON_START_TEST = '00.0000';
      try { localStorage.setItem('willkommen-gelesen', '1'); if (!localStorage.getItem('spektron-ich')) localStorage.setItem('spektron-ich', 'Ka'); } catch (_) {}
      window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner', { create: true });
    });
    const seite = async p => { const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(p + ': ' + e.message)); pg.on('dialog', d => { errors.push('natives Dialogfenster: ' + d.message()); d.dismiss(); }); await pg.goto(url(p)); return pg; };
    const page = await seite('/pz/index.html');
    await page.waitForSelector('#btnInfo');
    await page.evaluate(async ([SP, MIT, EIN]) => {
      const B = window.BueroAufgaben, r = await navigator.storage.getDirectory();
      for await (const [n] of r.entries()) await r.removeEntry(n, { recursive: true });
      const archiv = await r.getDirectoryHandle('Mosaik Archivordner', { create: true });
      const put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const projekt = async (name, n) => {
        const p = await archiv.getDirectoryHandle(name, { create: true }), nr = name.slice(0, 7), pj = { format: 'mosaik-projekt', version: 1, objekt: 'EFH, Testweg 9', auftraggeber: 'Muster Versicherung AG', ortstermin: '2026-08-12' };
        await put(p, '_Projekt.json', JSON.stringify(pj, null, 2) + '\n');
        const m = await p.getDirectoryHandle('Mitteilungen', { create: true }), ids = [];
        for (let i = 1; i <= n; i++){
          await put(m, `${i}._Mitteilung_${nr}.docx`, 'Synthetic placeholder');
          const a = await B.aufgabeAnlegen(p, { art: 'gutachten', titel: 'Gutachten', von: 'Ka', word: `Mitteilungen/${i}._Mitteilung_${nr}.docx`, empfaenger: B.empfaengerVorschlag(pj).filter(x => x.an), anlagen: [] });
          for (const s of ['gegenlesen', 'pdf']) await B.vermerken(p, { aufgabe: a.id, schritt: s, von: 'Nad' });
          for (const e of a.empfaenger) await B.vermerken(p, { aufgabe: a.id, schritt: 'versand', empfaenger: e.id, von: 'Nad', datum: '2026-11-29' });
          ids.push(a.id); await new Promise(res => setTimeout(res, 15));
        }
        await put(await p.getDirectoryHandle('Abrechnung', { create: true }), `${nr}_Aufwand_2026-08-16.json`, JSON.stringify({ format: 'aufwandkit-stand', version: 1, projekt: name, erstellt: '2026-08-16T10:00:00.000Z', titel: [] }));
        return { p, ids };
      };
      const s = await projekt(SP, 2);
      await B.vermerken(s.p, { aufgabe: s.ids[0], schritt: 'rechnung', wert: false, spaeter: true, von: 'Nad' });
      await B.vermerken(s.p, { aufgabe: s.ids[1], schritt: 'rechnung', von: 'Nad', stand: `Abrechnung/26.0981_Aufwand_2026-08-16.json` });
      const m = await projekt(MIT, 2);
      await B.vermerken(m.p, { aufgabe: m.ids[0], schritt: 'rechnung', wert: false, spaeter: true, von: 'Nad' });
      await B.vermerken(m.p, { aufgabe: m.ids[1], schritt: 'rechnung', von: 'Nad' });
      await B.vermerken(m.p, { aufgabe: m.ids[0], schritt: 'rechnung', von: 'Nad', mit: m.ids[1] });
      await projekt(EIN, 1);
    }, [SP, MIT, EIN]);
    const dateien = (pg, n) => pg.evaluate(async n => { const out = {}, p = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner')).getDirectoryHandle(n);
      const lauf = async (d, pre) => { for await (const [k, h] of d.entries()){ if (h.kind === 'directory') await lauf(h, pre + k + '/'); else out[pre + k] = await (await h.getFile()).text(); } }; await lauf(p, ''); return out; }, n);
    const vorherEin = await dateien(page, EIN);
    const start = async pg => { await pg.locator('#btnStart, #btnArchive').first().click(); for (const n of [SP, MIT, EIN]) await pg.locator(`.proj[data-name="${n}"]`).waitFor(); await pg.waitForFunction(() => !document.querySelector('[data-gruppe="lesen"]')); };
    const oeffne = async (pg, n) => {
      await pg.locator(`.proj[data-name="${n}"]`).click();
      await pg.waitForFunction(n => document.querySelector('.proj.active')?.dataset.name === n && document.querySelector('#bueroPanel')?.dataset.projekt === n
        && !/Wird gelesen/.test(document.querySelector('#bueroPanel [data-ab-stand]')?.textContent || 'Wird gelesen'), n);
      await pg.waitForTimeout(300);
    };
    const gruppeVon = (pg, n) => pg.evaluate(n => { let e = document.querySelector(`.proj[data-name="${n}"]`); while (e && !(e.classList && e.classList.contains('group'))) e = e.previousElementSibling; return e ? e.dataset.gruppe : ''; }, n);
    const bild = async (pg, n) => { await oeffne(pg, n); return { zeile: (await pg.locator(`.proj[data-name="${n}"]`).innerText()).replace(/\s+/g, ' '), gruppe: await gruppeVon(pg, n),
      kacheln: await pg.locator('#kacheln .kachel').evaluateAll(k => k.map(e => [e.dataset.kachel, [...e.classList].sort().join('.'), e.querySelector('[data-ktext]').textContent])),
      buero: (await pg.locator('#bueroPanel [data-ab-stand]').innerText()).replace(/\s+/g, ' '), jetzt: (await pg.locator('#jetzt').innerText().catch(() => '')).replace(/\s+/g, ' ') }; };
    await start(page);
    const tm = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }), tag = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

    // 1.
    const s = await bild(page, SP);
    assert.match(s.buero, new RegExp(`Gutachten versandt \\d\\d\\.\\d\\d\\.\\d{4} · Rechnung später \\(kommt mit der nächsten Mitteilung\\), vorgemerkt ${tag.replace(/\./g, '\\.')} \\(Nad\\)`));
    assert.match(s.buero, /Gutachten erledigt am .* · abgerechnet .* \(Nad\)/);
    assert.equal(s.gruppe, 'laeuft', 'nicht „Abgeschlossen“'); assert.match(s.zeile, /Versandt · Rechnung beim Büro/);
    // Mitteilungs-Ebene: 1. Mitteilung gewählt → „später“, 2. → abgerechnet
    const reiter = page.locator('#mtZeile .mt-tab');
    assert.equal(await reiter.count(), 2, 'zwei Mitteilungen: Reiter');
    for (const [i, text] of [[0, `Rechnung später – kommt mit der nächsten Mitteilung (vorgemerkt ${tm}, Nad)`], [1, `Abgerechnet ${tm} (Nad)`]]){
      await reiter.nth(i).click(); await page.waitForTimeout(400);
      assert.equal(await page.locator('[data-kachel="abrechnung"] [data-ktext]').textContent(), text);
      if (!i) assert.match(await page.locator('[data-kachel="abrechnung"]').getAttribute('class'), /z-wartet/);
    }
    console.log(`OK ${name}: Rechnung später – Kachel Abrechnung wartet, Büro-Karte nennt die Vormerkung, Projekt läuft (nicht abgeschlossen)`);

    // 2.
    const m = await bild(page, MIT);
    assert.match(m.buero, /abgerechnet \d\d\.\d\d\.\d{4} mit der 2\. Mitteilung \(Nad\)/);
    assert.equal(m.gruppe, 'fertig'); assert.match(m.zeile, /Versandt und abgerechnet/);
    console.log(`OK ${name}: mit der späteren Rechnung abgehakt – „abgerechnet … mit der 2. Mitteilung“, Projekt abgeschlossen`);

    // 3.
    const e = await bild(page, EIN);
    assert.equal(e.kacheln.find(k => k[0] === 'abrechnung')[2], 'Rechnung beim Büro · Abrechnungsstand vom 16.08.');
    assert.match(e.buero, /^Gutachten versandt \d\d\.\d\d\.\d{4} · Rechnung beim Büro noch offen$/);
    assert.deepEqual(await dateien(page, EIN), vorherEin, 'Öffnen schreibt keine Datei');
    if (altRoot){
      const alt = await seite('/alt/index.html');
      await alt.waitForSelector('#btnInfo'); await start(alt);
      const a = await bild(alt, EIN);
      assert.deepEqual(e, a, 'Projekt ohne „später“ wie Projektzentrale 1.58.0');
      // 1.58.0 zeigt „später“ als offene Rechnung (ohne Fehlerzeile) – nichts gilt still als erledigt
      const as = await bild(alt, SP);
      assert.match(as.zeile, /Versandt · Rechnung beim Büro/); assert.equal(as.gruppe, 'laeuft'); assert.match(as.buero, /Rechnung beim Büro noch offen/); assert.doesNotMatch(as.buero, /nicht lesbar/);
      await alt.locator('#mtZeile .mt-tab').first().click(); await alt.waitForTimeout(400);
      assert.match(await alt.locator('[data-kachel="abrechnung"] [data-ktext]').textContent(), /^Rechnung beim Büro/);
      await alt.close();
    }
    console.log(`OK ${name}: Projekt ohne „später“ wie 1.58.0, Öffnen schreibt nichts; 1.58.0 zeigt „später“ als offene Rechnung`);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); if (altRoot) fs.rmSync(altRoot, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exitCode = 1; });
