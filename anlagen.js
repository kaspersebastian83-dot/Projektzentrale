/* BerichtKit – Anlagen zum Bericht: erkennen, was im Projektordner liegt, und in fester Hausreihenfolge nummerieren.
   Ohne Browserteile (in Node testbar). Kennt nur Arten von Anlagen und wo die Apps sie ablegen – nichts über Asbest;
   welche Arten ein Bericht erwartet, sagt das Profil (PROFILE).
   Hausreihenfolge (Basti, 30.10.2026): Anlage 1 = Prüfbericht(e) (mehrere zählen hoch), dann Bilddokumentation, dann Probenplan.
   Ergebniskarte, Raumbuch, Wandansichten und die Word-„Anlage Probenahme“ aus PlanKit sind optional: gefunden und angeboten,
   aber nicht vorgehakt; angehakt bekommen sie die Nummern danach. Eine Anlage aus mehreren Dateien (Bilddoku in Teilen,
   Probenplan je Geschoss) ist eine Anlage. Veraltete Anlagen: Hinweis und nicht vorgehakt.
   Brandbericht (Profil „brand“, ab 1.12.0): dieselben Arten wie der Asbestbericht. Die Anlage „Sensorische Prüfung auf
   Brandgeruch“ aus der Projektzentrale (1.12.0–1.24.x feste Anlage) gibt es ab 1.25.0 nicht mehr – die Einzelbewertungen stehen
   als Tabelle in 5.6 des Berichts (Basti, 27.11.2026). */
