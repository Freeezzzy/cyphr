# Cyphr online stellen (Render)

Cyphr läuft online als **eine** Node-App unter einer Adresse: Das Backend liefert auch die gebauten Seiten aus. Die Datenbank und die Sounds bleiben bei Supabase.

Die Adresse ist `https://cyphr-bxpb.onrender.com`, ohne Schrägstrich am Ende. Achtung: `cyphr.onrender.com` ohne den Zusatz gehört einer fremden App und darf nirgends eingetragen sein.

## 1. Render

1. Der aktuelle Stand muss auf GitHub sein, Render baut von dort.
2. Auf render.com mit GitHub anmelden, dann **New → Web Service**, unter **Git Provider** das Repo `cyphr` auswählen.
3. Ausfüllen:

| Feld | Wert |
|---|---|
| Name | `cyphr` (daraus entsteht die Adresse) |
| Language | Node |
| Branch | `main` |
| Region | Frankfurt |
| Root Directory | leer lassen |
| Build Command | `npm install && npm run build` |
| Start Command | `npm start` |
| Compute plan | Free |
| Advanced → Health Check Path | `/api` |

4. Umgebungsvariablen eintragen (Werte für Supabase aus `backend/.env` kopieren, nirgendwo sonst hin):

| Name | Wert |
|---|---|
| `SUPABASE_URL` | wie in `backend/.env` |
| `SUPABASE_SECRET_KEY` | wie in `backend/.env` |
| `BACKEND_URL` | `https://cyphr-bxpb.onrender.com` |
| `FRONTEND_URL` | `https://cyphr-bxpb.onrender.com` |

`PORT` nicht eintragen, den setzt Render selbst.

5. **Deploy web service** klicken. Danach oben die echte Adresse ansehen. Weicht sie ab, `BACKEND_URL` und `FRONTEND_URL` anpassen und neu deployen.

## 2. Supabase

**Authentication → URL Configuration → Redirect URLs:** zusätzlich `https://cyphr-bxpb.onrender.com/auth/callback` eintragen. Die localhost-Adresse stehen lassen, sonst geht der Login lokal nicht mehr.

## 3. Google Cloud Console

- Die **Weiterleitungs-URI** bleibt, wie sie ist: Google schickt zu Supabase zurück (`https://<ref>.supabase.co/auth/v1/callback`), nicht zu Render.
- Steht die App unter **Zielgruppe** noch auf „Test“, dort die Google-Adressen der Mitspieler als **Testnutzer** eintragen. Sonst lässt Google sie nicht hinein.

## 4. Ausprobieren

1. Adresse öffnen und mit Google anmelden.
2. Die andere Person meldet sich einmal an. Erst dann kennt Cyphr sie.
3. Einen Raum anlegen und die Person per Mail hinzufügen.
4. Beide öffnen den Raum: Sind beide zu sehen, und kommt ein gesetzter Step beim anderen an?

## Gut zu wissen

- Nach 15 Minuten ohne Nutzung schläft der kostenlose Dienst ein. Der nächste Aufruf dauert etwa eine Minute.
- Render darf ihn jederzeit neu starten. Eine laufende Abstimmung oder gemeinsame Wiedergabe ist dann weg, gespeicherte Noten nicht.
