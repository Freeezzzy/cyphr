# Cyphr

Ein kollaboratives Beat-Raster im Browser: 2–4 Leute bauen gemeinsam und live einen Beat. Besonders an Cyphr sind **Besitz, Vorschläge und Mehrheitsentscheidungen**, die über die Farbe jeder Person sichtbar werden.

Einzelabgabe im Kurs Computational Thinking 4, HfG Schwäbisch Gmünd, WS 2026/27.
Autor: Yannik Stegmaier

> Diese README ist die Dokumentation der Systemarchitektur. Die Abschnitte unten sind noch ein Gerüst und werden während des Projekts gefüllt.

## Die Leitregel

Wer etwas besitzt, entscheidet. Alle anderen schlagen vor. Was allen gehört, entscheidet die Mehrheit.

## Starten

```bash
npm i
npm run dev
```

Frontend: http://localhost:3000 · Backend: http://localhost:3001
Vorher `backend/.env` nach dem Muster von `backend/.env.example` anlegen.

Online läuft alles als eine App: `npm run build`, dann `npm start`. Schritte dazu: [docs/Hosting.md](docs/Hosting.md).

## Systemarchitektur

<!-- Überblick: welche Teile es gibt und wie sie zusammenhängen (Frontend, Backend, Datenbank, Storage, WebSocket). Diagramm folgt. -->

## Datenmodell und State

*Welche Objekte gibt es, und wie hängen sie zusammen?*

<!-- Raum, Mitglied, Spur, Pattern, Note, Vorschlag, Sound; ERM; was im zentralen State liegt, was lokal bleibt -->

## Client und Server

*Welche Routen hat eure API?*

<!-- Tabelle: Methode, Route, Antwort -->

## Persistenz

*Was wird wo gespeichert?*

<!-- Supabase-Tabellen, Supabase Storage für Sounds, was nur im Browser liegt -->

## Authentifizierung

*Wie weiß der Server, wer ich bin?*

<!-- Google-Login über Supabase Auth, Cookies, ggf. Gäste -->

## Autorisierung

*Wer darf was, und wo wird es geprüft?*

<!-- Middleware, Besitz von Spuren, Schloss, Vorschläge, Host, Upload-Rechte; Zustandsdiagramm -->

## Echtzeit

*Was ist live, und über welches Protokoll?*

<!-- WebSocket-Commands, Präsenz, Abstimmung, Konflikte, gemeinsames Abspielen -->

## Technische Hürden und Lösungen

<!-- für die Präsentation: z. B. synchrones Abspielen, Polymetrik, Upload-Verteilung -->

## Herkunft des Codes

Gestartet vom Kurs-Projekt „Miro-Klon“ (Stand V_07, github.com/hfg-protolab/computationalThinking4): Login, Boards, Middleware und WebSocket stammen von dort und werden für Cyphr umgebaut.
