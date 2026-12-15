/* Spektron – Mitteilungen eines Projekts als Ebene (_Projekt.json → weitereMitteilungen), nur rechnen (kein Lesen, kein Schreiben).
   Grundlage: claude/projektzentrale-mitteilungen-plan.md (Abschnitte 3, 4, 7) und spektron-mitteilungen-ebene-plan.md (M1–M18).
   - Ein Projekt mit einer Mitteilung hat kein Feld. Erst beim Anlegen der 2. Mitteilung wird der Bezug BEIDER aufgeschrieben
     (Entscheidung 1, 2): weitereMitteilungen: [{ id: "m1", nr: 1, termine: ["t1"], auftraege: [], angelegt, von },
     { id: "m2", nr: 2, termine: ["t2"], auftraege: [], anlass?, angelegt, von, anlagenDazu?: [Pfad], anlagenWeg?: [Pfad] }].
   - Kennungen werden nie neu vergeben (O13 sinngemäß): Zähler „mitteilungZaehler“ = höchste je vergebene Nummer, im selben Patch
     wie die Liste, sinkt nie, bleibt auch, wenn die Liste wieder wegfällt. Kennung (m2) und Nummer (2) sind getrennt: die Nummer
     folgt den Dateinamen (Entscheidung 6: höchste aus Dateinamen und Einträgen + 1).
   - Der Zustand wird gerechnet, nie gespeichert: in Arbeit (keine Word-Datei) · Entwurf (Word-Datei, keine Büroaufgabe nennt
     sie) · beim Büro (neueste nicht zurückgezogene Gutachten-Aufgabe nennt sie, nicht erledigt) · versandt am (dieselbe erledigt).
     Büroaufgabe ↔ Mitteilung nur über den Word-Pfad (Entscheidung 3): die Nummer vorn im Dateinamen.
   - Anlagen-Liste je Mitteilung (M15–M18): Vorschlag wird gerechnet (BerichtKit-Eintrag zur Word-Datei, sonst aus dem Bezug),
     gespeichert wird nur, was von Hand abweicht (anlagenDazu/anlagenWeg). Fest wird die Liste mit der Übergabe – in der
     Büroaufgabe (anlagen, einmal geschrieben). Nummern nach der Hausreihenfolge aus BerichtKits anlagen.js (Entscheidung 8).
   Unbekannte Felder in Einträgen bleiben erhalten. Byte-gleich später nach BerichtKit (Stufe 4).
   Laboraufträge je Mitteilung (ab 1.55.0, claude/projektzentrale-auftraege-plan.md 4.1–4.5, P1–P9) – Lesart von `auftraege`:
   - Hat LabelKit keine Kennung (ein Auftrag, laborauftraege.js mehrere = false) → `auftraege` wird weder gezeigt noch ausgewertet,
     alles wie bis 1.54.0 (auftragsLage → null).
   - Sonst heißt „leer oder fehlt“ „kein Auftrag zugeordnet“ (gelbe Zeile „Gehört zu keiner Mitteilung … – zuordnen …“).
   - Eine übergebene Mitteilung hat zusätzlich die Aufträge ihrer festen Prüfberichte – gerechnet (auftraegeVon), nie gespeichert.
   - Ein Auftrag darf in mehreren Mitteilungen stehen (wie ein Termin).
   - Eine Kennung, die es in LabelKit nicht (mehr) gibt, bleibt im Eintrag und wird gelb „gibt es in LabelKit nicht mehr“, bis ein
     Mensch sie entfernt. Kennungen kommen nur aus LabelKit – die Projektzentrale vergibt und ändert keine.
   - Prüfbericht → Aufträge nur über den genauen PDF-Namen in `_Ergebnisse.json` (berichte[].sources.pdf, NFC, klein) und nur bei
     passendem Stand der Übernahme und gleichen Kennungen wie aus LabelKit gerechnet; sonst „Auftrag unbekannt“ mit Grund – nie raten. */
