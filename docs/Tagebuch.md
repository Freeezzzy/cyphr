# Entwicklungstagebuch Cyphr

Laufendes Protokoll: was gebaut wurde, warum so entschieden wurde, welche Alternativen es gab, wo es gehakt hat und was gut lief. Grundlage für die spätere Dokumentation. Neue Einträge kommen unten dazu. Die Einträge bis zum 23.12.2026 sind rückwirkend aus dem Chat-Verlauf zusammengetragen.

---

## Ausgangslage

- **Kurs:** Computational Thinking 4, HfG Schwäbisch Gmünd. Abgabe am 22. Januar 2027.
- **Start:** Kopie des Miro-Klons aus dem Kurs (V_07). Das Gerüst war schon da: Nuxt 4 im Frontend, Hono mit WebSockets im Backend, Supabase als Datenbank, Google-Login.
- **Idee:** Cyphr ist ein kollaborativer Beat-Maker im Browser. 2–4 Personen bauen live zusammen einen Beat. Jede Person hat eine Farbe und eigene Spuren.

### Grundsatzentscheidungen am Anfang

- **Nur das Backend spricht mit Supabase,** mit dem geheimen Schlüssel. Im Browser liegt kein Datenbank-Schlüssel, die Regeln (wer darf was) stehen an einer einzigen Stelle auf dem Server.
- **Schlüssel trägt Yannik selbst in `backend/.env` ein,** sie stehen nie im Chat und nie im Repo (`.env` ist in `.gitignore`).
- **Live-Verbindung per WebSocket:** Beim Betreten bekommt man einen Schnappschuss des Raums, danach nur noch kleine Änderungsnachrichten.
- **Monorepo mit npm workspaces** (frontend/ und backend/): ein `npm i`, ein `npm run dev` startet beides.

### Hürden beim Einrichten

| Problem | Ursache | Lösung |
|---|---|---|
| Google-Login: „permission denied for table profiles“ | Neue Supabase-Projekte geben neue Tabellen nicht automatisch für die API frei | Ausdrückliche `grant`-Zeilen für `service_role` in `schema.sql` |
| Supabase nicht erreichbar | `SUPABASE_URL` hatte `/rest/v1/` am Ende | Nur die Projekt-URL eintragen |
| „Ungültiger Ursprung“ beim Login | Redirect-URL in Google Cloud / Supabase fehlte | Ursprung und Redirect-URL eingetragen |
| Push bricht mit HTTP 401 / „RPC failed“ ab | Paket von ~1 MB über dem Puffer von git | `git config http.postBuffer 157286400` (nur in diesem Repo) |

---

## Kurswechsel: weg vom Miro-Klon

Nach dem Einrichten war das Ergebnis „wieder ein Miro-Klon und nicht das Konzept von Cyphr“. Deshalb wurde in Etappen neu gebaut. Den Anfang machte der **spielbare Kern**: Erst muss man hören und gemeinsam klicken können, dann kommen Regeln dazu. Ein Design-Council im Konzept-Modus (fünf Design-Perspektiven) hat die Richtung vorher geprüft.

### Etappe 1: Raster, Klang, Live-Sync

- **Step-Sequencer** mit synthetisierten Stock-Drums: Kick, Snare und so weiter werden aus Oszillatoren und Rauschen erzeugt. Es gibt keine Sample-Dateien, also keine Lizenzfragen und keine Ladezeit.
- **Vorlagen statt fester Startspuren:** Beim Anlegen eines Raums wählt man in einem Popup einen Drum-Stil (Reggae, Trap, Bounce, Hip-Hop, Pop, Rock, …). Das war Yanniks Änderung am Plan.
- **Abspielen nur lokal:** Jede Person spielt für sich. Über das Netz gehen nur die Noten, kein Audio.
- **Scheduler mit Vorausschau:** Alle 25 ms werden die Töne der nächsten 100 ms im Voraus geplant. Das ist das übliche Verfahren bei Web Audio, weil JavaScript-Timer allein zu ungenau sind.
- **Der Abspielkopf** wird pro Bildschirmbild direkt im DOM gesetzt (Attribut `data-now`), nicht über Vue. Sonst würde Vue bei jedem Step die ganze Oberfläche neu berechnen.
- **Hürden:**
  - Der Spalten-Name `on` ist in SQL reserviert und wurde zu `wanted` umbenannt.
  - Der Hinweis „Tippe auf ein Pad“ verschwand sofort, weil schon der Schnappschuss als „erste Note“ zählte. Jetzt verschwindet er erst beim eigenen Klick.

### Etappe 2: Besitz, Sperre, Vorschläge

- **Spuren haben Besitzer.** Eine gesperrte Spur ändert nur der Besitzer. Klicken andere, entsteht ein **Vorschlag**: gestrichelt, in der Farbe der vorschlagenden Person, mit + oder −. Der Besitzer hört Vorschläge zuerst probe und nimmt sie dann an oder lehnt sie ab.
- **Warum Vorschläge statt Verbot:** Jeder kann sich einbringen, ohne die Arbeit anderer zu zerstören.
- **Gleichzeitiges Übernehmen** entscheidet die Datenbank: Das Update gilt nur, wenn die Spur noch frei ist (`owner_id is null`). Von zwei gleichzeitigen Klicks gewinnt so genau einer.
- **Farbe nie allein:** Es gibt immer auch Initialen, Form oder gestrichelte Linien, wegen Farbfehlsichtigkeit und weil eine fünfte Person keine eigene Farbe mehr hat.

### Etappe 3: Für alle abspielen

- **Stille Mehrheit:** Jemand schlägt „Für alle abspielen“ vor, 5 Sekunden Countdown, die anderen können widersprechen. Der Vorschlag scheitert erst, wenn mehr als die Hälfte der anderen widerspricht.
- **Warum so:** Niemand wird ungefragt beschallt, aber man muss auch nicht auf alle warten.
- **Synchron trotz Netz:** Jeder Browser fragt mehrmals die Serverzeit ab und nimmt die Messung mit der kürzesten Laufzeit, weil die am genauesten ist. Gestartet wird zu einer gemeinsamen Serverzeit plus 800 ms Vorlauf. Wer später dazukommt, steigt am richtigen Step ein.
- **Persönliches Mithören an/aus:** Jede Person kann die gemeinsame Wiedergabe für sich stumm schalten.

### Etappe 4: Eigene Sounds und neue Spuren

- **Spuren hinzufügen** (Name, Sound, Länge) und den Sound der eigenen Spur wechseln.
- **Eigene Sounds hochladen:** zuerst 10 MB und 30 s erlaubt. Auf Yanniks Wunsch, weil viele Samples länger sind, jetzt **50 MB und 3 Minuten**. 50 MB ist die Obergrenze von Supabase pro Datei. Die 3 Minuten begrenzen den Speicher: Jeder Browser hält jeden Sound entpackt, etwa 23 MB pro Minute.
- **Hürde:** Hochgeladene Sounds wurden doppelt geladen, weil die Live-Nachricht vor der Antwort des Uploads ankam. Lösung: Der Browser vergibt die ID selbst und merkt sich den Sound vor dem Hochladen.

### Melodien

- **Melodische Stock-Sounds:**
  - Piano aus Samples des Salamander Grand Piano (Lizenz CC BY 3.0).
  - Synth Lead und Synth Pad werden synthetisiert.
- **Erst eine Mini-Pianoroll** (eine Oktave in der Zeile aufgeklappt). Später wurde daraus das eigene Piano-Roll-Fenster, siehe Etappe A.
- **Hürden:**
  - Die Piano-Samples kamen als HTML an, weil der Dev-Server lief, bevor es den Ordner `public/` gab. Ein Neustart hat das behoben.
  - Das Piano wurde bei jedem Fehler neu angefragt (120 Anfragen). Jetzt wird nicht mehr endlos wiederholt.

---

## Visuelle Richtung: drei Anläufe

1. **„Instrument“** (Raster als Hardware-Gerät, dunkel): Yannik fand es „viel zu brav“.
2. **Helle Frontplatte, kräftig:** abgelehnt („tut mir in den Augen weh“, das Logo passte nicht). Zurück zu dunkel (Commit 68307d0).
3. **An FL Studio orientiert**, geklärt in einer ausführlichen Fragerunde (Grill-Me):
   - Sehr nah an FL, aber erkennbar eigenständig, so wie der Miro-Klon an Miro.
   - Der Unterschied zu FL sind die **Personenfarben** und die Zusammenarbeit (Besitz, Sperre, Vorschläge).
   - Dunkel bleibt, weil die Personenfarben einen dunklen Grund brauchen.

**Lernpunkt:** Früh echte Bilder zeigen und nach der Richtung fragen, statt viel Arbeit in eine Richtung zu stecken.

---

## Etappe B: Patterns und Playlist (vor dem Look gebaut)

Erst die Funktion, dann der Look. Das war Yanniks Entscheidung („lieber erst das funktionale“).

- **Patterns** sind Abschnitte des Songs. Die Spuren gelten im ganzen Raum, die Noten gehören zu einem Pattern.
- **Länge pro Spur und Pattern** (1–64 Steps) über ein Step-Werkzeug, „weil das zum Musikproduzieren dazugehört“.
- **Pattern-Länge:** automatisch aus dem Inhalt, oder von Hand länger gesetzt (1–16 Takte).
- **Sperre pro Pattern:**
  - Eine neue Spur ist zuerst gesperrt.
  - Der Besitzer gibt eine Spur in einem Pattern frei, oder alle seine Spuren in einem ganzen Pattern.
  - Wollen mehrere gleichzeitig etwas ändern, gewinnt die letzte Änderung (last write wins).
- **Playlist:** mindestens 12 Reihen und 64 Takte, sie wächst automatisch mit dem Song. Jeder darf Clips setzen, ein Clip hat die Farbe der Person, die ihn gesetzt hat.
- **PAT/SONG:** spielt entweder das aktuelle Pattern in Schleife oder den Song.
- **Datenbank:**
  - Neue Tabellen `patterns`, `pattern_tracks` (Steps und Sperre je Spur und Pattern) und `clips`.
  - `notes` und `suggestions` haben eine `pattern_id` bekommen.
  - Bestehende Räume wurden umgezogen, ohne Noten zu verlieren (13 von 13 Noten erhalten).
- **Geprüft:**
  - Speicher-Test gegen die echte Datenbank: 12/12 Prüfungen bestanden.
  - Regel-Test des Live-Servers: 13/13.
  - Browser-Tests mit gestelltem Server für Patterns und Song.

---

## Etappe A: der FL-Look (23.12.2026)

- **Ein Bildschirm wie eine DAW:**
  - Oben die Werkzeugleiste.
  - Links der Sound-Browser: Klick hört vor, „+“ oder Ziehen legt eine Spur an.
  - Rechts ein Fenster mit drei Reitern: Channel Rack, Piano Roll, Playlist.
- **Pads 32 px** am Desktop (dichter wie FL), **44 px bei Touch**. Das steuert eine CSS-Variable `--pad`, die bei grobem Zeiger größer wird.
- **Piano Roll als eigenes Fenster:** C2–C7 mit gezeichneter Klaviatur, öffnet um C4.
- **Handy nur quer:** Hochkant erscheint „Dreh dein Handy“. Das entscheidet reines CSS (`portrait:max-md:`), nichts wird gemessen.
- **Übersicht als dichte Liste** wie der Browser in FL.
- **Logo:**
  - Zwei Runden mit je sechs Skizzen, zuerst vorläufig der Synth-Regler.
  - Endgültig **Variante 6:** Drum-Pads im Raster 3 × 4, die leuchtenden bilden ein C. Jede der vier Personenfarben kommt zweimal als Paar vor, damit es ruhig wirkt.
- **Hürden:**
  - Werkzeugleiste auf 740 px dreizeilig: Unter 1024 px zeigen die Knöpfe nur noch Icons.
  - Der eingeblendete Browser verdeckte seinen eigenen Schließen-Knopf: Er beginnt jetzt unter der Fensterleiste und schließt auch mit Escape.
  - Hot-Reload-Fehler nach dem Umbenennen von Dateien bei offener Seite: harmlos, einmal neu laden.
  - Die Screenshots im Testbrowser hingen, sobald zwei Testläufe hintereinander im selben Browser liefen: vor jedem Lauf den Browser neu starten.

---

## Wie getestet wird (gilt für alle Etappen)

- **Typprüfung** von Frontend und Backend nach jeder Änderung.
- **Backend-Tests** als kleine Skripte gegen die echte Datenbank. Die Testräume werden danach gelöscht.
- **Browser-Tests mit Playwright:**
  - Server und Login werden **gestellt (gemockt)**, weil der Testbrowser nicht eingeloggt ist.
  - Geprüft wird, welche Nachrichten der Browser sendet und wie die Seite aussieht.
- **Grenzen:** Echter Ton und zwei echte Accounts gleichzeitig lassen sich so nicht prüfen. Das muss von Hand getestet werden.

### Was gut funktioniert hat

- **Eine Etappe pro Commit,** jede getestet, bevor die nächste beginnt.
- **Regeln nur auf dem Server:** Der Browser kann nichts erzwingen, was er nicht darf.
- **Fragerunden vor großen Entscheidungen** (Grill-Me, Design-Council) haben Umwege vermieden, nach den zwei verworfenen Looks besonders deutlich.

