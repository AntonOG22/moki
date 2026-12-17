# Zusatz-Prompt: Benachrichtigungen und Ton in der Moki-App

Kopiere alles unter der Linie in dieselbe Session, die die APK baut (oder in eine neue, wenn die APK schon fertig ist).

---

Erweitere die Moki-Android-App (`moki-android/`) um **Benachrichtigungen mit Ton**. Antworte auf Deutsch, kurz und ehrlich. Keine Emojis in der App-Oberfläche.

## Was die Web-Seite schon kann (nicht ändern)
Die Seite erkennt die App am User-Agent (`MokiApp/1.0`, Pflicht) und an einem JavaScript-Objekt namens **`MokiApp`**. Nur in der App (beides vorhanden) gibt es diese Funktionen, im Browser sieht man nichts davon. Wenn das Objekt da ist, zeigt Moki auf der Startseite eine Karte „Benachrichtigungen und Ton“ mit einem Fenster „App-Einstellungen“. Dieses Fenster ruft **genau diese Methoden** auf. Bitte exakt so umsetzen (`webView.addJavascriptInterface(MokiBridge(...), "MokiApp")`, alle Methoden mit `@JavascriptInterface`, nur Strings zurückgeben, kein Objekt):

| Methode | Rückgabe / Wirkung |
|---|---|
| `getSettings()` | JSON-String `{"push":true,"updates":true,"games":true,"announce":true,"sound":true,"vibrate":false}` (Standardwerte so, `vibrate` aus) |
| `setSettings(json)` | speichert dieselben Schlüssel (SharedPreferences), wirkt sofort |
| `getPermission()` | `"granted"`, `"denied"` oder `"unknown"` (bei Android < 13 immer `"granted"`) |
| `requestPermission()` | fragt `POST_NOTIFICATIONS` an (Android 13+), danach im WebView `window.dispatchEvent(new Event("moki-app-permission"))` auslösen |
| `openSystemSettings()` | öffnet die Benachrichtigungs-Einstellungen der App in Android |
| `testNotification()` | zeigt sofort eine Test-Meldung („Moki: So klingt eine Meldung.“) mit den aktuellen Einstellungen |

Das Manifest bekommt `POST_NOTIFICATIONS` (und weiterhin nur `INTERNET`, `ACCESS_NETWORK_STATE` sonst; `RECEIVE_BOOT_COMPLETED` nur, wenn du es für den Neustart der Abfrage brauchst).

## Wie die App Neuigkeiten erfährt (ohne Firebase, ohne Konto, ohne Schlüssel)
Die App fragt im Hintergrund selbst nach. **WorkManager**, `PeriodicWorkRequest` alle **15 Minuten** (das ist das Minimum von Android), Bedingung `NetworkType.CONNECTED`. Ein Lauf macht:

1. **Feed** laden: Es gibt **keine Extra-Datei**. Der Feed steckt in der Startseite selbst. Lade `GET https://mokiorg.netlify.app/?t=<Zeit>` (Cache umgehen, als Text) und lies mit dem regulären Ausdruck `<script type="application/json" id="moki-app-feed">(.*?)</script>` (DOTALL) den JSON-Block. Format:
   ```json
   { "v": 1,
     "update": { "id": "2026-12-04-premium", "title": "Moki Premium ist da", "text": "..." },
     "games": [ { "id": "zilcargo", "title": "Zilcargo", "added": "2026-12-01" }, ... ],
     "total": 111 }
   ```
   Den Block erzeugt `build.py` und baut ihn in `moki.html` ein. `games` enthält die 12 neuesten öffentlichen Spiele, neueste zuerst.
