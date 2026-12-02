// Übung „Lernen durch Machen“ (uebung.js) – reine Rechnung: Runde, Projektdaten, LabelKit-Vorlage, Löschregel, Erkennung.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const U = require('../uebung.js');
const root = path.join(__dirname, '..');

// ---- Name und Nummer der Runde ----
assert.equal(U.personOrdner('Ric'), 'Übung Ric');
assert.equal(U.personOrdner('Dr. Ka'), 'Übung Dr. Ka');
assert.throws(() => U.personOrdner(''), /Ich bin/);
assert.throws(() => U.personOrdner('Dr.'), /Ordnernamen/);
assert.equal(U.rundenName(1, 'Ric'), '26.9901 ÜBUNG Musterstraße Musterstadt Ric');
assert.equal(U.rundenName(42, 'Dr. Ka'), '26.9942 ÜBUNG Musterstraße Musterstadt Dr. Ka');
assert.throws(() => U.rundenName(0, 'Ric')); assert.throws(() => U.rundenName(100, 'Ric'));
assert.ok(U.RUNDE_RE.test(U.rundenName(7, 'Luc')));
// leer → 01; höchste + 1; Lücken werden nicht wieder belegt; Zähler aus dem Browser zählt mit (nach dem Zurücksetzen ist der Ordner leer)
assert.deepEqual(U.naechsteNummer([], 0), { voll: false, nn: 1 });
assert.deepEqual(U.naechsteNummer(['26.9901 ÜBUNG Musterstraße Musterstadt Ric', '26.9903 ÜBUNG Musterstraße Musterstadt Ric', '_Spektron-Mitarbeiter.json'], 0), { voll: false, nn: 4 });
assert.deepEqual(U.naechsteNummer([], 3), { voll: false, nn: 4 }, 'Ordner leer nach dem Zurücksetzen: neue Nummer');
assert.deepEqual(U.naechsteNummer(['26.9902 ÜBUNG Musterstraße Musterstadt Ric'], 5), { voll: false, nn: 6 });
assert.deepEqual(U.naechsteNummer(['26.9905 halb angelegt'], 0), { voll: false, nn: 6 }, 'jede belegte Nummer zählt, auch ohne „ÜBUNG“');
assert.deepEqual(U.naechsteNummer(['26.9999 ÜBUNG Musterstraße Musterstadt Ric'], 0), { voll: true, nn: null });
assert.deepEqual(U.naechsteNummer([], 99), { voll: true, nn: null });
assert.deepEqual(U.naechsteNummer([], 'unsinn'), { voll: false, nn: 1 });