---

## Nächster Schritt: Arbeitsweise wie FL Studio (mit den Dozenten abgesprochen)

Maus, Tastenkürzel und Größe-Ziehen sollen sich verhalten wie in FL Studio. Reihenfolge nach Yanniks Auswahl:

1. **Piano Roll:** echte Notenlängen, ziehen, Länge ändern, Rechtsklick löscht, Auswahl, Kopieren und Einfügen, Raster, Velocity.
2. **Channel Rack:** Links setzt, Rechts löscht, Ziehen malt, Mute- und Solo-LED, Kanal-Menü.
3. **Playlist:** Clip-Länge ziehen, duplizieren, Auswahl, Startposition setzen, Zoom.
4. **Tastenkürzel:**
   - Leertaste, L, F5, F6, F7, F2, F4.
   - Strg+Z nimmt **nur die eigenen Schritte** zurück, wie bei Figma oder Google Docs. Ein gemeinsames Rückgängig würde die Arbeit anderer löschen.

---

## Piano Roll wie FL Studio (23.12.2026)

**Ziel:** Das Piano Roll arbeitet wie in FL Studio. Ein Ton ist ein Balken mit Länge, und alles geht mit Maus und Tastenkürzeln.

### Was es kann

| Eingabe | Wirkung (wie FL) |
|---|---|
| Linksklick ins Leere | setzt eine Note, so lang wie die zuletzt angefasste, und behält sie „in der Hand“ zum Weiterziehen |
| Note ziehen | verschiebt sie in Zeit und Tonhöhe, mit Vorhören |
| rechtes Ende ziehen | ändert die Länge |
| Shift + Ziehen | kopiert statt zu verschieben |
| Rechtsklick / rechts ziehen | löscht, was unter der Maus ist |
| Strg + Ziehen | wählt alle Noten im Rechteck aus; eine ausgewählte Note nimmt beim Ziehen die ganze Auswahl mit |
| Strg+A / Strg+C / Strg+V / Strg+B | alles auswählen / kopieren / an derselben Stelle einfügen / direkt dahinter duplizieren |
| Entf, Escape | Auswahl löschen, Auswahl aufheben |
| ↑ ↓ (Strg: Oktave), ← → | Auswahl transponieren, verschieben |
| Taste der Klaviatur | spielt den Ton |
| Velocity-Leiste unten | Stab hochziehen = lauter; bei einer Auswahl nur die ausgewählten Noten |

### Entscheidungen

- **Die Notenlänge gilt jetzt überall.** Die Datenbank hatte die Spalten `length` und `velocity` schon, sie wurden nur nicht benutzt. Jetzt:
  - Der Server prüft beide Werte: Länge mindestens 1 und höchstens bis zum Spurende, Velocity 1–127.
  - Der Browser merkt sich beide pro Note.
  - Die Instrumente halten den Ton so lange wie die Note.
- **Verschieben = alte Note weg, neue Note dazu.** Es gibt keinen eigenen Befehl „verschieben“. Der Server kennt weiter nur „Note setzen“ und „Note löschen“. Das hält die Regeln an einer Stelle und funktioniert ohne Sonderfälle mit Sperren und Vorschlägen.
- **Gesendet wird erst beim Loslassen.** Während man zieht, ändert sich nur der eigene Bildschirm. Sonst ginge bei jedem Mauszucken eine Nachricht an alle. Ausnahme ist das Löschen mit Rechts-Ziehen: Es wirkt sofort, wie in FL.
- **Die Maus wird über dem ganzen Raster ausgewertet.** Aus der Mausposition werden Step und Tonhöhe berechnet. Vorher war jede Zelle ein eigener Button (61 Tonhöhen × bis zu 64 Steps). Das ist schneller und erlaubt Balken über mehrere Steps.

### Bewusste Abweichungen von FL (wegen Zusammenarbeit oder Zugänglichkeit)

- **Fremde gesperrte Spur:** Ein Klick wird zum **Vorschlag** („setzen“, oder „entfernen“ auf einer Note). Ziehen, Länge und Velocity gibt es dort nicht. So bleibt die Regel „gesperrt = nur Vorschläge“ einfach.
- **Tastatur-Cursor:** Ohne Auswahl bewegen die Pfeiltasten einen Cursor, und Enter setzt oder löscht eine Note. FL hat das nicht. Es ist nötig, damit das Piano Roll ohne Maus bedienbar ist, und eine Statuszeile sagt Screenreadern die Position an.
- **Raster:** Die kleinste Einheit ist ein Step (eine Sechzehntel). FL kann feiner einrasten. Die Daten speichern Steps als ganze Zahlen, feinere Raster würden ein anderes Datenmodell brauchen.
- **Die Zwischenablage gehört jeder Person selbst,** wie in FL. Sie wird nicht im Raum geteilt.

### Hürden

- **Umbau des Notenzustands:** Bisher stand pro Note nur die Velocity im Zustand. Das ist in ein eigenes Composable `useNotes` umgezogen, das Länge und Velocity speichert. Nebenbei wurde `useRoom` kürzer (unter die 200-Zeilen-Grenze).
- **Klavier und Pad klangen vorher immer einen ganzen Beat** (die Dauer war fest „1 Step × 4“). Mit echten Längen klingt eine kurze Note jetzt auch kurz, wie in FL. Beim Vorhören im Browser wird ein Beat lang gehalten, damit man den Sound gut hört.
- **Test:** Ein Klick in die Velocity-Leiste nimmt dem Raster den Fokus, danach gehen Tastenkürzel ins Leere. Ein Mensch klickt dann wieder ins Raster; im Test wurde der Fokus gesetzt.

### Geprüft

- **Speichertest gegen die echte Datenbank, 5/5:**
  - Note mit Länge und Velocity speichern.
  - Erneutes Setzen überschreibt, statt zu verdoppeln.
  - Löschen.
  - Standardwerte 1 und 100.
- **Browser-Test aller Gesten aus der Tabelle oben.** Jede Geste sendet genau die erwarteten Befehle, auf einer fremden gesperrten Spur nur Vorschläge.
- **Channel Rack und Playlist** liefern dieselben Ergebnisse wie vorher, auch die Zahl der Anschläge beim Abspielen.

---

## Etappe FL 2: Channel Rack wie in FL Studio (23.12.2026)

### Was jetzt geht

| Geste | Wirkung |
|---|---|
| Linksklick auf ein Pad | setzt oder löscht den Step |
| Links ziehen über eine Reihe | „malt“: alle überstrichenen Steps bekommen denselben Zustand wie der erste (setzen oder löschen) |
| Rechtsklick / rechts ziehen | löscht |
| Klick auf das Lämpchen links | stumm / wieder hören (nur für mich) |
| Rechtsklick auf das Lämpchen | Solo: nur diese Spur hören; nochmal = alle wieder hören |
| Drehregler Pan und Lautstärke | ziehen (100 px = ganzer Bereich), Mausrad, Pfeiltasten (Shift ×10), Doppelklick = zurücksetzen |
| Klick auf den Spurnamen | wählt die Spur aus; bei Klavier/Synth öffnet sich das Piano Roll, bei Drums hört man den Sound |
| Rechtsklick auf den Spurnamen | Menü: Umbenennen (F2), Sound wechseln, Klonen, Löschen |

### So hängt es zusammen

- `composables/usePaint.ts` wertet die Maus über dem **ganzen Raster** aus, nicht pro Pad. Beim Drücken merkt es sich Spur und Zielzustand, beim Bewegen sucht es mit `document.elementFromPoint` das Pad unter der Maus (Attribute `data-track`, `data-step`). So bleibt das Malen auf einer Reihe, auch wenn die Maus kurz in die Nachbarreihe rutscht.
- Der eigene `click` der Pads (`StepButton`) reagiert nur noch auf die **Tastatur** (`event.detail === 0`). Sonst würde ein Mausklick doppelt zählen.
- Lautstärke und Pan sind neue Spalten der Tabelle `tracks` (Migration `2026-12-23-mix.sql`, Grenzen per `check`). Der Server ändert sie nur für den Besitzer (`changeTrack` mit Bedingung auf `owner_id`) und schickt die neue Spur an alle.
- `audio/mixer.ts` baut pro Spur einen Kanal: Gain (Lautstärke im Quadrat, damit der Regler sich gleichmäßig anfühlt) → Stereo-Panner → gemeinsamer Kompressor.
- `useTrackMenu.ts` hält, welches Menü offen und welche Spur ausgewählt ist; `TrackMenu.vue` zeigt es an.

### Entscheidungen

- **Nur der Besitzer** ändert Name, Sound, Lautstärke, Pan und löscht. Bei fremden Spuren sind Regler und Menüpunkte ausgegraut, mit Begründung im Tooltip. **Klonen darf jeder**, denn der Klon gehört dann einem selbst.
- **Klonen wie in FL:** gleicher Sound, gleiche Regler, Name mit „2“, aber **ohne Noten**.
- **Stumm und Solo sind persönlich** (wie „Für mich“ abspielen). Wer bei sich Solo drückt, schaltet niemandem sonst etwas ab.
- **Lämpchen weiß statt grün wie in FL:** Grün wäre mit einer Personenfarbe verwechselbar.
- **Regler senden erst beim Loslassen** (beim Mausrad nach 300 ms Pause). Sonst ginge bei jeder Bewegung eine Nachricht an alle.
- **Löschen fragt nach** (`confirm`), weil es die Noten der Spur in allen Patterns mitlöscht und es noch kein Rückgängig gibt.

### Hürden

- **Doppelte Klicks:** Nach dem Umbau auf Malen löste ein Klick einmal das Malen und einmal den alten Button-Klick aus. Lösung: Der Button-Klick zählt nur noch für Enter/Leertaste.
- **Test mit Dialogen:** Das Testwerkzeug fängt `prompt`-Dialoge selbst ab und blockiert dann. Im Test werden `prompt` und `confirm` deshalb durch feste Antworten ersetzt.

### Geprüft

- **Speichertest gegen die echte Datenbank, 9/9:** neue Spur 80/0, Klon übernimmt Regler, Besitzer ändert Name/Lautstärke/Pan, Fremder wird abgewiesen, Datenbank lehnt Lautstärke 150 ab, Fremder kann nicht löschen, Besitzer löscht, Noten verschwinden mit, andere Spuren bleiben.
- **Browser-Test:** Malen 2–5 sendet genau vier Befehle, Abrutschen in die Nachbarreihe malt nichts; Rechts-Ziehen löscht; Ziehen von gesetztem Step löscht nur gesetzte; gesperrte fremde Spur ergibt genau einen Vorschlag; Enter setzt per Tastatur; Solo/Unsolo; Regler senden `volume 100` bzw. `pan -10`; fremde Regler gesperrt; Menü Umbenennen, F2, Klonen („Snare 2“, ohne Noten), Löschen.

---

## Etappe FL 3: Oberfläche wie FL Studio – Fenster und Menüleiste (23.12.2026)

Wunsch: „mach die ganze Nutzeroberfläche wie in FL, auch wie man auf die jeweiligen Features kommt und auch das Resizing“. Entschieden in einer Fragerunde: schwebende Fenster wie FL, deutsche Menüleiste, alle vier Arten von Größenänderung (Fenster und Browserbreite, Zoom, Clips am Rand, Spurlänge ziehen), unter 1024 px Fenster maximiert. Diese Etappe enthält Fenster, Menüleiste und Browserbreite; Zoom, Clip-Ränder und Spurlänge folgen mit Playlist und Piano Roll.

### Was jetzt geht

| Wo | Wirkung |
|---|---|
| Titelleiste ziehen | Fenster verschieben |
| Rand oder Ecke ziehen | Größe ändern (mindestens 320 × 180 px) |
| Doppelklick auf Titelleiste, Knopf ⤢ | maximieren / wiederherstellen |
| ✕ | schließen |
| Klick irgendwo ins Fenster | holt es nach vorn |
| F5 / F6 / F7 | Playlist / Channel Rack / Piano Roll: zeigen, oder schließen, wenn es schon vorne liegt (wie FL) |
| Alt+F8 | Sound-Browser ein/aus |
| Fensterknöpfe in der Werkzeugleiste | dasselbe wie die Tasten; ein Strich zeigt das vordere Fenster |
| Rechter Rand des Browsers | Breite ziehen (180–480 px), Pfeiltasten, Doppelklick = Standard |
| Menüleiste | Datei, Bearbeiten, Hinzufügen, Patterns, Ansicht – jeder Eintrag mit seiner Taste |
| Ansicht → Fenster anordnen | zurück zur ersten Anordnung |

### So hängt es zusammen

