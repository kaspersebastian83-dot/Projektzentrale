/* Spektron – „Entwurf ist fertig“ (1.72.0): BerichtKit speichert einen Bericht mit Lücken ab 1.38.0 als
   „<n>._Mitteilung_<Nr>_ENTWURF.docx“ und vermerkt ihn in `_BerichtKit.json` unter `entwuerfe` (wie `berichte`: `datei` = der
   fertige Name, dazu `entwurf` = der Name der Datei). Ist er in Word fertig, legt die Projektzentrale ihn unter dem fertigen Namen
   ab und macht aus dem Vermerk einen Eintrag in `berichte` – danach geht alles wie bei einem fertig gespeicherten Bericht weiter.
   Hier nur die Datei- und Vermerkregeln (ohne Oberfläche, Test tests/entwurf-fertig.cjs); Lücken prüft word-luecken.js. */
(function(root){
  'use strict';
  const MUSTER = /_ENTWURF(?: \(\d+\))?(?=\.docx$)/i, PROTOKOLL = '_BerichtKit.json';
  const base = s => String(s || '').split(/[\\/]/).pop();
  const key = s => base(s).normalize('NFC').toLowerCase();
  /** Heißt die Datei wie ein Entwurf aus BerichtKit? */
  const istEntwurf = name => MUSTER.test(base(name));
  /** „1._Mitteilung_99.9002_ENTWURF (2).docx“ → „1._Mitteilung_99.9002.docx“ */
  const fertigName = name => base(name).replace(MUSTER, '');
  const gleich = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const lesen = async h => new Uint8Array(await (await h.getFile()).arrayBuffer());
  const fehler = (code, text) => Object.assign(new Error(text), { code });

  /** Steht der Name (egal ob groß oder klein geschrieben) schon im Ordner? */
  async function gibtEs(dir, name){ const k = key(name); for await (const f of dir.values()) if (key(f.name) === k) return true; return false; }
  /** Hat Word die Datei noch offen? Word legt daneben eine Sperrdatei an: „~$“ statt der ersten zwei Zeichen. */
  const inWordOffen = (dir, name) => gibtEs(dir, '~$' + base(name).slice(2));

  /** Liegt unter dem Namen eine leere Datei (0 Byte, Rest eines abgebrochenen Versuchs)? Nicht lesbar zählt nicht als leer. */
  async function istLeer(dir, name){ const k = key(name); for await (const f of dir.values()) if (key(f.name) === k) try{ return !(await lesen(f)).length; }catch(e){ return false; } return false; }

  /** Nach einem Fehler: die eben angelegte Datei wegräumen, aber nur, wenn sie nachweislich von hier ist – leer oder (nach dem Schreiben)
      der eigene Inhalt. Kurze Lesefehler (Netzlaufwerk, Virenscanner) werden abgewartet. → 'weg' | 'fremd' (bleibt) | 'rest' (ungeklärt, bleibt) */
  async function aufraeumen(dir, ziel, eigen){
    for (const ms of [0, 150, 500]){
      if (ms) await new Promise(r => setTimeout(r, ms));
      try{
        const jetzt = await lesen(await dir.getFileHandle(ziel));
        if (jetzt.length && !(eigen && gleich(jetzt, eigen))) return 'fremd';
        await dir.removeEntry(ziel); return 'weg';
      }catch(e){ if (e && e.name === 'NotFoundError') return 'weg'; }
    }
    return 'rest';
  }

  /** Entwurf unter dem fertigen Namen ablegen: schreiben, zurücklesen, erst dann den Entwurf löschen. `geprueft` = die Bytes, die auf
      Lücken geprüft wurden. Eine vorhandene fertige Datei wird nie überschrieben (code 'da'); hat sich der Entwurf seitdem geändert,
      passiert nichts (code 'geaendert'). Unter dem Web Lock von BerichtKit aufrufen; für Schreiber ohne diesen Lock (anderer Rechner,
      BerichtKit beim Speichern der Word-Datei) wird direkt vor dem Anlegen und am angelegten Handle noch einmal nachgesehen.
      Fehler mit `rest: true` = die eben angelegte Datei ließ sich nicht prüfen oder löschen und liegt vielleicht noch da.
      → { name, entfernt } – entfernt: false, wenn der Entwurf sich nicht löschen ließ. */
  async function abschliessen(dir, name, geprueft){
    const ziel = fertigName(name);
    if (!istEntwurf(name)) throw fehler('name', `„${base(name)}“ ist kein Entwurf.`);
    const frei = async () => { if (await gibtEs(dir, ziel)) throw fehler('da', `„${ziel}“ gibt es schon.`); };
    await frei();
    const quelle = await dir.getFileHandle(name), unveraendert = async () => { if (!gleich(await lesen(quelle), geprueft)) throw fehler('geaendert', `„${name}“ wurde gerade geändert.`); };
    await unveraendert(); await frei();
    const h = await dir.getFileHandle(ziel, { create: true }); let geschrieben = false;
    try{
      if ((await lesen(h)).length) throw fehler('da', `„${ziel}“ gibt es schon.`);   // eben angelegt = leer; sonst war jemand schneller
      const w = await h.createWritable();
      try{ await w.write(geprueft); geschrieben = true; await w.close(); }catch(e){ try{ await w.abort(); }catch(x){} throw e; }
      if (!gleich(await lesen(await dir.getFileHandle(ziel)), geprueft)) throw fehler('schreiben', `„${ziel}“ ließ sich nicht richtig schreiben.`);
      await unveraendert();
    }catch(e){   // der Entwurf ist noch da
      if (e.code === 'da') throw e;
      const r = await aufraeumen(dir, ziel, geschrieben ? geprueft : null);
      if (r === 'fremd' && !geschrieben) throw fehler('da', `„${ziel}“ gibt es schon.`);
      if (r === 'rest') throw Object.assign(new Error(e.message || String(e)), { name: e.name, code: e.code, rest: true });
      throw e;
    }
    try{ await dir.removeEntry(name); return { name: ziel, entfernt: true }; }catch(e){ return { name: ziel, entfernt: false }; }
  }

  const gueltig = o => !!o && o.format === 'spektron-bericht' && o.version === 1;
  const liste = x => (Array.isArray(x) ? x : []).filter(b => b && typeof b.datei === 'string');
  /** Vermerk in `_BerichtKit.json` (Ordner `dir`): Eintrag aus `entwuerfe` nach `berichte`. Fehlt er oder ist die Datei nicht sicher
      lesbar, wird nichts geschrieben. Unter dem Web Lock von BerichtKit aufrufen. → true, wenn geschrieben */
  async function vermerken(dir, entwurf, ziel, luecken){
    let h, o; try{ h = await dir.getFileHandle(PROTOKOLL); o = JSON.parse(await (await h.getFile()).text()); }catch(e){ return false; }
    if (!gueltig(o)) return false;
    const eintrag = liste(o.entwuerfe).filter(b => key(b.entwurf) === key(entwurf)).sort((a, b) => String(a.am).localeCompare(String(b.am))).pop();
    if (!eintrag) return false;
    const { entwurf: _, ...bericht } = eintrag, rest = o.entwuerfe.filter(b => !(b && key(b.entwurf) === key(entwurf)));
    o.berichte = [...(Array.isArray(o.berichte) ? o.berichte : []), { ...bericht, datei: ziel, ...(luecken == null ? {} : { luecken }) }];
    if (rest.length) o.entwuerfe = rest; else delete o.entwuerfe;
    const w = await h.createWritable(); try{ await w.write(JSON.stringify(o, null, 1)); await w.close(); }catch(e){ try{ await w.abort(); }catch(x){} throw e; }
    return true;
  }
  /** Alle Vermerke für die Suche nach dem Dateinamen: `berichte`, dazu jeder Entwurf unter seinem eigenen Namen und – solange kein
      Bericht so heißt – unter dem fertigen (dann findet auch ein von Hand umbenannter Entwurf seine Prüfberichte). */
  function alle(o){
    const b = liste(o && o.berichte), e = liste(o && o.entwuerfe), da = new Set(b.map(x => key(x.datei)));
    return [...b, ...e.filter(x => !da.has(key(x.datei))), ...e.filter(x => typeof x.entwurf === 'string').map(x => ({ ...x, datei: x.entwurf }))];
  }

  const api = Object.freeze({ istEntwurf, fertigName, gibtEs, istLeer, inWordOffen, abschliessen, vermerken, alle });
  root.EntwurfFertig = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