(function(root){
  'use strict';
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const KENNUNG = /^m(\d+)$/;
  const TERMIN = /^t(\d+)$/;
  /** Gleich wie Stufen.MITTEILUNG und WordWahl.MITTEILUNG (Test vergleicht). */
  const MITTEILUNG = /^\d+[._\s]*Mitteilung(?![a-zäöüß]).*\.docx$/i;
  const BILDDOKU = /^Bilddokumentation(?![a-zäöüß]).*\.pdf$|[_ ]Bilddokumentation(?:[_ -]+Teil[_ ]\d+[_ ]von[_ ]\d+)?\.pdf$/i;   // wie anlagen.js
  const WORD_ANLAGE = { probenahme: /_Probenahme_\d{4}-\d{2}-\d{2}(?:_\d+)?\.docx$/i, raumbuch: /_Raumbuch_\d{4}-\d{2}-\d{2}(?:_\d+)?\.docx$/i, wandansichten: /_Wandansichten_\d{4}-\d{2}-\d{2}(?:_\d+)?\.docx$/i };
  const text = v => typeof v === 'string' ? v : v == null ? '' : String(v);
  const nfc = v => text(v).normalize('NFC');
  const key = v => nfc(v).toLowerCase();
  const base = v => text(v).split(/[\\/]/).pop();
  const nummer = id => { const m = KENNUNG.exec(text(id)); return m ? +m[1] : 0; };
  const pad = n => String(n).padStart(2, '0');
  /** Tag (JJJJ-MM-TT, Ortszeit) aus Millisekunden, ISO-Zeit oder ISO-Datum; '' wenn nicht lesbar. */
  function tag(x){
    if (typeof x === 'string' && ISO.test(x)) return x;
    if (x == null || x === '' || x === 0) return '';
    const d = new Date(x); if (!Number.isFinite(d.getTime())) return '';
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  const de = iso => ISO.test(iso || '') ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.` : '';
  const deLang = iso => ISO.test(iso || '') ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '';
  const gueltig = s => { if (typeof s !== 'string' || !ISO.test(s)) return false; const d = new Date(s + 'T12:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s; };

  /** Nummer einer Mitteilung aus dem Dateinamen („2._Mitteilung_26.0999.docx“ → 2); 0, wenn der Name keine Mitteilung ist. */
  function nrAusName(name){ const n = base(name); return MITTEILUNG.test(n) ? +(/^\d+/.exec(n)[0]) : 0; }

  /* ---------- Datensatz ---------- */
  /** Einträge mit gültiger Kennung und Nummer (andere bleiben in der Datei, werden aber nicht gezeigt). */
  function eintraege(pj){
    const l = pj && Array.isArray(pj.weitereMitteilungen) ? pj.weitereMitteilungen : [];
    return l.filter(e => e && typeof e === 'object' && !Array.isArray(e) && nummer(e.id) >= 1 && Number.isInteger(e.nr) && e.nr >= 1);
  }
  /** Zähler (ganze Zahl ≥ 1) oder null. */
  function zaehler(pj){ const z = pj ? pj.mitteilungZaehler : null; return typeof z === 'number' && Number.isInteger(z) && z >= 1 ? z : null; }
  /** Nächste Kennung: Zähler + 1; ohne Zähler höchste Kennung in der Liste + 1 (m1 gilt immer als vergeben). Nie unter einer
      Kennung, die schon in der Liste steht (falls ein Schreiber ohne Zähler darüber liegt), und nie unter auchDiese. */
  function naechsteKennung(pj, auchDiese = []){
    const n = [1, zaehler(pj) || 0];
    for (const e of (pj && Array.isArray(pj.weitereMitteilungen) ? pj.weitereMitteilungen : [])) if (e) n.push(nummer(e.id));
    for (const id of auchDiese) n.push(nummer(id));
    return 'm' + (Math.max(...n) + 1);
  }
  /** Zählerstand nach dem Vergeben dieser Kennungen: nie kleiner als vorher. */
  const zaehlerNach = (pj, ...ids) => Math.max(zaehler(pj) || 0, ...ids.map(nummer));
  /** Nummer für eine neue Mitteilung (Entscheidung 6): höchste aus Dateinamen in „Mitteilungen“ und Einträgen + 1; die
      1. Mitteilung zählt immer (auch ohne Datei), die neue ist also mindestens die 2. */
  function naechsteNr(word, pj){
    const n = [1, ...(word || []).map(w => nrAusName(w && w.name)), ...eintraege(pj).map(e => e.nr)];
    return Math.max(...n) + 1;
  }
  /** Zum Speichern: Texte getrimmt, Listen ohne leere/doppelte Werte, alles andere unverändert; leere Liste → null (Feld weg). */
  function bereinigt(l){
    const liste = v => { const s = new Set(), out = []; for (const x of v) { const t = text(x).trim(); if (t && !s.has(key(t))) { s.add(key(t)); out.push(t); } } return out; };
    const out = (Array.isArray(l) ? l : []).map(e => {
      if (!e || typeof e !== 'object' || Array.isArray(e)) return e;
      const o = { ...e };
      for (const k of ['id', 'anlass', 'von']) if (typeof o[k] === 'string') o[k] = o[k].trim();
      for (const k of ['termine', 'anlagenDazu', 'anlagenWeg']) if (Array.isArray(o[k])) o[k] = liste(o[k]);
      for (const k of ['anlagenDazu', 'anlagenWeg']) if (Array.isArray(o[k]) && !o[k].length) delete o[k];
      return o;
    });
    return out.length ? out : null;
  }

  /* ---------- Termine (aus _Projekt.json, wie ortstermine.js) ---------- */
  function termine(pj){
    const t = [{ id: 't1', datum: pj && gueltig(pj.ortstermin) ? pj.ortstermin : '', bezeichnung: text(pj && pj.ortsterminBezeichnung).trim() }];
    for (const e of (pj && Array.isArray(pj.weitereOrtstermine) ? pj.weitereOrtstermine : []))
      if (e && typeof e === 'object' && (TERMIN.exec(text(e.id)) || [])[1] >= 2) t.push({ id: e.id, datum: gueltig(text(e.datum)) ? e.datum : '', bezeichnung: text(e.bezeichnung).trim() });
    return t;
  }
  /** „20.08. (Nachbeprobung)“ – für Bezug und Rückfragen; entfernter Termin: „t3 (entfernt)“. */
  function terminText(t, kurz){
    if (!t) return '';
    if (t.entfernt) return `${t.id} (entfernt)`;
    const d = t.datum ? (kurz ? de(t.datum) : deLang(t.datum)) : 'ohne Datum';
    return t.bezeichnung ? `${d} (${t.bezeichnung})` : d;
  }

  /* ---------- Liste der Mitteilungen mit Zustand ---------- */
  /** pj: Projektdaten; word: [{ name, rel, t }] Word-Dateien in „Mitteilungen“; aufgaben: BueroAufgaben.projektLesen().aufgaben;
      o.versandt: frühere Versandangabe (#vtBox, JJJJ-MM-TT) – nur, wenn keine Büroaufgabe die Mitteilung nennt (ungefähr, wie
      Stufen.mitteilungUebergeben: Versand am Tag der Datei oder später).
      → { mitteilungen: [{ id, nr, schluessel, eintrag, datei, dateien, aufgabe, aufgaben, jeUebergeben, zustand, versandtAm,
            uebergebenAm, quelle, fest, mehrdeutig }], mehrere, bestand, ohneWord: [Aufgaben], fremd: [Aufgaben] } */
  function liste(pj, word, aufgaben, o = {}){
    const ein = eintraege(pj), jeNr = new Map();
    for (const e of ein) if (!jeNr.has(e.nr)) jeNr.set(e.nr, e);
    const dateien = new Map();
    for (const w of word || []){ const n = nrAusName(w && w.name); if (n){ if (!dateien.has(n)) dateien.set(n, []); dateien.get(n).push(w); } }
    for (const l of dateien.values()) l.sort((a, b) => (+b.t || 0) - (+a.t || 0) || text(b.name).localeCompare(text(a.name), 'de', { numeric: true }));
    const g = (aufgaben || []).filter(a => a && a.art === 'gutachten'), jeAufgabe = new Map(), ohneWord = [], fremd = [];
    for (const a of g){
      if (!text(a.word).trim()){ if (!a.geloescht) ohneWord.push(a); continue; }
      const n = nrAusName(a.word);
      if (!n){ if (!a.geloescht) fremd.push(a); continue; }
      if (!jeAufgabe.has(n)) jeAufgabe.set(n, []); jeAufgabe.get(n).push(a);
    }
    const nrn = [...new Set([...jeNr.keys(), ...dateien.keys(), ...jeAufgabe.keys()])].sort((a, b) => a - b);
    const m = nrn.map(nr => {
      const eintrag = jeNr.get(nr) || null, dl = dateien.get(nr) || [], al = (jeAufgabe.get(nr) || []).slice().sort((a, b) => text(a.erstellt).localeCompare(text(b.erstellt)));
      const aufgabe = al.filter(a => !a.geloescht).pop() || null, datei = dl[0] || null;
      let zustand = aufgabe ? (aufgabe.erledigt ? 'versandt' : 'buero') : datei ? 'entwurf' : 'arbeit', versandtAm = aufgabe && aufgabe.erledigt ? tag(aufgabe.erledigtAm) : '', quelle = aufgabe ? 'buero' : '';
      if (!aufgabe && datei && ISO.test(o.versandt || '') && o.versandt >= tag(datei.t)){ zustand = 'versandt'; versandtAm = o.versandt; quelle = 'verteiler'; }
      return { id: eintrag ? eintrag.id : '', nr, schluessel: eintrag ? eintrag.id : 'nr' + nr, eintrag, datei, dateien: dl, aufgabe, aufgaben: al, jeUebergeben: al.length > 0,
        zustand, versandtAm, uebergebenAm: aufgabe ? tag(aufgabe.erstellt) : '', quelle, fest: !!aufgabe || quelle === 'verteiler', mehrdeutig: dl.length > 1 };
    });
    return { mitteilungen: m, mehrere: m.length > 1, bestand: m.length > 1 && !ein.length, ohneWord, fremd };
  }
  // 1.63.2 (Entscheidung Basti 04.12.2026): „Entwurf“ hieß hier nur „Word-Datei da, noch nicht übergeben“ – leicht zu verwechseln mit
  // BerichtKits „ENTWURF – nicht versenden“. Jetzt „noch nicht übergeben“; liegen für die Nummer nur Entwürfe da (Name mit Entwurf,
  // Vorlage, Vorbereitung – wörtlich wie WordWahl.NEBEN der Projektzentrale, Test vergleicht): „nur Entwurf (nicht versenden)“.
  const ZUSTAND = { arbeit: 'in Arbeit', entwurf: 'noch nicht übergeben', buero: 'beim Büro', versandt: 'versandt' };
  const NEBEN = /entwurf|vorlage|vorbereitung/i;
  /** Liegen für die Mitteilung nur Entwürfe (keine fertige Word-Datei)? */
  const nurEntwurf = m => !!m && m.zustand === 'entwurf' && Array.isArray(m.dateien) && m.dateien.length > 0 && m.dateien.every(w => NEBEN.test(base(w && w.name)));
  /** „versandt 15.08.“, „beim Büro“, „noch nicht übergeben“, „nur Entwurf (nicht versenden)“, „in Arbeit“ */
  const zustandText = m => m.zustand === 'versandt' ? `versandt${m.versandtAm ? ' ' + de(m.versandtAm) : ''}` : nurEntwurf(m) ? 'nur Entwurf (nicht versenden)' : ZUSTAND[m.zustand] || '';
  /** Darf die Mitteilung entfernt werden? Nur mit Eintrag, ohne Word-Datei und nie übergeben (Entscheidung 11). */
  const entfernbar = m => !!m && !!m.eintrag && !m.datei && !m.jeUebergeben && m.zustand === 'arbeit';
  /** Vorwahl in der Zeile: gemerkte Wahl (Kennung oder „nr<n>“), sonst die neueste nicht versandte, sonst die neueste. */
  function vorwahl(l, gemerkt){
    const m = (l && l.mitteilungen) || [];
    return m.find(x => gemerkt && x.schluessel === gemerkt) || m.filter(x => x.zustand !== 'versandt').pop() || m[m.length - 1] || null;
  }

  /* ---------- Grenze und Vorwahl beim Anlegen (Abschnitt 3) ---------- */
  /** Ende einer Mitteilung für die Vorwahl: Übergabe (erste nicht zurückgezogene Büroaufgabe), sonst Versand laut früheren
      Versandangaben, sonst Dateizeit der Word-Datei; ohne alles null. → { datum, quelle, text } | null */
  function ende(m, o = {}){
    if (!m) return null;
    const a = (m.aufgaben || []).filter(x => !x.geloescht)[0];
    if (a && tag(a.erstellt)) return { datum: tag(a.erstellt), quelle: 'uebergabe', text: `nach der Übergabe am ${de(tag(a.erstellt))}` };
    if (m.quelle === 'verteiler' && m.versandtAm) return { datum: m.versandtAm, quelle: 'versand', text: `nach dem Versand am ${de(m.versandtAm)} (frühere Versandangaben)` };
    if (!m.aufgaben.length && ISO.test(o.versandt || '') && m.datei && o.versandt >= tag(m.datei.t)) return { datum: o.versandt, quelle: 'versand', text: `nach dem Versand am ${de(o.versandt)} (frühere Versandangaben)` };
    if (m.datei && tag(m.datei.t)) return { datum: tag(m.datei.t), quelle: 'datei', text: `nach dem letzten Speichern der Word-Datei am ${de(tag(m.datei.t))}` };
    return null;
  }
  /** Grenze für die 1. Mitteilung (3.2). */
  const grenze = (l, o) => ende(((l && l.mitteilungen) || [])[0], o);
  /** Vorwahl der Termine je Spalte. spalten: [{ schluessel, eintrag?, m? }] in Nummernfolge (bestehende Mitteilungen, dann
      die neue). Bestehende Einträge behalten ihre Termine (nicht neu gerechnet). Termine, die in keinem Eintrag stehen, gehen
      bei Spalten ohne Eintrag nach dem Datum: zur ersten Mitteilung, deren Ende am Termintag oder später liegt (ohne Ende:
      offen); hat die erste Mitteilung kein Ende, geht nur der neueste Termin an die letzte Spalte (3.2). Gibt es schon Einträge,
      bekommt die neue Spalte alles, was in keinem Eintrag steht (M6, Regel 3.3). Haben alle Spalten Einträge (ab 1.55 „zuordnen …“),
      geht ein freier Termin nach dem Datum an die erste nicht übergebene passende Mitteilung. → { <schluessel>: [Termin-Kennungen] } */
  function vorwahlTermine(pj, spalten, o = {}){
    const t = termine(pj), out = {};
    const inEintrag = new Set(); for (const s of spalten) if (s.eintrag && Array.isArray(s.eintrag.termine)) s.eintrag.termine.forEach(x => inEintrag.add(text(x)));
    for (const s of spalten) out[s.schluessel] = s.eintrag && Array.isArray(s.eintrag.termine) ? s.eintrag.termine.map(text).filter(x => t.some(y => y.id === x)) : [];
    const frei = t.filter(x => !inEintrag.has(x.id)), offen = spalten.filter(s => !s.eintrag);
    if (!frei.length) return out;
    if (!offen.length){
      // ab 1.55 (P3, „zuordnen …“ aus der gelben Zeile): alle Spalten haben Einträge – ein neuer Termin nach dem Datum: zur ersten
      // Mitteilung, deren Ende am Termintag oder später liegt (ohne Ende: dorthin), sonst zur neuesten; nie in eine übergebene
      const enden = spalten.map(s => ende(s.m, o));
      for (const x of frei){
        if (!x.datum) continue;
        let i = enden.findIndex(e => !e || x.datum <= e.datum); if (i < 0) i = spalten.length - 1;
        if (!spalten[i].gesperrt && !(spalten[i].m && spalten[i].m.fest)) out[spalten[i].schluessel].push(x.id);
      }
      return out;
    }
    if (spalten.some(s => s.eintrag)){ out[offen[offen.length - 1].schluessel].push(...frei.map(x => x.id)); return out; }
    const enden = offen.map(s => ende(s.m, o));
    if (!enden[0] && frei.length > 1 && offen.length > 1){
      const neu = frei.filter(x => x.datum).sort((a, b) => a.datum.localeCompare(b.datum)).pop() || frei[frei.length - 1];
      for (const x of frei) out[(x === neu ? offen[offen.length - 1] : offen[0]).schluessel].push(x.id);
      return out;
    }
    for (const x of frei){
      const i = x.datum ? enden.findIndex(e => !e || x.datum <= e.datum) : 0;
      out[offen[i < 0 ? offen.length - 1 : i].schluessel].push(x.id);
    }
    return out;
  }

  /* ---------- Laboraufträge (ab 1.55.0) ---------- */
  const gross = v => text(v).trim().toUpperCase();
  /** Was die Projektzentrale aus „_Ergebnisse.json“ (ResultKit, format spektron-ergebnisse, version 1) behält – nur im Speicher:
      Kennung je Label (auftrag.proben[].auftrag), je geltendem Bericht sources.pdf und Labels, offen[], Namen in dateien[]. */
  function ergebnisAuszug(o){
    if (!o || typeof o !== 'object') return null;
    const kennung = {}, proben = o.auftrag && Array.isArray(o.auftrag.proben) ? o.auftrag.proben : [];
    for (const x of proben) if (x && typeof x.label === 'string' && typeof x.auftrag === 'string' && /^a\d+$/.test(x.auftrag)) kennung[gross(x.label)] = x.auftrag;
    const berichte = (Array.isArray(o.berichte) ? o.berichte : []).filter(b => b && typeof b === 'object').map(b => ({ bericht: text(b.bericht),
      pdf: b.sources && typeof b.sources.pdf === 'string' ? base(b.sources.pdf) : '', labels: (Array.isArray(b.proben) ? b.proben : []).map(x => x && gross(x.label)).filter(Boolean),
      // Proben des Berichts ohne Probennummer (Labor-Probe, die ResultKit keiner LabelKit-Probe zuordnen konnte) – Bericht dann „unbekannt“.
      // Nicht zu sehen sind Proben ohne Werte: ResultKit schreibt sie nicht in berichte[].proben.
      ohneLabel: (Array.isArray(b.proben) ? b.proben : []).filter(x => !x || !gross(x.label)).length,
      // ab 1.67.0 (ResultKit 2.8.0): von Hand gewählte Mitteilung des Prüfberichts (Kennung „m2“) – nur, wenn gesetzt
      ...(typeof b.mitteilung === 'string' && b.mitteilung.trim() ? { mitteilung: b.mitteilung.trim() } : {}) }));
    return { kennung, berichte, offen: (Array.isArray(o.offen) ? o.offen : []).map(gross).filter(Boolean),
      dateien: (Array.isArray(o.dateien) ? o.dateien : []).map(d => d && typeof d.name === 'string' ? base(d.name) : '').filter(Boolean), mitAuftrag: !!(o.auftrag && proben.length) };
  }
  /** Wahl von Hand je Prüfbericht-PDF (ab 1.67.0, MITTEILUNG-JE-BERICHT v1 wie BerichtKit bericht-mitteilung.js und ResultKit
      src/mitteilung.ts): auszug = ergebnisAuszug(…) → Map key(PDF-Name) → Kennung der Mitteilung | null (keine Wahl). Gilt auch, wenn die
      Übernahme veraltet ist oder LabelKit nur einen Auftrag hat – die Wahl ist eine Entscheidung im Büro, keine gerechnete Zuordnung.
      Nennen mehrere Berichte dieselbe PDF, zählt die Wahl nur, wenn sie gleich ist. */
  function wahlAus(auszug){
    if (!auszug || !Array.isArray(auszug.berichte)) return null;
    const je = new Map();
    for (const b of auszug.berichte){
      if (!b || !b.pdf) continue;
      const k = key(b.pdf), w = text(b.mitteilung);
      je.set(k, je.has(k) && je.get(k) !== w ? null : w);
    }
    const out = new Map([...je].filter(([, w]) => w));
    return out.size ? out : null;
  }
  /** Sätze zum Grund „Auftrag unbekannt“ (F3). */
  const GRUND = {
    veraltet: 'ResultKit-Übernahme veraltet – in ResultKit erneut übernehmen',
    labelkit: 'LabelKit-Datei gerade nicht lesbar oder nicht gefunden – gleich noch einmal (Fenster wechseln) oder in LabelKit öffnen',
    keine: 'noch nicht in ResultKit übernommen',
    fehler: 'Ergebnisdatei von ResultKit nicht lesbar – in ResultKit erneut übernehmen',
    unklar: 'Stand der ResultKit-Übernahme nicht prüfbar',
    kennung: 'Laboraufträge in ResultKit passen nicht zu LabelKit – in ResultKit erneut übernehmen',
    ersetzt: 'ersetzt oder nicht als geltender Prüfbericht übernommen',
    nicht: 'nicht in der ResultKit-Übernahme',
    mehrdeutig: 'mehrere Prüfberichte der Übernahme nennen diese PDF',
  };
  const nummerA = id => { const m = /^a(\d+)$/.exec(text(id)); return m ? +m[1] : 0; };
  const auftragWort = nrs => { const l = [...new Set(nrs)].sort((a, b) => a - b); return l.length === 1 ? `Auftrag ${l[0]}` : `Aufträge ${l.join(', ')}`; };
  /** Lage der Laboraufträge im Projekt. lk = Laborauftraege.lesen(LabelKit-Datei) | null; erg = ergebnisAuszug(…) mit veraltet
      (true/false; undefined = Stand nicht prüfbar) und fehler, oder null (keine Übernahme). → null, wenn LabelKit keine Kennung hat
      (ein Auftrag: alles wie bis 1.54.0). Sonst { auftraege, neu, ok, grund, pdf(name) → { auftraege: [Kennungen] } | { grund },
      offen(id) → Anzahl offener Proben des Auftrags (nur bei ok), auftrag(id), name(id) }. */
  function auftragsLage(lk, erg){
    if (!lk || !lk.mehrere) return null;
    const je = new Map(lk.auftraege.map(a => [a.id, a]));
    let grund = '';
    if (erg && erg.lkFehler) grund = 'labelkit';
    else if (!erg) grund = 'keine';
    else if (erg.fehler) grund = 'fehler';
    else if (erg.veraltet === true) grund = 'veraltet';
    else if (erg.veraltet !== false) grund = 'unklar';
    else {
      const labels = new Set([...Object.keys(erg.kennung || {}), ...Object.keys(lk.kennungJe || {})]);
      for (const l of labels) if (((erg.kennung || {})[l] || '') !== ((lk.kennungJe || {})[l] || '')){ grund = 'kennung'; break; }
    }
    const ok = !grund;
    function pdf(name){
      if (!ok) return { grund: GRUND[grund], art: grund };
      const n = key(base(name)), treffer = erg.berichte.filter(b => b.pdf && key(b.pdf) === n);
      if (treffer.length > 1) return { grund: GRUND.mehrdeutig, art: 'mehrdeutig' };
      if (!treffer.length){
        const zwilling = /^(.*?) \(\d+\)(\.pdf)$/i.exec(nfc(base(name)));
        const b = zwilling ? erg.berichte.find(x => x.pdf && key(x.pdf) === key(zwilling[1] + zwilling[2])) : null;
        if (b) return { grund: `nicht in der Übernahme – vielleicht eine Kopie von „${b.pdf}“`, art: 'kopie' };
        if (erg.dateien.some(d => key(d) === n)) return { grund: GRUND.ersetzt, art: 'ersetzt' };
        return { grund: GRUND.nicht, art: 'nicht' };
      }
      const b = treffer[0], ohne = b.labels.filter(l => !lk.kennungJe[l]);
      if (b.ohneLabel) return { grund: `enthält ${b.ohneLabel === 1 ? 'eine Probe' : b.ohneLabel + ' Proben'} ohne Probennummer`, art: 'ohneKennung' };
      if (ohne.length) return { grund: `enthält Proben ohne Laborauftrag in LabelKit (${ohne.slice(0, 4).join(', ')}${ohne.length > 4 ? ' …' : ''})`, art: 'ohneKennung' };
      const ids = [...new Set(b.labels.map(l => lk.kennungJe[l]))].sort((x, y) => (je.has(x) ? je.get(x).nr : 0) - (je.has(y) ? je.get(y).nr : 0));
      return ids.length ? { auftraege: ids } : { grund: GRUND.nicht, art: 'leer' };
    }
    const offen = id => ok ? erg.offen.filter(l => lk.kennungJe[l] === id).length : null;
    const name = id => { const a = je.get(id), m = /^a(\d+)$/.exec(text(id)); return a ? `Auftrag ${a.nr}` : m ? `Auftrag ${m[1]}` : `Auftrag „${text(id)}“`; };
    return { auftraege: lk.auftraege, neu: lk.neu, ok, grund: grund ? GRUND[grund] : '', grundArt: grund, pdf, offen, auftrag: id => je.get(id) || null, name, aufgebaut: !!lk.aufgebaut };
  }
  /** Aufträge einer Mitteilung: gespeichert (Eintrag) ∪ bei übergebenen aus den festen Prüfberichten gerechnet. → null ohne Lage;
      sonst { ids: Set, gespeichert, gerechnet, unbekannt: gespeicherte Kennungen, die LabelKit nicht kennt, festUnbekannt: [{ pfad, grund }] } */
  function auftraegeVon(m, lage){
    if (!lage || !m) return null;
    const gespeichert = m.eintrag && Array.isArray(m.eintrag.auftraege) ? [...new Set(m.eintrag.auftraege.map(text).map(x => x.trim()).filter(Boolean))] : [];
    const gerechnet = [], festUnbekannt = [];
    if (m.fest) for (const p of festeDateien(m)){
      if (artVon(p) !== 'pruefbericht') continue;
      const info = lage.pdf(base(p));
      if (info.auftraege) for (const id of info.auftraege){ if (!gerechnet.includes(id)) gerechnet.push(id); }
      else festUnbekannt.push({ pfad: p, grund: info.grund });
    }
    return { ids: new Set([...gespeichert, ...gerechnet]), gespeichert, gerechnet, unbekannt: gespeichert.filter(id => !lage.auftrag(id)), festUnbekannt };
  }
  /** Was zu keiner Mitteilung gehört (P3): Termine, die in keinem Eintrag stehen (nur, wenn es Einträge gibt), und Aufträge, die in
      keiner Mitteilung stehen (nur mit Lage). Nur bei mehreren Mitteilungen. → { termine: [{ id, datum, nr }], auftraege, unklar, festUnbekannt } | null */
  function frei(l, lage, pj){
    const ms = (l && l.mitteilungen) || [];
    if (!l || !l.mehrere) return null;
    const ein = ms.filter(m => m.eintrag), t = termine(pj);
    const tFrei = ein.length ? t.map((x, i) => ({ ...x, nr: i + 1 })).filter(x => !ein.some(m => Array.isArray(m.eintrag.termine) && m.eintrag.termine.map(text).includes(x.id))) : [];
    const von = ms.map(m => auftraegeVon(m, lage));
    // Sind die Aufträge einer übergebenen Mitteilung gerade nicht zu rechnen (z. B. Übernahme veraltet), gelten Aufträge bis zu ihrer
    // Übergabe nicht als „frei“ (sie stehen vermutlich in ihr) – sie heißen „unklar“, mit dem Grund; zuordnen lässt sich dort nichts.
    const unklarBis = ms.map((m, i) => von[i] && von[i].festUnbekannt.length ? ende(m) : null).filter(Boolean).map(g => g.datum).sort().pop() || '';
    const nirgends = lage ? lage.auftraege.filter(a => !von.some(v => v && v.ids.has(a.id))) : [];
    const unklar = nirgends.filter(a => unklarBis && a.am && a.am <= unklarBis);
    return { termine: tFrei, auftraege: nirgends.filter(a => !unklar.includes(a)), unklar, festUnbekannt: von.flatMap((v, i) => v ? v.festUnbekannt.map(x => ({ ...x, m: ms[i] })) : []) };
  }
  /** „Termin 3 (05.09.) · Auftrag 3 (07.09.)“ */
  const freiText = f => !f ? '' : [...f.termine.map(x => `Termin ${x.nr} (${x.datum ? de(x.datum) : 'ohne Datum'})`), ...f.auftraege.map(a => `Auftrag ${a.nr} (${a.am ? de(a.am) : 'ohne Datum'})`)].join(' · ');
  /** Zeile der Rückfrage: „Auftrag 2 · 22.08. · 8 Proben (P14–P21) · Probenahme 20.08.“ */
  function auftragText(a){
    const n = a.proben.length, pn = a.probenahme || [];
    return [`Auftrag ${a.nr}`, a.am ? de(a.am) : 'ohne Datum', `${n} ${n === 1 ? 'Probe' : 'Proben'}${n ? ` (${nrListe(a.proben)})` : ''}`,
      pn.length ? `Probenahme ${pn[0] === pn[1] ? de(pn[0]) : de(pn[0]) + '–' + de(pn[1])}` : ''].filter(Boolean).join(' · ');
  }
  /** „P14–P21, A1–A3“ – Zahlen sind P-Nummern, 'A5' eigene Asbest-Nummern (LabelKit 5.12.0, wie laborauftraege.js nrListeText) */
  function nrListe(nrs){
    const istA = k => typeof k === 'string' && /^A\d+$/.test(k), teile = [];
    for (const a of [false, true]){
      const s = [...new Set((nrs || []).filter(k => istA(k) === a).map(k => a ? Number(k.slice(1)) : k))].sort((x, y) => x - y), v = a ? 'A' : 'P';
      for (let i = 0; i < s.length;){ let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; teile.push(j > i ? v + s[i] + '–' + v + s[j] : v + s[i]); i = j + 1; }
    }
    return teile.join(', ');
  }
  /** Vorwahl der Aufträge je Spalte (P2). spalten wie bei vorwahlTermine ({ schluessel, eintrag?, m?, nr, gesperrt? }, älteste zuerst);
      o: { versandt, termine: Vorwahl der Termine je Spalte, pj }. Bestehende Einträge behalten ihre Aufträge, übergebene Mitteilungen
      haben zusätzlich die gerechneten (gesperrt). Aufträge, die in keiner Spalte stehen, gehen nach dem DATUM DES AUFTRAGS – nie nach
      dem Probenahmedatum: liegt es nach dem Ende einer Mitteilung (Übergabe, sonst frühere Versandangabe, sonst Dateizeit der
      Word-Datei), zur nächsten; trifft das eine Mitteilung ohne Ende, entscheidet ab dort der späteste Termin am oder vor dem
      Auftragsdatum. Fällt die Wahl auf eine übergebene Mitteilung, wird nichts vorgewählt (Satz). → { vor: { schluessel: [ids] }, saetze } */
  function vorwahlAuftraege(lage, spalten, o = {}){
    const vor = {}, saetze = [];
    if (!lage) return { vor, saetze };
    const belegt = new Set();
    for (const s of spalten){
      const v = s.m ? auftraegeVon(s.m, lage) : null, eigen = s.eintrag && Array.isArray(s.eintrag.auftraege) ? s.eintrag.auftraege.map(text).filter(Boolean) : [];
      vor[s.schluessel] = [...new Set([...eigen, ...(v && s.m.fest ? v.gerechnet : [])])];
      vor[s.schluessel].forEach(x => belegt.add(x));
    }
    const enden = spalten.map(s => ende(s.m, o)), tDatum = new Map(termine(o.pj).map(t => [t.id, t.datum]));
    const nicht = e => e.text.replace(/^nach /, 'nicht nach ');
    for (const a of lage.auftraege){
      if (belegt.has(a.id)) continue;
      const was = `Auftrag ${a.nr}${a.am ? ' vom ' + de(a.am) : ''}`;
      if (!a.am){ saetze.push(`${was} hat kein Datum – bitte selbst zuordnen.`); continue; }
      let i = enden.findIndex(e => !e || a.am <= e.datum), wie = '';
      if (i < 0){ i = spalten.length - 1; wie = `liegt ${enden[i].text}`; }   // nach dem Ende aller Mitteilungen: die neueste
      else if (!enden[i] && spalten.length - i > 1){
        // ohne Grenze: ab hier die Mitteilung mit dem spätesten Termin am oder vor dem Auftragsdatum (gleicher Tag: die neuere)
        let best = -1, tag = '';
        for (let j = i; j < spalten.length; j++){
          const d = ((o.termine || {})[spalten[j].schluessel] || []).map(id => tDatum.get(id)).filter(x => x && x <= a.am).sort().pop() || '';
          if (d && d >= tag){ tag = d; best = j; }
        }
        if (best >= 0){ i = best; wie = `letzter Termin davor ${de(tag)}`; }
        else wie = i > 0 ? `liegt ${enden[i - 1].text}` : 'kein Termin davor';
      }
      else wie = i > 0 && enden[i - 1] ? `liegt ${enden[i - 1].text}` : enden[i] ? `liegt ${nicht(enden[i])}` : 'kein Termin davor';
      const s = spalten[i];
      if (s.gesperrt || (s.m && s.m.fest)){ saetze.push(`${was} ${wie} – nach dem Datum die ${s.nr}. Mitteilung, die schon übergeben ist: nicht vorgewählt, bitte prüfen.`); continue; }
      vor[s.schluessel].push(a.id);
      saetze.push(`${was} ${wie} → ${s.nr}. Mitteilung`);
    }
    return { vor, saetze };
  }

  /* ---------- Anlagen ---------- */
  /** Art einer Anlage nach Ordner und Name (wie BerichtKit sie erkennt). */
  function artVon(pfad){
    const p = nfc(pfad), ordner = key(p.split('/')[0]), n = base(p);
    if (ordner === 'laborergebnisse' && /\.pdf$/i.test(n)) return 'pruefbericht';
    if (ordner === 'fotos' && BILDDOKU.test(n)) return 'bilddoku';
    if ((ordner === 'pläne' || ordner === 'plaene') && /^Probenplan\b.*\.pdf$/i.test(n)) return / - Ergebniskarte(?: \(\d+\))?\.pdf$/i.test(n) ? 'ergebniskarte' : 'probenplan';
    if (ordner === 'mitteilungen') for (const [a, re] of Object.entries(WORD_ANLAGE)) if (re.test(n)) return a;
    return 'sonstiges';
  }
  const titelVon = (A, art) => (A && A.ARTEN && A.ARTEN[art] ? A.ARTEN[art].titel : 'Anlage');
  /** Zeilen nach der Hausreihenfolge nummerieren – mit BerichtKits zusammenstellen() (anlagen.js), damit beide Apps dieselben
      Nummern rechnen: Prüfberichte (je eine Nummer, in der gegebenen Reihenfolge) → Bilddokumentation → Probenplan → optionale
      Arten → Weiteres. Mehrere Dateien derselben Art (Bilddoku je Termin, Plan je Geschoss) sind eine Anlage. Zeilen ohne Datei
      bekommen keine Nummer. o.ohnePruefbericht: kein Platzhalter „Prüfbericht folgt“. → Zeilen mit nr (null = keine Nummer) */
  function nummerieren(zeilen, A, o = {}){
    const z = zeilen.map(x => ({ ...x, nr: null }));
    // ohne anlagen.js (z. B. veralteter Zwischenspeicher): fortlaufend in der gegebenen Folge – nie still eine Anlage verlieren
    if (!A || typeof A.zusammenstellen !== 'function'){ let n = 0; for (const x of z) if (x.dateien && x.dateien.length) x.nr = ++n; return z; }
    const mitDatei = z.filter(x => x.dateien && x.dateien.length);
    const pruef = mitDatei.filter(x => x.art === 'pruefbericht'), gefunden = {}, wahl = {}, extra = [];
    const profil = A.PROFILE.asbest, arten = [...profil.fest, ...profil.optional];
    for (const art of arten){
      const r = mitDatei.filter(x => x.art === art); if (!r.length) continue;
      const dateien = r.flatMap(x => x.dateien);
      gefunden[art] = { art, dateien, t: 0, key: 'pz', veraltet: false, grund: '', unvollstaendig: false, nrImDokument: 0, nrQuelle: '', details: '' };
      wahl[art] = { an: true, key: 'pz' };
    }
    for (const x of mitDatei) if (x.art !== 'pruefbericht' && !arten.includes(x.art)) extra.push({ pfad: x.dateien[0], bezeichnung: x.titel || '' });
    const erg = A.zusammenstellen({ profil: 'asbest', pruefberichte: pruef.map(x => ({ nr: x.titel || '', pdf: x.dateien[0] })), gefunden, wahl, extra,
      ohnePruefbericht: !!o.ohnePruefbericht, ohneEigeneProbenahme: true });
    for (const a of erg.liste){
      if (a.art === 'pruefbericht' && !a.dateien.length){   // Platzhalter „Prüfbericht folgt“ – wie im Bericht Anlage 1, gelb
        const x = z.find(y => y.art === 'pruefbericht' && !(y.dateien && y.dateien.length) && y.nr == null);
        if (x) x.nr = a.nr; else z.unshift({ art: 'pruefbericht', titel: 'Prüfbericht', dateien: [], herkunft: 'fehlt', herkunftText: '', fehlt: true, grund: 'kein Prüfbericht zugeordnet', veraltet: null, termin: '', nr: a.nr });
      }
      else if (a.art === 'pruefbericht'){ const x = pruef.find(y => y.dateien[0] === a.dateien[0] && y.nr == null); if (x) x.nr = a.nr; }
      else if (a.art === 'sonstiges'){ const x = mitDatei.find(y => !arten.includes(y.art) && y.art !== 'pruefbericht' && y.dateien[0] === a.dateien[0] && y.nr == null); if (x) x.nr = a.nr; }
      else mitDatei.filter(y => y.art === a.art).forEach(y => { y.nr = a.nr; });
    }
    // in Nummernfolge; Zeilen ohne Nummer (fehlt) hinter den Zeilen ihrer Art (Hausreihenfolge)
    const ORD = ['pruefbericht', ...arten, 'sonstiges'], rang = a => { const i = ORD.indexOf(a); return i < 0 ? ORD.length - 1 : i; };
    return z.map((x, i) => [x, i]).sort((a, b) => rang(a[0].art) - rang(b[0].art) || (a[0].nr == null ? 1e9 : a[0].nr) - (b[0].nr == null ? 1e9 : b[0].nr) || a[1] - b[1]).map(a => a[0]);
  }
  /** Pfade in Nummernfolge (Übergabe ans Büro, auch bei einer Mitteilung – Entscheidung 7). Jeder Pfad genau einmal; was keine
      Anlage im Sinne von anlagen.js ist, kommt als „Weiteres“ in der gegebenen Reihenfolge ans Ende. reihe: Pfade in der
      Reihenfolge des Berichts (berichte[].anlagen), falls bekannt – bestimmt die Folge der Prüfberichte. */
  function sortiert(pfade, A, reihe){
    const r = (reihe || []).map(key), pos = p => { const i = r.indexOf(key(p)); return i < 0 ? 1e6 : i; };
    const gesehen = new Set(), liste = [];
    for (const p of pfade || []) { const t = text(p); if (t && !gesehen.has(key(t))) { gesehen.add(key(t)); liste.push(t); } }
    const geordnet = liste.map((p, i) => [p, i]).sort((a, b) => artVon(a[0]) === 'pruefbericht' && artVon(b[0]) === 'pruefbericht' ? pos(a[0]) - pos(b[0]) || a[1] - b[1] : a[1] - b[1]).map(a => a[0]);
    const z = nummerieren(geordnet.map(p => ({ art: artVon(p), titel: base(p).replace(/\.[^.]+$/, ''), dateien: [p] })), A, { ohnePruefbericht: true });
    const out = z.filter(x => x.nr != null).flatMap(x => x.dateien);
    for (const p of liste) if (!out.some(x => key(x) === key(p))) out.push(p);
    return out;
  }

  /** Bilddoku eines Termins: FotoKit 2.7.0 bilddokus[t] → bei Termin 1 ohne bilddokus die gemerkte bilddoku → PDF mit dem
      Termindatum im Namen (O4). t.id 'alle' (ab 1.57.0, B10): die Bilddoku „alle Termine“ (bilddokus.alle), nie nach dem Namen.
      o.fund (ab 1.57.0, für BerichtKit): zusätzlich der Fund, wie anlagen.js ihn für die Haken braucht (key, veraltet, unklar …).
      → { dateien: ['Fotos/…'], quelle: 'fotokit'|'name', veraltet[, fund] } | null */
  /** Fotos, mit denen der Stand einer Bilddoku je Termin (bilddokus[id].bestand) verglichen wird – ab 1.62.1 (Fehler 4a,
      claude/spektron-tour-ortstermin2-plan.md). FotoKit 2.7 merkt dort nur die Fotos dieses Termins, auch aus Unterordnern
      („Ordner/Datei“). e.bilderAlle (BerichtKit): [{ name }] direkt in „Fotos“ und eine Ebene darunter, gelesen wie FotoKit.
      Gefiltert nach FotoKits Zuordnung (wie dessen terminVon; nur gelesen): Unterordner → ordnerTermine[Ordner]; direkt in „Fotos“
      → bilder[Datei].termin, sonst ordnerTermine[""]. Eine Kennung, die es nicht (mehr) gibt, zählt zu keinem Termin; 'alle' → alle
      Fotos. Ein Foto, das FotoKit wegen „Fotos übernehmen“ (bis 2.6.0) selbst noch ohne Termin zeigt, zählt hier nach
      ordnerTermine[""] – dann meldet BerichtKit eher „veraltet“, nie still „aktuell“.
      Nur noch ein Termin, aber Dokus je Termin gemerkt (früher mehrere Termine): alle Fotos – für FotoKit gehört dann jedes Foto,
      auch aus Unterordnern, zu Termin 1 (terminVon), und so steht es im bestand einer danach erstellten Doku.
      Ohne e.bilderAlle (Projektzentrale): e.bilder wie bis 1.62.0. */
  function bilderJeTermin(id, e, fk){
    const alle = e && Array.isArray(e.bilderAlle) ? e.bilderAlle : null, ts = termine(e && e.pj);
    if (!alle) return e ? e.bilder : undefined;
    if (id === 'alle' || ts.length < 2) return alle.slice();
    const ids = new Set(ts.map(x => x.id)), eigen = (o, k) => o && typeof o === 'object' && !Array.isArray(o) && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
    const gilt = v => typeof v === 'string' && ids.has(v) ? v : null;
    const ausOrdner = o => { const v = eigen(fk && fk.ordnerTermine, o); return gilt(v && typeof v === 'object' ? v.termin : null); };
    return alle.filter(f => {
      const n = text(f && f.name), i = n.indexOf('/');
      if (i >= 0) return ausOrdner(n.slice(0, i)) === id;
      const b = eigen(fk && fk.bilder, n);
      if (b && typeof b === 'object' && b.termin !== undefined) return gilt(b.termin) === id;
      return ausOrdner('') === id;
    });
  }
  function bilddokuFuer(t, e, A, o){
    const fotos = (e && e.fotos) || [], fk = e && e.fk && typeof e.fk === 'object' ? e.fk : null, mitFund = !!(o && o.fund);
    const da = new Map(fotos.map(f => [key(f.name), f]));
    const jeTermin = !!(fk && fk.bilddokus && typeof fk.bilddokus === 'object' && fk.bilddokus[t.id]);
    const vermerk = jeTermin ? fk.bilddokus[t.id]
      : fk && t.id === 't1' && !fk.bilddokus && fk.bilddoku && (!fk.bilddoku.termin || fk.bilddoku.termin === 't1') ? fk.bilddoku : null;
    if (vermerk){
      const namen = (Array.isArray(vermerk.dateien) ? vermerk.dateien : [vermerk.dateien]).map(text).filter(Boolean).map(base);
      if (namen.length && namen.every(n => da.has(key(n)))){
        let veraltet = null, k = null;
        if (A && typeof A.bilddokuFinden === 'function'){
          const fk2 = { ...fk, bilddoku: vermerk, dokuGeaendert: fk.dokuGeaendertJe && fk.dokuGeaendertJe[t.id] !== undefined ? fk.dokuGeaendertJe[t.id] : fk.bilddokus ? undefined : fk.dokuGeaendert };
          const bilder = jeTermin ? bilderJeTermin(t.id, e, fk) : e.bilder;   // 4a: Doku je Termin nur mit den Fotos dieses Termins
          k = A.bilddokuFinden(namen.map(n => da.get(key(n))), fk2, e.projektNr || '', [], bilder, e.projekt);   // Fotos und Deckblatt (o15), wenn bekannt (BerichtKit)
          veraltet = k ? k.veraltet : null;
        }
        const dateien = namen.map(n => 'Fotos/' + nfc(da.get(key(n)).name));
        return mitFund ? { dateien, quelle: 'fotokit', veraltet, fund: k } : { dateien, quelle: 'fotokit', veraltet };
      }
    }
    if (!t.datum) return null;
    const imNamen = fotos.filter(f => BILDDOKU.test(nfc(f.name)) && nfc(f.name).includes('_' + t.datum) && !/alle Termine/i.test(nfc(f.name))).sort((a, b) => nfc(a.name).localeCompare(nfc(b.name), 'de', { numeric: true }));
    if (!imNamen.length) return null;
    const dateien = imNamen.map(f => 'Fotos/' + nfc(f.name));
    if (!mitFund) return { dateien, quelle: 'name', veraltet: null };
    // Mit Fund (BerichtKit): dieselbe Prüfung wie sonst (anlagen.js bilddokuFinden) – Teile, Projektnummer im Namen; ein fremdes Projekt
    // ist kein Fund (Codex #97). Stand nicht prüfbar (FotoKit hat zu dieser PDF nichts vermerkt) – wie eine Bilddoku vor FotoKit 1.29
    const g = A && typeof A.bilddokuFinden === 'function' ? A.bilddokuFinden(imNamen, null, e.projektNr || '', []) : null;
    if (!g) return null;
    return { dateien: g.dateien, quelle: 'name', veraltet: null, fund: { ...g, veraltet: null, grund: g.unvollstaendig || g.ohneNr ? g.grund : 'nach dem Datum im Namen zugeordnet – Stand nicht prüfbar' } };
  }
  /* ---------- Wahl je Mitteilung (ab 1.57.0, claude/berichtkit-ortstermine-plan.md 4.4, B9, B10) ----------
     Reine Funktionen, mit denen die Projektzentrale (anlagenListen) und BerichtKit (Stufe 4, dieselbe Datei byte-gleich) die Anlagen einer
     Mitteilung gleich rechnen: Prüfberichte je Auftrag, Bilddokumentation je Termin, Plan/Ergebniskarte je Tag, Anlage Probenahme je Tag.
     l = liste(), m = eine ihrer Mitteilungen, e wie bei anlagenListen (dazu für die Anlage Probenahme e.mitteilungen [{name, t}] in
     „Mitteilungen“, e.protokoll, e.plan), A = anlagen.js. o.fund: je Zeile zusätzlich der Fund (anlagen.js) für BerichtKits Haken. */
  /** Gemeinsamer Rahmen einer Liste (Termine, feste Listen, Aufträge je Mitteilung) */
  function rahmen(l, e){
    e = e || {};
    const ms = (l && l.mitteilungen) || [], t = termine(e.pj), tJe = new Map(t.map(x => [x.id, x]));
    const festJe = new Map(ms.map(m => [m.schluessel, new Set(festeDateien(m).map(key))]));
    const inFestAnderer = (m, p) => ms.some(x => x !== m && festJe.get(x.schluessel).has(key(p)));
    const lage = e.lage || null, vonJe = new Map(ms.map(m => [m.schluessel, auftraegeVon(m, lage)]));
    const nrn = ids => ids.map(id => (lage.auftrag(id) || { nr: nummerA(id) }).nr);
    const mitAuftrag = (id, ohne) => ms.filter(x => x !== ohne && vonJe.get(x.schluessel).ids.has(id));
    const festIn = m => p => ms.filter(x => x !== m && festJe.get(x.schluessel).has(key(p))).map(x => x.nr);
    // ab 1.67.0: Wahl von Hand in ResultKit (wahlAus) – hand(p) → { m: Mitteilung | null, w: Kennung } | null; m null = Kennung gibt es nicht
    const wahl = e.wahl instanceof Map && l && l.mehrere ? e.wahl : null;
    const hand = p => { const w = wahl && wahl.get(key(base(p))); return w ? { m: ms.find(x => x.eintrag && x.id === w) || null, w } : null; };
    return { e, ms, t, tJe, festJe, inFestAnderer, lage, vonJe, nrn, mitAuftrag, festIn, hand };
  }
  const bezVon = m => m && m.eintrag && Array.isArray(m.eintrag.termine) ? m.eintrag.termine.map(text) : null;
  /** Prüfberichte einer (nicht übergebenen) Mitteilung aus dem Bezug: ohne Lage „noch in keiner Mitteilung“ (= in keiner festen Liste einer
      anderen); mit Lage (ab 1.55.0, P5, P6) nach den Aufträgen ihrer Proben, bei unbekanntem Auftrag mit dem Grund (hinweis). → Zeilen */
  function pruefberichteFuer(m, l, e, r){
    r = r || rahmen(l, e); e = r.e;
    const zeilen = [], { lage, vonJe, inFestAnderer, nrn, mitAuftrag, hand } = r, ungueltig = new Map();
    for (const f of (e.labor || []).slice().sort((a, b) => nfc(a.name).localeCompare(nfc(b.name), 'de', { numeric: true }))){
      const p = 'Laborergebnisse/' + nfc(f.name);
      // ab 1.67.0: in ResultKit von Hand einer Mitteilung zugeordnet → nur dort vorgeschlagen, mit oder ohne Laborauftrag (Regel bei wahlAus)
      const h = r.hand ? hand(p) : null;
      if (h && h.m){
        if (h.m !== m) continue;
        const nrnFest = r.festIn(m)(p);
        zeilen.push({ art: 'pruefbericht', titel: 'Prüfbericht', dateien: [p], herkunft: 'resultkit', herkunftText: 'in ResultKit dieser Mitteilung zugeordnet',
          ...(nrnFest.length ? { hinweis: `schon mit der ${nrnFest.map(n => n + '.').join(', ')} Mitteilung übergeben` } : {}) });
        continue;
      }
      if (h) ungueltig.set(p, `in ResultKit der Mitteilung „${h.w}“ zugeordnet, die es nicht (mehr) gibt – zählt wie ohne Wahl`);
      if (!lage){ if (!inFestAnderer(m, p)) zeilen.push({ art: 'pruefbericht', titel: 'Prüfbericht', dateien: [p], herkunft: 'frei', herkunftText: 'noch in keiner Mitteilung' }); continue; }
      // ab 1.55.0 (P5, P6): nach den Aufträgen seiner Proben – nur, wenn die Übernahme passt; sonst wie bisher mit dem Grund
      const info = lage.pdf(f.name);
      const eigene = vonJe.get(m.schluessel), hier = info.auftraege ? info.auftraege.filter(id => eigene.ids.has(id)) : [];
      // Steht er in der festen Liste einer anderen (übergebenen) Mitteilung, bleibt er dort – außer er enthält auch Proben eines Auftrags
      // DIESER Mitteilung (P6, Bericht über beide Runden; Codex-Review #95): dann auch hier, „auch in der 1. Mitteilung“ kommt von selbst
      if (inFestAnderer(m, p) && !hier.length) continue;
      if (!info.auftraege){ zeilen.push({ art: 'pruefbericht', titel: 'Prüfbericht', dateien: [p], herkunft: 'frei', herkunftText: 'noch in keiner Mitteilung', hinweis: `Auftrag unbekannt: ${info.grund}` }); continue; }
      if (hier.length){
        // weitere Aufträge des Berichts, die in keiner offenen anderen Mitteilung stehen (dort käme „auch in der …“ von selbst)
        const extra = info.auftraege.filter(id => !eigene.ids.has(id) && !mitAuftrag(id, m).some(x => !x.fest)).map(id => {
          const fest = mitAuftrag(id, m).filter(x => x.fest), nr = nrn([id])[0];
          return `Auftrag ${nr}${fest.length ? ` (${fest.map(x => x.nr + '.').join(', ')} Mitteilung schon übergeben)` : ' (keiner Mitteilung zugeordnet)'}`;
        });
        zeilen.push({ art: 'pruefbericht', titel: 'Prüfbericht', dateien: [p], herkunft: 'auftrag', herkunftText: `aus ${auftragWort(nrn(hier))}`, auftraege: info.auftraege,
          ...(extra.length ? { hinweis: `enthält auch Proben aus ${extra.join(', ')}` } : {}) });
      } else if (info.auftraege.every(id => !mitAuftrag(id, null).length))
        zeilen.push({ art: 'pruefbericht', titel: 'Prüfbericht', dateien: [p], herkunft: 'frei', herkunftText: `noch in keiner Mitteilung · ${auftragWort(nrn(info.auftraege))} keiner Mitteilung zugeordnet`, auftraege: info.auftraege });
      // sonst gehört er laut Auftrag zu einer anderen Mitteilung – nicht vorgeschlagen
    }
    for (const z of zeilen) if (ungueltig.has(z.dateien[0])) z.hinweis = [ungueltig.get(z.dateien[0]), z.hinweis].filter(Boolean).join(' · ');
    return zeilen;
  }
  /** Tage einer Mitteilung und ob sie alle Tage des Projekts (mindestens zwei) abdeckt (T13: gerechnet wird nach dem Tag) */
  function tageVon(bez, r){
    const tage = [...new Set(bez.map(id => (r.tJe.get(id) || {}).datum).filter(Boolean))].sort(), alleTage = [...new Set(r.t.map(x => x.datum).filter(Boolean))];
    return { tage, ueberAlle: tage.length >= 2 && alleTage.every(d => tage.includes(d)) };
  }
  /** Bilddokumentation einer Mitteilung: mit Ortsterminen je Termin (bilddokuFuer); deckt sie alle Tage ab (mindestens zwei), zuerst die
      Bilddoku „alle Termine“ (B10, ab 1.57.0) – ging die schon mit einer anderen Mitteilung hinaus, je Termin. Ohne Ortstermine (Bestand)
      die Bilddoku-PDFs nach Namen, die in keiner festen Liste einer anderen stehen. → Zeilen (fehlt = gelb, ohne Datei) */
  function bilddokuJeMitteilung(m, l, e, A, o, r){
    r = r || rahmen(l, e); e = r.e;
    const zeilen = [], bez = bezVon(m), mitFund = !!(o && o.fund), { tJe, inFestAnderer } = r;
    const fundVon = b => mitFund ? { fund: b ? b.fund || null : null } : {};
    if (bez){
      const { tage, ueberAlle } = tageVon(bez, r);
      if (ueberAlle){
        const b = bilddokuFuer({ id: 'alle', datum: '', bezeichnung: '' }, e, A, o);
        if (b && !b.dateien.some(p => inFestAnderer(m, p))){
          for (const id of bez) if (!tJe.has(id)) zeilen.push({ art: 'bilddoku', titel: 'Bilddokumentation', dateien: [], herkunft: 'termin', herkunftText: `aus Termin ${id} (entfernt)`, fehlt: true, termin: id, grund: `Termin ${id} gibt es nicht mehr`, ...fundVon(null) });
          zeilen.push({ art: 'bilddoku', titel: 'Bilddokumentation', dateien: b.dateien, herkunft: 'termin', herkunftText: `aus allen Ortsterminen (${tage.map(de).join(' · ')})${b.quelle === 'name' ? ' (Datum im Namen)' : ''}`,
            veraltet: b.veraltet, termin: bez.filter(id => tJe.has(id) && tJe.get(id).datum).join(','), ...fundVon(b) });
          return zeilen;
        }
      }
      for (const id of bez){
        const tt = tJe.get(id) || { id, datum: '', bezeichnung: '', entfernt: true };
        const b = tt.entfernt ? null : bilddokuFuer(tt, e, A, o);
        if (b && !b.dateien.some(p => inFestAnderer(m, p))) zeilen.push({ art: 'bilddoku', titel: 'Bilddokumentation', dateien: b.dateien, herkunft: 'termin', herkunftText: `aus Termin ${terminText(tt, true)}${b.quelle === 'name' ? ' (Datum im Namen)' : ''}`, veraltet: b.veraltet, termin: id, ...fundVon(b) });
        else zeilen.push({ art: 'bilddoku', titel: 'Bilddokumentation', dateien: [], herkunft: 'termin', herkunftText: `aus Termin ${terminText(tt, true)}`, fehlt: true, termin: id,
          grund: tt.entfernt ? `Termin ${id} gibt es nicht mehr` : b ? `für den ${de(tt.datum)} schon in einer anderen Mitteilung` : `fehlt für den ${tt.datum ? de(tt.datum) : id}`, ...fundVon(null) });
      }
      return zeilen;
    }
    for (const f of (e.fotos || []).filter(f => BILDDOKU.test(nfc(f.name))).sort((a, b) => nfc(a.name).localeCompare(nfc(b.name), 'de', { numeric: true }))){
      const p = 'Fotos/' + nfc(f.name);
      if (!inFestAnderer(m, p)) zeilen.push({ art: 'bilddoku', titel: 'Bilddokumentation', dateien: [p], herkunft: 'frei', herkunftText: 'noch in keiner Mitteilung' });
    }
    return zeilen;
  }
  /** Gemeinsame Regel je Tag (Plan, Ergebniskarte, Anlage Probenahme): Tage der Mitteilung = verschiedene gültige Daten ihrer Termine. Deckt sie
      alle Tage des Projekts ab (mindestens zwei): zuerst die Fassung „alle Termine“ – ging sie schon mit einer anderen Mitteilung hinaus, je Tag
      weiter (Basti, #96); sonst je Tag. Termin 1 nimmt die Datei ohne Zusatz, solange es keine mit seinem Datum gibt (finde mit wahl). Nie die
      eines anderen Tages. finde(wahl) → Fund | null; wort: „Plan“, „Ergebniskarte“, „Anlage Probenahme“. */
  function jeTag(m, bez, r, finde, art, titel, wort, o){
    const mitFund = !!(o && o.fund), fundVon = k => mitFund ? { fund: k || null } : {};
    const { t, tJe } = r, festIn = r.festIn(m), erster = t[0].datum;
    const zeilen = [], jeTag_ = new Map();
    for (const id of bez){
      const tt = tJe.get(id);
      if (!tt){ zeilen.push({ art, titel, dateien: [], herkunft: 'termin', herkunftText: `aus Termin ${id} (entfernt)`, fehlt: true, termin: id, planFuer: `${id} (entfernt)`, grund: `Termin ${id} gibt es nicht mehr`, ...fundVon(null) }); continue; }
      if (!tt.datum){ zeilen.push({ art, titel, dateien: [], herkunft: 'termin', herkunftText: `aus Termin ${terminText(tt, true)}`, fehlt: true, termin: id, planFuer: id, grund: `${wort} für ${id} fehlt – Termin ohne Datum`, ...fundVon(null) }); continue; }
      if (!jeTag_.has(tt.datum)) jeTag_.set(tt.datum, []);
      jeTag_.get(tt.datum).push(tt);
    }
    const { tage, ueberAlle } = tageVon(bez.filter(id => tJe.has(id)), r);
    // Eigene Plan-PDFs, deren Termin im Namen nicht lesbar ist (anlagen.js ausgelassen), nennt die Zeile gelb – nie still zugeordnet (Review)
    let ausgelassen = [];
    const zeile = (k, herkunftText, termin, planFuer) => {
      if (k && k.ausgelassen) ausgelassen = k.ausgelassen;
      if (!k) return { art, titel, dateien: [], herkunft: 'termin', herkunftText, fehlt: true, termin, planFuer, grund: `${wort} für ${planFuer} fehlt`, ...fundVon(null) };
      // schon in der festen Liste einer anderen Mitteilung: nicht noch einmal vorschlagen, aber sagen (wie die Bilddoku, Basti #96) –
      // ohne planFuer, die Kachel meldet dafür kein „fehlt“
      const nrn = [...new Set(k.dateien.flatMap(festIn))].sort((a, b) => a - b);
      if (nrn.length) return { art, titel, dateien: [], herkunft: 'termin', herkunftText, fehlt: true, termin, schonUebergeben: true,
        grund: `für ${planFuer === 'alle Termine' ? 'alle Termine' : 'den ' + planFuer} schon mit der ${nrn.map(n => n + '.').join(', ')} Mitteilung übergeben`, ...fundVon(null) };
      return { art, titel, dateien: k.dateien, herkunft: 'termin', herkunftText, veraltet: k.veraltet, termin, planFuer, ...fundVon(k) };
    };
    const fertig = () => {
      if (!ausgelassen.length){ const k = finde(undefined); if (k && k.ausgelassen) ausgelassen = k.ausgelassen; }
      const z = zeilen.find(x => x.art === art);
      if (ausgelassen.length && z) z.warnung = `nicht zugeordnet: ${ausgelassen.map(n => `„${n}“`).join(', ')} – Termin im Namen nicht lesbar, in PlanKit neu exportieren`;
      return zeilen;
    };
    if (ueberAlle){
      const alle = finde({ termin: 'alle' });
      // „alle Termine“ zuerst – ging er schon mit einer anderen Mitteilung hinaus, nicht noch einmal, sondern je Tag weiter (Basti #96)
      if (alle && !alle.dateien.some(p => festIn(p).length)){ zeilen.push(zeile(alle, `aus allen Ortsterminen (${tage.map(de).join(' · ')})`, bez.filter(id => tJe.has(id) && tJe.get(id).datum).join(','), 'alle Termine')); return fertig(); }
    }
    for (const d of tage){
      const ts = jeTag_.get(d), namen = ts.map(x => x.bezeichnung).filter(Boolean);
      zeilen.push(zeile(finde({ termin: d, ersterTermin: d === erster }), `aus Termin ${de(d)}${namen.length ? ` (${namen.join(' · ')})` : ''}`, ts.map(x => x.id).join(','), de(d)));
    }
    return fertig();
  }
  /** Plan bzw. Ergebniskarte (o.art, Standard 'probenplan') einer Mitteilung nach ihren Terminen (ab 1.56.0, claude/plankit-ortstermine-plan.md
      4 PR B, T5, T6, T13; Basti 28.11.2026). Nur, wenn die Mitteilung einen Eintrag mit Terminen hat UND im Projekt mindestens eine Plan-PDF mit
      Termin-Zusatz liegt (PlanKit 2.7.0 schreibt sie erst bei mehreren Ortsterminen) – sonst null und alles wie bis 1.55.0 („noch in keiner
      Mitteilung“). Regel je Tag siehe jeTag. Gefunden → „aus Termin 20.08. (Nachbeprobung)“; nicht gefunden → gelb „Plan für 20.08. fehlt“;
      entfernter Termin → gelb wie die Bilddokumentation. Steht der Plan in der festen Liste einer anderen Mitteilung, wird er nicht noch einmal
      vorgeschlagen; die Zeile sagt gelb „schon mit der 1. Mitteilung übergeben“. */
  function planJeMitteilung(m, l, e, A, o, r){
    r = r || rahmen(l, e); e = r.e;
    const art = (o && o.art) || 'probenplan', bez = bezVon(m);
    if (!bez || !bez.length || !A || typeof A.planFinden !== 'function' || typeof A.planName !== 'function') return null;
    const plaene = e.plaene || [], ordner = nfc(e.ordnerName || '');
    // o.immer (BerichtKit mit Mitteilungs-Ebene, Stufe 4): auch ohne Plan mit Termin-Zusatz je Tag – ohne Zusatz gilt dann als Termin 1, für einen
    // anderen Tag „fehlt“ (nie still der Plan eines anderen Termins; Review K10). Ohne o.immer wie bis 1.56.0.
    if (!(o && o.immer) && !plaene.some(f => { const z = A.planName(f.name, [ordner]); return z && z.termin && (!ordner || z.ordner); })) return null;
    const finde = wahl => A.planFinden(art, plaene, e.plan || null, e.ordnerName || '', undefined, wahl);
    return jeTag(m, bez, r, finde, art, art === 'ergebniskarte' ? 'Ergebniskarte' : 'Probenplan', art === 'ergebniskarte' ? 'Ergebniskarte' : 'Plan', o);
  }
  /** Anlage Probenahme aus PlanKit (ab 1.57.0, B10) je Tag wie der Plan – nur, wenn die Mitteilung Termine hat und in „Mitteilungen“
      (e.mitteilungen) eine Anlage mit Termin-Teil liegt (PlanKit 2.7.0 schreibt ihn erst bei mehreren Ortsterminen); sonst null (BerichtKit
      dann wie bisher: die neueste). Die Projektzentrale schlägt die Anlage Probenahme selbst nicht vor (in BerichtKit nur angehakt). */
  function wordJeMitteilung(m, l, e, A, o, r){
    r = r || rahmen(l, e); e = r.e;
    const bez = bezVon(m);
    if (!bez || !bez.length || !A || typeof A.wordFinden !== 'function' || typeof A.wordTermin !== 'function') return null;
    const liste = e.mitteilungen || [];
    if (!(o && o.immer) && !liste.some(f => A.wordTermin(f.name))) return null;   // o.immer wie bei planJeMitteilung
    const finde = wahl => A.wordFinden('probenahme', liste, e.protokoll || null, e.plan || null, wahl);
    return jeTag(m, bez, r, finde, 'probenahme', titelVon(A, 'probenahme'), 'Anlage Probenahme', o);
  }
  /** Neuester Eintrag aus _BerichtKit.json → berichte[] zur Word-Datei der Mitteilung. */
  function berichtEintrag(m, bk){
    if (!m || !m.datei) return null;
    const n = key(base(m.datei.name));
    return (bk || []).filter(b => b && key(base(b.datei)) === n).sort((a, b) => text(a.am).localeCompare(text(b.am))).pop() || null;
  }
  const festeDateien = m => m && m.aufgabe && Array.isArray(m.aufgabe.anlagen) ? m.aufgabe.anlagen.map(text) : [];

  /** Anlagen-Liste jeder Mitteilung. l = liste(); e = { pj, fotos: [{name, t}] (PDFs in „Fotos“), plaene: [{name, t}],
      labor: [{name, t}], vorhanden: Set der Pfade (kleingeschrieben, „Ordner/Datei“), fk, bk: berichte[], plan, ordnerName,
      projektNr, lage?: auftragsLage() (ab 1.55.0; ohne sie alles wie bis 1.54.0) }; A = BerichtAnlagen (anlagen.js).
      Mit Lage zusätzlich je Zeile (nur wenn gesetzt): auftraege (Kennungen des Prüfberichts), hinweis (Satz, z. B. „Auftrag unbekannt: …“),
      warnung (P9: BerichtKit nennt einen Prüfbericht, der laut Laborauftrag zu einer anderen Mitteilung gehört – nie still entfernt).
      → Map schluessel → { zeilen: [{ nr, art, titel, dateien, herkunft, herkunftText, fehlt, grund, veraltet, termin, auch }],
                           weg: [Pfade, von Hand entfernt], fest, quelle: 'buero'|'berichtkit'|'bezug', bk: Eintrag | null } */
  function anlagenListen(l, e, A){
    const r = rahmen(l, e); e = r.e;
    const { ms, festJe, lage, vonJe, nrn } = r;
    const vorhanden = e.vorhanden instanceof Set ? e.vorhanden : null;
    const out = new Map();
    for (const m of ms){
      if (m.fest){
        // Nummern wie vor der Übergabe (nummerieren): aufeinanderfolgende Dateien einer Art, die eine Anlage ist (Bilddoku in Teilen,
        // Plan je Geschoss), tragen eine Nummer; Prüfberichte, Weiteres und Texte je eine (Codex-Review #94)
        const gruppe = A && A.PROFILE ? [...A.PROFILE.asbest.fest, ...A.PROFILE.asbest.optional] : ['bilddoku', 'probenplan'];
        let n = 0, vorige = '';
        const zeilen = festeDateien(m).map(p => {
          const pfad = /^[^/\\]+\/[^/\\]+$/.test(p), fehlt = pfad && !!vorhanden && !vorhanden.has(key(p)), art = pfad ? artVon(p) : 'text';
          if (!(gruppe.includes(art) && art === vorige)) n++;
          vorige = art;
          return { nr: n, art, titel: pfad ? titelVon(A, artVon(p)) : p, dateien: pfad ? [p] : [], herkunft: 'fest', herkunftText: 'mit der Übergabe festgehalten',
            fehlt, grund: fehlt ? 'Datei liegt nicht mehr im Projektordner' : '', veraltet: null, termin: '' };
        });
        out.set(m.schluessel, { zeilen, weg: [], fest: true, quelle: 'buero', bk: berichtEintrag(m, e.bk) });
        continue;
      }
      const bkE = berichtEintrag(m, e.bk);
      let zeilen = [], quelle = 'bezug';
      if (bkE && Array.isArray(bkE.anlagenListe) && bkE.anlagenListe.some(a => a && Array.isArray(a.dateien))){
        quelle = 'berichtkit';
        for (const a of bkE.anlagenListe){
          if (!a || !Array.isArray(a.dateien)) continue;
          const art = ['pruefbericht', 'bilddoku', 'probenplan', 'ergebniskarte', 'raumbuch', 'wandansichten', 'probenahme', 'sonstiges'].includes(a.art) ? a.art : 'sonstiges';
          if (!a.dateien.length){ if (art === 'pruefbericht') zeilen.push({ art, titel: text(a.titel) || 'Prüfbericht', dateien: [], herkunft: 'berichtkit', herkunftText: 'aus BerichtKit', fehlt: true, grund: 'im Bericht ohne PDF (Prüfbericht folgt)' }); continue; }
          if (art === 'pruefbericht' || art === 'sonstiges') for (const d of a.dateien) zeilen.push({ art, titel: art === 'sonstiges' ? text(a.titel) || base(d) : 'Prüfbericht', dateien: [text(d)], herkunft: 'berichtkit', herkunftText: 'aus BerichtKit' });
          else zeilen.push({ art, titel: titelVon(A, art), dateien: a.dateien.map(text), herkunft: 'berichtkit', herkunftText: 'aus BerichtKit' });
        }
      } else if (bkE && Array.isArray(bkE.anlagen) && bkE.anlagen.length){
        quelle = 'berichtkit';
        for (const d of bkE.anlagen) zeilen.push({ art: artVon(d), titel: titelVon(A, artVon(d)), dateien: [text(d)], herkunft: 'berichtkit', herkunftText: 'aus BerichtKit' });
      }
      const handGeprueft = new Set();
      if (quelle === 'berichtkit' && r.hand) for (const z of zeilen){
        // ab 1.67.0: Prüfbericht in ResultKit von Hand zugeordnet – das gilt vor dem Laborauftrag (auch ohne Aufträge in LabelKit)
        if (z.art !== 'pruefbericht' || z.dateien.length !== 1) continue;
        const h = r.hand(z.dateien[0]);
        if (!h) continue;
        if (!h.m){ z.hinweis = `in ResultKit der Mitteilung „${h.w}“ zugeordnet, die es nicht (mehr) gibt – zählt wie ohne Wahl`; continue; }
        handGeprueft.add(z);
        if (h.m !== m) z.warnung = `in ResultKit der ${h.m.nr}. Mitteilung zugeordnet – in BerichtKit abwählen oder hier entfernen`;
      }
      if (quelle === 'berichtkit' && lage){
        // P9: BerichtKit nennt bis Stufe 4 alle Prüfberichte des Projekts – gehört einer laut Laborauftrag zu einer ANDEREN Mitteilung
        // (und zu keinem Auftrag dieser), wird die Zeile gelb. Sie bleibt stehen, bis jemand sie entfernt (nie still entfernen).
        const eigene = vonJe.get(m.schluessel);
        for (const z of zeilen){
          if (z.art !== 'pruefbericht' || z.dateien.length !== 1 || handGeprueft.has(z)) continue;
          const info = lage.pdf(base(z.dateien[0]));
          if (!info.auftraege){
            // Auftrag gerade unbekannt (z. B. Übernahme veraltet): sagen, statt still nichts zu prüfen (Review 1.55.0); steht der Prüfbericht
            // in der festen Liste einer anderen, übergebenen Mitteilung, gelb – er ging schon mit ihr hinaus
            const fest = ms.filter(x => x !== m && festJe.get(x.schluessel).has(key(z.dateien[0])));
            z.hinweis = `Auftrag unbekannt: ${info.grund}`;
            if (fest.length) z.warnung = `schon mit der ${fest.map(x => x.nr + '.').join(', ')} Mitteilung übergeben – prüfen, ob er hierher gehört; sonst in BerichtKit abwählen oder hier entfernen`;
            continue;
          }
          if (info.auftraege.some(id => eigene.ids.has(id))) continue;
          const andere = ms.filter(x => x !== m && info.auftraege.some(id => vonJe.get(x.schluessel).ids.has(id)));
          if (!andere.length) continue;
          const n = nrn(info.auftraege);
          z.auftraege = info.auftraege;
          z.warnung = `laut ${n.length === 1 ? 'Laborauftrag ' + n[0] : 'Laboraufträgen ' + n.join(', ')} zur ${andere.map(x => x.nr + '. Mitteilung').join(' und ')} – in BerichtKit abwählen oder hier entfernen`;
        }
      }
      if (quelle === 'bezug'){
        // eigener Vorschlag aus dem Bezug: Prüfberichte je Auftrag, Bilddoku je Termin, Plan je Tag (ab 1.57.0 je eine reine Funktion – BerichtKit
        // rechnet mit denselben)
        zeilen.push(...pruefberichteFuer(m, l, e, r), ...bilddokuJeMitteilung(m, l, e, A, null, r));
        const bez = bezVon(m), jeTermin = planJeMitteilung(m, l, e, A, null, r);
        if (jeTermin) zeilen.push(...jeTermin);
        else {
          const plan = A && typeof A.planFinden === 'function' ? A.planFinden('probenplan', e.plaene || [], e.plan || null, e.ordnerName || '') : null;
          // ab 1.56.0 (Review): Pläne für mehrere Ortstermine, aber diese Mitteilung hat keine Termine (Bestand, termine: []) – nie still einen nehmen
          if (plan && plan.terminUnklar) zeilen.push({ art: 'probenplan', titel: 'Probenplan', dateien: [], herkunft: 'frei', herkunftText: 'noch in keiner Mitteilung', fehlt: true,
            grund: `Pläne für mehrere Ortstermine – ${bez ? 'zuerst die Ortstermine dieser Mitteilung zuordnen' : 'zuerst oben den Bezug zuordnen'}` });
          else if (plan && !plan.dateien.some(p => r.inFestAnderer(m, p))) zeilen.push({ art: 'probenplan', titel: 'Probenplan', dateien: plan.dateien, herkunft: 'frei', herkunftText: 'noch in keiner Mitteilung', veraltet: plan.veraltet });
        }
      }
      // von Hand: weg / dazu (M16 – bleiben, auch wenn sich der Bezug ändert)
      const weg = m.eintrag && Array.isArray(m.eintrag.anlagenWeg) ? m.eintrag.anlagenWeg.map(text) : [];
      const dazu = m.eintrag && Array.isArray(m.eintrag.anlagenDazu) ? m.eintrag.anlagenDazu.map(text) : [];
      const wegKeys = new Set(weg.map(key));
      zeilen = zeilen.map(z => {
        if (!z.dateien.length || !z.dateien.some(p => wegKeys.has(key(p)))) return z;
        return { ...z, dateien: z.dateien.filter(p => !wegKeys.has(key(p))) };
      }).filter(z => z.dateien.length || z.fehlt);
      for (const p of dazu){
        if (zeilen.some(z => z.dateien.some(d => key(d) === key(p)))) continue;
        const art = artVon(p);
        zeilen.push({ art, titel: art === 'pruefbericht' ? 'Prüfbericht' : art === 'sonstiges' ? base(p).replace(/\.[^.]+$/, '') : titelVon(A, art), dateien: [p], herkunft: 'hand', herkunftText: 'von Hand' });
      }
      // Bilddoku-Lücke geschlossen, wenn von Hand eine Bilddoku dazukam
      if (zeilen.some(z => z.art === 'bilddoku' && z.dateien.length && z.herkunft === 'hand')) zeilen = zeilen.filter(z => !(z.art === 'bilddoku' && z.fehlt && !z.dateien.length));
      // ebenso die Plan-Lücke (ab 1.56.0), wenn von Hand ein Probenplan dazukam
      if (zeilen.some(z => z.art === 'probenplan' && z.dateien.length && z.herkunft === 'hand')) zeilen = zeilen.filter(z => !(z.art === 'probenplan' && z.fehlt && !z.dateien.length));
      zeilen = zeilen.map(z => {
        const fehltDatei = !!vorhanden && z.dateien.some(p => !vorhanden.has(key(p)));
        return { herkunftText: '', fehlt: false, grund: '', veraltet: null, termin: '', ...z, ...(fehltDatei ? { fehlt: true, grund: 'Datei liegt nicht mehr im Projektordner' } : {}) };
      });
      out.set(m.schluessel, { zeilen: nummerieren(zeilen, A), weg, fest: false, quelle, bk: bkE });
    }
    // „auch in der 1. Mitteilung“ (M17)
    for (const m of ms){
      const eigene = out.get(m.schluessel);
      for (const z of eigene.zeilen){
        z.auch = ms.filter(x => x !== m && out.get(x.schluessel).zeilen.some(y => y.dateien.some(p => z.dateien.some(q => key(p) === key(q))))).map(x => `${x.nr}. Mitteilung`);
      }
    }
    return out;
  }
  /** Pfade einer Liste in Nummernfolge (nur Zeilen mit Nummer, ohne die Word-Datei selbst). */
  const pfade = (zeilen, ohne) => (zeilen || []).filter(z => z.nr != null && z.dateien.length).flatMap(z => z.dateien).filter(p => !ohne || key(p) !== key(ohne));
  /** Vergleich mit dem, was BerichtKit beim Speichern als Anlagen vermerkt hat (R9). → { fehlen: [im Bericht, nicht in der Liste], mehr: [in der Liste, nicht im Bericht] } | null */
  function vergleich(liste, bkE){
    if (!bkE || !Array.isArray(bkE.anlagen)) return null;
    const b = bkE.anlagen.map(text), lk = new Set(liste.map(key)), bkk = new Set(b.map(key));
    return { fehlen: b.filter(p => !lk.has(key(p))), mehr: liste.filter(p => !bkk.has(key(p))) };
  }

  /** Texte unter den Kacheln für die gewählte Mitteilung (Plan 4.3) – nur Text und gelbe Lücke, nie das ✓ (Stufen.kacheln je).
      lage (ab 1.55.0, P7): nur bei Kennungen in LabelKit – dann zusätzlich „Proben“ und „Labor“ je Auftrag der Mitteilung; ohne sie wie 1.54.0. */
  function kachelTexte(m, liste, pj, lage){
    if (!m || !liste) return null;
    const z = liste.zeilen, tJe = new Map(termine(pj).map(x => [x.id, x]));
    const anz = (n, e, v) => `${n} ${n === 1 ? e : v}`;
    let fotos;
    const bez = !m.fest && m.eintrag && Array.isArray(m.eintrag.termine) ? m.eintrag.termine.map(text) : null;
    if (bez && bez.length){
      const fehlt = bez.filter(id => !z.some(x => x.art === 'bilddoku' && text(x.termin).split(',').includes(id) && x.dateien.length && !x.fehlt));   // ab 1.57.0 auch „alle Termine“ (t1,t2)
      const tt = id => tJe.has(id) ? terminText({ ...tJe.get(id), bezeichnung: '' }, true) : `${id} (entfernt)`;
      fotos = fehlt.length ? { text: `Bilddoku für ${fehlt.map(tt).join(' · ')} fehlt`, luecke: true } : { text: `Bilddoku für ${bez.map(tt).join(' · ')} da`, luecke: false };
      if (!fehlt.length && z.some(x => x.art === 'bilddoku' && x.veraltet === true)) fotos = { text: fotos.text + ' · veraltet', luecke: true };
    } else {
      const da = z.some(x => x.art === 'bilddoku' && x.dateien.length && !x.fehlt);
      fotos = da ? { text: 'Bilddoku in der Liste', luecke: false } : { text: bez ? 'kein Ortstermin zugeordnet' : 'keine Bilddoku zugeordnet', luecke: true };
    }
    const pb = z.filter(x => x.art === 'pruefbericht' && x.dateien.length && !x.fehlt).length;
    const plan = z.some(x => x.art === 'probenplan' && x.dateien.length && !x.fehlt);
    const planFehlt = z.filter(x => x.art === 'probenplan' && x.fehlt && x.planFuer);   // ab 1.56.0: Plan je Termin

    const out = {
      fotos,
      labor: pb ? { text: `${anz(pb, 'Prüfbericht', 'Prüfberichte')} in der Liste`, luecke: false } : { text: 'kein Prüfbericht zugeordnet', luecke: true },
      plan: planFehlt.length ? { text: `Plan für ${[...new Set(planFehlt.map(x => x.planFuer))].join(' · ')} fehlt`, luecke: true }
        : plan ? { text: 'Probenplan in der Liste', luecke: false } : { text: 'kein Plan zugeordnet', luecke: true },
      bericht: { text: `${m.nr}. Mitteilung · ${zustandText(m)}`, luecke: false },
    };
    if (!lage) return out;
    // Proben und Labor je Auftrag der Mitteilung (P7) – das ✓ und „Jetzt dran“ bleiben Projektfakt (Stufen.kacheln je)
    const v = auftraegeVon(m, lage), bekannt = lage.auftraege.filter(a => v.ids.has(a.id)), neu = !m.fest && lage.neu.length ? ` · ${anz(lage.neu.length, 'neue Probe', 'neue Proben')} noch nicht beim Labor` : '';
    if (!bekannt.length){
      out.proben = v.festUnbekannt.length ? { text: `Auftrag unbekannt (aus der Übergabe): ${v.festUnbekannt[0].grund}`, luecke: true } : v.unbekannt.length ? { text: `${v.unbekannt.map(lage.name).join(', ')} gibt es in LabelKit nicht mehr${neu}`, luecke: true } : { text: `kein Laborauftrag zugeordnet${neu}`, luecke: true };
      return out;
    }
    const proben = new Set(bekannt.flatMap(a => a.proben));
    out.proben = { text: `${anz(proben.size, 'Probe', 'Proben')} · ${bekannt.length === 1 ? `Auftrag ${bekannt[0].nr}${bekannt[0].am ? ' vom ' + de(bekannt[0].am) : ''}` : auftragWort(bekannt.map(a => a.nr))}${neu}`, luecke: !!v.unbekannt.length };
    const liste2 = out.labor.text;
    if (lage.ok){
      const je = bekannt.map(a => { const o = lage.offen(a.id), n = a.proben.length; return `Auftrag ${a.nr}: ${n - o} von ${n} mit Ergebnis${o ? ` · ${o} offen` : ''}`; });
      out.labor = { text: `${je.join(' · ')} · ${liste2}`, luecke: out.labor.luecke };
    } else if (lage.grundArt !== 'keine')
      out.labor = { text: `${auftragWort(bekannt.map(a => a.nr))}: ${lage.grundArt === 'veraltet' ? 'seit der Übernahme geändert – in ResultKit übernehmen' : lage.grund}`, luecke: true };
    return out;
  }

  /** Angebot in „Jetzt dran“ (M5): nur eine Mitteilung, sie ist übergeben, danach ist etwas Neues da – ein Termin nach der
      Grenze oder eine Bilddoku/ein Plan/ein Prüfbericht, der in keiner festen Liste steht und nach der Grenze entstand.
      → { text, neu: [...] } | null */
  function angebot(l, e){
    const ms = (l && l.mitteilungen) || [];
    if (ms.length !== 1 || !ms[0].fest) return null;
    const g = ende(ms[0]); if (!g) return null;
    const fest = new Set(festeDateien(ms[0]).map(key)), neu = [];
    for (const t of termine(e && e.pj)) if (t.datum && t.datum > g.datum) neu.push(`Ortstermin ${deLang(t.datum)}`);
    // ab 1.55.0: ein Laborauftrag nach der Grenze, der nicht aus den festen Prüfberichten der 1. Mitteilung kommt, zählt als neu
    const lage = e && e.lage, v = auftraegeVon(ms[0], lage);
    if (lage) for (const a of lage.auftraege) if (a.am && a.am > g.datum && !v.ids.has(a.id)) neu.push(`Laborauftrag ${a.nr} vom ${deLang(a.am)}`);
    const neuere = (liste, ordner, re) => (liste || []).filter(f => re.test(nfc(f.name)) && tag(f.t) > g.datum && !fest.has(key(ordner + '/' + nfc(f.name)))).map(f => `„${nfc(f.name)}“`);
    neu.push(...neuere(e && e.fotos, 'Fotos', BILDDOKU), ...neuere(e && e.plaene, 'Pläne', /^Probenplan\b.*\.pdf$/i), ...neuere(e && e.labor, 'Laborergebnisse', /\.pdf$/i));
    if (!neu.length) return null;
    const zeigen = neu.slice(0, 3).join(', ') + (neu.length > 3 ? ` und ${neu.length - 3} weitere` : '');
    return { text: `Neu ${g.text}: ${zeigen}.`, neu };
  }

  const api = Object.freeze({ MITTEILUNG, nrAusName, eintraege, zaehler, naechsteKennung, zaehlerNach, naechsteNr, bereinigt, termine, terminText,
    liste, zustandText, nurEntwurf, NEBEN, entfernbar, vorwahl, ende, grenze, vorwahlTermine, artVon, nummerieren, sortiert, bilddokuFuer, bilderJeTermin, berichtEintrag, anlagenListen, pfade, vergleich,
    pruefberichteFuer, bilddokuJeMitteilung, planJeMitteilung, wordJeMitteilung,
    kachelTexte, angebot, tag, nummer, ergebnisAuszug, wahlAus, auftragsLage, auftraegeVon, frei, freiText, auftragText, vorwahlAuftraege, GRUND });
  root.Mitteilungen = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
