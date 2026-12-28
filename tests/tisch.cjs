/* „Mein Tisch“ und Kalender (tisch.js, 1.73.0): wann eine Mappe auf dem Tisch liegt, Ortstermine, Monatsblatt. */
'use strict';
const assert = require('node:assert/strict');
const T = require('../tisch.js');
const weg = { weg: true, zeit: '2026-12-22T10:00:00.000Z', von: 'Mu', berichte: 1, termine: 0 };
const da = { weg: false, zeit: '2026-12-22T10:00:00.000Z', von: 'Mu' };
const auf = f => { const l = T.lage(f); return l.auf ? 'tisch' + (l.grund ? ':' + l.grund : '') : l.art; };

// Ohne Vermerk entscheidet der Stand
assert.equal(auf({ gruppe: 'dich', aktuell: 'ortstermin' }), 'tisch', 'neues Projekt liegt von selbst da');
assert.equal(auf({ gruppe: 'laeuft', aktuell: 'labor' }), 'tisch', 'beim Labor: die Mappe bleibt');
assert.equal(auf({ gruppe: 'dich', aktuell: 'gutachten' }), 'tisch');
assert.equal(auf({ gruppe: 'laeuft', aktuell: 'buero' }), 'buero');
assert.equal(auf({ gruppe: 'dich', aktuell: 'buero' }), 'tisch', 'noch zu übergeben');
assert.equal(auf({ gruppe: 'dich', aktuell: 'abrechnung' }), 'abrechnung', 'versandt, Abrechnung offen: Mappe ist weg');
assert.equal(auf({ gruppe: 'fertig', aktuell: null }), 'fertig');
assert.equal(auf({ gruppe: 'laeuft', aktuell: 'buero', frage: true }), 'tisch', 'Rückfrage holt sie zurück');
assert.equal(auf({ gruppe: 'dich', aktuell: 'buero', unklar: true }), 'tisch');

// „Mappe abgegeben“
assert.equal(auf({ mappe: weg, gruppe: 'dich', aktuell: 'gutachten', berichte: 1 }), 'weg');
assert.deepEqual(T.lage({ mappe: weg, berichte: 1 }), { auf: false, art: 'weg', grund: '', seit: weg.zeit, von: 'Mu' });
assert.equal(auf({ mappe: weg, berichte: 2 }), 'tisch:Neuer Prüfbericht');
assert.equal(auf({ mappe: weg, berichte: 0 }), 'weg', 'weniger Prüfberichte (umbenannt, gelöscht) ändern nichts');
assert.equal(auf({ mappe: weg, berichte: 1, frage: true, frageZeit: '2026-12-22T11:00:00.000Z' }), 'tisch:Rückfrage vom Büro');
assert.equal(auf({ mappe: weg, berichte: 1, frage: true, frageZeit: '2026-12-22T09:00:00.000Z' }), 'weg', 'Rückfrage war beim Abgeben schon da');
assert.equal(auf({ mappe: weg, berichte: 1, frage: true, frageZeit: '' }), 'tisch:Rückfrage vom Büro', 'ohne Zeit lieber zeigen');
const erst = T.termine({ ortstermin: '2027-01-12' }), zweit = T.termine({ ortstermin: '2026-12-01', weitereOrtstermine: [{ id: 't2', datum: '2027-01-12' }] });
assert.equal(auf({ mappe: weg, berichte: 1, termine: erst }), 'weg', 'erstes Datum aus dem Arbeitszettel nachgelesen: bleibt abgegeben');
assert.equal(auf({ mappe: weg, berichte: 1, termine: zweit }), 'tisch:Neuer Ortstermin');
assert.equal(auf({ mappe: weg, berichte: 1, termine: T.termine({ weitereOrtstermine: [{ datum: '2026-12-05' }] }) }), 'weg', 'nachgetragener alter Termin holt nichts zurück');
assert.equal(auf({ mappe: { ...weg, termine: 1 }, berichte: 1, termine: zweit }), 'weg');
assert.equal(auf({ mappe: weg, berichte: 1, gruppe: 'laeuft', aktuell: 'buero', uebergabeZeit: '2026-12-23T10:00:00.000Z' }), 'weg', 'spätere Übergabe ändert nichts');

