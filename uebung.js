/* Spektron – Übung „Lernen durch Machen“ (reine Rechnung; liest und schreibt nichts selbst).
   Ein erfundener Brandschaden in einem eigenen Übungsordner UNTER dem freigegebenen Archivordner:
     <Archiv>/_Spektron-Uebung/Übung <Kürzel>/26.99NN ÜBUNG Musterstraße Musterstadt <Kürzel>/
   Das echte Archiv sieht davon nur den Ordner „_Spektron-Uebung“ (kein Projektnummer-Schema → zählt nirgends mit).
   Die Projektzentrale schaltet den gemeinsamen Archiv-Griff (IndexedDB „mosaik-suite“/„kv“/„archiv“) auf den Übungsordner;
   alle Apps folgen ohne eigene Änderung. Der echte Griff liegt solange unter „archiv-echt“.
   Hier: Name und Nummer der Runde, Projektdaten, LabelKit-Datei aus der Vorlage, Fotoliste, Grundriss, Löschregel, Erkennung,
   ab 1.62 die Zeitdatei des erfundenen Probenehmers „MUSTER“ (BelegKit).
   Läuft im Browser (globalThis.Uebung) und in Node (module.exports, für tests/uebung.cjs). Keine Abhängigkeiten. */
(function(root){
'use strict';

const ORDNER = '_Spektron-Uebung';                     // im echten Archiv – einziger neuer Eintrag dort
const ORT = 'ÜBUNG Musterstraße Musterstadt';          // Schadenort im Ordnernamen
const NR_JJ = '26', NR_VOR = '99';                      // Projektnummern 26.9901 … 26.9999
const RUNDE_RE = /^26\.99(\d\d) ÜBUNG /;              // Name einer Runde (Löschregel, Bedingung 2)
const NR_RE = /^26\.99(\d\d)(?:[\s_-]|$)/;             // jede Nummer 26.99NN im Übungsordner gilt als vergeben
const VORLAGE_NR = '26.9901', VORLAGE_DATUM = '25.11.2026';   // Werte in der von LabelKit geschriebenen Vorlage
const nfc = s => String(s == null ? '' : s).normalize('NFC');

/** Ordner je Person im Übungsordner: „Übung Ric“. Fehler bei einem Kürzel, das Windows im Ordnernamen nicht hält. */
function personOrdner(kuerzel){
  const k = nfc(kuerzel).trim();
  if (!k) throw Error('Ohne Kürzel keine Übung – oben „Ich bin …“ wählen.');
  if (/[.\s]$/.test(k) || /[\\/:*?"<>|]/.test(k)) throw Error(`Das Kürzel „${k}“ passt nicht in einen Ordnernamen.`);
  return 'Übung ' + k;
}
const nummer = nn => `${NR_JJ}.${NR_VOR}${String(nn).padStart(2, '0')}`;
/** Ordnername der Runde: „26.9901 ÜBUNG Musterstraße Musterstadt Ric“. */
function rundenName(nn, kuerzel){
  if (!(Number.isInteger(nn) && nn >= 1 && nn <= 99)) throw Error('Übungsnummer außerhalb 01–99.');
  personOrdner(kuerzel);
  return `${nummer(nn)} ${ORT} ${nfc(kuerzel).trim()}`;
}
/** Nächste Nummer: eins über der höchsten, die je vergeben wurde – im Ordner (jeder Name „26.99NN …“) oder laut Zähler
    (zuletzt, im Browser gemerkt; nach „Übung zurücksetzen“ ist der Ordner leer, die Nummer soll trotzdem neu sein – U4).
    Lücken werden nicht wieder belegt. Über 99: { voll: true }. */
function naechsteNummer(namen, zuletzt){
  let max = Number.isInteger(+zuletzt) && +zuletzt > 0 ? Math.min(+zuletzt, 99) : 0;
  for (const n of namen || []){ const m = NR_RE.exec(nfc(n)); if (m) max = Math.max(max, +m[1]); }
  return max >= 99 ? { voll: true, nn: null } : { voll: false, nn: max + 1 };
}
const VOLL_TEXT = 'Alle Übungsnummern 26.9901 bis 26.9999 sind verbraucht. Bitte den Betreuer fragen.';

/** Datum JJJJ-MM-TT, tage vor heute (Ortszeit). */
function vorTagen(heute, tage){
  const d = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() - tage);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const deDatum = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

/** Projektdaten der Runde (Plan Abschnitt 4): alle Pflichtangaben, „ÜBUNG“ in Objekt, Auftraggeber, Versicherer, VN, Schaden-Nr.;
    uebung: true (nur daran erkennt die Löschregel eine Runde). sachverstaendiger = Name aus der Mitarbeiterliste. */
function projektdaten(nn, heute, sachverstaendiger){
  const n2 = String(nn).padStart(2, '0');
  return {
    objekt: 'ÜBUNG – Einfamilienhaus, Musterstraße 12, 12345 Musterstadt',
    nutzung: 'Wohnen',
    auftraggeber: 'ÜBUNG – Muster-Versicherung AG (erfunden), Beispielallee 1, 12345 Musterstadt',
    versicherer: 'ÜBUNG – Muster-Versicherung AG (erfunden)',
    schadennummer: 'ÜBUNG-00' + n2,
    schadenereignis: 'Küchenbrand im Erdgeschoss (Übungsfall)',
    brandgut: 'Küche/Lebensmittel',
    schadendatum: vorTagen(heute, 8),
    ortstermin: vorTagen(heute, 5),
    sachverstaendiger: String(sachverstaendiger || '').trim(),
    auftragsdatum: vorTagen(heute, 7),
    versicherungsnehmer: 'ÜBUNG – Familie Muster (erfunden), Musterstraße 12, 12345 Musterstadt',
    notizen: 'Übungsprojekt aus dem Handbuch – alles erfunden. Nichts davon an Labor, Kunden oder Büro geben.',
    uebung: true,
  };
}

/** LabelKit-Datei der Runde aus der Vorlage (von LabelKit selbst geschrieben): nur Projektnummer, Projektnummer-Felder,
    Datum (Probenahme, Brandgeruch) und gespeichertAm ersetzt – alles andere bleibt Zeichen für Zeichen, wie LabelKit es schrieb.
    1.63 (Z-T10): Das Probenahmedatum (Feld „datum“ einer Probe) kommt als JJJJ-MM-TT – so speichert LabelKit neue Proben
    (setDatumValue/neuesProbenDatum); bis 1.62 stand dort TT.MM.JJJJ wie in älteren LabelKit-Dateien. „brandgeruchDatum“ bleibt
    TT.MM.JJJJ – so schreibt LabelKit es selbst (fmtDatum). Laufende Runden bleiben, wie sie sind (die Datei wird nur beim Anlegen geschrieben). */
function labelkitDaten(vorlage, nr, ortsterminIso, jetzt){
  const datum = deDatum(ortsterminIso);
  const ersetzen = (v, k) => Array.isArray(v) ? v.map(x => ersetzen(x))
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([kk, x]) => [kk, ersetzen(x, kk)]))
    : v === VORLAGE_NR ? nr : v === VORLAGE_DATUM ? (k === 'datum' ? ortsterminIso : datum) : v;
  const o = ersetzen(vorlage);
  o.gespeichertAm = (jetzt || new Date()).toISOString();
  return o;
}
const labelkitDatei = nr => nr + '_Daten.json';   // wie LabelKit (projektdateiName)

/** Acht Übungsfotos: Dateinamen wie von einer Kamera am Ortstermin, Motiv als Aufschrift. */
const MOTIVE = [
  ['Außenansicht mit Hausnummer', '#8aa0b4'], ['Küche Übersicht', '#6d5d52'], ['Küche Decke verrußt', '#3e3a38'], ['Küche Wand B', '#5a514b'],
  ['Flur Wand A', '#9b8f80'], ['Wohnzimmer', '#a99b86'], ['Gäste-WC Referenz', '#c9c4bb'], ['Fliesenkleber Wand A', '#b7aea0'],
];
function fotos(ortsterminIso){
  const tag = ortsterminIso.replace(/-/g, '');
  return MOTIVE.map(([motiv, farbe], i) => ({ datei: `IMG_${tag}_${1000 + i}.jpg`, motiv, farbe }));
}
/** Foto zeichnen (Canvas 2D, nur Browser). Leicht strukturierter Hintergrund, damit die Datei nach einem Foto aussieht (≈ 50 KB). */
function fotoZeichnen(ctx, foto, w, h, nr){
  let s = 1 + (nr || 0) * 7919; const zufall = () => (s = (s * 16807) % 2147483647) / 2147483647;
  ctx.fillStyle = foto.farbe; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++){ const g = Math.floor(zufall() * 60) - 30; ctx.fillStyle = `rgba(${g > 0 ? 255 : 0},${g > 0 ? 255 : 0},${g > 0 ? 255 : 0},${Math.abs(g) / 220})`;
    ctx.fillRect(zufall() * w, zufall() * h, 8 + zufall() * 90, 8 + zufall() * 60); }
  ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.fillRect(0, h * 0.34, w, h * 0.34);
  ctx.fillStyle = '#b3261e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(h * 0.15)}px Arial, sans-serif`; ctx.fillText('ÜBUNG', w / 2, h * 0.45);
  ctx.fillStyle = '#1d2a33'; ctx.font = `${Math.round(h * 0.05)}px Arial, sans-serif`; ctx.fillText(foto.motiv, w / 2, h * 0.59);
  ctx.font = `${Math.round(h * 0.028)}px Arial, sans-serif`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left';
  ctx.fillText('Erfundenes Übungsfoto – Musterstraße 12, Musterstadt', w * 0.03, h * 0.95);
}

/* 1.63 (Nebentour „Zweiter Ortstermin“, Z-T4): Fotos für Termin 2 – erst auf Knopfdruck im Übungsband, weil das Datum von Termin 2
   erst am Tag der Nebentour feststeht. Unterordner „Fotos/fotos <Kürzel> <TT.MM>“ – FotoKit 2.7 schlägt den Termin dann nach dem
   „Datum im Ordnernamen“ vor; vier Fotos IMG_<JJJJMMTT>_2000…2003.jpg (Freimessung nach der Sanierung, Aufschrift „ÜBUNG“). */
const MOTIVE_TERMIN2 = [
  ['Küche nach der Sanierung', '#c8c2b6'], ['Küche Decke gereinigt', '#d9d6cf'], ['Küche Wand B gereinigt', '#cfc8bb'], ['Flur Wand A gereinigt', '#ddd5c6'],
];
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const isoGueltig = s => { if (typeof s !== 'string' || !ISO_RE.test(s)) return false; const d = new Date(s + 'T12:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s; };
/** Termin 2 aus den Projektdaten: der erste weitere Ortstermin (Reihenfolge = Nummer, Kennung t2, t3 … wie ortstermine.js liste) –
    nur mit gültigem Datum JJJJ-MM-TT. Sonst null (kein Knopf). */
function termin2(pj){
  const l = pj && Array.isArray(pj.weitereOrtstermine) ? pj.weitereOrtstermine : [];
  const t = l.find(e => e && typeof e === 'object' && (/^t(\d+)$/.exec(String(e.id)) || [])[1] >= 2);
  return t && isoGueltig(t.datum) ? { id: String(t.id), datum: t.datum, bezeichnung: String(t.bezeichnung || '').trim() } : null;
}
/** Ordner und Fotos für Termin 2: { ordner: „fotos Ric 02.12“, fotos: [{ datei, motiv, farbe }] }. Fehler ohne gültiges Datum oder Kürzel. */
function fotosTermin2(termin, kuerzel){
  if (!termin || !isoGueltig(termin.datum)) throw Error('Termin 2 hat kein gültiges Datum.');
  personOrdner(kuerzel);   // gleiches Kürzel wie der Übungsordner (wirft bei einem Kürzel, das nicht in einen Ordnernamen passt)
  const tag = termin.datum.replace(/-/g, '');
  return { ordner: `fotos ${nfc(kuerzel).trim()} ${termin.datum.slice(8, 10)}.${termin.datum.slice(5, 7)}`,
    fotos: MOTIVE_TERMIN2.map(([motiv, farbe], i) => ({ datei: `IMG_${tag}_${2000 + i}.jpg`, motiv, farbe })) };
}

/** Grundriss EG der Übung (SVG): Küche, Flur, Wohnzimmer, Gäste-WC – alle Proben liegen im EG. */
const GRUNDRISS_DATEI = 'Grundriss EG ÜBUNG.svg';
function grundrissSvg(){
  const raum = (x, y, b, h, name) => `<rect x="${x}" y="${y}" width="${b}" height="${h}" fill="#fff" stroke="#222" stroke-width="8"/>`
    + `<text x="${x + b / 2}" y="${y + h / 2}" font-family="Arial, sans-serif" font-size="30" text-anchor="middle" dominant-baseline="middle" fill="#444">${name}</text>`;
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="860" viewBox="0 0 1200 860">'
    + '<rect width="1200" height="860" fill="#fff"/>'
    + raum(60, 60, 460, 340, 'Küche') + raum(520, 60, 620, 560, 'Wohnzimmer') + raum(60, 400, 460, 220, 'Flur') + raum(60, 620, 260, 160, 'Gäste-WC')
    + '<rect x="320" y="620" width="200" height="160" fill="#f3f3f3" stroke="#222" stroke-width="8"/>'
    + '<text x="420" y="700" font-family="Arial, sans-serif" font-size="22" text-anchor="middle" dominant-baseline="middle" fill="#888">Treppe</text>'
    + '<text x="60" y="830" font-family="Arial, sans-serif" font-size="26" fill="#b3261e">ÜBUNG – erfundener Grundriss EG, Musterstraße 12</text>'
    + '</svg>\n';
}

/** Löschregel für „Übung zurücksetzen“. Gelöscht wird ein Ordner nur, wenn ALLE drei Bedingungen gelten:
    (1) er liegt direkt in „_Spektron-Uebung/Übung <eigenes Kürzel>/“ – pfad = Weg ab dem echten Archivordner (resolve), mit dem Ordner selbst;
    (2) er heißt „26.99NN ÜBUNG …“; (3) seine „_Spektron/_Projekt.json“ hat uebung: true (genau true).
    → { ok, grund } – grund erklärt, warum ein Ordner bleibt. */
function loeschbar(e){
  const pfad = Array.isArray(e && e.pfad) ? e.pfad.map(nfc) : null;
  let eigen; try{ eigen = personOrdner(e && e.kuerzel); }catch(x){ return { ok: false, grund: x.message }; }
  if (!pfad || pfad.length !== 3 || pfad[0] !== ORDNER || pfad[1] !== nfc(eigen)) return { ok: false, grund: `liegt nicht direkt in „${ORDNER}/${eigen}“` };
  if (e.art && e.art !== 'directory') return { ok: false, grund: 'ist kein Ordner' };
  if (!RUNDE_RE.test(pfad[2])) return { ok: false, grund: 'heißt nicht „26.99NN ÜBUNG …“' };
  if (!e.pj || e.pj.uebung !== true) return { ok: false, grund: 'Projektdaten ohne Übungs-Kennzeichen' };
  return { ok: true, grund: '' };
}

/** Liegt der aktuelle Archiv-Griff im Übungsordner?
    pfad = echt.resolve(aktuell) (Weg ab dem echten Archiv) → genau [„_Spektron-Uebung“, „Übung <Kürzel>“] = sicher.
    Ohne echten Griff (pfad null): nur vermutet – Ordnername „Übung …“ und darin mindestens eine Runde „26.99NN ÜBUNG …“.
    → null | { kuerzel, sicher } */
function erkennen({ pfad, name, kinder }){
  const ist = n => /^Übung \S/.test(nfc(n)) ? nfc(n).slice(6).trim() : null;
  if (Array.isArray(pfad)){
    if (pfad.length === 2 && nfc(pfad[0]) === ORDNER && ist(pfad[1])) return { kuerzel: ist(pfad[1]), sicher: true };
    return null;
  }
  if (ist(name) && (kinder || []).some(k => RUNDE_RE.test(nfc(k)))) return { kuerzel: ist(name), sicher: false };
  return null;
}
/** Liste „zuletzt“ ohne Übungsprojekte (Namen aus dem Übungsordner und jede Runde „26.99NN ÜBUNG …“). Format bleibt: Liste von Namen. */
function zuletztOhne(zuletzt, namenImUebungsordner){
  if (!Array.isArray(zuletzt)) return zuletzt;
  const weg = new Set((namenImUebungsordner || []).map(nfc));
  return zuletzt.filter(n => !(typeof n === 'string' && (weg.has(nfc(n)) || RUNDE_RE.test(nfc(n)))));
}

/* Kopien beim Anlegen einer Runde (frisch je Runde; fehlt eine im Archiv, kommt auch die alte Kopie im Übungsordner weg).
   Byte-gleich, nur Richtung Archiv → Übungsordner. 1.62: auch die BelegKit-Einstellungen (Positionen, Zuordnung der Proben,
   Sätze für 3.002) – ohne sie rechnet BelegKit in der Übung mit seiner eingebauten Vorgabe (B-T2).
   NICHT kopiert (U10): _Spektron-Unterschriften, _TeamKit, _LagerKit, _LexiKit. */
const KOPIEN = ['_Spektron-Mitarbeiter.json', '_Spektron-Skalen.json', '_Spektron-BerichtKit.json', '_AufwandKit-Einstellungen.json'];

/* 1.62: erfundener Probenehmer „MUSTER“ (B-T3). Je Runde eine Zeitdatei im BelegKit-Ort des Übungsprojekts, genau im Format, das
   BelegKits Zeitspeicher (time-store.js, validate) prüft: format/version, projekt = Projektnummer, kuerzel = Dateiname, Einträge mit id.
   Eine Zeile Ortstermin am Ortstermin der Runde, Rolle Probenehmer, 5 Std., keine km (Fahrgemeinschaft), 1 Spesentag; keine Übernachtung. */
const MUSTER_KUERZEL = 'MUSTER';
const MUSTER_DATEI = 'Aufwand_' + MUSTER_KUERZEL + '.json';   // wie BelegKit: Aufwand_<KÜRZEL>.json
function musterZeiten(nr, ortsterminIso){
  if (!/^26\.99\d\d$/.test(String(nr))) throw Error('Zeitdatei des Probenehmers nur für eine Übungsrunde (26.99NN).');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ortsterminIso))) throw Error('Ortstermin der Runde fehlt (JJJJ-MM-TT).');
  return { format: 'aufwandkit-zeiten', version: 1, projekt: nr, kuerzel: MUSTER_KUERZEL,
    eintraege: [{ id: 'uebung-pn-1', datum: ortsterminIso, art: 'ort', rolle: 'Probenehmer', stunden: '5', km: '', spesen: '1', hotelAnzahl: '', hotelBetrag: '',
      notiz: 'ÜBUNG – vorbereitet (erfundener Probenehmer)' }] };
}
/** Dateiinhalt in BelegKits Schreibweise (JSON mit zwei Leerzeichen, Zeilenumbruch am Ende); ohne die Felder, die BelegKit selbst
    beim Speichern ergänzt (geaendert …) – sein Zeitspeicher verlangt sie nicht. */
