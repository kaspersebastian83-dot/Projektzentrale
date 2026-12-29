# Projektzentrale

Alle Projektordner im Überblick – Status je Unterordner, gemeinsame Projektdaten und Absprung in die Projekt-Apps LabelKit, FotoKit (früher Bildumbenenner), PlanKit (früher Probenplan) und BelegKit (früher AufwandKit). Dazu ohne Projektbezug SpesenKit (früher Reisekosten Pro) für die monatliche Spesenabrechnung, GlasKit (Gebäude aus Glas, 3D-Ansicht der PlanKit-Pläne) und LexiKit (Themensuche in den fertigen Berichten).

**App öffnen:** https://kaspersebastian83-dot.github.io/Projektzentrale/ · aktuelle Version **1.74.2** (Änderungen: Klick auf die Versionsnummer in der App)

## Neu in 1.74.2 · 29.12.2026 – Vorschläge aus dem Sweep

- **„Projekt anlegen“ auch in der Liste:** `Stufen.berechnen().kurz` nimmt den Titel von „Jetzt dran“, wenn noch keine Projektdaten da sind (vorher „Proben erfassen“).
- **2. Mitteilung neben der Übergabe der 1.:** `mitteilungUebergeben()` ging nach dem Datum, wenn keine Büroaufgabe die Datei nennt. Nennen alle Übergaben eine Mitteilung mit anderer Nummer, zählen ihre Daten nicht mehr. Übergaben ohne Dateinamen (`ohneWort`), andere Dateinamen und Versandangaben von Hand gelten wie bisher.
- **Archivordner wechseln** (`pickArchive()`): Rückfrage, wenn Eingaben nicht gespeichert werden konnten.
- Tests: `stufen`, `liste-vollstaendig-browser`, `wechsel-browser`. sw.js Cache v82.

## Neu in 1.74.1 · 29.12.2026 – Sweep

- **Eingaben im falschen Projekt:** `selectProject()` setzt `S.sel` sofort, gezeichnet wird erst nach dem Lesen. Bis dahin stand rechts noch das vorige Formular, und Eingaben gingen in die `_Projekt.json` des neuen Projekts. Jetzt ist `#detail` so lange `inert`; `renderDetail()` gibt es frei. Ist der Ordner nicht mehr erreichbar (umbenannt, gelöscht), erscheint „nicht lesbar“ statt des vorigen Projekts.
- **Stand in der Liste:** `tischAusPJ()` übernimmt auch `pjFakten` (fehlende Pflichtangaben, Versanddatum), `verteilerSetzen()` ruft `listeAusPJ()`.
- **Übung:** „Wer bist du?“ mit Esc oder Klick daneben gilt als Abbrechen (`S.dlgZu`).
- **Spektron unterwegs:** Liegt der letzte Termin beim Scannen schon mehr als 30 Tage zurück, wird das Projekt nach der Regel gleich wieder gelöscht. Die Seite sagt das jetzt, statt nur die leere Liste zu zeigen. unterwegs/sw.js Cache v4.
- Tests: `wechsel-browser`, `uebung-browser`, `handy-browser`. sw.js Cache v81.

## Neu in 1.74.0 · 29.12.2026 – zwei Projekte gleichzeitig (Rückmeldung 09.12.2026)

- Anlass: Wer in einem Fenster das Projekt wechselt und eine App öffnet, ersetzt dort das erste Projekt (feste Fensternamen `labelkit`, `plankit` …). Ein zweiter Browser-Tab half, war aber nirgends beschrieben.
- **„↗ In neuem Fenster öffnen“** (`#neuesFenster`, `neuesFenster()`) im Kopf des Projekts, dazu **Strg + Klick** auf eine Zeile der Projektliste. Öffnet die Projektzentrale mit `#projekt=<Ordner>` (und der gewählten Mitteilung) in einem eigenen Fenster. `noopener` ist Pflicht: Nur dann hat das neue Fenster eigene Fensternamen, und die Apps beider Projekte bleiben nebeneinander offen.
- Der Fenstertitel nennt das Projekt (`titelSetzen()`), damit beide in der Taskleiste zu unterscheiden sind.
- Test: `tests/zwei-fenster-browser.cjs`. sw.js Cache v80.

## Neu in 1.73.1 · 28.12.2026 – zwei Bilddokumentationen

- Hat FotoKit (ab 2.20.0) normale Fotos und Asbest-Fotos in je einer PDF erstellt, zählen beide als Anlage „Bilddokumentation“ (`anlagen.js` `bilddokuFinden`, byte-gleich mit BerichtKit 1.39.0). sw.js Cache v79.

## Neu in 1.73.0 · 28.12.2026 – „Mein Tisch“, „Mappe abgegeben“, Kalender (Entscheidung Dr. S)

- Anlass: Auf dem Tisch liegen Papier-Mappen, die Liste zeigte viel mehr. Fertige Berichte blieben orange, solange BüroKit und BelegKit im Büro nicht genutzt werden.
- **Umschalter** `.ansichten` (`data-ansicht` `tisch` | `kalender` | `alle`, localStorage `spektron-liste-ansicht`) statt „Meine“, „Nach Nummer“ und Jahre. Vorgabe: mit „Ich bin …“ der eigene Tisch, sonst „Alle“; in der Übung „Alle“. Die Suche geht in jeder Ansicht über alle Projekte, Enter öffnet den ersten Treffer.
- **Mein Tisch**: meine Projekte (zuständig, nicht vor Spektron), deren Mappe bei mir liegt, nach Nummer; darunter zugeklappt „Abgegeben“ und „Niemand zuständig“ (kein Kürzel aus der Mitarbeiterliste – sonst fehlte das Projekt auf jedem Tisch). Regeln in `tisch.js` (`Tisch.lage`): ohne Vermerk entscheidet der Stand (beim Büro, versandt, abgeschlossen = nicht auf dem Tisch); **„Mappe abgegeben“** (`#mappeKnopf`, bei fertigem Bericht `#mappeAb` in „Jetzt dran“) nimmt das Projekt herunter; zurück kommt es bei einer späteren Rückfrage in BüroKit, mehr Prüfberichten oder einem neuen weiteren Ortstermin – oder von Hand.
- Vermerk in `_Projekt.json`: `mappe: { weg, zeit, von, berichte, termine }` (Zahlen = Stand beim Abgeben). Büroaufgaben, Abrechnung und Auslastung bleiben unberührt. Neuer Punkt `g-weg` (grau); „Versandt · Abrechnung offen“ zählt ebenso als abgegeben und steht nicht mehr in „Heute für dich“.
- **Einmal aufräumen** (`#tischAuf`, später „Tisch aufräumen …“): anhaken, was da liegt (auch Nummer tippen + Enter), der Rest wird abgegeben; „Rückgängig“ nimmt genau das zurück. Der Hinweis kommt je Person und Browser einmal (`spektron-tisch-aufgeraeumt:<Kürzel>`).
- **Kalender**: Monatsblatt nach Ortstermin (`ortstermin`, `weitereOrtstermine`), Samstag und Sonntag nur mit Termin; darunter die Projekte des Monats oder des gewählten Tags und „Ohne Ortstermin“.
- Übergabe, Rückfrage und Antwort stehen nach dem Lesen der Büroaufgaben gleich in der Liste (bisher erst nach „Neu einlesen“).
- Behoben (seit 1.72.0): Der Kasten „Entwurf ist fertig“ im Formular „Ans Büro“ war auch ohne Entwurf sichtbar.
- Tests: `tests/tisch.cjs`, `tests/tisch-browser.cjs`. sw.js Cache v78.

## Neu in 1.72.0 · 23.12.2026 – „Entwurf ist fertig“ (Entscheidung Dr. S)

- BerichtKit ab 1.38.0 speichert einen Bericht mit Lücken als `<n>._Mitteilung_<Nr>_ENTWURF.docx` (ohne rote Kopfzeile) und vermerkt ihn in `_BerichtKit.json` unter `entwuerfe` (Felder wie `berichte`, `datei` = fertiger Name, dazu `entwurf` = Dateiname). Wer in Word fertig ist, klickt hier **„Entwurf ist fertig“** („Jetzt dran“ oder im Formular „Ans Büro“).
- Ablauf (`abEntwurfFertig`, Dateiregeln in `entwurf-fertig.js`): fertige Datei schon da → nichts, mit Satz; Word-Sperrdatei `~$…` → Rückfrage; rote Kopfzeile „ENTWURF – nicht versenden“ → wird nicht abgelegt, Weg zu BerichtKit; Lücken oder nicht prüfbar → Rückfrage, „Abbrechen“ vorn. Dann schreiben, zurücklesen, Entwurf löschen, Vermerk nach `berichte` (unter dem Web Lock von BerichtKit). Der Bericht ist danach im Formular gewählt.
- Die Suche nach Vermerken (`EntwurfFertig.alle`) kennt Entwürfe auch unter dem fertigen Namen – wer von Hand umbenennt, behält die angehakten Anlagen.
- `stufen.js`: Entwurf aus BerichtKit → Aktion `entwurf`; Vorlage, Vorbereitung und eigene Namen führen wie bisher zu BerichtKit. Wer einen Entwurf direkt übergibt, wird gefragt („Noch ein Entwurf“).
- Tests: `tests/entwurf-fertig.cjs`, `tests/entwurf-fertig-browser.cjs`, `tests/stufen.cjs`, `tests/entwurf-browser.cjs`. sw.js Cache v77.

## Neu in 1.71.0 · 22.12.2026 – Foto-App aus „Spektron unterwegs“ öffnen

- Handy-Seite, Projekt: Karte „Fotos vor Ort“ (`#fotoKarte`) mit **„📷 Fotos zu 99.9001 aufnehmen“** (`#fotoApp`) → `../../Bildumbenenner/vorort.html?nr=<Projekt-Nr.>`. FotoKit Vor Ort öffnet das Projekt oder fängt es an, andere Fotolisten bleiben liegen. Ohne gültige Projekt-Nr. (`JJ.NNNN`) fehlt die Karte.
- iPhone: Der Link öffnet Safari. Das Symbol auf dem Home-Bildschirm hat eigenen Speicher, darum Hinweis und **„Nummer fürs Symbol kopieren“** (`#nrKopieren`).
- Test: `tests/handy-browser.cjs` (Link, iPhone-Hinweis, Kopieren, ungültige Nummer). `unterwegs/sw.js` Cache v3, sw.js Cache v76.

## Neu in 1.70.0 · 21.12.2026 – weitere Mitteilungen leichter finden

- Rückmeldung: Die 2., 3. … Mitteilung anzulegen fanden Kollegen nicht. Bei nur einer Mitteilung lag der Knopf ganz unten im zugeklappten „Mehr zum Projekt …“; das Angebot nach einer Übergabe war eine kleine Nebenzeile unter „Jetzt dran“.
- **Zeile schon bei einer Mitteilung** (`#mtStart`, über „Jetzt dran“): die Mitteilung mit ihrem Stand und der beschriftete Knopf **„+ 2. Mitteilung beginnen …“** (`#mtStartNeu`, „z. B. Nachbeprobung, Nachtrag, weitere Proben“). Ab zwei Mitteilungen übernimmt wie bisher die Reiter-Zeile `#mtZeile`; ihr kleines „+“ heißt jetzt „+ 3. Mitteilung beginnen …“ (`#mtNeu`, Klasse `mt-weiter`). Nicht in „nur ansehen“ und nicht vor Spektron. Der Knopf unter „Mehr zum Projekt …“ bleibt.
- **Frage am weiteren Ortstermin** (`#otFrage`, unter der Terminliste in den Projektdaten): Gibt es erst eine Mitteilung und einen weiteren Termin mit Datum (ist die 1. Mitteilung übergeben: nur Termine nach der Übergabe), steht dort „Termin 2 (10.12.) … Wird daraus ein eigener Bericht?“ mit **„Ja – 2. Mitteilung beginnen …“** (öffnet die bekannte Rückfrage, der Termin ist bei der neuen Mitteilung angehakt, sein Name als Anlass vorbelegt) und „Nein, gehört zur 1. Mitteilung“.
- **Angebot als Hauptschritt** (`#jetzt.mt-angebot-haupt`): Ist nach der Übergabe etwas Neues da (`Mitteilungen.angebot`, unverändert), heißt „Jetzt dran“ „2. Mitteilung beginnen?“ mit dem Knopf `#mtAngebotJa`; der bisherige Schritt steht darunter („Sonst als Nächstes …“, weiter `#jetztGo`). **„Nein, keine 2. Mitteilung“** (`#mtAngebotNein`) nimmt Angebot und Frage am Termin weg, bis etwas weiteres Neues kommt.
- „Nein“ wird je Projekt nur in diesem Browser gemerkt (localStorage `pz-mitteilung-nein:<Projektordner>`, die Texte aus dem Angebot wie „Ortstermin 10.12.2026“) – `_Projekt.json` bleibt unverändert. `mitteilungen.js` ist unverändert (byte-gleich mit BerichtKit).
- Test: `tests/mitteilungen-browser.cjs` Schritt 5 (Zeile, Frage am Termin, Hauptschritt, „Nein“ schreibt nichts, „Ja“ am Termin). sw.js Cache v75.

## Neu in 1.69.1 · 15.12.2026 – vorbereitet für Asbest-Nummern A1, A2 …

- `laborauftraege.js` liest LabelKits `asbestNummern: "A"` (LabelKit 5.12.0): Asbestproben haben dann eigene Nummern, Aufträge tragen sie in `asbest: […]`. Schlüssel in `proben`/`neu` sind Zahlen (P) oder `'A5'`, `kennungJe` hat Labels „A5“, `nrListeText` schreibt „P9–P10, A1–A3“. Ohne das Feld alles wie bisher. Byte-gleich in BerichtKit und LagerKit.
- Test `tests/laborauftraege-labelkit.cjs`: drei Fälle mit A-Nummern (nur gegen ein LabelKit, das sie kennt). Service Worker v74.

## Neu in 1.69.0 · 14.12.2026 – „Aufs Handy“ auch fürs iPhone

- Den QR-Code mit der iPhone-Kamera scannen, „Spektron unterwegs“ öffnet sich in Safari (DecompressionStream „deflate-raw“ gibt es ab iOS 16.4; ältere Browser bekommen eine klare Meldung statt „Code nicht lesbar“).
- Auf iPhone/iPad zusätzlich **„Route in Apple Karten“** (`#appleKarten`, `https://maps.apple.com/directions?destination=…&mode=driving`, Unified Maps URLs ab iOS 18.4). „Route in Google Maps“ bleibt oben; der Link öffnet die Google-Maps-App, wenn sie installiert ist.
- Zwei Eigenheiten von Safari stehen als Hinweis auf der Seite: Safari kann den Speicher einer Seite löschen, die 7 Tage nicht geöffnet wurde (darum kurz vor dem Termin scannen; die Seite bittet zusätzlich mit `navigator.storage.persist()` ums Behalten). Und eine Web-App auf dem Home-Bildschirm hat eigenen Speicher, getrennt von Safari: Gescannte Projekte landen in Safari. Als Web-App gestartet zeigt die Seite das deutlich (`#iosWebapp`); als Lesezeichen (Schalter „Web-App“ aus) öffnet das Symbol Safari und sieht die Projekte.
- `apple-touch-icon` und Titel für den Home-Bildschirm. Service Worker der Handy-Seite v2, Projektzentrale v73.
- Getestet mit Chromium und iPhone-Kennung (Playwright „iPhone 15“). WebKit selbst lief in der Testumgebung nicht; ein echter Scan mit einem iPhone steht noch aus.

## Neu in 1.68.0 · 14.12.2026 – „Aufs Handy“: Projekt per QR-Code für den Ortstermin

- Wunsch: auf der Fahrt zum Ortstermin alle Angaben zum Projekt am Handy, mit Route in Google Maps. Das Handy kommt nicht an den Archivordner am Terminalserver, darum bringt ein QR-Code einen Auszug hinüber.
- **„📱 Aufs Handy“** oben im Projekt (`#aufsHandy`, `data-aktion="handy"`) öffnet einen Dialog mit QR-Code (`#handyQr`), dem erkannten Ziel der Route (gelber Hinweis, wenn die Adresse nicht sicher erkannt ist), dem nächsten Termin und „Link kopieren“. Der Dialog schreibt nichts.
- **Handy-Seite „Spektron unterwegs“** (`unterwegs/`, `…/Projektzentrale/unterwegs/`): liest den Auszug aus dem Teil hinter `#`, nimmt ihn sofort aus der Adresse, speichert ihn im Browser des Handys (localStorage `spektron-unterwegs`) und zeigt: Adresse mit „Route in Google Maps“ (Maps-URL `dir/?api=1&destination=…`), Termine, Ansprechpartner und Beteiligte mit Telefonnummern zum Antippen (`tel:`), Schaden und Auftrag, Notizen, Stand im Büro (Jetzt dran, Proben, Fotos, Labor, Plan). Liste „Meine Ortstermine“ (kommende oben), „Vom Handy löschen“, von selbst gelöscht 30 Tage nach dem letzten Termin. Offline über einen eigenen Service Worker (`unterwegs/sw.js`, Cache-Präfix `spektron-unterwegs:`), installierbar (`unterwegs/manifest.webmanifest`). Alle Texte über `textContent`.
- **Datenweg** (`unterwegs/unterwegs-daten.js`, von Projektzentrale und Handy-Seite geladen): Auszug als JSON (Format `su1`, nur nicht leere Angaben) → `deflate-raw` (CompressionStream) → Base43 (Zeichen des QR-Alphanumerik-Modus ohne Leerzeichen und `%`) → `#p=1.<Daten>`. Im QR-Code steht der Anfang der Adresse im Byte-Modus, die Daten im Alphanumerik-Modus (rund ein Viertel kleiner als Base64); Fehlerkorrektur M bis 89 Module, sonst L. Der Teil hinter `#` wird vom Browser nie an GitHub geschickt. Ziel der Route: aus „Objekt / Adresse“ Straße + PLZ/Ort (auch mehrzeilig aus dem Arbeitszettel), sonst der Schadenort.
- **Uhrzeit des Ortstermins** (optional): Termin 1 → `ortsterminUhrzeit` (`HH:MM`, Feld rechts neben dem Datum), weitere Termine → `weitereOrtstermine[].uhrzeit` (neue Spalte „Uhrzeit“ in der Terminliste; leer = Feld fehlt). Andere Apps behalten das Feld als unbekanntes Feld.
- QR-Bibliothek: qrcode-generator 2.0.4 (Kazuhiko Arase, MIT) unverändert in `vendor/qrcode/`.
- Tests: neu `tests/unterwegs.cjs` (Ziel, Telefonnummern, Termine, Auszug, Packen/Auspacken, fremde Daten, Löschdatum, Größe des QR-Codes) und `tests/handy-browser.cjs` (Uhrzeit Termin 1 und weitere, Dialog, unsichere Adresse, Handy-Seite mit Route, Anrufen, Liste, Ablauf nach 30 Tagen, kaputter Code, Löschen). sw.js Cache v72 (mit `unterwegs/unterwegs-daten.js` und `vendor/qrcode/qrcode.js`).

