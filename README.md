# Abroadly – Dein Weg ins Auslandssemester

Web-App auf Basis des Figma-Designs **„Digital Innovation“ → Seite „Hi-Fi Screens“** (75 Frames).
React 19 · TypeScript · Tailwind CSS v4 · Supabase (Auth, Postgres, Storage) · Vite.

## Schnellstart

```bash
npm install
cp .env.example .env      # Supabase-Zugangsdaten eintragen (siehe unten)
npm run dev               # http://localhost:5173
npm run build             # Produktions-Build nach dist/
```

Ohne `.env` startet die App im **Demo-Modus**: Konten (Passwort-Hash per PBKDF2) und Daten werden in `localStorage`, Dateien in `IndexedDB` dieses Browsers gespeichert. Mit Supabase-Zugangsdaten werden alle Daten zentral und geräteübergreifend gespeichert.

## PostHog-Analyse einrichten (EU)

1. In PostHog (EU-Cloud) unter **Project settings → Project API key** den Key kopieren (beginnt mit `phc_`).
2. Lokal in `.env` bzw. in **Netlify → Site configuration → Environment variables** setzen:
   ```
   VITE_POSTHOG_KEY=phc_...
   VITE_POSTHOG_HOST=https://eu.i.posthog.com   # optional, Standard
   ```
   Danach **neu bauen/deployen** (Vite liest die Werte beim Build).
3. PostHog wird **erst nach Zustimmung im Cookie-Banner** geladen. Ohne Zustimmung oder nach Widerruf (Profil → Cookie-Einstellungen) werden keine Daten gesendet und PostHog-Cookies/-Speicher entfernt.
4. Erfasst werden Seitenaufrufe (Routenname) und Ereignisse wie `sign_up`, `login`, `logout`, `search`, `search_result_selected`, `favorite_added`, `selection_confirmed`, `document_uploaded`, `event_created`, `template_downloaded`, `language_changed`, `password_changed`, `account_deleted`. Personen werden nur mit der internen Konto-ID verknüpft – keine Namen/E-Mails; Klick-Texte werden maskiert, Session-Recording ist aus.

## Supabase einrichten (ca. 10 Minuten)

1. Auf <https://supabase.com> ein Projekt anlegen (Region z. B. Frankfurt).
2. **SQL Editor** → Inhalt von `supabase/schema.sql` einfügen → *Run*.
   Legt die Tabellen `profiles`, `favorites`, `documents`, `events` mit Row Level Security, die Trigger (Profil + Standardtermine bei Registrierung), den privaten Storage-Bucket `documents` (nur PDF, max. 5 MB) und die Funktion `delete_own_account()` (für „Konto löschen“) an. **Bestehende Projekte:** Skript erneut ausführen, damit das Löschen des Kontos funktioniert.
3. **Project Settings → API**: `Project URL` und `anon public` Key in `.env` eintragen:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
4. **Authentication → URL Configuration**: *Site URL* und *Redirect URLs* auf die Adresse setzen, unter der die App läuft (z. B. `http://localhost:5173` und deine Produktions-Domain). Wichtig für Bestätigungs- und Passwort-Reset-Links.
5. **Authentication → Providers → Email**: „Confirm email“ nach Wunsch an/aus. Unter *Password security* die Mindestlänge auf **12** setzen (gleiche Regel wie im Formular).
6. Optional für echte E-Mails: **Authentication → SMTP Settings** mit eigenem SMTP-Anbieter (z. B. Brevo, Postmark). Ohne eigenen SMTP verschickt Supabase nur wenige Test-Mails pro Stunde.


## Passwort-Reset per E-Mail auf Netlify aktivieren

**Wichtig:** Die einzelne, bereits gebaute `index.html` ist kein Ersatz für das React-Projekt: Sie enthält im Demo-Modus **keinen Mailversand**. Lade deshalb **dieses Projekt** bei Netlify über ein Git-Repository mit Build hoch oder baue es mit der richtigen `.env`-Konfiguration (`npm run build`) und lade anschließend **den Ordner `dist/`** hoch.

