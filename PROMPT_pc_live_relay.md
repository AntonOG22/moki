# Prompt für die andere Claude-Session (auf Antons PC)

Kopiere alles unterhalb der Linie in die neue Session.

---

Antworte auf Deutsch, ehrlich, kurz, ohne Schmeichelei. Du arbeitest auf meinem Windows/Mac/Linux-PC (Anton). Aufgabe: Mein PC soll als Live-Empfänger („Relay") für das Moki-Admin-Panel „Wer ist gerade da?" dienen, damit ich ca. **5 bis 10 Bilder pro Sekunde** von den Geräten sehe, die gerade auf Moki spielen. Mein PC muss dabei **abgesichert** bleiben, und die Bilder müssen danach **wieder gelöscht** sein. Im Admin-Bereich will ich die Karten **anklicken** und das Fenster **im Vollbild** sehen.

Arbeite im Repo `antoniscrazy/Claude` (Ordner `moki/`). Branch für Moki-Änderungen: `claude/eloquent-gates-edpxtc`. Nur auf diesen Branch pushen, keine Pull Requests. Nach jeder Änderung an Moki: `python3 build.py` im Ordner `moki/`, testen, committen, pushen. Falls der Branch fehlt: erst fragen.

## Was es schon gibt (nicht neu erfinden)

- `moki/watch.js` läuft auf jeder Moki-Seite. Es meldet alle 5 s Gerät, Name, Seite/Spiel und ein kleines JPEG per Supabase-Funktion `moki_watch_push` (Projekt `lgztiptcaqjxufbmvpcv`, Zugriff nur über SECURITY-DEFINER-Funktionen, Anon-Key steht in `moki/config.js`).
- Das Bild kommt aus `snapshot()` in `watch.js`. Bei laufenden Spielen liest `window.__mokiSnap()` (definiert in `moki/app.js`, Funktion `mokiCanvasPatch`) die größte Canvas aus (bis 320 px breit, JPEG mit anpassbarer Qualität). Spiele ohne Canvas rendert html2canvas. Das ist langsam und schafft realistisch nur etwa 1 bis 2 Bilder pro Sekunde.
- Der Hinweis „👀 Anton schaut zu" erscheint nur, solange mein Admin-Board offen ist. Dafür fragt die Seite alle 4 s `moki_watch_active` ab. Das Flag setzt `moki_watch_list`, wenn das Board Daten holt. **Diese Transparenz muss bleiben:** Hinweis sichtbar und Bilder nur senden, solange ich wirklich zuschaue.
- Das Admin-Board ist die Seite `/moki/watch` im Dienst `game-gate` (`game-gate/server.js`, Branch `claude/gallant-goodall-no5vks`, Render-Service `srv-dbpkvgd6e07s73daaum0`). Es zeigt Karten, ich kann Geräte benennen (`moki_watch_setname`), und ein Klick auf ein Bild öffnet es groß.
- Den Admin-Schlüssel der Datenbank (`DB_SECRET` im game-gate-Server) **niemals** ausgeben, committen oder in Chat/Logs schreiben.

## Ziel-Architektur (bitte prüfe sie kurz, melde Einwände, bevor du baust)

1. **Relay auf meinem PC**, klein, ohne unnötige Abhängigkeiten (Node.js nur mit eingebauten Modulen, oder Python-Standardbibliothek):
   - Lauscht **nur auf 127.0.0.1**, nie auf 0.0.0.0.
   - Von außen erreichbar **nur über einen Cloudflare Tunnel** (`cloudflared`, kostenlos, keine Router-Portfreigabe, keine offene Eingangs-Firewall-Regel). Es darf nur der Relay-Port durch den Tunnel, sonst nichts vom PC.
   - Endpunkte:
     - `POST /frame`: nimmt ein Bild von einem Moki-Gerät an (Details unten).
     - `GET /view`: die Admin-Ansicht (nur für mich, mit Passwort/Token, siehe unten).
     - `GET /stream` (SSE oder WebSocket) liefert der Admin-Ansicht die Bilder live.
     - `GET /active`: sagt, ob jemand die Admin-Ansicht offen hat (für den Hinweis und das Senden).
2. **Clients (Moki-Seiten)**: Sie fragen weiter `moki_watch_active` ab. Zusätzlich liefert die Funktion die aktuelle **Relay-URL** mit (Tunnel-URL). Ist das Relay aktiv und erreichbar, senden sie Bilder mit **5 bis 10 fps direkt an das Relay**, mit `fetch(..., {keepalive:false})`, Body = JPEG-Blob, Header mit Geräte-ID. Ist es nicht erreichbar, fallen sie auf das bisherige Supabase-Verfahren (alle 5 s) zurück. Der Textstatus (Gerät, Seite, Spiel) kann weiter per Supabase laufen oder mit im Frame-Header.
3. **Relay-URL bekannt machen**: Das Relay setzt die aktuelle Tunnel-URL und einen Herzschlag in Supabase (neue Admin-Funktion, z. B. `moki_watch_set_relay(p_admin, p_url)`; Tabelle RLS-gesperrt, `moki_watch_active` gibt `{active, url}` zurück). `active` ist nur dann wahr, wenn das Relay innerhalb der letzten ca. 20 s einen Herzschlag gesendet hat UND meine Admin-Ansicht offen ist. Der Admin-Schlüssel liegt nur in einer Umgebungsvariable auf meinem PC, nie im Repo.
4. **Admin-Ansicht auf dem PC** (`/view`, vom Relay selbst ausgeliefert, damit auf dem Server keine Bilder mehr liegen): Kachelraster aller Geräte mit Name, Gerät, Seite/Spiel, Alter; Klick auf eine Kachel öffnet das Fenster **im Vollbild** (Fullscreen-API oder Overlay, Esc/Klick schließt, es läuft live weiter, Bild skaliert mit `object-fit: contain`, nichts abgeschnitten). Unbekannte Geräte lassen sich per Klick benennen (bestehende Funktion `moki_watch_setname` oder lokal im Relay).

## Sicherheit (das ist die wichtigste Anforderung)

Von der Website darf **nichts ausgeführt, gespeichert oder weitergegeben** werden. Eingehende Daten sind unvertrauenswürdig, jeder im Internet könnte `POST /frame` aufrufen.

- Bilder **nur im Arbeitsspeicher** halten (pro Gerät nur das neueste Bild, ein Ringpuffer, höchstens ca. 200 Geräte), **nie auf die Platte schreiben**, nie ausführen, nie als Datei oeffnen. Nach spätestens 30 s ohne neues Bild wird das Gerät samt Bild aus dem Speicher entfernt. Beim Beenden des Relays ist alles weg.
- `POST /frame` streng prüfen: Methode, `Content-Type: image/jpeg`, **maximal 60 KB**, die ersten Bytes müssen `FF D8 FF` sein und die letzten `FF D9`, Geräte-ID nur `[a-f0-9]{6,40}`, Textfelder (Name/Seite/Spiel) auf feste Länge kürzen. Alles andere: 400/413 und verwerfen. Lieber nicht re-encoden. Optional: Bild mit einer sicheren Bibliothek dekodieren und neu kodieren, um Parser-Bugs auszuschließen. Dann aber eine gepflegte Bibliothek verwenden.
- **Rate-Limit** pro Geräte-ID und pro IP (z. B. max. 12 Frames/s je Gerät, 100 req/s gesamt), Verbindungslimit, Timeouts für langsame Clients (Slowloris), Header-/Body-Größenlimits.
- **CORS**: nur die echten Moki-Ursprünge erlauben (frage mich nach der Adresse, auf der Moki gehostet wird; `file://` zählt als Origin `null`, bedenke das). Für `/view`, `/stream`, `/active` **keine** CORS-Freigabe nötig.
- `/view` und `/stream`: Zugang nur mit meinem Passwort/Token (zufällig, lang, aus einer Umgebungsvariable, Cookie `HttpOnly`, `SameSite=Strict`), bevorzugt zusätzlich Cloudflare Access oder Tunnel-Pfadregeln, sodass `/view` und `/stream` **gar nicht** über den Tunnel erreichbar sind, nur lokal auf `127.0.0.1`. Nur `POST /frame` und `GET /active` gehen durch den Tunnel (z. B. per Ingress-Regeln in der `cloudflared`-Config).
- Auslieferung: `Content-Type: image/jpeg` + `X-Content-Type-Options: nosniff`; die Admin-Seite mit strenger CSP (`default-src 'self'; img-src 'self' blob: data:`), Namen/Texte nur per `textContent`, nie `innerHTML`.
- Relay als **normaler Benutzer ohne Adminrechte** laufen lassen (nicht als root/Administrator), kein `eval`, kein `child_process`/`exec` mit Eingabedaten, keine Pfade aus Eingaben, keine Dateiuploads, keine Dynamikladung. Abhängigkeiten minimal und mit festen Versionen. `npm audit` bzw. Äquivalent ausführen.
- Keine Schlüssel/Passwörter im Repo, in Logs oder Chat. Logs enthalten keine Bildinhalte und keine IPs länger als nötig.
- Schreibe am Ende eine kurze Liste „Angriffsfläche & Gegenmaßnahmen" und teste sie wirklich: Fehlformatierte Dateien (z. B. HTML/EXE mit `Content-Type: image/jpeg`), Übergröße, falscher Token, Flut von Anfragen, `curl` auf `/view` über den Tunnel muss scheitern.

## Leistung (ehrlich bleiben)

- 5 bis 10 fps sind nur erreichbar, wo der Client schnell ein Bild bekommt: bei Canvas-Spielen per `canvas.drawImage` auf ein kleines Zielcanvas (320 bis 480 px breit) + `toBlob('image/jpeg', 0.5)`, per `requestAnimationFrame`/Zeitgeber gedrosselt, **maximal ein Bild gleichzeitig in Arbeit** (nicht stapeln).
- Bei Nicht-Canvas-Spielen (nur html2canvas möglich) werden es nur ca. 1 bis 2 fps. Miss das und sag mir ehrlich die Zahlen pro Spielart. Wenn es dort nicht geht, schlage Alternativen vor (z. B. `getDisplayMedia` mit Zustimmung des Spielers wäre ein anderes Thema, nur vorschlagen, nicht einbauen).
- Messe auch: Bildgröße, Bandbreite pro Gerät (Ziel unter ca. 300 KB/s), CPU-Last auf dem Spielgerät. Bei Überlast automatisch Bildrate und Qualität senken. Das Spiel darf nicht ruckeln.

## Ablauf, den ich möchte

1. Lies zuerst `moki/watch.js`, `moki/app.js` (`mokiCanvasPatch`, `__mokiSnap`) und den Block „Wer ist gerade da?" in `game-gate/server.js`, dann fasse in 10 Zeilen deinen Plan zusammen und nenne Einwände zur Architektur.
2. Baue das Relay (`relay/` im Repo, README mit Start-Anleitung für meinen PC und Tunnel-Einrichtung Schritt für Schritt, ich bin kein Profi).
3. Passe `watch.js`, die Datenbank (Migration über die Supabase-Tools, falls verfügbar, sonst als SQL-Datei zum Einfügen) und die Admin-Ansicht an.
4. Teste lokal und end-to-end (Playwright/Chromium ist vorhanden), inklusive der Sicherheitstests oben.
5. Wenn das Relay aus ist oder der PC aus: Moki läuft normal weiter, ohne Fehler, und der Hinweis „Anton schaut zu" erscheint nicht.
6. Berichte am Ende ehrlich: Was ist getestet, was nicht (echte Geräte wie iPad habe ich nicht), welche gemessenen fps, welche Restrisiken.

Frage nur nach, wenn du wirklich blockiert bist. Bei allem Zerstörerischen oder Außenwirksamen (Push auf andere Branches, Deploy, Schlüssel) vorher fragen.