- `composables/useWindows.ts` ist das „Gehirn“: pro Fenster `open, x, y, w, h, max`, dazu die Reihenfolge (das letzte liegt oben). Beides steht im `localStorage`, also nur in diesem Browser – die Anordnung ist persönlich wie in FL und geht niemanden im Raum etwas an.
- `reframe()` ist eine reine Rechenfunktion: Startrahmen + Mausweg + welche Kanten → neuer Rahmen. Bei linker/oberer Kante bleibt die gegenüberliegende Kante stehen.
- `FloatingWindow.vue` zeichnet ein Fenster: Titelleiste, acht unsichtbare Griffe an Kanten und Ecken, Inhalt mit eigenem Scrollen.
- `RoomWorkspace.vue` misst die Arbeitsfläche, legt beim ersten Mal die Startanordnung an (Playlist füllt alles, Channel Rack schwebt darüber, Piano Roll zu) und hört auf F5/F6/F7/Alt+F8.
- `useMenus.ts` beschreibt die Menüs als Daten; `MenuBar.vue` zeigt sie an. Jeder Eintrag ruft dieselbe Funktion wie der Knopf woanders – dafür sind die Pattern-Aktionen aus dem Pattern-Picker nach `usePatternActions.ts` umgezogen.
- Das alte `useRoomView` (welcher Tab) ist weg; `useRoll().show()` öffnet jetzt das Piano-Roll-Fenster.

### Entscheidungen

- **Kleine Bildschirme:** Unter 1024 px ist kein Platz für schwebende Fenster. Dann füllt das vordere Fenster die Fläche, und seine Titelleiste zeigt die drei Fenster als Reiter. Die Menüleiste wird ein einzelner „Menü“-Knopf mit allen Menüs untereinander.
- **Ein Fenster darf teilweise aus der Fläche hängen** (wie in FL), aber die Titelleiste bleibt immer erreichbar.
- **Menü „Hilfe“ fehlt noch.** Es kommt mit der Tastenkürzel-Etappe, damit es dort eine echte Übersicht der Kürzel zeigt.
- **Bearbeiten-Einträge beziehen sich auf die ausgewählte Spur** (Klick auf den Namen im Channel Rack), wie in FL. Ohne Auswahl oder bei fremden Spuren sind sie ausgegraut.
- **Fenster schließen heißt nicht löschen:** Geschlossene Fenster verlieren nur ihre Scrollposition, die Daten bleiben.

### Hürden

- **Griffe an den Kanten wurden abgeschnitten:** Sie ragten 4 px über den Rand, das Fenster schneidet aber alles ab (`overflow-hidden`). Lösung: Griffe liegen innen am Rand.
- **Browser verdeckte seinen eigenen Knopf** (wie schon einmal in Etappe A): Auf kleinen Bildschirmen liegt der Knopf jetzt in der Titelleiste des Fensters, also beginnt der Browser darunter.
- **Alte Tests klickten auf Reiter**, die es auf großen Bildschirmen nicht mehr gibt. Sie benutzen jetzt F5/F6/F7 – also genau das, was auch Menschen tun.

### Geprüft

- **Browser-Test Fenster:** Startanordnung, F7 öffnet „Piano Roll – Keys“ oben, F6 holt nach vorn und schließt beim zweiten Mal, Verschieben um 100/100 px, Größe an der Ecke (−200/+53), Mindestbreite 320 hält, Maximieren und Wiederherstellen, Anordnung bleibt nach Neuladen.
- **Menüleiste:** Ansicht zeigt Häkchen für offene Fenster, ← wechselt zu „Patterns“, Zeigen auf „Datei“ wechselt das offene Menü, Escape schließt, Bearbeiten ohne ausgewählte Spur ist ausgegraut, „Fenster anordnen“ stellt die Startanordnung her.
- **Browserbreite:** Ziehen um 100 px → 340 px; Alt+F8 versteckt und zeigt ihn.
- **740 × 360:** ein Fenster, Reiter wechseln, Menü-Knopf zeigt alle Menüs.
- **Alle früheren Tests** (Channel Rack, Piano Roll, gesperrte Spur, Playlist) liefern dieselben Ergebnisse wie vorher.

---

## Etappe FL 4: Playlist wie in FL Studio (23.12.2026)

### Was jetzt geht

| Geste | Wirkung |
|---|---|
| Linksklick ins Leere | setzt das aktuelle Pattern; wer gleich weiterzieht, verschiebt den neuen Clip |
| Clip ziehen | verschiebt ihn (sind mehrere ausgewählt: alle) |
| Shift + Clip ziehen | verschiebt eine **Kopie**; das Original bleibt |
| Rechter Rand eines Clips ziehen | Länge in Takten: länger wiederholt das Pattern, kürzer schneidet es ab |
| Rechtsklick / rechts ziehen | löscht alles, was die Maus berührt |
| Strg + Ziehen | Rechteck-Auswahl |
| Strg+A / Strg+B / Entf / Escape | alles auswählen / Auswahl dahinter duplizieren / löschen / Auswahl aufheben |
| Klick auf einen Clip (ohne Ziehen), Enter | öffnet sein Pattern |
| Pfeiltasten auf einem Clip | verschieben (mit der Auswahl) |
| Klick auf die Taktzahlen | Startmarke: „Für mich“ im SONG-Modus spielt ab hier |
| Strg + Mausrad (oder Trackpad-Pinch) / Alt + Mausrad | Takte breiter/schmaler / Reihen höher/niedriger; die Stelle unter der Maus bleibt stehen |
| Lange drücken (nur Touch) | löscht einen Clip |

### So hängt es zusammen

- **Neue Spalte `clips.length`** (Migration `2026-12-23-clip-length.sql`): Takte, `null` = so lang wie das Pattern. So folgen alte Clips weiter ihrem Pattern, wenn das länger wird. Zieht man einen Clip genau auf Patternlänge zurück, wird wieder `null` gespeichert.
- `usePlaylist.clipBars(clip)` ist die eine Stelle, die die Länge eines Clips kennt. Songlänge, Zeichnen und Abspielen benutzen sie.
- `useArrangement`: Ist ein Clip länger als sein Pattern, rechnet die Wiedergabe `(Schritt im Clip) % (Schritte des Patterns)` – das Pattern beginnt einfach wieder von vorn.
- `usePlaylistEditor.ts` hat die Mausgesten (wie `useRollEditor` beim Piano Roll), `usePlaylistKeys.ts` die Tasten, `useZoom.ts` den Zoom. `useZoom` ist allgemein gehalten, weil das Piano Roll ihn als Nächstes auch bekommt.
- Die Startmarke (`songStart`) ist persönlich, wie in FL. `useTransport.playMine` beginnt beim Schritt `Startmarke × 16`.

### Entscheidungen

- **Gesendet wird erst beim Loslassen** (wie im Piano Roll). Ausnahmen: Setzen eines Clips per Klick und Rechts-Löschen wirken sofort – genau wie in FL.
- **Lange drücken löscht nur noch auf Touch.** Mit der Maus hätte es sich mit dem Ziehen und der Auswahl gebissen; Rechtsklick ist dort der FL-Weg.
- **Abweichung von FL – linker Rand:** In FL kann man Clips auch am linken Rand kürzen (dann beginnen sie mitten im Pattern). Das bräuchte eine zweite Spalte (Versatz) und ist für Cyphr nicht nötig; nur der rechte Rand ändert die Länge.
- **Abweichung – „Für alle“ spielt den Song von vorn.** Die Startmarke gilt nur für „Für mich“, weil jede Person ihre eigene Marke hat und unklar wäre, wessen gilt.

### Hürden

- **Zoom und Scrollen:** Wird erst gescrollt und dann gezoomt, schneidet der Browser die Scrollposition auf die alte Breite ab. Lösung: neue Größe setzen, auf das Neuzeichnen warten (`nextTick`), dann scrollen.
- **Auswahl beim Loslassen leer:** Das Rechteck wurde aus dem Zieh-Zustand berechnet, der in dem Moment schon gelöscht war. Lösung: Rechteck vorher merken.
- **`Strg + Mausrad` zoomt sonst die ganze Webseite.** Der Zoom verhindert das (`preventDefault`) nur über der Playlist.

### Geprüft

- **Speichertest gegen die echte Datenbank, 6/6:** Vorlagen-Clip hat Länge `null`, Länge speichern, ändern, zurück auf `null`, Datenbank lehnt 0 ab, Löschen.
- **Browser-Test aller Gesten:** Klick setzt (a@3/8), Setzen+Ziehen verschiebt den neuen Clip (4/10 → 4/12), Rand +2 Takte → Länge 3, Shift-Kopie (Original bleibt), Strg-Rechteck wählt x und y, Ziehen bewegt beide, Strg+B dupliziert sie hinter sich, Entf löscht 2, Rechts-Ziehen löscht genau die berührten Clips, Startmarke Takt 5 → Abspielkopf beginnt bei Takt 5, Strg-/Alt-Mausrad zoomen, Pfeiltaste verschiebt.
- **Alter Playlist-Test** liefert dieselben Werte, auch die Zahl der Anschläge beim Abspielen (Song 2, Pattern 4).

---

## Pattern-Liste rechts (23.12.2026)

Wunsch: „mach die Patterns rechts und mach sie collapsable, dass man sieht, was alles in dem Pattern ist“. Geklärt: eigene Leiste rechts (wie der Sound-Browser links), aufgeklappt mit Spuren und Mini-Vorschau, das Auswahlfeld oben bleibt.

### Was jetzt geht

- Rechts steht jedes Pattern mit der Farbe seiner Erstellerin/seines Erstellers, den Initialen der Leute, die gerade darin sind, und seiner Länge.
- **Klick** auf den Namen: an diesem Pattern arbeiten (wie im Auswahlfeld oben).
- **Pfeil** davor: auf- und zuklappen. Aufgeklappt steht jede Spur, die in diesem Pattern Noten hat, mit Besitzerfarbe und einer kleinen Zeile ihrer Noten. Leere Patterns zeigen „Noch keine Noten“.
- **In die Playlist ziehen:** setzt das Pattern genau dort ab, wo man loslässt (wie FLs Pattern-Picker).
- **+** legt ein neues Pattern an.
- Die Breite lässt sich am linken Rand ziehen; ein- und ausblenden über den Knopf mit den Ebenen in der Werkzeugleiste oder Ansicht → Pattern-Liste.

### So hängt es zusammen

- Aus `BrowserPane` wurde `SidePane.vue`: eine Leiste für links **oder** rechts, mit ziehbarer Breite und Overlay auf kleinen Bildschirmen. Sound-Browser und Pattern-Liste benutzen dieselbe Komponente – auf der rechten Seite wirkt das Ziehen nur andersherum.
- `PatternList.vue` zeigt die Liste, `PatternContents.vue` den aufgeklappten Inhalt. Der Inhalt wird aus denselben Noten (`allNotes`) berechnet wie alles andere; es gibt keine neuen Daten auf dem Server.
- `usePatternVisitors.ts`: wer in welchem Pattern ist und welche Farbe ein Pattern hat. Vorher stand das nur im Auswahlfeld; jetzt teilen sich Auswahlfeld und Liste den Code.

### Entscheidungen

- **Rechts statt links wie in FL:** Links ist schon der Sound-Browser. So bleibt die Zuordnung klar: links Klänge, rechts Patterns.
- **Nur Spuren mit Noten** werden aufgeklappt gezeigt. Sonst stünden in jedem Pattern alle 16 möglichen Spuren, und man sähe den Unterschied zwischen den Patterns nicht mehr.
- **Die Vorschau zeigt Schritte, nicht Tonhöhen:** ein Strich pro Schritt, auf dem etwas klingt. Für eine Übersicht reicht das; die Tonhöhen sieht man im Piano Roll.

### Geprüft

- Browser-Test: Liste sichtbar, aktuelles Pattern ist aufgeklappt und zeigt Kick, Snare, Hi-Hat, Keys mit der richtigen Zahl an Schritten; Hook zeigt „Noch keine Noten“; Zuklappen; Klick wechselt das Pattern (Auswahlfeld oben zeigt es auch); + legt ein Pattern an; Ziehen in die Playlist setzt es auf Reihe 3, Takt 6; Breite ziehen; Ein-/Ausblenden.
- Der Fenster-Test läuft weiter. Ein bewusst über den Rand geschobenes Fenster reicht jetzt unter die Pattern-Liste – wie in FL darf ein Fenster hinausragen.

---

## Zoom im Piano Roll (23.12.2026)

- **Strg + Mausrad** (oder Trackpad-Pinch) macht die Schritte breiter oder schmaler (10–96 px), **Alt + Mausrad** die Tonhöhen-Reihen höher oder niedriger (12–40 px). Die Größe bleibt in diesem Browser gespeichert.
- Es ist dasselbe `useZoom` wie in der Playlist. Neu: Es rechnet ab dem Anfang des Rasters (`data-zoom-origin`), nicht ab dem Fensterrand. Die Klaviatur links (bzw. die Reihennamen in der Playlist) wächst nämlich nicht mit; sonst wanderte die Stelle unter der Maus um deren Breite weg.
- Auf Touch-Geräten beginnt der Zoom wie bisher mit größeren Zellen (40 × 28 px).

### Hürde: abgeschnittene Kopfzeilen

Nach dem Zoomen und Scrollen war die Kopfzeile von Piano Roll und Playlist links abgeschnitten („ys“ statt „Spur Keys“). Gemessen: Die Kopfzeile war mit ihrem langen Hinweistext 1016 px breit, das Fenster nur 938 px. Ein `sticky`-Element kann nur so weit mitwandern, wie sein Elternelement reicht – also wurde es abgeschnitten.

