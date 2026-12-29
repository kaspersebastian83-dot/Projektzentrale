// Stufen eines Projekts und „Jetzt dran“ (stufen.js) – reine Rechnung, synthetische Fakten.
const assert = require('node:assert/strict');
const S = require('../stufen.js');
const zust = r => Object.fromEntries(r.stufen.map(s => [s.key, s.zustand]));

// leerer Ordner: Projekt anlegen
let r = S.berechnen({});
assert.equal(r.jetzt.aktion, 'az'); assert.equal(r.gruppe, 'dich'); assert.equal(r.aktuell, 'ortstermin');
assert.deepEqual(zust(r), { projekt: 'dran', ortstermin: 'dran', labor: 'offen', gutachten: 'offen', buero: 'offen', abrechnung: 'offen' });

// Projektdaten da, Proben erfasst, beim Labor: läuft; inzwischen Probenplan
const basis = { pj: true, pflichtFehlt: 0, proben: true, laborauftrag: '2026-01-05', fotos: { bilder: 38, begonnen: true } };
r = S.berechnen(basis);
assert.equal(r.aktuell, 'labor'); assert.equal(r.gruppe, 'laeuft'); assert.equal(r.kurz, 'Beim Labor');
assert.equal(r.jetzt.aktion, 'plan'); assert.ok(r.jetzt.wartet);
assert.match(r.stufen[1].text, /Laborauftrag 05\.01\. · Fotos in Bearbeitung/);

// Prüfberichte eingegangen: dran
r = S.berechnen({ ...basis, berichte: 2 });
assert.equal(r.gruppe, 'dich'); assert.equal(r.jetzt.aktion, 'ergebnis'); assert.equal(r.kurz, 'Labor · Ergebnisse da');
assert.match(r.stufen[2].text, /2 Prüfberichte eingegangen/);
// übernommen, aber seither neue Dateien
assert.equal(S.berechnen({ ...basis, berichte: 3, ergebnisse: { vollstaendig: true, veraltet: true } }).jetzt.aktion, 'ergebnis');
// Zwischenstand, Labor hat noch offen: wartet
assert.equal(S.berechnen({ ...basis, berichte: 1, ergebnisse: { vollstaendig: false, offen: 2 } }).gruppe, 'laeuft');

// Ergebnisse vollständig: Gutachten dran; Pflichtangaben fehlen nur als Hinweis
const labFertig = { ...basis, berichte: 2, ergebnisse: { vollstaendig: true }, plan: true };
r = S.berechnen({ ...labFertig, pflichtFehlt: 2 });
assert.equal(r.aktuell, 'gutachten'); assert.equal(zust(r).projekt, 'hinweis'); assert.equal(r.jetzt.titel, 'Gutachten schreiben');

// beim Büro: läuft; Rückfrage: dran, geht vor
r = S.berechnen({ ...labFertig, uebergabe: '2026-02-01', buero: { offen: true, offenText: 'Gegenlesen · PDF' } });
assert.equal(r.aktuell, 'buero'); assert.equal(r.gruppe, 'laeuft'); assert.equal(zust(r).gutachten, 'fertig'); assert.match(r.stufen[4].text, /Gegenlesen · PDF/);
r = S.berechnen({ ...labFertig, uebergabe: '2026-02-01', buero: { offen: true, frage: true } });
assert.equal(r.jetzt.aktion, 'frage'); assert.equal(r.gruppe, 'dich'); assert.equal(r.kurz, 'Rückfrage vom Büro');

// versandt, Abrechnung vor dem Versand gespeichert: Abrechnung dran; danach gespeichert: fertig
r = S.berechnen({ ...labFertig, uebergabe: '2026-02-01', versand: '2026-02-10', buero: { erledigt: true }, abrechnung: '2026-01-20' });
assert.equal(r.aktuell, 'abrechnung'); assert.equal(r.jetzt.aktion, 'beleg'); assert.match(r.stufen[5].text, /nach dem Versand abschließen/);
r = S.berechnen({ ...labFertig, uebergabe: '2026-02-01', versand: '2026-02-10', buero: { erledigt: true }, abrechnung: '2026-02-12' });
assert.equal(r.aktuell, null); assert.equal(r.gruppe, 'fertig'); assert.equal(r.jetzt.aktion, null);