// Zurück auf den Tisch
assert.equal(auf({ mappe: da, gruppe: 'laeuft', aktuell: 'buero', uebergabeZeit: '2026-12-20T10:00:00.000Z' }), 'tisch');
assert.equal(auf({ mappe: da, gruppe: 'laeuft', aktuell: 'buero', uebergabeZeit: '2026-12-23T10:00:00.000Z' }), 'buero', 'danach neu übergeben');
assert.equal(auf({ mappe: da, gruppe: 'fertig', aktuell: null }), 'tisch');

// Unlesbarer Vermerk zählt nicht
for (const m of [null, 'x', [], {}, { weg: 'ja' }]) assert.equal(auf({ mappe: m, gruppe: 'dich', aktuell: 'ortstermin' }), 'tisch');
assert.equal(auf({ mappe: { weg: true }, gruppe: 'dich', aktuell: 'ortstermin' }), 'weg', 'ohne Zeit und Zahlen lesbar');

// Vermerk schreiben und wieder lesen
const jetzt = new Date('2026-12-28T09:30:00.000Z');
assert.deepEqual(T.eintrag({ weg: true, von: 'Mu', jetzt, berichte: 2, termine: zweit }), { weg: true, zeit: '2026-12-28T09:30:00.000Z', von: 'Mu', berichte: 2, termine: 1 });
assert.deepEqual(T.eintrag({ weg: false, von: 'Mu', jetzt }), { weg: false, zeit: '2026-12-28T09:30:00.000Z', von: 'Mu' });
assert.equal(auf({ mappe: T.eintrag({ weg: true, jetzt, berichte: 2, termine: zweit }), berichte: 2, termine: zweit }), 'weg');

// Ortstermine
assert.deepEqual(T.termine({ ortstermin: '2027-01-12', weitereOrtstermine: [{ datum: '2026-12-01' }, { datum: '' }, { datum: '2027-02-30' }, null, { datum: '2027-01-12' }] }),
  [{ datum: '2026-12-01', weiterer: true }, { datum: '2027-01-12', weiterer: false }]);
for (const o of [null, {}, { ortstermin: 'nicht bekannt', weitereOrtstermine: 'x' }]) assert.deepEqual(T.termine(o), []);
assert.equal(T.terminFuer(zweit, '2026-12-28'), '2027-01-12'); assert.equal(T.terminFuer(zweit, '2026-12-01'), '2026-12-01');
assert.equal(T.terminFuer(zweit, '2027-03-01'), '2027-01-12'); assert.equal(T.terminFuer([]), '');

// Monatsblatt
const dez = T.monat('2026-12', [{ datum: '2026-12-16', name: 'a' }, { datum: '2026-12-16', name: 'b' }, { datum: '2027-01-01', name: 'c' }]);
assert.equal(dez.spalten, 5); assert.deepEqual(dez.tage, ['Mo', 'Di', 'Mi', 'Do', 'Fr']); assert.equal(dez.wochen.length, 5);
assert.equal(dez.wochen[0][0].datum, '2026-11-30'); assert.equal(dez.wochen[0][0].drin, false); assert.equal(dez.wochen[4][4].datum, '2027-01-01');
assert.deepEqual(dez.wochen[2][2].eintraege.map(e => e.name), ['a', 'b']);
assert.equal(T.monat('2026-12', [{ datum: '2026-12-19' }]).spalten, 7, 'Termin am Samstag: Wochenende sichtbar');
const aug = T.monat('2026-08', []);   // 1.8.2026 ist ein Samstag
assert.equal(aug.wochen[0][0].datum, '2026-08-03'); assert.equal(aug.wochen.length, 5);
assert.equal(T.monat('2026-08', [{ datum: '2026-08-01' }]).wochen[0][5].datum, '2026-08-01');
assert.equal(T.monat('2027-02', []).wochen.length, 4);   // 1.2.2027 ist ein Montag
assert.equal(T.monatPlus('2026-12', 1), '2027-01'); assert.equal(T.monatPlus('2027-01', -1), '2026-12'); assert.equal(T.monatPlus('2026-06', 18), '2027-12');
assert.equal(T.monatName('2027-03'), 'März 2027'); assert.equal(T.alsMonat('2027-03-05'), '2027-03'); assert.equal(T.alsMonat('x'), '');
assert.equal(T.wochentag('2026-12-28'), 'Mo'); assert.equal(T.wochentag('2027-01-03'), 'So');
console.log('tisch: ok');