1. Ein **Supabase-Projekt** anlegen und bei Bedarf `supabase/schema.sql` im SQL Editor ausführen. In **Authentication → Providers → Email** die E-Mail-Anmeldung aktivieren.
2. In **Netlify → Site configuration → Environment variables** setzen:
   - `VITE_SUPABASE_URL` = deine echte Supabase-Projekt-URL (z. B. `https://abc.supabase.co`)
   - `VITE_SUPABASE_ANON_KEY` = öffentlicher/publishable Supabase-Key (NIEMALS der geheime `service_role`-Key)
   **Danach einen neuen Build auslösen.** Vite liest diese Werte während des Builds ein. Bei einem manuellen Upload von `dist/` müssen sie stattdessen **lokal vor** `npm run build` gesetzt sein.
3. In **Supabase → Authentication → URL Configuration**:
   - **Site URL** = deine Netlify-Domain, z. B. `https://meine-app.netlify.app`
   - **Redirect URLs** = `https://meine-app.netlify.app/**` (oder mindestens `https://meine-app.netlify.app/?reset=1`). Auch lokale Dev-URLs ergänzen, falls nötig.
4. Unter **Supabase → Authentication → SMTP Settings** einen zuverlässigen Mailversand einrichten. Der Standardversand von Supabase ist für einen echten öffentlichen Betrieb eingeschränkt. Falls du eigene E-Mail-Templates verwendest, muss der Link das `redirectTo`-Ziel korrekt übernehmen (z. B. über `{{ .RedirectTo }}`).
5. Mit einer **neuen Testadresse** registrieren und – falls E-Mail-Bestätigung eingeschaltet ist – bestätigen. Danach auf Netlify `Passwort vergessen?` wählen, die Reset-E-Mail empfangen, den Link auf dem **gleichen Browser** öffnen und ein neues Passwort setzen. Anschließend mit dem neuen Passwort anmelden.

### Teststatus (nicht automatisch erledigt)

- **Im Code vorhanden:** `resetPasswordForEmail()` über Supabase, Reset-Markierung `?reset=1`, Passwort-Formular und `updateUser()`.
- **Im Demo-Modus:** Keine E-Mail – die Oberfläche zeigt jetzt ausdrücklich an, dass Mailversand nicht möglich ist, anstatt einen erfolgreichen Versand vorzutäuschen.
- **Noch selbst prüfen:** Netlify-Build mit echten Konfigurationswerten, korrekte Redirect-URLs, SMTP-Versand, Reset-E-Mail im Postfach und Login mit neuem Passwort. Der Quellcode allein bestätigt keine erfolgreiche Zustellung.

**Spike Plan:** E-Mail-Passwort-Reset über Supabase + Netlify einrichten und Ende-zu-Ende testen.  
**Spike Result (erst nach erfolgreichem Test):** Reset-E-Mail erhalten, Link geöffnet, neues Passwort gespeichert und Anmeldung erfolgreich.

## Funktionsumfang

