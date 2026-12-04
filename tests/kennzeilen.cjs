// 1.63.1 (Fehlersuche Dezember, G1): Kennzeilen von BerichtKit im Kopf der Word-Datei (word-kennzeilen.js).
// 1. Der Block KENNZEILEN-KOPIE … -ENDE ist Zeichen für Zeichen der Block aus BüroKit (buero-abrechnung.js, „1.13.1 (G1)“ bis vor
//    „Stornierte Proben“) – liegt BüroKit daneben (../buerokit), wird verglichen; in CI Pflicht (BUEROKIT_PFLICHT).
// 2. Echte BerichtKit-Dateien (tests/fixtures/kennzeilen, erzeugt mit BerichtKit 1.29.3 und erfundenen Beispieldaten) geben dieselben
//    Kennzeilen wie in BüroKit; mit BüroKit daneben auch gegen BüroKits eigene Funktion und dessen Beispieldateien.
// 3. Nicht lesbar → null (die Projektzentrale fragt dann wie bisher „Word-Datei nicht geprüft“); word-luecken.js unverändert (LektorKit).
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.join(__dirname, '..'), FIX = path.join(__dirname, 'fixtures', 'kennzeilen');
const K = require(path.join(root, 'word-kennzeilen.js'));
const blob = buf => new Blob([buf]);
let n = 0; const ok = async (name, fn) => { await fn(); n++; console.log('OK ' + name); };
const SOLL = { 'fertig.docx': [], 'ohne.docx': [], 'entwurf.docx': ['entwurf'], 'entwurf-vorlaeufig.docx': ['entwurf', 'vorlaeufig'], 'vorlaeufig.docx': ['vorlaeufig'],
  'vorlaeufig-luecken.docx': ['vorlaeufig'], 'uebung.docx': ['uebung'], 'uebung-entwurf.docx': ['entwurf', 'uebung'] };
const block = text => { const a = text.indexOf('/* ---------- 1.13.1 (G1): Kennzeilen'); return a < 0 ? null : text.slice(a); };

