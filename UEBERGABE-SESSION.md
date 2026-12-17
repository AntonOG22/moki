# Übergabe: Moki-Projekt (Repo `antoniscrazy/Claude`, Ordner `moki/`)

## Rolle und Stil
- Antworte **auf Deutsch**, ehrlich, ohne Schmeichelei (Wunsch des Nutzers: lieber offen sagen, was nicht geht oder schwach ist). Kurz halten, nichts als fertig melden, was nicht getestet ist; Ungetestetes klar benennen.
- Nutzer schreibt knapp und mit Tippfehlern. Er ist vermutlich **Anton** (GitHub `antoniscrazy`), das ist eine Annahme. Tim ist ein zweiter Admin.
- Nach jeder Änderung: `python3 build.py` (im Ordner `moki/`), testen, **committen und pushen**, dann **`moki.html` und `moki_weinachten.html` mit SendUserFile schicken** (der Nutzer erwartet die Dateien nach jeder Änderung).
- Nur auf Branch `claude/eloquent-gates-edpxtc` pushen. **Keine Pull Requests**, außer er verlangt es. Commit-Trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` und `Claude-Session: <aktuelle Session-URL>`.
- Der Stop-Hook meldet ungepushte Dateien: dann `git add -A moki && git commit && git push`.

## Was Moki ist
Deutsche, werbefreie Spiele-Website im Poki-Stil. Hosting über Netlify (`mokiorg.netlify.app`; der Nutzer zieht evtl. auf einen anderen Netlify-Account um, gleiche Adresse). Spiele laufen als **Launcher-Hüllen** im eingebauten Player (`#/play/<id>`, `iframe srcdoc`), die Spieldateien liegen im Repo und werden per `raw.githubusercontent.com` bei festem Commit geladen.

## Bauen
- `python3 build.py` erzeugt `moki.html` (alles inline, Bilder als base64), `studio.html` und `moki_weinachten.html` (Weihnachts-Edition).
- Quellen: `index.html`, `style.css`, `app.js`, `games.js`, `config.js`, `accounts.js`, `loginupdate.js`, `creations.js`, `announcements.js`, `tester.js`, `challenge.js`, `stats.js`, `randomspin.js`, `megaintro.js`, `nf.js`; nur Weihnachten: `advent.js`, `stickmen.js`, `playground.js`, `xmasintro.js`, `weihnachten.css`, `xmasgames.js`.
- `launchers/<id>.html` = Spiel-Launcher (der Dateiname ist die Spiel-ID). `xmas/launchers/` + `xmas/<id>.jpg` = Spiele nur für den Adventskalender.
- Bilder: `<id>.jpg` im Ordner `moki/` (400x400), in `games.js` als `image: "<id>.jpg"` (build.py bettet sie ein).
- Sicherungen alter Launcher/Skripte: `moki/backup/`.

## Neues Spiel einbauen (Standardablauf)
1. Launcher-Datei vom Nutzer nach `launchers/<id>.html` kopieren (Upload liegt unter `/root/.claude/uploads/...`). Fehlt `streamingAssetsUrl` (Unity), ergänzen: `streamingAssetsUrl: BASE + "StreamingAssets",` (sonst Fehler "Invalid URL" im Player).
2. Eintrag in `games.js` (id, title, url `#/play/<id>`, category, image, colors, description, added = heutiges Datum für das NEU-Schild).
3. Icon aus dem Bild des Nutzers zuschneiden (400x400, weiße Ecken wegschneiden). Gibt es keins: Platzhalter bauen und das ehrlich sagen.
4. Prüfen: Dateien per `curl` auf raw.githubusercontent.com erreichbar (HTTP 200); Unity im Player starten (Chromium-Argumente `--use-angle=swiftshader --use-gl=angle --enable-unsafe-swiftshader --ignore-gpu-blocklist --enable-webgl --no-sandbox`, 60 bis 90 s warten, auf `iframe.contentWindow.unityGame` prüfen).
5. Spiele mit eigener Touch-Steuerung (Granny, Granny 2, Granny 3, Granny Original): Markieren/Kopieren sperren (Style + Script vor `</head>`).
6. Neuer Launcher ohne Leiste: `<div id="bar">` mit `← Back to Moki` einbauen (`parent.postMessage('moki-close','*')`) und die Spielfläche darunter anpassen (siehe `launchers/flucht.html`). Der Player setzt den Spielnamen automatisch links in die Leiste (`#moki-gt`).
- Die Statistik zählt Spiele automatisch unter ihrer ID.

