// Fälle für den Vergleich „Wahl je Mitteilung als eigene Funktionen herausgelöst: Anlagen-Listen genau wie 1.56.0“ (tests/mitteilungen.cjs,
// ab 1.57.0): anlagenListen mit und ohne Lage, kachelTexte, angebot – mit Plan-PDFs, wie PlanKit 2.7.0 sie schreibt (ohne Zusatz, je Termin,
// „alle Termine“, Ergebniskarte, EG/1. OG, Kopie „(2)“), FotoKit-Bilddokus je Termin (bilddokus, dokuGeaendertJe), BerichtKit-Eintrag, fester
// Liste der 1. Mitteilung (auch mit dem Sammelplan) und entferntem Termin. Ohne den Fall, den B10 bewusst ändert (Mitteilung über alle Tage mit
// einer FotoKit-Bilddoku „alle Termine“). Ergebnis von Projektzentrale 1.56.0 (1fdb575) gespeichert in mitteilungen-1.56.0.json. Erfundene Daten.
process.env.TZ = process.env.TZ || 'Europe/Berlin';
const fs = require('node:fs'), path = require('node:path');
module.exports = (M, A, LA) => {
  const ms = iso => new Date(iso).getTime(), NR = '26.0999', ORDNER = '26.0999 Teststadt Ka';
  const fix = n => JSON.parse(fs.readFileSync(path.join(__dirname, n), 'utf8'));
  const pj = { ortstermin: '2026-08-12', ortsterminBezeichnung: 'Erstbegehung', weitereOrtstermine: [{ id: 't2', datum: '2026-08-20', bezeichnung: 'Nachbeprobung' }], ortsterminZaehler: 2 };
  const ein = (termine2, x = {}) => ({ ...pj, weitereMitteilungen: [{ id: 'm1', nr: 1, termine: ['t1'], auftraege: ['a1'] }, { id: 'm2', nr: 2, termine: termine2, auftraege: ['a2'], ...x }], mitteilungZaehler: 2 });
  const zwei = ein(['t2']), beide = ein(['t1', 't2']), entfernt = ein(['t2', 't9']), hand = ein(['t2'], { anlagenWeg: [`Pläne/Probenplan ${ORDNER} - EG - Termin 20.08.2026.pdf`], anlagenDazu: [`Pläne/Probenplan ${ORDNER} - EG - Termin 20.08.2026 - Ergebniskarte.pdf`] });
  const word = [{ name: `1._Mitteilung_${NR}.docx`, rel: `Mitteilungen/1._Mitteilung_${NR}.docx`, t: ms('2026-08-19T08:00:00') }, { name: `2._Mitteilung_${NR}.docx`, rel: `Mitteilungen/2._Mitteilung_${NR}.docx`, t: ms('2026-11-27T10:00:00') }];
  const B1 = `Bilddokumentation_${NR}_Teststadt_2026-08-12.pdf`, B2 = `Bilddokumentation_${NR}_Teststadt_2026-08-20.pdf`, BA = `Bilddokumentation_${NR}_Teststadt_2026-08-22 - alle Termine.pdf`;
  const auf = (anlagen) => ({ id: 'a1', art: 'gutachten', word: word[0].rel, erstellt: '2026-08-19T09:00:00.000Z', erledigt: true, erledigtAm: '2026-08-20T10:00:00.000Z', geloescht: false, anlagen, empfaenger: [] });
  const a1 = auf(['Laborergebnisse/AR-26-0001-01.pdf', `Fotos/${B1}`, `Pläne/Probenplan ${ORDNER} - EG.pdf`]);
  const a1alle = auf(['Laborergebnisse/AR-26-0001-01.pdf', `Fotos/${BA}`, `Pläne/Probenplan ${ORDNER} - EG - alle Termine.pdf`]);
  const fotos = [[B1, '2026-08-13T10:00:00'], [B2, '2026-08-21T10:00:00'], [BA, '2026-08-22T10:00:00']].map(([name, iso]) => ({ name, t: ms(iso) }));
  const doku = (datei, erstellt) => ({ dateien: [datei], erstellt, anlage: 'Anlage 2' });
  const fkJe = { bilddoku: { ...doku(B2, '2026-08-21T10:00:00.000Z'), termin: 't2' }, bilddokus: { t1: doku(B1, '2026-08-13T10:00:00.000Z'), t2: doku(B2, '2026-08-21T10:00:00.000Z'), alle: doku(BA, '2026-08-22T10:00:00.000Z') },
    dokuGeaendert: '2026-08-21T09:00:00.000Z', dokuGeaendertJe: { t1: '2026-08-13T09:00:00.000Z', t2: '2026-08-25T09:00:00.000Z', alle: '2026-08-22T09:00:00.000Z' } };
  const fkAlt = { bilddoku: doku(B1, '2026-08-13T10:00:00.000Z'), dokuGeaendert: '2026-08-13T09:00:00.000Z' };
  const P = (...l) => l.map(([z, iso]) => ({ name: `Probenplan ${ORDNER}${z}.pdf`, t: ms(iso) }));
  const plaeneJe = {
    plankit: P([' - EG', '2026-08-13T11:00:00'], [' - EG - Termin 12.08.2026', '2026-08-22T11:00:00'], [' - EG - Termin 20.08.2026', '2026-08-22T11:00:00'],
      [' - EG - Termin 20.08.2026 - Ergebniskarte', '2026-08-22T11:00:00'], [' - EG - alle Termine', '2026-08-22T11:05:00'], [' - EG - Termin 20.08.2026 (2)', '2026-08-22T11:10:00']),
    ohneT1: P([' - EG - Termin 20.08.2026', '2026-08-22T11:00:00'], [' - Termin 20.08.2026 - Ergebniskarte', '2026-08-22T11:00:00']),
    geschosse: P([' - EG', '2026-08-13T11:00:00'], [' - 1. OG', '2026-08-13T11:00:00'], [' - EG - Termin 20.08.2026', '2026-08-22T11:00:00'], [' - 1. OG - Termin 20.08.2026', '2026-08-22T11:00:00'], [' - 2. Termin', '2026-08-22T11:00:00']),
    nurAlle: P(['', '2026-08-13T11:00:00'], [' - alle Termine', '2026-08-22T11:00:00']),
  };
  const labor = ['AR-26-0001-01.pdf', 'AR-26-0002-01.pdf'].map((name, i) => ({ name, t: ms(`2026-08-2${i + 3}T10:00:00`) }));
  const lage = M.auftragsLage(LA.lesen(fix('labelkit-5.5.0-zwei-auftraege.json')), { ...M.ergebnisAuszug(fix('ergebnisse-2.7.0-A.json')), veraltet: false });
  const veraltet = M.auftragsLage(LA.lesen(fix('labelkit-5.5.0-zwei-auftraege.json')), { ...M.ergebnisAuszug(fix('ergebnisse-2.7.0-A.json')), veraltet: true });
  const bk = [{ datei: word[1].name, am: '2026-11-27T10:00:00.000Z', anlagen: ['Laborergebnisse/AR-26-0001-01.pdf', 'Laborergebnisse/AR-26-0002-01.pdf', `Fotos/${B2}`] }];
  const plan = { name: `Probenplan ${ORDNER}.probenplan`, t: ms('2026-08-22T11:20:00'), sha: 'a'.repeat(64) };
  const out = [];
  for (const [pn, plaene] of Object.entries(plaeneJe)) {
    const vorhanden = new Set([...fotos.map(f => 'fotos/' + f.name), ...plaene.map(f => 'pläne/' + f.name), ...labor.map(f => 'laborergebnisse/' + f.name)].map(s => s.normalize('NFC').toLowerCase()));
    const e = (d, x = {}) => ({ pj: d, fotos, plaene, labor, vorhanden, fk: fkJe, bk: [], ordnerName: ORDNER, projektNr: NR, plan, ...x });
    const faelle = [['zwei offen', zwei, word, [], e(zwei)], ['zwei offen, Lage', zwei, word, [], e(zwei, { lage })], ['zwei offen, veraltet', zwei, word, [], e(zwei, { lage: veraltet })],
      ['1. übergeben', zwei, word, [a1], e(zwei, { lage })], ['1. übergeben mit Sammelplan', beide, word, [a1alle], e(beide, { lage })],
      ['2. über alle Termine, FotoKit alt', beide, word, [a1], e(beide, { fk: fkAlt })], ['2. über alle Termine ohne FotoKit', beide, word, [], e(beide, { fk: null })],
      ['entfernter Termin', entfernt, word, [a1], e(entfernt)], ['von Hand', hand, word, [], e(hand)], ['BerichtKit', zwei, word, [], e(zwei, { bk, lage })],
      ['Bestand', pj, word, [a1], e(pj)], ['eine Mitteilung übergeben', pj, [word[0]], [a1], e(pj, { lage })]];
    for (const [name, d, w, au, ee] of faelle) {
      const l = M.liste(d, w, au), L = M.anlagenListen(l, ee, A);
      out.push({ name: pn + ' · ' + name, listen: [...L], kacheln: l.mitteilungen.map(m => M.kachelTexte(m, L.get(m.schluessel), d, ee.lage)), angebot: M.angebot(l, ee) });
    }
  }
  return out;
};