// frühere Versandangabe ohne BüroKit zählt als Versand
assert.equal(S.berechnen({ ...labFertig, versand: '2025-11-02', abrechnung: '2025-11-03' }).gruppe, 'fertig');
console.log('OK stufen: sechs Stufen, Jetzt dran, Gruppen (dich/läuft/fertig), Rückfrage zuerst, Abrechnung nach dem Versand');
// Spätere Stufe erreicht: frühere ohne Spur gelten als übersprungen (Gutachten beim Büro ohne Prüfberichte im Ordner)
r = S.berechnen({ pj: true, proben: true, buero: { offen: true } });
assert.equal(r.aktuell, 'buero'); assert.equal(zust(r).labor, 'uebersprungen'); assert.equal(r.gruppe, 'laeuft'); assert.equal(r.kurz, 'Beim Büro');
// versandt und abgerechnet, aber ohne Probendaten und Prüfberichte (Projekt vor den Apps): fertig
r = S.berechnen({ pj: true, versand: '2026-10-20', abrechnung: '2026-10-22' });
assert.equal(r.gruppe, 'fertig'); assert.deepEqual([zust(r).ortstermin, zust(r).labor], ['uebersprungen', 'uebersprungen']);
// eingegangene Prüfberichte bleiben dran, auch wenn das Gutachten schon beim Büro ist
r = S.berechnen({ pj: true, proben: true, berichte: 2, buero: { offen: true } });
assert.equal(zust(r).labor, 'dran');
console.log('OK stufen: übersprungene Stufen');
// offenes Gutachten beim Büro geht vor eine ältere Versandangabe
r = S.berechnen({ pj: true, versand: '2026-10-20', abrechnung: '2026-10-22', buero: { offen: true, offenText: 'PDF' } });
assert.equal(r.aktuell, 'buero'); assert.equal(r.gruppe, 'laeuft');
console.log('OK stufen: offenes Gutachten vor älterem Versand');
// Prüfberichte ohne Probendaten (Proben anders erfasst): Ortstermin übersprungen, Labor dran
r = S.berechnen({ pj: false, berichte: 2 });
assert.equal(zust(r).ortstermin, 'uebersprungen'); assert.equal(r.jetzt.aktion, 'ergebnis');
console.log('OK stufen: Prüfberichte ohne Probendaten');
// Büroaufgaben nicht vollständig lesbar: kein „abgeschlossen“ aus Teildaten
r = S.berechnen({ pj: true, proben: true, versand: '2026-10-01', abrechnung: '2026-10-05', buero: { unklar: true } });
assert.equal(r.gruppe, 'dich'); assert.equal(r.kurz, 'Büro-Stand unklar'); assert.equal(r.jetzt.aktion, 'buerokit');
// Laborübergabe ohne Probendaten: beim Labor
r = S.berechnen({ pj: true, laborauftrag: '2026-10-08' });
assert.equal(r.gruppe, 'laeuft'); assert.equal(r.kurz, 'Beim Labor');
console.log('OK stufen: Büro-Stand unklar, Laborübergabe ohne Probendaten');
// Gutachten ans Büro, obwohl das Labor nur einen Zwischenstand hat: Stufe Labor nicht „keine Prüfberichte“, sondern ihr Stand
r = S.berechnen({ pj: true, proben: true, berichte: 2, ergebnisse: { vollstaendig: false, offen: 1 }, plan: true, uebergabe: '2026-10-27', buero: { offen: true, offenText: 'PDF · Versand' } });
assert.deepEqual(r.stufen.find(s => s.key === 'labor'), { key: 'labor', name: 'Labor', app: 'ResultKit', zustand: 'uebersprungen', text: 'Zwischenstand übernommen · 1 offen beim Labor – nicht abgeschlossen' });
assert.equal(r.aktuell, 'buero'); assert.equal(r.kurz, 'Beim Büro');
// ohne Prüfberichte bleibt es „übersprungen“ wie bisher
r = S.berechnen({ pj: true, proben: true, plan: true, uebergabe: '2026-10-27', buero: { offen: true } });
assert.equal(r.stufen.find(s => s.key === 'labor').text, 'Keine Prüfberichte im Ordner – übersprungen');
console.log('OK stufen: Labor-Zwischenstand bleibt sichtbar, wenn das Gutachten schon beim Büro ist');
// Rechnung über BüroKit (ab 1.1): Stand vor dem Versand genügt – das Büro rechnet danach ab
r = S.berechnen({ ...labFertig, uebergabe: '2026-10-28', versand: '2026-10-29', buero: { erledigt: true, rechnungOffen: true }, abrechnung: '2026-10-27' });
assert.equal(r.aktuell, 'abrechnung'); assert.equal(r.stufen[5].zustand, 'wartet'); assert.equal(r.gruppe, 'laeuft');
assert.equal(r.jetzt.aktion, 'buerokit'); assert.equal(r.kurz, 'Versandt · Rechnung beim Büro');
// … ohne Stand ist der Sachverständige dran
r = S.berechnen({ ...labFertig, uebergabe: '2026-10-28', versand: '2026-10-29', buero: { erledigt: true, rechnungOffen: true } });
assert.equal(r.stufen[5].zustand, 'dran'); assert.equal(r.jetzt.aktion, 'beleg'); assert.equal(r.gruppe, 'dich');
// Büro hat „Rechnung“ abgehakt → fertig, auch wenn der Stand vor dem Versand lag
r = S.berechnen({ ...labFertig, uebergabe: '2026-10-28', versand: '2026-10-29', buero: { erledigt: true, rechnung: '2026-10-30', rechnungVon: 'Nad' }, abrechnung: '2026-10-27' });
assert.equal(r.aktuell, null); assert.equal(r.gruppe, 'fertig'); assert.equal(r.stufen[5].text, 'Abgerechnet 30.10. (Nad)');
console.log('OK stufen: Rechnung beim Büro (BüroKit) – wartet, fehlender Stand ist dran, Haken „Rechnung“ schließt ab');
// Mitteilung erstellt (BerichtKit), noch nicht beim Büro: Stufe 4 „Mitteilung vom … erstellt – ans Büro übergeben“
const mt = { datei: '1._Mitteilung_26.0600.docx', datum: '2026-10-30' };
r = S.berechnen({ ...labFertig, mitteilung: mt });
assert.deepEqual(r.stufen[3], { key: 'gutachten', name: 'Gutachten', app: 'PlanKit · BerichtKit · Anlage', zustand: 'dran', text: 'Mitteilung vom 30.10. erstellt – ans Büro übergeben', aktion: 'uebergeben' });
assert.equal(r.aktuell, 'gutachten'); assert.equal(r.gruppe, 'dich'); assert.equal(r.kurz, 'Mitteilung ans Büro übergeben');
assert.deepEqual([r.jetzt.titel, r.jetzt.aktion, r.jetzt.knopf], ['Gutachten ans Büro übergeben', 'uebergeben', 'Ans Büro übergeben']);
// Labor noch beim Zwischenstand, vorläufige Mitteilung schon da: Übergeben ist dran, Labor bleibt sichtbar „nicht abgeschlossen“
r = S.berechnen({ ...basis, berichte: 1, ergebnisse: { vollstaendig: false, offen: 2 }, mitteilung: mt });
assert.equal(r.aktuell, 'gutachten'); assert.equal(r.jetzt.aktion, 'uebergeben'); assert.match(r.stufen[2].text, /– nicht abgeschlossen$/);
// … neue Prüfberichte seit der Übernahme gehen vor (sie könnten die Mitteilung ändern); Stufe 4 sagt trotzdem, was ansteht
r = S.berechnen({ ...labFertig, ergebnisse: { vollstaendig: true, veraltet: true }, mitteilung: mt });
assert.equal(r.aktuell, 'labor'); assert.equal(r.stufen[3].text, 'Mitteilung vom 30.10. erstellt – ans Büro übergeben'); assert.equal(r.stufen[3].zustand, 'offen');
// übergeben: Büroaufgabe nennt die Datei (auch wenn das Büro sie später bearbeitet hat) …
r = S.berechnen({ ...labFertig, mitteilung: { ...mt, datum: '2026-11-03' }, uebergabe: '2026-10-30', buero: { offen: true, woerter: ['Mitteilungen/1._Mitteilung_26.0600.docx'], zuletzt: '2026-10-30' } });
assert.equal(r.stufen[3].zustand, 'fertig'); assert.equal(r.aktuell, 'buero');
// … oder eine Übergabe/ein Versand am Tag der Datei oder später (frühere Übergaben, umbenannte Datei)
assert.equal(S.berechnen({ ...labFertig, mitteilung: mt, uebergabe: '2026-10-30', buero: { offen: true, woerter: ['Mitteilungen/Gutachten.docx'], zuletzt: '2026-10-30' } }).stufen[3].zustand, 'fertig');
assert.equal(S.berechnen({ ...labFertig, mitteilung: mt, versand: '2026-10-31' }).stufen[3].zustand, 'fertig');
// 2. Mitteilung nach Versand der ersten: wieder dran – auch wenn Versand und Rechnung erledigt sind
r = S.berechnen({ ...labFertig, mitteilung: { datei: '2._Mitteilung_26.0600.docx', datum: '2026-11-20' }, uebergabe: '2026-10-30', versand: '2026-11-02',
  buero: { erledigt: true, rechnung: '2026-11-05', woerter: ['Mitteilungen/1._Mitteilung_26.0600.docx'], zuletzt: '2026-10-30' }, abrechnung: '2026-10-29' });