Lösung: Jedes Fenster ist jetzt ein CSS-Container (`@container`), und die Kopfzeilen sind höchstens `100cqw` breit, also so breit wie das sichtbare Fenster. Dann bricht der Text um. In der Playlist kleben Kopfzeile und Taktleiste jetzt als ein Block oben, damit sich die Taktleiste nicht unter eine zweizeilige Kopfzeile schiebt.

### Geprüft

- Zoom-Test: Strg + Mausrad → Schrittbreite 28 → 62 px, Alt + Mausrad → Reihenhöhe 20 → 40 px; die Tonhöhe unter der Maus bleibt exakt (59,15 vorher und nachher). Horizontal kann das Fenster nur so weit scrollen, wie der Inhalt breiter ist – ein Takt passt fast ganz hinein, deshalb verschiebt sich die Stelle dort leicht. Ein Klick nach dem Zoomen trifft die richtige Zelle; nach Neuladen ist der Zoom noch da.
- Gemessen nach der Korrektur: Kopfzeile 938 px = Fensterbreite.
- Piano-Roll- und Playlist-Tests liefern dieselben Werte wie vorher.

---

## Playlist nach FL-Vorbild, Teil 1: Aufbau (23.12.2026)

Anlass: ein Screenshot von FLs Playlist von dir. Entschieden: Pattern-Liste wie FL **in** die Playlist (links), Spurköpfe, Werkzeuge, Clips und Übersichtsleiste wie FL, Kopfleiste einzeilig. Die Pattern-Liste rechts von vorhin ist damit wieder weg – das ist die Folge davon, dass wir erst danach das FL-Bild verglichen haben.

### Was sich ändert

- **Pattern-Liste links im Playlist-Fenster** (wie FLs Picker): dieselbe Liste wie vorher, Breite am rechten Rand ziehbar, ein-/ausblenden mit dem Knopf oben links in der Playlist oder Ansicht → Pattern-Liste in der Playlist. Die Anordnung scrollt jetzt für sich, die Liste bleibt stehen.
- **Spurköpfe wie FL:** „Spur 1“, „Spur 2“ … mit einem Lämpchen rechts. Das Lämpchen schaltet die Spur **für mich** stumm (wie das Lämpchen im Channel Rack). Am unteren Rand eines Spurkopfs ziehen macht alle Spuren höher oder niedriger.
- **Clips wie FL:** dunkler Körper, Noten hell, die Personenfarbe nur noch im Namensstreifen mit Pattern-Symbol.
- **Clips stummschalten** (für alle, kommt mit dem Stumm-Werkzeug in Teil 2): neue Spalte `clips.muted`. Ein stummer Clip ist blass, sein Name durchgestrichen, und er klingt nicht.

### Entscheidungen

- **Spur stumm = persönlich, Clip stumm = für alle.** Das Lämpchen ist wie Kopfhörer: Ich will etwas kurz nicht hören. Das Stumm-Werkzeug ändert den Song selbst, also sehen und hören es alle.
- **Alle Spuren gleich hoch.** In FL kann jede Spur eine eigene Höhe haben. Hier ändert das Ziehen alle Spuren zusammen (wie Alt + Mausrad). Einzelhöhen hätten jede Berechnung „welche Spur liegt unter der Maus“ verkompliziert. Damit der Rand trotzdem genau unter der Maus bleibt, wächst jede Spur um (Mausweg) ÷ (Nummer der Spur).
- **Breite ziehen** gibt es jetzt an drei Stellen (Sound-Browser, Pattern-Liste, später mehr). Deshalb steckt die Logik in `useDragWidth.ts` und der Griff in `WidthHandle.vue`.

### Geprüft

- Speichertest gegen die echte Datenbank, 8/8 (neu: Vorlagen-Clip ist nicht stumm, Stumm speichern).
- Browser-Test: Pattern-Liste im Fenster (Aufklappen, Klick, +, in die Playlist ziehen, Breite 200 → 279 px, ein/aus), Spur 2 per Lämpchen stumm, Spurhöhe 44 → 75 px per Ziehen.

---

## Playlist nach FL-Vorbild, Teil 2: Werkzeuge und Übersichtsleiste (23.12.2026)

### Was jetzt geht

| Werkzeug (Taste) | Linke Maustaste |
|---|---|
| Stift (P) | wie bisher: setzen, verschieben, Shift kopiert, rechter Rand ändert die Länge |
| Pinsel (B) | Ziehen malt das Pattern immer wieder lückenlos hintereinander |
| Löschen (D) | Klick oder Ziehen löscht |
| Stumm (T) | Klick schaltet einen Clip stumm/laut (für alle); Ziehen gibt allen berührten Clips denselben Zustand |
| Auswahl (E) | Ziehen wählt aus (mit jedem Werkzeug geht das auch mit Strg + Ziehen) |
| Zoom (Z) | Klick zoomt hinein, Rechtsklick hinaus |

Die rechte Maustaste löscht in jedem Werkzeug (außer Zoom), wie in FL. Die Tasten wirken, wenn die Playlist den Fokus hat. Neben den Werkzeugen steht ein Hinweis zum gewählten Werkzeug (FL zeigt das in seiner Hinweisleiste).

**Übersichtsleiste** über den Taktzahlen: der ganze Song in klein, ein Rahmen zeigt den sichtbaren Ausschnitt. Rahmen ziehen scrollt, ein Ende ziehen zoomt (das andere Ende bleibt stehen), Klick daneben springt dorthin.

### So hängt es zusammen

- `usePlaylistTool.ts`: welches Werkzeug ich halte (persönlich) und die Liste der Werkzeuge mit Taste und Hinweis. Daraus bauen sich die Knöpfe (`PlaylistTools.vue`) und die Tasten (`usePlaylistKeys.ts`).
- `usePlaylistEditor.ts` fragt beim Drücken das Werkzeug ab und kennt zwei neue Gesten: **Malen** (merkt sich, wo der nächste Clip hinkommt, und setzt so viele, wie die Maus weit gezogen wird) und **Stumm** (merkt sich, welche Clips schon dran waren, damit ein Clip beim Hin- und Herziehen nicht flackert).
- Das Zoom-Werkzeug benutzt `useZoom.zoomAt`, dieselbe Rechnung wie das Mausrad.
- `PlaylistOverview.vue` liest den Scroll der Playlist mit `useScroll` und rechnet zwischen Takten und Pixeln der Leiste um. Beim Zoomen über die Enden wird die Taktbreite so gesetzt, dass genau der gezogene Bereich ins Fenster passt.

### Bewusst weggelassen

- **Schneiden (C) und Slip (S)** aus FL: Beide brauchen einen Versatz im Pattern (ein Clip beginnt mitten im Pattern), den Cyphr nicht speichert – siehe Etappe Playlist, „linker Rand“.
- **Wiedergabe-Werkzeug (Y)**: In Cyphr startet man über die Startmarke auf den Taktzahlen.

### Hürde: springendes Raster

Beim ersten Test landeten Clips eine Spur zu tief, und Klicks trafen nichts. Ursache: Der Hinweistext ist je nach Werkzeug unterschiedlich lang. Ein langer Text brach in eine zweite Zeile um und schob das ganze Raster nach unten – genau zwischen Messen und Klicken. Für Menschen wäre das genauso störend. Lösung: Die Werkzeugzeile ist immer einzeilig; ein zu langer Hinweis wird mit „…“ gekürzt und steht ganz im Tooltip.

### Geprüft

- Werkzeug-Test: Taste B wählt den Pinsel; Pinsel von Takt 11 bis 15 malt 5 Clips; Löschen-Klick löscht; Stumm-Klick und Stumm-Ziehen senden `muted` (die Beschriftung sagt „stumm“); Auswahl-Ziehen wählt 3; Zoom ×1,5 und zurück; Rechtsklick löscht im Stift; Übersichtsleiste scrollt und zoomt (×1,98).
- **Klang-Test** (Anschläge gezählt, 240 BPM): stummer Clip 0, normaler Clip 1, Clip mit 3 Takten Länge 3 → zusammen 4; mit stumm geschalteter Spur 2 → 3. Damit ist auch das Wiederholen eines verlängerten Clips jetzt nachgewiesen, nicht nur ausgerechnet.
- Alter Playlist-Test: gleiche Werte.

---

## Kopfleiste wie FL Studio (23.12.2026)

- **Zeile 1** in FLs Reihenfolge: Zurück, Logo, Menüleiste, **PAT/SONG** (jetzt vor dem Abspielen, wie in FL), Abspielen „Für mich“, „Für alle“, Tempo und die neue **Zeitanzeige**.
- **Zeile 2:** Raumname (bei FL der Projektname), Fensterknöpfe, Pattern-Feld.
- **Zeitanzeige** (`SongTime.vue`): Takt:Schlag:Step im selben dunklen Display wie das Tempo. Beim Abspielen schreibt `useTransport` die Ziffern direkt ins Element – wie die Abspielköpfe, damit Vue nicht 60-mal pro Sekunde neu zeichnen muss. Im Stillstand zeigt sie, wo das Abspielen beginnen würde (Startmarke im SONG-Modus, sonst 1:1:1).
- **Kleinere Bildschirme:** Zwischen 1024 und 1280 px zeigen die Abspielknöpfe nur ihre Symbole und das Logo fehlt, sonst bräche die erste Zeile um. Unter 1024 px ist alles eine Zeile, und das Pattern-Feld rückt nach oben (dort gibt es keine zweite Zeile).

### Geprüft

- Zeitanzeige: im Stillstand 1:1:1, nach 1,3 s bei 240 BPM 2:1:4 (1 Takt = 1 s).
- Screenshots bei 1440, 1024 und 740 px: zwei Zeilen bzw. eine Zeile, nichts bricht um.
- Fenster- und Menü-Test: gleiche Werte wie vorher.

---

## Spurlänge per Ziehen (23.12.2026)

- **Griff hinter dem letzten Step** (`StepsHandle.vue`): Wie das Lang-Ziehen in FL. Nach rechts ziehen gibt der Spur mehr Steps in diesem Pattern, nach links weniger (1 bis 64). Ein Doppelklick setzt sie auf 16 zurück.
- **Vorschau beim Ziehen:** Ein gestrichelter Rahmen zeigt die Steps, die dazukommen (hell) oder wegfallen (rot), dazu ein Schild „20 Steps“. Gesendet wird erst beim Loslassen und nur einmal. So bekommen die anderen nicht bei jedem Pixel eine Nachricht.
- **Rechnung:** Ein Step ist so breit wie ein Pad plus 2 px Abstand. Alle vier Steps kommen noch 6 px Gruppenabstand dazu, im Schnitt also 1,5 px pro Step. Die Mausstrecke geteilt durch (Pad + 3,5 px), gerundet, ergibt die Änderung. Die Pad-Breite wird beim Anfassen gemessen, damit es auch auf Touch-Geräten mit größeren Pads stimmt.
- **Rechte:** Den Griff sieht nur, wer die Spur hier bearbeiten darf. Bei einer gesperrten fremden Spur fehlt er, genau wie das Zahlenfeld dort ausgegraut ist.
- **Das Zahlenfeld bleibt** am Zeilenende. Der Griff ist nur für die Maus und für Screenreader versteckt; mit der Tastatur geht es weiter über das Feld.

### Hürde

Im ersten Test kam beim Loslassen scheinbar keine Nachricht an. Der Griff funktionierte aber: Der Test las die Nachrichten sofort nach dem Loslassen, und die WebSocket-Nachricht kommt einen Moment später an. Mit 200 ms Wartezeit im Test stimmt es. Außerdem wurde das Schild am Fensterrand abgeschnitten; es hängt jetzt rechts am Griff und wächst nach links.

### Geprüft

- Test `steps.js`: Griff bei Kick und Hi-Hat, keiner bei der gesperrten Snare. Die Vorschau zeigt „20 Steps“. +4 Steps sendet `steps: 20`, −6 sendet `steps: 10`, ein Klick ohne Ziehen sendet nichts, ein Doppelklick bei schon 16 Steps sendet nichts.
- Alter Channel-Rack-Test (`paint.js`): gleiche Werte. Typprüfung sauber.

---

## Playlist-Optik wie FL, Feinschliff (23.12.2026)

Verglichen mit einem Screenshot der Playlist fehlten zu FL noch: lesbare Clip-Namen, eine echte Notenvorschau, eine Übersichtsleiste mit Inhalt und eine feinere Einteilung beim Hineinzoomen.

- **Notenvorschau im Clip** (`PlaylistClip.vue`): Wie in FL hat jede Spur und jede Tonhöhe eine eigene Zeile (höhere Töne oben, Spuren in der Reihenfolge des Channel Racks), und jede Note ist so lang, wie sie klingt. Vorher stand eine Zeile pro Spur und jede Note war einen Step lang, eine Melodie sah also aus wie ein Strich. Die Zeilen werden höchstens 3 px dick, damit ein Pattern mit vielen Tönen nicht zu einem Block verschwimmt.
- **Clip-Name:** Ist ein Clip schmaler als 64 px (ein Takt bei normalem Zoom), fällt das Pattern-Symbol weg, damit der Name Platz hat („Strophe“ statt „Strop“).
- **Übersichtsleiste:** Jeder Clip ist ein kleiner Block in der Farbe der Person, die ihn gesetzt hat; stumme Clips sind blass. Vorher waren es graue 1-px-Striche, die man kaum sah.
- **Schlaglinien:** Ab 32 px pro Takt zeigt das Raster ganz schwache Linien für jeden Schlag, wie FL beim Hineinzoomen. Bei kleinerem Zoom würden sie nur flimmern.
- **Bewusst gleich gelassen:** die Lämpchen der Spuren. Sie sehen aus wie im Channel Rack und bedeuten dasselbe (für mich stumm).