## Private Spiele und Admin
- `window.MOKI_PRIVATE_GAMES` in `games.js` (stehen nicht in der Liste). Freigabe über `privateOk()` / `applyPrivate()` in `app.js`: Admin (Tim, Anton), Besitzer (`access: "owner"`, nur Anton), Adventskalender (Türchen offen), Geschenk, oder Veröffentlichungsdatum `release`.
- **Flucht!**: Admins vorab, Türchen 24, ab 2026-12-24 für alle. Moki-Original-Animation mit `splash: { tag, by }` (siehe `moniSplash` in `app.js`).
- **Zombie-Highway**: `access: "owner"`, nur Anton.
- Admin wird **serverseitig** bestätigt (`moki_acc_who` / `moki_acc_login` liefern `admin` und `owner`), nur im Speicher gehalten. Das Spiel liest `parent.MOKI_ACC.admin` bzw. `.owner` in `adminFreigeschaltet()`.

## Datenbank (Supabase, Projekt `lgztiptcaqjxufbmvpcv`, Tools `mcp__Supabase__*`)
- Dieselbe Datenbank gehört auch anderen Projekten, **fremde Tabellen nicht anfassen**. Der anon-Schlüssel steht öffentlich in `config.js`, alle Tabellen sind per RLS gesperrt, Zugriff nur über `security definer`-Funktionen.
- Konten: Tabellen `moki_acc`, `moki_acc_sess`, `moki_acc_data`, `moki_acc_cfg`; Funktionen `moki_acc_register/login/who/logout/delete`, `moki_sync_pull/push`, `moki_acc_cleanup`. Name+Passwort, bcrypt, Sitzungstoken (gehasht).
- Grenzen in `moki_acc_cfg`: 20 MB pro Konto, 3000 Einträge, 3 MB pro Wert, 40 MB Schreiben pro Tag, 300 Sicherungen pro Tag, 300 MB gesamt, 3000 Konten, 15 neue Konten pro Stunde. `admin_ids` (Tim, Anton) und `owner_ids` (Anton) sind **Konto-IDs**.
- Statistik: `moki_stat_hit` (Messwerte `view, session, newvisitor, play, secs, intro, random, cat, device, ref, hour, share`). Die Advents-Messwerte (`advent, quiz, gift, flake, music`) werden verworfen, solange die Funktion sie nicht erlaubt (Migration offen, nur auf Wunsch).
- **Echte Konten** (Tim, Anton, Leon, Felix, Enzo, Ironplan, ...) **niemals ändern oder löschen**. Eigene Testkonten (Namen wie `Test...`, `AdmTest...`) nach jedem Test gezielt löschen und `admin_ids`/`owner_ids` wieder auf Tim und Anton zurücksetzen.
- Migrationen mit `apply_migration`, Abfragen mit `execute_sql`.

## Konten im Browser (`accounts.js`)
Anmelde-Knopf in der Kopfzeile, automatisch angemeldet, sichert localStorage und IndexedDB der Spiele komprimiert (nur Änderungen, mindestens 2 Minuten Abstand, 20 MB pro Stunde), lädt auf anderen Geräten. `loginupdate.js` = einmaliger, nicht wegklickbarer Update-Bildschirm (erst nach dem Intro).

## Weihnachts-Edition (`moki_weinachten.html`)
Adventskalender (24 Türchen, alle mit neuen Spielen belegt, Türchen 24 = Flucht!), Quiz, Countdown, Glücksflocken, Geschenklinks (`#/geschenk/<id>/<name>`), Spieluhr (MP3 in `musik/`), Einleitung mit 24 Fragezeichen-Kugeln, laufende Strichmännchen (`stickmen.js`) und Spielplatz (`playground.js`, Knopf neben "Tester werden"), liegender Schnee, weihnachtliche Spielleiste. Vorschau eines Tages: `?advent=N`.

## Testen (sparsam)
- Playwright/Chromium im Container, Routen für externe Hosts mocken (`page.route`), `file://`-Seiten. Test-Schlüssel setzen, damit Intros nicht stören: `localStorage` `moki-intro-v3`, `moki-xmas-intro-v1`, `moki-update-login-v1` = `1`.
- Zeitreisen: `context.clock.install({time: new Date(...)})`.
- Auf `file://` ist localStorage im Testbrowser manchmal flüchtig, deshalb zusätzlich `sessionStorage` als Merker.

## Offene Punkte / bekannte Grenzen
- **Perfect Peel**: aus dem Kalender genommen, im Repo fehlt der Ordner `StreamingAssets` (Launcher unter `xmas/defekt/`). Mit dem Ordner wieder einbaubar.
- Flucht!/Zombie-Highway laden Schriften von Google (Datenschutz-Hinweis an den Nutzer ist erfolgt, er hat nicht entschieden).
- Echte Gerätetests (iPad, Touch) kann ich nicht machen, nur headless. Das immer ehrlich sagen.
- Der Veröffentlichungstag von Flucht! wird im Browser geprüft (Gerätezeit), nicht serverseitig.
- Nutzer hat keine Rechte-/Besitzerfrage geklärt: Wer "ich" ist (Anton oder Tim) ist angenommen.
