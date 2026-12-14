// 1.68: Auszug fürs Handy (unterwegs/unterwegs-daten.js) – Ziel der Route, Telefonnummern, Termine, Packen/Auspacken,
// Löschdatum, fremde Daten abweisen, Größe für den QR-Code. Alle Werte erfunden. node tests/unterwegs.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const U = require(path.join(__dirname, '..', 'unterwegs', 'unterwegs-daten.js'));
const qrcode = require(path.join(__dirname, '..', 'vendor', 'qrcode', 'qrcode.js'));

(async () => {
  // Ziel der Route: Straße + PLZ/Ort, wenn erkennbar
  const z = (o, ort = 'Teststadt') => U.ziel(o, ort);
  assert.deepEqual(z('Einfamilienhaus, Musterstraße 12, 99999 Teststadt'), { ziel: 'Musterstraße 12, 99999 Teststadt', sicher: true });
  assert.deepEqual(z('Beispiel Wohnbau GmbH\nHauptstraße 12\n99999 Teststadt'), { ziel: 'Hauptstraße 12, 99999 Teststadt', sicher: true }, 'Arbeitszettel (RISKO, mehrzeilig)');
  assert.deepEqual(z('EFH, Musterstr. 1 99999 Teststadt'), { ziel: 'Musterstr. 1 99999 Teststadt', sicher: true }, 'Straße und Ort in einem Stück');
  assert.deepEqual(z('EFH; Beispielweg 3a; 99998 Beispielstadt'), { ziel: 'Beispielweg 3a, 99998 Beispielstadt', sicher: true });
  assert.deepEqual(z('Musterweg 3'), { ziel: 'Musterweg 3, Teststadt', sicher: false }, 'ohne PLZ: Schadenort dazu, nicht sicher');
  assert.deepEqual(z('Musterstr. 12, Teststadt'), { ziel: 'Musterstr. 12, Teststadt', sicher: false }, 'abgekürzte Straße ohne PLZ (Codex-Review #116)');
  assert.deepEqual(z('EFH; Beispielstr.3'), { ziel: 'Beispielstr.3, Teststadt', sicher: false });
  assert.deepEqual(z('99999 Teststadt'), { ziel: '99999 Teststadt', sicher: false }, 'ohne Straße nicht sicher');
  assert.deepEqual(z('EFH'), { ziel: 'Teststadt', sicher: false }, 'nichts erkennbar: Schadenort');
  assert.deepEqual(z(''), { ziel: 'Teststadt', sicher: false });
  assert.deepEqual(z(undefined, ''), { ziel: '', sicher: false });
  assert.equal(U.appleMapsLink('Musterstraße 12, 99999 Teststadt'), 'https://maps.apple.com/directions?destination=Musterstra%C3%9Fe%2012%2C%2099999%20Teststadt&mode=driving');
  assert.equal(U.kannAuspacken(), true, 'Node 18+ kann deflate-raw');
  assert.equal(U.mapsLink('Musterstraße 12, 99999 Teststadt'), 'https://www.google.com/maps/dir/?api=1&destination=Musterstra%C3%9Fe%2012%2C%2099999%20Teststadt');

  // Telefonnummern ab 6 Ziffern werden Links; kürzere Zahlen (Hausnummer, PLZ, Durchwahl) nicht
  assert.deepEqual(U.telefone('Regulierer: Herr Regel 09991234567\nASP: Frau Probe 0999 333444, 0999-12345 od. 12346'), [
    { text: 'Regulierer: Herr Regel ' }, { text: '09991234567', tel: 'tel:09991234567' }, { text: '\nASP: Frau Probe ' },
    { text: '0999 333444', tel: 'tel:0999333444' }, { text: ', ' }, { text: '0999-12345', tel: 'tel:099912345' }, { text: ' od. 12346' }]);
  assert.deepEqual(U.telefone('+49 999 1234567'), [{ text: '+49 999 1234567', tel: 'tel:+499991234567' }]);
  assert.deepEqual(U.telefone('+49 (0)999 123456'), [{ text: '+49 (0)999 123456', tel: 'tel:+49999123456' }], '(0) nach Landesvorwahl nicht wählen (Codex-Review #116)');
  assert.deepEqual(U.telefone('+49 ( 0 ) 999-123456'), [{ text: '+49 ( 0 ) 999-123456', tel: 'tel:+49999123456' }]);
  assert.deepEqual(U.telefone('Musterstraße 12, 99999 Teststadt'), [{ text: 'Musterstraße 12, 99999 Teststadt' }]);
  assert.deepEqual(U.telefone(''), []);
  // „/“ zwischen zwei ganzen Nummern trennt sie (Codex-Review #116); innerhalb einer Nummer (Vorwahl/Anschluss) nicht
  assert.deepEqual(U.telefone('Tel. 0999 123456 / 0999 654321'), [{ text: 'Tel. ' }, { text: '0999 123456', tel: 'tel:0999123456' }, { text: ' / ' },
    { text: '0999 654321', tel: 'tel:0999654321' }]);
  assert.deepEqual(U.telefone('0999123456/0999654321/0999777888'), [{ text: '0999123456', tel: 'tel:0999123456' }, { text: '/' },
    { text: '0999654321', tel: 'tel:0999654321' }, { text: '/' }, { text: '0999777888', tel: 'tel:0999777888' }]);
  assert.deepEqual(U.telefone('Büro 0999/123456'), [{ text: 'Büro ' }, { text: '0999/123456', tel: 'tel:0999123456' }]);
  assert.deepEqual(U.telefone('0999 / 123456'), [{ text: '0999 / 123456', tel: 'tel:0999123456' }]);

  // Termine: Termin 1 und weitere, nach Datum; ohne gültiges Datum oder Kennung nicht; Uhrzeit nur HH:MM
  const pj = { ortstermin: '2026-12-15', ortsterminUhrzeit: '09:30', ortsterminBezeichnung: 'Erstbegehung',
    weitereOrtstermine: [{ id: 't3', datum: '2026-12-22', uhrzeit: '14:00', bezeichnung: 'Freimessung' }, { id: 't2', datum: '2026-12-18', bezeichnung: 'Nachbeprobung' },
      { id: 't4', datum: '' }, { id: 'x', datum: '2026-12-30' }, null, { id: 't5', datum: '2026-12-31', uhrzeit: '25:00' }] };
  assert.deepEqual(U.termine(pj), [['2026-12-15', '09:30', 'Erstbegehung'], ['2026-12-18', '', 'Nachbeprobung'], ['2026-12-22', '14:00', 'Freimessung'], ['2026-12-31', '', '']]);
  assert.deepEqual(U.termine({ ortstermin: 'unbekannt' }), []);
  assert.deepEqual(U.naechster(U.termine(pj), '2026-12-16'), ['2026-12-18', '', 'Nachbeprobung'], 'der erste ab heute');
  assert.deepEqual(U.naechster(U.termine(pj), '2027-02-01'), ['2026-12-31', '', ''], 'alle vorbei: der letzte');
  assert.equal(U.naechster([], '2026-12-16'), null);
  assert.equal(U.wochentag('2026-12-15'), 'Di');

  // Auszug: leere Angaben fallen weg, Versicherer nur, wenn er vom Auftraggeber abweicht
  const a = U.auszug({ nr: '26.0301', ort: 'Teststadt' }, { ...pj, objekt: 'Einfamilienhaus, Musterstraße 12, 99999 Teststadt', auftraggeber: 'Muster Versicherung AG',
    versicherer: 'Muster Versicherung AG', schadendatum: 'unbekannt', schadenereignis: '  Brand in der Küche  ', kontakte: 'ASP: Frau Probe 0999 333444', notizen: '',
    versicherungsnehmer: 'Familie Beispiel', fremdesFeld: 'bleibt draußen' }, [['Jetzt dran', 'Ortstermin'], ['Proben', ''], ['', 'x']], '2026-12-14T16:00:00.000Z');
  assert.deepEqual(a, {
    f: 'su1', n: '26.0301', o: 'Teststadt', s: '2026-12-14T16:00:00.000Z', t: U.termine(pj), a: 'Einfamilienhaus, Musterstraße 12, 99999 Teststadt',
    z: 'Musterstraße 12, 99999 Teststadt', zs: 1,
    d: [['Schadenereignis', 'Brand in der Küche'], ['Schadendatum', 'nicht bekannt'], ['Auftraggeber', 'Muster Versicherung AG']],
    k: [['Ansprechpartner', 'ASP: Frau Probe 0999 333444'], ['Versicherungsnehmer', 'Familie Beispiel']],
    st: [['Jetzt dran', 'Ortstermin']] });
  const leer = U.auszug({ nr: '26.0302', ort: '' }, {}, [], '2026-12-14T16:00:00.000Z');
  assert.deepEqual(leer, { f: 'su1', n: '26.0302', s: '2026-12-14T16:00:00.000Z', zs: 0 });
  assert.ok(U.pruefen(a) && U.pruefen(leer));

  // Packen und Auspacken: gleich zurück; fremde, kaputte oder falsche Daten → null
  const p = await U.packen(a);
  assert.match(p, /^p=1\.[0-9A-Z$*+\-./:]+$/, 'nur Zeichen des QR-Alphanumerik-Modus ohne Leerzeichen und %');
  assert.deepEqual(await U.auspacken('#' + p), a);
  assert.deepEqual(await U.auspacken(p), a);
  for (const x of ['', '#', '#p=1.', '#p=1.abc', '#p=1.ABCD', '#p=1.:::', '#p=2.' + p.slice(4), '#p=1.<script>', '#' + p.slice(0, -6), '#' + p.slice(0, -1)]) assert.equal(await U.auspacken(x), null, JSON.stringify(x));
  const fremd = async o => U.auspacken('#' + await U.packen(o));
  assert.equal(await fremd({ ...a, f: 'anders' }), null);
  assert.equal(await fremd({ ...a, n: '../x' }), null);
  assert.equal(await fremd({ ...a, t: [['2026-12-15', 9, '']] }), null);
  assert.equal(await fremd({ ...a, no: { html: '<b>' } }), null);
  assert.equal(await fremd([1, 2]), null);
  const umlaute = { ...leer, no: 'Schlüssel bei Frau Groß – Tür öffnen ✓' };
  assert.deepEqual(await fremd(umlaute), umlaute, 'UTF-8 bleibt');

  // Löschen: letzter Termin + 30 Tage; ohne Termin ab dem Holen
  assert.equal(U.loeschenAm(a, '2026-12-14T16:00:00Z'), '2027-01-30');
  assert.equal(U.loeschenAm(leer, '2026-12-14T16:00:00Z'), '2027-01-13');
  assert.equal(U.loeschenAm(leer, ''), '');

  // Größe: ein voller Auszug (lange Notizen, alle Beteiligten) passt in einen QR-Code, der vom Bildschirm noch gut scanbar ist
  const voll = U.auszug({ nr: '26.0303', ort: 'Beispielstadt' }, {
    objekt: 'Mehrfamilienhaus mit Gewerbe\nBeispielweg 3\n99998 Beispielstadt', auftraggeber: 'Beispiel Versicherung AG, z. Hd. Frau Muster, Versicherungsplatz 1, 99997 Beispielstadt',
    versicherer: 'Beispiel Versicherung AG', schadennummer: 'SN-0000-5678-AB', schadenereignis: 'Kellerbrand, Rußniederschlag im Treppenhaus bis zum 3. OG', schadendatum: '2026-11-24',
    nutzung: 'Wohnen', brandgut: 'Kunststoffe/PVC', ortstermin: '2026-12-01', ortsterminUhrzeit: '10:00', auftragsdatum: '2026-11-26', sachverstaendiger: 'Dr. S. Kasper',
    weitereOrtstermine: [{ id: 't2', datum: '2026-12-16', uhrzeit: '08:30', bezeichnung: 'Nachbeprobung' }],
    kontakte: 'Regulierer: Herr Regel 09991234567\nAnrufer: Herr Verwalter 0999 777888\nASP: Frau Hausmeisterin 0999 444555, Herr Mieter 0999 666777',
    versicherungsnehmer: 'Eigentümergemeinschaft Beispielweg 3, Verwalterweg 3, 99998 Beispielstadt', sachverstaendigerBeteiligt: 'Gutachterbüro Probe GmbH, Prüfweg 5, 99996 Probstadt, 0999-12345',
    sanierung: 'Reinigung Muster GmbH, Industriestraße 8, 99995 Werkstadt, 0999 22233',
    notizen: 'Nachbeprobung nach Reinigung: Treppenhaus EG bis 3. OG, Keller (Heizungsraum, Flur, Abstellräume). Zugang über den Hof, Schlüssel bei der Hausverwaltung abholen. Achtung Hund im Hof, vorher bei Frau Hausmeisterin anrufen. Proben: Wischproben PAK an Decke und Wand, Brandgeruch je Raum.' },
    [['Jetzt dran', 'Nachbeprobung'], ['Proben', 'Proben erfasst · Laborauftrag 02.12.2026'], ['Fotos', '46 Fotos, Bilddokumentation erstellt'], ['Labor', 'Ergebnisse übernommen'], ['Plan', 'Probenplan angelegt']],
    '2026-12-14T16:00:00.000Z');
  const url = 'https://kaspersebastian83-dot.github.io/Projektzentrale/unterwegs/#' + await U.packen(voll);
  const [anfang, daten] = U.qrTeile(url);
  assert.equal(anfang + daten, url); assert.ok(anfang.endsWith('/unterwegs/#p=1.'));
  assert.deepEqual(U.qrTeile('https://x/'), ['https://x/', '']);
  const q = qrcode(0, 'L'); q.addData(anfang, 'Byte'); q.addData(daten, 'Alphanumeric'); q.make();
  assert.ok(q.getModuleCount() <= 109, `QR-Code ${q.getModuleCount()} Module – zu dicht für den Bildschirm`);   // Version 23 = 109 Module
  // dieselben Daten als Base64 im Byte-Modus wären deutlich dichter (Grund für Base43)
  const b64 = anfang + 'A'.repeat(Math.ceil(daten.length * 2 / 3 * 4 / 3));   // gleiche Byte-Zahl als Base64
  const q64 = qrcode(0, 'L'); q64.addData(b64, 'Byte'); q64.make();
  assert.ok(q.getModuleCount() < q64.getModuleCount());
  console.log(`Unterwegs: Ziel, Telefon, Termine, Auszug, Packen, Löschen OK; voller Auszug ${url.length} Zeichen → QR ${q.getModuleCount()}×${q.getModuleCount()} (L)`);
})().catch(e => { console.error(e); process.exit(1); });