### Geprüft

- Screenshots mit Schlagzeug-Pattern und Melodie (verschiedene Längen und Tonhöhen), normal und hineingezoomt.
- Werkzeug-Test (`tools.js`) und Playlist-Test (`playlist.js`): gleiche Werte wie vorher. `place` ist in beiden Ständen leer, weil der Test die Nachricht liest, bevor sie ankommt; der Clip erscheint in der nächsten Zeile.
- Typprüfung sauber.

---

## Tastenkürzel wie FL und Rückgängig nur für eigene Schritte (23.12.2026)

### Was jetzt geht

| Taste | Wirkung |
|---|---|
| Leertaste | Abspielen / Stopp für mich (PAT oder SONG, wie gewählt) |
| L | PAT / SONG umschalten |
| F4 | neues leeres Pattern (wie FL) |
| F5 / F6 / F7, Alt+F8 | wie bisher: Fenster und Sound-Browser |
| Strg+Z | meine letzte Änderung an Noten oder Clips zurücknehmen, Schritt für Schritt |
| Strg+Shift+Z oder Strg+Y | wiederherstellen |

Dazu: **Bearbeiten → Rückgängig / Wiederherstellen** (ausgegraut, wenn es nichts gibt), F4 steht bei **Patterns → Neues Pattern**, und das neue Menü **Hilfe → Tastenkürzel** zeigt alle Tasten und Mausgesten des Raums. Auf dem Mac geht statt Strg auch Cmd.

### Entscheidungen (in einer Fragerunde mit dir)

- **Mehrstufig** (Strg+Z zurück, Strg+Shift+Z / Strg+Y vor), nicht das alte FL-Hin-und-Her. So kennen es die meisten, und so arbeitet auch neueres FL.
- **Nur Noten und Clips.** Das sind die häufigsten Änderungen. Spur-Einstellungen, Patterns und Spuren anlegen/löschen bleiben außen vor; ein gelöschtes Pattern wiederherzustellen hieße, alle seine Noten und Clips mitzuspeichern.
- **Konflikt = überspringen.** Hat jemand anderes dieselbe Note oder denselben Clip nach mir verändert, wird diese Änderung ausgelassen, und unten erscheint kurz „Nichts (bzw. Nicht alles) rückgängig gemacht: jemand anderes hat es inzwischen geändert.“ Das folgt der Leitregel: Rückgängig löscht nie die Arbeit anderer. Genauso, wenn ich die Spur inzwischen nicht mehr direkt bearbeiten darf (fremde, gesperrte Spur) oder das Pattern gelöscht ist.
- **Leertaste spielt immer**, wie in FL, auch wenn gerade ein Pad oder eine Note den Fokus hat. Mit der Tastatur setzt man Pads und Noten deshalb mit Enter (im Piano Roll ging vorher auch die Leertaste). In Textfeldern, Menüs und Dialogen behält die Leertaste ihre normale Bedeutung.
- **Während „Für alle“ läuft, tun Leertaste und L nichts.** Für alle stoppen ist absichtlich ein Knopf, damit es niemand aus Versehen mit der Leertaste tut.

### So hängt es zusammen

- `useUndo.ts` hat zwei Stapel: was ich zurücknehmen kann (`past`) und was ich wiederherstellen kann (`future`). Jede Änderung merkt sich **vorher** und **nachher**. Aufgezeichnet wird an genau zwei Stellen: `useNotes.set` (alle meine Noten, egal ob Channel Rack oder Piano Roll) und `usePlaylist` (Clip setzen, ändern, entfernen). Änderungen der anderen kommen über andere Wege (`apply`, `receive`) und werden deshalb nie aufgezeichnet.
- **Ein Schritt = eine Geste.** Solange die Maustaste gedrückt ist, landet alles im selben Schritt (ein Pinselstrich über vier Pads = ein Strg+Z). Ohne gedrückte Maus endet der Schritt direkt nach der Aktion (`queueMicrotask`), so dass z. B. Strg+B mit mehreren Clips auch ein Schritt ist. Wird dieselbe Note in einer Geste mehrmals geändert, bleibt ihr erstes „vorher“ stehen.
- **Rückgängig** prüft für jede Änderung: Ist es jetzt noch genau so, wie ich es hinterlassen habe („nachher“)? Nur dann wird „vorher“ wiederhergestellt – über dieselben Funktionen wie beim normalen Bearbeiten, also bekommen die anderen es live mit. Liegt die Note in einem anderen Pattern, wird dieses Pattern angezeigt, damit man die Änderung sieht.
- `useUndoActions` ist von `useUndo` getrennt, weil `useNotes` und `usePlaylist` über `useUndo` aufzeichnen, das Zurücknehmen aber wiederum `useNotes` und `usePlaylist` braucht. In einer Datei hätten sie sich gegenseitig aufgerufen.
- `useRoomKeys.ts` sammelt alle Tasten, die überall im Raum gelten (die F-Tasten sind aus `RoomWorkspace.vue` hierher umgezogen). Die Tasten, die nur in einem Fenster gelten, bleiben dort (`usePlaylistKeys`, `useRollKeys`, Channel Rack).
- `utils/shortcuts.ts` ist die Liste für den Hilfe-Dialog (`ShortcutsDialog.vue`). Sie muss von Hand mit den Tasten übereinstimmen.

### Hürde

Eine Leertaste auf einem fokussierten Knopf löst den Knopf erst beim **Loslassen** aus. Die Leertaste nur beim Drücken abzufangen, hätte also trotzdem das Pad umgeschaltet. Deshalb wird auch das Loslassen der Leertaste abgefangen. Außerdem hört `useRoomKeys` in der „Capture“-Phase, also bevor das Piano Roll die Taste bekommt.

### Geprüft

- Test `keys.js`: Klick auf Kick 1, dann Pinselstrich über Kick 2–5; Strg+Z nimmt den Strich (2–5) zurück, nochmal Strg+Z den Klick; Strg+Shift+Z und Strg+Y stellen beides wieder her. Hi-Hat 1 gesetzt, danach von „Mia“ gelöscht: Strg+Z sendet nichts und zeigt den Hinweis. Leertaste mit fokussiertem Pad spielt und stoppt, ohne das Pad zu ändern. L schaltet SONG ein und aus. F4 legt „Pattern 3“ an. Clip setzen, dann verschieben: Strg+Z schiebt ihn zurück, nochmal Strg+Z entfernt ihn. Bearbeiten → Rückgängig ist aktiv; Hilfe → Tastenkürzel öffnet den Dialog, Escape schließt ihn.
- Alte Tests (`windows.js`, `roll.js`, `paint.js`, `tools.js`, `playlist.js`): gleiche Werte; neu ist nur „Hilfe“ in der Menüliste. `playheadBar` zeigt auf diesem Rechner 4,0625 statt 4, auch mit dem alten Code – das ist Wartezeit im Test, kein Fehler.
- Typprüfung sauber.

---

## Fenster maximiert und „aktives Fenster“ (23.12.2026)

Wunsch: Fenster standardmäßig maximiert, „umgekehrt zu FL nicht am Anfang schwebend, sondern schon am Platz“, und die Tasten eines Fensters sollen nicht erst nach einem Klick ins Raster wirken.

- **Startanordnung** (erster Besuch und Ansicht → Fenster anordnen): Playlist und Channel Rack offen und maximiert, das Channel Rack vorne; das Piano Roll ist zu und öffnet sich ebenfalls maximiert. Gewechselt wird mit F5/F6/F7 oder den Fensterknöpfen. Ein Doppelklick auf die Titelleiste macht ein Fenster schwebend, mit der bisherigen Startgröße. Wer schon eine eigene Anordnung im Browser hat, behält sie, bis er „Fenster anordnen“ wählt.
- **Aktives Fenster wie in FL:** Das vorderste Fenster ist das aktive; nach vorne kommt es durch einen Klick hinein oder, neu, wenn man es mit Tab betritt. Seine Tasten wirken überall, z. B. T direkt nach einem Klick auf einen Werkzeug-Knopf. Vorher hörten Playlist und Piano Roll nur, wenn ihr Raster selbst den Fokus hatte.
- `useWindowKeys(id, handler)` hängt die Tasten eines Fensters an die ganze Seite, ruft sie aber nur, wenn dieses Fenster vorne liegt. Ausgenommen sind Bedienelemente mit eigenen Tasten: Textfelder, Menüs, Dialoge, Drehregler und Breitengriffe. Die Raumtasten (Leertaste, L, Strg+Z …) kommen vorher dran (`useRoomKeys`).
- **Ausnahme Piano-Roll-Cursor:** Pfeiltasten ohne Auswahl und Enter bewegen bzw. benutzen den Tastatur-Cursor. Der ist nur sichtbar, wenn das Raster den Fokus hat; deshalb wirken diese Tasten nur dort. Sonst setzte Enter eine Note an einer unsichtbaren Stelle.
- Im Channel Rack bleiben die Pfeiltasten zwischen den Pads am Raster selbst (sie brauchen das Raster, in dem der Fokus wandert); F2 ist eine Fenstertaste.

### Geprüft

- Test `active.js`: Playlist und Channel Rack füllen die Fläche (1199 × 798), Piano Roll zu; Klick auf „Pinsel“, dann T wählt „Stumm“; B wirkt nicht, solange das Channel Rack vorne ist; F7 öffnet das Piano Roll maximiert.
- Alte Tests angepasst, wo sie die Fenster per Doppelklick maximiert hatten (das schaltet jetzt in die andere Richtung) bzw. schwebende Fenster brauchen (`windows.js` macht das Channel Rack zuerst schwebend). Sonst gleiche Werte. Typprüfung sauber.

---

## Weitere FL-Kürzel (23.12.2026)

| Wo | Taste | Wirkung |
|---|---|---|
| Überall | Num + / Num − | nächstes / voriges Pattern (am Ende der Liste bleibt es stehen) |
| Channel Rack | ↑ / ↓ | andere Spur auswählen (ohne Auswahl: erste bzw. letzte) |
| Channel Rack | Alt+↑ / Alt+↓ | ausgewählte Spur eine Stelle nach oben / unten |
| Channel Rack | Alt+Entf (Mac: Alt+Backspace) | ausgewählte Spur löschen, mit Rückfrage, nur die eigene |
| Playlist | Strg+C / Strg+X / Strg+V | Auswahl (oder fokussierten Clip) kopieren / ausschneiden / an der Startmarke einfügen |
| Piano Roll | Strg+X | Auswahl ausschneiden |

### Entscheidungen

- **Einfügen in der Playlist an der Startmarke** (Klick auf die Taktzahlen), mit denselben Spuren und Abständen; die eingefügten Clips sind danach ausgewählt. An derselben Stelle wie das Original (wie im Piano Roll) lägen die Kopien unsichtbar auf den Originalen.
- **Spuren verschieben darf jede Person.** Die Reihenfolge im Channel Rack gehört allen, wie der Song; die letzte Änderung gewinnt. Neuer Befehl `track-move`: Der Server tauscht die Spur mit ihrer Nachbarin (zwei Updates der Spalte `position`) und schickt beide Spuren an alle; der Client sortiert die Spuren nach `position`.
- **Im Raster des Channel Racks** wandern die Pfeiltasten weiter zwischen den Pads (Barrierefreiheit); ↑/↓ wählen eine Spur, wenn der Fokus nicht im Raster ist. Alt+Pfeil im Raster bewegt nicht mehr den Fokus, sondern geht an das Verschieben weiter.
- **Strg+Q (Quantisieren) gibt es nicht:** Noten liegen in Cyphr immer genau auf einem Step (Start und Länge sind ganze Steps), es gäbe also nie etwas auszurichten.

### Geprüft

- Test `keys2.js`: Num+ wählt „Hook“, Num− wieder „Drums“; ↓ ↓ wählt Snare, Alt+↑ sendet `track-move` (−1), nach der Antwort des Servers steht die Snare oben; Strg+A, Strg+C, Startmarke bei Takt 10, Strg+V setzt die zwei Clips an Takt 10 und 11 auf ihre Spuren; Strg+X entfernt alle vier; im Piano Roll nimmt Strg+X beide Noten heraus, Strg+V setzt sie zurück; Alt+Entf bei der fremden Snare sendet nichts, bei der eigenen Kick `track-delete`.
- **Speichertest gegen die echte Datenbank, 6/6:** Snare nach oben, Reihenfolge stimmt, ganz oben/unten passiert nichts, Kick nach unten.
- Alte Tests: gleiche Werte. Typprüfung von Frontend und Backend sauber.

---

## Werkzeuge im Piano Roll und stumme Noten (23.12.2026)