| Bereich | Funktionen |
| --- | --- |
| Dashboard-Layout | Kopfzeile „Abroadly – Your Semester Abroad, Simplified.“ mit „?“ (Hilfe) und Profil; links Geplantes Semester/Favoriten und Bewerbungszeitstrahl, rechts Suchfeld, Fortschritt, Meine Unterlagen/Vorlagen, Q&A und **Wissen & Material** (ehemals „Info“) |
| Suche | Globale Suche über Seiten, Wissen & Material, Q&A, Vorlagen, Unterlagen, Etappen, eigene Termine und Favoriten (Tastatur: ↑ ↓ Enter Esc) |
| Sprachen | Deutsch und Englisch, umschaltbar auf der Login-Seite und im Profil (wird gespeichert); Texte in `src/i18n/en.ts`, Vollständigkeit prüfen mit `npm run i18n:check` |
| Cookies & Analyse | Cookie-Banner (Alle akzeptieren / Nur notwendige / Einstellungen), jederzeit änderbar; PostHog nur nach Einwilligung |
| Konto | Persönliche Daten bearbeiten, Passwort ändern (mit aktuellem Passwort), Daten als JSON herunterladen, Abmelden, Konto endgültig löschen (mit Passwortbestätigung; löscht Daten und Dateien) |
| Login / Registrierung | Validierung (Pflichtfelder, E-Mail, Passwort ≥ 12 Zeichen mit Groß-/Kleinbuchstaben + Zahl, Abgleich), „Angemeldet bleiben“ (dauerhaft vs. nur Tab), Passwort anzeigen, Fehlermeldungen, E-Mail-Bestätigung |
| Passwort zurücksetzen | Link anfordern, neues Passwort über den Link festlegen (`#passwort-neu`) |
| Intro | Flugzeug-Animation nach dem Login (überspringbar, respektiert „Bewegung reduzieren“) |
| Dashboard | Fortschritt (4 Etappen, 25–100 %), „Weiter arbeiten“ springt zur nächsten Etappe, Hilfe-Chips, Kacheln, Bewerbungszeitstrahl mit echtem „Heute“, Flugzeug = Fortschritt, Pins nach Datum, Agenda, Profil-Kacheln |
| Profil | Persönliche Daten bearbeiten, geplanter Aufenthalt, Favoriten (max. 5) hinzufügen/sortieren/entfernen, Hilfe bei der Auswahl, Auswahl bestätigen |
| Unterlagen | Echte PDF-Uploads (Drag & Drop oder Auswahl, max. 5 MB), Ersetzen, Entfernen, Öffnen, Sperrlogik (LA erst nach Bestätigung, Sprachnachweis erst nach LA), „Bewerbung prüfen“ |
| Termine | Termin anlegen, bearbeiten, löschen; To-dos erledigen; Validierung (Pflichtfelder, Ende nach Beginn) |
| Infos / Stipendien / Wohnen / Q&A / Vorlagen | Alle Kacheln mit Inhalt, Q&A-Suche + Akkordeon, Wohnen-Checkliste (gespeichert), Vorlagen als CSV zum Herunterladen |
| Einstellungen (Profil) | Sprache, Benachrichtigungs-Schalter (gespeichert), Cookie-Einstellungen, Datenschutz, Impressum |

Geschützte Seiten sind nur angemeldet erreichbar; die Anmeldung bleibt nach dem Neuladen bestehen.

## Projektstruktur

```
src/
  components/   Icon (Figma-Icons), ui (Buttons, Felder, Chips …), Sheet, Layout (TopBar, Orb), Plane, GlobalSearch, CookieBanner
  i18n/         tr()/useI18n() und englische Übersetzungen (Schlüssel = deutscher Text)
  lib/          router (Hash-Routing), content (Texte aus Figma), search, analytics (PostHog), validation, format, types
  lib/backend/  Backend-Schnittstelle · supabase.ts · local.ts (Demo-Modus)
  state/        auth, data (Benutzerdaten + Fortschrittslogik), consent (Cookie-Einwilligung), ui (Sheets, Toasts), actions
scripts/        i18n-check.mjs (prüft fehlende Übersetzungen)
  sheets/       alle Bottom Sheets / Dialoge
  screens/      Auth, Intro, Dashboard, Profile, Documents, EventForm, InfoPages
supabase/schema.sql
```

## Hinweise

- Inhalte, die im Figma als Platzhalter markiert sind (DAAD/JW-Beschreibung, Kontaktdaten des International Office, Impressum, Datenschutzhinweise, dritte Vorlage), sind als solche übernommen und in `src/lib/content.ts` zentral austauschbar.
- E-Mail-Erinnerungen werden gespeichert, aber nicht versendet (im Design „Nicht verbunden“). Dafür wäre eine Supabase Edge Function + Mail-Anbieter nötig.
- Die iOS-Statusleiste und der Home-Indikator aus den Figma-Frames sind Geräte-Mockup und werden im Web bewusst nicht nachgebaut.
- Deployment: `npm run build` und den Ordner `dist/` bei Vercel, Netlify, Cloudflare Pages o. Ä. hochladen; dort die beiden `VITE_SUPABASE_*`-Variablen setzen.