const musterZeitenText = (nr, ortsterminIso) => JSON.stringify(musterZeiten(nr, ortsterminIso), null, 2) + '\n';
/** Kürzel-Schutz: Hat eine Person der Mitarbeiterliste „MUSTER“ als App-Kürzel (oder, falls das App-Kürzel fehlt, als Ordnerkürzel –
    dann tippt sie es in BelegKit vermutlich selbst ein), wird keine Zeitdatei angelegt – sonst öffnete BelegKit sie als deren „Meine Zeiten“.
    ma = gelesene Mitarbeiterliste ({ format: 'spektron-mitarbeiter', personen: [...] }) oder null (keine Liste → niemand kann kollidieren).
    Eine Liste in anderem Format oder ohne Personen-Liste gilt wie in der Projektzentrale (maLesen) als nicht lesbar → keine Datei (Codex).
    Groß/klein egal.
    lokal = Kürzel, die BelegKit in diesem Browser als „Ihr Kürzel“ nimmt (localStorage „mosaik-kuerzel“, „aufwandkit-kuerzel“ –
    von Hand getippt, mit LabelKit geteilt); steht dort „MUSTER“, ebenfalls keine Datei (Review). */
function musterErlaubt(ma, lokal){
  if (ma != null && (typeof ma !== 'object' || ma.format !== 'spektron-mitarbeiter' || !Array.isArray(ma.personen))) return false;
  const pers = ma ? ma.personen : [];
  const gleich = v => typeof v === 'string' && nfc(v).trim().toUpperCase() === MUSTER_KUERZEL;
  if ((Array.isArray(lokal) ? lokal : []).some(gleich)) return false;
  return !pers.some(p => p && (gleich(p.appKuerzel) || (!String(p.appKuerzel || '').trim() && gleich(p.ordnerKuerzel))));
}

const api = Object.freeze({ ORDNER, ORT, RUNDE_RE, VORLAGE_NR, VORLAGE_DATUM, KOPIEN, GRUNDRISS_DATEI, VOLL_TEXT, MOTIVE, MOTIVE_TERMIN2, MUSTER_KUERZEL, MUSTER_DATEI,
  personOrdner, nummer, rundenName, naechsteNummer, vorTagen, deDatum, projektdaten, labelkitDaten, labelkitDatei, fotos, termin2, fotosTermin2, fotoZeichnen, grundrissSvg,
  loeschbar, erkennen, zuletztOhne, musterZeiten, musterZeitenText, musterErlaubt });
root.Uebung = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