Das Piano Roll hat jetzt dieselben Werkzeuge wie die Playlist, mit denselben Buchstaben (wie in FL). Sie wirken, wenn das Piano Roll das aktive Fenster ist.

| Werkzeug (Taste) | Linke Maustaste |
|---|---|
| Stift (P) | wie bisher: setzen, verschieben, Shift kopiert, rechtes Ende ändert die Länge |
| Pinsel (B) | Ziehen setzt Noten lückenlos hintereinander, so lang wie die zuletzt angefasste, auf der Tonhöhe unter der Maus |
| Löschen (D) | Klick oder Ziehen löscht |
| Stumm (T) | Klick schaltet eine Note stumm oder wieder laut, **für alle**; Ziehen gibt allen berührten Noten denselben Zustand |
| Auswahl (E) | Ziehen wählt aus (wie Strg + Ziehen) |
| Zoom (Z) | Klick zoomt hinein, Rechtsklick hinaus |

Die rechte Maustaste löscht in jedem Werkzeug außer Zoom. Der lange Hinweistext oben im Piano Roll ist durch die Werkzeugleiste mit dem Hinweis zum gewählten Werkzeug ersetzt.

### Stumme Noten

- **Neue Spalte `notes.muted`** (Migration `2026-12-23-note-muted.sql`, nach deiner Freigabe gegen die echte Datenbank ausgeführt; `schema.sql` ist nachgezogen). Wie ein stummer Clip gehört eine stumme Note zum Pattern, also sehen und hören es alle.
- **Weg durch das System:** Der Befehl `step-set` trägt jetzt `muted` mit; der Server gibt es weiter und speichert es. Beim Laden und beim Kopieren eines Patterns kommt es mit. Eine angenommene Vorschlagsnote ist nie stumm.
- **Abspielen:** `useArrangement` überspringt stumme Noten.
- **Aussehen:** Im Piano Roll ist eine stumme Note blass, grau und ihr Name durchgestrichen; in der Clip-Vorschau der Playlist ist sie blass.
- **Rückgängig** vergleicht jetzt auch „stumm“: Strg+Z nimmt das Stummschalten zurück.
- Auf einer fremden, gesperrten Spur macht nur der Stift Vorschläge; Stumm, Pinsel und Löschen tun dort nichts, weil es dafür keine Vorschläge gibt.

### So hängt es zusammen

- Die Werkzeugknöpfe der Playlist sind jetzt allgemein (`EditTools.vue`, vorher `PlaylistTools.vue`): Sie bekommen die Liste und das gewählte Werkzeug von außen. Die Liste fürs Piano Roll steht in `useRollTool.ts`, mit eigenen Hinweisen.
- `useRollEditor` kennt zwei neue Gesten: **Pinsel** (merkt sich, wo die nächste Note hinkommt) und **Stumm** (merkt sich, welche Noten schon dran waren, damit beim Hin- und Herziehen nichts flackert). Das ist dasselbe Vorgehen wie in der Playlist.

### Hürde

Beim Zählen der Anschläge fehlten nach dem Stummschalten einer Note zwei statt einer. Grund 1: Rauschklänge (Snare, Hi-Hat) starten dieselbe Art Klangquelle wie das Klavier und wurden mitgezählt. Deshalb wird für die Messung die Keys-Spur auf Solo gestellt. Grund 2: Das Messfenster reicht bis in den Anfang des nächsten Takts, dort klingt C4 ein zweites Mal. Danach war es eindeutig: ohne Stumm C4, D#4, C4 (3), mit stummem C4 nur D#4 (1).

### Geprüft

- **Speichertest gegen die echte Datenbank, 5/5:** Vorlagen-Noten sind nicht stumm, Stumm speichern, Kopie eines Patterns behält es, wieder laut, ohne Angabe nicht stumm.
- Test `rolltools.js`: T wählt Stumm; Klick sendet `on 0:60 M`, die Note wird durchgestrichen gezeichnet; Anschläge (nur Keys) 3 → 1; Strg+Z sendet die Note wieder laut; Pinsel von Step 2 bis 6 setzt 5 Noten; Löschen-Klick löscht; Auswahl-Ziehen wählt 3; Zoom ×1,5; Rechtsklick löscht im Stift.
- Alte Tests: gleiche Werte. Der Test mit gesperrter Spur brauchte einmal direkt nach dem Server-Neustart länger; dreimal wiederholt, gleiche Werte wie vorher.
- Typprüfung von Frontend und Backend sauber.

---

## Piano Roll wächst mit (23.12.2026)

Anlass: ein Screenshot von dir. Das Raster des Piano Rolls hörte am Ende der Spur auf (16 Steps), dahinter war nur dunkle Fläche. In FL geht das Piano Roll weiter, und das Pattern wird länger, wenn man dort schreibt.

- **Ein Takt mehr:** Hinter dem Spurende zeigt das Piano Roll einen weiteren Takt Raster, leicht abgedunkelt und durch eine Linie abgetrennt.
- **Die Spur wächst von selbst:** Setzt, malt, verschiebt oder fügt man eine Note dorthin ein, wird die Spur in diesem Pattern bis zum Ende dieses Takts länger. Dahinter erscheint wieder ein freier Takt, bis zur Höchstlänge von 64 Steps. Das Pattern wird damit auch länger (das Pattern-Feld zeigt z. B. „3T“).
- **Kürzer wird sie nicht von selbst,** wie in FL. Das geht weiter mit dem Griff am Zeilenende im Channel Rack.
- **Nur, wo ich direkt bearbeiten darf.** Auf einer fremden, gesperrten Spur gibt es keinen Zusatztakt, weil Vorschläge die Länge nicht ändern können.

### So hängt es zusammen

- `useRollSpace.ts` kennt die Reichweite (Spurlänge plus ein Takt, höchstens 64) und `grow(end)`: Reicht eine Note über das Spurende, schickt es die neue Länge (`steps`, auf volle Takte aufgerundet).
- **Reihenfolge:** Erst die Länge, dann die Note. Der Server übernimmt die Länge sofort und prüft die Note erst danach; sonst würde er eine Note hinter dem alten Ende ablehnen.
- `useRollEditor` und `useRollKeys` rechnen mit der Reichweite statt mit der Spurlänge; `replace()` (Verschieben, Einfügen, Duplizieren, Tasten) und die beiden Stellen, die direkt eine Note setzen (Klick, Pinsel), rufen `grow`. Der Code dafür liegt in einer eigenen Datei, weil `useRollEditor` sonst über 200 Zeilen gekommen wäre.

### Geprüft

- Test `rollgrow.js`: Raster am Anfang 32 Steps (16 + 1 Takt); Klick auf Step 20 sendet `steps 32`, dann die Note, danach ist das Raster 48 breit; Pinsel von 30 bis 40 sendet `steps 48` genau vor der Note auf Step 32; Verschieben auf Step 60 → `steps 64`, Raster bleibt bei 64; fremde, gesperrte Spur: 16, kein Zusatztakt.
- Zwei alte Tests rechneten die Step-Breite als „Rasterbreite ÷ 16“; das Raster ist jetzt 32 breit, die Tests sind angepasst und liefern wieder dieselben Werte. Beim Zoom-Test bleibt die Stelle unter der Maus jetzt sogar genau stehen (5,5 statt vorher 3,67), weil das breitere Raster scrollen kann.
- Typprüfung sauber.

---

## Bereit fürs Hosting: eine App, eine Adresse (23.12.2026)

Anlass: Cyphr soll online laufen, um es mit einem Freund zu testen.

### Entscheidungen

- **Kein Vercel fürs Backend:** Räume, Anwesenheit und Timer liegen im Arbeitsspeicher. Das braucht einen einzigen, dauerhaft laufenden Node-Prozess. Dort könnten zwei Personen auf verschiedenen Instanzen landen und sich nicht sehen. Vorgesehen ist Render.
- **Eine Adresse statt zwei:** Das Backend liefert online auch die gebauten Seiten aus. So bleiben die Login-Cookies (`SameSite=Lax`) gültig; bei zwei verschiedenen Domains würde der Browser sie bei API-Anfragen nicht mitschicken.
- **API und WebSocket unter `/api`:** `/rooms/:id` ist schon eine Seite im Frontend und wäre sonst mit der API-Route zusammengestoßen.
- **Der Login bleibt unter `/auth`:** Dort gibt es keine Seite, und die in Supabase eingetragene Rückkehr-Adresse gilt weiter.

### So hängt es zusammen

- `BACKEND_URL`, `FRONTEND_URL` und `PORT` kommen aus Umgebungsvariablen, ohne sie gelten die localhost-Werte.
- Im gebauten Frontend ist `apiBase` leer: Anfragen gehen an die Adresse, von der die Seite kam. Nur `npm run dev` nutzt `http://localhost:3001`.
- Gibt es zu einer Adresse keine Datei, schickt das Backend `index.html`, und der Router im Browser zeigt die richtige Seite. Unbekannte `/api`-Adressen bekommen 404.
- Cookies sind `secure`, sobald `BACKEND_URL` mit `https://` beginnt.
- `npm run build` und `npm start` im Hauptordner bauen und starten alles. Schritte zum Eintragen: `docs/Hosting.md`.

### Geprüft

- Gebaute App auf eigenem Port: Startseite, direkter Aufruf von `/rooms/…`, Skripte und Piano-Sounds kommen an; `/api/rooms` ohne Login 401, unbekannte API-Adresse 404; Login-Cookie mit `Secure` und Rückkehr-Adresse auf die Online-Adresse.
- WebSocket: ohne Login 401; mit nachgebauter Datenbank und Login kommt die Verbindung zustande und der Schnappschuss an.
- Lokal mit `npm run dev`: Seite und API antworten, Login-Cookie ohne `Secure`, Rückkehr-Adresse unverändert.
- Typprüfung des Backends sauber.
- **Noch offen:** echter Google-Login im Browser nach dem Umbau und der Betrieb bei Render.

---

## Bedienung mit dem Finger (23.12.2026)

Anlass: dein erster Test auf dem Handy. Beim Scrollen setzte jede Berührung eine Note, alles hinter dem Rechtsklick war nicht erreichbar, und ohne Tastatur gab es kein schnelles Rückgängig.

### Was jetzt geht

- **Eine Regel für alles:** Tippen setzt, Wischen scrollt, Halten greift.

| Geste | Channel Rack | Piano Roll | Playlist |
|---|---|---|---|
| Wischen | scrollt | scrollt | scrollt |
| Tippen auf leere Stelle | setzt einen Step | setzt eine Note | setzt das Pattern |
| Tippen auf Vorhandenes | löscht den Step | wählt die Note aus | wählt den Clip aus |
| Halten und ziehen, leer | malt mehrere Steps | zieht eine Auswahl auf | zieht eine Auswahl auf |
| Halten und ziehen, Vorhandenes | löscht mehrere Steps | verschiebt | verschiebt |
| Zwei Finger | scrollt | zoomt und scrollt | zoomt und scrollt |

- **Pfeile ↶ ↷** fest in der oberen Leiste, am Desktop in der zweiten Zeile neben dem Pattern. Sie nehmen nur eigene Änderungen zurück und sind grau, wenn es nichts gibt.
- **Auswahlleiste** statt Rechtsklick und Tasten: Löschen, Duplizieren, Stumm, bei einem Clip auch „Pattern öffnen“. Ausgewählte Noten und Clips haben rechts einen Griff für die Länge.
- **Radieren im Channel Rack** (dein Wunsch nach dem ersten Stand): Ein Knopf neben „+ Spur“. Solange er hell ist, löscht ein Finger jeden berührten Step, auch über mehrere Spuren, zwei Finger scrollen. Bei Melodie-Spuren verschwinden alle Töne des Steps. Gesperrte Spuren von anderen bleiben unberührt, es entsteht auch kein Vorschlag. Ein Wisch ist ein Rückgängig-Schritt.
- **Spurmenü durch Halten des Spurnamens,** auf Touch mit Solo, Lautstärke und Panorama.
- **Pinsel, Löschen, Stumm, Auswahl** arbeiten sofort mit einem Finger, zwei Finger scrollen.
- **Mehr Platz auf dem Handy:** Die Werkzeuge sitzen in der Fensterleiste statt in einer eigenen Zeile, Velocity ist eingeklappt, Übersicht und Pattern-Liste der Playlist sind weg bzw. zu.
- **Hilfe:** ein Hinweis pro Fenster, bis man ihn schließt; alle Gesten unter Hilfe → Gesten und Tastenkürzel.

### So hängt es zusammen

- `useTouch.ts` erkennt Tippen, Wischen, Halten (400 ms) und zwei Finger. Die Maus läuft weiter über ihre eigenen Ereignisse; `byFinger()` trennt beides.
- **Scrollen macht der Browser selbst,** damit der Schwung bleibt. Erst wenn der Finger etwas gegriffen hat, wird das Scrollen unterbunden.
- `useRollTouch` und `usePlaylistTouch` übersetzen die Gesten in die Funktionen, die auch die Maus benutzt. `useRollSelection` und `usePlaylistSelection` enthalten Löschen, Duplizieren und Stumm, gemeinsam für Tasten und Auswahlleiste.
- `compact` in `useWindows` heißt: Finger und unter 1024 px.

### Entscheidungen