assert.equal(r.aktuell, 'gutachten'); assert.equal(r.gruppe, 'dich'); assert.equal(r.jetzt.aktion, 'uebergeben'); assert.equal(r.stufen[4].zustand, 'fertig');
// … während die erste noch beim Büro ist: ebenfalls dran (das Formular fragt vor einer zweiten Übergabe nach)
r = S.berechnen({ ...labFertig, mitteilung: { datei: '2._Mitteilung_26.0600.docx', datum: '2026-11-20' }, uebergabe: '2026-10-30', buero: { offen: true, woerter: ['Mitteilungen/1._Mitteilung_26.0600.docx'], zuletzt: '2026-10-30' } });
assert.equal(r.aktuell, 'gutachten'); assert.equal(r.jetzt.aktion, 'uebergeben');
// 1.74.2: 2. Mitteilung liegt schon da, während die 1. übergeben (gleicher Tag) und später versandt wird: weiter dran
const m2 = { datei: '2._Mitteilung_26.0600.docx', datum: '2026-10-30' }, erste = ['Mitteilungen/1._Mitteilung_26.0600.docx'];
assert.equal(S.berechnen({ ...labFertig, mitteilung: m2, uebergabe: '2026-10-30', buero: { offen: true, woerter: erste, zuletzt: '2026-10-30' } }).jetzt.aktion, 'uebergeben');
assert.equal(S.berechnen({ ...labFertig, mitteilung: m2, uebergabe: '2026-10-30', versand: '2026-11-02', buero: { erledigt: true, woerter: erste, zuletzt: '2026-10-30', versand: '2026-11-02' } }).jetzt.aktion, 'uebergeben');
// … nicht bei Übergabe ohne Dateinamen oder mit anderem Namen, beim Versand von Hand und wenn sie selbst übergeben ist
for (const x of [{ buero: { offen: true, ohneWort: true, woerter: erste, zuletzt: '2026-10-30' } }, { buero: { offen: true, woerter: [...erste, 'Mitteilungen/Gutachten.docx'], zuletzt: '2026-10-30' } },
  { buero: { offen: true, woerter: erste, zuletzt: '2026-10-30' }, versand: '2026-11-02', versandHand: '2026-11-02' },
  { buero: { erledigt: true, woerter: erste, zuletzt: '2026-10-30', versand: '2026-11-02' }, versand: '2026-11-02', versandHand: '2026-11-03' },   // 1. über BüroKit, 2. von Hand (Codex-Review #127)
  { buero: { offen: true, woerter: [...erste, 'Mitteilungen/2._Mitteilung_26.0600.docx'], zuletzt: '2026-10-30' } }])
  assert.equal(S.berechnen({ ...labFertig, mitteilung: m2, uebergabe: '2026-10-30', ...x }).stufen[3].zustand, 'fertig', JSON.stringify(x));
// 1.74.2: neues Projekt heißt in der Liste wie unter „Jetzt dran“
r = S.berechnen({}); assert.equal(r.kurz, 'Projekt anlegen'); assert.equal(r.jetzt.titel, r.kurz);
assert.equal(S.berechnen({ pj: true }).kurz, 'Proben erfassen');
// Büro-Stand unklar: kein Urteil über die Mitteilung
r = S.berechnen({ ...labFertig, mitteilung: mt, buero: { unklar: true } });
assert.notEqual(r.stufen[3].aktion, 'uebergeben'); assert.equal(r.jetzt.aktion, 'buerokit');
// Rückfrage vom Büro geht weiter vor
assert.equal(S.berechnen({ ...labFertig, mitteilung: { ...mt, datum: '2026-11-20' }, uebergabe: '2026-10-30', buero: { offen: true, frage: true, woerter: [], zuletzt: '2026-10-30' } }).jetzt.aktion, 'frage');
// Erkennen der neuesten Mitteilung (wie die Spektron-Leiste): Word-Sperrdateien, andere Word-Dateien und .doc zählen nicht
const t = s => new Date(s).getTime();
assert.deepEqual(S.neuesteMitteilung([{ name: '1._Mitteilung_26.0600.docx', t: t('2026-10-30T09:00') }, { name: '2. Mitteilung 26.0600 PAK.docx', t: t('2026-11-02T23:30') },
  { name: '~$Mitteilung_26.0600.docx', t: t('2026-12-01T10:00') }, { name: 'Anlage PN 98 2026-11-05.docx', t: t('2026-11-05T10:00') }, { name: '3. Mitteilung.doc', t: t('2026-11-06T10:00') },
  { name: '1__Mitteilungsentwurf.docx', t: t('2026-11-07T10:00') }]), { datei: '2. Mitteilung 26.0600 PAK.docx', datum: '2026-11-02' });
