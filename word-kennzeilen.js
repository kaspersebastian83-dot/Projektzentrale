/* Spektron – Kennzeilen von BerichtKit im Kopf einer Word-Datei lesen (Projektzentrale 1.63.1, Fehlersuche Dezember, G1).
   Vor „Ans Büro übergeben“ fragt die Projektzentrale nach, wenn oben „ENTWURF – nicht versenden“ oder (außerhalb der Übung)
   „ÜBUNG – kein echtes Gutachten“ steht; bei „Vorläufig – …“ nur ein Satz. BüroKit zeigt dieselben Kennzeilen an der Karte.
   Damit beide Apps dieselbe Regel haben, ist der Block zwischen KENNZEILEN-KOPIE und KENNZEILEN-KOPIE-ENDE eine wörtliche Kopie
   aus BüroKit (buero-abrechnung.js, ab „1.13.1 (G1)“ bis vor „Stornierte Proben“) – tests/kennzeilen.cjs vergleicht ihn Zeichen
   für Zeichen. Bitte nur dort ändern und hierher kopieren. Nur lesen; nichts wird geschrieben. */
(function(root){
'use strict';
const str = v => v == null ? '' : String(v);
/* KENNZEILEN-KOPIE (BüroKit buero-abrechnung.js) */
/* ---------- 1.13.1 (G1): Kennzeilen von BerichtKit im Kopf der Word-Datei ----------
   BerichtKit schreibt sie rot bzw. schwarz in die Kopfzeile jeder Folgeseite (und aufs Deckblatt): „ENTWURF – nicht versenden“
   (gesperrter Bericht, „Entwurf herunterladen“), „ÜBUNG – kein echtes Gutachten“ (Übungsprojekt), „Vorläufig – beruht auf einem
   vorläufigen Prüfbericht“. Gelesen werden nur die Kopfzeilen (word/headerN.xml laut document.xml.rels), Absatz für Absatz – Word
   teilt Text beim Speichern oft in mehrere Stücke. Nur lesen, nur die nötigen Stücke der Datei. → ['entwurf'|'uebung'|'vorlaeufig', …]
   (leer = keine), null = nicht lesbar (dann zeigt BüroKit nichts). */
const KENNZEILEN = [['entwurf', /ENTWURF *[–-] *nicht +versenden/], ['uebung', /ÜBUNG *[–-] *kein +echtes +Gutachten/],
  ['vorlaeufig', /Vorläufig *[–-] *beruht +auf +einem +vorläufigen +Prüfbericht/]];   // je in einem Absatz
const xmlText = t => str(t).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&');
/** Text einer Word-XML-Datei, ein Absatz je Zeile */
const absatzTexte = xml => str(xml).split(/<\/w:p>/).map(p => [...p.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map(m => xmlText(m[1])).join(''))
  .map(z => z.normalize('NFC').replace(/[\u00a0\u202f\t]/g, ' ')).filter(z => z.trim()).join('\n');
/** ZIP stückweise lesen (Review: eine Word-Datei mit Fotos kann viele MB haben – gelesen werden nur das Ende mit dem Verzeichnis
    und die gesuchten Einträge, nicht die ganze Datei). file = File/Blob. → async name → Text | null */
async function zipStueckweise(file){
  const teil = async (von, bis) => new Uint8Array(await file.slice(von, bis).arrayBuffer());
  const n = file.size; if (!(n >= 22)) return null;
  const ende = await teil(Math.max(0, n - 66000), n), ve = new DataView(ende.buffer, ende.byteOffset, ende.byteLength), dec = new TextDecoder();
  let eocd = -1; for (let i = ende.length - 22; i >= 0; i--) if (ve.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
  if (eocd < 0) return null;
  const cdSize = ve.getUint32(eocd + 12, true), cdOff = ve.getUint32(eocd + 16, true);
  if (cdOff + cdSize > n) return null;
  const cd = await teil(cdOff, cdOff + cdSize), vc = new DataView(cd.buffer, cd.byteOffset, cd.byteLength), eintraege = new Map();
  for (let p = 0; p + 46 <= cd.length && vc.getUint32(p, true) === 0x02014b50;){
    const nl = vc.getUint16(p + 28, true), xl = vc.getUint16(p + 30, true), cl = vc.getUint16(p + 32, true);
    eintraege.set(dec.decode(cd.subarray(p + 46, p + 46 + nl)), { meth: vc.getUint16(p + 10, true), cs: vc.getUint32(p + 20, true), lo: vc.getUint32(p + 42, true) });
    p += 46 + nl + xl + cl;
  }
  return async name => {
    const x = eintraege.get(name); if (!x) return null;
    const k = await teil(x.lo, x.lo + 30), vk = new DataView(k.buffer, k.byteOffset, k.byteLength);
    if (k.length < 30 || vk.getUint32(0, true) !== 0x04034b50) return null;
    const start = x.lo + 30 + vk.getUint16(26, true) + vk.getUint16(28, true), roh = await teil(start, start + x.cs);
    if (x.meth === 0) return dec.decode(roh);
    const DS = (root.DecompressionStream || globalThis.DecompressionStream);
    if (x.meth === 8 && DS) return dec.decode(await new Response(new Blob([roh]).stream().pipeThrough(new DS('deflate-raw'))).arrayBuffer());
    return null;
  };
}
async function wordKennzeilen(file){
  try{
    const lies = await zipStueckweise(file);
    const rels = lies && await lies('word/_rels/document.xml.rels');
    if (rels == null) return null;
    const ziele = [...new Set([...str(rels).matchAll(/Target="([^"]*header\d*\.xml)"/g)].map(m => 'word/' + m[1].replace(/^\/?(word\/)?/, '')))];
    let text = '';
    for (const z of ziele){ const x = await lies(z); if (x != null) text += absatzTexte(x) + '\n'; }
    return KENNZEILEN.filter(([, re]) => re.test(text)).map(([k]) => k);
  }catch(e){ return null; }
}
/* KENNZEILEN-KOPIE-ENDE */

const api = Object.freeze({ wordKennzeilen, KENNZEILEN });
root.WordKennzeilen = api;
if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