- **Langes Drücken löscht nicht mehr** (Playlist). Halten heißt überall „greifen“, ein Löschen dabei passiert zu leicht aus Versehen.
- **Kein Zoom-Werkzeug auf Touch,** zwei Finger können das besser.
- **Tempo ohne − und + auf dem Handy:** Antippen der Zahl öffnet die Zifferntastatur. Der Platz ging an die Pfeile.
- **Schmale Leiste (unter 1024 px, auch am Desktop):** Sie bricht nicht mehr um; das Pattern-Feld wird schmaler, die Personen überlappen. Die Zeitanzeige erscheint dort erst ab 896 px statt 768 px.

### Hürden

- „Duplizieren“ war in der Playlist immer gesperrt: Vue setzt eine fehlende Ja/Nein-Eigenschaft auf „nein“.
- Zwei Finger scrollten im Channel Rack nicht, weil der Browser das dort nicht von selbst tut. Jetzt folgt das Raster den Fingern über eigenen Code.
- Der Längengriff machte Noten einen Step zu lang, weil der Finger hinter dem Notenende ansetzt. Der Abstand wird jetzt abgezogen.
- Eine Fehlermeldung im Testbild kam nicht aus der App: Nuxt zeigt Fehler eines Tests in allen offenen Seiten. Auslöser war der alte Test `shots`, dessen Daten noch keine Patterns kennen.

### Geprüft

- Neue Tests `touch-rack`, `touch-erase`, `touch-roll`, `touch-song`, `touch-head`, `touch-pad` mit nachgestellten Fingern in Chrome (740 × 360, dazu 667 und 844 breit und 1180 × 820): Wischen sendet nichts und scrollt; Tippen, Halten, Griff, Auswahlleiste, Werkzeuge und zwei Finger senden genau das Erwartete; ein gemalter Zug ist ein Rückgängig-Schritt; mit vier Personen bleibt die Leiste einzeilig.
- Alte Desktop-Tests: 23 von 25 laufen mit denselben Ergebnissen. `shots` und `patterns` scheiterten schon vorher, ihre Testdaten sind veraltet.
- Typprüfung sauber.
- **Noch offen:** Safari auf einem echten iPhone. Ein iPhone-Simulator ist auf dem Mac nicht installiert.

---

## Chat und Kommentare (29.12.2026)

Anlass: dein Wunsch, sich im Raum unterhalten zu können. Es gibt beides: einen Chat für alle und Kommentare, die an einer Spur, einem Pattern oder einem Clip hängen.

### Was jetzt geht

- **Leiste rechts** mit „Chat“ und „Kommentare“, über das Sprechblasen-Symbol oben oder Alt+F9. Die Breite lässt sich ziehen, auf dem Handy liegt sie über dem Fenster.
- **Zahl am Symbol:** wie viele Nachrichten und Kommentare du noch nicht gelesen hast.
- **Kommentieren:** Spur über das Spurmenü, Pattern über die Pattern-Auswahl, Clip auswählen und „Kommentieren“. Spur und Pattern auch über die Menüleiste.
- **Sprechblase mit Zahl** an allem, was offene Kommentare hat, in der Farbe der Person, die zuletzt kommentiert hat. Ein Klick öffnet sie in der Leiste.
- **In der Liste aller Kommentare** springt ein Klick auf den Ort zur Spur, zum Pattern oder zum Clip.
- **Antworten, Erledigt, Wieder öffnen.** Erledigte sind ausgeblendet, bis man sie anzeigt.
- **Eigenes bearbeiten und löschen.**

### So hängt es zusammen

- Eine Tabelle `messages` für beides. Ohne Ziel ist es Chat, mit Ziel ein Kommentar. Beim Öffnen kommen die letzten 200 Chat-Nachrichten und alle Kommentare mit.
- `live/messages.ts` prüft im Backend jede Nachricht: nicht leer, höchstens 1000 Zeichen, Ziel gehört zum Raum, wer darf was. Name und Farbe kommen nie vom Absender.
- **Neue Tabelle** über die Migration `2026-12-29-messages.sql`, nach deiner Freigabe gegen die echte Datenbank ausgeführt; `schema.sql` ist nachgezogen.
- `useMessages.ts` hält die Nachrichten, `useChatPanel.ts` steuert die Leiste.

### Entscheidungen

- **Leiste rechts** statt eines weiteren Fensters: Das Raster bleibt beim Schreiben sichtbar.
- **Erledigt setzen** dürfen Verfasser und Besitzer: bei Spuren der Besitzer, bei Patterns der Ersteller, bei Clips, wer ihn gesetzt hat.
- **Kommentare verschwinden mit ihrem Ziel.** Machst du das Löschen eines Clips rückgängig, kommt der Clip ohne Kommentare zurück.
- **Ein Kommentar mit Antworten lässt sich nicht löschen,** sonst wären die Antworten der anderen mit weg.
- **Gelesen merkt sich der Browser,** nicht das Konto. Auf einem zweiten Gerät gilt alles zuerst als ungelesen.
- **Text bleibt Text:** Nachrichten werden nie als HTML eingesetzt. So kann niemand ein Skript in die Seite der anderen schmuggeln.

### Hürden

- Ein Kommentar auf einen gerade erst gesetzten Clip könnte vor dem Clip in der Datenbank ankommen und würde dann abgelehnt. Deshalb warten beide in derselben Schlange.
- Der neue Knopf schob bei 667 px Breite und vier Personen das letzte Kürzel aus dem Bild. Unter 704 px rückt die Leiste enger zusammen, und die Taktzahl am Pattern entfällt.

### Geprüft

- Backend mit zwei Verbindungen gegen die echte Datenbank, Testraum danach gelöscht: 18 Prüfungen, darunter fremdes Bearbeiten, Löschen und Erledigen, leere und zu lange Texte, unbekannte Ziele. Die zweite Person war erfunden, weil es erst ein Konto gibt.
- Neuer Test `chat` mit zwei Browserfenstern und nachgestelltem Server: schreiben, Zähler, bearbeiten, löschen, kommentieren, antworten, erledigen, springen; eingeschleustes `<img onerror>` erscheint als Text. Dazu 667 × 360 mit Fingertipp.
- 15 ältere Tests für Desktop und Touch laufen weiter. Typprüfung sauber.
- **Noch offen:** zwei echte Konten gleichzeitig und Safari auf einem echten iPhone.

---

## Einladungslink (29.12.2026)

Anlass: Bisher konntest du nur Leute einladen, die sich schon einmal angemeldet hatten, und nur über ihre Mail-Adresse.

### Was jetzt geht

- **Einladen** über das Symbol in der Raumliste oder im Raum über Datei → Einladen. Der Dialog zeigt den Link mit „Kopieren“ und „Neuer Link“, die Mail-Adresse geht dort weiterhin.
- **Wer den Link öffnet,** meldet sich an, landet wieder bei der Einladung, sieht Raumname und Mitglieder und tritt mit einem Klick bei.
- **Eigene Meldungen** für einen ungültigen Link und einen vollen Raum. Wer schon Mitglied ist, kommt direkt in den Raum.
- **Wer im Raum ist,** kennt Name und Farbe neuer Mitglieder sofort, ohne neu zu laden.

### So hängt es zusammen

- **Neue Spalte `rooms.invite_token`** (Migration `2026-12-29-invite-token.sql`, nach deiner Freigabe gegen die echte Datenbank ausgeführt; `schema.sql` ist nachgezogen). Darin steht ein Zufallswert aus 16 Bytes, den niemand erraten kann.
- `backend/src/invites.ts`: Einladung ansehen (GET) und beitreten (POST). Dafür muss man angemeldet sein, aber noch kein Mitglied.
- `auth.ts` merkt sich die Einladung während des Logins in einem Cookie.

### Entscheidungen

- **Ein Link pro Raum, gültig bis er erneuert wird.** Einfacher zu verstehen als Ablaufdaten. „Neuer Link“ sperrt nur künftige Beitritte, wer drin ist, bleibt.
- **Höchstens 4 Personen,** weil es vier Personenfarben gibt. Gilt auch für die Einladung per Mail.
- **Nur wer den Raum angelegt hat, darf ihn löschen.** Vorher konnte das jedes Mitglied. Das ist die Person mit der ersten Farbe. Achtung: Das stimmt nur, solange niemand einen Raum verlassen kann.
- **Beitreten erst per Klick,** nicht schon beim Öffnen. Manche Apps rufen Links für eine Vorschau von selbst auf.
- **Nach dem Login geht es nur zu Einladungen zurück,** nie zu einer beliebigen Adresse. Sonst könnte ein präparierter Link von deinem Login auf eine gefälschte Seite führen.

### Hürden

- Zwei Personen könnten gleichzeitig den letzten Platz nehmen. Die Datenbank erlaubt jede Farbe pro Raum nur einmal, deshalb bekommt ihn genau eine.
- Google blockiert den Login oft im eingebauten Browser von Apps wie Instagram. Auf der Einladungsseite steht deshalb ein Hinweis.

### Geprüft

- Das echte Backend gegen eine nachgebaute Datenbank mit fünf Personen: 19 Prüfungen, darunter fremde, alte und erfundene Links, zwei Beitritte gleichzeitig, Löschen durch andere, fremde Rückkehr-Adressen. Link erzeugen und erneuern zusätzlich gegen die echte Datenbank, Testraum danach gelöscht.
- Neuer Test `invite` mit zwei Browsern, Desktop und Handy, mit nachgestelltem Server. Der Test `chat` und 15 ältere Tests laufen weiter. Typprüfung sauber.
- **Noch offen:** der ganze Weg mit einem zweiten echten Google-Konto. Steht die App bei Google noch auf „Test“, muss es dort als Testnutzer eingetragen sein (siehe `Hosting.md`).

---

## Export und neue Stile (29.12.2026)

Anlass: Ein fertiger Beat soll aus Cyphr herauskommen. Dazu dein Hinweis, dass Bounce für Techno zu langsam war und Trance und Schranz fehlten.

### Was jetzt geht

- **Datei → Exportieren:** der Song oder das aktuelle Pattern (1, 2, 4 oder 8 Mal), als WAV oder MP3.
- **So wie du es hörst:** Was du stumm hast, fehlt. Der Dialog nennt es vorher, ebenso mitgehörte Vorschläge.
- **Stile:** Bounce hat jetzt 150 statt 100 BPM, eine Kick auf jedem Schlag und den Bass dazwischen. Neu sind Trance (138) und Schranz (155).

### So hängt es zusammen

- `audio/render.ts` berechnet den Beat, ohne ihn abzuspielen, mit denselben Klängen und demselben Mixer. Den Ablauf liefert `useArrangement`, wie beim Abspielen.
- `audio/encode.ts` schreibt WAV selbst. Für MP3 kommt das Paket `wasm-media-encoders` (LAME) dazu, geladen erst beim ersten MP3-Export.
- **Jede Wiedergabe hat ihren eigenen Mixer.** Vorher gab es genau einen, ein Export hätte die laufende Musik gestört.

### Entscheidungen

- **Der Browser rechnet, nicht der Server.** Er hat schon alle Klänge, und der kostenlose Server wäre zu schwach.
- **Alle Mitglieder dürfen exportieren.** Eine Sperre ließe sich umgehen, weil jeder Browser den Ton selbst erzeugt.
- **Höchstens 10 Minuten,** wegen des Speichers auf Handys.
- **Lieber kein Export als ein unvollständiger:** Fehlt ein Sound, nennt der Dialog ihn, statt ihn still wegzulassen.

### Hürden

- Ein Song von 10 Minuten wurde in 40 Sekunden nicht fertig. Der Browser bekam alle Töne auf einmal, und ausgeklungene blieben am Mixer hängen. Jetzt bekommt er sie alle 2 Sekunden, und fertige Töne werden abgetrennt: 11 Sekunden.
- Der Chat-Knopf hatte bei 1280 px Breite die Personen in eine eigene Zeile geschoben. Am Desktop sitzt er jetzt in der zweiten Zeile.

### Geprüft

- Neuer Test `export`: Dateien wieder eingelesen und gemessen. Länge stimmt, jeder Einsatz liegt auf seinem Schlag, stumme Spuren und die Seite im Stereobild stimmen, die Wiedergabe läuft beim Export weiter. Dazu ein langsam ladender und ein fehlender Sound, leere Playlist, 10 Minuten, Handygröße.
- Neuer Test `presets`. `chat`, `invite` und 15 ältere Tests laufen weiter. Typprüfung und Build sauber.
- **Noch offen:** Anhören mit eigenen Ohren, Safari und Firefox. MP3 beginnt durch das Format etwa 0,03 Sekunden später, für nahtlose Schleifen deshalb WAV nehmen.

---

## Stile mit Bass, Akkorden und Melodie (29.12.2026)

Anlass: Die Stile brachten nur Drums mit. Du wolltest zu jedem auch eine typische Bassline, Akkorde und eine Melodie.

### Was jetzt geht

- Jeder Stil außer „Leer“ startet mit Drums, **Bass**, **Akkorden** und **Melodie**, vier Takte lang und in einer Tonart.
- Neues Instrument **Synth-Bass** im Sound-Browser, auch für eigene Spuren.
- Das erste Pattern heißt „Beat“ statt „Drums“.

