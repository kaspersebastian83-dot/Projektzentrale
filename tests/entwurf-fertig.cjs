// „Entwurf ist fertig“ (1.72.0): Datei- und Vermerkregeln ohne Browser – node tests/entwurf-fertig.cjs
const assert = require('node:assert/strict');
const E = require('../entwurf-fertig.js');
/** Ordner im Speicher mit der File-System-Access-Schnittstelle; o.sperre = Namen, die sich nicht löschen lassen; o.kaputt = Namen, die beim Schreiben abbrechen;
    o.beimLesen/beimAnlegen/nachSchreiben(name, m) = ein anderes Fenster kommt genau dann dazwischen; o.leseFehler(name, wievieltes Lesen, m) → true = Lesen schlägt fehl */
function ordner(dateien, o = {}){
  const m = new Map(Object.entries(dateien).map(([n, t]) => [n, new TextEncoder().encode(t)]));
  const nf = () => Object.assign(new Error('nicht da'), { name: 'NotFoundError' });
  const gelesen = {};
  const h = n => ({ kind: 'file', name: n, async getFile(){ const b = m.get(n); if (!b) throw nf(); gelesen[n] = (gelesen[n] || 0) + 1; if (o.leseFehler && o.leseFehler(n, gelesen[n], m)) throw Object.assign(new Error('gerade nicht lesbar'), { name: 'NotReadableError' }); if (o.beimLesen) o.beimLesen(n, m); return { async arrayBuffer(){ return b.slice().buffer; }, async text(){ return new TextDecoder().decode(b); } }; },
    async createWritable(){ let neu = new Uint8Array(); return { async write(x){ neu = typeof x === 'string' ? new TextEncoder().encode(x) : new Uint8Array(x); }, async close(){ if ((o.kaputt || []).includes(n)) throw new Error('Platte voll'); m.set(n, neu); if (o.nachSchreiben) o.nachSchreiben(n, m); }, async abort(){} }; } });
  return { m, texte: () => Object.fromEntries([...m].map(([n, b]) => [n, new TextDecoder().decode(b)])), async *values(){ for (const n of [...m.keys()]) yield h(n); },
    async getFileHandle(n, x){ if (x && x.create && o.beimAnlegen) o.beimAnlegen(n, m); if (!m.has(n)){ if (!x || !x.create) throw nf(); m.set(n, new Uint8Array()); } return h(n); },
    async removeEntry(n){ if ((o.sperre || []).includes(n)) throw new Error('in Benutzung'); if (!m.delete(n)) throw nf(); } };
}
const EW = '1._Mitteilung_99.9002_ENTWURF.docx', FE = '1._Mitteilung_99.9002.docx', enc = t => new TextEncoder().encode(t);
let n = 0; const fall = async (name, fn) => { await fn(); n++; console.log('ok –', name); };
(async () => {
  await fall('Namen: „_ENTWURF“ und „_ENTWURF (2)“ fallen weg; anderes ist kein Entwurf aus BerichtKit', () => {
    assert.deepEqual([EW, '2._Mitteilung_99.9002_ENTWURF (2).docx', '1._mitteilung_99.9002_entwurf.DOCX'].map(E.fertigName), [FE, '2._Mitteilung_99.9002.docx', '1._mitteilung_99.9002.DOCX']);
    for (const x of [EW, 'Mitteilungen/' + EW]) assert.equal(E.istEntwurf(x), true, x);
    for (const x of [FE, 'Entwurf Gutachten.docx', '1._Mitteilung_ENTWURF_alt.docx', '1._Mitteilung_99.9002_ENTWURF.pdf', '']) assert.equal(E.istEntwurf(x), false, x);
  });
  await fall('Fertig: gleicher Inhalt unter dem fertigen Namen, Entwurf weg, anderes unberührt', async () => {
    const d = ordner({ [EW]: 'Gutachten', 'Anlage.docx': 'A' });
    assert.deepEqual(await E.abschliessen(d, EW, enc('Gutachten')), { name: FE, entfernt: true });
    assert.deepEqual(d.texte(), { [FE]: 'Gutachten', 'Anlage.docx': 'A' });
  });
  await fall('Fertige Datei gibt es schon (auch anders geschrieben): nichts geändert', async () => {
    for (const da of [FE, FE.toUpperCase()]){ const d = ordner({ [EW]: 'neu', [da]: 'alt' }), vor = d.texte();
      await assert.rejects(E.abschliessen(d, EW, enc('neu')), e => e.code === 'da'); assert.deepEqual(d.texte(), vor); }
  });
  await fall('Entwurf seit der Prüfung in Word gespeichert: nichts geändert, auch wenn es während des Kopierens passiert', async () => {
    let d = ordner({ [EW]: 'neuer' }); await assert.rejects(E.abschliessen(d, EW, enc('geprüft')), e => e.code === 'geaendert'); assert.deepEqual(d.texte(), { [EW]: 'neuer' });
    d = ordner({ [EW]: 'geprüft' }, { beimLesen: (name, m) => { if (name === FE) m.set(EW, enc('neuer')); } });
    await assert.rejects(E.abschliessen(d, EW, enc('geprüft')), e => e.code === 'geaendert'); assert.deepEqual(d.texte(), { [EW]: 'neuer' });
  });
  await fall('Fertige Datei kommt währenddessen aus einem anderen Fenster dazu: nie überschrieben, nie gelöscht (Review #122)', async () => {
    const fremd = (name, m) => m.set(FE, enc('aus dem anderen Fenster')), soll = { [EW]: 'x', [FE]: 'aus dem anderen Fenster' };
    let d = ordner({ [EW]: 'x' }, { beimLesen: (name, m) => { if (name === EW) fremd(name, m); } });
    await assert.rejects(E.abschliessen(d, EW, enc('x')), e => e.code === 'da'); assert.deepEqual(d.texte(), soll, 'beim Lesen des Entwurfs');
    d = ordner({ [EW]: 'x' }, { beimAnlegen: fremd });
    await assert.rejects(E.abschliessen(d, EW, enc('x')), e => e.code === 'da'); assert.deepEqual(d.texte(), soll, 'direkt vor dem Anlegen');
    d = ordner({ [EW]: 'x' }, { nachSchreiben: fremd });
    await assert.rejects(E.abschliessen(d, EW, enc('x')), e => e.code === 'schreiben'); assert.deepEqual(d.texte(), soll, 'direkt nach dem Schreiben');
  });
  await fall('Kurzer Lesefehler (Fund Dr. S, #122): keine leere oder halbe fertige Datei bleibt liegen, der nächste Versuch klappt', async () => {
    for (const [wann, was] of [[[1], 'direkt nach dem Anlegen'], [[1, 2], 'auch beim ersten Aufräumen'], [[2], 'beim Zurücklesen'], [[2, 3], 'beim Zurücklesen und ersten Aufräumen']]){
      const o = { leseFehler: (name, n) => name === FE && wann.includes(n) }, d = ordner({ [EW]: 'x' }, o);
      await assert.rejects(E.abschliessen(d, EW, enc('x')), e => /gerade nicht lesbar/.test(e.message) && !e.rest, was); assert.deepEqual(d.texte(), { [EW]: 'x' }, was);
      o.leseFehler = null; assert.deepEqual(await E.abschliessen(d, EW, enc('x')), { name: FE, entfernt: true }, was); assert.deepEqual(d.texte(), { [FE]: 'x' }, was);
    }
  });
  await fall('Lesefehler bleibt oder die Datei lässt sich nicht löschen: nichts ungeprüft gelöscht, Fehler sagt es (rest)', async () => {
    let d = ordner({ [EW]: 'x' }, { leseFehler: name => name === FE });
    await assert.rejects(E.abschliessen(d, EW, enc('x')), e => e.rest === true && /gerade nicht lesbar/.test(e.message)); assert.deepEqual(d.texte(), { [EW]: 'x', [FE]: '' });
    assert.equal(await E.istLeer(d, FE), false, 'nicht lesbar ist nicht „leer“');
    d = ordner({ [EW]: 'x' }, { leseFehler: (name, n) => name === FE && n === 1, sperre: [FE] });
    await assert.rejects(E.abschliessen(d, EW, enc('x')), e => e.rest === true); assert.deepEqual(d.texte(), { [EW]: 'x', [FE]: '' });
    assert.equal(await E.istLeer(d, FE.toUpperCase()), true); assert.equal(await E.istLeer(d, EW), false); assert.equal(await E.istLeer(d, 'fehlt.docx'), false);
  });
  await fall('Lesefehler, und die fertige Datei ist von einem anderen Fenster: bleibt, auch mit gleichem Inhalt', async () => {
    for (const inhalt of ['aus dem anderen Fenster', 'x']){
      const d = ordner({ [EW]: 'x' }, { beimAnlegen: (name, m) => m.set(FE, enc(inhalt)), leseFehler: (name, n) => name === FE && n === 1 });
      await assert.rejects(E.abschliessen(d, EW, enc('x')), e => e.code === 'da' && !e.rest); assert.deepEqual(d.texte(), { [EW]: 'x', [FE]: inhalt });
    }
  });
  await fall('Schreiben schlägt fehl: Entwurf bleibt, keine leere fertige Datei', async () => {
    const d = ordner({ [EW]: 'x' }, { kaputt: [FE] }); await assert.rejects(E.abschliessen(d, EW, enc('x')), /Platte voll/); assert.deepEqual(d.texte(), { [EW]: 'x' });
  });
  await fall('Entwurf lässt sich nicht löschen: fertige Datei bleibt, entfernt: false', async () => {
    const d = ordner({ [EW]: 'x' }, { sperre: [EW] }); assert.deepEqual(await E.abschliessen(d, EW, enc('x')), { name: FE, entfernt: false }); assert.deepEqual(d.texte(), { [EW]: 'x', [FE]: 'x' });
  });
  await fall('Noch in Word offen: Sperrdatei „~$…“ (Word ersetzt die ersten zwei Zeichen)', async () => {
    assert.equal(await E.inWordOffen(ordner({ [EW]: 'x', ['~$' + EW.slice(2)]: '' }), EW), true);
    assert.equal(await E.inWordOffen(ordner({ [EW]: 'x', '~$_Mitteilung_99.9002.docx': '' }), EW), false, 'Sperrdatei einer anderen Datei');
  });
  const eintrag = { datei: FE, entwurf: EW, am: '2026-12-23T09:00:00.000Z', von: 'Tst', art: 'brand', mitteilung: 1, anlagen: ['Laborergebnisse/AR-999-1.pdf'], luecken: 3 };
  const bk = o => ({ format: 'spektron-bericht', version: 1, art: 'brand', form: { labor: 'L' }, berichte: [], ...o });
  await fall('Vermerk: aus „entwuerfe“ wird der Eintrag in „berichte“, alles andere bleibt', async () => {
    const d = ordner({ '_BerichtKit.json': JSON.stringify(bk({ entwuerfe: [eintrag, { ...eintrag, entwurf: 'anderer_ENTWURF.docx' }] })) });
    assert.equal(await E.vermerken(d, EW, FE, 0), true);
    const j = JSON.parse(d.texte()['_BerichtKit.json']), { entwurf, ...b } = eintrag;
    assert.deepEqual(j, bk({ berichte: [{ ...b, luecken: 0 }], entwuerfe: [{ ...eintrag, entwurf: 'anderer_ENTWURF.docx' }] }));
    const e = ordner({ '_BerichtKit.json': JSON.stringify(bk({ entwuerfe: [eintrag] })) }); await E.vermerken(e, EW, FE, 0);
    assert.ok(!('entwuerfe' in JSON.parse(e.texte()['_BerichtKit.json'])), 'letzter Entwurf: Liste weg');
  });
  await fall('Vermerk: ohne Eintrag, unlesbar oder neuere Fassung wird nichts geschrieben', async () => {
    for (const t of [JSON.stringify(bk()), '{ kaputt', JSON.stringify(bk({ version: 2, entwuerfe: [eintrag] }))]){ const d = ordner({ '_BerichtKit.json': t }); assert.equal(await E.vermerken(d, EW, FE, 0), false); assert.equal(d.texte()['_BerichtKit.json'], t); }
    assert.equal(await E.vermerken(ordner({}), EW, FE, 0), false);
  });
  await fall('Lesen: der Entwurf zählt unter beiden Namen – von Hand umbenannt findet die Übergabe ihre Anlagen auch', () => {
    const o = bk({ entwuerfe: [eintrag] });
    assert.deepEqual(E.alle(o).map(b => b.datei), [FE, EW]);
    const mit = bk({ berichte: [{ datei: FE, am: '2026-12-01', anlagen: [] }], entwuerfe: [eintrag] });
    assert.deepEqual(E.alle(mit).map(b => [b.datei, b.am]), [[FE, '2026-12-01'], [EW, eintrag.am]], 'gespeicherter Bericht geht vor');
    assert.deepEqual(E.alle(bk({ berichte: null })), []);
  });
  console.log(`entwurf-fertig: ${n} Fälle bestanden.`);
})().catch(e => { console.error(e); process.exit(1); });
