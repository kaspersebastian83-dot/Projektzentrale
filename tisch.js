/* Projektzentrale – „Mein Tisch“ und Kalender (1.73.0), nur rechnen (kein Lesen, kein Schreiben).
   Gedanke (Dr. S, 28.12.2026): Auf dem Tisch liegen Papier-Mappen. Die Liste soll nicht viel mehr Projekte zeigen, als dort Mappen
   liegen. Ein neues Projekt liegt von selbst auf dem Tisch; „Mappe abgegeben“ nimmt es herunter – auch ohne BüroKit und BelegKit.
   Vermerk in _Projekt.json: mappe: { weg: true, zeit: ISO, von: Kürzel, berichte: Zahl, termine: Zahl }
     weg      true = Mappe abgegeben, false = ausdrücklich (wieder) auf dem Tisch
     berichte Prüfberichte, die beim Abgeben im Ordner lagen – mehr davon heißt: neuer Prüfbericht
     termine  weitere Ortstermine mit Datum beim Abgeben – ein neuer (ab dem Tag des Abgebens) holt die Mappe zurück
   Ohne Vermerk entscheidet der Stand (stufen.js): beim Büro, versandt oder abgeschlossen = nicht auf dem Tisch, sonst schon.
   Unbekannte Felder im Vermerk stören nicht. */
(function(root){
  'use strict';
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const zahl = v => Number.isFinite(v) && v >= 0 ? v : 0;
  const zeit = v => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : 0; };
  const pad = n => String(n).padStart(2, '0');
  const tagVon = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const gueltig = s => { if (typeof s !== 'string' || !ISO.test(s)) return false; const d = new Date(s + 'T12:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s; };

  /** Lesbarer Vermerk oder null. */
  function vermerk(m){
    if (!m || typeof m !== 'object' || typeof m.weg !== 'boolean') return null;
    return { weg: m.weg, zeit: zeit(m.zeit) ? m.zeit : '', von: typeof m.von === 'string' ? m.von : '', berichte: zahl(m.berichte), termine: zahl(m.termine) };
  }
  const eintrag = ({ weg, von = '', jetzt = new Date(), berichte = 0, termine = [] }) => weg
    ? { weg: true, zeit: jetzt.toISOString(), von, berichte: zahl(berichte), termine: weitere(termine).length }
    : { weg: false, zeit: jetzt.toISOString(), von };

  /** Ortstermine aus den Projektdaten: [{ datum, weiterer }], nach Datum. Nur gültige Datumsangaben, je Tag einmal. */
  function termine(pj){
    const o = pj && typeof pj === 'object' ? pj : {}, out = [];
    const dazu = (d, weiterer) => { if (gueltig(d) && !out.some(x => x.datum === d)) out.push({ datum: d, weiterer }); };
    dazu(o.ortstermin, false);
    for (const e of Array.isArray(o.weitereOrtstermine) ? o.weitereOrtstermine : []) if (e && typeof e === 'object') dazu(e.datum, true);
    return out.sort((a, b) => a.datum.localeCompare(b.datum));
  }
  const weitere = l => (Array.isArray(l) ? l : []).filter(t => t.weiterer);
  /** Der Termin für die Zeile: der nächste ab heute, sonst der letzte. */
  function terminFuer(l, heute = tagVon(new Date())){
    if (!l || !l.length) return '';
    return (l.find(t => t.datum >= heute) || l[l.length - 1]).datum;
  }

  /** Liegt die Mappe auf dem Tisch?
      f = { mappe, gruppe, aktuell (stufen.js), unklar, frage, frageZeit, uebergabeZeit (letzte Übergabe an BüroKit), berichte, termine }
      → { auf, art: 'tisch' | 'weg' | 'buero' | 'abrechnung' | 'fertig', grund (warum wieder da), seit (ISO), von } */
  function lage(f){
    const m = vermerk(f.mappe);
    if (m && m.weg){
      const ab = zeit(m.zeit), abTag = ab ? tagVon(new Date(ab)) : '';
      const grund = f.frage && (!zeit(f.frageZeit) || zeit(f.frageZeit) > ab) ? 'Rückfrage vom Büro'
        : zahl(f.berichte) > m.berichte ? 'Neuer Prüfbericht'
        : weitere(f.termine).length > m.termine && weitere(f.termine).some(t => t.datum >= abTag) ? 'Neuer Ortstermin' : '';
      return grund ? { auf: true, art: 'tisch', grund, seit: '', von: '' } : { auf: false, art: 'weg', grund: '', seit: m.zeit, von: m.von };
    }
    const tisch = { auf: true, art: 'tisch', grund: '', seit: '', von: '' }, ab = art => ({ auf: false, art, grund: '', seit: '', von: '' });
    if (f.frage || f.unklar) return tisch;
    // Zurückgelegt gilt, bis das Gutachten danach (erneut) an BüroKit übergeben wird
    if (m && !(zeit(f.uebergabeZeit) > zeit(m.zeit))) return tisch;
    if (f.gruppe === 'fertig') return ab('fertig');
    if (f.aktuell === 'abrechnung') return ab('abrechnung');
    if (f.aktuell === 'buero' && f.gruppe === 'laeuft') return ab('buero');
    return tisch;
  }

  /* ---------- Kalender ---------- */
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const alsMonat = s => { const m = /^(\d{4})-(\d{2})/.exec(s || ''); return m && +m[2] >= 1 && +m[2] <= 12 ? `${m[1]}-${m[2]}` : ''; };
  function monatPlus(monat, n){ const [j, m] = monat.split('-').map(Number), i = j * 12 + m - 1 + n; return `${Math.floor(i / 12)}-${pad((i % 12 + 12) % 12 + 1)}`; }
  const monatName = monat => { const [j, m] = monat.split('-').map(Number); return `${MONATE[m - 1]} ${j}`; };
  const wochentag = d => TAGE[(new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7];
  /** Wochen des Monats; je Tag { datum, tag, drin (gehört zum Monat), eintraege }. eintraege: [{ datum, … }]
      Samstag und Sonntag nur, wenn im Monat ein Termin darauf fällt. */
  function monat(m, eintraege){
    const [j, mon] = m.split('-').map(Number), je = new Map();
    for (const e of eintraege || []) if (gueltig(e.datum)){ if (!je.has(e.datum)) je.set(e.datum, []); je.get(e.datum).push(e); }
    const d = new Date(Date.UTC(j, mon - 1, 1, 12)); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
    const wochen = [];
    do{
      const w = [];
      for (let i = 0; i < 7; i++){ const datum = d.toISOString().slice(0, 10); w.push({ datum, tag: d.getUTCDate(), drin: datum.startsWith(m), eintraege: je.get(datum) || [] }); d.setUTCDate(d.getUTCDate() + 1); }
      wochen.push(w);
    } while (d.toISOString().slice(0, 7) === m);
    const spalten = wochen.some(w => w.slice(5).some(t => t.drin && t.eintraege.length)) ? 7 : 5;
    // Ohne Wochenende kann eine Woche am Rand ganz zum Nachbarmonat gehören (Monat beginnt am Samstag): weglassen
    return { spalten, tage: TAGE.slice(0, spalten), wochen: wochen.map(w => w.slice(0, spalten)).filter(w => w.some(t => t.drin)) };
  }

  const api = Object.freeze({ lage, vermerk, eintrag, termine, terminFuer, tagVon, monat, monatPlus, monatName, alsMonat, wochentag });
  root.Tisch = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