### So hängt es zusammen

- `backend/src/templates.ts` enthält Tempo und Drums, `backend/src/harmonies.ts` Bass, Akkorde und Melodie. Ein Rhythmus wird dort über vier Akkorde gelegt (`play`), nur die Melodien stehen Note für Note da.
- Die Drums sind weiter 16 Schritte lang und wiederholen sich, die drei neuen Spuren 64.

### Entscheidungen

- **Synth-Bass statt 808 Bass:** Der 808 Bass kennt nur einen Ton und kann keiner Akkordfolge folgen. In Trap, Bounce und Trance ersetzt der Synth-Bass ihn deshalb.
- **Ein Pattern statt vier:** So klingt nach dem Anlegen sofort alles zusammen.
- **Typisch, aber nicht nachgespielt:** Akkordfolgen und Rhythmen sind genretypisch, die Melodien eigens geschrieben.

### Hürden

- Im ersten Versuch war der Bass viel lauter als der Rest und die Melodien kaum zu hören. Gemessen und angeglichen.

### Geprüft

- Jede Note liegt in der Tonart und in ihrer Spur, keine doppelt. Lautstärke je Gruppe gemessen, nichts übersteuert.
- Raum, Piano Roll und Stil-Auswahl angesehen (Desktop, Auswahl auch am Handy). Alle älteren Tests, Typprüfung und Build sauber.
- **Noch offen:** Anhören mit eigenen Ohren.

---

## Versionen speichern und zurückholen (29.12.2026)

Anlass: Man soll etwas Größeres ausprobieren können, ohne Angst um den Beat zu haben.

### Was jetzt geht

- **Datei → Versionen:** den Beat unter einem Namen speichern, höchstens 30 pro Raum.
- **Anhören:** spielt eine Version nur für dich, der Raum ändert sich nicht.
- **Zurückholen:** nach einer Rückfrage für alle. Der Beat davor wird automatisch gesichert (die letzten 5 bleiben), und alle lesen, wer es war.
- **Löschen:** wer die Version gespeichert oder den Raum angelegt hat.

### So hängt es zusammen

- Tabelle `versions`: Eine Zeile enthält den ganzen Beat als JSON (Spuren, Patterns, Längen, Noten, Clips).
- Speichern und Zurückholen sind **Funktionen in der Datenbank** (`save_version`, `restore_version`). Fünf Tabellen ändern sich zusammen, ganz oder gar nicht.
- `live/versions.ts` speichert vorher alles, was noch wartet, hält Änderungen kurz an und schickt danach allen den ganzen Raum neu, wie beim Verbinden.
- `utils/versionSong.ts` rechnet aus, was in einer Version wann klingt, `useVersionPlayer` spielt es mit eigenem Mixer.

### Entscheidungen

- **Alle dürfen zurückholen,** weil die Sicherung es umkehrbar macht (deine Wahl).
- **Wem eine Spur gehört, bleibt.** Sonst nähme eine alte Version jemandem eine Spur weg, die er inzwischen übernommen hat.
- **Kommentare bleiben an allem, was es noch gibt.** Deshalb werden Zeilen geändert statt gelöscht und neu angelegt. Kommentare an später Hinzugefügtem gehen verloren, das sagt die Rückfrage vorher.
- **Keine automatischen Zwischenstände:** Die Liste bleibt kurz (deine Wahl).

### Hürden

- **Alter Fehler gefunden:** Supabase liefert höchstens 1000 Zeilen auf einmal. Räume mit mehr Noten wurden unvollständig geladen. Jetzt lädt `listNotes` sie seitenweise (geprüft mit 1400 Noten).

### Geprüft

- 18 Prüfungen mit einem Testraum in der echten Datenbank, danach gelöscht: Der zurückgeholte Beat ist genau der von damals, die Sicherung bringt den anderen zurück, Fremde kommen nicht heran, zwei gleichzeitig werden abgefangen.
- Neuer Browsertest `versions` mit zwei Personen und am Handy. „Anhören“ stimmt auf 300 Schritten mit dem Raum überein. Alle älteren Tests, Typprüfung und Build sauber.
- **Noch offen:** mit zwei echten Konten.

---

## Härtere Techno-Stile und Stil im Raumnamen (29.12.2026)

Anlass: Bounce, Trance und Schranz klangen zu weich und zu beliebig. Und jeder neue Raum hieß „Neuer Raum“.

### Was jetzt geht

- **Raumname:** Der Vorschlag nennt den Stil, z. B. „Neuer Raum – Trance“. Ein selbst getippter Name bleibt stehen.
- **Neue Klänge:** Hard Kick, Rumble-Bass, Rave-Synth und Acid-Synth, auch für eigene Spuren.
- **Bounce (155 BPM), Trance (140) und Schranz (158)** haben neue Bässe, Akkorde und Melodien.

### Recherche und Regeln

Beatport-Verkaufscharts (Top 100, Dezember 2026). Eine Streaming-Rangliste mit Tempo und Tonart gab es nicht.

- Hard Techno: 157 BPM in der Mitte, 80 von 100 Tracks in Moll. Trance: 140 BPM, 61 von 100 in Moll.
- Bounce und Schranz führt Beatport nicht einzeln, ihr Tempo lehnt sich an Hard Techno an.
- Aus Anleitungen: verzerrte Kick, Rumble, der ihr Platz lässt, Bass zwischen den Schlägen, bei Schranz kaum Melodie.
- Eigene Wahl, nicht aus den Charts: die Tonarten, die Rhythmen und alle Noten. Es ist keine Melodie aus einem Song.

### So hängt es zusammen

- `audio/drive.ts`: Verzerrung. Es gibt eine pro Spur und Einstellung, nicht eine pro Note.
- `audio/drumSynth.ts` und `audio/instruments.ts`: die vier neuen Klänge.
- `harmonies.ts` und `templates.ts` im Backend: Noten, Tempo und Lautstärken der Stile.

### Geprüft

- Lautstärke jeder Spur gemessen und einmal nachgeregelt: Rumble leiser, Melodie und Clap lauter. Die Mischung bleibt unter der Grenze (höchstens 0,72 von 1).
- Neuer Browsertest `styles` für Raumname und Klang. Ältere Tests, Typprüfung und Build sauber.
- **Noch offen:** Ob es gut klingt, entscheidet das Ohr.

### Nachtrag: Stile vorher anhören

- Jede Stil-Karte beim Anlegen hat einen Knopf **Anhören**. Der Stil läuft in Schleife, bis man stoppt, einen anderen startet, den Raum anlegt oder das Fenster schließt. Ausgewählt wird weiterhin mit einem Klick auf die Karte.
- `utils/templateContent.ts` macht aus einem Stil denselben Beat, mit dem der Raum starten würde. Abgespielt wird er vom selben Abspieler wie die Versionen, der jetzt `usePreviewPlayer` heißt (vorher `useVersionPlayer`).
- Beim Stoppen wird der Ton ganz geschlossen, sonst klingen lange Noten in den nächsten Stil hinein.

---

## Presets nach Yanniks Bewertung (29.12.2026)

Anlass: Yannik hat alle Presets angehört. Bounce und Schranz bleiben, der Rest war zu fröhlich, zu brav oder kein richtiges Beispiel für sein Genre.

### Was sich ändert

| Preset | Kritik | Jetzt |
|---|---|---|
| Hip-Hop | zu fröhlich | c-Moll, sparsames, fallendes Piano |
| Trap | noch düsterer | 808 und Akkorde in Halbtonschritten, Glocke statt Piano |
| Reggae | kein Reggae | One Drop, Gitarre auf jedem Offbeat, Orgel, singender Bass |
| Pop | Kinderlied | c-Moll, treibender Synth-Bass, Gitarre gegen den Takt |
| Rock | kein Rock | verzerrte Gitarren mit Riff, Sologitarre |
| House | etwas düsterer | nur noch Moll-Akkorde, tiefere Melodie |
| Trance | wird anstrengend | lange Töne und Pausen, Flächen statt zerhackter Akkorde |

Neu: **Reggaeton** (Dembow), **Club-Mixtape** (Jersey-Club-Kicks), **Acid**, **R&B**. „Club-Mixtape“ als Jersey Club ist meine Auslegung.

### So hängt es zusammen

- `audio/band.ts`: E-Gitarre, Gitarre clean, Orgel, E-Piano, Glocke, 808 Sub. `audio/voice.ts`: gemeinsame Bausteine, vorher in `instruments.ts`.
- Gitarren: eine gezupfte Saite nach Karplus und Strong. Ein kurzes Rauschen läuft im Kreis und wird bei jeder Runde dumpfer. Alle Saiten einer Spur gehen durch dieselbe Verzerrung, erst dadurch klingt ein Powerchord nach Rock.
- E-Piano und Glocke: Frequenzmodulation, ein Ton rüttelt an der Tonhöhe des anderen.

### Hürden

- **Reggae im falschen Takt:** Akkorde und Kick liefen halb so schnell wie im echten One Drop. Jetzt Kick und Rim auf Schritt 4 und 12, Gitarre auf 2, 6, 10, 14 (von 0 gezählt).
- **808 zu laut:** Sie überdeckte die Kick, nach dem Messen um etwa 5 dB gesenkt.

### Geprüft

- Neue Instrumente und zum Vergleich zwei alte sind richtig gestimmt (Abweichung unter 2 Cent). Lautstärke jeder Spur gemessen, höchster Ausschlag 0,86 von 1.
- Alle Browsertests, Typprüfung und Build sauber.
- **Noch offen:** Yanniks Ohr. Der Shuffle vieler Reggae-Stücke fehlt, weil Noten genau auf Schritten sitzen.

---

## Presets aus echten Aufnahmen (30.12.2026)

Anlass: Die selbst gebauten Sounds klangen auch nach zwei Runden nicht nach ihrem Genre. Jetzt kommen die Presets aus Yanniks Sample-Packs (Cymatics) und dem Rock-Schlagzeug von FL Studio. Yannik hat die Beats in mehreren Hörrunden ausgesucht.

### Was sich ändert

- 17 neue Presets ersetzen die alten. Neu sind Hardgroove und die Varianten Trap 2, Pop 2, Pop 3 und Trance 2. Club-Mixtape ist weg. Bestehende Räume bleiben, wie sie sind, deshalb gibt es die alten Synth-Sounds weiterhin.
- Neue Sounds für jede Spur: ein Rock-Schlagzeug (mit Ride, Crash, Splash, Toms) und die Club-Drums aus den Presets.
- Beim Anhören eines Presets dreht sich kurz ein Ladezeichen, weil die Sounds erst geladen werden.

### So hängt es zusammen

- **Zerlegen:** Jeder Beat wurde mehrfach berechnet, jedes Mal mit nur einer Zutat. So entstanden einzelne Spuren. Einzelne Schläge (Kick, Clap, Hats) liegen als Noten im Raster, der Rest sind Loops über vier Takte. Hip-Hop, Trap, R&B, Reggaeton, House, Pop 2 und Pop 3 bestehen nur aus Melodie und Drums.
- **Ablage:** Die 77 Dateien (22 MB, verlustfreies FLAC) liegen im privaten Supabase-Bucket `presets`. `backend/src/samples.ts` gibt sie nur an eingeloggte Leute heraus. Im GitHub-Repo liegen sie nicht, weil es öffentlich ist und die Lizenz das Weitergeben nicht erlaubt.
- **Presets:** `backend/src/presets.ts` (Spuren, Noten, Lautstärken), Namen und Loop-Tempo in `frontend/app/utils/sampleSounds.ts`.
- **Loops abspielen:** Ein Loop klingt nicht am Stück, sondern Schritt für Schritt (`playLoop` in `audio/samples.ts`). Zwischen zwei Schritten wird 5 ms überblendet. Dadurch wirken Stummschalten, Tempowechsel und späteres Dazukommen sofort. Ein weiterer Schritt im Raster startet den Loop dort neu.
- **Tempo:** Ein anderes Tempo macht Loops auch höher oder tiefer, wie bei einem Plattenspieler.

### Hürden

- **Loops liefen bei Stumm weiter:** Ein Sample am Stück hört erst nach vier Takten auf. Deshalb das Abspielen in Schritten.
- **Sehr kurze FLAC-Dateien:** Der Browser konnte eine Hi-Hat nicht öffnen. Einzelne Schläge sind jetzt mindestens 0,3 s lang (hinten Stille).
- **Kick bei Rock und Pop zu dünn:** Nach Spitzenwert eingestellt fehlten 3 dB Bass. Jetzt zählt die Energie aller Schläge im Mix.

### Geprüft

- Alle 17 Presets im Browser exportiert und mit den Hörproben verglichen: vier Frequenzbereiche, Abweichung höchstens 1,3 dB (Rock), sonst unter 1 dB.
- Reinhören, Stopp, Stumm, Tempowechsel, Ride anhören und als Spur hinzufügen. Ohne Login gibt es keinen Sound.
- **Noch offen:** Diese Tests liefen mit nachgestelltem Login und Raum. Einen echten Raum aus einem neuen Preset anlegen, Safari und Handy fehlen noch. Vor einer Veröffentlichung im App Store muss die Lizenz geklärt werden.