## Neu in 1.67.0 · 14.12.2026 – Prüfbericht in ResultKit einer Mitteilung zugeordnet

- ResultKit 2.8.0 schreibt in `_Ergebnisse.json` je Prüfbericht `berichte[].mitteilung` (z. B. `"m2"`), wenn jemand ihn dort von Hand einer Mitteilung zugeordnet hat. `mitteilungen.js` behält das im Auszug (`ergebnisAuszug`), `wahlAus()` macht daraus PDF → Mitteilung.
- Anlagen-Liste (`pruefberichteFuer`): Ein so zugeordneter Prüfbericht steht nur in dieser Mitteilung („in ResultKit dieser Mitteilung zugeordnet“), in keiner anderen – vor der Regel nach dem Laborauftrag und auch, wenn LabelKit nur einen Auftrag kennt. Eine Wahl, deren Mitteilung es nicht gibt, zählt nicht (Hinweis an der Zeile).
- P9: Nennt BerichtKit einen Prüfbericht, den ResultKit einer anderen Mitteilung zugeordnet hat, wird die Zeile gelb (nie still entfernt).
- Gleiche Regel (MITTEILUNG-JE-BERICHT v1) in ResultKit `src/mitteilung.ts` und BerichtKit `bericht-mitteilung.js`; `mitteilungen.js` liegt byte-gleich in BerichtKit.

## Neu in 1.66.2 · 10.12.2026 – anlagen.js wie BerichtKit 1.31.0