assert.deepEqual(S.neuesteMitteilung([{ name: '1__Mitteilung.docx', t: t('2026-10-30T12:00') }]), { datei: '1__Mitteilung.docx', datum: '2026-10-30' });
assert.equal(S.neuesteMitteilung([{ name: 'Gutachten.docx', t: 1 }]), null); assert.equal(S.neuesteMitteilung(null), null);
console.log('OK stufen: Mitteilung erstellt, noch nicht übergeben – Stufe 4, Jetzt dran, 2. Mitteilung, übergeben nach Name oder Datum');

// 1.40: Welcher Bericht passt zu den LabelKit-Proben (Knopf „Asbestbericht“ / „Brandbericht“ hervorgehoben)?
{
  const B = S.berichtsart, st = { storniert: { am: '2026-10-30', kuerzel: 'Ste', grund: '' } };
  assert.deepEqual(B(null), { art: '', grund: '' }, 'keine LabelKit-Datei');
  assert.deepEqual(B({}), { art: '', grund: '' }, 'keine Proben');
  assert.deepEqual(B({ proben: 'kaputt', asbestProben: [null, 7] }), { art: '', grund: '' }, 'unlesbare Listen zählen nicht');
  assert.deepEqual(B({ asbestProben: [{ _nr: 1 }, { _nr: 2 }] }), { art: 'asbest', grund: '2 Asbestproben' }, 'nur Asbest');
  assert.deepEqual(B({ chloridProben: [{ _nr: 1 }], asbestProben: [{ _nr: 2 }] }), { art: 'brand', grund: '1 Chlorid-Probe und 1 Asbestprobe' }, 'Chlorid + Asbest → Brand');
  assert.deepEqual(B({ proben: [{}, {}, {}] }), { art: 'brand', grund: '3 PAK-Proben' }, 'PAK');
  assert.deepEqual(B({ brandgeruchProben: [{ id: 1 }] }), { art: 'brand', grund: '1 Brandgeruch-Probe' }, 'Brandgeruch allein ist auch ein Brandschaden');
  assert.deepEqual(B({ chloridProben: [{ _nr: 1, ...st }], asbestProben: [{ _nr: 2 }] }), { art: 'asbest', grund: '1 Asbestprobe' }, 'stornierte Chlorid-Probe zählt nicht');
  assert.deepEqual(B({ asbestProben: [{ _nr: 1, ...st }] }), { art: '', grund: '' }, 'alle storniert');
  // Chlorid-Bohrmehl unter „Sonstige“ (wie BerichtKit istBohrmehl): Haken für die ganze Liste oder Tiefe + „Chlorid“ im Parameter
  assert.equal(B({ sonstigeProben: [{ notiz: 'Schwermetalle' }] }).art, '', 'weitere Probe allein');
  assert.deepEqual(B({ sonstigeProben: [{}, {}], ui: { bohrmehlAktiv: true } }), { art: 'brand', grund: '2 Chlorid-Proben' });
  assert.equal(B({ sonstigeProben: [{}], bohrmehlAktiv: true }).art, 'brand', 'ältere Dateien: Haken oben im Objekt');
  assert.equal(B({ sonstigeProben: [{ tiefe: '0-2 cm', notiz: 'Chlorid' }] }).art, 'brand');
  assert.equal(B({ sonstigeProben: [{ tiefe: '', notiz: 'Chlorid' }] }).art, '', 'ohne Tiefe keine Bohrmehlprobe');
  assert.deepEqual(B({ chloridProben: [{}], proben: [{}, {}], brandgeruchProben: [{}], asbestProben: [{}, {}] }),
    { art: 'brand', grund: '1 Chlorid-Probe, 2 PAK-Proben, 1 Brandgeruch-Probe und 2 Asbestproben' });
  console.log('OK stufen: Berichtsart nach den LabelKit-Proben (Chlorid/PAK/Brandgeruch → Brand, nur Asbest → Asbest, storniert zählt nicht)');
}
// Brandbericht aus BerichtKit heißt wie der Asbestbericht – Stufe 4 erkennt ihn gleich (Datei „n._Mitteilung_<Nr>.docx“), die Anlage Brandgeruch nicht
{
  const t = s => Date.parse(s);
  const mt = S.neuesteMitteilung([{ name: '1._Mitteilung_26.0601.docx', t: t('2026-11-01T09:00') }, { name: '26-0601_Anlage-4_Brandgeruch_2026-11-01.docx', t: t('2026-11-01T10:00') }]);
  assert.deepEqual(mt, { datei: '1._Mitteilung_26.0601.docx', datum: '2026-11-01' });
  const r = S.berechnen({ pj: true, proben: true, berichte: 2, ergebnisse: { vollstaendig: true }, plan: true, mitteilung: mt, buero: {} });
  assert.equal(r.stufen[3].text, 'Mitteilung vom 01.11. erstellt – ans Büro übergeben'); assert.equal(r.jetzt.aktion, 'uebergeben');
  // „Jetzt dran“ Stufe 4 (Schritt 7a): ohne Plan „Probenplan zeichnen“, mit Plan „<Berichtsart> schreiben“ (BerichtKit mit art),
// Berichtsart unbekannt → BerichtKit ohne art; nach gespeichertem Bericht „Ans Büro übergeben“
{
  const lab = { pj: true, proben: true, berichte: 1, ergebnisse: { vollstaendig: true } };
  let j = S.berechnen(lab).jetzt; assert.equal(j.aktion, 'plan'); assert.equal(j.knopf, 'Probenplan zeichnen');
  j = S.berechnen({ ...lab, plan: true, berichtsart: 'brand' }).jetzt; assert.equal(j.aktion, 'brandbericht'); assert.equal(j.knopf, 'Brandbericht schreiben');
  j = S.berechnen({ ...lab, plan: true, berichtsart: 'asbest' }).jetzt; assert.equal(j.aktion, 'bericht'); assert.equal(j.knopf, 'Asbestbericht schreiben');
  j = S.berechnen({ ...lab, plan: true }).jetzt; assert.equal(j.aktion, 'berichtkit'); assert.equal(j.knopf, 'Bericht schreiben');
  j = S.berechnen({ ...lab, plan: true, berichtsart: 'brand', mitteilung: { datei: '1._Mitteilung_1.docx', datum: '2026-11-01' }, buero: {} }).jetzt;
  assert.equal(j.aktion, 'uebergeben'); assert.equal(j.knopf, 'Ans Büro übergeben');
  assert.equal(S.artGemerkt({ art: 'brand', berichte: [{ datei: 'a.docx' }] }), 'brand');
  assert.equal(S.artGemerkt({ berichte: [{ datei: 'a.docx' }] }), 'asbest', 'bis BerichtKit 1.14.0: Bericht ohne art = Asbest');
  assert.equal(S.artGemerkt({ berichte: [] }), '');
}
console.log('OK stufen: Brandbericht in „Mitteilungen“ wie der Asbestbericht erkannt');
}