2. **Ankündigungen** laden: Supabase-Funktion `moki_announcements_active` per `POST {sbUrl}/rest/v1/rpc/moki_announcements_active` mit Body `{}` und den Headern `apikey` und `Authorization: Bearer` mit dem öffentlichen `sbKey`. `sbUrl` und `sbKey` stehen in der Datei `moki/config.js` des Repositories `antoniscrazy/Claude` (Branch `claude/eloquent-gates-edpxtc`). Es ist der öffentliche Anon-Schlüssel, den jeder Browser sowieso bekommt, er darf in der App stehen. Antwort: Liste mit `id`, `title`, `body`, `emoji`, `link_url`, `link_label`. Zeige nur `title` und `body`, **keinen** Emoji-Wert aus dem Feld.
3. **Vergleichen** mit dem zuletzt Gesehenen (SharedPreferences):
   - `update.id` anders als gespeichert → Meldung „Neues Update“ (`update.title`, `update.text`), Kanal „Updates“.
   - Spiele-IDs, die vorher nicht in der gespeicherten ID-Liste waren → Meldung „Neues Spiel“ bzw. „Neue Spiele“. Bei einem Spiel: Titel; bei mehreren: „Zilcargo, Fishing Game und 2 weitere“. Kanal „Neue Spiele“.
   - Ankündigungs-`id`s, die neu sind → je eine Meldung, Kanal „Ankündigungen“.
   - **Beim allerersten Lauf nichts melden**, nur den Stand speichern, sonst bekommt jeder sofort einen Haufen Meldungen. Höchstens 3 Meldungen pro Lauf, der Rest wird zusammengefasst. Gleiche Meldung nie zweimal.
4. Nur melden, wenn `push` an ist, die Erlaubnis da ist und die jeweilige Kategorie (`updates`, `games`, `announce`) an ist. **Den gespeicherten Stand trotzdem immer aktualisieren**, damit beim Wieder-Einschalten nicht alte Dinge nachkommen.
5. Fehler (kein Netz, 404) still ignorieren, nächster Lauf probiert es wieder.

## Meldungen und Ton
- Drei **Benachrichtigungskanäle** („Updates“, „Neue Spiele“, „Ankündigungen“), jeweils in zwei Varianten **mit Ton** und **ohne Ton** (Kanal-Einstellungen lassen sich nach dem Anlegen nicht mehr ändern, darum zwei Kanäle pro Kategorie, z. B. `updates_sound` und `updates_silent`). Je nach Einstellung `sound` den passenden Kanal benutzen. Wichtigkeit `IMPORTANCE_DEFAULT`, Ton = Standard-Benachrichtigungston. `vibrate` entsprechend am Kanal bzw. per Pattern (auch hier eigene Kanalvarianten oder nur bei `vibrate` ein Vibrationsmuster, das du sauber löst).
- Kleines Symbol: ein einfaches, einfarbiges Moki-Symbol (Vektor, weiß auf transparent, aus dem Ring mit Play-Dreieck abgeleitet). Farbe der Meldung Mint `#00e5a8`. Großes Symbol nicht nötig.
- **Antippen** öffnet die App. Bei „Neues Spiel“ mit genau einem Spiel zusätzlich `https://mokiorg.netlify.app/#/spiel/<id>` laden. Bei „Update“ und „Ankündigung“ die Startseite.
- Die Einstellungs-Karte erscheint erst, wenn die Bridge da ist. Ältere Versionen ohne Bridge dürfen nichts kaputt machen.

## Danach
- Neu bauen, wieder signieren **mit demselben Schlüssel wie vorher** (sonst kann die App nicht über die alte hinweg aktualisiert werden), `versionCode` erhöhen, APK als `Moki.apk` schicken.
- Prüfen, was du kannst: Bridge-Methoden, Kanäle, Worker-Logik gegen eine Test-Startseite mit diesem Block (lokaler Server), Erst-Lauf-Verhalten. Sag ehrlich, was du **nicht** testen konntest (zum Beispiel echtes Gerät, Doze-Modus, Verzögerungen im Hintergrund).
- **Wichtig, ehrlich dem Nutzer sagen:** Die Abfrage alle 15 Minuten ist **keine** Sofort-Push-Nachricht. Android kann sie im Energiesparmodus verzögern. Echte Sofort-Pushs gehen nur mit Firebase Cloud Messaging (Firebase-Projekt, `google-services.json` und ein Sende-Schlüssel auf dem Server). Das ist eine mögliche zweite Ausbaustufe. Mach es **nicht** ungefragt, aber nenne es als Option.
