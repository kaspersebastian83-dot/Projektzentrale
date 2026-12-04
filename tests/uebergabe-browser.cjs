// Vom Bericht zum Büro (1.38): Sprung aus BerichtKit (#projekt=…&uebergabe=…), Prüfberichte laut BerichtKit als Anlagen,
// Lücken-Prüfung der Word-Datei vor dem Übergeben, Stufe 4 „Mitteilung vom … erstellt – ans Büro übergeben“.
// 1.39: Vorwahl der Word-Datei ohne Link (Mitteilung statt neuerer Anlage, nur Anlagen → keine, BerichtKit vor Mitteilung),
// zweite Übergabe ohne natives confirm.
// Echte Chromium-Seite auf einem synthetischen Archiv (Dateizugriff über eine Brücke zum Testordner, auch binär).
const assert = require('node:assert/strict'), fs = require('node:fs/promises'), os = require('node:os'), path = require('node:path'), http = require('node:http'), pw = require('playwright');
const root = path.resolve(__dirname, '..'), P = '26.0600 Teststadt Ste', Q = '26.0601 Nebenort Ste';
const R = '26.0602 Anlagenort Ste', T = '26.0603 Nurplan Ste', U = '26.0604 Berichtort Ste';
const V = '26.0605 Brandort Ste', W = '26.0606 Asbestort Ste', MB = '1._Mitteilung_26.0605.docx', BG = '26-0605_Anlage-4_Brandgeruch_2026-11-01.docx';
const MT = '1._Mitteilung_26.0600.docx', fixture = n => fs.readFile(path.join(__dirname, 'fixtures', n));
(async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'uebergabe-'));
  const in_ = (...t) => path.join(tmp, P, ...t);
  for (const sub of ['Mitteilungen', 'Laborergebnisse', 'Fotos', 'Laboraufträge', path.join('_Spektron', 'BerichtKit')]) await fs.mkdir(in_(sub), { recursive: true });
  await fs.mkdir(path.join(tmp, Q, 'Mitteilungen'), { recursive: true });
  // R (Zeiten in UTC – Anzeige in Europe/Berlin = +1 h, unabhängig von der Zeitzone des Runners): Mitteilung, danach Anlagen (PlanKit Probenahme, PN 98, eine nur über das Anlagen-Protokoll erkennbare)
  const leg = async (proj, name, iso, inhalt) => { const f = path.join(tmp, proj, 'Mitteilungen', name); await fs.mkdir(path.dirname(f), { recursive: true });
    await fs.writeFile(f, inhalt || await fixture('1._Mitteilung_fertig.docx')); const d = new Date(iso); await fs.utimes(f, d, d); };
  await leg(R, '1._Mitteilung_26.0602.docx', '2026-10-30T09:00:00Z');
  await leg(R, '26.0602_Anlage_Probenahme_2026-10-30.docx', '2026-10-30T11:00:00Z', 'Synthetic placeholder');
  await leg(R, '26.0602_Anlage_PN98_2026-10-30.docx', '2026-10-30T11:30:00Z', 'Synthetic placeholder');
  await leg(R, 'Anhang Messung.docx', '2026-10-30T12:00:00Z', 'Synthetic placeholder');
  await fs.mkdir(path.join(tmp, R, '_Spektron', 'Protokolle'), { recursive: true });
  await fs.writeFile(path.join(tmp, R, '_Spektron', 'Protokolle', '_Anlagen-Protokoll.txt'), 'Anlagen-Protokoll (PlanKit) – je Zeile: Zeit (UTC) | Datei | SHA-256 | Quelle | SHA-256 Quelle | Programm\r\n'
    + '2026-10-30T12:00:00.000Z | 26.0602_Anlage_Probenahme_2026-10-30.docx | aa | Pläne/x.probenplan | bb | PlanKit 1.49.0\r\n2026-10-30T13:00:00.000Z | Anhang Messung.docx | cc | Pläne/x.probenplan | dd | PlanKit 1.49.0\r\n');
  // T: nur Anlagen
  await leg(T, '26.0603_Raumbuch_2026-10-30.docx', '2026-10-30T09:00:00', 'Synthetic placeholder');
  await leg(T, '26.0603_Wandansichten_2026-10-30.docx', '2026-10-30T10:00:00', 'Synthetic placeholder');
  // U: BerichtKit hat die 1. Mitteilung gespeichert; eine neuere 2. Mitteilung ist von Hand dazugekommen
  await leg(U, '1._Mitteilung_26.0604.docx', '2026-10-30T10:00:00');
  await leg(U, '2._Mitteilung_26.0604.docx', '2026-10-30T11:00:00');
  await fs.mkdir(path.join(tmp, U, '_Spektron', 'BerichtKit'), { recursive: true });
  await fs.writeFile(path.join(tmp, U, '_Spektron', 'BerichtKit', '_BerichtKit.json'), JSON.stringify({ format: 'spektron-bericht', version: 1, projekt: '26.0604', form: {},
    berichte: [{ datei: '1._Mitteilung_26.0604.docx', am: '2026-10-30T09:00:00.000Z', anlagen: [] }] }));
  // V (1.40): Brandschaden – LabelKit mit Chlorid-, PAK- und Asbestproben; BerichtKit hat den Brandbericht gespeichert (echte Datei aus
  // BerichtKit 1.14.0 mit Lücken, erfundene Daten), daneben die Anlage Brandgeruch der Projektzentrale (neuer als der Bericht)
  await fs.mkdir(path.join(tmp, V, '_Spektron', 'LabelKit'), { recursive: true }); await fs.mkdir(path.join(tmp, V, 'Laborergebnisse'), { recursive: true });
  await fs.writeFile(path.join(tmp, V, '_Spektron', 'LabelKit', '26.0605_01.11.2026_Daten.json'), JSON.stringify({ projekt: { nr: '26.0605' },
    chloridProben: [{ _nr: 1, matrix: 'Wischprobe' }, { _nr: 2, matrix: 'Wischprobe', storniert: { am: '2026-11-01', kuerzel: 'Ste', grund: '' } }], proben: [{ _nr: 3, matrix: 'Wischprobe' }],
    asbestProben: [{ _nr: 4, z3: 'Fliesenkleber' }], brandgeruchProben: [] }));
  await leg(V, MB, '2026-11-01T09:00:00Z', await fixture('1._Mitteilung_Brand_Luecken.docx'));
  await leg(V, BG, '2026-11-01T09:30:00Z', 'Synthetic placeholder');
  await fs.writeFile(path.join(tmp, V, 'Laborergebnisse', 'AR-888-2026-1-01.pdf'), '%PDF');
  await fs.mkdir(path.join(tmp, V, 'Pläne'), { recursive: true }); await fs.writeFile(path.join(tmp, V, 'Pläne', 'Probenplan ' + V + '.pdf'), '%PDF');
  await fs.mkdir(path.join(tmp, V, '_Spektron', 'BerichtKit'), { recursive: true });
  await fs.writeFile(path.join(tmp, V, '_Spektron', 'BerichtKit', '_BerichtKit.json'), JSON.stringify({ format: 'spektron-bericht', version: 1, projekt: '26.0605', form: { brand: { titel: 'sanierung' } },
    berichte: [{ datei: MB, am: '2026-11-01T08:00:00.000Z', von: 'Ste', art: 'brand', mitteilung: 1, anlagen: ['Laborergebnisse/AR-888-2026-1-01.pdf', 'Pläne/Probenplan ' + V + '.pdf', 'Mitteilungen/' + BG], luecken: 19 }] }));
  // W: nur Asbestproben → „Asbestbericht“ hervorgehoben
  await fs.mkdir(path.join(tmp, W, '_Spektron', 'LabelKit'), { recursive: true }); await fs.mkdir(path.join(tmp, W, 'Mitteilungen'), { recursive: true });
  await fs.writeFile(path.join(tmp, W, '_Spektron', 'LabelKit', '26.0606_01.11.2026_Daten.json'), JSON.stringify({ projekt: { nr: '26.0606' }, asbestProben: [{ _nr: 1 }, { _nr: 2 }], proben: [], chloridProben: [] }));
  await fs.writeFile(in_('_Projekt.json'), JSON.stringify({ format: 'mosaik-projekt', version: 1, objekt: 'Musterweg 1, Teststadt', auftraggeber: 'Beispiel Versicherung AG' }));
  const zeit = async (rel, iso) => { const d = new Date(iso); await fs.utimes(in_(...rel.split('/')), d, d); };
  await fs.writeFile(in_('Mitteilungen', MT), await fixture('1._Mitteilung_Luecken.docx')); await zeit('Mitteilungen/' + MT, '2026-10-30T10:00:00');
  await fs.writeFile(in_('Mitteilungen', 'Gutachten alt.docx'), 'Synthetic placeholder – keine echte Word-Datei'); await zeit('Mitteilungen/Gutachten alt.docx', '2026-10-01T10:00:00');
  await fs.writeFile(in_('Mitteilungen', 'Notizen neu.docx'), 'Synthetic placeholder'); await zeit('Mitteilungen/Notizen neu.docx', '2026-10-30T11:00:00');   // neueste Datei – der Link wählt trotzdem die Mitteilung
  for (const n of ['AR-777-2026-1-01', 'AR-777-2026-2-01']){ await fs.writeFile(in_('Laborergebnisse', n + '.pdf'), '%PDF'); await fs.writeFile(in_('Laborergebnisse', n + '.xml'), '<x/>'); }
  // in ResultKit vollständig übernommen (Dateistand wie in ResultKit: Name|Größe|Änderungszeit der Prüfberichte)
  const stand = [];
  for (const n of (await fs.readdir(in_('Laborergebnisse'))).sort((a, b) => a.localeCompare(b))){ await zeit('Laborergebnisse/' + n, '2026-10-28T08:00:00'); const st = await fs.stat(in_('Laborergebnisse', n)); stand.push(`${n}|${st.size}|${Math.floor(st.mtimeMs)}`); }
  await fs.writeFile(in_('Laborergebnisse', '_Ergebnisse.json'), JSON.stringify({ format: 'spektron-ergebnisse', version: 1, vollstaendig: true, offen: [], berichte: [], stand: stand.join('\n') }));
  await fs.writeFile(in_('_Spektron', 'BerichtKit', '_BerichtKit.json'), JSON.stringify({ format: 'spektron-bericht', version: 1, projekt: '26.0600', form: {},
    berichte: [{ datei: MT, am: '2026-10-29T09:00:00.000Z', anlagen: ['Laborergebnisse/AR-777-2026-2-01.pdf'] },   // ältere Fassung gleichen Namens
      { datei: MT, am: '2026-10-30T09:00:00.000Z', von: 'Ste', anlagen: ['Laborergebnisse/AR-777-2026-1-01.pdf'], luecken: 2 }] }));

  const server = http.createServer(async (req, res) => { try{ const u = new URL(req.url, 'http://local'); let file = path.resolve(root, decodeURIComponent(u.pathname).slice(1) || 'index.html'); if (!file.startsWith(root + path.sep)) throw Error(); if ((await fs.stat(file)).isDirectory()) file = path.join(file, 'index.html');
    res.setHeader('Content-Type', ({ '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' })[path.extname(file)] || 'application/octet-stream'); res.end(await fs.readFile(file)); }catch{ res.statusCode = 404; res.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await pw.chromium.launch(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox'] } : {}); const errors = [];
  try{
    const c = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'Europe/Berlin', locale: 'de-DE', serviceWorkers: 'block' });
    await c.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    await c.exposeBinding('__io', async (_, a) => {
      const abs = path.resolve(tmp, a.rel || '.'); if (abs !== tmp && !abs.startsWith(tmp + path.sep)) throw Error('outside test archive');
      try{ switch (a.op){
        case 'dir': if (a.create) await fs.mkdir(abs, { recursive: true }); if (!(await fs.stat(abs)).isDirectory()) throw Error('not directory'); return true;
        case 'file': if (a.create) await fs.appendFile(abs, ''); if (!(await fs.stat(abs)).isFile()) throw Error('not file'); return true;
        case 'list': return (await fs.readdir(abs, { withFileTypes: true })).map(x => ({ name: x.name, kind: x.isDirectory() ? 'directory' : 'file' }));
        case 'read': { const b = await fs.readFile(abs); return { b64: b.toString('base64'), mtime: Math.floor((await fs.stat(abs)).mtimeMs) }; }
        case 'write': await fs.writeFile(abs, a.text); return true;
        case 'remove': await fs.rm(abs, { recursive: true }); return true;
      } }catch(e){ if (e.code === 'ENOENT') return { notfound: true }; throw e; }
    });
    await c.addInitScript(() => {
      localStorage.setItem('spektron-ich', 'Ste');
      const io = async a => { const r = await window.__io(a); if (r && r.notfound) throw new DOMException('Missing', 'NotFoundError'); return r; };
      const bytes = b64 => Uint8Array.from(atob(b64), ch => ch.charCodeAt(0));
      class H { constructor(rel, kind){ this.rel = rel; this.kind = kind; this.name = rel.split('/').at(-1) || 'Testarchiv'; } async queryPermission(){ return 'granted'; } async requestPermission(){ return 'granted'; } async isSameEntry(h){ return h.rel === this.rel; } }
      class F extends H { constructor(rel){ super(rel, 'file'); }
        async getFile(){ const r = await io({ op: 'read', rel: this.rel }), b = bytes(r.b64); return { name: this.name, size: b.length, lastModified: r.mtime, text: async () => new TextDecoder().decode(b), arrayBuffer: async () => b.slice().buffer }; }
        async createWritable(){ let text = ''; const rel = this.rel; return { write: async v => { text = typeof v === 'string' ? v : new TextDecoder().decode(v); }, abort: async () => {}, close: async () => { await io({ op: 'write', rel, text }); } }; } }
      class D extends H { constructor(rel){ super(rel, 'directory'); } child(n){ return (this.rel ? this.rel + '/' : '') + n; }
        async getDirectoryHandle(n, o = {}){ const rel = this.child(n); await io({ op: 'dir', rel, create: o.create }); return new D(rel); }
        async getFileHandle(n, o = {}){ const rel = this.child(n); await io({ op: 'file', rel, create: o.create }); return new F(rel); }
        async removeEntry(n){ await io({ op: 'remove', rel: this.child(n) }); }
        async *values(){ for (const h of await io({ op: 'list', rel: this.rel })) yield h.kind === 'directory' ? new D(this.child(h.name)) : new F(this.child(h.name)); }
        async resolve(h){ const pre = this.rel ? this.rel + '/' : ''; return h.rel.startsWith(pre) ? h.rel.slice(pre.length).split('/') : null; } }
      window.showDirectoryPicker = async () => new D('');
    });
    const page = await c.newPage(); page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', dlg => { errors.push('natives Dialogfenster: ' + dlg.message()); dlg.dismiss(); });   // 1.39: kein confirm mehr
    const stext = k => page.locator(`[data-stufe="${k}"] [data-stext]`).textContent();
    const aufgaben = async () => { try{ return await fs.readdir(in_('_Spektron', 'Buero', 'aufgaben')); }catch{ return []; } };
    const anl = async () => page.locator('#bueroPanel [data-ab-anl] label').evaluateAll(l => l.map(x => [x.textContent.trim().replace(/\s+/g, ' '), x.querySelector('input').checked]));

    // 1. Link aus BerichtKit (wie dort gebaut: Ordnername und Pfad mit encodeURIComponent)
    await page.goto(`${base}/index.html#projekt=${encodeURIComponent(P)}&uebergabe=${encodeURIComponent('Mitteilungen/' + MT)}`);
    await page.locator('#btnStart').click();
    await page.waitForFunction(m => document.querySelector('#bueroPanel [data-ab-word]')?.value === 'Mitteilungen/' + m, MT);
    assert.equal(await page.locator('.proj.active').getAttribute('data-name'), P, 'Projekt aus dem Link gewählt');
    assert.ok(await page.locator('#bueroPanel [data-ab-form]').evaluate(e => e.open), 'Übergabe aufgeklappt');
    assert.equal(await page.evaluate(() => location.hash), '', 'Fragment wirkt einmal');
    // Audit Lauf 4, D6: ohne BelegKit-Stand eine ruhige Zeile – der Stand kommt nach der PDF des Büros (BelegKit 1.17.0), keine gelbe Warnung
    await page.waitForFunction(() => !!document.querySelector('#bueroPanel [data-ab-abr]')?.textContent);
    {const z = page.locator('#bueroPanel [data-ab-abr]');
      assert.match(await z.innerText(), /^Noch kein Abrechnungsstand – der kommt, sobald die PDF des Büros in „Mitteilungen“ liegt\. Übergeben geht schon jetzt\./, 'ruhige Zeile ohne Stand');
      assert.equal(await z.evaluate(e => e.classList.contains('warn')), false, 'ohne Stand nicht gelb');}
    assert.deepEqual(await anl(), [['Gutachten alt.docx Mitteilungen', false], ['Notizen neu.docx Mitteilungen', false],
      ['AR-777-2026-1-01.pdf Laborergebnisse · Prüfbericht laut BerichtKit', true], ['AR-777-2026-2-01.pdf Laborergebnisse', false]],
      'Prüfbericht aus dem neuesten BerichtKit-Eintrag zur Datei angehakt; in „Mitteilungen“ alles außer der gewählten Datei');
    // Stufe 4 und „Jetzt dran“: Mitteilung erstellt, noch nicht übergeben
    await page.waitForFunction(() => /^Mitteilung vom 30\.10\. erstellt – ans Büro übergeben$/.test(document.querySelector('[data-kachel=bericht] [data-ktext]').textContent));
    assert.equal(await page.locator('#jetztGo').innerText(), 'Ans Büro übergeben →');
    assert.match(await page.locator('#jetzt').innerText(), /Gutachten ans Büro übergeben/);
    // 1.60: „Vorher gegenlesen (LektorKit) ↗“ mit genau der gewählten Word-Datei; Klick → Fenster „lektorkit“
    const lektor = async () => { const a = page.locator('#bueroPanel [data-ab-lektor]'); if (await a.isHidden()) return null;
      const u = new URL(await a.getAttribute('href'), base + '/'), h = new URLSearchParams(u.hash.slice(1)); assert.ok(u.pathname.endsWith('/lektorkit/'), u.pathname); return [h.get('projekt'), h.get('datei')]; };
    assert.deepEqual(await lektor(), [P, 'Mitteilungen/' + MT]);
    await page.evaluate(() => { window.__sprung = null; window.__open = window.open;
      window.open = (_, target) => ({ location: { href: 'about:blank', assign: url => { window.__sprung = { url, target }; } }, focus(){} }); });
    await page.locator('#bueroPanel [data-ab-lektor]').click(); await page.waitForFunction(() => window.__sprung !== null);
    { const sp = await page.evaluate(() => { window.open = window.__open; return window.__sprung; }), h = new URLSearchParams(new URL(sp.url).hash.slice(1));
      assert.equal(sp.target, 'lektorkit'); assert.deepEqual([h.get('projekt'), h.get('datei')], [P, 'Mitteilungen/' + MT]); }

    // 2. Andere Word-Datei gewählt: keine BerichtKit-Vorschläge, die Mitteilung selbst wird Anlage-Kandidat
    await page.locator('[data-ab-word]').selectOption('Mitteilungen/Gutachten alt.docx');
    assert.deepEqual(await lektor(), [P, 'Mitteilungen/Gutachten alt.docx'], 'Gegenlesen folgt der Auswahl');
    assert.deepEqual(await anl(), [[MT + ' Mitteilungen', false], ['Notizen neu.docx Mitteilungen', false], ['AR-777-2026-1-01.pdf Laborergebnisse', false], ['AR-777-2026-2-01.pdf Laborergebnisse', false]]);
    // … keine echte .docx: nicht prüfbar → Rückfrage, Abbrechen schreibt nichts
    await page.locator('[data-ab-los]').click();
    await page.locator('#dialog h3').filter({ hasText: 'Word-Datei nicht geprüft' }).waitFor();
    assert.match(await page.locator('#dialog').innerText(), /„Gutachten alt\.docx“ ließ sich nicht auf offene Lücken prüfen \(keine Word-Datei/);
    await page.locator('#dNo').click(); await page.waitForTimeout(300);
    assert.deepEqual(await aufgaben(), [], 'abgebrochen: keine Aufgabe');
    assert.equal(await page.locator('[data-ab-los]').isDisabled(), false);

    // 3. Zurück zur Mitteilung: Haken laut BerichtKit wieder da. Lücken in der Word-Datei → Rückfrage mit Liste
    await page.locator('[data-ab-word]').selectOption('Mitteilungen/' + MT);
    assert.equal((await anl())[2][1], true);
    await page.locator('#bueroPanel [data-ab-anl] input[data-ab-anl-rel="Laborergebnisse/AR-777-2026-2-01.pdf"]').check();   // selbst angehakt bleibt
    await page.locator('[data-ab-los]').click();
    await page.locator('#dialog h3').filter({ hasText: 'Noch Lücken im Gutachten' }).waitFor();
    assert.deepEqual(await page.locator('#dialog .ab-luecken li').allInnerTexts(), ['[Eingangsdatum] (4×)', '[Sachverständige(r)]']);
    assert.match(await page.locator('#dialog').innerText(), /enthält noch 2 gelb markierte Lücken/);
    await page.locator('#dNo').click(); await page.waitForTimeout(300);
    assert.deepEqual(await aufgaben(), [], 'abgebrochen: keine Aufgabe');

    // 4. In Word ausgefüllt (gleicher Name): keine Rückfrage, Aufgabe mit Word-Datei und beiden Prüfberichten
    await fs.writeFile(in_('Mitteilungen', MT), await fixture('1._Mitteilung_fertig.docx')); await zeit('Mitteilungen/' + MT, '2026-10-30T10:30:00');
    await page.locator('[data-ab-los]').click();
    await page.locator('#bueroPanel [data-ab-msg]').filter({ hasText: '✓ Ans Büro übergeben' }).waitFor();
    assert.equal(await page.locator('#dialog h3').count(), 0, 'keine Rückfrage');
    const liste = await aufgaben(); assert.equal(liste.length, 1);
    const auf = JSON.parse(await fs.readFile(in_('_Spektron', 'Buero', 'aufgaben', liste[0]), 'utf8'));
    const inhalt = JSON.stringify(auf);
    assert.ok(inhalt.includes('"Mitteilungen/' + MT + '"'), 'Word-Datei in der Aufgabe');
    for (const a of ['Laborergebnisse/AR-777-2026-1-01.pdf', 'Laborergebnisse/AR-777-2026-2-01.pdf']) assert.ok(inhalt.includes(JSON.stringify(a)), 'Anlage: ' + a);
    // Stufe 4 jetzt erledigt, Büro wartet
    await page.waitForFunction(() => /^Gutachten übergeben/.test(document.querySelector('[data-kachel=bericht] [data-ktext]').textContent), null, { timeout: 10000 });
    await page.waitForFunction(() => /^Beim Büro/.test(document.querySelector('[data-stufe=buero] [data-stext]').textContent), null, { timeout: 10000 });

    // 5. Später eine 2. Mitteilung: Stufe 4 wieder „ans Büro übergeben“ (nach dem Zurückkehren ins Fenster)
    await fs.writeFile(in_('Mitteilungen', '2._Mitteilung_26.0600.docx'), await fixture('1._Mitteilung_fertig.docx')); await zeit('Mitteilungen/2._Mitteilung_26.0600.docx', '2099-01-05T10:00:00');
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    // 1.54: zwei Mitteilungen → Zeile über „Jetzt dran“, die Kachel spricht von der gewählten (2.) Mitteilung, „Jetzt dran“ ist das Übergeben
    await page.waitForFunction(() => document.querySelector('[data-kachel=bericht] [data-ktext]').textContent === '2. Mitteilung · noch nicht übergeben', null, { timeout: 10000 });
    assert.match(await page.locator('#mtZeile').innerText(), /1\. Mitteilung\s*beim Büro[\s\S]*2\. Mitteilung\s*noch nicht übergeben/);
    assert.equal(await page.locator('#jetzt b').textContent(), 'Gutachten ans Büro übergeben');

    // 5b. Zweite Übergabe: die 1. Mitteilung ist beim Büro → die neue 2. Mitteilung ist vorgewählt (obwohl BerichtKit die 1. nennt);
    //     kein confirm, stattdessen der Hinweis über dem Knopf – ein Klick reicht
    if (!await page.locator('#bueroPanel [data-ab-form]').evaluate(e => e.open)) await page.locator('#bueroPanel [data-ab-summary]').click();
    await page.waitForFunction(() => document.querySelector('#bueroPanel [data-ab-word]')?.value === 'Mitteilungen/2._Mitteilung_26.0600.docx', null, { timeout: 10000 });
    const weitere = page.locator('#bueroPanel [data-ab-weitere]');
    await weitere.waitFor();
    assert.match(await weitere.innerText(), new RegExp(`^Beim Büro ist schon ein Gutachten offen \\(${MT.replace(/\./g, '\\.')}, übergeben \\d\\d\\.\\d\\d\\.\\d{4}\\) – das wird eine weitere Übergabe \\(z\\. B\\. Nachtrag\\)\\.$`));
    await page.locator('[data-ab-los]').click();
    await page.locator('#bueroPanel [data-ab-msg]').filter({ hasText: '✓ Ans Büro übergeben' }).waitFor();
    assert.equal(await page.locator('#dialog h3').count(), 0, 'keine Rückfrage');
    const zwei = await aufgaben(); assert.equal(zwei.length, 2, 'zweite Aufgabe angelegt');
    const neu = zwei.map(n => JSON.parse(require('node:fs').readFileSync(in_('_Spektron', 'Buero', 'aufgaben', n), 'utf8'))).find(a => a.word !== 'Mitteilungen/' + MT);
    assert.equal(neu.word, 'Mitteilungen/2._Mitteilung_26.0600.docx');

    // 6. Fragment, während die Projektzentrale schon offen ist; unbekanntes Projekt → Hinweis, Auswahl bleibt
    await page.evaluate(n => { location.hash = 'projekt=' + encodeURIComponent(n); }, Q);
    await page.waitForFunction(n => document.querySelector('.proj.active')?.dataset.name === n, Q);
    await page.evaluate(() => { location.hash = 'projekt=' + encodeURIComponent('26.9999 Gibtsnicht'); });
    await page.locator('#banner.err').filter({ hasText: '„26.9999 Gibtsnicht“ aus dem Link liegt nicht im Archivordner' }).waitFor();
    assert.equal(await page.locator('.proj.active').getAttribute('data-name'), Q);

    // 7. Ohne Link: Mitteilung vor neuerer Probenahme-Anlage; Anlagen in der Liste mit „· Anlage“, alle mit Datum und Uhrzeit
    const oeffnen = async name => { await page.locator(`.proj[data-name="${name}"]`).click(); await page.locator(`#bueroPanel[data-projekt="${name}"] [data-ab-stand]`).filter({ hasText: 'Noch nichts beim Büro' }).waitFor();
      if (!await page.locator('#bueroPanel [data-ab-form]').evaluate(e => e.open)) await page.locator('#bueroPanel [data-ab-summary]').click(); };
    const optionen = () => page.locator('#bueroPanel [data-ab-word] option').allTextContents();
    await oeffnen(R);
    await page.waitForFunction(() => document.querySelector('#bueroPanel [data-ab-word]')?.value === 'Mitteilungen/1._Mitteilung_26.0602.docx');
    assert.deepEqual(await optionen(), ['– keine Word-Datei –', 'Anhang Messung.docx · 30.10.2026 13:00 · Anlage', '26.0602_Anlage_PN98_2026-10-30.docx · 30.10.2026 12:30 · Anlage',
      '26.0602_Anlage_Probenahme_2026-10-30.docx · 30.10.2026 12:00 · Anlage', '1._Mitteilung_26.0602.docx · 30.10.2026 10:00']);
    assert.ok(await page.locator('#bueroPanel [data-ab-word-hinweis]').isHidden());
    assert.ok(await page.locator('#bueroPanel [data-ab-weitere]').isHidden(), 'nichts beim Büro: kein Hinweis auf weitere Übergabe');
    assert.ok((await anl()).some(([t, an]) => t === '26.0602_Anlage_Probenahme_2026-10-30.docx Mitteilungen' && an), 'die Anlagen bleiben bei den Anlagen (vorgeschlagen)');

    // 8. Nur Anlagen: keine Vorwahl, Hinweis; Übergeben erst nach der Wahl
    await oeffnen(T);
    await page.waitForFunction(() => document.querySelector('#bueroPanel [data-ab-word]')?.value === '?');
    assert.equal((await optionen())[0], '– bitte die Mitteilung wählen –');
    assert.equal(await lektor(), null, 'ohne gewählte Mitteilung kein Gegenlesen');
    assert.match(await page.locator('#bueroPanel [data-ab-word-hinweis]').innerText(), /^Bitte die Mitteilung auswählen/);
    await page.locator('#bueroPanel [data-ab-details="0"]').fill('Empfänger T'); await page.locator('#bueroPanel [data-ab-an="0"]').check();
    await page.locator('[data-ab-los]').click();
    await page.locator('#bueroPanel .ab-msg.err').filter({ hasText: 'Bitte die Mitteilung auswählen' }).waitFor();
    assert.equal(await page.evaluate(() => document.activeElement?.matches('[data-ab-word]')), true, 'Fokus auf der Auswahl');
    assert.ok(!await fs.stat(path.join(tmp, T, '_Spektron', 'Buero')).catch(() => null), 'nichts geschrieben');
    await page.locator('[data-ab-word]').selectOption('');   // bewusst ohne Word-Datei
    assert.ok(await page.locator('#bueroPanel [data-ab-word-hinweis]').isHidden());
    assert.equal(await page.locator('#bueroPanel [data-ab-word] option[value="?"]').count(), 0);

    // 9. BerichtKit geht vor: die dort gespeicherte 1. Mitteilung, obwohl eine 2. neuer ist
    //    1.54: zwei Mitteilungen im Ordner → die Zeile entscheidet (Vorwahl: neueste nicht versandte, Entscheidung 10); die Word-Datei
    //    ist die der gewählten Mitteilung. Gewählt wird die 1. – dann ihre Datei; die Wahl bleibt beim Wiederöffnen (im Browser gemerkt).
    await oeffnen(U);
    await page.waitForFunction(() => document.querySelector('#bueroPanel [data-ab-word]')?.value === 'Mitteilungen/2._Mitteilung_26.0604.docx');
    await page.locator('#mtZeile [data-mt="nr1"]').click();
    await page.waitForFunction(() => document.querySelector('#bueroPanel [data-ab-word]')?.value === 'Mitteilungen/1._Mitteilung_26.0604.docx');
    assert.deepEqual((await optionen()).map(o => o.split(' · ')[0]), ['1._Mitteilung_26.0604.docx'], 'nur die Word-Datei der gewählten Mitteilung');   // Uhrzeit hängt an der Zeitzone des Runners
    // ohne LabelKit-Datei, aber in BerichtKit gespeichert (Datei bis 1.14.0, ohne art = Asbestbericht): gemerkt → nur „Asbestbericht“ hervorgehoben
    await page.waitForFunction(() => document.querySelector('#goBericht.vorschlag'));
    assert.equal(await page.locator('#goBrand.vorschlag').count(), 0);
    assert.match(await page.locator('#goBericht').getAttribute('title'), /In BerichtKit für dieses Projekt gemerkt/);
    // 1.42: die Bericht-Kachel heißt nach der gemerkten Berichtsart und öffnet genau diesen Bericht
    await page.waitForFunction(() => document.querySelector('#kBericht .kn')?.textContent.startsWith('Asbestbericht'));
    assert.equal(await page.locator('#kBericht').getAttribute('data-aktion'), 'berichtkit');
    // Kachel öffnet die gemerkte Art mit &auto=1 – wie das Kopfband, merkt nichts neu (Review)
    { await page.evaluate(() => { window.__sprung = null; window.open = (_, target) => ({ location: { href: 'about:blank', assign: url => { window.__sprung = { url, target }; } }, focus(){} }); });
      await page.locator('#kBericht').click(); await page.waitForFunction(() => window.__sprung !== null);
      const sp = await page.evaluate(() => window.__sprung), h = new URLSearchParams(new URL(sp.url).hash.slice(1));
      assert.equal(sp.target, 'berichtkit'); assert.equal(h.get('art'), 'asbest'); assert.equal(h.get('auto'), '1'); }

    // 10. (1.40) Nur Asbestproben: „Asbestbericht“ hervorgehoben, „Brandbericht“ daneben
    await oeffnen(W);
    await page.waitForFunction(() => document.getElementById('goBericht')?.classList.contains('vorschlag'));
    assert.equal(await page.locator('#goBrand.vorschlag').count(), 0); assert.equal(await page.locator('#goBrand').count(), 1, 'Brandbericht-Knopf bleibt (unter „Mehr zum Projekt …“)');
    assert.match(await page.locator('#goBericht').getAttribute('title'), /Passt zu den LabelKit-Proben \(2 Asbestproben\)$/);

    // 11. (1.40) Brandbericht aus BerichtKit übergeben: Link wie in BerichtKit, „Brandbericht“ hervorgehoben, Anlage Brandgeruch nicht vorgewählt,
    //     aber angehakt (schon am Namen „Anlage“ erkannt); Probenplan als „Anlage laut BerichtKit“; Lücken des Brandberichts in der Rückfrage; Aufgabe mit Word-Datei und Anlagen; Stufe 4 erledigt
    await page.evaluate(([n, w]) => { location.hash = 'projekt=' + encodeURIComponent(n) + '&uebergabe=' + encodeURIComponent('Mitteilungen/' + w); }, [V, MB]);
    await page.waitForFunction(m => document.querySelector('#bueroPanel [data-ab-word]')?.value === 'Mitteilungen/' + m, MB, { timeout: 10000 });
    await page.waitForFunction(() => document.getElementById('goBrand')?.classList.contains('vorschlag'));
    await page.waitForFunction(() => document.querySelector('#kBericht .kn')?.textContent.startsWith('Brandbericht')); assert.equal(await page.locator('#kBericht').getAttribute('data-aktion'), 'berichtkit');
    assert.equal(await page.locator('#goBericht.vorschlag').count(), 0, 'Asbestproben im Brandschaden: trotzdem Brandbericht');
    assert.match(await page.locator('#goBrand').getAttribute('title'), /Passt zu den LabelKit-Proben \(1 Chlorid-Probe, 1 PAK-Probe und 1 Asbestprobe\)$/, 'stornierte Chlorid-Probe zählt nicht');
    assert.deepEqual(await anl(), [[BG + ' Mitteilungen', true], ['Probenplan ' + V + '.pdf Pläne · Anlage laut BerichtKit', true], ['AR-888-2026-1-01.pdf Laborergebnisse · Prüfbericht laut BerichtKit', true]]);
    await page.waitForFunction(() => /^Mitteilung vom 01\.11\. erstellt – ans Büro übergeben$/.test(document.querySelector('[data-kachel=bericht] [data-ktext]').textContent));
    assert.ok((await optionen()).includes(BG + ' · 01.11.2026 10:30 · Anlage'), 'Anlage Brandgeruch als Anlage gekennzeichnet');
    await page.locator('#bueroPanel [data-ab-details="0"]').fill('Brand AG, Testweg 2'); await page.locator('#bueroPanel [data-ab-an="0"]').check();
    await page.locator('[data-ab-los]').click();
    // 1.63.1 (G1): die Datei aus BerichtKit 1.14.0 trägt oben „ENTWURF – nicht versenden“ (gesperrter Bericht) – erst diese Rückfrage
    await page.locator('#dialog h3').filter({ hasText: 'Entwurf – nicht versenden' }).waitFor();
    assert.match(await page.locator('#dialog').innerText(), /„1\._Mitteilung_26\.0605\.docx“ ist ein Entwurf \(Kopfzeile „ENTWURF – nicht versenden“\)/);
    await page.locator('#dYes', { hasText: 'Trotzdem übergeben' }).click();
    await page.locator('#dialog h3').filter({ hasText: 'Noch Lücken im Gutachten' }).waitFor();
    assert.match(await page.locator('#dialog').innerText(), /enthält noch 19 gelb markierte Lücken/);
    assert.ok((await page.locator('#dialog .ab-luecken li').allInnerTexts()).includes('[Schadendatum] (4×)'));
    await page.locator('#dYes').click();
    await page.locator('#bueroPanel [data-ab-msg]').filter({ hasText: '✓ Ans Büro übergeben' }).waitFor();
    const vAuf = await fs.readdir(path.join(tmp, V, '_Spektron', 'Buero', 'aufgaben')); assert.equal(vAuf.length, 1);
    const vInhalt = await fs.readFile(path.join(tmp, V, '_Spektron', 'Buero', 'aufgaben', vAuf[0]), 'utf8');
    for (const a of ['Mitteilungen/' + MB, 'Mitteilungen/' + BG, 'Pläne/Probenplan ' + V + '.pdf', 'Laborergebnisse/AR-888-2026-1-01.pdf']) assert.ok(vInhalt.includes(JSON.stringify(a)), 'in der Aufgabe: ' + a);
    await page.waitForFunction(() => /^Gutachten übergeben/.test(document.querySelector('[data-kachel=bericht] [data-ktext]').textContent), null, { timeout: 10000 });
    assert.deepEqual(errors, []);
    console.log('OK Übergabe aus BerichtKit: Sprung mit Word-Datei, Prüfberichte laut BerichtKit, Lücken-Rückfrage (Liste, nicht prüfbar, abbrechen), Aufgabe mit Anlagen, Stufe 4 vorher/nachher/2. Mitteilung, zweite Übergabe ohne confirm, Fragment bei offener Seite, Vorwahl ohne Link (Mitteilung vor Anlage, nur Anlagen → keine, BerichtKit vor Mitteilung), Brandbericht: Knopf nach den Proben hervorgehoben, Übergabe mit Lücken und Anlage Brandgeruch');
  } finally { await browser.close(); server.close(); await fs.rm(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