(function (root) {
'use strict';

const s = v => (v == null ? '' : String(v)).trim();
const nfc = v => s(v).normalize('NFC');
const TOLERANZ = 5000;   // ms – Dateizeiten verschiedener Programme/Rechner

/** Arten: titel = Zeile im Anlagenverzeichnis, app/link = wo sie entsteht */
const ARTEN = Object.freeze({
  pruefbericht:  { titel: 'Prüfbericht', app: 'ResultKit' },
  bilddoku:      { titel: 'Bilddokumentation', app: 'FotoKit', link: '../Bildumbenenner/', ziel: 'bildumbenenner' },
  probenplan:    { titel: 'Probenplan', app: 'PlanKit', link: '../Probenplan/', ziel: 'plankit' },
  ergebniskarte: { titel: 'Ergebniskarte', app: 'PlanKit', link: '../Probenplan/', ziel: 'plankit' },
  raumbuch:      { titel: 'Raumbuch', app: 'PlanKit', link: '../Probenplan/', ziel: 'plankit' },
  wandansichten: { titel: 'Wandansichten (Bohrkerne)', app: 'PlanKit', link: '../Probenplan/', ziel: 'plankit' },
  probenahme:    { titel: 'Probenahme und Laborergebnisse (PlanKit)', app: 'PlanKit', link: '../Probenplan/', ziel: 'plankit' },
  sonstiges:     { titel: 'Anlage' },
});
/** fest: in dieser Reihenfolge nach den Prüfberichten, vorgehakt wenn gefunden und aktuell; optional: danach, nie vorgehakt */
const PROFILE = Object.freeze({
  asbest: { fest: ['bilddoku', 'probenplan'], optional: ['ergebniskarte', 'raumbuch', 'wandansichten', 'probenahme'] },
  // Brandbericht: Prüfberichte (Chlorid, PAK, Asbest/KMF – Reihenfolge gibt der Bericht vor), Bilddokumentation, Probenplan
  // (ab 1.25.0 ohne die Anlage Brandgeruch der Projektzentrale – die Tabelle steht in 5.6)
  brand: { fest: ['bilddoku', 'probenplan'], optional: ['ergebniskarte', 'raumbuch', 'wandansichten', 'probenahme'] },
});

/* ---------- Erkennen ----------
   eingabe = { ordnerName, fotos:[{name,t}] (Fotos/), plaene:[{name,t}] (Pläne/), mitteilungen:[{name,t}] (Mitteilungen/),
               protokoll: Text von _Anlagen-Protokoll.txt | null, fk: _Bildumbenenner.json | null, plan: {name,t,sha} | null (.probenplan) }
   Ergebnis: { <art>: { art, dateien:['Fotos/…'], t, key, veraltet:true|false|null, grund, unvollstaendig, nrImDokument, nrQuelle, details } } */
const TEIL = /[_ -]+Teil[_ ](\d+)[_ ]von[_ ](\d+)(?=\.pdf$)/i;
const KOPIE = / \((\d+)\)(?=\.[a-z]+$)/i;
const zeit = v => { const t = Date.parse(s(v)); return Number.isFinite(t) ? t : null; };
/** Schlüssel für die eigene Wahl: Dateien + Stand – eine neu erzeugte Fassung unter gleichem Namen gilt als neue Anlage */
const schluessel = (dateien, t) => dateien.join('|') + '@' + (+t || 0);
const anlageNr = v => { const m = /(\d+)/.exec(s(v)); return m ? +m[1] : null; };

/** Bilddokumentation aus FotoKit: Fotos/Bilddokumentation_<Nr>_<Ort>_<Datum>[ (k)][_Teil_i_von_n].pdf (ältere: „… - Teil 1 von 2.pdf“);
    über das ZIP für eine KI erstellt: <Projektnummer>_<Anlage>_Bilddokumentation[_Teil_i_von_n].pdf */
const BILDDOKU = /^Bilddokumentation(?![a-zäöüß]).*\.pdf$|[_ ]Bilddokumentation(?:[_ -]+Teil[_ ]\d+[_ ]von[_ ]\d+)?\.pdf$/i;
/* Projektnummer im Dateinamen (26.0512, 2–6 Stellen wie spektron-ordner.js). m9 (Audit 10.11.2026): Eine Bilddokumentation, deren
   Name ein anderes Projekt nennt, wird nie Anlage (Hinweis, wie beim Probenplan); ohne Nummer im Namen und ohne FotoKit-Vermerk ist
   nicht prüfbar, zu welchem Projekt sie gehört → gefunden, aber nicht vorgehakt. */
const NR_IM_NAMEN = /(?<![\d.])(\d{2}\.\d{2,6})(?![\d])/;
/* o15 (Audit 11.11.2026): BerichtKit prüft selbst, ob die Bilddokumentation hinter Fotos oder Deckblatt zurückliegt – FotoKit (ab 2.1.0)
   vermerkt „Doku geändert“ dafür erst mit seinem nächsten Speichern. Dieselben Regeln wie FotoKit: Bildendungen und Hilfsnamen wie
   FotoKit beim Einlesen (IMG_EXT, TMP_PREFIX, „~umb_“), Deckblattfelder wie applyPJ (PJ_MAP ohne Sachverständige(n); nur gefüllte
   Felder aus _Projekt.json zählen). Nur ein Hinweis (offener Punkt o15): ein unter demselben Namen ersetztes Foto sieht BerichtKit nicht,
   ältere FotoKit-Dateien ohne „bestand“ prüfen nur das Deckblatt, Auftraggeber/Schaden-Nr. vergleicht FotoKit auch nicht. */
const FK_BILD = /\.(jpe?g|png|webp|gif|bmp|tiff?|hei[cf])$/i, FK_HILFE = /^(umb-tmp_|~umb_)/;
const FK_DECKBLATT = [['objekt', 'objekt', 'Objekt'], ['ereignis', 'schadenereignis', 'Schadenereignis'], ['sdatum', 'schadendatum', 'Schadendatum'], ['ort', 'ortstermin', 'Ortstermin']];
function bilddokuSelbst(fk, bilder, projekt) {
  const b = fk && fk.bilddoku, gruende = [];
  if (b && Array.isArray(b.bestand) && Array.isArray(bilder)) {
    const damals = new Set(b.bestand.map(n => String(n))), jetzt = bilder.map(f => String(f.name)).filter(n => FK_BILD.test(n) && !FK_HILFE.test(n));
    const neu = jetzt.filter(n => !damals.has(n)), weg = [...damals].filter(n => !jetzt.includes(n));
    const liste = a => a.slice(0, 3).map(n => `„${n}“`).join(', ') + (a.length > 3 ? ` und ${a.length - 3} weitere` : '');
    if (neu.length) gruende.push(`seit der PDF neu in „Fotos“: ${liste(neu)}`);
    if (weg.length) gruende.push(`seit der PDF nicht mehr in „Fotos“: ${liste(weg)}`);
  }
  if (projekt && typeof projekt === 'object') {
    const meta = (fk && fk.projekt && typeof fk.projekt === 'object') ? fk.projekt : {};
    const felder = FK_DECKBLATT.filter(([k, pk]) => { const v = s(projekt[pk]); return v && meta[k] !== v; }).map(x => x[2]);
    if (felder.length) gruende.push(`seit der PDF in der Projektzentrale geändert: ${felder.join(', ')}`);
  }
  return gruende.length ? gruende.join('; ') + ' – von BerichtKit festgestellt, FotoKit vermerkt es erst beim nächsten Speichern' : '';
}
function bilddokuFinden(fotos, fk, projektNr, fremd, bilder, projekt) {
  const gruppen = new Map(), nr = s(projektNr);
  for (const f of fotos || []) {
    const name = nfc(f.name); if (!BILDDOKU.test(name)) continue;
    const imNamen = (NR_IM_NAMEN.exec(name) || [])[1] || '';
    if (nr && imNamen && imNamen !== nr) { if (fremd && !fremd.some(x => x.nr === imNamen)) fremd.push({ datei: name, nr: imNamen }); continue; }
    const m = TEIL.exec(name), key = name.replace(TEIL, '').toLowerCase();
    const g = gruppen.get(key) || { teile: new Map(), n: 0, t: 0, ohneNr: !!nr && !imNamen }; gruppen.set(key, g);
    const i = m ? +m[1] : 1, n = m ? +m[2] : 1;
    g.n = Math.max(g.n, n); g.teile.set(i, name); g.t = Math.max(g.t, +f.t || 0);
  }
  if (!gruppen.size) return null;
  const vollstaendig = g => g.teile.size === g.n && [...Array(g.n)].every((_, k) => g.teile.has(k + 1));
  const dateienVon = g => [...g.teile.entries()].sort((a, b) => a[0] - b[0]).map(x => 'Fotos/' + x[1]);
  const vermerkt = fk && fk.bilddoku && Array.isArray(fk.bilddoku.dateien) ? fk.bilddoku.dateien.map(nfc) : [];
  const vorhanden = new Set((fotos || []).map(f => nfc(f.name).toLowerCase()));
  let g = null, aufgezeichnet = false, mehrere = [];
  if (vermerkt.length && vermerkt.every(n => vorhanden.has(n.toLowerCase()))) {
    /* Seit FotoKit 2.20.0 können normale Fotos und Asbest-Fotos je eine eigene PDF haben (…_<Datum>.pdf und …_<Datum>_Asbest.pdf);
       bilddoku.dateien nennt dann beide – zusammen eine Anlage, Reihenfolge wie vermerkt. */
    mehrere = [...new Set(vermerkt.map(n => n.replace(TEIL, '').toLowerCase()))].map(key => gruppen.get(key)).filter(Boolean);
    g = mehrere[0] || null; aufgezeichnet = !!g;
  }
  if (!g) g = [...gruppen.values()].sort((a, b) => b.t - a.t)[0];
  if (mehrere.length < 2) mehrere = [g];
  const dateien = mehrere.flatMap(dateienVon), t = Math.max(...mehrere.map(x => x.t)), luecke = mehrere.find(x => !vollstaendig(x));
  const details = mehrere.length > 1 ? `${mehrere.length} PDFs${dateien.length > mehrere.length ? `, ${dateien.length} Dateien` : ''}` : g.n > 1 ? `${g.n} Teile` : '';
  const k = { art: 'bilddoku', dateien, t, key: schluessel(dateien, t), veraltet: null, grund: '', unvollstaendig: false, nrImDokument: null, nrQuelle: '', details };
  if (luecke) { k.unvollstaendig = true; k.grund = `Teil fehlt – gefunden ${luecke.teile.size} von ${luecke.n}`; }
  else if (g.ohneNr && !aufgezeichnet) { k.ohneNr = true; k.grund = 'ohne Projektnummer im Namen – nicht prüfbar, ob sie zu diesem Projekt gehört'; }
  // Stand: FotoKit (ab 1.29) vermerkt die erzeugte PDF (bilddoku.erstellt) und wann sich die Inhalte der Doku zuletzt geändert haben (dokuGeaendert)
  const geaendert = zeit(fk && fk.dokuGeaendert);
  if (aufgezeichnet) {
    const erstellt = zeit(fk.bilddoku.erstellt) || g.t;
    if (geaendert != null) { k.veraltet = geaendert > erstellt; if (k.veraltet) k.grund = k.grund || 'nach dem Erstellen in FotoKit geändert (Beschreibungen, Auswahl, Reihenfolge oder Projektdaten)'; }
    if (k.veraltet !== true && !k.unvollstaendig) { const selbst = bilddokuSelbst(fk, bilder, projekt); if (selbst) { k.veraltet = true; k.grund = selbst; k.selbst = true; } }   // o15
    if (s(fk.bilddoku.anlage)) { k.nrImDokument = anlageNr(fk.bilddoku.anlage); k.nrQuelle = s(fk.bilddoku.anlage); }
  } else if (geaendert != null) {
    k.veraltet = geaendert > g.t + TOLERANZ; if (k.veraltet) k.grund = k.grund || 'älter als die letzte Änderung in FotoKit';
  } else if (!k.unvollstaendig) k.grund = 'Stand nicht prüfbar (mit FotoKit vor 1.29 erstellt)';
  if (k.nrImDokument == null && fk && fk.projekt && s(fk.projekt.anlage)) { k.nrImDokument = anlageNr(fk.projekt.anlage); k.nrQuelle = s(fk.projekt.anlage); }
  return k;
}

/* Plannamen mit Termin (ab 1.27.0, PlanKit 2.7.0 – claude/plankit-ortstermine-plan.md F7, T5, T6, T10, T13, T18; Basti 28.11.2026).
   Gemeinsame Namensregel (genau so):
     Pläne/Probenplan <Ordner>[ - <Plan/Geschoss>][ - Termin TT.MM.JJJJ | - alle Termine][ - Ergebniskarte][ (k)].pdf
   - Der Termin-Zusatz steht hinter Ordnername und Plan, vor „ - Ergebniskarte“. Nur ein gültiges Datum zählt („Termin 31.02.2026“ ist
     kein Termin-Zusatz und bleibt, wie bis 1.26, Teil des Plannamens).
   - Ohne Zusatz = aus der Zeit mit einem Termin; gilt als Termin 1, solange es keine PDF mit „ - Termin <Datum von Termin 1>“ gibt.
   - Der Zusatz ist nie ein Plan-/Geschossname (der Vergleich mit den Plannamen der .probenplan läuft nach dem Abtrennen).
   - Gerechnet wird nach dem Tag (T13): zwei Ortstermine am selben Tag sind ein Eintrag. */
const TERMIN_ZUSATZ = / - (?:Termin (\d{2})\.(\d{2})\.(\d{4})|(alle Termine))$/i;
const ERGEBNIS_ZUSATZ = / - Ergebniskarte$/i;
const tagGueltig = v => { if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false; const d = new Date(v + 'T12:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v; };
const terminDe = v => v === 'alle' ? 'alle Termine' : v ? `Termin ${v.slice(8, 10)}.${v.slice(5, 7)}.${v.slice(0, 4)}` : 'ohne Termin-Zusatz';
/** Einen Plan-PDF-Namen zerlegen (die eine Stelle für die Namensregel). ordnerNamen: bekannte Ordnernamen (jetziger, frühere) – die PDF
    gehört zum längsten, mit dem ihr Name beginnt (danach Ende oder „ - “). → { name, ohne (ohne „ (k)“), kern („Probenplan <Ordner>[ - <Plan>]“),
    ordner ('' = keiner der bekannten), plan, termin ('JJJJ-MM-TT' | 'alle' | ''), ergebnis, kopie (k oder 0) } | null (kein Probenplan-PDF) */
function planName(name, ordnerNamen) {
  const n = nfc(name); if (!/^Probenplan\b.*\.pdf$/i.test(n)) return null;
  const km = KOPIE.exec(n), ohne = n.replace(KOPIE, '');
  let kern = ohne.replace(/\.pdf$/i, '');
  const ergebnis = ERGEBNIS_ZUSATZ.test(kern); if (ergebnis) kern = kern.replace(ERGEBNIS_ZUSATZ, '');
  const ordnerVon = k => { const klein = k.toLowerCase(); return (ordnerNamen || []).map(nfc).filter(o => { if (!o) return false; const p = ('Probenplan ' + o).toLowerCase(); return klein === p || klein.startsWith(p + ' - '); })
    .sort((x, y) => y.length - x.length)[0] || ''; };
  let termin = '';
  const tm = TERMIN_ZUSATZ.exec(kern), vorher = ordnerVon(kern);
  // Ordnername zuerst (Review): endet der Ordnername selbst auf „ - Termin …“, ist das kein Termin-Zusatz
  if (tm && !(vorher && tm.index < ('Probenplan ' + vorher).length)) { const v = tm[4] ? 'alle' : `${tm[3]}-${tm[2]}-${tm[1]}`; if (v === 'alle' || tagGueltig(v)) { termin = v; kern = kern.slice(0, tm.index); } }
  const ordner = ordnerVon(kern);
  const plan = ordner ? kern.slice(('Probenplan ' + ordner).length).replace(/^ - /, '').trim() : '';
  return { name: n, ohne, kern, ordner, plan, termin, ergebnis, kopie: km ? +km[1] : 0 };
}

/** Plan-PDFs aus PlanKit: Pläne/Probenplan <Ordner>[ - <Geschoss>][ - Termin …][ - Ergebniskarte][ (k)].pdf – „alle Geschosse“ ohne Geschoss-Zusatz.
    Nur Dateien mit dem Namen dieses Projektordners: ein hineinkopierter Plan eines anderen Projekts wird nie Anlage.
    wo (o11): mit lesbarer .probenplan { frueher, geschosse, nr } → planFindenNamen; sonst das ältere Verfahren (planFindenAlt).
    wahl (ab 1.27.0, optional): { termin: 'JJJJ-MM-TT' | 'alle', ersterTermin: true|false } – nur die PDFs dieses Termins; für Termin 1
    die PDFs ohne Zusatz, wenn es keine mit dem Zusatz von Termin 1 gibt. Nichts gefunden → null. Nie eine PDF eines anderen Termins.
    Ohne wahl: Liegt keine PDF mit Termin-Zusatz da, ist das Ergebnis genau wie bis 1.26. Sonst Fassungen je Gruppe (ohne Zusatz · je
    Datum · alle Termine): gewählt wird die neueste Gruppe, aber nie vorgehakt (unklar), der Hinweis nennt alle Gruppen. Die o11-Regeln
    gelten innerhalb jeder Gruppe weiter. Mit Termin-PDFs (oder mit wahl) nennt das Ergebnis zusätzlich termin (der gewählten Dateien)
    und termine (alle gefundenen, '' = ohne Zusatz). */
function planFinden(art, plaene, plan, ordnerName, wo, wahl) {
  const mitNamen = !!(wo && Array.isArray(wo.geschosse)), ergebnis = art === 'ergebniskarte';
  const namen = mitNamen ? [nfc(ordnerName), ...(wo.frueher || []).map(nfc)].filter((n, i, a) => n && a.findIndex(x => x.toLowerCase() === n.toLowerCase()) === i) : [nfc(ordnerName)];
  const liste = [];
  for (const f of plaene || []) {
    const z = planName(f.name, namen); if (!z || z.ergebnis !== ergebnis) continue;
    // Eine PDF mit Termin-Zusatz ohne Ordnergrenze („Probenplan <Ordner> Nord - Termin …“) gehört nie zu diesem Projekt – auch im älteren
    // Verfahren nicht, das jeden Namensteil als Geschoss nimmt (Review 1.27.0). PDFs ohne Zusatz bleiben dort wie bis 1.26.
    if (!mitNamen && z.termin && !z.ordner && s(ordnerName)) continue;
    liste.push({ ...z, t: +f.t || 0 });
  }
  const kern = l => mitNamen ? planFindenNamen(art, l, plan, ordnerName, wo, namen) : planFindenAlt(art, l, plan, ordnerName);
  // Termin-Betrieb nur mit einem eigenen Termin-Plan (Name beginnt genau mit einem bekannten Ordnernamen, danach Ende oder „ - “)
  if (!wahl && !liste.some(x => x.termin && x.ordner)) return kern(liste);   // bis 1.26: genau wie bisher
  // Im Termin-Betrieb (Review 1.27.0) zählen nur eigene PDFs – nie „Probenplan <Ordner> Nord …“ eines anderen Projekts – und nie eine Datei,
  // deren Plan-Teil einen anderen Termin bedeuten könnte. Solche eigenen Dateien werden genannt (ausgelassen), nie still zugeordnet.
  // Verdächtig (ganze Wörter, Codex #40): „Ergebniskarte“ im Plan-Teil (falsche Reihenfolge); ein Plan-Teil, wie ihn PlanKit als Plannamen
  // ablehnt („Termin TT.MM.JJJJ“, „alle Termine“); und – nur OHNE gültigen Zusatz – jedes „Termin(e)“ („- 2. Termin“, „Termin 20.8.2026“).
  // Mit gültigem Zusatz ist der Termin eindeutig: ein Plan „Termine“ oder „2. Termin“ ist dann ein Plan. „Terminal“ ist nie verdächtig,
  // ein Plan aus der gelesenen .probenplan auch nicht.
  const ERGEBNIS_WORT = /(?:^|[\s.-])ergebniskarten?(?![a-zäöüß])/i, TERMIN_NAME = /(?:^|[\s.-])(?:termin \d{1,2}\.\d{1,2}\.\d{2,4}|alle termine)(?![a-zäöüß0-9])/i;
  const TERMIN_WORT = /(?:^|[\s.-])termine?(?![a-zäöüß])/i;
  const bekannt = new Set(mitNamen ? wo.geschosse.map(g => nfc(g).replace(/[<>:"/\\|?*]/g, '_').toLowerCase()) : []);
  const verdaechtig = x => !bekannt.has(x.plan.toLowerCase()) && (ERGEBNIS_WORT.test(x.plan) || TERMIN_NAME.test(x.plan) || (!x.termin && TERMIN_WORT.test(x.plan)));
  // eigene PDFs: Ordnergrenze; mit lesbarer .probenplan auch die mit dieser Projektnummer vorn (o11: „Ordnername nicht bekannt“ – unklar, nie still)
  const nrVorn = x => mitNamen && !x.ordner && s(wo.nr) && new RegExp('^probenplan ' + s(wo.nr).replace(/\./g, '\\.') + '(?![0-9])').test(x.kern.toLowerCase());
  const eigen = liste.filter(x => x.ordner || nrVorn(x)), weg = eigen.filter(x => x.ordner && verdaechtig(x)), ausgelassen = weg.map(x => x.name);
  const gut = eigen.filter(x => !weg.includes(x));
  // Stand der ausgelassenen Dateien gehört zum Schlüssel der eigenen Wahl (Codex #40): kommt eine dazu, verfällt ein Haken
  const wegKey = weg.length ? '#weg:' + weg.map(x => x.name.toLowerCase() + '@' + x.t).sort().join(';') : '';
  const RANG = v => v === '' ? 0 : v === 'alle' ? 2 : 1;
  const gruppen = [...new Set(gut.map(x => x.termin))].sort((a, b) => RANG(a) - RANG(b) || a.localeCompare(b))
    .map(termin => ({ termin, k: kern(gut.filter(x => x.termin === termin)) })).filter(g => g.k);
  const nichtLesbar = ausgelassen.length ? `nicht zugeordnet: ${ausgelassen.map(n => `„${n}“`).join(', ')} (Termin im Namen nicht lesbar – in PlanKit neu exportieren)` : '';
  const termine = gruppen.map(g => g.termin);
  const mitTermin = (g, extra) => {
    const k = { ...g.k, termin: g.termin, termine, ...(ausgelassen.length ? { ausgelassen } : {}), ...extra };
    if (wegKey) k.key = (extra && extra.key || g.k.key) + wegKey;
    // T18: bei einem Termin-Plan ehrlich sagen, dass die Änderung einen anderen Termin betreffen kann – nur Hinweis, nie Sperre
    if (k.veraltet && g.termin) k.grund = 'Plan in PlanKit nach dem Export geändert – prüfen, ob dieser Termin betroffen ist';
    return k;
  };
  if (wahl) {
    const soll = s(wahl.termin);
    if (soll !== 'alle' && !tagGueltig(soll)) return null;
    const g = gruppen.find(x => x.termin === soll) || (wahl.ersterTermin && soll !== 'alle' ? gruppen.find(x => x.termin === '') : null);
    return g ? mitTermin(g) : null;
  }
  if (!gruppen.length) return null;
  // nur Pläne ohne Zusatz übrig (die Termin-PDFs waren nicht lesbar): wie bisher, aber nie still – die ausgelassenen werden genannt
  if (gruppen.length === 1 && gruppen[0].termin === '')
    return ausgelassen.length ? mitTermin(gruppen[0], { unklar: true, unklarText: (gruppen[0].k.unklarText ? gruppen[0].k.unklarText + '; ' : '') + nichtLesbar, terminUnklar: true }) : gruppen[0].k;
  const w = [...gruppen].sort((a, b) => b.k.t - a.k.t || RANG(b.termin) - RANG(a.termin) || b.termin.localeCompare(a.termin))[0];
  const nenne = g => g.k.dateien.map(p => `„${p.replace(/^Pläne\//, '')}“`).join(', ');
  const wort = ergebnis ? ['Ergebniskarte', 'Ergebniskarten'] : ['Probenplan', 'Probenpläne'];
  const text = (gruppen.length > 1
    ? `${wort[1]} für mehrere Ortstermine: ${gruppen.map(g => `${nenne(g)} (${terminDe(g.termin)})`).join(' und ')} – bitte wählen; angehakt kommt ${nenne(w)} in den Bericht`
    : `${wort[0]} für einen Ortstermin: ${nenne(w)} (${terminDe(w.termin)}) – bitte prüfen, ob er in diesen Bericht gehört`)
    + (w.k.unklarText ? `; außerdem: ${w.k.unklarText}` : '') + (nichtLesbar ? `; ${nichtLesbar}` : '');
  // Eigene Wahl gilt nur für denselben Stand ALLER Gruppen (Codex-Review #40): kommt ein Plan eines anderen Termins dazu oder ändert sich
  // einer, ist ein früher selbst gesetzter Haken nicht mehr gültig – der Plan fällt dann nach der Regel heraus (Hinweis), nie still hinein
  return mitTermin(w, { unklar: true, unklarText: text, terminUnklar: true, key: w.k.key + '#termine:' + gruppen.map(g => (g.termin || '-') + '=' + g.k.key).join(';') });
}

/** Das ältere Verfahren (ohne lesbare .probenplan): jeder Namensteil hinter dem Ordnernamen gilt als Geschoss, die neueste Gruppe gewinnt.
    liste: zerlegte Namen (planName) dieser Art mit t. */
function planFindenAlt(art, liste, plan, ordnerName) {
  const praefix = ('Probenplan ' + nfc(ordnerName)).toLowerCase();
  const neueste = new Map();   // Name ohne „ (k)“ → neueste Datei
  for (const x of liste) {
    if (s(ordnerName) && !x.ohne.toLowerCase().startsWith(praefix)) continue;   // Plan eines anderen Projekts (kopiert) – nie als Anlage
    const key = x.ohne.toLowerCase(), alt = neueste.get(key);
    if (!alt || x.t > alt.t) neueste.set(key, x);
  }
  if (!neueste.size) return null;
  const geschoss = x => {
    let rest = x.kern;
    if (rest.toLowerCase().startsWith(praefix)) rest = rest.slice(praefix.length);
    else { const i = rest.lastIndexOf(' - '); rest = i > 0 ? rest.slice(i) : ''; }
    return rest.replace(/^ - /, '').trim();
  };
  const alle = [...neueste.values()].map(x => ({ name: x.name, t: x.t, geschoss: geschoss(x) }));
  const gesamt = alle.filter(x => !x.geschoss).sort((a, b) => b.t - a.t)[0];
  const je = alle.filter(x => x.geschoss).sort((a, b) => a.geschoss.localeCompare(b.geschoss, 'de', { numeric: true }));
  const nimm = gesamt && (!je.length || gesamt.t >= Math.max(...je.map(x => x.t))) ? [gesamt] : je;
  const t = Math.max(...nimm.map(x => x.t)), dateien = nimm.map(x => 'Pläne/' + x.name);
  const k = { art, dateien, t, key: schluessel(dateien, Math.max(...nimm.map(x => x.t))), veraltet: null, grund: '', unvollstaendig: false, nrImDokument: null, nrQuelle: '',
    details: nimm.length > 1 || nimm[0].geschoss ? nimm.map(x => x.geschoss).join(', ') : '' };
  if (plan && plan.t) { k.veraltet = plan.t > Math.min(...nimm.map(x => x.t)) + TOLERANZ; if (k.veraltet) k.grund = 'Plan in PlanKit nach dem Export geändert'; }
  else k.grund = 'PlanKit-Datei (.probenplan) nicht gefunden – Stand nicht prüfbar';
  return k;
}

/** Audit o11 – nur wenn eine .probenplan gelesen werden konnte (sonst planFindenAlt wie bisher).
    wo.frueher: frühere Ordnernamen aus den Namen der eigenen .probenplan-Dateien („Probenplan <Ordner>.probenplan“, z. B. nach dem
    Umbenennen des Ordners); wo.geschosse: Namen der Pläne in der gelesenen .probenplan (PlanKit floorName – nur bei mehr als einem Plan,
    Zeichen wie im Export ersetzt). Eine PDF gehört zum längsten Ordnernamen, mit dem ihr Name beginnt (danach Ende oder „ - “) – ein
    früherer, längerer Name wird so kein „Geschoss“. Ein Geschoss-Zusatz, den es im Plan nicht gibt, ist unklar. Gibt es mehr als eine
    passende Fassung (jetziger und früherer Name, zwei frühere Namen, unklares Geschoss), wählt BerichtKit nicht still: Hinweis, und
    vorgehakt nur, wenn die PDF unter dem jetzigen Namen die neueste ist. liste: zerlegte Namen (planName mit namen) dieser Art mit t. */
function planFindenNamen(art, liste, plan, ordnerName, wo, namen) {
  const jetzt = nfc(ordnerName);
  const geschosse = new Set(wo.geschosse.map(g => nfc(g).replace(/[<>:"/\\|?*]/g, '_').toLowerCase()));
  const neueste = new Map();
  for (const x of liste) {
    const ordner = x.ordner, klein = x.kern.toLowerCase();
    // Kein bekannter Name: mit der Projektnummer dieses Projekts vorn (z. B. frühere .probenplan von Hand gelöscht) → unklar, sonst nie
    const nrVorn = !ordner && s(wo.nr) && new RegExp('^probenplan ' + s(wo.nr).replace(/\./g, '\\.') + '(?![0-9])').test(klein);
    if (!ordner && !nrVorn) continue;   // anderes Projekt (kopiert) – nie als Anlage
    const geschoss = ordner ? x.plan : '';
    const key = x.ohne.toLowerCase(), alt = neueste.get(key);
    if (!alt || x.t > alt.t) neueste.set(key, { name: x.name, t: x.t, ordner: ordner || '', geschoss, ohneName: !ordner,
      unbekannt: !ordner || (!!geschoss && !geschosse.has(geschoss.toLowerCase())) });
  }
  if (!neueste.size) return null;
  // Fassungen: je Ordnername die Pläne mit bekannten Geschossen; jede PDF mit unbekanntem Geschoss ist eine eigene Fassung
  const fassungen = [];
  for (const n of namen) {
    const alle = [...neueste.values()].filter(x => x.ordner === n && !x.unbekannt); if (!alle.length) continue;
    const gesamt = alle.filter(x => !x.geschoss).sort((a, b) => b.t - a.t)[0];
    const je = alle.filter(x => x.geschoss).sort((a, b) => a.geschoss.localeCompare(b.geschoss, 'de', { numeric: true }));
    const nimm = gesamt && (!je.length || gesamt.t >= Math.max(...je.map(x => x.t))) ? [gesamt] : je;
    fassungen.push({ nimm, jetzt: n === jetzt, ordner: n, t: Math.max(...nimm.map(x => x.t)) });
  }
  for (const x of neueste.values()) if (x.unbekannt) fassungen.push({ nimm: [x], jetzt: false, ordner: x.ordner, unbekannt: true, t: x.t });
  const wahl = fassungen.find(f => f.jetzt) || [...fassungen].sort((a, b) => b.t - a.t)[0], nimm = wahl.nimm;
  const t = Math.max(...nimm.map(x => x.t)), dateien = nimm.map(x => 'Pläne/' + x.name);
  const k = { art, dateien, t, key: schluessel(dateien, t), veraltet: null, grund: '', unvollstaendig: false, nrImDokument: null, nrQuelle: '',
    details: nimm.length > 1 || nimm[0].geschoss ? nimm.map(x => x.geschoss).join(', ') : '' };
  const nenne = f => f.nimm.map(x => `„${x.name}“`).join(', ');
  const warum = f => f.nimm[0].ohneName ? 'Ordnername nicht bekannt' : f.unbekannt ? `Plan „${f.nimm[0].geschoss}“ gibt es in PlanKit nicht` : f.jetzt ? 'jetziger Ordnername' : `früherer Ordnername „${f.ordner}“`;
  const andere = fassungen.filter(f => f !== wahl);
  // vorgehakt nur: PDF unter dem jetzigen Namen und keine andere passende Fassung neuer
  k.unklar = !wahl.jetzt || andere.some(f => f.t > wahl.t);
  if (andere.length) k.unklarText = `${andere.length > 1 ? 'mehrere Probenpläne passen' : 'zwei Probenpläne passen'}: ${[wahl, ...andere].map(f => `${nenne(f)} (${warum(f)})`).join(' und ')} – angehakt kommt ${nenne(wahl)} in den Bericht`;
  else if (!wahl.jetzt) k.unklarText = `${nenne(wahl)} – ${warum(wahl)}`;
  if (plan && plan.t) { k.veraltet = plan.t > Math.min(...nimm.map(x => x.t)) + TOLERANZ; if (k.veraltet) k.grund = 'Plan in PlanKit nach dem Export geändert'; }
  else k.grund = 'PlanKit-Datei (.probenplan) nicht gefunden – Stand nicht prüfbar';
  return k;
}

/** Zeilen von _Anlagen-Protokoll.txt: Zeit (UTC) | Anlage | SHA-256 | Quelle | SHA-256 der Quelle | Programm */
function protokollLesen(text) {
  const out = [];
  for (const z of s(text).split(/\r?\n/)) {
    const t = z.split(' | '); if (t.length < 6 || !zeit(t[0])) continue;
    out.push({ zeit: t[0].trim(), datei: nfc(t[1]), sha: s(t[2]), quelle: s(t[3]), quellSha: s(t[4]), programm: t.slice(5).join(' | ').trim() });
  }
  return out;
}
/** Word-Anlagen aus PlanKit in Mitteilungen/: <Nr>_<Titel>_Probenahme_<Datum>.docx, <Nr>_Raumbuch_<Datum>.docx, <Nr>_Wandansichten_<Datum>.docx */
const WORD = { probenahme: /_Probenahme_\d{4}-\d{2}-\d{2}(?:_\d+)?\.docx$/i, raumbuch: /_Raumbuch_\d{4}-\d{2}-\d{2}(?:_\d+)?\.docx$/i, wandansichten: /_Wandansichten_\d{4}-\d{2}-\d{2}(?:_\d+)?\.docx$/i };
/* Anlage Probenahme mit Termin (ab BerichtKit 1.28.0 / Projektzentrale 1.57.0, PlanKit 2.7.0 T8; claude/berichtkit-ortstermine-plan.md B10):
   <Nr>_<Titel>_Termin-TT-MM-JJJJ_Probenahme_<Datum>.docx bzw. …_alle-Termine_Probenahme_<Datum>.docx – der Termin-Teil steht direkt vor
   „_Probenahme_“. Ohne Teil = aus der Zeit mit einem Termin (gilt als Termin 1, solange es keine mit dem Teil von Termin 1 gibt). Ein Teil mit
   ungültigem Datum („Termin-31-02-2026“) gehört zu keinem Termin – nie still einem zugeordnet. */
const WORD_TERMIN = /_(?:Termin-(\d{2})-(\d{2})-(\d{4})|(alle-Termine))_Probenahme_\d{4}-\d{2}-\d{2}(?:_\d+)?\.docx$/i;
/** Termin einer Anlage Probenahme nach dem Namen → 'JJJJ-MM-TT' | 'alle' | '' (ohne Termin-Teil) | '?' (Teil nicht lesbar) */
function wordTermin(name) {
  // Ein Termin-Teil, der nicht der Regel folgt („Termin-20-8-2026“, „Termin-foo“), ist nie „ohne Teil“ – sonst ginge er als Termin 1 durch (Codex #97)
  const m = WORD_TERMIN.exec(nfc(name)); if (!m) return /_(?:Termin-[^_]*|alle-Termine[^_]*)_Probenahme_/i.test(nfc(name)) ? '?' : '';
  if (m[4]) return 'alle';
  const v = `${m[3]}-${m[2]}-${m[1]}`; return tagGueltig(v) ? v : '?';
}
/** wahl (ab 1.28.0, optional, nur für die Anlage Probenahme): { termin: 'JJJJ-MM-TT' | 'alle', ersterTermin } – nur die Anlagen dieses Termins
    (Teil im Namen); für Termin 1 die ohne Teil, wenn es keine mit dem Teil von Termin 1 gibt. Nichts gefunden → null, nie ein anderer Termin.
    Ohne wahl genau wie bis 1.27.0 (die neueste). */
function wordFinden(art, mitteilungen, protokoll, plan, wahl) {
  let kand = (mitteilungen || []).filter(f => WORD[art].test(nfc(f.name))).sort((a, b) => (+b.t || 0) - (+a.t || 0) || nfc(b.name).localeCompare(nfc(a.name), 'de', { numeric: true }));
  if (wahl && art === 'probenahme') {
    const soll = s(wahl.termin);
    if (soll !== 'alle' && !tagGueltig(soll)) return null;
    const mit = kand.filter(f => wordTermin(f.name) === soll);
    kand = mit.length ? mit : wahl.ersterTermin && soll !== 'alle' ? kand.filter(f => wordTermin(f.name) === '') : [];
  }
  if (!kand.length) return null;
  const f = kand[0], name = nfc(f.name), dateien = ['Mitteilungen/' + name];
  const k = { art, dateien, t: +f.t || 0, key: schluessel(dateien, f.t), veraltet: null, grund: '', unvollstaendig: false, nrImDokument: null, nrQuelle: '', details: '' };
  const z = protokollLesen(protokoll).filter(x => x.datei.toLowerCase() === name.toLowerCase()).pop();
  if (z && /^[0-9a-f]{64}$/i.test(z.quellSha) && plan && plan.sha) {   // genau: Prüfsumme der Quelle beim Erstellen ↔ jetzt
    k.veraltet = z.quellSha.toLowerCase() !== plan.sha.toLowerCase(); if (k.veraltet) k.grund = 'Plan in PlanKit nach dem Erstellen geändert';
  } else if (plan && plan.t) {
    k.veraltet = plan.t > k.t + TOLERANZ; if (k.veraltet) k.grund = 'älter als der Plan in PlanKit';
  } else k.grund = 'PlanKit-Datei (.probenplan) nicht gefunden – Stand nicht prüfbar';
  if (wahl && art === 'probenahme') k.termin = s(wahl.termin);
  return k;
}

/** Mehrere Funde derselben Art (z. B. Plan je Tag, Bilddoku je Termin einer Mitteilung über mehrere Termine) als eine Anlage – wie eine Bilddoku
    in Teilen oder ein Plan je Geschoss. Veraltet, unvollständig, unklar, wenn es einer ist; Stand unbekannt (null), wenn keiner veraltet und
    einer unbekannt ist. → ein Fund | null */
function zusammenlegen(funde) {
  const l = (funde || []).filter(Boolean); if (l.length < 2) return l[0] || null;
  const dateien = [...new Set(l.flatMap(k => k.dateien))], gr = xs => [...new Set(xs.filter(Boolean))].join('; ');
  const veraltet = l.some(k => k.veraltet === true) ? true : l.some(k => k.veraltet == null) ? null : false;
  const k = { ...l[0], dateien, t: Math.max(...l.map(k => +k.t || 0)), key: l.map(k => k.key).join('+'), veraltet,
    grund: gr(l.filter(k => veraltet === true ? k.veraltet === true || k.unvollstaendig : true).map(k => k.grund)), unvollstaendig: l.some(k => k.unvollstaendig),
    details: gr(l.map(k => k.details)).replace(/; /g, ', ') };
  for (const f of ['ohneNr', 'unklar', 'terminUnklar', 'selbst']) if (l.some(x => x[f])) k[f] = true; else delete k[f];
  const ut = gr(l.map(x => x.unklarText)); if (ut) k.unklarText = ut; else delete k.unklarText;
  // Anlagen-Nr. im Dokument: nur wenn alle gleich – sonst -1 mit allen Angaben, damit zusammenstellen() die Abweichung meldet (Codex #97)
  const nrs = [...new Set(l.map(x => x.nrImDokument == null ? 'ohne' : String(x.nrImDokument)))];
  if (nrs.length > 1) { k.nrImDokument = -1; k.nrQuelle = [...new Set(l.map(x => x.nrImDokument == null ? 'ohne Anlagen-Nr.' : s(x.nrQuelle)))].join(' / '); }
  return k;
}

/** wahl (ab 1.28.0, optional): Wahl je Mitteilung { bilddoku, probenplan, ergebniskarte, probenahme } – je Art ein Fund (gerechnet mit den
    Bausteinen der Projektzentrale, mitteilungen.js) oder null (für diese Mitteilung nicht gefunden). Eine Art, die in wahl nicht vorkommt,
    wird wie bisher gesucht. Ohne wahl genau wie bis 1.27.0. */
function erkennen(e) {
  e = e || {};
  const out = {}, w = e.wahl && typeof e.wahl === 'object' ? e.wahl : null;
  const nimm = (art, k) => { if (w && art in w) { if (w[art]) out[art] = w[art]; } else if (k) out[art] = k; };
  const fremd = [], b = bilddokuFinden(e.fotos, e.fk, e.projektNr, fremd, e.bilder, e.projekt); nimm('bilddoku', b);
  if (fremd.length) out.bilddokuFremd = fremd;
  for (const art of ['probenplan', 'ergebniskarte']) nimm(art, w && art in w ? null : planFinden(art, e.plaene, e.plan, e.ordnerName, e.planNamen && { ...e.planNamen, nr: e.projektNr }));
  for (const art of Object.keys(WORD)) nimm(art, w && art in w ? null : wordFinden(art, e.mitteilungen, e.protokoll, e.plan));
  return out;
}

/* ---------- Zusammenstellen und nummerieren ----------
   pruefberichte: [{ nr, pdf }] (pdf: Pfad oder ''), labor, gefunden: erkennen(), wahl: form.anlagen { <art>: { an, key } }
   (eigene Wahl gilt nur, solange dieselben Dateien im selben Stand gefunden werden), extra: form.anlagenExtra [{ pfad, bezeichnung, fehlt }],
   ohneEigeneProbenahme: zugestellte Probe – fehlende feste Anlagen nicht als „nicht gefunden“ anzeigen;
   ohnePruefbericht: keine Laborproben im Bericht (Brandbericht nur mit Brandgeruch oder ohne Proben) – keine Platzhalter-Anlage
   „Prüfbericht Nr. [Prüfbericht-Nr.]“; sonst steht bei leerer Liste der Platzhalter als Anlage 1 (Prüfbericht folgt);
   Ergebnis: { liste:[{ nr, art, titel, zeilen, dateien }], zeilen:[für die Oberfläche], nr:{ <art>: n }, hinweise:[],
               aktionen:{ <Hinweistext>: { art, was:'erstellen'|'öffnen' } } (Sprung in die App, die die Anlage erzeugt) }
   Feste Anlagen bekommen immer einen Hinweis, wenn sie nicht (oder nicht so) im Bericht sind: fehlt, veraltet, unvollständig –
   ob nach der Regel abgewählt oder angehakt trotz Mangel. Nichts fällt still aus dem Bericht. */
function zusammenstellen(o) {
  o = o || {};
  const profil = PROFILE[o.profil || 'asbest'], gefunden = o.gefunden || {}, wahl = o.wahl || {}, hinweise = [], aktionen = {};
  const hinweis = (text, art, was) => { hinweise.push(text); if (art && ARTEN[art] && ARTEN[art].link) aktionen[text] = { art, was }; };
  const liste = [], zeilen = [], nr = {};
  const prb = o.pruefberichte && o.pruefberichte.length ? o.pruefberichte : o.ohnePruefbericht ? [] : [{ nr: '', pdf: '' }];
  prb.forEach(p => {
    const n = liste.length + 1;
    liste.push({ nr: n, art: 'pruefbericht', titel: 'Prüfbericht', dateien: p.pdf ? [p.pdf] : [],
      zeilen: [['Prüfbericht Nr. ', p.nr ? p.nr : { gap: '[Prüfbericht-Nr.]' }], ['(', s(o.labor) ? s(o.labor) : { gap: '[Labor]' }, ')']] });
    zeilen.push({ art: 'pruefbericht', titel: 'Prüfbericht' + (p.nr ? ' ' + p.nr : ''), nr: n, an: true, fest: true, dateien: p.pdf ? [p.pdf] : [], zustand: p.pdf ? 'ok' : 'fehlt',
      grund: p.pdf ? '' : 'PDF nicht in „Laborergebnisse“' });
  });
  if (prb.length) nr.pruefbericht = 1;
  // Eigene Wahl gilt nur für denselben Stand: andere Dateien oder inzwischen veraltet → wieder nach der Regel
  const wahlKey = k => k.key + (k.veraltet ? '#veraltet' : '') + (k.unklar ? '#unklar' : '');
  const anHaken = (art, k, fest) => {
    const w = wahl[art];
    if (w && typeof w === 'object' && w.key === wahlKey(k)) return !!w.an;
    return fest && k.veraltet !== true && !k.unvollstaendig && !k.ohneNr && !k.unklar;
  };
  const zeile = (art, fest) => {
    const k = gefunden[art], A = ARTEN[art];
    if (!k) {
      if (fest && !o.ohneEigeneProbenahme) {
        zeilen.push({ art, titel: A.titel, nr: null, an: false, fest, dateien: [], zustand: 'fehlt', grund: `nicht gefunden – in ${A.app} erstellen`, app: A });
        hinweis(`${A.titel} nicht gefunden – nicht im Bericht. In ${A.app} erstellen.`, art, 'erstellen');
      }
      return;
    }
    const an = anHaken(art, k, fest), n = an ? liste.length + 1 : null;
    const titel = A.titel + (art === 'probenplan' || art === 'ergebniskarte' ? (k.details ? ` (${k.details})` : '') : '');
    if (an) { liste.push({ nr: n, art, titel, dateien: k.dateien, zeilen: [[titel]] }); nr[art] = n; }
    zeilen.push({ art, titel, nr: n, an, fest, dateien: k.dateien, t: k.t, key: wahlKey(k), details: k.details,
      zustand: k.unvollstaendig ? 'unvollstaendig' : k.ohneNr ? 'ohneNr' : k.unklar ? 'unklar' : k.veraltet ? 'veraltet' : k.veraltet === null ? 'unbekannt' : 'ok', grund: k.grund, app: A });
    // bis 1.30.1 hier Hinweise zur Anlagen-Nr. der Bilddokumentation (FotoKit) – ab 1.31.0 nennt der Bericht keine Anlagen-Nummern mehr
    if (k.ohneNr) {   // m9: vor „veraltet“ – erst klären, ob die PDF überhaupt zu diesem Projekt gehört
      if (an) hinweis(`${A.titel} ist angehakt, aber ohne Projektnummer im Namen – nicht prüfbar, ob sie zu diesem Projekt gehört.`, art, 'öffnen');
      else hinweis(`${A.titel} ohne Projektnummer im Namen – nicht prüfbar, ob sie zu diesem Projekt gehört. Nicht im Bericht; in ${A.app} neu erstellen oder trotzdem anhaken.`, art, 'öffnen');
      return;
    }
    if (k.unklarText) {   // o11: mehrere passende Probenpläne oder nur einer unter einem früheren Namen – nie still gewählt
      if (!k.unklar) hinweise.push(`${A.titel}: ${k.unklarText}.`);
      else if (an) hinweis(`${A.titel} ist angehakt, aber ${k.unklarText}.`, art, 'öffnen');
      else if (k.terminUnklar) hinweis(`${A.titel}: ${k.unklarText}. Nicht im Bericht – den Plan für diesen Bericht anhaken.`, art, 'öffnen');   // 1.27.0
      else hinweis(`${A.titel}: ${k.unklarText}. Nicht im Bericht – in ${A.app} neu exportieren (und den alten Plan löschen) oder trotzdem anhaken.`, art, 'öffnen');
    }
    const mangel = k.unvollstaendig ? 'unvollständig' : k.veraltet ? 'veraltet' : '';
    if (mangel && an) hinweis(`${A.titel} ist angehakt, aber ${k.unvollstaendig ? `unvollständig (${k.grund})` : k.grund} – in ${A.app} neu erstellen.`, art, 'öffnen');
    else if (mangel && fest) hinweis(`${A.titel} ${mangel}${k.unvollstaendig || k.selbst ? ` (${k.grund})` : ''} – nicht im Bericht. In ${A.app} neu erstellen oder trotzdem anhaken.`, art, 'öffnen');
  };
  (gefunden.bilddokuFremd || []).forEach(x => hinweise.push(`Bilddokumentation „${x.datei}“ gehört zu Projekt ${x.nr} – nicht im Bericht.`));
  profil.fest.forEach(a => zeile(a, true));
  profil.optional.forEach(a => zeile(a, false));
  (o.extra || []).forEach((x, i) => {
    if (!x || !s(x.pfad)) return;
    const an = !x.fehlt, n = an ? liste.length + 1 : null, titel = s(x.bezeichnung) || s(x.pfad).split('/').pop().replace(/\.[^.]+$/, '');
    if (an) liste.push({ nr: n, art: 'sonstiges', titel, dateien: [s(x.pfad)], zeilen: [[titel]] });
    zeilen.push({ art: 'sonstiges', index: i, titel, bezeichnung: s(x.bezeichnung), nr: n, an, fest: false, dateien: [s(x.pfad)], zustand: x.fehlt ? 'fehlt' : 'ok', grund: x.fehlt ? 'Datei nicht mehr im Projektordner' : '' });
    if (x.fehlt) hinweise.push(`Weitere Anlage „${s(x.pfad)}“ liegt nicht mehr im Projektordner – nicht im Bericht.`);
  });
  return { liste, zeilen, nr, hinweise, aktionen };
}

/** Satz für „Probenahme und Untersuchung“: verweist auf Bilddokumentation und Probenplan, soweit angehakt. */
function verweisSatz(nr, eine) {
  const b = nr.bilddoku, p = nr.probenplan, stelle = eine ? 'Die Entnahmestelle ist' : 'Die Entnahmestellen sind';
  // ab 1.31.0 ohne „(Anlage n)“ – das Anlagenverzeichnis im Bericht hat keine Nummern mehr (Entscheidung Dr. S 10.12.2026)
  if (b && p) return `${stelle} zusätzlich in der Bilddokumentation und im Probenplan dargestellt.`;
  if (b) return `${stelle} zusätzlich in der Bilddokumentation dargestellt.`;
  if (p) return `Die Lage ${eine ? 'der Entnahmestelle' : 'der Entnahmestellen'} ist im Probenplan dargestellt.`;
  return '';
}

const API = { VERSION: 1, ARTEN, PROFILE, erkennen, zusammenstellen, verweisSatz, protokollLesen, bilddokuFinden, planFinden, planName, wordFinden, wordTermin, zusammenlegen };
if (typeof module === 'object' && module.exports) module.exports = API;
root.BerichtAnlagen = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