// Kacheln (1.42.0): dieselben sechs Schritte wie das Kopfband der Apps; ✓ = Datei der App da (wie die Leiste), Text = genauer Stand,
// Ring (jetzt) = Kachel der „Jetzt dran“-Aktion; Bericht-Kachel nach der Berichtsart benannt, mit Haken nach berichtDa
{
  const K = f => Object.fromEntries(S.kacheln(f).map(k => [k.key, k]));
  const lab = { pj: true, proben: true, probendaten: true, laborauftrag: '2026-10-20', fotos: { bilder: 3, begonnen: true }, berichte: 1, ergebnisse: { vollstaendig: true } };
  let k = K(lab);
  assert.deepEqual(Object.keys(k), ['proben', 'fotos', 'labor', 'plan', 'bericht', 'abrechnung'], 'Reihenfolge wie das Kopfband');
  assert.deepEqual(Object.values(k).map(x => x.fertig), [true, true, true, false, false, false]);
  assert.equal(k.proben.text, 'Proben erfasst · Laborauftrag 20.10.'); assert.equal(k.fotos.text, 'Fotos in Bearbeitung');
  assert.equal(k.plan.zustand, 'dran'); assert.ok(k.plan.jetzt, 'Jetzt dran: Probenplan zeichnen → Kachel Plan');
  assert.equal(k.bericht.name, 'Bericht'); assert.equal(k.bericht.aktion, 'berichtkit', 'Kachel merkt nie selbst'); assert.equal(k.bericht.text, 'Bericht noch nicht gespeichert');
  // Laborauftrag ohne LabelKit-Projektdatei: Stand „Proben erfasst“, aber kein Haken (die Leiste prüft die Datei)
  assert.equal(K({ ...lab, probendaten: false }).proben.fertig, false);
  k = K({ ...lab, plan: true, berichtsart: 'brand' });
  assert.equal(k.bericht.name, 'Brandbericht'); assert.equal(k.bericht.aktion, 'berichtkit', 'gemerkt → &auto=1, sonst ohne art (wie das Kopfband)'); assert.ok(k.bericht.jetzt); assert.equal(k.bericht.zustand, 'dran');
  // Mitteilung liegt vor: ohne berichtDa zählt sie (wie die Leiste ohne _BerichtKit.json); berichtDa false (andere Art / von Hand) → kein Haken
  const mit = { ...lab, plan: true, berichtsart: 'brand', mitteilung: { datei: '1._Mitteilung_26.0601.docx', datum: '2026-11-01' }, buero: {} };
  k = K(mit); assert.ok(k.bericht.fertig); assert.equal(k.bericht.text, 'Mitteilung vom 01.11. erstellt – ans Büro übergeben');
  assert.ok(!Object.values(k).some(x => x.jetzt), '„Ans Büro übergeben“ hat keine Kachel');
  assert.equal(K({ ...mit, berichtDa: false }).bericht.fertig, false);
  // Labor und Abrechnung: Zustand ihrer Stufe (z. B. beim Labor = wartet)
  k = K({ pj: true, proben: true, probendaten: true, fotos: {} });
  assert.equal(k.labor.zustand, 'wartet'); assert.equal(k.labor.fertig, false); assert.equal(k.fotos.text, 'noch keine Fotos');
  assert.equal(k.abrechnung.text, 'Noch keine Zeiten erfasst');
  k = K({ ...mit, abrechnung: '2026-11-02' }); assert.ok(k.abrechnung.fertig);
  console.log('OK stufen: Kacheln wie das Kopfband');
}
// 1.54: kacheln(f, r, je) – ohne drittes Argument byte-gleich mit 1.53.1 (Vergleich mit dem gespeicherten Ergebnis); mit je nur
// Text und gelbe Lücke der Kacheln Fotos, Labor, Plan, Bericht – nie das ✓ (fertig) und nie der Zustand
{
  const fs = require('node:fs'), path = require('node:path');
  const faelle = require('./fixtures/stufen-kacheln-faelle.cjs');
  const vorher = fs.readFileSync(path.join(__dirname, 'fixtures', 'stufen-kacheln-1.53.1.json'), 'utf8');
  assert.equal(JSON.stringify(faelle.map(f => S.kacheln(f))) + '\n', vorher, 'kacheln ohne je wie 1.53.1');
  assert.equal(JSON.stringify(faelle.map(f => S.kacheln(f, S.berechnen(f), undefined))) + '\n', vorher);
  assert.equal(JSON.stringify(faelle.map(f => S.kacheln(f, null, null))) + '\n', vorher);
  const je = { fotos: { text: 'Bilddoku für 20.08. fehlt', luecke: true }, labor: { text: '2 Prüfberichte in der Liste' }, plan: { text: 'kein Plan zugeordnet', luecke: true },
    bericht: { text: '2. Mitteilung · noch nicht übergeben', luecke: false }, proben: { text: 'nie' }, abrechnung: { text: 'nie' } };
  for (const f of faelle){
    const a = S.kacheln(f), b = S.kacheln(f, null, je);
    assert.deepEqual(b.map(k => [k.key, k.fertig, k.zustand, k.jetzt, k.aktion, k.name]), a.map(k => [k.key, k.fertig, k.zustand, k.jetzt, k.aktion, k.name]));
    // 1.55.0 (P7): auch „Proben“ je Mitteilung – nur, wenn je.proben gesetzt ist (kachelTexte liefert es nur mit Laboraufträgen in LabelKit)
    for (const k of b) if (je[k.key] && ['proben', 'fotos', 'labor', 'plan', 'bericht'].includes(k.key)) assert.deepEqual([k.text, k.luecke], [je[k.key].text, !!je[k.key].luecke]);
      else assert.deepEqual(k, a.find(x => x.key === k.key));
  }
  assert.ok(!S.kacheln(faelle[1]).some(k => 'luecke' in k), 'ohne je kein neues Feld');
  // 1.55.0: je ohne „proben“ (eine Mitteilung bzw. ein Laborauftrag) → Proben-Kachel genau wie ohne je
  const ohneProben = { ...je }; delete ohneProben.proben;
  for (const f of faelle) assert.deepEqual(S.kacheln(f, null, ohneProben).find(k => k.key === 'proben'), S.kacheln(f).find(k => k.key === 'proben'), 'Proben ohne je.proben wie bisher');
  const mitProben = S.kacheln(faelle[0], null, { proben: { text: '8 Proben · Auftrag 2 vom 22.08.', luecke: false } }).find(k => k.key === 'proben');
  assert.deepEqual([mitProben.text, mitProben.luecke, mitProben.fertig], ['8 Proben · Auftrag 2 vom 22.08.', false, S.kacheln(faelle[0]).find(k => k.key === 'proben').fertig], 'Proben-Text je Mitteilung, ✓ bleibt Projektfakt');
  console.log('OK stufen: kacheln ohne drittes Argument wie 1.53.1, mit je nur Text und gelbe Lücke (ab 1.55.0 auch Proben, nur mit je.proben)');
}
// 1.59: Rechnung „später – mit der nächsten Mitteilung“ (BüroKit 1.12.0) – Stufe Abrechnung wartet, vor „Abgerechnet“ geprüft
{
  const fs = require('node:fs'), path = require('node:path');
  const lab = { pj: true, pflichtFehlt: 0, proben: true, berichte: 2, ergebnisse: { vollstaendig: true }, plan: true, uebergabe: '2026-11-20', versand: '2026-11-29', abrechnung: '2026-08-16' };
  // 1. Mitteilung „später“, 2. schon abgerechnet („Nein, nur diese Mitteilung“): nicht fertig, nicht „Abgerechnet“
  let r = S.berechnen({ ...lab, buero: { erledigt: true, rechnungSpaeter: '2026-11-29', rechnungSpaeterVon: 'Nad', rechnung: '2026-11-30', rechnungVon: 'Nad' } });
  assert.deepEqual(r.stufen[5], { key: 'abrechnung', name: 'Abrechnung', app: 'BelegKit', zustand: 'wartet', text: 'Rechnung später – kommt mit der nächsten Mitteilung (vorgemerkt 29.11., Nad)', aktion: 'buerokit' });
  assert.equal(r.aktuell, 'abrechnung'); assert.equal(r.gruppe, 'laeuft'); assert.equal(r.kurz, 'Versandt · Rechnung beim Büro'); assert.equal(r.jetzt.aktion, 'buerokit'); assert.ok(r.jetzt.wartet);
  const k = S.kacheln({ ...lab, buero: { erledigt: true, rechnungSpaeter: '2026-11-29', rechnungSpaeterVon: 'Nad' } }).find(x => x.key === 'abrechnung');
  assert.equal(k.zustand, 'wartet'); assert.match(k.text, /^Rechnung später – kommt mit der nächsten Mitteilung \(vorgemerkt 29\.11\., Nad\)$/);
  // ohne Kürzel; offene Rechnung einer anderen Mitteilung geht vor („Rechnung beim Büro“)
  assert.equal(S.berechnen({ ...lab, buero: { erledigt: true, rechnungSpaeter: '2026-11-29' } }).stufen[5].text, 'Rechnung später – kommt mit der nächsten Mitteilung (vorgemerkt 29.11.)');
  assert.match(S.berechnen({ ...lab, buero: { erledigt: true, rechnungOffen: true, rechnungSpaeter: '2026-11-29' } }).stufen[5].text, /^Rechnung beim Büro/);
  // nicht versandt (noch beim Büro): Stufe Büro bleibt vorn, Abrechnung wie bisher
  r = S.berechnen({ ...lab, versand: '', buero: { offen: true, offenText: 'Versand · Rechnung später', rechnungSpaeter: '2026-11-29' } });
  assert.equal(r.aktuell, 'buero'); assert.notEqual(r.stufen[5].zustand, 'fertig');
  // ohne das neue Feld: byte-gleich mit 1.58.0 (gespeichertes Ergebnis)
  const faelle = require('./fixtures/stufen-rechnung-faelle.cjs');
  assert.equal(JSON.stringify(faelle.map(f => { const x = S.berechnen(f); return [x, S.kacheln(f, x)]; })) + '\n', fs.readFileSync(path.join(__dirname, 'fixtures', 'stufen-1.58.0.json'), 'utf8'), 'ohne rechnungSpaeter wie 1.58.0');
  console.log('OK stufen 1.59: Rechnung später → wartet, vor „Abgerechnet“; ohne Feld wie 1.58.0 (' + faelle.length + ' Fälle)');
}

