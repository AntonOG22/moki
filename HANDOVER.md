# Weiterbauen an Moki

- Bauen: `python3 build.py` erzeugt `moki.html`, `moki_weinachten.html`, `studio.html`. Hochladen: die HTML-Datei(en) plus `_redirects` und `moki-version-retired.txt` auf Netlify.
- Spiele: jede Kachel steht in `games.js`, der Launcher in `launchers/<id>.html`. Die Launcher laden die Spieldateien per jsDelivr aus dem alten Repository `antoniscrazy/Claude` (feste Commit-Nummer in jedem Launcher). Das alte Repository muss deshalb erhalten bleiben und oeffentlich sein, sonst gehen die Spiele nicht mehr.
- Neues Spiel: Eintrag in `games.js`, Bild als `<id>.jpg`, Launcher kopieren und die Commit-Nummer anpassen, dann bauen. Mit `from: "JJJJ-MM-TT"` erscheint ein Spiel erst ab dem Datum.
- Datenbank: Supabase `lgztiptcaqjxufbmvpcv` (Konten, Profile, Verlosung). Admin-Funktionen brauchen das Geheimnis `DB_SECRET` (steht nicht im Repository).
- Dashboard: `game-gate/server.js` laeuft als Cloudflare Worker (https://moki-admin.u2186079255.workers.dev, `worker.mjs`, Deploy automatisch bei Push; frueher Railway und Render).
- Android-App: `Moki.apk` (liegt neben dem Quelltext und wird in `moki.html` eingebettet), Prompts in `android-app/`.
- Stand der Aktionen: Nikolaus-Stiefel bis 9. Dezember, Verlosung am 10. Dezember (siehe `supabase/2026-12-nikolaus.sql`).

## Bandbreite / Upload (seit Dez 2026)
`python3 build.py` erzeugt zusaetzlich `moki-assets/` (Dateien mit Inhalts-Hash, 1 Jahr Cache via `_headers`) und `moki-upload.zip`.
Ausgelagert: APK, Musik (m4a), Launcher > 1 MB (werden beim Spielstart per fetch geladen, `MOKI_LAUNCH_URL`). Bilder sind WebP inline.
Hochladen auf Netlify: Inhalt von `moki-upload/` (index.html, moki_weinachten.html, moki-assets/, _headers, _redirects, moki-version-retired.txt).
Alte Hash-Dateien duerfen bleiben; neue Namen entstehen nur bei geaendertem Inhalt.
