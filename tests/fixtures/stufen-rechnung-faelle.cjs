// 1.59: Fälle für Stufe 6 (Abrechnung) ohne das neue Feld rechnungSpaeter – Ergebnis muss byte-gleich mit 1.58.0 bleiben
// (gespeichert in stufen-1.58.0.json, gerechnet mit stufen.js von 1.58.0). Erfundene Daten.
const lab = { pj: true, pflichtFehlt: 0, proben: true, laborauftrag: '2026-08-10', fotos: { bilder: 12, begonnen: true, doku: true }, berichte: 2, ergebnisse: { vollstaendig: true }, plan: true };
const faelle = [];
for (const abrechnung of ['', '2026-08-16', '2026-12-01'])
  for (const versand of ['', '2026-11-29'])
    for (const buero of [null, { erledigt: true }, { erledigt: true, rechnungOffen: true }, { erledigt: true, rechnung: '2026-11-30', rechnungVon: 'Nad' },
      { erledigt: true, rechnungOffen: true, rechnung: '2026-11-30', rechnungVon: 'Nad' }, { offen: true, offenText: 'Gegenlesen · Rechnung', erledigt: true, rechnungOffen: true },
      { unklar: true }, { frage: true, erledigt: true, rechnung: '2026-11-30' }])
      faelle.push({ ...lab, uebergabe: '2026-11-20', ...(versand ? { versand } : {}), ...(abrechnung ? { abrechnung } : {}), ...(buero ? { buero } : {}) });
module.exports = faelle;