(async () => {
  await ok('Block KENNZEILEN-KOPIE vollständig, Schnittstelle', async () => {
    const t = fs.readFileSync(path.join(root, 'word-kennzeilen.js'), 'utf8');
    assert.match(t, /\/\* KENNZEILEN-KOPIE \(BüroKit buero-abrechnung\.js\) \*\/\n\/\* ---------- 1\.13\.1 \(G1\): Kennzeilen/);
    assert.match(t, /\n\}\n\/\* KENNZEILEN-KOPIE-ENDE \*\//);
    assert.equal(typeof K.wordKennzeilen, 'function');
    assert.deepEqual(K.KENNZEILEN.map(([k]) => k), ['entwurf', 'uebung', 'vorlaeufig']);
  });
  const neben = path.join(root, '..', 'buerokit', 'buero-abrechnung.js');
  if (fs.existsSync(neben)){
    await ok('Block Zeichen für Zeichen wie BüroKit buero-abrechnung.js', async () => {
      const hier = fs.readFileSync(path.join(root, 'word-kennzeilen.js'), 'utf8');
      const kopie = hier.slice(hier.indexOf('/* ---------- 1.13.1 (G1)'), hier.indexOf('/* KENNZEILEN-KOPIE-ENDE */'));
      const dort = fs.readFileSync(neben, 'utf8'), b = block(dort);
      assert.ok(b, 'BüroKit: Block „1.13.1 (G1)“ nicht gefunden');
      const original = b.slice(0, b.indexOf('/* ---------- Stornierte Proben')).replace(/\n+$/, '\n');
      assert.equal(kopie, original, 'word-kennzeilen.js weicht von BüroKit ab – Block bitte wörtlich kopieren');
      const STR = "const str = v => v == null ? '' : String(v);";   // einzige Hilfsfunktion, die der Block von außen braucht
      assert.ok(hier.includes('\n' + STR + '\n') && dort.includes('\n' + STR + '\n'), 'str wie in BüroKit');
    });
    await ok('gleiches Ergebnis wie BüroKits eigene Funktion – auch mit BüroKits Beispieldateien', async () => {
      const R = require(neben), dirs = [FIX, path.join(path.dirname(neben), 'tests', 'fixtures', 'kennzeilen')];
      let z = 0;
      for (const d of dirs) if (fs.existsSync(d)) for (const f of fs.readdirSync(d).filter(x => x.endsWith('.docx'))){
        const b = fs.readFileSync(path.join(d, f)); assert.deepEqual(await K.wordKennzeilen(blob(b)), await R.wordKennzeilen(blob(b)), f); z++; }
      assert.ok(z >= 8, 'Dateien verglichen: ' + z);
    });
  } else if (process.env.BUEROKIT_PFLICHT) assert.fail('BüroKit liegt nicht daneben (../buerokit) – in CI muss der Vergleich laufen');
  else console.log('(BüroKit liegt nicht daneben – Vergleich übersprungen)');

  await ok('echte BerichtKit-Dateien: fertig, ohne, ENTWURF, ENTWURF + Vorläufig, Vorläufig (mit und ohne Lücken), ÜBUNG, ÜBUNG + ENTWURF', async () => {
    assert.deepEqual(fs.readdirSync(FIX).filter(x => x.endsWith('.docx')).sort(), Object.keys(SOLL).sort(), 'Beispieldateien');
    for (const [f, k] of Object.entries(SOLL)) assert.deepEqual(await K.wordKennzeilen(blob(fs.readFileSync(path.join(FIX, f)))), k, f);
  });
  await ok('Lücken-Prüfung sieht die Kennzeilen nicht (darum eigene Prüfung) – Zahl der Lücken je Datei', async () => {
    const L = require(path.join(root, 'word-luecken.js')), soll = { 'fertig.docx': 0, 'vorlaeufig.docx': 0, 'entwurf-vorlaeufig.docx': 0, 'vorlaeufig-luecken.docx': 2, 'ohne.docx': 6, 'entwurf.docx': 6 };
    for (const [f, z] of Object.entries(soll)) assert.equal((await L.pruefen(fs.readFileSync(path.join(FIX, f)))).luecken.length, z, f);
  });
  await ok('nicht lesbar → null: kein ZIP, leer, abgeschnitten, alte .doc, Lesefehler', async () => {
    assert.equal(await K.wordKennzeilen(blob(Buffer.from('kein Word'))), null);
    assert.equal(await K.wordKennzeilen(blob(Buffer.alloc(0))), null);
    const echt = fs.readFileSync(path.join(FIX, 'entwurf.docx'));
    assert.equal(await K.wordKennzeilen(blob(echt.subarray(0, echt.length - 200))), null);
    assert.equal(await K.wordKennzeilen(blob(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0, 0, 0]))), null);
    assert.equal(await K.wordKennzeilen({ size: 5000, slice: () => ({ arrayBuffer: async () => { throw Error('Laufwerk weg'); } }) }), null);
  });
  await ok('word-luecken.js byte-gleich mit 1.63.0 (in LektorKit eingebettet)', async () => {
    let alt = null;
    try{ alt = require('node:child_process').execFileSync('git', ['-C', root, 'show', 'cfce523:word-luecken.js'], { stdio: ['ignore', 'pipe', 'ignore'] }); }catch(e){}
    if (!alt){ if (process.env.GIT_HISTORIE_PFLICHT) assert.fail('1.63.0 (cfce523) nicht in der Git-Historie'); console.log('  (Git-Historie fehlt – übersprungen)'); return; }
    const h = b => crypto.createHash('sha256').update(b).digest('hex');
    assert.equal(h(fs.readFileSync(path.join(root, 'word-luecken.js'))), h(alt));
  });
  console.log(`${n} Prüfungen Kennzeilen bestanden`);
})().catch(e => { console.error(e); process.exit(1); });