- BerichtKit 1.31.0 (DIN 5008, PR #49) hat `anlagen.js` geändert: keine Anlagen-Nummern mehr im Bericht, also auch kein Hinweis zur Anlagen-Nr. der Bilddokumentation und kein „(Anlage n)“ im Lagesatz. Die Kopie hier war nicht nachgezogen, `tests/anlagen-gleich.cjs` schlug im nächtlichen Lauf fehl. Jetzt wieder byte-gleich. sw.js Cache v70.

## Neu in 1.66.1 · 10.12.2026 – Vorwahl in der Übung

- Regression aus 1.66.0: Die Vorwahl beim Start nahm nur das erste Projekt der eigenen Liste „Zuletzt geöffnet“. Die lässt Übungsrunden weg, also war in der Übung nach dem Neuladen nichts gewählt (AidKit `tests/uebung-browser.cjs` „Projektzentrale: abgerechnet“). Jetzt: Steht vorn in `zuletzt` der Apps eine Übungsrunde, die im Ordner liegt, wird sie wie bis 1.65 vorgewählt; sonst das erste Projekt der eigenen Liste, und liegt das nicht im Ordner, das erste aus `zuletzt`.
- Test: `tests/zuletzt-gruppe-browser.cjs` Schritt 9 (Übungsrunde aus `zuletzt` wird vorgewählt, steht aber nicht in der Gruppe). sw.js Cache v69.

## Neu in 1.66.0 · 10.12.2026 – Projektliste „Zuletzt geöffnet“

- Verbesserungswunsch: Zuletzt geöffnete Projekte musste man in der Liste suchen oder die Nummer eintippen.
- **Gruppe „Zuletzt geöffnet“** ganz oben in der Liste (`data-gruppe="zuletzt"`, Zeilen mit Klasse `zrow` statt `proj`, damit `.proj[data-name]` je Projekt eindeutig bleibt), vor den Gruppen nach Stand und auch im Modus „Nach Nummer“: bis zu 6 Projekte, neuestes zuerst. Die Projekte stehen zusätzlich in ihrer Gruppe.
- Eigene Liste der Projektzentrale in localStorage `spektron-liste-zuletzt` (je Rechner und Browser, also persönlich). Sie nimmt auf, was hier von Hand geöffnet wird (Liste, „Heute für dich“, Link `#projekt=`, Dialoge Auslastung/Durchlaufzeiten; nicht beim Vorwählen, Neu-Einlesen und in der Übung), und was die Apps seit dem letzten Lesen neu vorn in ihre Liste `zuletzt` (IndexedDB `mosaik-suite`) gesetzt haben (zuletzt gesehener Stand in `spektron-liste-zuletzt-suite`; beim ersten Mal wird `zuletzt` übernommen).
- In `zuletzt` schreibt die Projektzentrale bewusst **nicht**: Dessen erster Eintrag ist für die Apps das Projekt, an dem gerade gearbeitet wird (FotoKit öffnet es beim Start und meldet einen Wechsel). Bloßes Durchklicken in der Liste soll das nicht verstellen.
- Beim Start wird das erste Projekt der Gruppe vorgewählt (bisher: das erste aus `zuletzt`; ohne Klicks hier dasselbe) und die Zeile oben ins Bild geholt. Die Gruppe folgt „Meine“ und dem Jahresfilter, bei einer Suche entfällt sie. Beim Zurückkehren ins Fenster wird `zuletzt` neu gelesen.
- Tests: neu `tests/zuletzt-gruppe-browser.cjs` (erfundene Ordnernamen; u. a. Klick ändert `zuletzt` nicht), `tests/zuletzt-browser.cjs` leert auch die eigene Liste. sw.js Cache v68.

## Neu in 1.65.0 · 08.12.2026 – AsbestKit anbinden

- **„AsbestKit“** unter „⋯ Büro & Apps“ (`#goAsbest`, `ASBESTKIT_URL = '../asbestkit/'`, Fenster `asbestkit`), ohne Projektbezug wie LexiKit.
- AsbestKit (Repo `asbestkit`) bestimmt die Probenzahl vor Ort (Asbest nach VDI 6202 Blatt 3 / GVSS, Haufwerke nach LAGA PN 98 mit derselben Staffel wie der LabelKit-Probenrechner), enthält Schulungsfälle und eine Vorlage Gefährdungsbeurteilung. Es liest und schreibt keine Projektordner.
- Sonst unverändert. Test: `tests/zuletzt-browser.cjs` (Knopf, Ziel, Fenster, kein Teil der Projektseite). sw.js Cache v67.

## Neu in 1.64.1 · 07.12.2026 – Projektliste „Nach Nummer“

- Meldung: Neue Projekte schienen in der Liste zu fehlen. Ursache: Die Liste ist nach Stand gruppiert („Braucht dich“, „Läuft – Labor oder Büro sind dran“, „Abgeschlossen“) und nur innerhalb jeder Gruppe nach Nummer sortiert. Die fehlenden Projekte lagen beim Labor und standen weiter unten in „Läuft …“. Ordnernamen mit Kürzeln mit Punkt und Leerzeichen, „(Geb.)“ oder „Str.“ werden richtig gelesen; kein Projekt ging verloren.
- **„Nach Nummer“** (`#btnNachNr`, localStorage `spektron-liste-nach-nummer`): alle Spektron-Projekte in einer Reihe, höchste Nummer oben; „Vor Spektron“ bleibt unten zugeklappt. Im Nummernmodus zeichnet der Hintergrund-Scan die Liste nur neu, wenn ein älteres Projekt in die Reihe rückt.
- Gruppenüberschriften kleben unter der Suchleiste (`position: sticky`, Höhe über `--listbar-h`).
- Test: neu `tests/liste-vollstaendig-browser.cjs` (Nachbau der Meldung mit erfundenen Ordnernamen: jedes Projekt genau einmal, Gruppen, Kürzel mit Punkt und Leerzeichen, Nummernreihe, gemerkt nach Neuladen, Suche nach Nummer). sw.js Cache v66.

## Neu in 1.64.0 · 05.12.2026 – RundgangKit (360°-Rundgang) anbinden

- **„RundgangKit“** unter „⋯ Büro & Apps“ (`#goRundgang`, `RUNDGANGKIT_URL = '../rundgangkit/'`, Fenster `rundgangkit`) und **„360°-Rundgang (RundgangKit)“** unter „Mehr zum Projekt …“ (`#rundgangProjekt`, `data-aktion="rundgangkit"` → `openApp`, `#projekt=<Ordnername>`), wie GlasKit/LagerKit.
- RundgangKit (Repo `rundgangkit`, 0.1.0) liest die 360°-Fotos aus `Fotos/360` und schreibt nur in `_Spektron/RundgangKit` (beim Hinzufügen von Fotos auch nach `Fotos/360`). Die Projektzentrale liest davon nichts.
- Sonst unverändert (keine Kachel, kein Schritt im Kopfband, `spektron-ordner.js` unverändert). Test: `tests/anlage-browser.cjs` (Knopf, Ziel, Fenster).

## Neu in 1.63.2 · 04.12.2026 – Nur ein Entwurf: Kachel, „Jetzt dran“, Zeile; Rückfragen mit Esc abbrechen (Entscheidung Basti zu Frage 3 aus 1.63.1)

- **Ein Entwurf zählt nicht als Mitteilung** (`stufen.js`): `Stufen.neuesteMitteilung` übergeht Dateien mit „Entwurf“, „Vorlage“, „Vorbereitung“ im Namen (`Stufen.NEBEN`, wörtlich wie `WordWahl.NEBEN` und `Mitteilungen.NEBEN`; Test vergleicht). Neu `Stufen.neuesterEntwurf` → Fakt `entwurf`, wenn der neueste Entwurf neuer ist als jede fertige Mitteilung (Ordnerscan, frisch gelesene Liste und je Mitteilung in `mtFakten`). Dann Stufe „Gutachten“: *„Nur ein Entwurf gespeichert – in BerichtKit fertig machen“*, Aktion `berichtkit`, Knopf **„BerichtKit öffnen“**; Kachel „Bericht“ ohne Haken (ohne `_BerichtKit.json` zählt nur noch eine fertige Mitteilung), Liste „Nur Entwurf – fertig machen“. Der Haken fehlt nur, solange es keine fertige Mitteilung gibt (sonst bleibt er nach der Regel der Leiste). Kein Entwurf-Satz, wenn der Entwurf schon übergeben ist („Trotzdem übergeben“), vor einer Übergabe/einem Versand liegt (wie `mitteilungUebergeben`) oder seine Nummer schon beim Büro ist (dort gibt BerichtKit nur Entwürfe heraus – „fertig machen“ führte im Kreis); eine noch nicht übergebene fertige Mitteilung geht vor. Ein Entwurf ist keine Spur für die Stufe „Gutachten“ – wartet das Labor, bleibt „Labor läuft“. Ohne Entwurf genau wie bisher (Test).
- **Zeile der Mitteilungen** (`mitteilungen.js`, byte-gleich mit BerichtKit 1.29.4): Zustand „Entwurf“ heißt jetzt **„noch nicht übergeben“**; liegen für eine Nummer nur Entwürfe da: **„nur Entwurf (nicht versenden)“** (`Mitteilungen.nurEntwurf`). Hinweis bei mehreren Dateien einer Nummer mit Entwurf: *„… – übergeben wird die neueste fertige Datei, Entwürfe nicht.“* (nur Entwürfe: „… – alles Entwürfe, noch keine fertige Datei.“; ohne Entwurf weiter „es gilt die neueste“).
- **Rückfragen mit Esc abbrechen:** `confirmDialog` gilt bei Esc, Klick neben den Dialog oder einem anderen Dialog als „Abbrechen“ (wie die Entwurfs-Rückfrage aus 1.63.1). Bis 1.63.1 blieb die Rückfrage dann offen hängen – z. B. blieb „Ans Büro übergeben“ grau, bis man das Projekt wechselte. Alle Aufrufer brechen bei „nein“ nur ab.
- Nicht geändert: die Spektron-Leiste der anderen Apps – dort gibt es den Haken „Bericht“ mit `_BerichtKit.json` nur für einen in BerichtKit gespeicherten Bericht (ein heruntergeladener Entwurf ist keiner); nur Projekte ganz ohne `_BerichtKit.json` zählen dort weiter jede „n. Mitteilung“.
- Tests: `tests/stufen.cjs` (Entwurf-Fälle, ohne Entwurf gleich), `tests/entwurf-browser.cjs` (Kachel, „Jetzt dran“, Zeile, Satz bei mehreren Dateien, Esc bei der Lücken-Rückfrage), Vergleiche mit gespeicherten Ergebnissen älterer Fassungen in `tests/mitteilungen.cjs` mit „Entwurf“ → „noch nicht übergeben“ als einziger Abweichung; `tests/mitteilungen-browser.cjs` auf den neuen Wortlaut. sw.js Cache v65.

## Neu in 1.63.1 · 04.12.2026 – Kein Entwurf geht als fertiges Gutachten ans Büro (Fehlersuche Dezember, Lauf 2, G1)

- **Nie von selbst einen Entwurf wählen:** Word-Dateien mit „Entwurf“, „Vorlage“ oder „Vorbereitung“ im Namen (`WordWahl.NEBEN`, wörtlich wie BüroKit `anschreiben.js`; Test vergleicht) werden bei „Gutachten ans Büro übergeben“ nie vorgewählt – weder als neueste Mitteilung noch über BerichtKits Eintrag. Bei mehreren Mitteilungen gilt dasselbe für die Word-Datei der gewählten Mitteilung (`abWordMt`: die neueste andere Datei dieser Nummer, sonst „– bitte die Word-Datei wählen –“ mit dem Satz „Bitte die Word-Datei der 2. Mitteilung auswählen – Entwürfe und Vorlagen („…_ENTWURF.docx“) werden nicht von selbst gewählt.“; „Ans Büro übergeben“ übergibt dann nicht). Die Anlagen-Liste der Mitteilung gehört dann zu der Datei, die übergeben würde (BerichtKit-Eintrag der fertigen Datei, nicht des Entwurfs) – Zeile, Kacheln und Stand rechnen weiter wie bisher. Liegt daneben ein Entwurf und ist alles Fertige schon beim Büro (oder gibt es nur Entwürfe), wird auch die übergebene Datei nicht vorgewählt: „Bitte die Mitteilung auswählen – in „Mitteilungen“ ist keine fertige, noch nicht übergebene Mitteilung erkennbar (Entwürfe und Anlagen werden nie vorgewählt).“ Von Hand wählen geht immer. `MITTEILUNG` unverändert (gleich `Stufen.MITTEILUNG`).
- **Kennzeilen im Kopf der Word-Datei** (neu `word-kennzeilen.js`, der Block ist eine wörtliche Kopie von BüroKit 1.13.1 `wordKennzeilen` – gleiche drei Texte, nur Kopfzeilen, Text in Stücken; Test vergleicht Zeichen für Zeichen): Vor dem Übergeben – an derselben Stelle wie die Lücken-Prüfung, die Datei wird einmal gelesen –
  - „ENTWURF – nicht versenden“ → Rückfrage „Entwurf – nicht versenden“: *„„<Datei>“ ist ein Entwurf (Kopfzeile „ENTWURF – nicht versenden“). BerichtKit hat ihn nur als Entwurf herausgegeben, weil noch etwas gesperrt war. Trotzdem ans Büro übergeben?“* – „Abbrechen“ hervorgehoben und mit Fokus; Esc oder Klick daneben gilt als Abbrechen.
  - „ÜBUNG – kein echtes Gutachten“ → gleiche Art Rückfrage („Übung – kein echtes Gutachten“), **nur außerhalb der Übung** (`S.uebung`); im Übungsordner unverändert.
  - „Vorläufig – beruht auf einem vorläufigen Prüfbericht“ → kein eigener Dialog; Satz „Hinweis: Der Bericht ist als „Vorläufig“ gekennzeichnet.“ in der ersten Rückfrage, die ohnehin kommt (Entwurf, Übung, Lücken, nicht geprüft), vor der Frage, und in der Meldung „✓ Ans Büro übergeben – erscheint jetzt in BüroKit. Hinweis: …“.
  - Danach wie bisher die Lücken-Rückfrage. Nicht lesbar → wie bisher „Word-Datei nicht geprüft“. Keine Sperre.
- Unverändert: `word-luecken.js` (byte-gleich, in LektorKit eingebettet – kein Neu-Einbetten nötig), `mitteilungen.js`, `anlagen.js`, `buero-aufgaben.js`, `spektron-ordner.js`, `stufen.js`, Datenformate, Dateinamen, Übungsregeln. Kachel „Bericht“, „Jetzt dran“ und die Zeile der Mitteilungen sind bewusst nicht geändert (Frage an Basti). Ohne Entwurf genau wie 1.63.0 (Test vergleicht Auswahl, Hinweis, Dialog, Meldung und Büroaufgabe mit 1.63.0 aus der Git-Historie).
- Tests: neu `tests/kennzeilen.cjs` (Node: Block wie BüroKit, echte BerichtKit-Dateien in `tests/fixtures/kennzeilen`, nicht lesbar → null, `word-luecken.js` byte-gleich), `tests/word-wahl.cjs` erweitert (Entwurf nie vorgewählt, ohne Entwurf wie 1.63.0, `NEBEN` wie BüroKit), neu `tests/entwurf-browser.cjs` (Chromium, OPFS: Entwurf als 2. Mitteilung, fertig vor Entwurf, nur Entwurf, Übung außerhalb, Vorläufig mit/ohne Lücken, fertige und Entwurf derselben Mitteilung, ÜBUNG + ENTWURF, Klick daneben, normaler Bericht wie 1.63.0, echte Übung); `tests/uebergabe-browser.cjs` Fall 11 angepasst – dessen Beispieldatei aus BerichtKit 1.14.0 trägt oben „ENTWURF – nicht versenden“, jetzt kommt vor den Lücken die Entwurfs-Rückfrage. sw.js Cache v64 (mit `word-kennzeilen.js`).

## Neu in 1.63.0 · 02.12.2026 – Übung: zweiter Ortstermin (Spektron-Tour „Zweiter Ortstermin“, PR A)

- **„Fotos für Termin 2 anlegen“ (Z-T4)** im roten Übungsband (`#uebFotos2`). Sichtbar nur, wenn (1) die Übung über die Projektzentrale gestartet wurde (`S.uebung.sicher`), (2) eine Runde gewählt ist (Name `26.99NN ÜBUNG …`, `uebung: true`), (3) ihr erster weiterer Ortstermin gespeichert ist und ein gültiges Datum hat (`Uebung.termin2`) und (4) in „Fotos“ noch kein Ordner gleichen Namens liegt (Groß/klein egal). Ordner `Fotos/fotos <Kürzel> <TT.MM>` (Kürzel des Übungsordners, Datum von Termin 2), vier Fotos `IMG_<JJJJMMTT>_2000…2003.jpg` (Canvas → JPG wie die Kernweg-Fotos, Aufschrift „ÜBUNG“; Motive „Küche nach der Sanierung“, „Küche Decke gereinigt“, „Küche Wand B gereinigt“, „Flur Wand A gereinigt“). Rechnung in `uebung.js` (`termin2`, `fotosTermin2`, `MOTIVE_TERMIN2`).
- **Schreibt nur in die eigene Runde:** vor dem Schreiben dieselben Prüfungen wie „Übung zurücksetzen“ – Archiv-Griff ist genau `_Spektron-Uebung/Übung <Kürzel>` im echten Archiv (`uebPruefen`) und die Runde erfüllt die Löschregel (Ort, Name, `uebung: true` frisch von der Platte gelesen); Termin 2 wird von der Platte neu gelesen. Nie überschreiben: gibt es den Ordner schon → „„Fotos/…“ gibt es schon – nichts angelegt.“; nach einem Abbruch (Ordner enthält nur erwartete Fotos, ggf. leere) erscheint der Knopf wieder und ergänzt nur fehlende oder leere Fotos; vorhandene bleiben byte-gleich; liegt anderes im Ordner (fremde Datei, Unterordner, andere Schreibweise) → kein Knopf, nichts angefasst. Gelöscht wird nie etwas. Meldung: „4 Übungsfotos in „Fotos/fotos Ric 02.12“ angelegt – in FotoKit dem Termin zuordnen.“ (beim Ergänzen z. B. „1 Übungsfoto … angelegt (3 waren schon da) – …“); Fehler: „Fotos für Termin 2 nicht angelegt: … – schon geschriebene Fotos bleiben; ein neuer Klick ergänzt die fehlenden.“ Geht auch in Runden aus 1.61/1.62 (schreibt erst beim Klick).
- **Vorlage-Datum JJJJ-MM-TT (Z-T10):** `Uebung.labelkitDaten` setzt das Probenahmedatum (`datum` je Probe) als JJJJ-MM-TT – so speichert LabelKit neue Proben; `brandgeruchDatum` bleibt TT.MM.JJJJ (so schreibt LabelKit es selbst). Nur neue Runden; laufende Runden unverändert. Mit zwei Ortsterminen meldet LabelKit (bis 5.6.4) für die Vorlage damit keine falsche Zeile „Probenahmedatum passt zu keinem Ortstermin“ mehr.
- Ohne Übung unverändert (Test vergleicht Liste, Fortschritt, Durchlaufzeiten, Auslastung und `_Projekt.json` mit 1.62.1). Keine Termin-Vorlage, keine Grundriss-Ergänzung, keine LabelKit-Vorlage für Auftrag 2. **AidKit:** dessen byte-gleiche Kopie von `uebung.js` folgt mit AidKit-PR B (bis dahin meldet AidKits Kopien-Test die Abweichung). sw.js Cache v63.

## Neu in 1.62.1 · 02.12.2026 – Bilddoku je Ortstermin mit Fotos im Unterordner (Spektron-Tour „Zweiter Ortstermin“, PR K1, Fehler 4a)

- **`mitteilungen.js`** (byte-gleich mit BerichtKit 1.29.3): neue reine Funktion `bilderJeTermin(id, e, fk)`; `bilddokuFuer` vergleicht eine Bilddoku **je Termin** (`bilddokus[t]`) nur mit den Fotos dieses Termins, wenn der Aufrufer die Fotoliste mit Unterordnern mitgibt (`e.bilderAlle`, nur BerichtKit) – nach FotoKits Zuordnung (`ordnerTermine`, `bilder[…].termin`), nur gelesen. Hat das Projekt nur noch einen Termin, aber gemerkte Dokus je Termin, zählen dabei alle Fotos zu Termin 1 (wie in FotoKit). Bis 1.62.0 verglich BerichtKit sie mit den Fotos direkt in „Fotos“ → mit Fotos im Unterordner immer „veraltet“, nicht im Bericht, nicht in der Übergabe „aus BerichtKit“.
- **Projektzentrale unverändert:** sie gibt keine Fotoliste mit (wie bisher), ihre Listen und Vorschläge sind byte-gleich mit 1.62.0 (BerichtKit `tests/bilddoku-termin.cjs` vergleicht mit der Fassung davor). `anlagen.js` unverändert. Formate, Dateinamen unverändert. sw.js Cache v62.

## Neu in 1.62.0 · 02.12.2026 – Übung: BelegKit-Einstellungen und ein erfundener Probenehmer (Nebentour „Abrechnung mit BelegKit“, PR A)

- **BelegKit-Einstellungen mitkopieren (B-T2):** `_AufwandKit-Einstellungen.json` steht jetzt in `Uebung.KOPIEN` – gleiche Regel wie die drei anderen: bei jeder neuen Runde (auch „Übung zurücksetzen“) frisch und byte-gleich aus dem echten Archivordner in `_Spektron-Uebung/Übung <Kürzel>/`; fehlt sie im Archiv, kommt die alte Kopie im Übungsordner weg (nicht angelegt). Nur Richtung Archiv → Übungsordner. Ohne die Kopie rechnete BelegKit in der Übung mit seiner eingebauten Vorgabe (keine Asbestposition, keine Sätze für 3.002). Die Rückfrage „Übung zurücksetzen“ sagt weiter „Mitarbeiterliste und Einstellungen werden dafür neu aus dem Archivordner geholt“.
- **Erfundener Probenehmer „MUSTER“ (B-T3):** beim Anlegen jeder Runde `Aufwand_MUSTER.json` im BelegKit-Ort der Runde (`SO.ort(…, 'belegkit', { anlegen: true })` → `_Spektron/BelegKit/`), genau im Format, das BelegKits Zeitspeicher prüft: `format: "aufwandkit-zeiten"`, `version: 1`, `projekt: "26.99NN"`, `kuerzel: "MUSTER"`, ein Eintrag `uebung-pn-1` am Ortstermin der Runde, `art: "ort"`, `rolle: "Probenehmer"`, `stunden: "5"`, `km: ""`, `spesen: "1"`, keine Übernachtung, Bemerkung „ÜBUNG – vorbereitet (erfundener Probenehmer)“; geschrieben wie BelegKit (`JSON.stringify(…, null, 2) + "\n"`). Rechnung in `uebung.js` (`musterZeiten`, `musterZeitenText`), Schreiben in `uebungRundeAnlegen` nach Fotos und Grundriss. **Kürzel-Schutz:** hat jemand in der Mitarbeiterliste „MUSTER“ als App-Kürzel (oder ohne App-Kürzel als Ordnerkürzel; Groß/klein egal), steht in diesem Browser „MUSTER“ als „Ihr Kürzel“ von BelegKit/LabelKit (`mosaik-kuerzel`, `aufwandkit-kuerzel`) oder ist die Liste nicht lesbar bzw. nicht im Format `spektron-mitarbeiter` mit Personen-Liste, wird die Datei nicht angelegt (`Uebung.musterErlaubt`). Eine Runde aus 1.61, die nur fortgesetzt wird, bekommt Kopie und Zeitdatei erst mit „Übung zurücksetzen“.
- Unverändert: Kachel „Abrechnung“ („Noch keine Zeiten erfasst“ bis zum ersten „Stand speichern“ – sie liest nur gespeicherte Stände `<Nr>_Aufwand_<Datum>.json`), Kopfband, Formate, Dateinamen, Löschregel, Rundenregel; ohne Übung alles wie 1.61.0. BelegKit und BüroKit unverändert. Tests: `tests/uebung.cjs` (Kopierliste, Zeitdatei gegen BelegKits `time-store.js` aus `../aufwandkit`, Kürzel-Schutz), `tests/uebung-browser.cjs` (Einstellungen byte-gleich, fehlende Archivdatei → alte Kopie weg, Zeitdatei am richtigen Ort, mit `../aufwandkit` daneben echtes BelegKit: „Alle Kollegen“ mit MUSTER 5 Std., Asbest aus den kopierten Einstellungen zugeordnet). sw.js Cache v61.

## Neu in 1.61.0 · 02.12.2026 – Übung „Lernen durch Machen“ (Spektron-Tour, PR A)

- **„Übung: ein Brandschaden zum Üben“** unter „⋯ Büro & Apps“ (Abschnitt „Lernen“, `#btnUebung`) und klein auf „Heute für dich“ (`[data-uebung]`). Rückfrage *„Übungsordner anlegen und dorthin wechseln? Deine echten Projekte siehst du erst wieder nach ‚Übung beenden‘.“* (Knopf „Anlegen und wechseln“); ohne „Ich bin …“ danach „Wer bist du?“ (Knopf „Weiter“). Gibt es schon eine Runde, setzt derselbe Eintrag sie fort (Rückfrage „Deine Übung „…“ ist noch da. Dorthin wechseln? …“, Knopf „Wechseln“) – nichts wird neu angelegt.
- **Ort:** nur unterhalb des freigegebenen Archivordners, ohne Ordnerauswahl: `<Archiv>/_Spektron-Uebung/Übung <Kürzel>/26.99NN ÜBUNG Musterstraße Musterstadt <Kürzel>/`. Im echten Archiv entsteht nur der Ordner `_Spektron-Uebung` (kein Projektnummer-Schema → zählt in Liste, Fortschritt, Durchlaufzeiten, Auslastung, BüroKit, Datenarchiv nicht mit); die Zeile „Andere Ordner …“ nennt ihn nicht.
- **Inhalt einer Runde:** Kopien `_Spektron-Mitarbeiter.json`, `_Spektron-Skalen.json`, `_Spektron-BerichtKit.json` (frisch je Runde; fehlt eine, wird sie weggelassen; *nicht* kopiert: Unterschriften, BelegKit-Einstellungen, `_TeamKit`, `_LagerKit`, `_LexiKit`); die sieben Unterordner; `_Spektron/BITTE NICHT ANFASSEN.txt` und `_Spektron/_Projekt.json` über den vorhandenen Weg (`SO.ort` + `patchPJ`) mit allen Pflichtangaben, „ÜBUNG“ in Objekt, Auftraggeber, Versicherer, VN, Schaden-Nr. `ÜBUNG-00NN` und **`uebung: true`**; Daten relativ zu heute (Schaden −8, Auftrag −7, Ortstermin −5 Tage); Sachverständiger aus „Ich bin …“. LabelKit-Datei `_Spektron/LabelKit/26.99NN_Daten.json` aus `uebung-labelkit-vorlage.json` (von LabelKit 5.6.4 selbst geschrieben, erfundene Daten; ersetzt werden nur Projektnummer, Datum und `gespeichertAm`): P1–P3 PAK, Asbest „EG Küche Brandraum Wand A“ / Fliesenkleber (Putze / Spachtelmassen, fest gebunden, brandbeaufschlagt), drei Brandgeruch-Zeilen (Küche/Flur/Wohnzimmer, bewertet, aufgedeckt); Probennummern nicht fest. Acht Fotos `Fotos/IMG_<JJJJMMTT>_1000.jpg …` (Canvas, 1600 × 1200, „ÜBUNG“ + Motiv) und `Pläne/Grundriss EG ÜBUNG.svg`.
- **Umschalten:** echter Griff unter dem neuen Schlüssel `archiv-echt` in `mosaik-suite`/`kv`, `archiv` zeigt auf `…/Übung <Kürzel>`; alle Apps folgen ohne eigene Änderung. Danach öffnet sich das Handbuch `../aidkit/#uebung` im Fenster „aidkit“.
- **Band** (`#uebungBand`, nur solange der Griff im Übungsordner liegt – erkannt über `archiv-echt.resolve(aktuell)`, ohne `archiv-echt` nur vermutet über den Ordnernamen „Übung …“ mit einer Runde darin): *„ÜBUNG – du arbeitest im Übungsordner · Übung zurücksetzen · Übung beenden“*. Ohne Übung gibt es kein Band.
- **„Übung beenden“** (ohne Rückfrage, löscht nichts): `archiv` ← `archiv-echt`, `archiv-echt` weg, Übungsnamen aus `zuletzt` gestrichen (Format bleibt). Wer während der Übung „Archivordner wählen …“ nutzt, beendet sie ebenso. Ein zweites Projektzentrale-Fenster folgt beim Zurückkommen (nur wenn eine Übung im Spiel ist).
- **„Übung zurücksetzen“** (Rückfrage nennt Ordner, was gelöscht wird, was bleibt und die neue Nummer): löscht **nur** Ordner, die (1) direkt in `_Spektron-Uebung/Übung <eigenes Kürzel>/` liegen, (2) `26.99NN ÜBUNG …` heißen und (3) `_Spektron/_Projekt.json` mit `uebung: true` haben (`Uebung.loeschbar`). Danach eine neue Runde mit der nächsten Nummer (höchste je vergebene + 1, Zähler je Kürzel im Browser `spektron-uebung-zaehler:<kürzel>`) – so bieten PlanKit und BerichtKit keine alten Browser-Stände an. Fremde Browser-Speicher werden nicht angefasst.
- Scheitert das Anlegen, bleibt die halb angelegte Runde liegen (Meldung mit Ort). Das Kennzeichen `uebung: true` wird als Erstes geschrieben – dann räumt „Übung zurücksetzen“ sie auf; scheitert schon das, sagt die Meldung, dass der Ordner liegen bleibt (stört nicht, nächste Runde bekommt eine neue Nummer).
- Sicherungen (Review): vor jedem Schreiben und Löschen wird geprüft, dass der Ordner genau `_Spektron-Uebung/Übung <Kürzel>` im echten Archiv ist (`resolve`); Zurücksetzen hält den Ordner beim Klick fest, prüft nach der Rückfrage erneut, legt erst die neue Runde an und löscht dann; braucht „Ich bin …“ = Kürzel des Übungsordners und Lesezugriff auf das echte Archiv (fragt nach einem Browserneustart einmal). Das Nachziehen eines zweiten Fensters wartet, solange ein Dialog offen ist oder eine Übungsaktion läuft. „Zugriff erlauben“ nach einem Browserneustart sagt dazu, dass es der Übungsordner ist. Hand-Wahl eines Archivordners räumt auch `zuletzt` auf.
- Neu: `uebung.js` (reine Rechnung, Browser + Node), `uebung-labelkit-vorlage.json`; Tests `tests/uebung.cjs` (Node: Runde, Projektdaten, Vorlage, Löschregel mit 13 Gegenfällen, Erkennung) und `tests/uebung-browser.cjs` (ohne Übung wie 1.60.0 aus der Git-Historie; anlegen, echtes LabelKit daneben, beenden, fortsetzen, zurücksetzen, zweites Fenster, Hand-Wahl; echtes Archiv byte-gleich bis auf `_Spektron-Uebung`). sw.js Cache v60. Unverändert: `spektron-ordner.js`, `project-store.js`, `buero-aufgaben.js`, `stufen.js`, `mitteilungen.js`, `durchlauf.js`, `PJ_FIELDS`/`PJ_PFLICHT`, Dateinamen, Ordner.

## Neu in 1.60.0 · 30.11.2026 – Bericht gegenlesen mit LektorKit

- **„Vorher gegenlesen (LektorKit) ↗“** unter der Word-Datei in „Gutachten ans Büro übergeben“ (`[data-ab-lektor]`, `LEKTORKIT_URL = '../lektorkit/'`, Fenster `lektorkit`): sichtbar, sobald eine `.docx` aus „Mitteilungen“ gewählt ist (nicht bei „– bitte die Mitteilung wählen –“ oder „keine“); Link `../lektorkit/#projekt=<Ordnername>&datei=Mitteilungen/<Datei>` folgt der Auswahl. Klick: Archivordner in `mosaik-suite` merken, dann `projektNavigation` (auch bei schon offenem Fenster). Bei mehreren Mitteilungen gilt die Word-Datei der gewählten Mitteilung.
- **„Bericht gegenlesen (LektorKit)“** unter „Mehr zum Projekt …“ (`#lektorProjekt`, `data-aktion="lektorkit"` → `openApp`): öffnet das Projekt in LektorKit, der Bericht wird dort gewählt.
- LektorKit liest nur (ab 1.0.5 auch beim zweiten Öffnen im selben Fenster). Tests: `uebergabe-browser.cjs` (Link je Auswahl, ohne Wahl weg, Klick → Fenster), `anlage-browser.cjs` (neuer Knopf). sw.js Cache v59.

## Neu in 1.59.1 · 30.11.2026 – Korrekturen aus dem Durchklicken

- „Gutachten ans Büro übergeben“: Ohne Anlagen-Dateien stand bei „Anlagen“ dauerhaft „Wird gelesen …“ – jetzt der Hinweis „Keine Dateien in …“.
- Die Meldung „Kein Arbeitszettel … Die Projektdaten fehlen noch“ verschwindet, sobald alle Pflichtangaben von Hand eingetragen sind.
- „Spektron-Ordner einrichten“: Knopf „Jetzt umziehen (n Einträge)“ nennt dieselbe Zahl wie die Vorschau. „Projektfassungen prüfen“: Hinweis beim Darüberfahren (Zahl wächst mit jedem Speichern, kein Fehler) – `project-store.js` unverändert.
- Kurzanleitung: Beschriftung von „Laborergebnisse“ im Ablaufbild überlappt nicht mehr. Version 1.59.1, `sw.js` v58.

## Neu in 1.59.0 · 29.11.2026 – Rechnung „später“ (BüroKit 1.12.0)

Plan `claude/buerokit-rechnung-spaeter-plan.md` (3.3; B1, B10), Spektron-Projekt. Zusammen mit BüroKit 1.12.0 (gleichnamiger Zweig `rechnung-spaeter`).
- **`buero-aufgaben.js`** byte-gleich aus BüroKit 1.12.0: Rechnungs-Haken „nein“ mit `spaeter: true` (kommt mit der nächsten Mitteilung), Rechnungs-Haken mit `mit` (mit der Rechnung einer anderen Übergabe abgehakt); `zustand()` liefert `rechnungSpaeter`. Kein neues Format, keine neue Haken-Art.
- **`bueroFakten`:** `rechnungOffen` zählt Später-Aufgaben nicht mehr; neu `rechnungSpaeter` (Tag der neuesten Vormerkung) und `rechnungSpaeterVon` – nur, wenn es eine gibt.
- **`stufen.js` Stufe Abrechnung:** versandt + `rechnungSpaeter` → wartet, „Rechnung später – kommt mit der nächsten Mitteilung (vorgemerkt TT.MM., Kürzel)“, Aktion BüroKit – geprüft nach „Rechnung beim Büro“ und **vor** „Abgerechnet“. Damit: Liste „Versandt · Rechnung beim Büro“, Projekt nicht „fertig“. Ohne das Feld byte-gleiches Ergebnis (Test gegen gespeichertes Ergebnis von 1.58.0).
- **Büro-Karte:** „Gutachten versandt … · Rechnung später (kommt mit der nächsten Mitteilung), vorgemerkt … (Kürzel)“; mit der späteren Rechnung abgehakt: „abgerechnet … mit der 2. Mitteilung“.
- Unverändert: `mitteilungen.js`, `durchlauf.js`, `project-store.js`, `ortstermine.js`, `anlagen.js`, `_Projekt.json`. Mitteilungs-Ebene rechnet je Mitteilung über `bueroFakten` – automatisch richtig.
- Tests: `tests/stufen.cjs` (später vor „Abgerechnet“, ohne Feld wie 1.58.0), neu `tests/rechnung-spaeter-browser.cjs` (Kachel, Büro-Karte, nicht „fertig“; Projekt ohne „später“ unverändert). Version 1.59.0, `sw.js` v57.

## Neu in 1.58.0 · 29.11.2026 – Rückstellproben beim Labor (LagerKit 0.3.0)

- Die Zeile „Rückstellproben im Lager: …“ (gelesen aus `_LagerKit/Index.json`) kennt das neue Feld `labor` je Probe (LagerKit 0.3.0 „Ans Labor geben“): Proben, die ganz ans Labor gegeben und in LabelKit übernommen sind (`labor.imRegal === false`), zählen nicht als „im Lager“ und nicht als fällig – angehängt „· 1 beim Labor“. Proben, die noch ans Labor sollen oder als Rest auf den Bericht warten (`labor.haelt`), bleiben im Lager, zählen aber nie als fällig. Ohne `labor` im Index genau wie 1.57.0.
- Plan: Projekt-Doc `claude/lagerkit-0.3.0-plan.md` (PR C). Test: `tests/anlage-browser.cjs`. Version 1.58.0, `sw.js` v56.

## Neu in 1.57.0 · 28.11.2026 – Wahl je Mitteilung als gemeinsame Bausteine (BerichtKit Stufe 4, PR A)

Plan `claude/berichtkit-ortstermine-plan.md` (4.1, 4.4; B9, B10), Spektron-Projekt. Zusammen mit BerichtKit 1.28.0 (gleichnamiger Zweig `bericht-je-mitteilung`); `mitteilungen.js` und `laborauftraege.js` liegen dort byte-gleich.
- **`mitteilungen.js`:** die Wahl je Mitteilung als reine Funktionen herausgelöst und exportiert – `pruefberichteFuer` (Prüfberichte je Auftrag samt Grund bei „Auftrag unbekannt“), `bilddokuJeMitteilung` (Bilddoku je Termin, mit `{ fund: true }` zusätzlich der Fund aus `anlagen.js` für BerichtKits Haken), `planJeMitteilung` (Plan bzw. mit `{ art: 'ergebniskarte' }` Ergebniskarte je Tag, vorher `planJeTermin`), `wordJeMitteilung` (Anlage Probenahme je Tag über das neue `wordFinden(…, wahl)`). `anlagenListen` ruft genau diese Funktionen; die Anlage Probenahme schlägt die Projektzentrale wie bisher nicht vor (in BerichtKit optional). Ergebnis für alle gespeicherten Fälle byte-gleich wie 1.56.0 (Test gegen `fixtures/mitteilungen-1.54.0.json`, `-1.55.0.json` und neu `-1.56.0.json`, 48 Fälle mit PlanKit-2.7.0-Namen und FotoKit-Bilddokus je Termin).
- **B10:** Deckt eine Mitteilung alle Tage des Projekts ab (mindestens zwei), zuerst die Bilddoku „alle Termine“ (`bilddokus.alle`), sonst je Termin; schon mit einer anderen Mitteilung übergeben → je Termin. Anlage Probenahme ebenso nach dem Termin-Teil im Namen (`Termin-TT-MM-JJJJ`, `alle-Termine`); ohne Teil = Termin 1, solange keine mit dem Teil von Termin 1 da ist. Kachel „Fotos“ zählt eine Zeile über mehrere Termine für jeden davon.
- **`anlagen.js`** byte-gleich aus BerichtKit 1.28.0 (`wordFinden(…, wahl)`, `wordTermin`, `zusammenlegen`, `erkennen` mit `wahl`; ohne `wahl` wie 1.27.0).
- **Für BerichtKit (Review, Codex #97):** `planJeMitteilung`/`wordJeMitteilung` mit `o.immer` auch ohne Datei mit Termin im Namen je Tag (ohne Zusatz = Termin 1, sonst „fehlt“); Bilddoku nach dem Datum im Namen erkennt einen fehlenden Teil; die vermerkte Bilddoku prüft Fotos und Deckblatt, wenn sie übergeben werden (`e.bilder`, `e.projekt`); `zusammenlegen` meldet abweichende Anlagen-Nummern. Die Projektzentrale selbst rechnet ohne diese Angaben wie 1.56.0.
- Unverändert: `project-store.js`, `buero-aufgaben.js`, `ortstermine.js`, `laborauftraege.js`, `word-wahl.js`, `durchlauf.js`, `spektron-ordner.js`, `stufen.js`, Format von `_Projekt.json`, feste Listen übergebener Mitteilungen, Zweig „aus BerichtKit“ (P9), `mtLink`.
- Tests: `tests/mitteilungen.cjs` (neue Funktionen, B10, byte-gleich wie 1.54/1.55/1.56). Version 1.57.0, `sw.js` v55.

## Neu in 1.56.0 · 28.11.2026 – Probenplan je Mitteilung nach Termin (PlanKit-Ortstermine, PR B)

Plan `claude/plankit-ortstermine-plan.md` (F7, Abschnitt 4 PR B, T5, T6, T10, T13), Spektron-Projekt. Vorbereitung für PlanKit 2.7.0; zusammen mit BerichtKit 1.27.0 (gleichnamiger Zweig `plan-termin-namen`).
- **`anlagen.js`** byte-gleich aus BerichtKit 1.27.0: Namensregel `Probenplan <Ordner>[ - <Plan>][ - Termin TT.MM.JJJJ | - alle Termine][ - Ergebniskarte][ (k)].pdf` (`planName`), neuer optionaler Parameter `{ termin, ersterTermin }` für `planFinden`.
- **`mitteilungen.js`** (`planJeTermin`, nur im Zweig „eigener Vorschlag“ von `anlagenListen`): nur wenn die Mitteilung einen Eintrag mit Terminen hat und im Projekt mindestens eine Plan-PDF mit Termin-Zusatz liegt. Tage = verschiedene gültige Daten ihrer Termine (T13). Alle Tage des Projekts (mindestens zwei) → zuerst „alle Termine“, sonst je Tag. Gefunden → „aus Termin 20.08. (Nachbeprobung)“, nicht gefunden → gelb „Plan für 20.08. fehlt“, entfernter Termin → gelb „Termin t3 gibt es nicht mehr“. Feste Listen, BerichtKit-Zeilen und Zeilen von Hand wie bisher. Kachel „Plan“ gelb bei „fehlt“. Mehrere Plan-Zeilen (je Tag) sind eine Anlage.
- Unverändert: `project-store.js`, `buero-aufgaben.js`, `ortstermine.js`, `laborauftraege.js`, `word-wahl.js`, `durchlauf.js`, `spektron-ordner.js`, `stufen.js`, Format von `_Projekt.json`, Prüfbericht- und Bilddoku-Vorschlag, feste Listen. Ein Projekt ohne Termin-PDFs: Anlagen-Listen genau wie 1.55.0 (Test gegen gespeichertes Ergebnis, 42 Fälle).
- Tests: `tests/mitteilungen.cjs` (Plan je Termin, fehlt, T13, „alle Termine“, entfernter Termin, übergeben, Angebot, ohne Termin-PDFs wie 1.55.0), `tests/mitteilungen-browser.cjs` Teil 10.

## Neu in 1.55.0 · 27.11.2026 – Laboraufträge je Mitteilung (Plan 4, Entscheidungen P1–P9)

Plan `claude/projektzentrale-auftraege-plan.md` (Abschnitte 1, 4, 6, 7), Spektron-Projekt. Liest LabelKit 5.5.0 (Nachauftrag) und ResultKit 2.7.0 (Kennung je Probe in `_Ergebnisse.json`); keine andere App geändert.
- **`laborauftraege.js`** (neu, nur rechnen, Node-testbar, eigene Datei für BerichtKit Stufe 4): LabelKits Regel aus Block „NACHAUFTRAG (5.5.0)“ nachgerechnet (Merkmal `a<n>` gilt nur mit fester Nummer und Nummer in der Liste des Auftrags; fehlt die Liste, aus den Merkmalen neu aufgebaut) → Aufträge `{id, nr, am, von, proben, probenahme}`, Kennung je Probe, neue Proben, „neu aufgebaut“. Vergleichstest `tests/laborauftraege-labelkit.cjs` gegen die echten LabelKit-Funktionen – die CI holt LabelKit daneben (`LABELKIT_PFLICHT`). Die Projektzentrale vergibt und ändert nie eine Kennung.
- **Lesen:** kein neues Lesen von Dateien. Die LabelKit-Datei, die für Berichtsart und Anlage ohnehin gelesen wird, bleibt je Projekt im Speicher; aus `_Ergebnisse.json` bleiben zusätzlich Kennung je Label, je Bericht `sources.pdf` und Labels, `offen[]`, `dateien[]` (`Mitteilungen.ergebnisAuszug`). Vor der Rückfrage wird die LabelKit-Datei frisch gelesen; vor der Übergabe (Entscheidung im Bau 13 von 1.54) beide Quellen.
- **Datenformat: kein neues Feld.** `weitereMitteilungen[].auftraege` wird gefüllt (`["a2"]`). Lesart (Kommentar in `mitteilungen.js`): ohne Kennung in LabelKit wird `auftraege` weder gezeigt noch ausgewertet; sonst heißt „leer oder fehlt“ „kein Auftrag zugeordnet“; übergebene Mitteilungen haben zusätzlich die Aufträge ihrer festen Prüfberichte (gerechnet, nicht gespeichert); ein Auftrag darf in mehreren Mitteilungen stehen; eine unbekannte Kennung bleibt und wird gelb.
- **Rückfrage (P1, P2):** zweite Tabelle „Laborauftrag“ unter „Ortstermin“ im selben Dialog, ein Patch mit Terminen und Zähler. Vorwahl nach dem Datum des Auftrags (nach dem Ende der älteren Mitteilung → die neuere; ohne Ende: spätester Termin am oder vor dem Auftragsdatum), nie nach dem Probenahmedatum; darunter je Auftrag ein Satz zur Quelle. Übergebene Mitteilungen angehakt und gesperrt „aus der Übergabe“.
- **Gelbe Zeile (P3):** „Gehört zu keiner Mitteilung: Termin 3 (05.09.) · Auftrag 3 (07.09.) – zuordnen …“ in der Mitteilungs-Zeile und unter der Liste der Ortstermine; nichts springt auf, geschrieben wird erst mit „Übernehmen“. Gilt auch für Bestand mit leerem `auftraege`. Das Angebot „2. Mitteilung beginnen …“ zählt einen Auftrag nach der Grenze als „Neu“.
- **Prüfbericht-Vorschlag (P5, P6):** nur im Zweig „eigener Vorschlag“: PDF → Bericht in `_Ergebnisse.json` nur über den genauen Dateinamen (NFC, klein) → Aufträge seiner Proben – nur bei passendem Stand der Übernahme und gleichen Kennungen wie aus LabelKit gerechnet. Sonst wie bisher „noch in keiner Mitteilung“ mit dem Grund (veraltet · nicht übernommen · ersetzt · Kopie „ (2)“ · mehrdeutig · Probe ohne Kennung · Kennungen passen nicht). Nie geraten.
- **BerichtKit-Zeilen (P9):** gehört ein Prüfbericht laut Auftrag zur anderen Mitteilung, wird die Zeile gelb („laut Laborauftrag 2 zur 2. Mitteilung – in BerichtKit abwählen oder hier entfernen“) – nie still entfernt.
- **Kacheln (P7):** „Proben“ und „Labor“ je Mitteilung („8 Proben · Auftrag 2 vom 22.08.“, „Auftrag 2: 5 von 8 mit Ergebnis · 3 offen · 1 Prüfbericht in der Liste“) – nur bei mehreren Mitteilungen und Kennungen. `stufen.js`: `JE_KACHELN` um `proben`; ohne `je.proben` unverändert. ✓, Zustand, „Jetzt dran“ und Berichtsart bleiben Projektfakt.
- Unverändert: `project-store.js`, `buero-aufgaben.js`, `ortstermine.js`, `anlagen.js`, `word-wahl.js`, `durchlauf.js`, `spektron-ordner.js`, `PJ_FIELDS`/`PJ_PFLICHT`, `Stufen.berechnen`, `Stufen.berichtsart`, feste Listen, Übergabe in Nummernfolge, `#anl`, `#vtBox`, `projektLink`, Dateinamen, Ordner, Format von `_Projekt.json`. Keine Versionssperre (P8). Ein Projekt mit einer Mitteilung bzw. einem Laborauftrag sieht aus wie bisher.
- Tests: neu `tests/laborauftraege-labelkit.cjs`; `tests/mitteilungen.cjs` (Fälle A–H, Vorwahl in drei Lagen, frei, P9, Kacheltexte, ohne Lage byte-gleich mit 1.54.0 – gespeichertes Ergebnis), `tests/stufen.cjs`, `tests/mitteilungen-browser.cjs` erweitert. Vorlagen in `tests/fixtures`: LabelKit-Dateien von LabelKit 5.5.0 (im Browser geschrieben), `_Ergebnisse.json` von ResultKit 2.7.0 (echte Module, erfundene Prüfberichte). sw.js Cache v53.

## Neu in 1.54.0 · 27.11.2026 – Mitteilungen als Ebene, Stufe A (Plan 4, Entscheidungen 1–12)

Plan `claude/projektzentrale-mitteilungen-plan.md` (Abschnitte 3, 4, 7) und `claude/spektron-mitteilungen-ebene-plan.md` (M1–M18), Spektron-Projekt.
- **`mitteilungen.js`** (neu, nur rechnen, Node-testbar): Liste der Mitteilungen aus Einträgen, Word-Dateinamen („n. Mitteilung ….docx“) und Büroaufgaben mit Zustand *in Arbeit · Entwurf · beim Büro · versandt am* (gerechnet, nie gespeichert; Büroaufgabe ↔ Mitteilung über die Nummer im Word-Pfad, Entscheidung 3); Kennung und `mitteilungZaehler` nach O13 (nie neu vergeben, sinkt nie, bleibt ohne Liste); Nummer = höchste aus Dateinamen und Einträgen + 1 (Entscheidung 6); Grenze (Übergabe → frühere Versandangaben → Dateizeit) und Vorwahl der Termine beim Anlegen (Abschnitt 3); Anlagen-Liste je Mitteilung (Vorschlag aus BerichtKit `berichte[].anlagenListe` zur Word-Datei, sonst aus dem Bezug: Bilddoku je Termin aus FotoKit `bilddokus[t]`, Prüfberichte und Plan „noch in keiner Mitteilung“; von Hand `anlagenDazu`/`anlagenWeg`; fest = Liste der Büroaufgabe); Nummern über `anlagen.js`.
- **`anlagen.js`** byte-gleich aus BerichtKit (Entscheidung 8), Vergleichstest `tests/anlagen-gleich.cjs` – die CI holt BerichtKit daneben.
- **`stufen.js`:** `kacheln(f, r, je)` – optionales drittes Argument ersetzt nur Text und gelbe Lücke der Kacheln Fotos, Labor, Plan, Bericht; das ✓ und der Zustand bleiben. Ohne `je` byte-gleich mit 1.53.1 (Test gegen das gespeicherte Ergebnis). `Stufen.berechnen` unverändert.
- **`_Projekt.json`:** `weitereMitteilungen: [{ id, nr, termine, auftraege: [], anlass?, angelegt, von, anlagenDazu?, anlagenWeg? }]` und `mitteilungZaehler` – nur ab der zweiten Mitteilung, immer im selben Patch, über `S.pjDirty → flushPJ → patchPJ` mit `otStand()` (gespeichert + unterwegs + offen). Beim Anlegen der 2. wird der Bezug beider aufgeschrieben (Entscheidung 1, 2). `auftraege` bleibt leer (Entscheidung 4). Ein Projekt mit einer Mitteilung bekommt kein Feld; die Datei bleibt nach dem Öffnen byte-gleich.
- **Oberfläche** (nur bei mehr als einer Mitteilung): Zeile `#mtZeile` zwischen `#azMeldung` und `#jetzt` – ein Reiter je Mitteilung mit Zustand, „+“, darunter „Bezug … · ändern / zuordnen …“, „Mitteilung entfernen“ (nur ohne Word-Datei und nie übergeben, Entscheidung 11). Wahl je Projekt im Browser (Entscheidung 10), Vorwahl: neueste nicht versandte. „Jetzt dran“ und Kacheltexte gelten für die gewählte Mitteilung (Fakten `mitteilung`, `buero`, `uebergabe`, `versand` aus ihr). Die Büro-Karte ist die Karte der Mitteilung: Anlagen-Liste (Nr · Art · Datei · Herkunft · „ändern …“ · „entfernen“, „+ Datei zuordnen“, „auch in der 1. Mitteilung“, Fehlendes gelb, Vergleich mit dem Bericht) statt der Vorhak-Liste; Word-Datei nur die der Mitteilung; versandte/übergebene nur zum Ansehen aus der Büroaufgabe.
- **Anlegen:** „+“ in der Zeile, „Mehr zum Projekt …“ › „Weitere Mitteilung beginnen …“ und – nur bei einer übergebenen Mitteilung mit Neuem danach – ein Angebot in „Jetzt dran“. Eine Rückfrage mit Haken je Ortstermin und Mitteilung. Bestand (≥ 2 Dateinamen ohne Eintrag, Entscheidung 12): Zeile aus den Dateinamen, geschrieben wird erst beim Zuordnen. Widerspruch (anderes Fenster) → nichts überschrieben, neu gelesen, Hinweis.
- **Übergabe:** Anlagen in Nummernfolge wie im Bericht – auch bei einer Mitteilung (Entscheidung 7; Oberfläche dort unverändert). Bei mehreren Mitteilungen nur mit Word-Datei.
- **Termin entfernen:** Rückfrage nennt die Mitteilung; ein Termin in einer übergebenen Mitteilung ist nicht entfernbar (O12-Ergänzung).
- **Link:** `&mitteilung=<Kennung>` in allen Links in die Apps, nur bei gezeigter Zeile; `sprungLesen` liest es. Projekte „Vor Spektron“ bleiben wie bisher.
- Tests: neu `tests/mitteilungen.cjs`, `tests/anlagen-gleich.cjs`, `tests/mitteilungen-browser.cjs` (Testprojekt `26.0999 Teststadt Ka`, zwei Fenster, angehaltenes Schreiben, eine Mitteilung byte-gleich, FotoKit daneben), `tests/stufen.cjs` erweitert. Angepasst: `uebergabe-browser.cjs` (Projekte mit zwei Mitteilungen zeigen jetzt die Zeile), `anlage-browser.cjs` (neuer Knopf). sw.js Cache v52.

## Neu in 1.53.1 · 26.11.2026 – Ortstermine: drei Befunde aus dem Codex-Review zu #92

- **Speichern läuft noch (P1):** `flushPJ` leert `S.pjDirty`, bevor geschrieben ist. Neu `S.pjUnterwegs` (Patches, die gerade geschrieben werden, je Projekt); `otStand()` = gespeicherter Stand + unterwegs + `S.pjDirty`. Damit bauen Anlegen, Ändern, Entfernen und der Zähler (`ortsterminZaehler`) immer auf dem Patch auf, der gerade geschrieben wird – vorher konnte eine zweite Änderung die Liste aus dem alten Stand bauen (Termin weg, Kennung doppelt, entfernter Termin wieder da). Jede Änderung der Liste schreibt den Zähler mit (`otListeSetzen`). Scheitert ein Schreiben, kommt ein Feld nur zurück in die offenen Eingaben, wenn weder eine offene Eingabe noch ein späterer Patch unterwegs es enthält („neuere Eingaben gewinnen“ – für die Liste je Termin, weil jede neuere Liste auf der älteren aufbaut). Gilt für alle Felder; bisher konnte ein gescheiterter Patch einen späteren überschreiben.
- **Entwurf je Projekt (P2):** `S.otEntwuerfe` (Map nach Projekt) statt eines Entwurfs; nur ein Entwurf desselben Projekts sperrt „+ Weiterer Ortstermin“. Beim Projektwechsel bleibt er beim alten Projekt – wie dort offene Eingaben, die der Wechsel nicht verwirft (ein Entwurf ohne Datum lässt sich nicht speichern).
- **Übergabe (P2):** Nach dem Speichern von `weitereOrtstermine` wird die Übergabe neu gezeichnet; ändert sich die Vorauswahl bei offenem Formular, steht darüber „Vorauswahl geändert: weiterer Ortstermin …“ (bzw. „nur noch ein Ortstermin …“), von Hand gesetzte Haken bleiben. Abgesendet werden genau die beim Klick angehakten Zeilen (nicht neu gerechnet).
- Tests in `tests/ortstermine-browser.cjs` (Schreiben künstlich verzögert bzw. einmal scheiternd; Entwurf in A, Wechsel zu B; Übergabe offen, Termin speichern, absenden). Jeder Teil ist ohne seine Korrektur rot. sw.js Cache v51.

## Neu in 1.53.0 · 26.11.2026 – Mehrere Ortstermine in einem Projekt (FotoKit-Ortstermine, Plan 4.1)

Plan `claude/fotokit-ortstermine-plan.md` Abschnitt 4.1, Entscheidungen O1, O9, O12 (`claude/fotokit-ortstermine-entscheidungen.md`, Spektron-Projekt).
- **`_Projekt.json`** (`format`/`version` unverändert): `ortstermin` bleibt allein Termin 1 – Feld, Pflichtangabe, Arbeitszettel (`azFelder`), `durchlauf.js` und alle Apps lesen es wie bisher. Neu nur, wenn es einen zweiten Termin gibt: `weitereOrtstermine: [{ id: "t2", datum, bezeichnung, wer }, …]`, optional `ortsterminBezeichnung`, `ortsterminWer` (Termin 1 = `t1`). Ein Projekt mit einem Termin bekommt kein neues Feld; wird der letzte weitere Termin entfernt, verschwindet `weitereOrtstermine` wieder.
- **Kennungen** (`ortstermine.js`, nur rechnen; Basti 26.11.2026: strikt „nie neu vergeben“): neues optionales Feld `ortsterminZaehler` (Zahl) = höchste je vergebene Termin-Nummer; nächste Kennung = Zähler + 1. Der Zähler wird im selben Patch wie `weitereOrtstermine` geschrieben (Widerspruchsprüfung für beide), sinkt nie und bleibt, wenn der letzte weitere Termin entfernt wird. Fehlt er (erster weiterer Termin, Bestand), wird aus allem gerechnet, was irgendwo steht (`weitereOrtstermine`, FotoKits `bilddokus`, `dokuGeaendertJe`, `ordnerTermine`, `bilder[].termin`, künftig `weitereMitteilungen[].termine`), und der Zähler dabei angelegt (auch beim Entfernen). Nur ohne Zähler braucht das Anlegen FotoKits Datei – ist sie dann nicht lesbar, wird kein Termin angelegt. Ein Projekt ohne zweiten Termin bekommt das Feld nie. Dieselbe Regel gilt für FotoKit 2.7.0 und später für `weitereMitteilungen`.
- **Oberfläche** (Karte „Schaden und Termine“): als ganze Zeile unter „Ortstermin · Sachverständiger“ der Link „+ Weiterer Ortstermin“ (`#otBlock`). Ab zwei Terminen je Zeile Datum · Bezeichnung (`<datalist>` Erstbegehung · Nachbeprobung · Freimessung) · Wer war da · „Entfernen“; Termin 1 zeigt das Datum aus „Ortstermin“ und bekommt Bezeichnung und „Wer war da“. Ein neuer Termin ist ein Entwurf, bis sein Datum eingetragen ist – erst dann wird gespeichert. Gespeichert wird wie jedes Feld (`S.pjDirty` → `flushPJ` → `patchPJ`); die Liste ist ein Feld, also meldet `ProjectStore.update` einen Widerspruch, wenn ein anderes Fenster sie inzwischen geändert hat, und überschreibt nichts. `flushPJ` trimmt nur noch Texte (die Liste je Eintrag über `Ortstermine.bereinigt`).
- **Entfernen** (O12) mit Rückfrage: nennt die Foto-Ordner und Fotos, die FotoKit diesem Termin zugeordnet hat (werden dort wieder gelb), und eine unter `bilddokus[<Kennung>]` gemerkte Bilddoku (bleibt liegen und gemerkt). FotoKits Datei wird nur gelesen. Die Sperre für Termine in versandten Mitteilungen kommt mit der Mitteilungen-Ebene.
- **Kopf:** „Ortstermine 12.08. · 20.08.2026“ (nach Datum, ohne leere; ein Termin wie bisher „Ortstermin 12.08.2026“).
- **Bestand „n Bilder“** zählt Bilder in Unterordnern von `Fotos/` mit (eine Ebene, ohne Ordner mit „_“ oder „.“ vorn).
- **Übergabe:** Gibt es `weitereOrtstermine`, sind PDFs in `Fotos/` nur noch vorgehakt, wenn BerichtKit sie zur gewählten Word-Datei in `berichte[].anlagen` nennt (Zusatz „Anlage laut BerichtKit“) – nicht mehr nach Ordner oder Namen „Bilddoku…“.
- Geprüft (nachgestellt, nicht im Repo): FotoKit 2.6.0 speichert das Deckblatt und lässt `weitereOrtstermine`, `ortsterminBezeichnung`, `ortsterminWer` stehen; LabelKit 5.4.0 schreibt `_Projekt.json` nie (Datei nach Öffnen und zweimal Speichern byte-gleich).
- Tests: neu `tests/ortstermine.cjs` (Node) und `tests/ortstermine-browser.cjs`. sw.js Cache v50 (mit `ortstermine.js`).

## Neu in 1.51.6 · 21.11.2026 – „Neu einlesen“ während die Durchlaufzeiten gelesen werden (Audit Lauf 5)

Gleiches Muster wie 1.51.5, im Dialog „Durchlaufzeiten“.
- Die Durchlaufzeiten lesen alle Projekte im Hintergrund weiter, auch wenn der Dialog schon zu ist. Verwarf „Neu einlesen“ (oder der Umzug) in der Zeit die Auswertung (`S.dl = null`) und scheiterte danach das Lesen eines Projekts (z. B. Datei gesperrt), warf die Projektzentrale „Cannot read properties of null (reading 'werte')“. Jetzt merkt sich jeder Leser die Auswertung, für die er liest; ist sie verworfen, trägt er nichts mehr ein – auch nicht in eine neu begonnene. Für Nutzer nur ein Fehler im Hintergrund.
- Ein erfolgreiches Lesen warf vorher nicht (die alte Auswertung war beim Aufruf schon festgelegt), schrieb aber in die verworfene – ohne Wirkung.
- **Test:** `tests/durchlauf-neu-browser.cjs` erzwingt die Reihenfolge mit denselben zwei Sperren wie `meilensteine-browser.cjs`, das Lesen scheitert mit „Datei gesperrt“ – auf 1.51.5 rot, mit dem Fix grün.

## Neu in 1.51.5 · 21.11.2026 – „Neu einlesen“ während der Projektstand gelesen wird (Audit Lauf 5)

Gefunden von der Spektron-Kette in ResultKit (resultkit#40, 1 von 5 Läufen rot).
- `meilensteineLaden` wartet auf `dlLesen`. Setzte „Neu einlesen“ (oder der Spektron-Umzug) in der Zeit `S.ms = null`, warf das zurückkommende Lesen „Cannot read properties of null (reading 'set')“. Jetzt wird ein Ergebnis zum verworfenen Stand nicht mehr eingetragen; das Neu-Einlesen liest den Stand selbst. Für Nutzer nur ein Fehler im Hintergrund, sonst keine Wirkung.
- **Test:** `tests/meilensteine-browser.cjs` erzwingt die Reihenfolge mit zwei Sperren im Browser-Dateisystem (Lesen der BelegKit-Datei, Lesen der Mitarbeiterliste) – auf 1.51.4 fünfmal von fünf rot, mit dem Fix grün.

## Neu in 1.51.4 · 21.11.2026 – Fokus in der Projektliste (Audit Lauf 5)

Plan `claude/spektron-audit-2026-11-5-gesamt-plan.md` (Spektron-Projekt), PR 3; braucht TeamKit 0.5.2 (teamkit#2, gemergt).
- **E5:** `renderList` merkt sich, was in der Liste den Fokus hatte (Projekt über `data-name`, sonst `id` wie `vorToggle`/`heuteLink`), und setzt ihn nach dem Neuzeichnen wieder. Der Hintergrund-Scan zeichnet die Liste 300 ms nach einem Gruppenwechsel neu (`updateRow`) – wer mit der Tastatur in der Liste stand, verlor seine Stelle; Enter ging ins Leere. Ursache der gelegentlich roten `projektansicht-browser.cjs:73`. Ebenso beim Auf-/Zuklappen von „Vor Spektron“ mit der Tastatur.
- **Tests:** `projektansicht-browser.cjs` zeichnet die Liste mit fokussiertem Projekt neu und prüft den Fokus (auf 1.51.3 rot). `team-browser.cjs` wartet nach dem Öffnen, bis TeamKit „öffnen“ verarbeitet hat (Fokus im Rahmen auf „Los geht’s“ bzw. dem Eingabefeld), bevor Esc/F1 in der PZ gedrückt werden (E6; TeamKit 0.5.2 holt den Fokus nicht mehr in den Rahmen, wenn man schon zurück ist).
- **E8:** Tooltip von „💬 Rückmeldung“ beginnt mit „Fehler oder Wunsch melden“ (Kachel und Text sonst unverändert – sie zeigen schon „💬 Rückmeldung“ mit ↗).

## Neu in 1.51.1 · 20.11.2026

- **Sperr-Meldung neutral** (Audit 2026-11 Lauf 1, A11): `project-store.js` meldet „Das Projekt ist gerade in einem anderen **Spektron**-Fenster belegt …“ (bisher „Projektzentrale-Fenster“) – die Sperre kann auch FotoKit halten. Damit ist `project-store.js` wieder byte-gleich mit FotoKit (FotoKit prüft das ab 2.5.0 in der CI). sw.js Cache v46.
- **CI auch bei Push auf main** (A20): `tests.yml` läuft zusätzlich bei `push` auf `main` – bisher nur bei Pull Requests; Versionen direkt auf main (1.46.0, 1.47.0, 1.51.0) liefen nie durch die Tests.

## Neu in 1.51.0 · 17.11.2026

- **TeamKit angebunden** (Block `TEAMKIT-ANBINDUNG`, `TEAMKIT_URL = '../teamkit/'`): Knopf „Team“ (`#btnTeam`) direkt nach der Kurzanleitung, bis 860 px nur Zeichen und Zahl. Sobald der Archivordner verbunden ist (`useArchive` → `teamStart`), lädt TeamKit unsichtbar in `#teamRahmen` (`?eingebettet=1`; Testschalter `?teamprobe=1` lädt TeamKit im Probe-Modus). Vorher öffnet „Team“ TeamKit in einem eigenen Fenster.
- **Stand am Knopf** aus TeamKits Meldung `stand`: gelbe Zahl = neue „Gilt jetzt“-Mitteilungen, Punkt = heute ist etwas los, gefüllt „Guten Morgen“ = Guten-Morgen-Seite fällig; ohne Zugriff nur „Team“ („braucht einmal deine Erlaubnis – klicken“). `aria-label` sagt alles in Worten.
- **Schlagzeile** `#teamZeile` (nicht `#banner`) unter dem Kopf nur für „Wichtig“: „📌 Titel – Name · Ansehen · Gesehen“; „Gesehen“ merkt die ID in `localStorage` `pz-team-gesehen`.
- **Öffnen/Schließen:** Klick auf „Team“ zeigt den Rahmen und schickt `oeffnen` (mit Nummer des offenen Projekts), noch ein Klick oder Esc schließt (`zu`); TeamKits „Zurück“/Esc schickt `schliessen`, der Fokus kehrt zu „Team“ zurück. Ein Dialog der Projektzentrale blendet den Rahmen vorher aus. Oberkante gemessen (Kopf, Schlagzeile, Banner), Ebene unter Kopf-Menü und Dialogen. Protokoll: TeamKit-README „Einbettung“. sw.js Cache v45.
- Tests: neu `tests/team-browser.cjs` (Projektzentrale und TeamKit nebeneinander ausgeliefert, TeamKit im Probe-Modus; CI holt `teamkit` daneben). `tests/spektron-start-test.cjs` gibt allen anderen Browsertests für `/teamkit/` eine leere Testseite, damit kein 404 in der Konsole steht.

## Neu in 1.50.0 · 13.11.2026

- **LexiKit** unter „⋯ Büro & Apps“ (`#goLexi`, `LEXIKIT_URL = '../lexikit/'`, Fenster `lexikit`), direkt nach dem Handbuch: eigene App (Repo `lexikit`), Themensuche in den fertigen Word-Mitteilungen aller Projekte. Ohne Projektbezug, kein `?projekt=`; LexiKit liest den Archivordner aus `mosaik-suite`/`kv`/`archiv` und schreibt nur in `_LexiKit` im Archivordner. Kein Schritt, kein Projektstand. sw.js Cache v44.
- Tests: `tests/zuletzt-browser.cjs` prüft den Knopf (mit und ohne gewähltes Projekt, nicht Teil der Projektseite).

## Neu in 1.49.0 · 13.11.2026

- **Fehlende Pflichtangaben unter der zugeklappten Karte „Projektdaten“** (`claude/projektzentrale-pflichtangaben-inline-plan.md`): Seit 1.48 füllt der Arbeitszettel fast alles; offen bleiben meist Nutzung und Schadendatum. `#pjPflicht` (nach `</details>` in `.pz-projektdaten`) zeigt bis `PJ_INLINE_MAX` = 3 fehlende Felder aus `PJ_PFLICHT` zum Ausfüllen – gleiche Beschriftung, gleiche Bedienelemente (`feld(k, 'pjq_')`), „nicht bekannt“ inklusive. Keine zweite Speicherlogik: Eingaben werden an das Formularfeld `pj_<k>` weitergegeben (`input`-Event bzw. Klick auf `pj_<k>_nb`), angezeigt wird dessen Wert. Auswahl und „nicht bekannt“ verschwinden sofort (Fokus weiter zum nächsten offenen Feld), Text und Datum beim Verlassen. Aufgeklappt per CSS ausgeblendet (`#pjBox[open] + .pz-pflicht`) – kein Feld doppelt. Mehr als 3: „Fehlt: …“ mit „Angaben öffnen“ (`daten-auf`). Nicht bei „Vor Spektron“ und nicht bei nur lesbaren Projektdaten.
- **Hinweis oben** (`#pflichtFehlt`): „Fehlt: Nutzung · Schadendatum“ (Kurznamen `pjKurz`), ab 4 wie bisher „n Pflichtangaben fehlen“. `stufeAktion('daten')` springt bei zugeklappter Karte ins erste Feld der Zeile, statt aufzuklappen; sonst wie bisher.
- **Arbeitszettel-Meldung** (`#azHand`, `azHandZeigen`): „… übernommen: 13 Felder · noch von Hand: Nutzung“, Klick springt wie der Hinweis; ohne Rest unverändert.
- In der Zeile Eingetipptes klappt die Karte beim Neuzeichnen nicht auf (`S.pjInline`); Fokus in der Zeile bleibt beim Neuzeichnen erhalten. sw.js Cache v43.
- Tests: neu `tests/pflicht-browser.cjs`; `heute-browser.cjs` und `projektansicht-browser.cjs` an den neuen Hinweistext angepasst.

## Neu in 1.48.0 · 13.11.2026

- **Fix: Sperre nie endlos** (`project-store.js` `locked()`): `navigator.locks.request('mosaik:projekt:'+name)` mit `AbortController`, nach `ProjectStore.WARTEN` = 20 s Fehler mit `belegt: true` und `ProjectStore.BELEGT` („Das Projekt ist gerade in einem anderen Projektzentrale-Fenster belegt – bitte das andere Fenster schließen und erneut versuchen.“) – wie `spektron-umzug.js`. `fn` läuft dann nicht, nichts wird geschrieben; `flushPJ` behält `S.pjDirty`. Ursache des Fehlers „Arbeitszettel einlesen tut nichts“: ein zweites Fenster hielt die Sperre, `patchPJ`/`flushPJ` warteten still. **FotoKit hat eine eigene Kopie von `project-store.js`** (Kopf: „byte-identical“) – dort fehlt die Änderung noch.
- **`arbeitszettelEinlesen` nie still:** sofort Banner „Lese Arbeitszettel …“, „Speichere Arbeitszettel …“; `S.sel !== p` und Drop ohne Datei mit Meldung; kein Dialog, solange offene Eingaben nicht gespeichert sind (Grund im Banner).
- **Automatisch beim ersten Öffnen** (`claude/projektzentrale-az-einklick-plan.md`, Punkte 1–4): `azSuchen(p)` findet `Arbeitszettel/AZ*/Revision */*.pdf` (Groß/klein egal, NFC; Dateiname beliebig), höchste Revision als Zahl. `azPruefen(p)` läuft nur aus `selectProject` (Klick, Link, zuletzt geöffnet), nie beim Hintergrund-Scan. Automatisch nur ohne Vermerk `arbeitszettel` in `_Projekt.json`, nicht „Vor Spektron“, Projektdaten lesbar, genau ein Zettel-Ordner und genau ein PDF in der höchsten Revision, Projektnummer auf dem Zettel = Ordner, alle Daten lesbar, keine Felder mit anderen Werten, keine offenen Eingaben. Geschrieben in `ProjectStore.update` (in der Sperre frisch gelesen; steht dann schon ein `arbeitszettel`, nichts tun), nur leere Felder, Arbeitsauftrag an die Notizen. Vermerk `arbeitszettel: {datei, pfad, revision, sha256, titel, eingelesen, automatisch}` (bei Auswahl von Hand ohne `pfad`/`revision`, außer es ist dieselbe Datei wie im Ordner).
- **Meldung über „Jetzt dran“** (`#azMeldung`, bleibt bis × oder „Ansehen“): übernommen (n Felder · Ansehen · Rückgängig) · nicht automatisch (Grund · „Arbeitszettel prüfen und übernehmen“ = bisheriger Dialog mit der gefundenen Datei, ohne eindeutige Datei „Datei wählen …“) · keiner gefunden (nur solange Pflichtangaben fehlen, nie bei „Vor Spektron“) · nicht lesbar. **Rückgängig** (`azZuruecknehmen`): Stand vorher aus der Sicherung `_Projekt_Sicherungen/vorher_…` für die übernommenen Felder (seitdem von anderen geänderte bleiben und werden genannt), dazu `arbeitszettel.abgelehnt: true` – kein erneutes Übernehmen beim nächsten Öffnen. **Notizen** (Plan Punkt 3, Basti 13.11.: Anhängen bleibt): Arbeitsauftrag wird angehängt, nicht wenn er schon drinsteht; die Zeile sagt „· Arbeitsauftrag an die Notizen angehängt“ (bzw. „in die Notizen eingetragen“, wenn sie leer waren); nach der Übernahme geänderte Notizen lässt „Rückgängig“ stehen und nennt sie.
- **Neue Revision / anderer Inhalt** (sha256 ≠ Vermerk): „Neuer Arbeitszettel (Revision 002) – Änderungen ansehen“ → Dialog nur mit Feldern, die sich ändern würden; vorhandene Werte nicht angehakt. Nie automatisch, auch nicht nach „Rückgängig“. Ist die neuere Ablage nicht eindeutig (z. B. zwei PDFs in „Revision 003“), steht der Grund mit „Datei wählen …“ da – gleiche oder ältere Revision wie gelesen: keine Meldung. Für „genau ein Zettel“ zählen alle `AZ…`-Ordner, auch solche ohne Revision (Codex-Review #82).
- `pjBauen(name, data, patch)` aus `patchPJ` herausgelöst; `null` im Patch entfernt ein Feld (bisher nur `zustaendig`/`spektron`). Knopf in den Projektdaten: „Andere Datei wählen …“. sw.js Cache v42.
- Tests: `tests/project-store.cjs` (Sperre belegt → nach 20 s Fehler, nichts geschrieben, danach normal), `tests/arbeitszettel-browser.cjs` (automatisch mit Revision 9 vs. 010, Ansehen, Rückgängig, nicht wieder, Revision 002 nur geänderte Felder, andere Nummer, zwei PDFs, zweites Fenster hält die Sperre → Meldung in ≤ 20 s und Eingabe bleibt, 26.0367 ohne `SPEKTRON_START`-Override). Neue erfundene Vorlage `tests/fixtures/arbeitszettel-voll-rev2.pdf` (Termin 16.10.2026, Schaden-Nr. XY2026-0001236).

## Neu in 1.47.0 · 12.11.2026

- **„GlasKit öffnen“** unter „Mehr zum Projekt …“ (`#glasProjekt`, `data-aktion="glaskit"` → `openApp(p, GLASKIT_URL, 'glaskit')`): öffnet `../glaskit/#projekt=<Ordnername>` im Fenster `glaskit` (GlasKit ab 1.1.0 liest den Archivordner aus `mosaik-suite`/`kv`/`archiv`, nur mit Leserecht). Immer sichtbar – ohne Plan sagt GlasKit das selbst und bietet PlanKit an. Der Knopf unter „⋯ Büro & Apps“ (`#goGlas`, ohne Projekt) bleibt. sw.js Cache v41.

## Neu in 1.46.0 · 12.11.2026

- **GlasKit** unter „⋯ Büro & Apps“ (`#goGlas`, `GLASKIT_URL = '../glaskit/'`, Fenster `glaskit`): eigene App (Repo `glaskit`), liest eine PlanKit-Datei nur lesend und zeigt sie als gläsernes 3D-Modell. Noch ohne `#projekt=` – der Projektordner wird in GlasKit gewählt.

## Neu in 1.43.0 · 10.11.2026

- **Neuer Ort gilt** (Audit K1, `claude/spektron-k1-plan.md`): `spektron-ordner.js` – liegen passende Einträge in `_Spektron`, gilt `_Spektron`, auch ohne `_Umzug.json` (`konflikt` bleibt gesetzt). Ausnahme: `_Umzug.json` → `laeuft[<bereich>]` (Umzug dieses Bereichs begonnen, nicht vermerkt) → früherer Ort, `unterbrochen: true`. Neu: `zweiOrte(dir, bereiche)` / `zweiOrteText(eintrag)` – die eine Zeile, die jede App zeigt.
- **Umzug** (`spektron-umzug.js`): setzt `laeuft` vor dem Kopieren eines Bereichs und entfernt es mit dem Vermerk oder der Rücknahme (nur dafür angelegtes `_Umzug.json` wird wieder entfernt). Neu `zweiOrtePruefen(dir)` – je Bereich `streu` / `unterbrochen` / `nachzuegler` / `leer`; `streu`-Bereiche werden nicht hereingeholt (Konflikt mit `streu: true`).
- **Projektansicht**: Hinweis „App-Dateien an zwei Orten“ mit beiden Dateien und Datum je Bereich und was zu tun ist; „Umzug erneut ausführen“ nur, wenn er helfen kann. **Vorschau** „Spektron-Ordner einrichten“: Tabelle „Schon an zwei Orten“.

## Neu in 1.42.0 · 01.11.2026

- **Projektseite mit Kacheln** (Spektron Schritt 2, `claude/spektron-einfache-oberflaeche-schritt2-plan.md`): „Jetzt dran“ (Knopf in der Farbe der Ziel-App), darunter sechs Kacheln wie das Kopfband der Apps (Leiste v3): Proben · Fotos · Labor · Plan · Bericht · Abrechnung (`KACHELN` in `index.html`, Symbole und Farben wie `mosaik-leiste.js`). `Stufen.kacheln(f, r)` (nur rechnen, `tests/stufen.cjs`): ✓ = Datei der App da – wie die Leiste: `probendaten` (LabelKit-Projektdatei), FotoKit-Datei, `_Ergebnisse.json`, Probenplan, Bericht `berichtDa` (mit `_BerichtKit.json` nur ein gespeicherter Bericht der gemerkten Art, dessen Datei in „Mitteilungen“ liegt; ohne die Datei jede Mitteilung), BelegKit-Stand; Text = genauer Stand (Labor, Abrechnung und der Bericht nach der Übergabe aus `berechnen`). Die Bericht-Kachel (Aktion `berichtkit`) öffnet BerichtKit wie das Kopfband: gemerkte Art mit `&art=…&auto=1`, sonst ohne `art` – sie merkt nie selbst. `berechnen` (Jetzt dran, Gruppen der Liste, Heute) unverändert.
- Darunter Kontextkarte Anlage PN 98 / Brandgeruch (nur wenn nötig), Karte „Danach: ans Büro übergeben“ (`data-stufe="buero"`, mit `#bueroPanel`) und „Projektdaten“ (`data-stufe="projekt"`, `#pjBox`); im Kopf „Projektdaten ändern“ (`#pjAendern`).
- **„Mehr zum Projekt …“** (`#projektMehr`): „Asbestbericht öffnen“ (`#goBericht`), „Brandbericht öffnen“ (`#goBrand`, Hervorhebung nach Berichtsart wie bisher), „Anlage Probenahme …“, „Vor Spektron“-Knöpfe, Ordner, frühere Versandangaben. Keine Stufennummern mehr. Menü oben „⋯ Büro & Apps“ (gleiche Inhalte, `#btnMehr`).

## Neu in 1.41.0 · 01.11.2026

- **„Jetzt dran“ in Stufe 4** (Gutachten) führt jetzt zum Bericht: ohne Probenplan „Probenplan zeichnen →“, mit Plan „Brandbericht schreiben →“ bzw. „Asbestbericht schreiben →“ – welcher, steht in BerichtKit gemerkt (ab BerichtKit 1.15.0), sonst nach den LabelKit-Proben; ist noch nichts gelesen, öffnet „Bericht schreiben →“ BerichtKit, das selbst wählt. Nach dem gespeicherten Bericht wie bisher „Ans Büro übergeben“. Die Spektron-Leiste der Apps (v2) zeigt den Bericht mit Berichtsart und nach dem Speichern „Weiter: Ans Büro übergeben →“. Regel: `stufen.js` (`berichtsart`, neu `artGemerkt` wie BerichtKit `bericht-vorgaben.js`), Fakt `berichtsart` aus `faktenAusDetail`.

## Neu in 1.40.0 · 01.11.2026

- **Knopf „Brandbericht“** in Stufe 4 (Gutachten) neben „Asbestbericht“: `../berichtkit/#projekt=<Ordnername>&art=brand` (BerichtKit ab 1.14.0 öffnet den Brandbericht direkt). „Asbestbericht“ übergibt jetzt ausdrücklich `&art=asbest` (`berichtLink()`, `openBerichtKit()`).
- **Vorschlag nach den Proben** (`Stufen.berichtsart(lk)`, nur rechnen, getestet in `tests/stufen.cjs`): Aus der neuesten LabelKit-Projektdatei (dieselbe, die `anlStatus` für die Anlage PN 98 / Brandgeruch liest) – Chlorid- (auch Chlorid-Bohrmehl unter „Sonstige“ wie BerichtKit `istBohrmehl`), PAK- oder Brandgeruch-Proben → Brandbericht, nur Asbestproben → Asbestbericht, sonst keiner; stornierte Proben zählen nicht. Bewusst die neueste Projektdatei (wie die Anlage PN 98), nicht wie BerichtKit zuerst die in ResultKit genannte (`_Ergebnisse.json → auftrag.quelle`) – liegt eine alte Kopie daneben, kann der Vorschlag abweichen; er ist nur eine Hervorhebung. Der passende Knopf bekommt die Klasse `vorschlag` (Rahmen in der BerichtKit-Farbe, fett) und im Tooltip „Passt zu den LabelKit-Proben (…)“. Beide Knöpfe bleiben immer da; „Jetzt dran“ bleibt unverändert.
- Stufe 4 und „Ans Büro übergeben“: unverändert – der Brandbericht heißt wie der Asbestbericht `<n>._Mitteilung_<Nr>.docx` (`Stufen.MITTEILUNG`), `_BerichtKit.json → berichte[]` trägt zusätzlich `art: 'brand'` (wird nicht gebraucht). Die Anlage Brandgeruch daneben (`…_Brandgeruch_….docx`) wird nie als Gutachten vorgewählt (`word-wahl.js`). Browsertest `uebergabe-browser.cjs` mit einem Brandbericht (Lücken aus 5.1/6./8.) ergänzt.

## Neu in 1.39.0 · 30.10.2026

- **Richtige Word-Datei vorgewählt** (`word-wahl.js`, nur rechnen, getestet in `tests/word-wahl.cjs`): In „Ans Büro übergeben“ war bisher die neueste .docx in „Mitteilungen“ vorgewählt – oft eine Anlage. Jetzt in dieser Reihenfolge: (1) die Datei aus dem Link (`uebergabe=`) oder selbst gewählt, (2) der neueste Eintrag in `_BerichtKit.json → berichte[]`, dessen Datei noch da ist, (3) die neueste Datei nach `Stufen.MITTEILUNG`, (4) sonst keine: „– bitte die Mitteilung wählen –“ mit Hinweis, Übergeben erst nach der Wahl. Innerhalb von (2)/(3) geht eine Datei vor, die noch keine Büroaufgabe nennt (sonst stünde nach dem Versand der 1. Mitteilung wieder diese statt der 2. da).
- **Anlagen nie vorgewählt:** Anlage ist jede Datei mit Zeile im `_Anlagen-Protokoll.txt` (Bereich `anlagenProtokoll`, zusätzlich `Mitteilungen/`) und jede mit PlanKit-Muster (`_Probenahme_`, `_Raumbuch_`, `_Wandansichten_` + Datum) oder PN-98-Muster (`_PN98`, `_Brandgeruch`). In der Auswahl stehen Datum, Uhrzeit und ggf. „· Anlage“ hinter jeder Datei.
- **Kein natives `confirm` mehr bei einem zweiten Gutachten:** Im Formular steht über dem Knopf „Beim Büro ist schon ein Gutachten offen (Datei, Datum) – das wird eine weitere Übergabe (z. B. Nachtrag)“; ein Klick reicht. Nur wenn seit dem letzten Lesen eines dazugekommen ist, erscheint der Hinweis zuerst und man klickt noch einmal.

## Neu in 1.38.0 · 30.10.2026

- **Sprung aus BerichtKit zur Übergabe:** `#projekt=<Ordnername>&uebergabe=Mitteilungen%2F<Datei>` öffnet das Projekt, klappt „Gutachten ans Büro übergeben“ auf und wählt genau diese Word-Datei (Ordner- und Dateiname ohne Rücksicht auf Groß-/Kleinschreibung; fehlt sie, Hinweis und Auswahl wie bisher). Das Fragment wirkt einmal und wird danach aus der Adresse entfernt. `#projekt=` allein öffnet nur das Projekt.
- **Prüfberichte aus BerichtKit als Anlagen:** `_BerichtKit.json` (Bereich `berichtkit`) → neuester Eintrag in `berichte[]` zur gewählten Word-Datei → dessen `anlagen` (`Laborergebnisse/<Prüfbericht>.pdf`) sind angehakt, mit Vermerk „Prüfbericht laut BerichtKit“. Wechselt man die Word-Datei, ziehen die Vorschläge nach; selbst gesetzte Haken bleiben.
- **Lücken-Prüfung vor dem Übergeben** (`word-luecken.js`, ohne Bibliothek, entpackt mit `DecompressionStream('deflate-raw')`): sucht in Haupttext, Kopf-/Fußzeilen und Noten der .docx gelb hervorgehobenen Text und Platzhalter in eckigen Klammern mit Großbuchstaben am Anfang (`[KI-Wert]`, `[Foto fehlt: …]`; nicht `[mg/kg]`, `[1]`). Gefunden → Rückfrage mit Liste; nicht lesbar → Rückfrage. Keine Sperre: Ausgefüllte Stellen, deren gelbe Markierung stehen blieb, werden mit gemeldet.
- **Stufe 4 „Gutachten“:** neueste `n. Mitteilung….docx` in „Mitteilungen“ (gleiches Muster wie die Spektron-Leiste), die noch nicht beim Büro ist → „Mitteilung vom … erstellt – ans Büro übergeben“, Aktion „Ans Büro übergeben“. Beim Büro heißt: eine Büroaufgabe nennt die Datei, oder eine Übergabe/ein Versand liegt am Tag der Datei oder später. Gilt auch für eine 2. Mitteilung nach dem Versand der ersten.

## Neu in 1.37.0 · 30.10.2026

- **Neues Feld „Versicherer“** (`versicherer` in `_Projekt.json`) unter „Auftraggeber“. Der Arbeitszettel trägt die Spalte VERSICHERUNG in beide Felder ein. Ändert man den Auftraggeber später (Makler, VN), bleibt der Versicherer stehen. BerichtKit nimmt ihn fürs Deckblatt, statt ihn aus dem Auftraggeber abzuleiten. Bestehende Projekte: Feld leer, Verhalten wie bisher.

## Neu in 1.36.1 · 30.10.2026

- Anlage PN 98 / Brandgeruch: Der Hinweis „Die Projektdatei trägt die Projektnummer …“ vergleicht nur noch die Nummer (`26.0512`). Steht in LabelKit der ganze Ordnername als Projektnummer („26.0512 Stegerwaldstraße Leverkusen“), kommt kein Fehlalarm mehr.

## Neu in 1.36.0 · 30.10.2026

- **BerichtKit in Spektron:** Knopf „Asbestbericht“ in Stufe 4 (Gutachten) öffnet BerichtKit mit dem Projekt (`../berichtkit/#projekt=<Ordnername>`). BerichtKit erstellt den Asbest-Untersuchungsbericht als Word-Datei in `Mitteilungen`.
- `spektron-ordner.js`: neuer Bereich `berichtkit` (`_Spektron/BerichtKit/_BerichtKit.json`, Vor Spektron `Mitteilungen/`) – byte-gleich in allen Apps; der Umzug nimmt ihn mit.

## Neu in 1.31.0 · 28.10.2026

- **„Ans Büro“ mit Anlagen und Abrechnung:** Anlagen zum Anhaken (Mitteilungen, PDFs in Fotos, Pläne, PDFs in Laborergebnisse; Dateien mit „Anlage“/„Bilddokumentation“ im Namen und PDFs in Fotos vorgeschlagen) plus Freitext für weitere Anlagen. Darunter, ob es einen BelegKit-Stand gibt – sonst Knopf zu BelegKit („Stand speichern“). Gespeichert als `anlagen` in der Aufgabe.
- **Rechnung beim Büro:** Das Büro hakt in BüroKit 1.1 nach dem Versand „Rechnung“ ab (nach dem neuesten BelegKit-Stand). Stufe 6 „Abrechnung“ wartet nach dem Versand auf das Büro und ist fertig, sobald „Rechnung“ abgehakt ist; ohne Stand bist du dran. Frühere Übergaben (ohne Rechnungsschritt) wie bisher. „erledigt“ bleibt „versandt“ – Durchlaufzeiten und Auslastung unverändert.
- `buero-aufgaben.js` byte-gleich mit BüroKit 1.1.0.

## Neu in 1.30.3 · 27.10.2026

- Stufe Labor: Ging das Gutachten ans Büro, während das Labor nur einen Zwischenstand hatte, stand fälschlich „Keine Prüfberichte im Ordner – übersprungen“. Jetzt der eigene Stand mit „– nicht abgeschlossen“. Aufgefallen beim Integrationstest „Spektron-Kette“.

## Neu in 1.30.2 · 27.10.2026

- Datenarchiv 1.2: sichtbarer Hinweis, dass es die Original-XML auswertet und nicht den in ResultKit übernommenen Stand; für Gutachten gilt ResultKit.

## Neu in 1.30.1 · 27.10.2026

- Frühere Büroübergaben (bis 1.27) mit mehreren neuen Fassungen werden in zeitlicher Reihenfolge gelesen; vorher konnte eine ältere Word-Datei als aktuelle erscheinen. `buero-aufgaben.js` byte-gleich mit BüroKit 1.0.1 – CI vergleicht jetzt wirklich mit BüroKit (holt es daneben) statt den Vergleich zu überspringen.

## Neu in 1.30.0 · 27.10.2026

**Spektron-Start: frisch anfangen, ohne die Altlasten.** Ab Projekt **26.0560** arbeitet das Büro mit Spektron (gilt für alle, steht als `SPEKTRON_START` in `index.html`).

- Ältere Projekte stehen links unten **zugeklappt unter „Vor Spektron“** – ohne „Jetzt dran“, nicht in „Heute für dich“, nicht in der Auslastung. Die Suche und die Jahresfilter finden sie weiter (die Gruppe klappt dann auf).
- **Kommt von selbst zurück:** Arbeitet eine Spektron-App in einem älteren Projekt – Laborauftrag aus LabelKit, in ResultKit übernommene Ergebnisse, Übergabe ans Büro, Abrechnung aus BelegKit –, gilt es wieder als normales Projekt.
- **Von Hand:** in der Projektansicht „In Spektron übernehmen“ (Merkmal `spektron: true` in `_Projekt.json`); rückgängig über „zurück zu „Vor Spektron““ im Projektkopf.
- **„Heute für dich“** zeigt den Fortschritt des Büros seit dem Start („14 Projekte, 9 abgeschlossen“ mit Balken).
- In die alten Projektordner wird nichts geschrieben, solange niemand ein Projekt übernimmt. Die Durchlaufzeiten zählen wie bisher.

## Neu in 1.29.0 · 27.10.2026

**Neu gestaltet: ein klarer Ablauf statt vieler Karten.**

- **Im Projekt:** oben **„Jetzt dran“** – ein Satz und genau ein (blauer) Knopf. Darunter die **sechs Stufen** in Arbeitsreihenfolge: Projekt anlegen · Ortstermin: Proben & Fotos · Labor · Gutachten · Ans Büro → Versand · Abrechnung. Jede Stufe zeigt Zustand (✓ fertig, aktuell, wartet auf Labor/Büro, später, übersprungen) und einen Satz, dazu die Knöpfe ihrer App. Karten und Zeitleiste „Projektstand“ sind darin aufgegangen (gleiche Daten wie die Durchlaufzeiten). Projektdaten bleiben zugeklappt; fehlende Pflichtangaben stehen oben und in Stufe 1.
- **Liste in Gruppen:** „Braucht dich“ · „Läuft – Labor oder Büro sind dran“ · „Abgeschlossen“ · „Ältere Projekte“ (vor dem Vorjahr, ohne Stand), je Projekt mit kurzem Stand („Labor · Ergebnisse da“, „Rückfrage vom Büro“, „Beim Büro“ …).
- **Startseite „Heute für dich“** (mit gewähltem Kürzel): die eigenen Projekte, deren nächster Schritt bei dir liegt, darunter was bei Labor oder Büro liegt.
- **Kopfzeile aufgeräumt:** Archivordner als Status oben rechts (Klick wechselt), ⟳ neu einlesen, **„⋯ Mehr“** mit Mitarbeiter, Auslastung, Durchlaufzeiten, Handbuch, BüroKit, SpesenKit, Rückmeldung, Datenarchiv. „Ich bin“, Suche, „Meine“ und Jahre über der Liste.
- Die Regeln stehen in `stufen.js` (nur rechnen, getestet in `tests/stufen.cjs`); Oberfläche in `tests/heute-browser.cjs`. Speicher, Dateien und gemeinsame Module unverändert.

## Neu in 1.28.0 · 27.10.2026

**„Ans Büro“ statt „Übergabe ans Büro“ – das Büro arbeitet in [BüroKit](https://kaspersebastian83-dot.github.io/buerokit/).** Die frühere Büroübergabe mit Entwurf, Änderungen und Retry war zu umständlich. Jetzt:

- **Sachverständiger, ein Schritt:** In der Karte „Ans Büro“ „Gutachten ans Büro übergeben“ aufklappen. Vorgeschlagen sind die neueste Word-Datei aus „Mitteilungen“ und die Empfänger aus den Projektdaten (Auftraggeber und beteiligter Sachverständiger angehakt, wenn eingetragen; Anschriften änderbar). Optional „Fällig bis“ und ein Hinweis. „Ans Büro übergeben“ legt die Aufgabe an – dafür muss oben „Ich bin …“ gewählt sein. Ist schon ein Gutachten beim Büro offen, fragt die Projektzentrale vorher nach.
- **Büro:** arbeitet in BüroKit (unter „Weitere Apps“) – Tagesliste mit Gegenlesen, PDF und Versand je Empfänger, dazu eigene Büroaufgaben.
- **Projektzentrale zeigt nur den Stand:** „Gutachten beim Büro · übergeben 27.10. von Ben · noch offen: Gegenlesen · PDF · Versand 1/2“, Fälligkeit, wer es bearbeitet; erledigte Gutachten klein darunter, eigene Büroaufgaben als kurze Liste. **Rückfragen** des Büros stehen oben am Projekt und werden dort mit „Antworten“ beantwortet. Neu gelesen wird beim Zurückkehren ins Fenster.
- **Gespeichert** je Projekt in `_Buero/aufgaben/<id>.json` (eine Aufgabe) und `_Buero/vermerke/<id>.json` (ein Haken oder eine Antwort); jede Datei wird einmal geschrieben und nie geändert. Das Datenmodul `buero-aufgaben.js` ist mit BüroKit byte-gleich (geprüft in `tests/buero-aufgaben-gleich.cjs`, wenn BüroKit daneben liegt).
- **Frühere Übergaben** (`_Buero/<Auftrags-UUID>/`, bis 1.27) werden weiter gelesen und wie Aufgaben gezeigt. Die alte Büroübersicht unter `buero/` leitet zu BüroKit weiter.
- Durchlaufzeiten, Auslastung und Projektstand lesen die Gutachten beim Büro aus denselben Dateien.

## Neu in 1.17.0 · 24.10.2026

**„📈 Durchlaufzeiten“** (rechts unten unter „Weitere Apps“): Wie lange dauert ein Projekt? Für die Projekte des laufenden und vorigen Jahres, in Kalendertagen, als Median je Abschnitt mit dem längsten Projekt, dazu Laborzeiten je Labor und eine Liste aller Projekte (Klick öffnet das Projekt). Nichts muss eingegeben werden – die Daten stammen aus dem, was bei der Arbeit ohnehin entsteht:

| Schritt | Quelle |
|---|---|
| Ortstermin | `ortstermin` in `_Projekt.json` |
| Laborauftrag | erste `…_Laborübergabe.xls` in „Laboraufträge“ (Datum aus dem Dateinamen) |
| Prüfbericht | erste XML/PDF in „Laborergebnisse“ nach dem Laborauftrag (Datum der Ablage); Eurofins wird an der XML erkannt |
| Übergabe ans Büro | erstes nicht zurückgezogenes Gutachten beim Büro (ab 1.28 „Ans Büro“ / BüroKit; frühere Übergaben zählen mit) |
| Versand | spätestes Versanddatum des ersten erledigten Gutachtens in BüroKit; ältere Projekte: „Frühere Versandangaben“ |

Fehlt ein Datum, fällt nur dieser Abschnitt für das Projekt heraus; eine unplausible Reihenfolge wird genannt und nicht gezählt. Nur lesen, keine neue Datei. Die Rechnung steht in `durchlauf.js` (getestet in `tests/durchlauf.cjs`).

## Neu in 1.14.0 · 23.10.2026

**„📊 Auslastung“** zeigt je zuständiger Person, wie viele Projekte offen sind und wo sie stehen:

| Spalte | bedeutet |
|---|---|
| In Bearbeitung | noch kein Gutachten beim Büro offen (auch: zurückgezogen) |
| Beim Büro | Gutachten beim Büro offen: Gegenlesen, PDF, Versand |
| Rückfrage | das Büro wartet auf eine Antwort |

- Offen ist ein Projekt, bis ein Gutachten beim Büro „Erledigt“ ist. Gezählt werden Projekte des laufenden und des vorigen Jahres (z. B. 25.xxxx und 26.xxxx).
- Zuständig: die in der Projektzentrale gewählte Person, sonst das Kürzel im Ordnernamen; sonst „Ohne erkannte Person“. Aktive Personen stehen auch mit 0 in der Tabelle, inaktive nur mit offenen Projekten.
- Eine Zahl anklicken zeigt die Projekte, ein Klick darauf öffnet das Projekt. Die Zahlen ergänzen sich, solange die Projekte noch eingelesen werden.
- Nur lesen, keine neue Datei. Dafür liest die Projektzentrale zusätzlich die Büroaufgaben (`_Buero`) der Projekte im Zeitraum.

## Neu in 1.13.0 · 23.10.2026

**Büroübersicht mit zuständiger Person** (seit 1.28 ersetzt durch BüroKit). Jede Übergabe zeigt unter dem Schadenort die zuständige Person: die in der Projektzentrale gewählte („in der Projektzentrale gewählt“), sonst die Person zum Kürzel am Ende des Ordnernamens. Der Schadenort steht ohne Kürzel, auch bei Übergaben, die vor 1.12 angelegt wurden (abgeleitet aus dem gespeicherten Ordnernamen; die Übergabedateien bleiben unverändert).

- Filter **„Zuständig“**: Alle · Meine Übergaben (Person aus „Ich bin …“ der Projektzentrale, gleicher Browser) · eine Person · ohne erkannte Person. Die Auswahl wird je Browser gemerkt. Die Suche findet auch Namen und Kürzel.
- Gelesen werden zusätzlich nur `_Spektron-Mitarbeiter.json` und `_Projekt.json` der Projekte mit Übergaben. Fehlt die Mitarbeiterliste, sieht die Büroübersicht aus wie bisher.

## Neu in 1.12.0 · 23.10.2026

**Zuständige Person aus dem Projektordner.** Projektordner heißen `<JJ.Nummer> <Ort> <Kürzel>`, z. B. `26.0123 Musterstraße Köln Nad`. Die Projektzentrale liest den Namen von hinten: Ein Kürzel aus der Mitarbeiterliste am Ende wird erkannt (bis zu drei Wörter, ohne Groß-/Kleinschreibung, Leerzeichen und Punkte – „Dr. Ka“ = „Dr.Ka“), alles davor ist der Ort, mit oder ohne Straße. Kein Treffer → Ort bleibt der ganze Rest, mit Hinweis.

- **„👥 Mitarbeiter“** pflegt die Liste in `<Archivordner>/_Spektron-Mitarbeiter.json` (Ordnerkürzel, Name, App-Kürzel für LabelKit/BelegKit, aktiv). Namen stehen nur dort, nicht im Programmcode. Ohne Liste wird nichts abgetrennt (wie bisher). Eine unlesbare Datei wird nie überschrieben; hat ein anderer Rechner die Liste inzwischen geändert, wird nicht gespeichert.
- **„Zuständig“** im Projektkopf: vorausgewählt ist die Person aus dem Ordnernamen. Eine andere Auswahl wird als `zustaendig` in `_Projekt.json` gespeichert, der Ordner bleibt unverändert; „wie Ordnername“ entfernt sie wieder. Weicht die Auswahl ab, steht „Ordnername: …“ daneben. Ist das Feld „Sachverständiger“ leer, wird der Name nur als Vorschlag angezeigt.
- **„Ich bin …“ und „Meine Projekte“** filtern die Liste (je Windows-Profil gemerkt, beim Start nicht vorausgewählt). Die Liste zeigt das Kürzel hinter dem Ort.
- Der Schadenort in `_Projekt.json` wird beim nächsten Speichern ohne Kürzel geschrieben. Kennung bleibt überall der volle Ordnername (Links, „zuletzt“, Büroübergaben).
- Anzeige in den Projekt-Apps und der Büroübersicht folgte in 1.13.0 bzw. den App-Versionen vom 23.10.2026.

## Neu in 1.11.0 · 21.10.2026

Die Projektansicht zeigt zuerst Projektkopf und vier jederzeit verfügbare Aufgaben. Die Büroübergabe ist kompakt; Empfänger, Datei, Änderungen und frühere Aufträge stehen in aufklappbaren Details. Rückfragen, Fehler und ungeklärte Speicherversuche bleiben am Projektkopf sichtbar. Ordner und frühere Versandangaben sind nachgeordnet. Dateifunde bedeuten keine fachliche Fertigstellung. Die Projektliste lässt sich auch per Tab und Enter/Leertaste bedienen. Datenformate, Dateierzeugung, Fragmentlinks und Büro-Sicherheitsregeln bleiben erhalten.

[UI-Abnahme und Vorher-/Nachher-Bilder](docs/projektansicht/README.md).

## Neu in 1.10.0 · 21.10.2026

Spektron · Büroübersicht unter `buero/` (seit 1.28 ersetzt durch BüroKit; `buero/` leitet weiter). Die Projektzentrale übergibt nach bewusstem Klick eine konkrete Word-Datei und vollständige Empfänger. Das Büro dokumentiert Gegenlesen, bewusst gewählte Versand-PDF, Rückfragen und Versand je Empfänger. Papiermappe bleibt; nach Korrektur keine weitere Sachverständigenfreigabe. Gemeinsame Ablage: `<Projekt>/_Buero/<Auftrags-UUID>/auftrag.json` und einzelne `rueckmeldung-<UUID>.json`. Abnahme von damals: [docs/buero](docs/buero/abnahme.md).

[Spektron · Datenarchiv](archiv/README.md) (ab 1.22) ist direkt unter `archiv/` erreichbar, in der Projektzentrale über den kleinen Link „Datenarchiv“ unter „Weitere Apps“. Liest die Eurofins-XML aus „Laborergebnisse“ aller Projektordner sowie Nutzung/Brandgut aus `_Projekt.json`: Übersicht, Vergleich je Parameter, PAK-Muster, CSV-Export. Schreibt nur `<Archiv>/_Spektron-Archiv.json` (eigene Zuordnungen für Projekte ohne Angabe), nie Projektdateien.

## Neu in 1.9.4 · 20.10.2026

Projektzentrale und Spektron-Leiste übergeben Projekte jetzt über #projekt im Fragment. Sonderzeichen bleiben erhalten; alte ?projekt-Links funktionieren weiterhin und werden nach dem Laden bereinigt. Projektwechsel laden auch bereits geöffnete App-Fenster neu; eine Warnung vor ungesicherten Eingaben kann den Wechsel abbrechen.

## Die App-Suite „Spektron“

Die Büro-Apps heißen zusammen **Spektron** – sichtbar oben neben „Projektzentrale“, in der Kurzanleitung und links in der Leiste der Projekt-Apps (Arbeitsname war „Mosaik“; interne Kennungen wie `mosaik-suite`, `mosaik-projekt` und der Ordner `Mosaik Archivordner` bleiben unverändert). Alle laufen in Chrome oder Edge am Büro-Terminal (RDP, eigenes Windows-Profil je Person) und laden nichts hoch.

| App | Wofür | Adresse | Doku |
|---|---|---|---|
| Projektzentrale | Projekte, Projektdaten, Start der Apps, Anlagen PN 98 / Brandgeruch | `…/Projektzentrale/` | dieses README |
| ① LabelKit | Proben erfassen, Etiketten, Laborübergabe, PN 98, Feldbögen | `…/labelkit/` | [README](https://github.com/kaspersebastian83-dot/labelkit#readme) |
| ② FotoKit | Fotos beschreiben und umbenennen, Bilddokumentation, Ergebnistabelle | `…/Bildumbenenner/` | [README](https://github.com/kaspersebastian83-dot/Bildumbenenner#readme) |
| ③ ResultKit | Laborergebnisse: Laborauftrag gegen Prüfberichte, Import, „Ergebnisse übernehmen“ (`Laborergebnisse/_Ergebnisse.json`) | `…/resultkit/` | [README](https://github.com/kaspersebastian83-dot/resultkit#readme) |
| ④ PlanKit | Probenplan, Ergebniskarte, maßstäbliches PDF, Anlage Probenahme | `…/Probenplan/` | [README](https://github.com/kaspersebastian83-dot/Probenplan#readme) |
| BerichtKit | Asbest- oder Brandbericht (Mitteilung) als Word-Datei aus Projektdaten, Proben, Ergebnissen und Fotos | `…/berichtkit/` | [README](https://github.com/kaspersebastian83-dot/berichtkit#readme) |
| ⑤ BelegKit | Zeiten, km, Spesen, Proben, Berichtsseiten für die Rechnung | `…/aufwandkit/` | [README](https://github.com/kaspersebastian83-dot/aufwandkit#readme) |
| SpesenKit | Monatliche Spesenabrechnung je Person (ohne Projektbezug) | `…/reisekosten-pro/` | [README](https://github.com/kaspersebastian83-dot/reisekosten-pro#readme) |
| AidKit | Handbuch: Abläufe Schritt für Schritt, gemeinsame Regeln (ohne Projektbezug) | `…/aidkit/` | [README](https://github.com/kaspersebastian83-dot/aidkit#readme) |

`…` steht für `https://kaspersebastian83-dot.github.io`.

## Datenschutz in einem Satz

Die App läuft vollständig im Browser auf dem eigenen Rechner. **Ordner, Dateien und Projektdaten werden nicht hochgeladen** – GitHub liefert nur den Programmcode der App aus. Eine strenge Content Security Policy (`index.html`, `<meta>`) sorgt zusätzlich dafür, dass die Seite weder fremden Code lädt noch Daten an andere Server senden kann (`connect-src 'self'`).

## Voraussetzungen

- **Google Chrome oder Microsoft Edge** (Ordnerzugriff).
- Einmal **„Archivordner wählen …“** → `C:\daten\Mosaik Archivordner`. Der Browser merkt sich die Auswahl; nach einem Neustart genügt ein Klick auf „Zugriff erlauben“.

## Was die App kann

- **„? Kurzanleitung“** (oder F1): wie Projektzentrale, LabelKit, FotoKit und PlanKit zusammenarbeiten – Einrichtung, Ablauf je Projekt mit Bild, Hinweise, Adressen; druckbar als PDF.

- Listet alle Projektordner (`26.0123 Köln`), neueste zuerst, mit Suche und Jahresfilter.
- **Projektansicht (ab 1.11):** Projektnummer, Ort, Objekt und Auftraggeber stehen über fünf jederzeit verfügbaren Aufgaben: „Proben & Laborauftrag“, „Fotos & Dokumentation“, „Laborergebnisse prüfen“ (ResultKit, ab 1.26), „Probenplan bearbeiten“ und „Zeiten & Abrechnung“. Dezente App-Farben bleiben; Dateibestand bedeutet keine fachliche Fertigstellung. Anlagen sind weiterhin an ihrer Aufgabe erreichbar. Darunter „Ans Büro“ (ab 1.28: Stand beim Büro, Gutachten übergeben), Ordner und frühere Versandangaben. Rückfragen des Büros und Speicherfehler stehen am Projektkopf.
- **Weitere Apps (ab 1.9, Handbuch ab 1.18):** Ganz unten im rechten Fenster (auch ohne gewähltes Projekt) öffnet „Handbuch (AidKit)“ die Abläufe und Regeln der Suite; „BüroKit“ (ab 1.28, `../buerokit/`) die Tagesliste des Büros; „SpesenKit“ öffnet die monatliche Spesenabrechnung der Kollegen in einem eigenen Fenster. Kein Projektbezug, darum kein nummerierter Arbeitsschritt und kein `?projekt=` im Link (`../reisekosten-pro/` – die Webadresse trägt noch den früheren Namen „Reisekosten Pro“). SpesenKit speichert nicht im Archivordner, sondern in einem eigenen Ordner je Person (siehe unten). „💬 Rückmeldung“ (ab 1.25) öffnet das Rückmeldeformular (`../rueckmeldung/`) mit `?app=projektzentrale&version=…` und, wenn ein Projekt gewählt ist, `&projekt=<Nummer>` (nur die Nummer, kein Ort).
- **Leiste in den Projekt-Apps (ab 1.7.1):** LabelKit, FotoKit, ResultKit, PlanKit und BelegKit zeigen oben dieselbe schmale Leiste – Projekt mit Wechsel zu den zuletzt geöffneten, die fünf Arbeitsschritte mit Haken und „Weiter: …“ zum nächsten offenen Schritt. Die Projektzentrale führt dafür die Liste `zuletzt` im gemeinsamen Browser-Speicher; beim Start ist das zuletzt in einer App geöffnete Projekt vorgewählt.
- Zeigt je Projekt, was schon da ist: Fotos, Bilddokumentation, Probenplan, Probenerfassung (LabelKit `…_Daten.json`), Laborergebnisse.
- Legt fehlende Standard-Unterordner auf Wunsch an.
- **Projektdaten** (Objekt, Nutzung, Brandgut, Auftraggeber, Schaden-Nr., Auftragsdatum, Schadenereignis, Schadendatum, Ortstermin, Sachverständiger, Versicherungsnehmer, beteiligter Sachverständiger, Sanierung, Ansprechpartner, Notizen) in `_Projekt.json` im Projektordner – gemeinsam für alle Apps und Kollegen.
- **Arbeitszettel einlesen (ab 1.8):** „📄 Arbeitszettel einlesen …“ in den Projektdaten (oder das PDF auf die Karte ziehen) liest den Arbeitszettel des Büro-Systems. Gelesen wird je Kasten unter seiner Überschrift: RISKO → Objekt, VERSICHERUNG → Auftraggeber / Versicherung, VERSICHERUNGSNEHMER, SACHVERSTÄNDIGER → beteiligter Sachverständiger, SANIERUNG, Schadennummer, Schaden vom, Auftragsdatum, Termin → Ortstermin, Mitarbeiter → Sachverständiger („Sebastian Kasper“ → „Dr. S. Kasper“), Regulierer/Anrufer/ASP → Ansprechpartner, freier Text im Arbeitsauftrag → Notizen.
  - Vor dem Speichern zeigt ein Dialog jeden Wert. Leere Felder werden angehakt, ausgefüllte nur überschrieben, wenn man sie anhakt; gleiche Werte bleiben unberührt.
  - Steht auf dem Zettel eine andere Projektnummer als im Ordnernamen, ist nichts angehakt und „Übernehmen“ erst nach ausdrücklicher Bestätigung möglich. Hinweise bei unplausiblen Daten (Termin vor Auftragsdatum, Schaden nach Auftrag); kein Datum → Feld bleibt leer.
  - Ordner werden nicht angelegt oder verändert; geschrieben wird nur `_Projekt.json` (mit Dateiname und SHA-256 des Zettels unter `arbeitszettel`). Das PDF wird nur im Browser gelesen.
  - PDF-Bibliothek: pdf.js (Mozilla, Apache-2.0, Legacy-Build) in `vendor/pdfjs/`, wird erst beim ersten Einlesen geladen. Funktioniert in der Online-Version (nicht aus einer lokal geöffneten Datei).
- **Frühere Versandangaben (ab 1.8 als „Verteiler“):** Nachgeordnete historische Karte – Auftraggeber, Sachverständiger, Versicherungsnehmer, Sanierung: anhaken, wer das Gutachten bekommt, und nach dem Versand das Datum eintragen („heute“). Gespeichert als `verteiler` in `_Projekt.json`. Ist ein Gutachten beim Büro (auch ein früheres), nur noch Ansicht; der Versand wird dann in BüroKit dokumentiert.
- **„Fotos bearbeiten“** öffnet FotoKit direkt im Ordner `Fotos` des Projekts, mit vorausgefüllten Projektdaten.
- **„Plan bearbeiten“** öffnet PlanKit direkt im Ordner `Pläne`: automatisches Speichern als `Probenplan <Projekt>.probenplan`, Bilder ebenfalls dorthin, geprüfte Laborergebnisse aus ResultKit (`Laborergebnisse/_Ergebnisse.json`).
- **„Abrechnung → BelegKit“ (ab 1.6, bis 1.6.1 „AufwandKit“)** öffnet BelegKit im Projekt: Zeiten, km, Spesen je Kollege, Proben aus LabelKit, Berichtsseiten und Fotos mit den Positionsnummern der Rechnung.
- **„Proben erfassen“** öffnet LabelKit direkt im Ordner `Laboraufträge`: Speichern und Laborübergaben ohne Ordnerdialog, die neueste `…_Daten.json` wird geladen.
- **Anlagen zum Gutachten (ab 1.4):** „Anlage PN 98 / Brandgeruch erstellen (Word)“ baut aus der neuesten LabelKit-Projektdatei eine `.docx` mit den PN 98-Probenahmeprotokollen (je Protokoll eine Seite) und der Brandgeruch-Tabelle (Rohbewertungen je Person). Gedacht zum Einfügen in den Bericht mit Word „Einfügen › Objekt › Text aus Datei“: Arial, direkte Formatierung, keine Kopf-/Fußzeile, A4 mit den Rändern des Berichts.
  - Werte unverändert (keine Umrechnung, keine Bewertung), leere Felder bleiben leer; verdeckte Brandgeruch-Bewertungen (Blind-Modus) werden nicht übernommen.
  - Quellenvermerk am Ende: Projektdatei, Stand, LabelKit-Version, SHA-256.
  - **PN 98-Feldbögen (ab 1.5, LabelKit ab 4.27):** vor Ort auf Papier ausgefüllte und in LabelKit übertragene Bögen erscheinen als „Übertragung des Feldbogens …“ mit allen Proben, „[unleserlich]“-Vermerken, Erfassungs- und Prüfvermerk, Änderungen nach Abschluss und den Scans aus `Feldprotokolle`. Die Prüfsumme jedes Scans wird beim Erstellen nachgeprüft (bestätigt / weicht ab / fehlt); stimmige JPEG/PNG-Scans werden verkleinert angehängt, PDF-Scans mit Prüfsumme genannt. Hinweise vor dem Erstellen bei offener Erfassung, fehlender Zweitprüfung oder fehlendem Scan.
  - Ablage in `Mitteilungen` neben dem Bericht, Dateiname ERVV-tauglich und datiert (`26-0142_Anlage-4_PN98-Brandgeruch_2026-10-16.docx`), nie überschreibend; jede Anlage wird mit beiden Prüfsummen in `Mitteilungen/_Anlagen-Protokoll.txt` vermerkt.

## Vereinbarungen zwischen den Apps

| Was | Regel |
|---|---|
| Projektordner | `<JJ>.<Nummer> <Schadenort> <Kürzel>`, z. B. `26.0123 Köln Nad`. Projektnummer, Schadenort und Kürzel kommen immer aus dem Ordnernamen (gelesen mit der Mitarbeiterliste). |
| Mitarbeiterliste | `<Archivordner>/_Spektron-Mitarbeiter.json`, `format: "spektron-mitarbeiter"`, `version: 1`, `personen: [{ ordnerKuerzel, appKuerzel, name, aktiv }]`. Nur die Projektzentrale schreibt sie. |
| Unterordner | `Fotos`, `Pläne`, `Laboraufträge`, `Laborergebnisse`, `Mitteilungen`, `Emails`, `Rechnung Labore` |
| Wer schreibt wohin | FotoKit → `Fotos` (Bilder, `_Bildumbenenner.json`, Bilddokumentation-PDF/ZIP) · PlanKit → `Pläne` (`Probenplan <Projekt>.probenplan`, exportierte Bilder) und `Mitteilungen` (Anlage Probenahme) · LabelKit → `Laboraufträge` (und Scans in `Feldprotokolle`) · ResultKit → `Laborergebnisse` (importierte Prüfberichte, `_Ergebnisse.json`) · BerichtKit → `Mitteilungen` (Word-Bericht) und `_Spektron/BerichtKit` (Angaben zum Bericht) · Projektzentrale → `_Projekt.json` und `Mitteilungen` (Anlagen, `_Anlagen-Protokoll.txt`) · BelegKit → `Abrechnung` (`Aufwand_<Kürzel>.json` je Person, `_Abrechnung.json`, Stände) und `_AufwandKit-Einstellungen.json` im Archivordner · SpesenKit → nicht ins Archiv, sondern in den eigenen Ordner `SpesenKit` je Person (`Daten/spesenkit.json`, `Spesen/<Jahr>/<Monat>/` mit PDF/ZIP der abgeschlossenen Abrechnungen, `Sicherungen/`) |
| `_Projekt.json` | `format: "mosaik-projekt"`, `version: 1`. Jede App liest frisch, ändert nur die eigenen geänderten Felder und behält unbekannte Felder. Nicht löschen oder umbenennen. |
| `_Spektron` | Alles, was ohne App nicht nutzbar ist, liegt in `<Projekt>/_Spektron/` (je App ein Unterordner; Fotos, PDF, Word, Excel und CSV bleiben in den Büro-Ordnern). Gilt für Projekte ab 26.0560 und von Hand übernommene; „Vor Spektron“ nie. Regel und Bereiche stehen in `spektron-ordner.js` (Vorlage hier, byte-gleich in LabelKit, FotoKit, ResultKit, PlanKit, BerichtKit, BelegKit, BüroKit; CI vergleicht). `SpektronOrdner.ort(projekt, bereich)` sagt, wo ein Bereich liegt – neuer Ort, sobald dort etwas liegt, `_Spektron` existiert oder das Projekt neu ist; sonst der frühere. Der Umzug (`spektron-umzug.js`, nur Projektzentrale, „⋯ Mehr › Spektron-Ordner einrichten“) kopiert, prüft, vermerkt in `_Spektron/_Umzug.json`, löscht dann; Protokoll `<Archiv>/_Spektron-Umzug.log`. |
| Gemeinsamer Browser-Speicher | IndexedDB `mosaik-suite` (v1), Store `kv`: `archiv` = Archivordner, `zuletzt` = zuletzt geöffnete Projekte (führt die Leiste), `spesenkit-ordner` = SpesenKit-Ordner der Person. Alle Apps unter `kaspersebastian83-dot.github.io` teilen ihn; da jede Person ein eigenes Windows-Profil hat, ist er persönlich. |
| Absprung | `../labelkit/?projekt=<Ordnername>` (LabelKit) · `../Bildumbenenner/?projekt=<Ordnername>` (FotoKit) · `../Probenplan/?projekt=<Ordnername>` (PlanKit, mit `&aktion=anlage` direkt zur Anlage) · `../berichtkit/#projekt=<Ordnername>&art=asbest|brand` (BerichtKit: „Asbestbericht“ / „Brandbericht“) · `../aufwandkit/?projekt=<Ordnername>` (BelegKit) · `../reisekosten-pro/` (SpesenKit, ohne Projekt) |
| Offline-Speicher | Jede App verwaltet nur Caches mit eigenem Präfix (`projektzentrale:`, `bildumbenenner:`, `probenplan:`, `aufwandkit:`, `reisekosten-pro:`; LabelKit hat keinen Service Worker). |

Felder in `_Projekt.json`: `projektnummer`, `schadenort`, `objekt`, `nutzung` (`Wohnen` | `Büro` | `Öffentlich` | `Gesundheit & Labor` | `Gewerbe/Industrie` | `Landwirtschaft`; PlanKit: Gewerbe/Industrie und Landwirtschaft → VdS-Referenz Industrie, sonst Wohn-/Büroräume), `brandgut` (optional), `auftraggeber`, `versicherer` (ab 1.37), `schadennummer`, `schadenereignis`, `schadendatum`, `ortstermin`, `auftragsdatum` (Daten `JJJJ-MM-TT`), `ortsterminUhrzeit` (optional, `HH:MM`, ab 1.68; weitere Termine: `weitereOrtstermine[].uhrzeit`), `sachverstaendiger`, `versicherungsnehmer`, `sachverstaendigerBeteiligt`, `sanierung`, `kontakte`, `notizen`, `zustaendig` (`{ kuerzel, gesetzt: "manuell", am, von }`, fehlt = wie Ordnername), `verteiler` (`{ versicherung|sachverstaendiger|versicherungsnehmer|sanierung: { an: true, versandt: "JJJJ-MM-TT" } }`), `arbeitszettel` (`{ datei, sha256, titel, eingelesen }`), `geaendert`, `geaendertMit`.

## Neue Version veröffentlichen

1. In `index.html` `APP_VERSION` erhöhen und `CHANGELOG` ergänzen.
2. Pull Request mergen; Release `vX.Y.Z` auf GitHub anlegen.
3. GitHub Pages veröffentlicht automatisch; geöffnete Apps melden „Update verfügbar“.

## Tests

Ohne Abhängigkeiten, mit Node.js aus dem Repository-Ordner:

```sh
node tests/docx.cjs     # Word-Schreiber: Paket, XML, Maskierung, Tabellen, Bilder
node tests/anlage.cjs   # Anlage PN 98 / Brandgeruch: Inhalte, Blind-Modus, Quellenvermerk, Dateinamen
node tests/arbeitszettel.cjs   # Arbeitszettel lesen: volle und knappe Zettel, Reihenfolge, kein Zettel, Datum
node tests/buero-aufgaben-gleich.cjs   # buero-aufgaben.js byte-gleich mit BüroKit (wenn ../buerokit da ist)
node tests/sw.cjs       # Service Worker: alle Offline-Dateien vorhanden, pdf.js dabei
node tests/ordnername.cjs   # Ordnername von hinten lesen: Ort, Kürzel, Hinweise, ohne Mitarbeiterliste
node tests/durchlauf.cjs    # Durchlaufzeiten: Daten, fehlende/unplausible Angaben, Median, Labore
```

Browsertest des ganzen Ablaufs (Archiv → Projekt → Anlage → Datei, Prüfsummen, Protokoll), mit Playwright:

```sh
npm install --no-save playwright && npx playwright install chromium webkit
node tests/anlage-browser.cjs chromium
node tests/anlage-browser.cjs webkit
node tests/projektansicht-browser.cjs           # kompakte Ansicht, „Ans Büro“, Rückfragen, Tastatur, Fenstergrößen, nativer Zoom
node tests/auslastung-browser.cjs chromium      # Auslastung je Person: in Bearbeitung, beim Büro, Rückfrage
node tests/arbeitszettel-browser.cjs chromium   # PDF lesen, Dialog, Speichern, Verteiler
node tests/zuletzt-browser.cjs chromium         # zuletzt geöffnete Projekte, Vorwahl beim Start
node tests/zustaendig-browser.cjs chromium      # Mitarbeiterliste, Zuständig, Meine Projekte, unlesbare Liste, Konflikt
node tests/wechsel-browser.cjs chromium         # Projektwechsel nach gescheitertem Speichern: nichts geht still verloren
node tests/team-browser.cjs chromium            # TeamKit im Rahmen (braucht ../teamkit): Knopf, Schlagzeile, Öffnen/Schließen, Esc, Fokus
node tests/unterwegs.cjs                        # Auszug fürs Handy: Ziel, Telefon, Termine, Packen, Löschen, QR-Größe
node tests/handy-browser.cjs chromium           # „Aufs Handy“: Uhrzeit, QR-Dialog, Handy-Seite, Liste, Ablauf, Löschen
```

Die Test-Arbeitszettel in `tests/fixtures/` sind frei erfunden (gleiche Form wie das Original, keine echten Daten).

GitHub führt alle Tests bei jedem Pull Request aus (`.github/workflows/tests.yml`, Chromium). Es gibt nur diesen einen Test-Workflow; zusätzliche Kompatibilitäts- und Integrations-Workflows wurden am 23.10.2026 entfernt. Wie die Datei in Word aussieht, bitte zusätzlich einmal praktisch prüfen.

## Dateien

- `index.html` – die komplette App
- `durchlauf.js` – Rechnung der Durchlaufzeiten (ohne Oberfläche, mit Node testbar)
- `unterwegs/` – Handy-Seite „Spektron unterwegs“ (`index.html`, `sw.js`, `manifest.webmanifest`) und `unterwegs-daten.js` (Auszug, Packen, Ziel der Route – auch von der Projektzentrale geladen)
- `vendor/qrcode/` – QR-Code-Bibliothek (qrcode-generator, MIT)
- `buero-aufgaben.js` – Büroaufgaben je Projekt (`_Buero`), byte-gleich mit BüroKit
- `buero/` – nur noch Weiterleitung zu BüroKit
- `vendor/pdfjs/` – pdf.js (Apache-2.0, siehe `LICENSE` dort), nur zum Lesen der Arbeitszettel; wird bei Bedarf geladen
- `tests/` – automatische Prüfungen (Node, Browser)
- `sw.js` – Service Worker: offline nutzbar, immer neueste Version wenn online
- `manifest.webmanifest`, `icon*.{svg,png}` – Installation als App
