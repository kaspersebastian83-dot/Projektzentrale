/* Spektron unterwegs – Auszug eines Projekts fürs Handy (1.68.0). Nur rechnen, kein Lesen oder Schreiben von Dateien.
   Gebraucht von der Projektzentrale (Knopf „Aufs Handy“: Auszug → QR-Code) und von der Handy-Seite unterwegs/index.html
   (QR-Code gescannt → Auszug lesen, auf dem Handy speichern, anzeigen). Mit Node testbar (tests/unterwegs.cjs).

   Weg der Daten: Auszug (JSON) → deflate-raw → Base43 → hinter „#p=1.“ in der Adresse der Handy-Seite. Der Teil hinter „#“
   wird vom Browser nie an den Server geschickt; die Handy-Seite liest ihn, speichert den Auszug im Browser des Handys
   (localStorage) und nimmt ihn sofort aus der Adresse. 30 Tage nach dem letzten Termin wird er dort gelöscht. */
(function(root){
  'use strict';
  const FORMAT = 'su1', PRAEFIX = 'p=1.', TAGE_BEHALTEN = 30;
  const ISO = /^\d{4}-\d{2}-\d{2}$/, UHR = /^([01]\d|2[0-3]):[0-5]\d$/;
  const txt = v => typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim();
  const gueltig = s => { if (!ISO.test(s)) return false; const d = new Date(s + 'T12:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s; };
  const uhrzeit = s => UHR.test(txt(s)) ? txt(s) : '';
  const de = iso => gueltig(iso) ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : txt(iso);
  const WOCHENTAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const wochentag = iso => gueltig(iso) ? WOCHENTAG[new Date(iso + 'T12:00:00Z').getUTCDay()] : '';

  /** Ziel für die Route aus „Objekt / Adresse“: Straße und PLZ/Ort, wenn erkennbar (sicher), sonst der Schadenort. */
  function ziel(objekt, ort){
    const teile = txt(objekt).split(/\s*(?:\n|;|,)\s*/).map(s => s.trim()).filter(Boolean);
    const plz = teile.findIndex(s => /(^|\s)\d{5}(\s|$)/.test(s));
    if (plz >= 0){
      const vor = teile[plz - 1];
      const strasseDrin = /\D\s*\d+\s*[a-z]?\s+\d{5}\b/i.test(teile[plz]);   // „Musterstr. 1 99999 Teststadt“ in einem Stück
      if (vor && /\d/.test(vor) && !strasseDrin) return { ziel: `${vor}, ${teile[plz]}`, sicher: true };
      return { ziel: teile[plz], sicher: strasseDrin };
    }
    const str = teile.find(s => /((stra(ss|ß)e|weg|platz|allee|gasse|ring|damm|ufer|chaussee|markt)\b|str\.).*\d/i.test(s));
    if (str) return { ziel: txt(ort) ? `${str}, ${txt(ort)}` : str, sicher: false };
    return { ziel: txt(ort), sicher: false };
  }
  /** Link zur Route in Google Maps (offizielle „Maps URLs“, öffnet am Handy die Maps-App). */
  const mapsLink = z => 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(txt(z));
  /** Dasselbe für Apple Karten (iPhone; „Unified Maps URLs“ ab iOS 18.4, ältere Geräte öffnen maps.apple.com im Browser). */
  const appleMapsLink = z => 'https://maps.apple.com/directions?destination=' + encodeURIComponent(txt(z)) + '&mode=driving';
  /** Kann dieser Browser die Daten auspacken? (DecompressionStream „deflate-raw“: Chrome 103+, Safari/iOS 16.4+) */
  const kannAuspacken = () => typeof DecompressionStream === 'function' && (() => { try{ new DecompressionStream('deflate-raw'); return true; }catch(_){ return false; } })();

  /** Text in Stücke teilen: [{ text }, { text, tel }] – Telefonnummern (mind. 6 Ziffern) werden zum Anrufen verlinkt.
      Ein „/“ gehört zur Nummer („0999/123456“), außer auf beiden Seiten steht eine ganze Nummer (je mind. 6 Ziffern):
      „0999 123456 / 0999 654321“ sind zwei Nummern mit je eigenem Link (Codex-Review #116). */
  function telefone(s){
    const out = [], t = String(s == null ? '' : s), re = /\+?\d[\d \/\-()]{4,}\d/g;
    const ziffern = x => x.replace(/\D/g, '');
    // „+49 (0)30 …“: die (0) nach der Landesvorwahl wird nicht mitgewählt (Codex-Review #116)
    const link = x => {
      const intl = x.trim().startsWith('+');
      return { text: x, tel: 'tel:' + (intl ? '+' + ziffern(x.replace(/\(\s*0\s*\)/g, '')) : ziffern(x)) };
    };
    let m, ab = 0;
    while ((m = re.exec(t))){
      if (ziffern(m[0]).length < 6) continue;
      if (m.index > ab) out.push({ text: t.slice(ab, m.index) });
      const teile = m[0].split(/(\s*\/\s*)/);   // ungerade Stellen: die Trenner
      const getrennt = teile.length > 1 && teile.every((x, i) => i % 2 || ziffern(x).length >= 6);
      if (getrennt) teile.forEach((x, i) => out.push(i % 2 ? { text: x } : link(x)));
      else out.push(link(m[0]));
      ab = m.index + m[0].length;
    }
    if (ab < t.length) out.push({ text: t.slice(ab) });
    return out;
  }

  /** Termine: Termin 1 (ortstermin) und die weiteren (weitereOrtstermine) als [datum, uhrzeit, bezeichnung], nach Datum. */
  function termine(pj){
    pj = pj || {};
    const l = [];
    if (gueltig(txt(pj.ortstermin))) l.push([txt(pj.ortstermin), uhrzeit(pj.ortsterminUhrzeit), txt(pj.ortsterminBezeichnung)]);
    for (const e of Array.isArray(pj.weitereOrtstermine) ? pj.weitereOrtstermine : []){
      if (!e || typeof e !== 'object' || !/^t\d+$/.test(txt(e.id)) || !gueltig(txt(e.datum))) continue;
      l.push([txt(e.datum), uhrzeit(e.uhrzeit), txt(e.bezeichnung)]);
    }
    return l.sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));
  }
  /** Der Termin, um den es geht: der erste ab heute, sonst der letzte. */
  function naechster(t, heute){
    if (!Array.isArray(t) || !t.length) return null;
    return t.find(x => x[0] >= heute) || t[t.length - 1];
  }

  /** Auszug fürs Handy. projekt: { nr, ort }; pj: Projektdaten (_Projekt.json, mit offenen Eingaben); stand: [[Bezeichnung, Text], …]
      aus der Projektzentrale (Jetzt dran, Proben, Fotos …); jetzt: Zeitpunkt (ISO). Leere Angaben fallen weg. */
  function auszug(projekt, pj, stand, jetzt){
    pj = pj || {};
    const paar = (k, v) => txt(v) ? [k, txt(v)] : null;
    const ag = txt(pj.auftraggeber), vs = txt(pj.versicherer);
    const z = ziel(pj.objekt, projekt && projekt.ort);
    const o = {
      f: FORMAT, n: txt(projekt && projekt.nr), o: txt(projekt && projekt.ort), s: txt(jetzt) || new Date().toISOString(),
      t: termine(pj), a: txt(pj.objekt), z: z.ziel, zs: z.sicher ? 1 : 0,
      d: [paar('Schadenereignis', pj.schadenereignis), paar('Schadendatum', pj.schadendatum === 'unbekannt' ? 'nicht bekannt' : de(txt(pj.schadendatum))),
        paar('Nutzung', pj.nutzung), paar('Brandgut', pj.brandgut), paar('Auftraggeber', ag), vs && vs !== ag ? paar('Versicherer', vs) : null,
        paar('Schaden-Nr.', pj.schadennummer), paar('Auftragsdatum', de(txt(pj.auftragsdatum))), paar('Sachverständiger', pj.sachverstaendiger)].filter(Boolean),
      k: [paar('Ansprechpartner', pj.kontakte), paar('Versicherungsnehmer', pj.versicherungsnehmer), paar('Beteiligter Sachverständiger', pj.sachverstaendigerBeteiligt),
        paar('Sanierung', pj.sanierung)].filter(Boolean),
      no: txt(pj.notizen),
      st: (Array.isArray(stand) ? stand : []).filter(x => Array.isArray(x) && txt(x[0]) && txt(x[1])).map(x => [txt(x[0]), txt(x[1])]),
    };
    for (const k of Object.keys(o)) if (o[k] === '' || (Array.isArray(o[k]) && !o[k].length)) delete o[k];
    return o;
  }
  /** Ist das ein Auszug, den die Handy-Seite anzeigen kann? (fremde oder kaputte Daten nie anzeigen) */
  function pruefen(o){
    if (!o || typeof o !== 'object' || Array.isArray(o) || o.f !== FORMAT || !/^\d{2}\.\d{2,6}$/.test(txt(o.n))) return false;
    const liste = (v, n) => v === undefined || (Array.isArray(v) && v.every(x => Array.isArray(x) && x.length === n && x.every(y => typeof y === 'string')));
    return liste(o.t, 3) && liste(o.d, 2) && liste(o.k, 2) && liste(o.st, 2)
      && ['o', 's', 'a', 'z', 'no'].every(k => o[k] === undefined || typeof o[k] === 'string');
  }

  /* ---------- packen: JSON → deflate-raw → Base43 (CompressionStream: Chrome/Edge, Android-Chrome, Safari/iPhone ab iOS 16.4, Node 18+) ----------
     Base43 = die 45 Zeichen des QR-Alphanumerik-Modus ohne Leerzeichen und „%“ (beides stört in Adressen): je 2 Byte → 3 Zeichen
     (43³ = 79 507 ≥ 65 536), ein letztes einzelnes Byte → 2 Zeichen. Im QR-Code steht der Text im Alphanumerik-Modus (5,5 Bit je
     Zeichen) – rund ein Viertel kleiner als Base64 im Byte-Modus, also ein gröberer, leichter scanbarer Code. Alle Zeichen sind
     im Teil hinter „#“ einer Adresse erlaubt und werden nicht umgeschrieben. */
  const B43 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$*+-./:';
  function base43(bytes){
    let s = '';
    for (let i = 0; i < bytes.length; i += 2){
      let v = i + 1 < bytes.length ? bytes[i] * 256 + bytes[i + 1] : bytes[i];
      const n = i + 1 < bytes.length ? 3 : 2;
      for (let k = 0; k < n; k++){ s += B43[v % 43]; v = Math.floor(v / 43); }
    }
    return s;
  }
  function vonBase43(s){
    if (s.length % 3 === 1) return null;
    const out = [];
    for (let i = 0; i < s.length; i += 3){
      const g = s.slice(i, i + 3), w = [...g].map(c => B43.indexOf(c));
      if (w.some(x => x < 0)) return null;
      const v = w.reduceRight((a, x) => a * 43 + x, 0);
      if (g.length === 3){ if (v > 0xffff) return null; out.push(v >> 8, v & 0xff); }
      else { if (v > 0xff) return null; out.push(v); }
    }
    return new Uint8Array(out);
  }
  async function durch(bytes, strom){ return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(strom)).arrayBuffer()); }
  /** Auszug → Text für die Adresse (ohne „#“): „p=1.<Base43>“ */
  async function packen(o){
    const z = await durch(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw'));
    return PRAEFIX + base43(z);
  }
  /** Text aus der Adresse (mit oder ohne „#“) → Auszug, oder null, wenn er nicht lesbar ist. */
  async function auspacken(fragment){
    const s = String(fragment || '').replace(/^#/, '');
    if (!s.startsWith(PRAEFIX) || s.length === PRAEFIX.length) return null;
    const bytes = vonBase43(s.slice(PRAEFIX.length)); if (!bytes) return null;
    try{
      const o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await durch(bytes, new DecompressionStream('deflate-raw'))));
      return pruefen(o) ? o : null;
    }catch(_){ return null; }
  }
  /** Adresse für den QR-Code in zwei Stücke: [Anfang bis „p=1.“ (Byte-Modus), Daten (Alphanumerik-Modus)]. */
  function qrTeile(url){
    const i = String(url).indexOf('#' + PRAEFIX);
    return i < 0 ? [String(url), ''] : [url.slice(0, i + 1 + PRAEFIX.length), url.slice(i + 1 + PRAEFIX.length)];
  }

  /** Bis wann der Auszug auf dem Handy bleibt: letzter Termin + 30 Tage, ohne Termin ab dem Holen. */
  function loeschenAm(o, geholt){
    const t = Array.isArray(o && o.t) ? o.t : [];
    const basis = t.length ? t[t.length - 1][0] : txt(geholt).slice(0, 10);
    if (!gueltig(basis)) return '';
    const d = new Date(basis + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + TAGE_BEHALTEN);
    return d.toISOString().slice(0, 10);
  }

  const api = { FORMAT, PRAEFIX, TAGE_BEHALTEN, ziel, mapsLink, appleMapsLink, kannAuspacken, telefone, termine, naechster, auszug, pruefen, packen, auspacken, qrTeile, loeschenAm, de, wochentag, gueltig };
  root.Unterwegs = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
