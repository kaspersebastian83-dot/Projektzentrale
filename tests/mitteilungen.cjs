// Mitteilungen als Ebene (mitteilungen.js) – reine Rechnung, erfundene Daten (Testprojekt „26.0999 Teststadt Ka“ aus Befund F7).
process.env.TZ = process.env.TZ || 'Europe/Berlin';
const assert = require('node:assert/strict');
// 1.63.2: einzige gewollte Abweichung gegenüber den gespeicherten Ergebnissen älterer Fassungen – der Zustand „Entwurf“ heißt jetzt
// „noch nicht übergeben“ (Entscheidung Basti 04.12.2026). Für den Vergleich zurückübersetzt, sonst byte-gleich.
const wie163 = t => t.replace(/ · noch nicht übergeben"/g, ' · Entwurf"');
const path = require('node:path');
const M = require('../mitteilungen.js');
const S = require('../stufen.js');
const A = require('../anlagen.js');

const ms = iso => new Date(iso).getTime();
assert.equal(String(M.MITTEILUNG), String(S.MITTEILUNG), 'gleiches Muster wie stufen.js');
assert.equal(M.nrAusName('Mitteilungen/2._Mitteilung_26.0999.docx'), 2);
assert.equal(M.nrAusName('1. Mitteilung Gebäude.docx'), 1);
assert.equal(M.nrAusName('Gutachten 26.0999.docx'), 0);
assert.equal(M.nrAusName('26.0999_Probenahme_2026-08-21.docx'), 0);

// ---------- Testprojekt F7 ----------
const NR = '26.0999', ORDNER = '26.0999 Teststadt Ka';
const pj = { ortstermin: '2026-08-12', weitereOrtstermine: [{ id: 't2', datum: '2026-08-20', bezeichnung: 'Nachbeprobung', wer: 'Ka' }], ortsterminZaehler: 2 };
const word = [
  { name: `1._Mitteilung_${NR}.docx`, rel: `Mitteilungen/1._Mitteilung_${NR}.docx`, t: ms('2026-08-14T08:00:00') },
  { name: `2._Mitteilung_${NR}.docx`, rel: `Mitteilungen/2._Mitteilung_${NR}.docx`, t: ms('2026-11-27T10:00:00') },
];
const a1 = { id: 'a1', art: 'gutachten', word: `Mitteilungen/1._Mitteilung_${NR}.docx`, erstellt: '2026-08-14T09:00:00.000Z', erledigt: true, erledigtAm: '2026-08-15T10:00:00.000Z', geloescht: false,
  anlagen: [`Laborergebnisse/AR-001.pdf`, `Fotos/Bilddokumentation_${NR}_Teststadt_2026-08-12.pdf`, `Pläne/Probenplan ${ORDNER}.pdf`], empfaenger: [] };
const fotos = [{ name: `Bilddokumentation_${NR}_Teststadt_2026-08-12.pdf`, t: ms('2026-08-13T10:00:00') }, { name: `Bilddokumentation_${NR}_Teststadt_2026-08-20.pdf`, t: ms('2026-08-21T10:00:00') }];
const plaene = [{ name: `Probenplan ${ORDNER}.pdf`, t: ms('2026-08-13T11:00:00') }, { name: `Probenplan ${ORDNER} - 2. Termin.pdf`, t: ms('2026-08-22T11:00:00') }];
const labor = ['AR-001.pdf', 'AR-002.pdf', 'AR-003.pdf'].map((name, i) => ({ name, t: ms(`2026-0${i ? 9 : 8}-0${i + 1}T10:00:00`) }));
const vorhanden = new Set([...fotos.map(f => 'fotos/' + f.name), ...plaene.map(f => 'pläne/' + f.name), ...labor.map(f => 'laborergebnisse/' + f.name), ...word.map(w => w.rel)].map(s => s.normalize('NFC').toLowerCase()));
const fk = { bilddokus: { t1: { dateien: [fotos[0].name], erstellt: '2026-08-13T10:00:00.000Z' }, t2: { dateien: [fotos[1].name], erstellt: '2026-08-21T10:00:00.000Z' } } };
const e = pjX => ({ pj: pjX, fotos, plaene, labor, vorhanden, fk, bk: [], ordnerName: ORDNER, projektNr: NR });

// ---------- Zustand je Mitteilung ----------
let l = M.liste({}, word, [a1]);
assert.equal(l.mehrere, true); assert.equal(l.bestand, true, 'zwei Dateinamen, kein Eintrag');
assert.deepEqual(l.mitteilungen.map(m => [m.nr, m.zustand, m.versandtAm, m.schluessel, m.id]), [[1, 'versandt', '2026-08-15', 'nr1', ''], [2, 'entwurf', '', 'nr2', '']]);
assert.equal(M.zustandText(l.mitteilungen[0]), 'versandt 15.08.'); assert.equal(M.zustandText(l.mitteilungen[1]), 'noch nicht übergeben');
// beim Büro; zurückgezogen zählt nicht (aber „je übergeben“); ohne Word-Datei und umbenannt: keiner Mitteilung zuzuordnen
l = M.liste({}, word, [{ ...a1, erledigt: false, erledigtAm: '' }]);
assert.equal(l.mitteilungen[0].zustand, 'buero');
l = M.liste({}, word, [{ ...a1, geloescht: true }]);
assert.equal(l.mitteilungen[0].zustand, 'entwurf'); assert.equal(l.mitteilungen[0].jeUebergeben, true); assert.equal(M.entfernbar(l.mitteilungen[0]), false);
l = M.liste({}, word, [{ ...a1, word: '' }, { ...a1, id: 'a2', word: 'Mitteilungen/Gutachten 26.0999.docx' }]);
assert.equal(l.ohneWord.length, 1); assert.equal(l.fremd.length, 1); assert.deepEqual(l.mitteilungen.map(m => m.zustand), ['entwurf', 'entwurf']);
// alte Übergabe: der neueste nicht zurückgezogene Auftrag zählt
l = M.liste({}, word, [{ ...a1, id: 'a0', erstellt: '2026-08-10T09:00:00.000Z', erledigt: true, erledigtAm: '2026-08-11T09:00:00.000Z' }, { ...a1, erledigt: false }]);
assert.equal(l.mitteilungen[0].zustand, 'buero');
// frühere Versandangaben (#vtBox): nur ungefähr, für Mitteilungen ohne Büroaufgabe, deren Datei am Versandtag oder früher liegt
l = M.liste({}, word, [], { versandt: '2026-08-20' });
assert.deepEqual(l.mitteilungen.map(m => [m.zustand, m.quelle]), [['versandt', 'verteiler'], ['entwurf', '']]);
// in Arbeit: Eintrag ohne Word-Datei; eine Mitteilung → keine Zeile
const zwei = { ...pj, weitereMitteilungen: [{ id: 'm1', nr: 1, termine: ['t1'], auftraege: [] }, { id: 'm2', nr: 2, termine: ['t2'], auftraege: [] }], mitteilungZaehler: 2 };
l = M.liste(zwei, [word[0]], [a1]);
assert.deepEqual(l.mitteilungen.map(m => [m.id, m.zustand]), [['m1', 'versandt'], ['m2', 'arbeit']]); assert.equal(l.bestand, false);
assert.equal(M.entfernbar(l.mitteilungen[1]), true); assert.equal(M.entfernbar(l.mitteilungen[0]), false);
assert.equal(M.liste({}, [word[0]], [a1]).mehrere, false);
assert.equal(M.liste({}, [], []).mehrere, false);
// Vorwahl in der Zeile: gemerkt, sonst neueste nicht versandte
l = M.liste(zwei, word, [a1]);
assert.equal(M.vorwahl(l, '').id, 'm2'); assert.equal(M.vorwahl(l, 'm1').id, 'm1'); assert.equal(M.vorwahl(l, 'm9').id, 'm2');
console.log('OK mitteilungen: Zustand je Mitteilung (versandt, beim Büro, zurückgezogen, ohne Word, umbenannt, alte Übergabe, frühere Versandangaben, in Arbeit)');

// ---------- Kennung und Zähler (O13 sinngemäß) ----------
assert.equal(M.naechsteKennung({}), 'm2');
assert.equal(M.naechsteKennung(zwei), 'm3');
assert.equal(M.naechsteKennung({ ...zwei, weitereMitteilungen: zwei.weitereMitteilungen.slice(0, 1), mitteilungZaehler: 3 }), 'm4', 'entfernt → nicht neu vergeben');
assert.equal(M.naechsteKennung({ mitteilungZaehler: 3 }), 'm4', 'Liste weg, Zähler bleibt');
assert.equal(M.naechsteKennung({ weitereMitteilungen: [{ id: 'm5', nr: 3 }] }), 'm6', 'ohne Zähler: höchste in der Liste');
assert.equal(M.naechsteKennung({ weitereMitteilungen: [{ id: 'm5', nr: 3 }], mitteilungZaehler: 2 }), 'm6', 'Zähler darunter: nie eine vergebene');
assert.equal(M.naechsteKennung(zwei, ['m3']), 'm4');
assert.equal(M.zaehlerNach({ mitteilungZaehler: 5 }, 'm3'), 5); assert.equal(M.zaehlerNach({}, 'm1', 'm2'), 2);
// Nummer (Entscheidung 6): höchste aus Dateinamen und Einträgen + 1
assert.equal(M.naechsteNr(word, {}), 3); assert.equal(M.naechsteNr([], {}), 2);
assert.equal(M.naechsteNr([word[0]], { weitereMitteilungen: [{ id: 'm1', nr: 1 }, { id: 'm2', nr: 2 }] }), 3);
// bereinigt: leer → null (Feld weg), Texte getrimmt, doppelte Pfade weg, unbekannte Felder bleiben
assert.equal(M.bereinigt([]), null);
assert.deepEqual(M.bereinigt([{ id: ' m2 ', nr: 2, termine: ['t2', 't2', ''], anlagenDazu: [' Fotos/a.pdf', 'fotos/A.pdf'], anlagenWeg: [], x: 1 }]), [{ id: 'm2', nr: 2, termine: ['t2'], anlagenDazu: ['Fotos/a.pdf'], x: 1 }]);
console.log('OK mitteilungen: Kennung nie neu vergeben (Zähler sinkt nie, bleibt ohne Liste), Nummer nach Dateinamen und Einträgen, bereinigt');

// ---------- Grenze und Vorwahl beim Anlegen (Abschnitt 3) ----------
l = M.liste(pj, word, [a1]);
assert.deepEqual(M.grenze(l), { datum: '2026-08-14', quelle: 'uebergabe', text: 'nach der Übergabe am 14.08.' });
assert.equal(M.grenze(M.liste(pj, word, [], { versandt: '2026-08-16' }), { versandt: '2026-08-16' }).quelle, 'versand');
assert.equal(M.grenze(M.liste(pj, word, [])).quelle, 'datei');
assert.equal(M.grenze(M.liste(pj, [], [])), null);
const sp = (l, neu) => [...l.mitteilungen.map(m => ({ schluessel: m.schluessel, eintrag: m.eintrag, m })), ...(neu ? [{ schluessel: 'neu' }] : [])];
// eine Mitteilung, übergeben am 14.08.: Termin 20.08. → neue (2.), Termin 12.08. → 1.
l = M.liste(pj, [word[0]], [a1]);
assert.deepEqual(M.vorwahlTermine(pj, sp(l, true)), { nr1: ['t1'], neu: ['t2'] });
// Bestand (zwei Dateien, kein Eintrag): nach den Enden der Mitteilungen
l = M.liste(pj, word, [a1]);
assert.deepEqual(M.vorwahlTermine(pj, sp(l)), { nr1: ['t1'], nr2: ['t2'] });
// ohne Word-Datei und Übergabe: nur der neueste Termin → neue
assert.deepEqual(M.vorwahlTermine(pj, [{ schluessel: 'nr1', m: null }, { schluessel: 'neu' }]), { nr1: ['t1'], neu: ['t2'] });
// ein Termin, nichts bekannt: zur 1.
assert.deepEqual(M.vorwahlTermine({ ortstermin: '2026-08-12' }, [{ schluessel: 'nr1', m: null }, { schluessel: 'neu' }]), { nr1: ['t1'], neu: [] });
// Einträge vorhanden: bestehende behalten ihre Termine, die neue bekommt, was in keinem Eintrag steht (Regel 3.3)
const drei = { ...zwei, weitereOrtstermine: [...pj.weitereOrtstermine, { id: 't3', datum: '2026-09-03', bezeichnung: 'Freimessung' }], ortsterminZaehler: 3 };
l = M.liste(drei, word, [a1]);
assert.deepEqual(M.vorwahlTermine(drei, sp(l, true)), { m1: ['t1'], m2: ['t2'], neu: ['t3'] });
// 1.55 (P3): alle haben Einträge („zuordnen …“ aus der gelben Zeile): der neue Termin nach dem Datum, nie in eine übergebene
assert.deepEqual(M.vorwahlTermine(drei, sp(l)), { m1: ['t1'], m2: ['t2', 't3'] }, 'nach der Übergabe am 14.08. → 2.');
assert.deepEqual(M.vorwahlTermine({ ...drei, weitereOrtstermine: [...drei.weitereOrtstermine.slice(0, 1), { id: 't3', datum: '2026-08-13' }] }, sp(l)), { m1: ['t1'], m2: ['t2'] }, 'vor der Übergabe: die 1. ist übergeben – nicht vorgewählt');
console.log('OK mitteilungen: Grenze (Übergabe → Versand → Dateizeit) und Vorwahl der Termine beim Anlegen');

// ---------- Anlagen ----------
assert.deepEqual(['Laborergebnisse/AR-1.pdf', 'Fotos/Bilddokumentation_26.0999_Teststadt_2026-08-20.pdf', 'Fotos/Skizze.pdf', 'Pläne/Probenplan X.pdf', 'Pläne/Probenplan X - Ergebniskarte.pdf',
  'Mitteilungen/26.0999_Titel_Probenahme_2026-08-21.docx', 'Mitteilungen/26.0999_Titel_PN98_2026-08-21.docx'].map(M.artVon),
  ['pruefbericht', 'bilddoku', 'sonstiges', 'probenplan', 'ergebniskarte', 'probenahme', 'sonstiges']);
// Übergabe in Nummernfolge (Entscheidung 7) – Prüfbericht(e) → Bilddoku → Plan → optional → Weiteres; jeder Pfad genau einmal
const gemischt = [`Mitteilungen/${NR}_Titel_PN98_2026-08-21.docx`, `Fotos/${fotos[1].name}`, `Pläne/${plaene[1].name}`, 'Laborergebnisse/AR-003.pdf', 'Laborergebnisse/AR-002.pdf', 'Fotos/Skizze.pdf', `Mitteilungen/${NR}_Titel_Probenahme_2026-08-21.docx`, 'Laborergebnisse/AR-002.pdf'];
assert.deepEqual(M.sortiert(gemischt, A), ['Laborergebnisse/AR-003.pdf', 'Laborergebnisse/AR-002.pdf', `Fotos/${fotos[1].name}`, `Pläne/${plaene[1].name}`, `Mitteilungen/${NR}_Titel_Probenahme_2026-08-21.docx`,
  `Mitteilungen/${NR}_Titel_PN98_2026-08-21.docx`, 'Fotos/Skizze.pdf']);
assert.deepEqual(M.sortiert(gemischt.slice(3, 5), A, ['Laborergebnisse/AR-002.pdf', 'Laborergebnisse/AR-003.pdf']), ['Laborergebnisse/AR-002.pdf', 'Laborergebnisse/AR-003.pdf'], 'Folge der Prüfberichte wie im Bericht');
assert.deepEqual(M.sortiert([], A), []);
assert.deepEqual(M.sortiert(gemischt.slice(0, 3), null), gemischt.slice(0, 3), 'ohne anlagen.js: nichts geht verloren');
assert.deepEqual(M.pfade(M.nummerieren([{ art: 'bilddoku', dateien: ['Fotos/a.pdf'] }, { art: 'pruefbericht', dateien: ['Laborergebnisse/b.pdf'] }], null)), ['Fotos/a.pdf', 'Laborergebnisse/b.pdf']);
// Vorschlag aus dem Bezug: Prüfberichte und Plan nur, wenn in keiner festen Liste; Bilddoku je Termin (FotoKit bilddokus[t])
l = M.liste(zwei, word, [a1]);
let L = M.anlagenListen(l, e(zwei), A);
const z2 = L.get('m2').zeilen.map(z => [z.nr, z.art, z.dateien.join('|'), z.herkunft, z.fehlt]);
assert.deepEqual(z2, [[1, 'pruefbericht', 'Laborergebnisse/AR-002.pdf', 'frei', false], [2, 'pruefbericht', 'Laborergebnisse/AR-003.pdf', 'frei', false],
  [3, 'bilddoku', `Fotos/${fotos[1].name}`, 'termin', false], [4, 'probenplan', `Pläne/${plaene[1].name}`, 'frei', false]]);
assert.equal(L.get('m2').zeilen[2].herkunftText, 'aus Termin 20.08. (Nachbeprobung)');
assert.equal(L.get('m1').fest, true); assert.deepEqual(M.pfade(L.get('m1').zeilen), a1.anlagen);
assert.deepEqual(L.get('m2').zeilen[0].auch, []);
// Codex-Review #94 (P2): feste Liste mit einer Bilddoku in Teilen und Plan je Geschoss – Nummern wie vor der Übergabe (eine je Anlage)
{
  const teile = [`Laborergebnisse/AR-002.pdf`, `Fotos/Bilddokumentation_${NR}_Teststadt_2026-08-20_Teil_1_von_2.pdf`, `Fotos/Bilddokumentation_${NR}_Teststadt_2026-08-20_Teil_2_von_2.pdf`,
    `Pläne/Probenplan ${ORDNER} - EG.pdf`, `Pläne/Probenplan ${ORDNER} - OG.pdf`, 'Mitteilungen/Raumluft.pdf', 'Laborberichte Eurofins'];
  const lf = M.liste(zwei, word, [a1, { ...a1, id: 'a2', word: word[1].rel, erstellt: '2026-11-27T12:00:00.000Z', erledigt: false, erledigtAm: '', anlagen: teile }]);
  const zf = M.anlagenListen(lf, e(zwei), A).get('m2').zeilen;
  assert.deepEqual(zf.map(z => z.nr), [1, 2, 2, 3, 3, 4, 5], 'Bilddoku in Teilen und Plan je Geschoss: je eine Nummer');
  assert.deepEqual(M.pfade(zf), teile.slice(0, 6), 'Texte gehören nicht zu den Pfaden');
}
// Kacheltexte je Mitteilung
assert.deepEqual(M.kachelTexte(l.mitteilungen[1], L.get('m2'), zwei), { fotos: { text: 'Bilddoku für 20.08. da', luecke: false }, labor: { text: '2 Prüfberichte in der Liste', luecke: false },
  plan: { text: 'Probenplan in der Liste', luecke: false }, bericht: { text: '2. Mitteilung · noch nicht übergeben', luecke: false } });
assert.equal(M.kachelTexte(l.mitteilungen[0], L.get('m1'), zwei).bericht.text, '1. Mitteilung · versandt 15.08.');
// Bilddoku fehlt für den Termin → gelb in Liste und Kachel; ohne FotoKit-Vermerk: Datum im Namen
let L2 = M.anlagenListen(l, { ...e(zwei), fk: { bilddokus: { t1: fk.bilddokus.t1 } }, fotos: [fotos[0]] }, A);
let bd = L2.get('m2').zeilen.find(z => z.art === 'bilddoku');
assert.deepEqual([bd.nr, bd.fehlt, bd.grund], [null, true, 'fehlt für den 20.08.']);
assert.deepEqual(M.kachelTexte(l.mitteilungen[1], L2.get('m2'), zwei).fotos, { text: 'Bilddoku für 20.08. fehlt', luecke: true });
L2 = M.anlagenListen(l, { ...e(zwei), fk: null }, A);
assert.equal(L2.get('m2').zeilen.find(z => z.art === 'bilddoku').herkunftText, 'aus Termin 20.08. (Nachbeprobung) (Datum im Namen)');
// von Hand: dazu / weg werden gespeichert und angewandt; eine Datei in zwei Mitteilungen („auch in der 1. Mitteilung“)
const hand = { ...zwei, weitereMitteilungen: [zwei.weitereMitteilungen[0], { ...zwei.weitereMitteilungen[1], anlagenDazu: ['Laborergebnisse/AR-001.pdf', 'Mitteilungen/Raumluftmessung 20.08.pdf'], anlagenWeg: ['Laborergebnisse/AR-003.pdf'] }] };
L = M.anlagenListen(M.liste(hand, word, [a1]), e(hand), A);
const zh = L.get('m2').zeilen;
assert.deepEqual(zh.map(z => [z.nr, z.dateien[0], z.herkunft]), [[1, 'Laborergebnisse/AR-002.pdf', 'frei'], [2, 'Laborergebnisse/AR-001.pdf', 'hand'], [3, `Fotos/${fotos[1].name}`, 'termin'],
  [4, `Pläne/${plaene[1].name}`, 'frei'], [5, 'Mitteilungen/Raumluftmessung 20.08.pdf', 'hand']]);
assert.deepEqual(zh[1].auch, ['1. Mitteilung']);
assert.equal(zh[4].fehlt, true, 'zugeordnete Datei fehlt im Ordner → gelb, nie still weg'); assert.equal(zh[4].grund, 'Datei liegt nicht mehr im Projektordner');
assert.deepEqual(L.get('m2').weg, ['Laborergebnisse/AR-003.pdf']);
// Vorschlag aus BerichtKit: berichte[].anlagenListe zur Word-Datei der Mitteilung (die Rechnung von BerichtKit), Vergleich (R9)
const bkE = { datei: word[1].name, am: '2026-11-27T10:00:00.000Z', anlagen: ['Laborergebnisse/AR-001.pdf', 'Laborergebnisse/AR-002.pdf', `Fotos/${fotos[1].name}`],
  anlagenListe: [{ nr: 1, art: 'pruefbericht', titel: 'Prüfbericht', dateien: ['Laborergebnisse/AR-001.pdf'] }, { nr: 2, art: 'pruefbericht', titel: 'Prüfbericht', dateien: ['Laborergebnisse/AR-002.pdf'] },
    { nr: 3, art: 'bilddoku', titel: 'Bilddokumentation', dateien: [`Fotos/${fotos[1].name}`] }] };
L = M.anlagenListen(M.liste(zwei, word, [a1]), { ...e(zwei), bk: [{ ...bkE, am: '2026-11-01T00:00:00.000Z', anlagen: [] }, bkE] }, A);
assert.equal(L.get('m2').quelle, 'berichtkit');
assert.deepEqual(M.pfade(L.get('m2').zeilen), bkE.anlagen, 'gleiche Nummern wie BerichtKit');
assert.deepEqual(L.get('m2').zeilen[0].auch, ['1. Mitteilung']);
assert.deepEqual(M.vergleich(['Laborergebnisse/AR-002.pdf', 'Laborergebnisse/AR-003.pdf'], bkE), { fehlen: ['Laborergebnisse/AR-001.pdf', `Fotos/${fotos[1].name}`], mehr: ['Laborergebnisse/AR-003.pdf'] });
assert.equal(M.vergleich(['x'], null), null);
// Bestand (kein Eintrag): Vorschlag nur „noch in keiner Mitteilung“, keine Bilddoku je Termin
L = M.anlagenListen(M.liste(pj, word, [a1]), e(pj), A);
assert.deepEqual(M.pfade(L.get('nr2').zeilen), ['Laborergebnisse/AR-002.pdf', 'Laborergebnisse/AR-003.pdf', `Fotos/${fotos[1].name}`, `Pläne/${plaene[1].name}`]);
// kein Prüfbericht: Platzhalter wie im Bericht (Anlage 1, gelb), Übergabe sendet ihn nicht
L = M.anlagenListen(M.liste(zwei, word, [{ ...a1, anlagen: [...a1.anlagen, 'Laborergebnisse/AR-002.pdf', 'Laborergebnisse/AR-003.pdf'] }]), e(zwei), A);
assert.deepEqual(L.get('m2').zeilen.map(z => [z.nr, z.art, z.fehlt]), [[1, 'pruefbericht', true], [2, 'bilddoku', false], [3, 'probenplan', false]]);
assert.deepEqual(M.kachelTexte(M.liste(zwei, word, [a1]).mitteilungen[1], L.get('m2'), zwei).labor, { text: 'kein Prüfbericht zugeordnet', luecke: true });
console.log('OK mitteilungen: Anlagen-Liste je Mitteilung (Hausreihenfolge aus anlagen.js, feste Liste aus der Büroaufgabe, Bilddoku je Termin, von Hand dazu/weg, auch in der 1., BerichtKit-Vorschlag und Vergleich, Bestand)');

// ---------- Angebot in „Jetzt dran“ ----------
assert.equal(M.angebot(M.liste(pj, [word[0]], []), e(pj)), null, 'nicht übergeben: kein Angebot');
assert.match(M.angebot(M.liste(pj, [word[0]], [a1]), e(pj)).text, /^Neu nach der Übergabe am 14\.08\.: Ortstermin 20\.08\.2026, „Bilddokumentation_26\.0999_Teststadt_2026-08-20\.pdf“, „Probenplan 26\.0999 Teststadt Ka - 2\. Termin\.pdf“ und 2 weitere\.$/);
assert.equal(M.angebot(M.liste({ ortstermin: '2026-08-12' }, [word[0]], [a1]), { ...e({ ortstermin: '2026-08-12' }), fotos: [fotos[0]], plaene: [plaene[0]], labor: [labor[0]] }), null, 'nichts Neues');
assert.equal(M.angebot(M.liste(pj, word, [a1]), e(pj)), null, 'schon zwei Mitteilungen');
console.log('OK mitteilungen: Angebot nur bei einer übergebenen Mitteilung und Neuem danach');

// ---------- Stufen.kacheln mit drittem Argument ----------
const f0 = { pj: true, proben: true, fotos: { bilder: 3, begonnen: true }, plan: true, mitteilung: { datei: word[1].name, datum: '2026-11-27' } };
const k0 = S.kacheln(f0), k1 = S.kacheln(f0, null, { fotos: { text: 'Bilddoku für 20.08. fehlt', luecke: true }, proben: { text: 'X' }, abrechnung: { text: 'Y' } });
assert.deepEqual(k1.map(k => [k.key, k.fertig, k.zustand]), k0.map(k => [k.key, k.fertig, k.zustand]), '✓ und Zustand bleiben');
assert.equal(k1[1].text, 'Bilddoku für 20.08. fehlt'); assert.equal(k1[1].luecke, true);
assert.equal(k1[0].text, 'X', 'ab 1.55.0 (P7): Proben je Mitteilung, wenn kachelTexte es liefert (nur mit Laboraufträgen)'); assert.equal(k1[5].text, k0[5].text, 'Abrechnung bleibt je Projekt');
assert.equal(S.kacheln(f0, null, { fotos: { text: 'Bilddoku für 20.08. fehlt', luecke: true } })[0].text, k0[0].text, 'ohne je.proben bleibt Proben je Projekt');
console.log('OK mitteilungen: Kacheltext je Mitteilung ändert nur Text und gelbe Lücke');

// ---------- 1.55.0: Laboraufträge je Mitteilung (claude/projektzentrale-auftraege-plan.md F3, 4.1–4.5, P1–P9) ----------
// Vorlagen: LabelKit-Datei von LabelKit 5.5.0 im Browser geschrieben (Runde 1 P1–P13 → Auftrag 1 am 14.08., Runde 2 P14–P21 → Auftrag 2
// am 22.08.), „_Ergebnisse.json“ mit den echten ResultKit-2.7.0-Modulen erzeugt (Prüfberichte erfunden: AR-26-0001-01 P1–P13,
// AR-26-0002-01 P14–P21; B: AR-26-0002-01 mit P1–P21; E: ein Auftrag). Der Stand der Übernahme (veraltet) kommt aus der Projektzentrale.
{
  const fs = require('node:fs');
  const LA = require('../laborauftraege.js');
  const fix = n => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8'));
  const LK2 = LA.lesen(fix('labelkit-5.5.0-zwei-auftraege.json')), LK1 = LA.lesen(fix('labelkit-5.5.0-ein-auftrag.json'));
  const erg = (n, x = {}) => ({ ...M.ergebnisAuszug(fix(`ergebnisse-2.7.0-${n}.json`)), veraltet: false, ...x });
  const A1 = 'AR-26-0001-01.pdf', A2 = 'AR-26-0002-01.pdf';
  const lab = (...n) => n.map((name, i) => ({ name, t: ms(`2026-08-2${i + 3}T10:00:00`) }));
  const w19 = [{ name: `1._Mitteilung_${NR}.docx`, rel: `Mitteilungen/1._Mitteilung_${NR}.docx`, t: ms('2026-08-19T08:00:00') }, word[1]];
  const ueb19 = (anlagen = [`Laborergebnisse/${A1}`]) => ({ ...a1, word: w19[0].rel, erstellt: '2026-08-19T09:00:00.000Z', erledigt: false, erledigtAm: '', anlagen });
  const mit = (a, b) => ({ ...pj, weitereMitteilungen: [{ id: 'm1', nr: 1, termine: ['t1'], auftraege: a }, { id: 'm2', nr: 2, termine: ['t2'], auftraege: b }], mitteilungZaehler: 2 });
  const E2 = (d, labor, lage, x = {}) => ({ pj: d, fotos, plaene, labor, vorhanden: new Set([...vorhanden, ...labor.map(f => ('laborergebnisse/' + f.name).toLowerCase())]), fk, bk: [], ordnerName: ORDNER, projektNr: NR, lage, ...x });
  const pb = (L, k) => L.get(k).zeilen.filter(z => z.art === 'pruefbericht').map(z => [z.dateien[0] ? z.dateien[0].split('/').pop() : '–', z.herkunftText, z.hinweis || '', z.auch.join(','), z.warnung || '']);

  // Lesart: ein Auftrag (keine Kennung irgendwo) → keine Lage, alles wie heute; ergebnisAuszug liest die Kennung je Label
  assert.equal(LK1.mehrere, false); assert.equal(M.auftragsLage(LK1, erg('E')), null, 'ein Auftrag: keine Lage');
  assert.deepEqual(erg('E').kennung, {}, 'ein Auftrag: keine Kennung in _Ergebnisse.json');
  assert.equal(erg('A').kennung.P13, 'a1'); assert.equal(erg('A').kennung.P21, 'a2');
  assert.deepEqual(erg('A').berichte.map(b => [b.pdf, b.labels.length]), [[A1, 13], [A2, 8]]);
  let lage = M.auftragsLage(LK2, erg('A'));
  assert.deepEqual([lage.ok, lage.auftraege.map(a => [a.id, a.am, a.proben.length]), lage.neu], [true, [['a1', '2026-08-14', 13], ['a2', '2026-08-22', 8]], []]);
  assert.deepEqual(lage.pdf(A2), { auftraege: ['a2'] }); assert.deepEqual(lage.pdf('ar-26-0001-01.PDF'), { auftraege: ['a1'] }, 'Name genau, klein');
  assert.equal(M.auftragText(lage.auftraege[1]), 'Auftrag 2 · 22.08. · 8 Proben (P14–P21) · Probenahme 20.08.');
  // 1.69.1: eigene Asbest-Nummern (LabelKit 5.12.0) – 'A1' … getrennt hinter den P-Nummern (Codex)
  assert.equal(M.auftragText({ nr: 3, am: '2026-09-01', proben: [9, 'A1', 'A2', 'A3'], probenahme: [] }), 'Auftrag 3 · 01.09. · 4 Proben (P9, A1–A3)');

  // A · zwei offene Mitteilungen, m1 = [a1], m2 = [a2] → jede nur ihren Prüfbericht (heute: beide je beide)
  let d = mit(['a1'], ['a2']), l = M.liste(d, w19, []);
  let L = M.anlagenListen(l, E2(d, lab(A1, A2), lage), A);
  assert.deepEqual(pb(L, 'm1'), [[A1, 'aus Auftrag 1', '', '', '']]);
  assert.deepEqual(pb(L, 'm2'), [[A2, 'aus Auftrag 2', '', '', '']]);
  assert.deepEqual(pb(M.anlagenListen(l, E2(d, lab(A1, A2), null), A), 'm1').map(z => z[0]), [A1, A2], 'ohne Lage wie 1.54.0: beide');
  // B · ein Bericht mit Proben beider Aufträge → in beiden („auch in der …“); 1. übergeben → nur in der 2. mit Satz
  lage = M.auftragsLage(LK2, erg('B'));
  L = M.anlagenListen(l, E2(d, lab(A2), lage), A);
  assert.deepEqual(pb(L, 'm1'), [[A2, 'aus Auftrag 1', '', '2. Mitteilung', '']]); assert.deepEqual(pb(L, 'm2'), [[A2, 'aus Auftrag 2', '', '1. Mitteilung', '']]);
  l = M.liste(d, w19, [ueb19([])]);
  L = M.anlagenListen(l, E2(d, lab(A2), lage), A);
  assert.deepEqual(pb(L, 'm2'), [[A2, 'aus Auftrag 2', 'enthält auch Proben aus Auftrag 1 (1. Mitteilung schon übergeben)', '', '']]);
  // B, 1. schon MIT dem gemeinsamen Bericht übergeben (Codex-Review #95): die 2. bekommt ihn trotzdem (enthält Proben von Auftrag 2)
  l = M.liste(d, w19, [ueb19([`Laborergebnisse/${A2}`])]);
  L = M.anlagenListen(l, E2(d, lab(A2), lage), A);
  assert.deepEqual(pb(L, 'm2'), [[A2, 'aus Auftrag 2', 'enthält auch Proben aus Auftrag 1 (1. Mitteilung schon übergeben)', '1. Mitteilung', '']]);
  assert.deepEqual(M.pfade(L.get('m1').zeilen), [`Laborergebnisse/${A2}`], 'feste Liste der 1. unverändert');
  // … aber ein Bericht nur mit Proben von Auftrag 1 in der festen Liste der 1. bleibt dort
  const lA = M.auftragsLage(LK2, erg('A'));
  L = M.anlagenListen(M.liste(d, w19, [ueb19([`Laborergebnisse/${A1}`])]), E2(d, lab(A1, A2), lA), A);
  assert.deepEqual(pb(L, 'm2').map(z => z[0]), [A2]);
  // anderer Auftrag keiner Mitteilung zugeordnet
  L = M.anlagenListen(M.liste(mit([], ['a2']), w19, []), E2(mit([], ['a2']), lab(A2), lage), A);
  assert.deepEqual(pb(L, 'm2'), [[A2, 'aus Auftrag 2', 'enthält auch Proben aus Auftrag 1 (keiner Mitteilung zugeordnet)', '', '']]);
  // C/D · Übernahme veraltet (auch: Konflikt, ResultKit schrieb keine neue Datei) → wie heute, mit Grund – nie raten
  for (const [x, grund] of [[{ veraltet: true }, M.GRUND.veraltet], [{ veraltet: undefined }, M.GRUND.unklar], [{ fehler: true }, M.GRUND.fehler]]){
    const lg = M.auftragsLage(LK2, erg('A', x)), Lx = M.anlagenListen(M.liste(d, w19, []), E2(d, lab(A1, A2), lg), A);
    assert.equal(lg.ok, false);
    assert.deepEqual(pb(Lx, 'm1'), [[A1, 'noch in keiner Mitteilung', 'Auftrag unbekannt: ' + grund, '2. Mitteilung', ''], [A2, 'noch in keiner Mitteilung', 'Auftrag unbekannt: ' + grund, '2. Mitteilung', '']]);
  }
  assert.equal(M.auftragsLage(LK2, null).pdf(A1).grund, M.GRUND.keine, 'noch nicht übernommen');
  // Kennungen passen nicht zu LabelKit (Übernahme von ResultKit 2.6.1 ohne Kennung, oder geänderte Regel) → unbekannt
  const ohneKennung = fix('ergebnisse-2.7.0-A.json'); for (const x of ohneKennung.auftrag.proben) delete x.auftrag;
  assert.equal(M.auftragsLage(LK2, { ...M.ergebnisAuszug(ohneKennung), veraltet: false }).grundArt, 'kennung');
  const andere = fix('ergebnisse-2.7.0-A.json'); andere.auftrag.proben[13].auftrag = 'a1';
  assert.equal(M.auftragsLage(LK2, { ...M.ergebnisAuszug(andere), veraltet: false }).grundArt, 'kennung');
  // F · ersetzt (in dateien[], nicht in berichte[]) · G · Kopie „ (2)“ · H · PDF ohne XML · mehrdeutig · Probe ohne Kennung · nicht übernommen
  const e2 = { ...erg('A'), dateien: [A1, 'AR-26-0001-02.pdf', 'AR-26-0001-02.xml', A2, 'AR-26-0002-01 (2).pdf'] };
  e2.berichte = [{ ...e2.berichte[0], pdf: 'AR-26-0001-02.pdf' }, e2.berichte[1]];
  lage = M.auftragsLage(LK2, e2);
  assert.equal(lage.pdf(A1).grund, M.GRUND.ersetzt);
  assert.equal(lage.pdf('AR-26-0002-01 (2).pdf').grund, `nicht in der Übernahme – vielleicht eine Kopie von „${A2}“`);
  assert.deepEqual(lage.pdf('AR-26-0001-02.pdf'), { auftraege: ['a1'] }, 'PDF des geltenden Berichts (auch ohne XML) ist zuordenbar');
  assert.equal(lage.pdf('AR-99.pdf').grund, M.GRUND.nicht);
  assert.equal(M.auftragsLage(LK2, { ...e2, berichte: [...e2.berichte, { bericht: 'AR-X', pdf: A2, labels: ['P14'] }] }).pdf(A2).grund, M.GRUND.mehrdeutig);
  assert.match(M.auftragsLage(LK2, { ...e2, berichte: [{ bericht: 'AR-Y', pdf: A2, labels: ['P14', 'P22'] }] }).pdf(A2).grund, /^enthält Proben ohne Laborauftrag in LabelKit \(P22\)$/);
  // Labor-Probe ohne Probennummer im Bericht → unbekannt, nie nur nach den übrigen Proben zuordnen (Review 1.55.0)
  const mitLeer = fix('ergebnisse-2.7.0-A.json'); mitLeer.berichte[1].proben.push({ ref: 'Probe X', desc: '', werte: [{ p: 'x', r: '1', u: 'µg/m²' }] });
  assert.equal(M.auftragsLage(LK2, { ...M.ergebnisAuszug(mitLeer), veraltet: false }).pdf(A2).grund, 'enthält eine Probe ohne Probennummer');
  // Bohrkern-Rückstellprobe in LabelKit mit Kennung (fehlt in ResultKit) → Übernahme passt trotzdem (Review 1.55.0)
  const mitR = fix('labelkit-5.5.0-zwei-auftraege.json'); mitR.sonstigeProben = [{ id: 22, _nr: 22, matrix: 'Bohrkern', bkStatus: 'R', nrFest: { am: '2026-08-22T10:00:00.000Z' }, auftrag: 'a2' }]; mitR.weitereAuftraege[0].proben.push(22);
  const lgR = M.auftragsLage(LA.lesen(mitR), erg('A'));
  assert.equal(lgR.ok, true); assert.equal(lgR.auftraege[1].proben.length, 8);
  // LabelKit-Datei gerade nicht lesbar (vorher zwei Aufträge bekannt) → unbekannt mit Grund
  assert.equal(M.auftragsLage(LK2, { lkFehler: true }).pdf(A1).grund, M.GRUND.labelkit);
  L = M.anlagenListen(M.liste(d, w19, []), E2(d, lab(A1, 'AR-26-0002-01 (2).pdf', 'AR-26-0001-02.pdf'), lage), A);
  assert.deepEqual(pb(L, 'm1'), [[A1, 'noch in keiner Mitteilung', 'Auftrag unbekannt: ' + M.GRUND.ersetzt, '2. Mitteilung', ''], ['AR-26-0001-02.pdf', 'aus Auftrag 1', '', '', ''],
    ['AR-26-0002-01 (2).pdf', 'noch in keiner Mitteilung', `Auftrag unbekannt: nicht in der Übernahme – vielleicht eine Kopie von „${A2}“`, '2. Mitteilung', '']], 'Kopie nie dem Zwilling zugeordnet');
  // Auftrag des Berichts in keiner Mitteilung → „noch in keiner Mitteilung · Auftrag 2 keiner Mitteilung zugeordnet“ (in beiden); Lesart „leer“
  lage = M.auftragsLage(LK2, erg('A'));
  d = mit(['a1'], []); L = M.anlagenListen(M.liste(d, w19, []), E2(d, lab(A1, A2), lage), A);
  assert.deepEqual(pb(L, 'm2'), [[A2, 'noch in keiner Mitteilung · Auftrag 2 keiner Mitteilung zugeordnet', '', '1. Mitteilung', '']]);
  assert.deepEqual(pb(L, 'm1'), [[A1, 'aus Auftrag 1', '', '', ''], [A2, 'noch in keiner Mitteilung · Auftrag 2 keiner Mitteilung zugeordnet', '', '2. Mitteilung', '']]);
  console.log('OK mitteilungen 1.55: Prüfberichte je Mitteilung nach Auftrag (A, B, übergeben, veraltet, Kennungen, ersetzt, Kopie, ohne XML, mehrdeutig, ohne Kennung, keiner Mitteilung)');

  // Übergebene Mitteilung → Aufträge aus ihren festen Prüfberichten gerechnet (nicht gespeichert); feste Liste bleibt
  d = mit([], []); l = M.liste(d, w19, [ueb19()]);
  let v = M.auftraegeVon(l.mitteilungen[0], lage);
  assert.deepEqual([[...v.ids], v.gespeichert, v.gerechnet], [['a1'], [], ['a1']]);
  L = M.anlagenListen(l, E2(d, lab(A1, A2), lage), A);
  assert.deepEqual(M.pfade(L.get('m1').zeilen), [`Laborergebnisse/${A1}`], 'feste Liste unverändert');
  assert.deepEqual(pb(L, 'm2'), [[A2, 'noch in keiner Mitteilung · Auftrag 2 keiner Mitteilung zugeordnet', '', '', '']]);
  assert.deepEqual(M.auftraegeVon(l.mitteilungen[0], M.auftragsLage(LK2, erg('A', { veraltet: true }))).festUnbekannt.map(x => x.grund), [M.GRUND.veraltet]);
  { const lv = M.auftragsLage(LK2, erg('A', { veraltet: true }));
    assert.deepEqual(M.kachelTexte(l.mitteilungen[0], M.anlagenListen(l, E2(d, lab(A1, A2), lv), A).get('m1'), d, lv).proben, { text: 'Auftrag unbekannt (aus der Übergabe): ' + M.GRUND.veraltet, luecke: true }, 'übergeben + veraltet: nicht „kein Laborauftrag zugeordnet“'); }
  assert.equal(M.auftraegeVon(l.mitteilungen[0], null), null);
  // unbekannte Kennung bleibt im Eintrag und wird genannt
  v = M.auftraegeVon(M.liste(mit(['a1', 'a7'], []), w19, []).mitteilungen[0], lage);
  assert.deepEqual(v.unbekannt, ['a7']); assert.ok(v.ids.has('a7'));

  // frei (P3): neuer Termin und Auftrag in keiner Mitteilung; Bestand (Einträge mit []) – nur bei Kennungen in LabelKit
  const mitT3 = (a, b) => ({ ...mit(a, b), weitereOrtstermine: [...pj.weitereOrtstermine, { id: 't3', datum: '2026-09-05', bezeichnung: '' }], ortsterminZaehler: 3 });
  let f = M.frei(M.liste(mitT3([], []), w19, []), lage, mitT3([], []));
  assert.equal(M.freiText(f), 'Termin 3 (05.09.) · Auftrag 1 (14.08.) · Auftrag 2 (22.08.)');
  f = M.frei(M.liste(mitT3(['a1'], ['a2']), w19, []), lage, mitT3(['a1'], ['a2']));
  assert.equal(M.freiText(f), 'Termin 3 (05.09.)');
  assert.equal(M.freiText(M.frei(M.liste(mit([], []), w19, []), null, mit([], []))), '', 'ein Auftrag: „leer“ heißt nichts');
  assert.equal(M.frei(M.liste({ ...pj }, [w19[0]], []), lage, pj), null, 'eine Mitteilung: keine Zeile');
  assert.equal(M.freiText(M.frei(M.liste(mit([], []), w19, [ueb19()]), lage, mit([], []))), 'Auftrag 2 (22.08.)', 'Auftrag der übergebenen 1. ist gerechnet');
  console.log('OK mitteilungen 1.55: übergebene Mitteilung → gerechnete Aufträge; unbekannte Kennung bleibt; frei (neuer Termin, neuer Auftrag, Bestand)');

  // Vorwahl nach dem Datum des AUFTRAGS (P2) in drei Lagen – nie nach dem Probenahmedatum
  // wie die Rückfrage: ohne erkennbare Mitteilung eine Spalte „nr1“ (in Arbeit), dazu die neue
  const spalten = (lx, neu = true) => [...(lx.mitteilungen.length ? lx.mitteilungen.map(m => ({ schluessel: m.schluessel, eintrag: m.eintrag, m, nr: m.nr, gesperrt: m.fest && !!m.eintrag })) : [{ schluessel: 'nr1', eintrag: null, m: null, nr: 1 }]),
    ...(neu ? [{ schluessel: 'neu', nr: Math.max(1, lx.mitteilungen.length) + 1 }] : [])];
  const vw = (dx, wx, auf, neu = true) => { const lx = M.liste(dx, wx, auf), sp2 = spalten(lx, neu); return M.vorwahlAuftraege(lage, sp2, { pj: dx, termine: M.vorwahlTermine(dx, sp2) }); };
  // 1. übergeben am 19.08. (feste Liste mit AR-0001): Auftrag 1 gerechnet und gesperrt, Auftrag 2 nach der Übergabe → 2.
  let r = vw(pj, [w19[0]], [ueb19()]);
  assert.deepEqual(r.vor, { nr1: ['a1'], neu: ['a2'] }); assert.deepEqual(r.saetze, ['Auftrag 2 vom 22.08. liegt nach der Übergabe am 19.08. → 2. Mitteilung']);
  // 1. Entwurf (Word-Datei 19.08.)
  r = vw(pj, [w19[0]], []);
  assert.deepEqual(r.vor, { nr1: ['a1'], neu: ['a2'] });
  assert.deepEqual(r.saetze, ['Auftrag 1 vom 14.08. liegt nicht nach dem letzten Speichern der Word-Datei am 19.08. → 1. Mitteilung', 'Auftrag 2 vom 22.08. liegt nach dem letzten Speichern der Word-Datei am 19.08. → 2. Mitteilung']);
  // 1. ohne Word-Datei: spätester Termin am oder vor dem Auftragsdatum
  r = vw(pj, [], []);
  assert.deepEqual(r.vor, { nr1: ['a1'], neu: ['a2'] }); assert.deepEqual(r.saetze, ['Auftrag 1 vom 14.08. letzter Termin davor 12.08. → 1. Mitteilung', 'Auftrag 2 vom 22.08. letzter Termin davor 20.08. → 2. Mitteilung']);
  // nie nach dem Probenahmedatum: Rückstellprobe mit Datum von Termin 1 im Auftrag 2 → trotzdem 2.
  const rueck = fix('labelkit-5.5.0-zwei-auftraege.json'); for (const p of rueck.asbestProben) p.datum = '2026-08-12';
  const lageR = M.auftragsLage(LA.lesen(rueck), erg('A'));
  assert.deepEqual(lageR.auftraege[1].probenahme, ['2026-08-12', '2026-08-20']);
  assert.deepEqual(M.vorwahlAuftraege(lageR, spalten(M.liste(pj, [w19[0]], [])), { pj, termine: {} }).vor.neu, ['a2']);
  // bestehende Einträge behalten ihre Aufträge; freie nach dem Datum (Bestand von 1.54.0 mit [])
  r = vw(mit(['a2'], []), w19, [], false);
  assert.deepEqual(r.vor, { m1: ['a2', 'a1'], m2: [] }, 'm1 behält a2, a1 frei → 1. (vor dem Speichern am 19.08.)');
  r = vw(mit([], []), w19, [], false);
  assert.deepEqual(r.vor, { m1: ['a1'], m2: ['a2'] });
  // übergeben ohne gerechneten Auftrag (feste Liste ohne Prüfbericht): Auftrag 1 nach dem Datum zur 1. – gesperrt, nicht vorgewählt, Satz
  r = vw(pj, [w19[0]], [ueb19([])]);
  assert.deepEqual(r.vor, { nr1: [], neu: ['a2'] }); assert.match(r.saetze[0], /^Auftrag 1 vom 14\.08\. liegt nicht nach der Übergabe am 19\.08\. – nach dem Datum die 1\. Mitteilung, die schon übergeben ist: nicht vorgewählt, bitte prüfen\.$/);
  // Auftrag ohne Datum: nicht vorgewählt
  const ohneAm = { ...lage, auftraege: [{ ...lage.auftraege[1], am: '' }] };
  assert.deepEqual(M.vorwahlAuftraege(ohneAm, spalten(M.liste(pj, [w19[0]], [])), { pj }).saetze, ['Auftrag 2 hat kein Datum – bitte selbst zuordnen.']);
  assert.deepEqual(M.vorwahlAuftraege(null, [], {}), { vor: {}, saetze: [] });
  console.log('OK mitteilungen 1.55: Vorwahl nach Auftragsdatum (übergeben, Entwurf, ohne Word-Datei), nie nach Probenahmedatum, bestehende behalten, gesperrt, ohne Datum');

  // P9: „aus BerichtKit“ – Prüfbericht gehört laut Auftrag zur anderen Mitteilung → gelb, bleibt stehen
  d = mit(['a1'], ['a2']);
  const bk1 = { datei: w19[0].name, am: '2026-08-25T10:00:00.000Z', anlagen: [`Laborergebnisse/${A1}`, `Laborergebnisse/${A2}`] };
  for (const bkx of [bk1, { ...bk1, anlagenListe: [{ nr: 1, art: 'pruefbericht', dateien: [`Laborergebnisse/${A1}`] }, { nr: 2, art: 'pruefbericht', dateien: [`Laborergebnisse/${A2}`] }] }]){
    L = M.anlagenListen(M.liste(d, w19, []), E2(d, lab(A1, A2), lage, { bk: [bkx] }), A);
    assert.equal(L.get('m1').quelle, 'berichtkit');
    assert.deepEqual(pb(L, 'm1'), [[A1, 'aus BerichtKit', '', '', ''], [A2, 'aus BerichtKit', '', '2. Mitteilung', 'laut Laborauftrag 2 zur 2. Mitteilung – in BerichtKit abwählen oder hier entfernen']]);
    assert.deepEqual(M.pfade(L.get('m1').zeilen), bk1.anlagen, 'nie still entfernt');
  }
  // keine Markierung: Auftrag keiner Mitteilung zugeordnet, ohne Lage
  for (const [lx, dx] of [[lage, mit(['a1'], [])], [null, d]]){
    L = M.anlagenListen(M.liste(dx, w19, []), E2(dx, lab(A1, A2), lx, { bk: [bk1] }), A);
    assert.ok(L.get('m1').zeilen.every(z => !z.warnung && !z.hinweis));
  }
  // Auftrag unbekannt (Übernahme veraltet): Satz an der BerichtKit-Zeile; steht sie in der festen Liste einer anderen Mitteilung → gelb (Review 1.55.0)
  const lgV = M.auftragsLage(LK2, erg('A', { veraltet: true }));
  L = M.anlagenListen(M.liste(d, w19, []), E2(d, lab(A1, A2), lgV, { bk: [bk1] }), A);
  assert.deepEqual(pb(L, 'm1').map(z => [z[2], z[4]]), [['Auftrag unbekannt: ' + M.GRUND.veraltet, ''], ['Auftrag unbekannt: ' + M.GRUND.veraltet, '']]);
  const bk2 = { datei: word[1].name, am: '2026-08-25T10:00:00.000Z', anlagen: [`Laborergebnisse/${A1}`, `Laborergebnisse/${A2}`] };
  L = M.anlagenListen(M.liste(d, w19, [ueb19()]), E2(d, lab(A1, A2), lgV, { bk: [bk2] }), A);
  assert.match(pb(L, 'm2')[0][4], /^schon mit der 1\. Mitteilung übergeben – prüfen, ob er hierher gehört; sonst in BerichtKit abwählen oder hier entfernen$/);
  assert.equal(pb(L, 'm2')[1][4], '');
  L = M.anlagenListen(M.liste(mit(['a1'], ['a2']), w19, []), E2(mit(['a1'], ['a2']), lab(A2), M.auftragsLage(LK2, erg('B')), { bk: [{ ...bk1, anlagen: [`Laborergebnisse/${A2}`] }] }), A);
  assert.ok(!L.get('m1').zeilen[0].warnung, 'Bericht mit Proben auch aus Auftrag 1: gehört auch zur 1.');
  // von Hand entfernt → Zeile weg (anlagenWeg wie bisher)
  const dW = mit(['a1'], ['a2']); dW.weitereMitteilungen[0].anlagenWeg = [`Laborergebnisse/${A2}`];
  assert.deepEqual(pb(M.anlagenListen(M.liste(dW, w19, []), E2(dW, lab(A1, A2), lage, { bk: [bk1] }), A), 'm1').map(z => z[0]), [A1]);
  console.log('OK mitteilungen 1.55: P9 – BerichtKit-Zeile gelb, wenn der Prüfbericht laut Auftrag zur anderen Mitteilung gehört (nie still entfernt)');

  // 1.67.0: Prüfbericht in ResultKit (2.8.0) von Hand einer Mitteilung zugeordnet (berichte[].mitteilung) – MITTEILUNG-JE-BERICHT v1
  {
    const roh = (wahl) => { const o = fix('ergebnisse-2.7.0-A.json'); for (const b of o.berichte) if (wahl[b.sources.pdf]) b.mitteilung = wahl[b.sources.pdf]; return o; };
    const w = wahl => M.wahlAus(M.ergebnisAuszug(roh(wahl)));
    assert.equal(M.ergebnisAuszug(roh({ [A1]: 'm2' })).berichte[0].mitteilung, 'm2');
    assert.ok(!('mitteilung' in M.ergebnisAuszug(roh({})).berichte[1]), 'ohne Wahl kein Feld');
    assert.equal(w({}), null, 'keine Wahl → null');
    assert.deepEqual([...w({ [A1]: 'm2' })], [[A1.toLowerCase(), 'm2']]);
    assert.equal(M.wahlAus({ berichte: [{ pdf: A1, mitteilung: 'm1' }, { pdf: A1, mitteilung: 'm2' }] }), null, 'widersprüchlich für dieselbe PDF → keine Wahl');
    const dH = mit(['a1'], ['a2']), lH = M.liste(dH, w19, []), lgA = M.auftragsLage(LK2, erg('A'));
    // Nachanalyse-Fall: Bericht mit Proben aus Auftrag 1, in ResultKit der 2. Mitteilung zugeordnet → nur in der 2.
    let LH = M.anlagenListen(lH, E2(dH, lab(A1, A2), lgA, { wahl: w({ [A1]: 'm2' }) }), A);
    assert.deepEqual(pb(LH, 'm1'), [['–', '', '', '', '']], 'm1 ohne A1: nur „Prüfbericht folgt“');
    assert.deepEqual(pb(LH, 'm2'), [[A1, 'in ResultKit dieser Mitteilung zugeordnet', '', '', ''], [A2, 'aus Auftrag 2', '', '', '']]);
    // auch ohne Lage (LabelKit mit nur einem Auftrag): die Wahl gilt, anderswo nicht vorgeschlagen
    LH = M.anlagenListen(lH, E2(dH, lab(A1, A2), null, { wahl: w({ [A2]: 'm2' }) }), A);
    assert.deepEqual(pb(LH, 'm1').map(z => z[0]), [A1]);
    assert.deepEqual(pb(LH, 'm2').map(z => [z[0], z[1]]), [[A1, 'noch in keiner Mitteilung'], [A2, 'in ResultKit dieser Mitteilung zugeordnet']]);
    // Mitteilung gibt es nicht → zählt wie ohne Wahl, mit Satz
    LH = M.anlagenListen(lH, E2(dH, lab(A1, A2), lgA, { wahl: w({ [A1]: 'm7' }) }), A);
    assert.deepEqual(pb(LH, 'm1'), [[A1, 'aus Auftrag 1', 'in ResultKit der Mitteilung „m7“ zugeordnet, die es nicht (mehr) gibt – zählt wie ohne Wahl', '', '']]);
    // ohne Wahl genau wie bisher
    assert.deepEqual(pb(M.anlagenListen(lH, E2(dH, lab(A1, A2), lgA, { wahl: null }), A), 'm2'), [[A2, 'aus Auftrag 2', '', '', '']]);
    // P9 mit Wahl: BerichtKit nennt A1 in der 1., ResultKit hat ihn der 2. zugeordnet → gelb; A2 von Hand der 1. zugeordnet → nicht gelb
    const bkH = { datei: w19[0].name, am: '2026-08-25T10:00:00.000Z', anlagen: [`Laborergebnisse/${A1}`, `Laborergebnisse/${A2}`] };
    LH = M.anlagenListen(lH, E2(dH, lab(A1, A2), lgA, { bk: [bkH], wahl: w({ [A1]: 'm2', [A2]: 'm1' }) }), A);
    assert.deepEqual(pb(LH, 'm1').map(z => [z[0], z[4]]), [[A1, 'in ResultKit der 2. Mitteilung zugeordnet – in BerichtKit abwählen oder hier entfernen'], [A2, '']]);
    assert.deepEqual(M.pfade(LH.get('m1').zeilen), bkH.anlagen, 'nie still entfernt');
    // P9 ohne Lage: die Wahl reicht für die gelbe Zeile
    LH = M.anlagenListen(lH, E2(dH, lab(A1, A2), null, { bk: [bkH], wahl: w({ [A2]: 'm2' }) }), A);
    assert.deepEqual(pb(LH, 'm1').map(z => [z[0], z[4]]), [[A1, ''], [A2, 'in ResultKit der 2. Mitteilung zugeordnet – in BerichtKit abwählen oder hier entfernen']]);
    // eine Mitteilung: Wahl ohne Wirkung
    const l1 = M.liste(pj, [w19[0]], []);
    assert.equal(l1.mehrere, false);
    console.log('OK mitteilungen 1.67: Prüfbericht in ResultKit von Hand zugeordnet – nur dort vorgeschlagen, auch ohne Lage; ungültige Wahl mit Satz; P9 gelb');
  }

  // Kacheltexte je Mitteilung (P7)
  lage = M.auftragsLage(LK2, erg('nur1'));
  d = mit(['a1'], ['a2']); l = M.liste(d, w19, []); L = M.anlagenListen(l, E2(d, lab(A1), lage), A);
  let k = M.kachelTexte(l.mitteilungen[1], L.get('m2'), d, lage);
  assert.deepEqual(k.proben, { text: '8 Proben · Auftrag 2 vom 22.08.', luecke: false });
  assert.deepEqual(k.labor, { text: 'Auftrag 2: 0 von 8 mit Ergebnis · 8 offen · kein Prüfbericht zugeordnet', luecke: true });
  k = M.kachelTexte(l.mitteilungen[0], L.get('m1'), d, lage);
  assert.deepEqual([k.proben.text, k.labor.text], ['13 Proben · Auftrag 1 vom 14.08.', 'Auftrag 1: 13 von 13 mit Ergebnis · 1 Prüfbericht in der Liste']);
  const dz = mit(['a1', 'a2'], []); l = M.liste(dz, w19, []);
  assert.equal(M.kachelTexte(l.mitteilungen[0], M.anlagenListen(l, E2(dz, lab(A1), lage), A).get('m1'), dz, lage).proben.text, '21 Proben · Aufträge 1, 2');
  assert.deepEqual(M.kachelTexte(l.mitteilungen[1], M.anlagenListen(l, E2(dz, lab(A1), lage), A).get('m2'), dz, lage).proben, { text: 'kein Laborauftrag zugeordnet', luecke: true });
  // neue Proben noch nicht beim Labor (nur nicht übergeben); veraltet → Satz
  const neuP = fix('labelkit-5.5.0-zwei-auftraege.json'); neuP.proben.push({ ...neuP.proben[0], id: 99, _nr: 22, nrFest: undefined, auftrag: undefined }, { ...neuP.proben[0], id: 98, _nr: 23, nrFest: undefined, auftrag: undefined });
  const lageN = M.auftragsLage(LA.lesen(neuP), erg('A', { veraltet: true }));
  l = M.liste(d, w19, []);
  k = M.kachelTexte(l.mitteilungen[1], M.anlagenListen(l, E2(d, lab(A1, A2), lageN), A).get('m2'), d, lageN);
  assert.deepEqual(k.proben, { text: '8 Proben · Auftrag 2 vom 22.08. · 2 neue Proben noch nicht beim Labor', luecke: false });
  assert.deepEqual(k.labor, { text: 'Auftrag 2: seit der Übernahme geändert – in ResultKit übernehmen', luecke: true });
  l = M.liste(d, w19, [ueb19()]);
  assert.equal(M.kachelTexte(l.mitteilungen[0], M.anlagenListen(l, E2(d, lab(A1, A2), lageN), A).get('m1'), d, lageN).proben.text, '13 Proben · Auftrag 1 vom 14.08.', 'übergeben: ohne „neue Proben“');
  assert.equal(M.kachelTexte(l.mitteilungen[1], M.anlagenListen(l, E2(d, lab(A1, A2), M.auftragsLage(LK2, null)), A).get('m2'), d, M.auftragsLage(LK2, null)).labor.text, '1 Prüfbericht in der Liste', 'nicht übernommen: Labor-Text wie bisher');
  assert.deepEqual(M.kachelTexte(M.liste(mit(['a7'], []), w19, []).mitteilungen[0], { zeilen: [] }, d, lage).proben, { text: 'Auftrag 7 gibt es in LabelKit nicht mehr', luecke: true });
  assert.equal('proben' in M.kachelTexte(l.mitteilungen[1], M.anlagenListen(l, E2(d, lab(A1, A2), null), A).get('m2'), d), false, 'ohne Lage kein Proben-Text');
  // Angebot „2. Mitteilung beginnen …“: Auftrag nach der Grenze zählt als neu
  const eins = { ortstermin: '2026-08-12' }, le = M.liste(eins, [w19[0]], [ueb19()]);
  assert.match(M.angebot(le, { pj: eins, fotos: [], plaene: [], labor: [], lage: M.auftragsLage(LK2, erg('A')) }).text, /^Neu nach der Übergabe am 19\.08\.: Laborauftrag 2 vom 22\.08\.2026\.$/);
  assert.equal(M.angebot(le, { pj: eins, fotos: [], plaene: [], labor: [] }), null, 'ohne Lage wie bisher');
  console.log('OK mitteilungen 1.55: Kacheltexte Proben und Labor je Auftrag der Mitteilung, neue Proben, veraltet, Angebot mit neuem Auftrag');

  // Ohne die neuen Eingaben byte-gleich wie 1.54.0 (gespeichertes Ergebnis von a3e766d)
  const vorher = fs.readFileSync(path.join(__dirname, 'fixtures', 'mitteilungen-1.54.0.json'), 'utf8');
  // 1.63.2: einzige gewollte Abweichung – der Zustand „Entwurf“ heißt jetzt „noch nicht übergeben“ (Entscheidung Basti 04.12.2026)
  assert.equal(wie163(JSON.stringify(require('./fixtures/mitteilungen-faelle.cjs')(M, A))) + '\n', vorher, 'ohne lage und viertes Argument wie 1.54.0');
  // ein Auftrag (E): Lage null → genau dasselbe wie ohne Lage
  d = mit([], []); l = M.liste(d, w19, []);
  assert.equal(JSON.stringify([...M.anlagenListen(l, E2(d, lab(A1), M.auftragsLage(LK1, erg('E'))), A)]), JSON.stringify([...M.anlagenListen(l, E2(d, lab(A1), undefined), A)]));
  console.log('OK mitteilungen 1.55: ohne Lage und ohne viertes Argument byte-gleich mit 1.54.0; ein Auftrag wie ohne Lage');
}

// ---------- 1.56.0: Plan je Mitteilung nach ihren Terminen (claude/plankit-ortstermine-plan.md 4 PR B, T5, T6, T13) ----------
{
  const fs = require('node:fs');
  const LA = require('../laborauftraege.js');
  const P = (...l) => l.map(([z, iso]) => ({ name: `Probenplan ${ORDNER}${z}.pdf`, t: ms(iso) }));
  const T1 = ['', '2026-08-13T11:00:00'], T2 = [' - Termin 20.08.2026', '2026-08-22T11:00:00'];
  const E = (d, pl, x = {}) => ({ ...e(d), plaene: pl, vorhanden: new Set([...vorhanden, ...pl.map(f => ('pläne/' + f.name).normalize('NFC').toLowerCase())]), ...x });
  const plan = (L, k) => L.get(k).zeilen.filter(z => z.art === 'probenplan').map(z => [z.nr, z.dateien.map(x => x.split('/').pop()).join(' | '), z.herkunftText, z.fehlt ? z.grund : '']);
  const kachel = (l, L, d, i) => M.kachelTexte(l.mitteilungen[i], L.get(l.mitteilungen[i].schluessel), d).plan;
  const zweiTerm = { ...pj, weitereMitteilungen: [{ id: 'm1', nr: 1, termine: ['t1'], auftraege: [] }, { id: 'm2', nr: 2, termine: ['t2'], auftraege: [] }], mitteilungZaehler: 2 };
  let l = M.liste(zweiTerm, word, []), L;

  // F7: m1 → Plan ohne Zusatz „aus Termin 12.08.“, m2 → Termin-20.08.-Plan (bis 1.55: beide den Termin-2-Plan „noch in keiner Mitteilung“)
  L = M.anlagenListen(l, E(zweiTerm, P(T1, T2)), A);
  assert.deepEqual(plan(L, 'm1'), [[5, `Probenplan ${ORDNER}.pdf`, 'aus Termin 12.08.', '']]);
  assert.deepEqual(plan(L, 'm2'), [[5, `Probenplan ${ORDNER} - Termin 20.08.2026.pdf`, 'aus Termin 20.08. (Nachbeprobung)', '']]);
  assert.deepEqual(L.get('m1').zeilen.find(z => z.art === 'probenplan').auch, [], 'nie in beiden');
  assert.deepEqual(kachel(l, L, zweiTerm, 1), { text: 'Probenplan in der Liste', luecke: false });
  // EG und 1. OG: je Mitteilung nur die Pläne ihres Termins, eine Anlage (bis 1.55: alle vier PDFs in einer Zeile)
  L = M.anlagenListen(l, E(zweiTerm, P([' - EG', T1[1]], [' - 1. OG', T1[1]], [' - EG - Termin 20.08.2026', T2[1]], [' - 1. OG - Termin 20.08.2026', T2[1]])), A);
  assert.deepEqual(plan(L, 'm1'), [[5, `Probenplan ${ORDNER} - 1. OG.pdf | Probenplan ${ORDNER} - EG.pdf`, 'aus Termin 12.08.', '']]);
  assert.deepEqual(plan(L, 'm2'), [[5, `Probenplan ${ORDNER} - 1. OG - Termin 20.08.2026.pdf | Probenplan ${ORDNER} - EG - Termin 20.08.2026.pdf`, 'aus Termin 20.08. (Nachbeprobung)', '']]);
  // Termin 1 mit eigenem Zusatz geht vor der PDF ohne Zusatz
  L = M.anlagenListen(l, E(zweiTerm, P(T1, T2, [' - Termin 12.08.2026', '2026-08-22T12:00:00'])), A);
  assert.deepEqual(plan(L, 'm1'), [[5, `Probenplan ${ORDNER} - Termin 12.08.2026.pdf`, 'aus Termin 12.08.', '']]);
  console.log('OK mitteilungen 1.56: Plan je Mitteilung nach ihrem Termin (F7), EG/1. OG nie gemischt, Termin 1 mit Zusatz vor ohne');

  // fehlt → gelb, Kachel gelb; nie der Plan eines anderen Termins
  L = M.anlagenListen(l, E(zweiTerm, P([' - Termin 12.08.2026', T2[1]])), A);
  assert.deepEqual(plan(L, 'm1'), [[5, `Probenplan ${ORDNER} - Termin 12.08.2026.pdf`, 'aus Termin 12.08.', '']]);
  assert.deepEqual(plan(L, 'm2'), [[null, '', 'aus Termin 20.08. (Nachbeprobung)', 'Plan für 20.08. fehlt']]);
  assert.deepEqual(kachel(l, L, zweiTerm, 1), { text: 'Plan für 20.08. fehlt', luecke: true });
  assert.deepEqual(M.pfade(L.get('m2').zeilen).filter(p => /^Pläne/.test(p)), [], 'nichts übergeben');
  L = M.anlagenListen(l, E(zweiTerm, P(T2)), A);
  assert.deepEqual(plan(L, 'm1'), [[null, '', 'aus Termin 12.08.', 'Plan für 12.08. fehlt']], 'nie der Termin-2-Plan für Termin 1');
  // von Hand ein Plan dazu → Lücke geschlossen
  const hand = { ...zweiTerm, weitereMitteilungen: [zweiTerm.weitereMitteilungen[0], { ...zweiTerm.weitereMitteilungen[1], anlagenDazu: [`Pläne/Probenplan ${ORDNER} - Skizze.pdf`] }] };
  L = M.anlagenListen(M.liste(hand, word, []), E(hand, [...P([' - Termin 12.08.2026', T2[1]]), ...P([' - Skizze', T2[1]])]), A);
  assert.deepEqual(plan(L, 'm2'), [[5, `Probenplan ${ORDNER} - Skizze.pdf`, 'von Hand', '']]);
  // Termin-Plan eines anderen Projekts: nie, und er schaltet die Termin-Zuordnung nicht ein
  const fremd = { name: 'Probenplan 99.8888 Andere Straße Köln Ben - Termin 20.08.2026.pdf', t: ms(T2[1]) };
  L = M.anlagenListen(l, E(zweiTerm, [...P(T1), fremd]), A);
  assert.deepEqual(plan(L, 'm2'), [[5, `Probenplan ${ORDNER}.pdf`, 'noch in keiner Mitteilung', '']], 'wie bis 1.55');
  console.log('OK mitteilungen 1.56: fehlt gelb (Zeile und Kachel), nie ein anderer Termin, von Hand schließt die Lücke, fremdes Projekt nie');

  // T13: zwei Termine am selben Tag sind ein Eintrag; Mitteilung über alle Tage → „alle Termine“, sonst je Tag (eine Anlage)
  const gleich = { ...pj, weitereOrtstermine: [...pj.weitereOrtstermine, { id: 't3', datum: '2026-08-20', bezeichnung: 'Freimessung' }], ortsterminZaehler: 3,
    weitereMitteilungen: [{ id: 'm1', nr: 1, termine: ['t1'], auftraege: [] }, { id: 'm2', nr: 2, termine: ['t2', 't3'], auftraege: [] }], mitteilungZaehler: 2 };
  L = M.anlagenListen(M.liste(gleich, word, []), E(gleich, P(T1, T2)), A);
  assert.deepEqual(plan(L, 'm2'), [[5, `Probenplan ${ORDNER} - Termin 20.08.2026.pdf`, 'aus Termin 20.08. (Nachbeprobung · Freimessung)', '']]);
  const alle = { ...zweiTerm, weitereMitteilungen: [zweiTerm.weitereMitteilungen[0], { ...zweiTerm.weitereMitteilungen[1], termine: ['t1', 't2'] }] };
  const la = M.liste(alle, word, []);
  L = M.anlagenListen(la, E(alle, P(T1, T2, [' - alle Termine', '2026-08-22T12:00:00'])), A);
  assert.deepEqual(plan(L, 'm2'), [[5, `Probenplan ${ORDNER} - alle Termine.pdf`, 'aus allen Ortsterminen (12.08. · 20.08.)', '']]);
  L = M.anlagenListen(la, E(alle, P(T1, T2)), A);
  assert.deepEqual(plan(L, 'm2'), [[5, `Probenplan ${ORDNER}.pdf`, 'aus Termin 12.08.', ''], [5, `Probenplan ${ORDNER} - Termin 20.08.2026.pdf`, 'aus Termin 20.08. (Nachbeprobung)', '']], 'je Tag, eine Anlage wie Plan je Geschoss');
  assert.deepEqual(M.pfade(L.get('m2').zeilen).filter(p => /^Pläne/.test(p)), [`Pläne/Probenplan ${ORDNER}.pdf`, `Pläne/Probenplan ${ORDNER} - Termin 20.08.2026.pdf`]);
  L = M.anlagenListen(la, E(alle, P(T2)), A);
  assert.deepEqual(plan(L, 'm2'), [[5, `Probenplan ${ORDNER} - Termin 20.08.2026.pdf`, 'aus Termin 20.08. (Nachbeprobung)', ''], [null, '', 'aus Termin 12.08.', 'Plan für 12.08. fehlt']], 'fehlt hinter der Zeile mit Nummer');
  assert.deepEqual(M.kachelTexte(la.mitteilungen[1], L.get('m2'), alle).plan, { text: 'Plan für 12.08. fehlt', luecke: true });
  // Bastis Fall (#96): „alle Termine“ ging schon mit der 1. Mitteilung hinaus → nicht noch einmal, sondern die Einzelpläne je Tag
  {
    const sammel = `Pläne/Probenplan ${ORDNER} - alle Termine.pdf`, ueb = { ...a1, anlagen: [`Laborergebnisse/AR-001.pdf`, sammel] };
    const lu = M.liste(alle, word, [ueb]), Lu = M.anlagenListen(lu, E(alle, P(T1, T2, [' - alle Termine', '2026-08-14T08:00:00'])), A);
    assert.equal(Lu.get('m1').fest, true);
    assert.deepEqual(plan(Lu, 'm2'), [[4, `Probenplan ${ORDNER}.pdf`, 'aus Termin 12.08.', ''], [4, `Probenplan ${ORDNER} - Termin 20.08.2026.pdf`, 'aus Termin 20.08. (Nachbeprobung)', '']], 'Einzelpläne statt nichts');
    assert.ok(!M.pfade(Lu.get('m2').zeilen).includes(sammel), 'Sammelplan nicht noch einmal');
    assert.deepEqual(M.kachelTexte(lu.mitteilungen[1], Lu.get('m2'), alle).plan, { text: 'Probenplan in der Liste', luecke: false });
    // ohne Einzelpläne: gelb statt still nichts
    const Lo = M.anlagenListen(lu, E(alle, P([' - alle Termine', '2026-08-14T08:00:00'])), A);
    assert.deepEqual(plan(Lo, 'm2'), [[null, '', 'aus Termin 12.08.', 'Plan für 12.08. fehlt'], [null, '', 'aus Termin 20.08. (Nachbeprobung)', 'Plan für 20.08. fehlt']]);
    // Termin 1 nimmt die PDF ohne Zusatz nur, wenn sie nicht ebenfalls schon übergeben ist
    const ueb2 = { ...ueb, anlagen: [...ueb.anlagen, `Pläne/Probenplan ${ORDNER}.pdf`] };
    const L2 = M.anlagenListen(M.liste(alle, word, [ueb2]), E(alle, P(T1, T2, [' - alle Termine', '2026-08-14T08:00:00'])), A);
    assert.deepEqual(plan(L2, 'm2'), [[4, `Probenplan ${ORDNER} - Termin 20.08.2026.pdf`, 'aus Termin 20.08. (Nachbeprobung)', ''], [null, '', 'aus Termin 12.08.', 'für den 12.08. schon mit der 1. Mitteilung übergeben']], 'gesagt, nie still');
    assert.deepEqual(M.kachelTexte(M.liste(alle, word, [ueb2]).mitteilungen[1], L2.get('m2'), alle).plan, { text: 'Probenplan in der Liste', luecke: false }, 'kein „fehlt“');
  }
  // „alle Termine“ nur, wenn die Mitteilung ALLE Tage abdeckt (hier nur t2 → je Tag)
  L = M.anlagenListen(l, E(zweiTerm, P(T1, T2, [' - alle Termine', '2026-08-22T12:00:00'])), A);
  assert.deepEqual(plan(L, 'm2'), [[5, `Probenplan ${ORDNER} - Termin 20.08.2026.pdf`, 'aus Termin 20.08. (Nachbeprobung)', '']]);
  console.log('OK mitteilungen 1.56: zwei Termine am selben Tag ein Eintrag, „alle Termine“ nur über alle Tage, sonst je Tag als eine Anlage');

  // entfernter Termin → gelb wie die Bilddokumentation; 1. Mitteilung übergeben → fest, ihr Plan wird der 2. nicht vorgeschlagen
  const weg = { ...zweiTerm, weitereMitteilungen: [zweiTerm.weitereMitteilungen[0], { ...zweiTerm.weitereMitteilungen[1], termine: ['t1', 't2', 't9'] }] };
  l = M.liste(weg, word, [a1]);   // a1: 1. Mitteilung mit dem Plan ohne Zusatz übergeben
  L = M.anlagenListen(l, E(weg, P(T1, T2)), A);
  assert.equal(L.get('m1').fest, true);
  assert.deepEqual(plan(L, 'm1'), [[3, `Probenplan ${ORDNER}.pdf`, 'mit der Übergabe festgehalten', '']]);
  assert.deepEqual(plan(L, 'm2'), [[4, `Probenplan ${ORDNER} - Termin 20.08.2026.pdf`, 'aus Termin 20.08. (Nachbeprobung)', ''], [null, '', 'aus Termin t9 (entfernt)', 'Termin t9 gibt es nicht mehr'],
    [null, '', 'aus Termin 12.08.', 'für den 12.08. schon mit der 1. Mitteilung übergeben']], 'Plan von Termin 1 ging mit der 1. hinaus – nicht noch einmal, aber gesagt');
  assert.deepEqual(M.kachelTexte(l.mitteilungen[1], L.get('m2'), weg).plan, { text: 'Plan für t9 (entfernt) fehlt', luecke: true });
  console.log('OK mitteilungen 1.56: entfernter Termin gelb, übergebene Mitteilung fest, ihr Plan nicht noch einmal vorgeschlagen');

  // Review 1.56: Plan eines Projekts, dessen Ordnername mit unserem beginnt („… Ka Nord“) – nie; „- 2. Termin“ (von Hand) oder falsch
  // geschriebenes Datum – nie als Plan von Termin 1, die Zeile nennt die Datei gelb; Mitteilung ohne Termine (Bestand, termine: []) – gelb statt still
  l = M.liste(zweiTerm, word, []);
  L = M.anlagenListen(l, E(zweiTerm, [...P([' - Termin 12.08.2026', T1[1]]), { name: `Probenplan ${ORDNER} Nord - Termin 20.08.2026.pdf`, t: ms(T2[1]) }]), A);
  assert.deepEqual(plan(L, 'm2'), [[null, '', 'aus Termin 20.08. (Nachbeprobung)', 'Plan für 20.08. fehlt']], 'nie der Plan von „… Ka Nord“');
  for (const bad of [' - 2. Termin', ' - Termin 20.8.2026']){
    L = M.anlagenListen(l, E(zweiTerm, P(T1, [bad, '2026-08-23T11:00:00'], T2)), A);
    assert.deepEqual(plan(L, 'm1'), [[5, `Probenplan ${ORDNER}.pdf`, 'aus Termin 12.08.', '']], bad);
    for (const k of ['m1', 'm2']) assert.equal(L.get(k).zeilen.find(z => z.art === 'probenplan').warnung, `nicht zugeordnet: „Probenplan ${ORDNER}${bad}.pdf“ – Termin im Namen nicht lesbar, in PlanKit neu exportieren`);
  }
  L = M.anlagenListen(l, E(zweiTerm, P([' - Termin 20.08.2026', T2[1]], [' - Termin 20.8.2026', '2026-08-23T11:00:00'])), A);
  assert.deepEqual(plan(L, 'm1'), [[null, '', 'aus Termin 12.08.', 'Plan für 12.08. fehlt']], 'auch ohne Plan ohne Zusatz nie die falsch geschriebene Datei');
  L = M.anlagenListen(l, E(zweiTerm, P([' - Ergebniskarte - Termin 20.08.2026', T2[1]], [' - Termin 12.08.2026', T1[1]])), A);
  assert.deepEqual(plan(L, 'm2'), [[null, '', 'aus Termin 20.08. (Nachbeprobung)', 'Plan für 20.08. fehlt']], 'Ergebniskarte in falscher Reihenfolge ist kein Probenplan');
  for (const [d, wort] of [[pj, 'zuerst oben den Bezug zuordnen'], [{ ...zweiTerm, weitereMitteilungen: zweiTerm.weitereMitteilungen.map(x => ({ ...x, termine: [] })) }, 'zuerst die Ortstermine dieser Mitteilung zuordnen']]){
    const lb = M.liste(d, word, []), Lb = M.anlagenListen(lb, E(d, P([' - Termin 12.08.2026', T1[1]], T2)), A);
    for (const m of lb.mitteilungen){
      assert.deepEqual(plan(Lb, m.schluessel), [[null, '', 'noch in keiner Mitteilung', `Pläne für mehrere Ortstermine – ${wort}`]], 'nie still der neueste');
      assert.deepEqual(M.kachelTexte(m, Lb.get(m.schluessel), d).plan, { text: 'kein Plan zugeordnet', luecke: true });
    }
  }
  // Codex #96: ein Plan „2. Termin“ bzw. „Termine“ MIT gültigem Termin-Zusatz ist ein Plan (Geschoss) dieses Termins
  L = M.anlagenListen(l, E(zweiTerm, P(T1, [' - 2. Termin - Termin 20.08.2026', T2[1]], [' - Termine - Termin 20.08.2026', T2[1]])), A);
  assert.deepEqual(plan(L, 'm2'), [[5, `Probenplan ${ORDNER} - 2. Termin - Termin 20.08.2026.pdf | Probenplan ${ORDNER} - Termine - Termin 20.08.2026.pdf`, 'aus Termin 20.08. (Nachbeprobung)', '']]);
  assert.equal(L.get('m2').zeilen.find(z => z.art === 'probenplan').warnung, undefined);
  console.log('OK mitteilungen 1.56 (Review): nie „… Ka Nord“, „- 2. Termin“ und falsches Datum nie zugeordnet (gelb genannt), Ergebniskarte nie, ohne Termine gelb');

  // Angebot „2. Mitteilung beginnen …“: ein Termin-Plan nach der Übergabe zählt als neu (wie jeder Plan-Export)
  const eins = { ortstermin: '2026-08-12', weitereOrtstermine: [] }, le = M.liste(eins, [word[0]], [{ ...a1, anlagen: [`Pläne/Probenplan ${ORDNER}.pdf`] }]);
  assert.match(M.angebot(le, { pj: eins, fotos: [], plaene: P(T1, T2), labor: [] }).text, /„Probenplan 26\.0999 Teststadt Ka - Termin 20\.08\.2026\.pdf“/);

  // Ein Projekt ohne Termin-PDFs: Anlagen-Listen, Kacheln, Angebot genau wie 1.55.0 (gespeichertes Ergebnis von fa8dfe8)
  const vorher = fs.readFileSync(path.join(__dirname, 'fixtures', 'mitteilungen-1.55.0.json'), 'utf8');
  assert.equal(wie163(JSON.stringify(require('./fixtures/mitteilungen-faelle-1.55.cjs')(M, A, LA))) + '\n', vorher, 'ohne Termin-PDFs wie 1.55.0');
  console.log('OK mitteilungen 1.56: Angebot mit Termin-Plan; ohne Termin-PDFs byte-gleich mit 1.55.0 (42 Fälle)');
}
void path;

// ---------- 1.57.0: Wahl je Mitteilung als reine Funktionen (BerichtKit Stufe 4, claude/berichtkit-ortstermine-plan.md 4.4, B9, B10) ----------
{
  const fs = require('node:fs');
  const LA = require('../laborauftraege.js');
  const fix = n => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8'));
  // anlagenListen ruft die herausgelösten Funktionen: alle gespeicherten Ergebnisse unverändert (1.54.0, 1.55.0, 1.56.0)
  assert.equal(wie163(JSON.stringify(require('./fixtures/mitteilungen-faelle.cjs')(M, A))) + '\n', fs.readFileSync(path.join(__dirname, 'fixtures', 'mitteilungen-1.54.0.json'), 'utf8'), 'wie 1.54.0');
  assert.equal(wie163(JSON.stringify(require('./fixtures/mitteilungen-faelle-1.55.cjs')(M, A, LA))) + '\n', fs.readFileSync(path.join(__dirname, 'fixtures', 'mitteilungen-1.55.0.json'), 'utf8'), 'wie 1.55.0');
  assert.equal(wie163(JSON.stringify(require('./fixtures/mitteilungen-faelle-1.56.cjs')(M, A, LA))) + '\n', fs.readFileSync(path.join(__dirname, 'fixtures', 'mitteilungen-1.56.0.json'), 'utf8'), 'wie 1.56.0');
  console.log('OK mitteilungen 1.57: anlagenListen über die neuen Funktionen byte-gleich mit 1.54.0, 1.55.0 und 1.56.0 (alle gespeicherten Fälle)');

  const P2 = { ...pj, ortsterminBezeichnung: 'Erstbegehung' };
  const mit = (t2) => ({ ...P2, weitereMitteilungen: [{ id: 'm1', nr: 1, termine: ['t1'], auftraege: ['a1'] }, { id: 'm2', nr: 2, termine: t2, auftraege: ['a2'] }], mitteilungZaehler: 2 });
  const B1 = `Bilddokumentation_${NR}_Teststadt_2026-08-12.pdf`, B2 = `Bilddokumentation_${NR}_Teststadt_2026-08-20.pdf`, BA = `Bilddokumentation_${NR}_Teststadt_2026-08-22 - alle Termine.pdf`;
  const fo = [[B1, '2026-08-13T10:00:00'], [B2, '2026-08-21T10:00:00'], [BA, '2026-08-22T10:00:00']].map(([name, iso]) => ({ name, t: ms(iso) }));
  const doku = (d, erstellt) => ({ dateien: [d], erstellt, anlage: 'Anlage 2' });
  const fkJe = (alle) => ({ bilddoku: { ...doku(B2, '2026-08-21T10:00:00.000Z'), termin: 't2' }, bilddokus: { t1: doku(B1, '2026-08-13T10:00:00.000Z'), t2: doku(B2, '2026-08-21T10:00:00.000Z'), ...(alle ? { alle: doku(BA, '2026-08-22T10:00:00.000Z') } : {}) },
    dokuGeaendert: '2026-08-21T09:00:00.000Z', dokuGeaendertJe: { t1: '2026-08-13T09:00:00.000Z', t2: '2026-08-25T09:00:00.000Z', alle: '2026-08-22T09:00:00.000Z' } });
  const PL = (...z) => z.map(([s, iso]) => ({ name: `Probenplan ${ORDNER}${s}.pdf`, t: ms(iso) }));
  const plaene = PL([' - EG', '2026-08-13T11:00:00'], [' - EG - Termin 12.08.2026', '2026-08-22T11:00:00'], [' - EG - Termin 20.08.2026', '2026-08-22T11:00:00'],
    [' - EG - Termin 20.08.2026 - Ergebniskarte', '2026-08-22T11:00:00'], [' - EG - alle Termine', '2026-08-22T11:05:00'], [' - EG - alle Termine - Ergebniskarte', '2026-08-22T11:05:00']);
  const W = n => ({ name: n, t: ms('2026-08-22T12:00:00') });
  const lab = [{ name: 'AR-26-0001-01.pdf', t: ms('2026-08-23T10:00:00') }, { name: 'AR-26-0002-01.pdf', t: ms('2026-08-24T10:00:00') }];
  const lage = M.auftragsLage(LA.lesen(fix('labelkit-5.5.0-zwei-auftraege.json')), { ...M.ergebnisAuszug(fix('ergebnisse-2.7.0-A.json')), veraltet: false });
  const E = (d, x = {}) => ({ pj: d, fotos: fo, plaene, labor: lab, fk: fkJe(true), bk: [], ordnerName: ORDNER, projektNr: NR, plan: { name: 'x.probenplan', t: ms('2026-08-22T11:20:00'), sha: 'a'.repeat(64) }, lage,
    mitteilungen: [W('26-0999_Anlage-3_Probenahme_2026-08-13.docx'), W('26-0999_Anlage-3_Termin-20-08-2026_Probenahme_2026-08-21.docx'), W('26-0999_Anlage-3_alle-Termine_Probenahme_2026-08-22.docx'), W('26-0999_Anlage-3_Termin-31-02-2026_Probenahme_2026-08-22.docx')], ...x });
  const d2 = mit(['t2']), l2 = M.liste(d2, word, []), m1 = l2.mitteilungen[0], m2 = l2.mitteilungen[1];
  const namen = z => z.map(x => [x.dateien.map(p => p.split('/').pop()).join(' | '), x.herkunftText, x.fehlt ? x.grund : '']);

  // Prüfberichte je Auftrag: dieselbe Rechnung wie anlagenListen, für m2 nur AR-0002
  assert.deepEqual(namen(M.pruefberichteFuer(m2, l2, E(d2))), [['AR-26-0002-01.pdf', 'aus Auftrag 2', '']]);
  assert.deepEqual(namen(M.pruefberichteFuer(m1, l2, E(d2))), [['AR-26-0001-01.pdf', 'aus Auftrag 1', '']]);
  const veraltet = M.auftragsLage(LA.lesen(fix('labelkit-5.5.0-zwei-auftraege.json')), { ...M.ergebnisAuszug(fix('ergebnisse-2.7.0-A.json')), veraltet: true });
  assert.ok(M.pruefberichteFuer(m2, l2, E(d2, { lage: veraltet })).every(z => /^Auftrag unbekannt: ResultKit-Übernahme veraltet/.test(z.hinweis)), 'Lage unbekannt: Grund an jeder Zeile');
  // Bilddoku je Termin, mit Fund für BerichtKit (key, veraltet)
  let z = M.bilddokuJeMitteilung(m2, l2, E(d2), A, { fund: true });
  assert.deepEqual(namen(z), [[B2, 'aus Termin 20.08. (Nachbeprobung)', '']]);
  assert.equal(z[0].fund.veraltet, true, 'Doku Termin 2 nach dem Erstellen geändert (dokuGeaendertJe.t2)'); assert.match(z[0].fund.key, /Bilddokumentation_26\.0999_Teststadt_2026-08-20\.pdf@/);
  assert.equal(M.bilddokuJeMitteilung(m1, l2, E(d2), A, { fund: true })[0].fund.veraltet, false);
  assert.ok(!('fund' in M.bilddokuJeMitteilung(m2, l2, E(d2), A)[0]), 'ohne o.fund keine Zusatzfelder');
  // Plan und Ergebniskarte je Tag
  assert.deepEqual(namen(M.planJeMitteilung(m2, l2, E(d2), A)), [[`Probenplan ${ORDNER} - EG - Termin 20.08.2026.pdf`, 'aus Termin 20.08. (Nachbeprobung)', '']]);
  assert.deepEqual(namen(M.planJeMitteilung(m2, l2, E(d2), A, { art: 'ergebniskarte' })), [[`Probenplan ${ORDNER} - EG - Termin 20.08.2026 - Ergebniskarte.pdf`, 'aus Termin 20.08. (Nachbeprobung)', '']]);
  z = M.planJeMitteilung(m1, l2, E(d2), A, { art: 'ergebniskarte', fund: true });
  assert.deepEqual(namen(z), [['', 'aus Termin 12.08. (Erstbegehung)', 'Ergebniskarte für 12.08. fehlt']], 'nie die Ergebniskarte eines anderen Termins'); assert.equal(z[0].fund, null);
  assert.equal(M.planJeMitteilung(m1, l2, E(d2, { plaene: PL(['', '2026-08-13T11:00:00']) }), A), null, 'ohne Termin-PDF: null (wie bis 1.55)');
  console.log('OK mitteilungen 1.57: Prüfberichte je Auftrag, Bilddoku je Termin mit Fund, Plan und Ergebniskarte je Tag');

  // B10: Mitteilung über alle Tage → Bilddoku „alle Termine“ (bilddokus.alle); ohne sie je Termin; schon mit der 1. übergeben → je Termin
  const db = mit(['t1', 't2']), lb = M.liste(db, word, []), mb = lb.mitteilungen[1];
  assert.deepEqual(namen(M.bilddokuJeMitteilung(mb, lb, E(db), A)), [[BA, 'aus allen Ortsterminen (12.08. · 20.08.)', '']]);
  assert.deepEqual(namen(M.bilddokuJeMitteilung(mb, lb, E(db, { fk: fkJe(false) }), A)), [[B1, 'aus Termin 12.08. (Erstbegehung)', ''], [B2, 'aus Termin 20.08. (Nachbeprobung)', '']]);
  const aufAlle = { id: 'x1', art: 'gutachten', word: word[0].rel, erstellt: '2026-08-23T09:00:00.000Z', erledigt: false, geloescht: false, anlagen: [`Fotos/${BA}`], empfaenger: [] };
  const lf = M.liste(db, word, [aufAlle]);
  assert.deepEqual(namen(M.bilddokuJeMitteilung(lf.mitteilungen[1], lf, E(db), A)), [[B1, 'aus Termin 12.08. (Erstbegehung)', ''], [B2, 'aus Termin 20.08. (Nachbeprobung)', '']], 'Sammel-Doku schon übergeben → je Termin');
  // nur ein Tag der Mitteilung → nie „alle Termine“
  assert.deepEqual(namen(M.bilddokuJeMitteilung(m2, l2, E(d2), A)), [[B2, 'aus Termin 20.08. (Nachbeprobung)', '']]);
  // anlagenListen und Kachel: eine Zeile für beide Termine, Kachel „da“ (nicht „fehlt“)
  let L = M.anlagenListen(lb, E(db), A);
  assert.deepEqual(L.get('m2').zeilen.filter(x => x.art === 'bilddoku').map(x => [x.nr, x.termin, x.dateien.length]), [[2, 't1,t2', 1]]);
  assert.deepEqual(M.kachelTexte(mb, L.get('m2'), db).fotos, { text: 'Bilddoku für 12.08. · 20.08. da', luecke: false });
  // entfernter Termin in der Mitteilung über alle Tage: gelb wie bisher, die Sammel-Doku trotzdem
  const de2 = mit(['t1', 't2', 't9']), ld = M.liste(de2, word, []);
  assert.deepEqual(namen(M.bilddokuJeMitteilung(ld.mitteilungen[1], ld, E(de2), A)), [['', 'aus Termin t9 (entfernt)', 'Termin t9 gibt es nicht mehr'], [BA, 'aus allen Ortsterminen (12.08. · 20.08.)', '']]);
  console.log('OK mitteilungen 1.57 (B10): Bilddoku „alle Termine“ nur über alle Tage, sonst je Termin, schon übergeben → je Termin; Kachel „da“');

  // B10: Anlage Probenahme je Tag (wordJeMitteilung) – Termin-Teil, „alle-Termine“, ohne Teil = Termin 1, nie ein anderer Termin, ungültig nie
  assert.deepEqual(namen(M.wordJeMitteilung(m2, l2, E(d2), A)), [['26-0999_Anlage-3_Termin-20-08-2026_Probenahme_2026-08-21.docx', 'aus Termin 20.08. (Nachbeprobung)', '']]);
  assert.deepEqual(namen(M.wordJeMitteilung(m1, l2, E(d2), A)), [['26-0999_Anlage-3_Probenahme_2026-08-13.docx', 'aus Termin 12.08. (Erstbegehung)', '']], 'ohne Teil = Termin 1');
  assert.deepEqual(namen(M.wordJeMitteilung(mb, lb, E(db), A)), [['26-0999_Anlage-3_alle-Termine_Probenahme_2026-08-22.docx', 'aus allen Ortsterminen (12.08. · 20.08.)', '']]);
  const nurT2 = E(d2, { mitteilungen: [W('26-0999_Anlage-3_Termin-20-08-2026_Probenahme_2026-08-21.docx')] });
  assert.deepEqual(namen(M.wordJeMitteilung(m1, l2, nurT2, A)), [['', 'aus Termin 12.08. (Erstbegehung)', 'Anlage Probenahme für 12.08. fehlt']], 'nie die Anlage von Termin 2 für Termin 1');
  const mitT1 = E(d2, { mitteilungen: [W('26-0999_Anlage-3_Probenahme_2026-08-13.docx'), { ...W('26-0999_Anlage-3_Termin-12-08-2026_Probenahme_2026-08-22.docx'), t: ms('2026-08-10T00:00:00') }] });
  assert.deepEqual(namen(M.wordJeMitteilung(m1, l2, mitT1, A)), [['26-0999_Anlage-3_Termin-12-08-2026_Probenahme_2026-08-22.docx', 'aus Termin 12.08. (Erstbegehung)', '']], 'mit Teil von Termin 1 geht vor ohne Teil');
  assert.equal(M.wordJeMitteilung(m1, l2, E(d2, { mitteilungen: [W('26-0999_Anlage-3_Probenahme_2026-08-13.docx')] }), A), null, 'ohne Termin-Teil im Ordner: null (BerichtKit wie bisher)');
  z = M.wordJeMitteilung(m2, l2, E(d2), A, { fund: true });
  assert.equal(z[0].fund.termin, '2026-08-20'); assert.equal(z[0].fund.art, 'probenahme');
  // anlagenListen schlägt die Anlage Probenahme nicht vor (optional, nur in BerichtKit angehakt)
  assert.ok(![...M.anlagenListen(l2, E(d2), A).values()].some(x => x.zeilen.some(y => y.art === 'probenahme')));
  console.log('OK mitteilungen 1.57 (B10): Anlage Probenahme je Tag – Termin-Teil, alle-Termine, ohne Teil = Termin 1, nie ein anderer Termin');

  // Codex #97 / Review K10: o.immer (BerichtKit) auch ohne Datei mit Termin im Namen – ohne Zusatz = Termin 1, sonst „fehlt“; ohne o.immer wie 1.56.0
  const alt = PL([' - EG', '2026-08-13T11:00:00']);
  assert.equal(M.planJeMitteilung(m2, l2, E(d2, { plaene: alt }), A, { fund: true }), null, 'ohne o.immer: null wie bis 1.56.0');
  assert.deepEqual(namen(M.planJeMitteilung(m2, l2, E(d2, { plaene: alt }), A, { fund: true, immer: true })), [['', 'aus Termin 20.08. (Nachbeprobung)', 'Plan für 20.08. fehlt']]);
  assert.deepEqual(namen(M.planJeMitteilung(m1, l2, E(d2, { plaene: alt }), A, { fund: true, immer: true })).map(x => x[0]), [`Probenplan ${ORDNER} - EG.pdf`]);
  const nurAlt = [W('26-0999_Anlage-3_Probenahme_2026-08-13.docx')];
  assert.equal(M.wordJeMitteilung(m2, l2, E(d2, { mitteilungen: nurAlt }), A, { fund: true }), null);
  assert.equal(M.wordJeMitteilung(m2, l2, E(d2, { mitteilungen: nurAlt }), A, { fund: true, immer: true })[0].fehlt, true);
  // Bilddoku nach dem Datum im Namen: fehlender Teil erkannt; vermerkte Bilddoku mit Fotos (o15), wenn bekannt
  const teil = [{ name: B2.replace('.pdf', '_Teil_1_von_2.pdf'), t: ms('2026-08-21T10:00:00') }];
  const zt = M.bilddokuJeMitteilung(m2, l2, E(d2, { fotos: teil, fk: null }), A, { fund: true });
  assert.equal(zt[0].fund.unvollstaendig, true); assert.equal(zt[0].veraltet, null);
  const fkB = fkJe(false); fkB.bilddokus.t1.bestand = ['P1_EG_Wand.jpg'];
  assert.equal(M.bilddokuJeMitteilung(m1, l2, E(d2, { fk: fkB, bilder: [{ name: 'P1_EG_Wand.jpg' }, { name: 'P2_EG_Decke.jpg' }] }), A, { fund: true })[0].fund.veraltet, true);
  assert.equal(M.bilddokuJeMitteilung(m1, l2, E(d2, { fk: fkB }), A, { fund: true })[0].fund.veraltet, false, 'ohne Fotos wie bisher');
  console.log('OK mitteilungen 1.57 (Codex #97): o.immer je Tag, Bilddoku-Teile nach dem Namen, Fotos in der Prüfung der vermerkten Bilddoku');
}