// 1.63.2 (Entscheidung Basti 04.12.2026, Frage 3 aus 1.63.1): Liegt als Neuestes nur ein Entwurf („…_ENTWURF.docx“) in „Mitteilungen“,
// zählt er nicht als Mitteilung – Bericht ohne Haken, „Nur ein Entwurf gespeichert – …“.
// 1.72.0: Den Entwurf aus BerichtKit schließt „Entwurf ist fertig“ ab; andere (Vorlage, Vorbereitung, eigene Namen) führen wie bisher zu BerichtKit.
{
  const W = require('../word-wahl.js'), M = require('../mitteilungen.js');
  assert.equal(String(S.NEBEN), String(W.NEBEN), 'NEBEN wie word-wahl.js'); assert.equal(String(M.NEBEN), String(W.NEBEN), 'NEBEN wie mitteilungen.js');
  const lab = { pj: true, pflichtFehlt: 0, proben: true, laborauftrag: '2026-11-20', fotos: { bilder: 8, begonnen: true }, berichte: 1, ergebnisse: { vollstaendig: true }, plan: true, berichtsart: 'brand' };
  const d = (n, iso) => ({ name: n, t: new Date(iso).getTime() });
  // Fakten aus der Ordnerliste
  const nur = [d('1._Mitteilung_26.0622_ENTWURF.docx', '2026-12-03T10:00')];
  assert.equal(S.neuesteMitteilung(nur), null, 'ein Entwurf ist keine Mitteilung');
  assert.deepEqual(S.neuesterEntwurf(nur), { datei: '1._Mitteilung_26.0622_ENTWURF.docx', datum: '2026-12-03' });
  const beide = [d('1._Mitteilung_26.0621.docx', '2026-12-01T10:00'), d('1._Mitteilung_26.0621_ENTWURF.docx', '2026-12-03T10:00')];
  assert.equal(S.neuesteMitteilung(beide).datei, '1._Mitteilung_26.0621.docx', 'fertige Datei, nicht der neuere Entwurf');
  assert.equal(S.neuesterEntwurf(beide).datei, '1._Mitteilung_26.0621_ENTWURF.docx', 'Entwurf neuer als die fertige');
  assert.equal(S.neuesterEntwurf([...beide, d('1._Mitteilung_26.0621.docx', '2026-12-04T10:00')].slice(1)), null, 'fertige neuer als der Entwurf → kein Entwurf');
  assert.deepEqual([S.neuesteMitteilung([]), S.neuesterEntwurf([]), S.neuesterEntwurf(null)], [null, null, null]);
  // nur ein Entwurf
  const ew = { datei: '1._Mitteilung_26.0622_ENTWURF.docx', datum: '2026-12-03' };
  let r = S.berechnen({ ...lab, entwurf: ew });
  assert.deepEqual(r.stufen[3], { key: 'gutachten', name: 'Gutachten', app: 'PlanKit · BerichtKit · Anlage', zustand: 'dran', text: 'Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken', aktion: 'entwurf', entwurf: true });
  assert.equal(r.aktuell, 'gutachten');
  assert.deepEqual(r.jetzt, { titel: 'Gutachten schreiben', text: 'Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken', aktion: 'entwurf', knopf: 'Entwurf ist fertig' });
  assert.equal(r.kurz, 'Nur Entwurf – fertig machen'); assert.equal(r.gruppe, 'dich');
  let k = S.kacheln({ ...lab, entwurf: ew, berichtDa: false }, r).find(x => x.key === 'bericht');
  assert.deepEqual([k.fertig, k.text, k.jetzt], [false, 'Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken', true], 'Kachel ohne Haken');
  k = S.kacheln({ ...lab, entwurf: ew }).find(x => x.key === 'bericht');
  assert.equal(k.fertig, false, 'ohne berichtDa: Haken nur mit Mitteilung');
  // 1.72.0: Dieselbe Regel für „Entwurf aus BerichtKit“ wie entwurf-fertig.js; andere Namen wie bis 1.71.0
  const EF = require('../entwurf-fertig.js');
  for (const n of ['1._Mitteilung_26.0622_ENTWURF.docx', '1._Mitteilung_26.0622_ENTWURF (2).docx', '1._Mitteilung_Vorlage.docx', '1._Mitteilung Entwurf Ste.docx', '1._Mitteilung_ENTWURF_alt.docx']){
    const g = S.berechnen({ ...lab, entwurf: { datei: n, datum: '2026-12-03' } }).stufen[3];
    assert.deepEqual([g.text, g.aktion, g.knopf], EF.istEntwurf(n) ? ['Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken', 'entwurf', undefined] : ['Nur ein Entwurf gespeichert – in BerichtKit fertig machen', 'berichtkit', 'BerichtKit öffnen'], n);
  }
  // 1. beim Büro, danach nur ein Entwurf der 2. → nicht „übersprungen“, Bericht ist dran (Büro wartet weiter)
  const ueb = { ...lab, mitteilung: { datei: '1._Mitteilung_26.0620.docx', datum: '2026-11-25' }, uebergabe: '2026-11-25', buero: { offen: true, woerter: ['Mitteilungen/1._Mitteilung_26.0620.docx'], zuletzt: '2026-11-25' } };
  r = S.berechnen({ ...ueb, entwurf: { datei: '2._Mitteilung_26.0620_ENTWURF.docx', datum: '2026-12-03' } });
  assert.equal(r.stufen[3].zustand, 'dran'); assert.equal(r.stufen[3].text, 'Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken'); assert.equal(r.stufen[4].zustand, 'wartet');
  // „Trotzdem übergeben“: der Entwurf steht in den übergebenen Dateien → wie bisher
  r = S.berechnen({ ...ueb, entwurf: { datei: '2._Mitteilung_26.0620_ENTWURF.docx', datum: '2026-12-03' }, buero: { ...ueb.buero, woerter: [...ueb.buero.woerter, 'Mitteilungen/2._Mitteilung_26.0620_ENTWURF.docx'] } });
  assert.notEqual(r.stufen[3].text, 'Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken');
  // fertige Mitteilung noch nicht übergeben geht vor (Entwurf älter oder gleichzeitig zählt nicht)
  r = S.berechnen({ ...lab, mitteilung: { datei: '1._Mitteilung_26.0621.docx', datum: '2026-12-01' }, entwurf: ew });
  assert.equal(r.stufen[3].aktion, 'uebergeben');
  // Büro-Stand unklar: kein Entwurf-Satz (wie bei der Mitteilung)
  assert.notEqual(S.berechnen({ ...lab, entwurf: ew, buero: { unklar: true } }).stufen[3].text, 'Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken');
  // ohne entwurf (null, fehlt, kein Datum): genau wie ohne das Feld
  for (const e of [null, undefined, {}, { datei: 'x', datum: '' }]) for (const f of [lab, ueb, { ...lab, mitteilung: ew }]) {
    const a = S.berechnen({ ...f, entwurf: e }), b = S.berechnen(f);
    assert.deepEqual(a, b); assert.deepEqual(S.kacheln({ ...f, entwurf: e }), S.kacheln(f));
  }
  // Review M1/S1: Entwurf liegt vor Übergabe oder Versand derselben Mitteilung, oder seine Nummer ist schon beim Büro → zählt nicht
  // (wie 1.63.1: „Versandt und abgerechnet“ bleibt fertig, keine Schleife „fertig machen“ ↔ BerichtKit „nur Entwurf“)
  const fertig = { ...lab, mitteilung: { datei: '1._Mitteilung_26.0620.docx', datum: '2026-11-20' }, uebergabe: '2026-11-21', versand: '2026-11-25', abrechnung: '2026-11-26',
    buero: { erledigt: true, woerter: ['Mitteilungen/1._Mitteilung_26.0620.docx'], zuletzt: '2026-11-21', rechnung: '2026-11-27' } };
  for (const datum of ['2026-11-23', '2026-11-25', '2026-12-01']){
    const e = { datei: '1._Mitteilung_26.0620_ENTWURF.docx', datum };
    assert.deepEqual(S.berechnen({ ...fertig, entwurf: e }), S.berechnen(fertig), 'Entwurf der schon versandten 1. (' + datum + ') ändert nichts');
    assert.deepEqual(S.kacheln({ ...fertig, entwurf: e }), S.kacheln(fertig));
  }
  assert.equal(S.berechnen(fertig).kurz, 'Versandt und abgerechnet');
  // … eine 2. Mitteilung als Entwurf nach dem Versand der 1. zählt dagegen
  assert.equal(S.berechnen({ ...fertig, entwurf: { datei: '2._Mitteilung_26.0620_ENTWURF.docx', datum: '2026-12-01' } }).kurz, 'Nur Entwurf – fertig machen');
  // Review S2: wartet das Labor noch, ist ein Entwurf keine Spur – „Labor läuft“ bleibt, nichts wird „übersprungen“
  const wartet = { ...lab, berichte: 0, ergebnisse: null, laborauftrag: '2026-11-20' };
  r = S.berechnen({ ...wartet, entwurf: ew });
  assert.equal(r.aktuell, 'labor'); assert.equal(r.stufen[2].zustand, 'wartet'); assert.equal(r.gruppe, 'laeuft');
  assert.equal(r.stufen[3].text, 'Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken', 'die Stufe sagt es trotzdem');
  assert.equal(S.kacheln({ ...wartet, entwurf: ew }, r).find(x => x.key === 'bericht').text, 'Nur ein Entwurf gespeichert – in Word fertig schreiben, dann „Entwurf ist fertig“ klicken');
  // gleiche Zeit: kein Entwurf; ohne Zeit: nicht gezählt
  assert.equal(S.neuesterEntwurf([d('1._Mitteilung_X.docx', '2026-12-03T10:00'), d('1._Mitteilung_X_ENTWURF.docx', '2026-12-03T10:00')]), null);
  assert.equal(S.neuesterEntwurf([{ name: '1._Mitteilung_X_ENTWURF.docx' }]), null);
  // Zeile der Mitteilungen: „noch nicht übergeben“, nur Entwürfe → „nur Entwurf (nicht versenden)“
  const w = (n, iso) => ({ name: n, rel: 'Mitteilungen/' + n, t: new Date(iso).getTime() });
  const l = M.liste({}, [w('1._Mitteilung_26.0620.docx', '2026-11-20T10:00'), w('2._Mitteilung_26.0620_ENTWURF.docx', '2026-12-03T10:00'), w('3._Mitteilung_26.0620.docx', '2026-12-04T09:00'), w('3._Mitteilung_26.0620_Vorlage.docx', '2026-12-04T10:00')], []);
  assert.deepEqual(l.mitteilungen.map(M.zustandText), ['noch nicht übergeben', 'nur Entwurf (nicht versenden)', 'noch nicht übergeben']);
  assert.deepEqual(l.mitteilungen.map(M.nurEntwurf), [false, true, false]);
  console.log('OK stufen 1.63.2: nur ein Entwurf → Bericht ohne Haken, „Entwurf ist fertig“ (Vorlage und eigene Namen: BerichtKit); übergebener Entwurf und fertige Mitteilung wie bisher; Zeile „noch nicht übergeben“ / „nur Entwurf“');
}