// ---- Projektdaten (Plan Abschnitt 4) ----
const heute = new Date(2026, 11, 2, 10, 0);   // 02.12.2026
const pj = U.projektdaten(3, heute, 'Rita Beispiel');
const PFLICHT = ['objekt', 'nutzung', 'auftraggeber', 'schadendatum', 'ortstermin', 'sachverstaendiger'];   // = PJ_PFLICHT der Projektzentrale
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.deepEqual(JSON.parse(html.match(/const PJ_PFLICHT = (\[[^\]]*\])/)[1].replace(/'/g, '"')), PFLICHT, 'Pflichtangaben wie in der Projektzentrale');
for (const k of PFLICHT) assert.ok(String(pj[k] || '').trim(), 'Pflichtangabe ' + k);
assert.equal(pj.uebung, true);
for (const k of ['objekt', 'auftraggeber', 'versicherer', 'versicherungsnehmer', 'schadennummer']) assert.match(pj[k], /^ÜBUNG/, k + ' beginnt mit ÜBUNG');
assert.equal(pj.schadennummer, 'ÜBUNG-0003');
assert.equal(pj.schadendatum, '2026-11-24'); assert.equal(pj.auftragsdatum, '2026-11-25'); assert.equal(pj.ortstermin, '2026-11-27');
assert.equal(U.projektdaten(1, new Date(2027, 0, 3), 'X').schadendatum, '2026-12-26', 'über den Jahreswechsel');
assert.equal(pj.sachverstaendiger, 'Rita Beispiel'); assert.equal(pj.nutzung, 'Wohnen'); assert.equal(pj.brandgut, 'Küche/Lebensmittel');
// nur bekannte Felder der Projektzentrale (PJ_FIELDS) plus „uebung“
const felder = [...html.matchAll(/^\s*\['(\w+)',\s+'[^']*',\s+'(?:text|select|date|area)'/gm)].map(m => m[1]);
for (const k of Object.keys(pj)) assert.ok(felder.includes(k) || k === 'uebung', 'unbekanntes Feld ' + k);

// ---- LabelKit-Vorlage: von LabelKit selbst geschrieben, nur Nummer, Datum und gespeichertAm ersetzt ----
const vorlage = JSON.parse(fs.readFileSync(path.join(root, 'uebung-labelkit-vorlage.json'), 'utf8'));
assert.match(vorlage.version, /^5\.6\.\d+$/, 'LabelKit-Fassung der Vorlage');
assert.equal(vorlage.projekt.nr, U.VORLAGE_NR);
assert.ok(!JSON.stringify(vorlage).includes('nrFest'), 'Probennummern in der Vorlage nicht fest');
assert.deepEqual(vorlage.proben.map(p => [p.z2, p.z3, p.z4, p.matrix, p.cm2]), [
  ['EG Küche Brandraum Decke', 'verrußt', 'Untersicht', 'Wischprobe', '600'], ['EG Küche Brandraum Wand B', 'verrußt', 'Ansicht', 'Wischprobe', '600'],
  ['EG Gäste-WC Referenz unbelastet Wand B', 'mit Staub', 'Ansicht', 'Wischprobe', '600']]);
assert.deepEqual(vorlage.asbestProben.map(p => [p.z2, p.z3]), [['EG Küche Brandraum Wand A', 'Fliesenkleber']]);
for (const p of vorlage.asbestProben) for (const k of ['datum', 'z1', 'z2', 'matrix']) assert.ok(String(p[k] || '').trim(), 'Asbest-Pflichtfeld in LabelKit (Ampel): ' + k);
const lk = U.labelkitDaten(vorlage, '26.9907', '2026-11-27', new Date('2026-12-02T09:00:00Z'));
assert.equal(lk.projekt.nr, '26.9907'); assert.equal(lk.gespeichertAm, '2026-12-02T09:00:00.000Z');
// 1.63 (Z-T10): Probenahmedatum JJJJ-MM-TT wie LabelKits eigene neue Proben; Brandgeruch-Datum bleibt TT.MM.JJJJ (so schreibt LabelKit es)
const alleProben = ['proben', 'chloridProben', 'asbestProben', 'sonstigeProben', 'pn98Proben'].flatMap(k => lk[k] || []);
assert.ok(alleProben.length >= 4);
for (const p of [...lk.proben, ...lk.asbestProben]){ assert.equal(p.z1, '26.9907'); assert.equal(p.datum, '2026-11-27'); }
for (const p of alleProben) if (p.datum) assert.match(p.datum, /^\d{4}-\d{2}-\d{2}$/, 'jedes Probenahmedatum JJJJ-MM-TT');
if (lk.brandgeruchProben.length) assert.equal(lk.brandgeruchDatum, '27.11.2026');
assert.doesNotMatch(JSON.stringify(lk), /25\.11\.2026/, 'kein Vorlagen-Datum übrig');
// Gegenprobe: zurückgesetzt ist es wieder genau die Vorlage – sonst wurde nichts geändert
const zurueck = JSON.parse(JSON.stringify(lk).replaceAll('26.9907', U.VORLAGE_NR).replaceAll('2026-11-27', U.VORLAGE_DATUM).replaceAll('27.11.2026', U.VORLAGE_DATUM));
zurueck.gespeichertAm = vorlage.gespeichertAm;
assert.deepEqual(zurueck, vorlage);
assert.equal(vorlage.projekt.nr, U.VORLAGE_NR, 'Vorlage selbst unverändert');
assert.equal(U.labelkitDatei('26.9907'), '26.9907_Daten.json');

// ---- 1.63: Fotos für Termin 2 (Z-T4) ----
const ot = (...l) => ({ ortstermin: '2026-11-27', weitereOrtstermine: l });
assert.equal(U.termin2({ ortstermin: '2026-11-27' }), null, 'ein Termin: kein Termin 2');
assert.equal(U.termin2(null), null);
assert.equal(U.termin2(ot({ id: 't2', datum: '' })), null, 'ohne Datum');
assert.equal(U.termin2(ot({ id: 't2', datum: '2026-02-30' })), null, 'kein gültiges Datum');
assert.equal(U.termin2(ot({ id: 't2', datum: '02.12.2026' })), null, 'nur JJJJ-MM-TT');
assert.equal(U.termin2(ot({ id: 'x', datum: '2026-12-02' })), null, 'ohne gültige Kennung');
assert.deepEqual(U.termin2(ot({ id: 't2', datum: '2026-12-02', bezeichnung: ' Freimessung ', wer: 'Ric' })), { id: 't2', datum: '2026-12-02', bezeichnung: 'Freimessung' });
assert.equal(U.termin2(ot({ id: 't3', datum: '2026-12-05' }, { id: 't4', datum: '2026-12-09' })).datum, '2026-12-05', 'erster weiterer Termin (t2 entfernt → t3 ist Termin 2)');
const t2 = U.fotosTermin2({ id: 't2', datum: '2026-12-02' }, 'Ric');
assert.equal(t2.ordner, 'fotos Ric 02.12', 'Ordner mit Kürzel und TT.MM (FotoKit: „Datum im Ordnernamen“)');
assert.deepEqual(t2.fotos.map(x => x.datei), ['IMG_20261202_2000.jpg', 'IMG_20261202_2001.jpg', 'IMG_20261202_2002.jpg', 'IMG_20261202_2003.jpg']);
assert.deepEqual(t2.fotos.map(x => x.motiv), ['Küche nach der Sanierung', 'Küche Decke gereinigt', 'Küche Wand B gereinigt', 'Flur Wand A gereinigt']);
assert.ok(!t2.fotos.some(x => U.fotos('2026-11-27').some(y => y.datei === x.datei)), 'keine Namensgleichheit mit den Kernweg-Fotos');
assert.equal(U.fotosTermin2({ datum: '2027-01-05' }, 'Dr. Ka').ordner, 'fotos Dr. Ka 05.01');
assert.ok(!/^[_.]/.test(t2.ordner), 'FotoKit liest den Ordner (kein „_“/„.“ vorn)');
assert.throws(() => U.fotosTermin2({ datum: '' }, 'Ric'), /gültiges Datum/);
assert.throws(() => U.fotosTermin2(null, 'Ric'));
assert.throws(() => U.fotosTermin2({ datum: '2026-12-02' }, ''), /Ich bin/);
assert.throws(() => U.fotosTermin2({ datum: '2026-12-02' }, 'a/b'), /Ordnernamen/);

// ---- Fotos und Grundriss ----
const f = U.fotos('2026-11-27');
assert.equal(f.length, 8);
assert.deepEqual(f.map(x => x.datei), [0, 1, 2, 3, 4, 5, 6, 7].map(i => `IMG_20261127_${1000 + i}.jpg`));
assert.equal(new Set(f.map(x => x.motiv)).size, 8);
const svg = U.grundrissSvg();
for (const r of ['Küche', 'Flur', 'Wohnzimmer', 'Gäste-WC', 'ÜBUNG – erfundener Grundriss EG, Musterstraße 12']) assert.ok(svg.includes(r), r);
assert.match(svg, /^<\?xml[^>]*>\n<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);

// ---- Löschregel ----
const ok = (pfad, pj, kuerzel = 'Ric', art = 'directory') => U.loeschbar({ pfad, pj, kuerzel, art });
const RUNDE = '26.9902 ÜBUNG Musterstraße Musterstadt Ric';
assert.deepEqual(ok(['_Spektron-Uebung', 'Übung Ric', RUNDE], { uebung: true }), { ok: true, grund: '' });
// Gegenfälle – nichts davon wird gelöscht
assert.equal(ok(['26.0612 Teststraße Köln Ric'], { uebung: true }).ok, false, 'echter Projektordner im Archiv');
assert.equal(ok([RUNDE], { uebung: true }).ok, false, 'Runde direkt im echten Archiv');
assert.equal(ok(['_Spektron-Uebung', 'Übung Luc', '26.9902 ÜBUNG Musterstraße Musterstadt Luc'], { uebung: true }).ok, false, 'Übungsordner eines anderen Kürzels');
assert.equal(ok(['_Spektron-Uebung', 'Übung Ric', RUNDE], {}).ok, false, 'Name passt, aber ohne uebung');
assert.equal(ok(['_Spektron-Uebung', 'Übung Ric', RUNDE], { uebung: 'true' }).ok, false, 'uebung nicht genau true');
assert.equal(ok(['_Spektron-Uebung', 'Übung Ric', RUNDE], null).ok, false, 'Projektdaten nicht lesbar');
assert.equal(ok(['_Spektron-Uebung', 'Übung Ric', '26.0612 Teststraße Köln Ric'], { uebung: true }).ok, false, 'uebung: true, aber falscher Name');
assert.equal(ok(['_Spektron-Uebung', 'Übung Ric', '26.9902 Musterstraße Ric'], { uebung: true }).ok, false, 'ohne ÜBUNG im Namen');
assert.equal(ok(['_Spektron-Uebung', 'Übung Ric', 'unter', RUNDE], { uebung: true }).ok, false, 'tiefer verschachtelt');
assert.equal(ok(['anderer Ordner', 'Übung Ric', RUNDE], { uebung: true }).ok, false, 'Ordner außerhalb von _Spektron-Uebung');
assert.equal(ok(['_Spektron-Uebung', 'Übung Ric', RUNDE], { uebung: true }, 'Ric', 'file').ok, false, 'Datei statt Ordner');
assert.equal(ok(['_Spektron-Uebung', 'Übung Ric', RUNDE], { uebung: true }, '').ok, false, 'ohne Kürzel');
assert.equal(ok(['_Spektron-Uebung', 'Übung Ric', RUNDE], { uebung: true }, 'Luc').ok, false, 'fremdes Kürzel am Rechner');
assert.equal(ok(['_Spektron-Uebung', 'Übung Ric'.normalize('NFD'), RUNDE.normalize('NFD')], { uebung: true }).ok, true, 'Umlaute in anderer Unicode-Form');

// ---- Erkennung: liegt der Griff im Übungsordner? ----
assert.deepEqual(U.erkennen({ pfad: ['_Spektron-Uebung', 'Übung Ric'] }), { kuerzel: 'Ric', sicher: true });
assert.deepEqual(U.erkennen({ pfad: ['_Spektron-Uebung', 'Übung Dr. Ka'] }), { kuerzel: 'Dr. Ka', sicher: true });
assert.equal(U.erkennen({ pfad: [] }), null, 'echter Archivordner');
assert.equal(U.erkennen({ pfad: null, name: 'Mosaik Archivordner', kinder: ['26.0612 Köln Ric'] }), null);
assert.equal(U.erkennen({ pfad: ['_Spektron-Uebung'] }), null);
assert.equal(U.erkennen({ pfad: ['Projekte', 'Übung Ric'] }), null);
assert.equal(U.erkennen({ pfad: ['_Spektron-Uebung', 'Übung Ric', RUNDE] }), null, 'ein Projekt der Übung als Archiv gewählt');
assert.deepEqual(U.erkennen({ pfad: null, name: 'Übung Ric', kinder: [RUNDE] }), { kuerzel: 'Ric', sicher: false }, 'ohne echten Griff nur vermutet');
assert.equal(U.erkennen({ pfad: null, name: 'Übung Ric', kinder: ['26.0612 Köln Ric'] }), null);
assert.equal(U.erkennen({ pfad: undefined, name: 'Übungen', kinder: [RUNDE] }), null);

// ---- „zuletzt“ ohne Übungsprojekte ----
assert.deepEqual(U.zuletztOhne([RUNDE, '26.0612 Teststraße Köln Ric', '26.9901 ÜBUNG Musterstraße Musterstadt Ric', 'X'], ['X']), ['26.0612 Teststraße Köln Ric']);
assert.equal(U.zuletztOhne(undefined, []), undefined);

// ---- 1.62: Kopien (B-T2) ----
assert.deepEqual(U.KOPIEN, ['_Spektron-Mitarbeiter.json', '_Spektron-Skalen.json', '_Spektron-BerichtKit.json', '_AufwandKit-Einstellungen.json'], 'Kopierliste mit den BelegKit-Einstellungen');
for (const n of ['_Spektron-Unterschriften', '_TeamKit', '_LagerKit', '_LexiKit']) assert.ok(!U.KOPIEN.some(k => k.startsWith(n)), 'nicht kopiert: ' + n);
const AWK = path.join(root, '..', 'aufwandkit', 'index.html');
if (fs.existsSync(AWK)) assert.equal(fs.readFileSync(AWK, 'utf8').match(/const EINST_DATEI = '([^']+)'/)[1], U.KOPIEN[3], 'Dateiname wie BelegKit (EINST_DATEI)');

// ---- 1.62: Zeitdatei des erfundenen Probenehmers „MUSTER“ (B-T3) ----
assert.equal(U.MUSTER_KUERZEL, 'MUSTER'); assert.equal(U.MUSTER_DATEI, 'Aufwand_MUSTER.json');
const mz = U.musterZeiten('26.9907', '2026-11-27');
assert.deepEqual(mz, { format: 'aufwandkit-zeiten', version: 1, projekt: '26.9907', kuerzel: 'MUSTER', eintraege: [{ id: 'uebung-pn-1', datum: '2026-11-27', art: 'ort', rolle: 'Probenehmer',
  stunden: '5', km: '', spesen: '1', hotelAnzahl: '', hotelBetrag: '', notiz: 'ÜBUNG – vorbereitet (erfundener Probenehmer)' }] });
assert.equal(U.musterZeitenText('26.9907', '2026-11-27'), JSON.stringify(mz, null, 2) + '\n', 'geschrieben wie BelegKit');
// Dateiname = Kürzel, wie BelegKit die Kollegen-Dateien erkennt (index.html ladeAlles: /^Aufwand_([A-Za-zÄÖÜäöü]{1,6})\.json$/)
assert.equal(/^Aufwand_([A-Za-zÄÖÜäöü]{1,6})\.json$/.exec(U.MUSTER_DATEI)[1].toUpperCase(), mz.kuerzel);
// Datum = Ortstermin der Runde (Projektdaten), Projekt = Rundennummer
const pj9 = U.projektdaten(9, heute, 'Rita Beispiel');
assert.equal(U.musterZeiten(U.nummer(9), pj9.ortstermin).eintraege[0].datum, pj9.ortstermin);
assert.equal(U.musterZeiten(U.nummer(9), pj9.ortstermin).projekt, '26.9909');
assert.throws(() => U.musterZeiten('26.0612', '2026-11-27'), /Übungsrunde/, 'nie für ein echtes Projekt');
assert.throws(() => U.musterZeiten('26.9907', ''), /Ortstermin/);
// gegen BelegKits eigene Prüfregel (time-store.js aus ../aufwandkit), wenn das Repo daneben liegt
const TS = path.join(root, '..', 'aufwandkit', 'time-store.js');
if (fs.existsSync(TS)){
  const TimeStore = require(TS);
  const bytes = new TextEncoder().encode(U.musterZeitenText('26.9907', '2026-11-27'));
  assert.deepEqual(TimeStore.parse({ exists: true, bytes }, { projekt: '26.9907', kuerzel: 'MUSTER' }), mz, 'BelegKit liest die Datei');
  assert.throws(() => TimeStore.parse({ exists: true, bytes }, { projekt: '26.9908', kuerzel: 'MUSTER' }), /Projektnummer/, 'Gegenprobe: andere Runde');
  assert.throws(() => TimeStore.parse({ exists: true, bytes }, { projekt: '26.9907', kuerzel: 'RIC' }), /Mitarbeiterkürzel/, 'Gegenprobe: anderes Kürzel');
}else{ if (process.env.AUFWANDKIT_PFLICHT) throw Error('BelegKit fehlt neben der Projektzentrale (../aufwandkit)'); console.log('(BelegKit nicht daneben – Prüfung gegen time-store.js übersprungen)'); }

// ---- 1.62: Kürzel-Schutz ----
const ma = (...p) => ({ format: 'spektron-mitarbeiter', version: 1, personen: p });
assert.equal(U.musterErlaubt(null), true, 'keine Mitarbeiterliste');
// Liste da, aber nicht im Format der Projektzentrale (maLesen: „unbekanntes Format“) → nicht prüfbar → keine Datei (Codex)
assert.equal(U.musterErlaubt({}), false, 'ohne format/personen');
assert.equal(U.musterErlaubt({ format: 'spektron-mitarbeiter', version: 1 }), false, 'ohne personen');
assert.equal(U.musterErlaubt({ format: 'spektron-mitarbeiter', version: 1, personen: {} }), false, 'personen kein Array');
assert.equal(U.musterErlaubt({ format: 'etwas-anderes', personen: [] }), false, 'falsches Format');
assert.equal(U.musterErlaubt([]), false, 'Array statt Objekt');
assert.equal(U.musterErlaubt('x'), false);
assert.equal(U.musterErlaubt(ma()), true, 'leere, gültige Liste');
assert.equal(U.musterErlaubt(ma({ ordnerKuerzel: 'Ric', appKuerzel: 'RIC', name: 'Rita' }, { ordnerKuerzel: 'Luc', appKuerzel: '', name: 'Lukas' })), true);
assert.equal(U.musterErlaubt(ma({ ordnerKuerzel: 'Mus', appKuerzel: 'Muster', name: 'M' })), false, 'App-Kürzel „Muster“');
assert.equal(U.musterErlaubt(ma({ ordnerKuerzel: 'Mus', appKuerzel: ' MUSTER ', name: 'M' })), false, 'mit Leerzeichen');
assert.equal(U.musterErlaubt(ma({ ordnerKuerzel: 'Mus', appKuerzel: 'muster', name: 'M', aktiv: false })), false, 'auch inaktiv');
assert.equal(U.musterErlaubt(ma({ ordnerKuerzel: 'Muster', appKuerzel: '', name: 'M' })), false, 'ohne App-Kürzel: Ordnerkürzel zählt');
assert.equal(U.musterErlaubt(ma({ ordnerKuerzel: 'Muster', appKuerzel: 'MU', name: 'M' })), true, 'App-Kürzel gesetzt und anders');
assert.equal(U.musterErlaubt(ma({ ordnerKuerzel: 'Ric', appKuerzel: 'MUSTERX', name: 'M' })), true);
// „Ihr Kürzel“ in BelegKit/LabelKit (localStorage) – von Hand getippt
assert.equal(U.musterErlaubt(null, ['muster', '']), false, 'mosaik-kuerzel „muster“');
assert.equal(U.musterErlaubt(null, [null, ' MUSTER']), false, 'aufwandkit-kuerzel „MUSTER“');
assert.equal(U.musterErlaubt(null, ['RIC', null]), true);

console.log('Übung: Runde, Projektdaten, LabelKit-Vorlage (Datum JJJJ-MM-TT), Fotos für Termin 2, Fotos, Grundriss, Löschregel (13 Gegenfälle), Erkennung, Kopien, Probenehmer MUSTER' + (fs.existsSync(TS) ? ' (gegen BelegKits time-store.js)' : '') + ', Kürzel-Schutz – OK');
