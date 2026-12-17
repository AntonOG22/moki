# Prompt: Moki Android-App (APK)

Kopiere alles unter der Linie in die neue Session.

---

Baue mir eine Android-App als APK für meine Web-Seite **Moki** (https://mokiorg.netlify.app). Antworte auf Deutsch, kurz und ehrlich, ohne Schmeichelei. Benutze in der App-Oberfläche keine Emojis.

## Ziel
Die App ist ein dünner Rahmen um die Web-Seite. Sie lädt **immer live** von `https://mokiorg.netlify.app`. Ich installiere die APK genau einmal. Wenn ich die Seite aktualisiere, ist die App sofort auf dem neuesten Stand, ohne neue APK. Es darf keine Seitendaten in der APK stecken, nur die Hülle.

## Technik (bitte so umsetzen)
- **Nativ in Kotlin, ein Gradle-Projekt mit einer einzigen Activity und einer `WebView`.** Kein Capacitor, kein Cordova, kein Trusted Web Activity (TWA braucht eine Digital-Asset-Links-Datei und eine feste Signatur, die ich hier nicht pflegen will).
- App-Name `Moki`, Paketname `org.moki.app`, minSdk 24, target/compile SDK 34 oder höher.
- Startseite: `https://mokiorg.netlify.app`. Die URL steht an genau einer Stelle (Konstante oder `strings.xml`).
- Aktuell bleiben: normales HTTP-Caching der WebView, **kein** eigenes Offline-Caching der Seite und **kein** `LOAD_CACHE_ELSE_NETWORK`. Standard-Cache-Modus lassen, damit neue Versionen der Seite ankommen.
- WebView-Einstellungen:
  - `javaScriptEnabled`, `domStorageEnabled`, `databaseEnabled`, `mediaPlaybackRequiresUserGesture = false`
  - Mixed Content nicht blockieren, wenn die Seite es braucht, sonst Standard
  - **Cookies von Drittanbietern erlauben** (`CookieManager.setAcceptThirdPartyCookies(webView, true)`) und `setAcceptFileSchemeCookies` nicht nötig. Moki lädt Spiele in eingebetteten Fenstern (iframes) von anderen Adressen, die ihren eigenen Speicher brauchen.
  - Zoom aus (`setSupportZoom(false)`, `builtInZoomControls = false`), Text-Zoom auf 100 %
  - Lange Tippen/Kontextmenü auf Text aus (`setOnLongClickListener { true }`, `isLongClickable = false`)
  - Hardware-Beschleunigung an, WebView-Debugging nur im Debug-Build
- `WebChromeClient` mit **Vollbild-Unterstützung** (`onShowCustomView` / `onHideCustomView`), damit Spiele und Videos in den Vollbildmodus gehen können, und mit `onPermissionRequest` nur für Audio-Wiedergabe, kein Mikrofon/Kamera anfragen.
- **Zurück-Taste**: erst `webView.goBack()`, wenn möglich, sonst App schließen. Auf Android 13+ `OnBackPressedCallback` verwenden.
- **Links**: alles auf `mokiorg.netlify.app` bleibt in der App. Alle anderen Webadressen, die als Hauptseite geöffnet werden sollen (nicht eingebettete Spiele-iframes), öffnen im Standard-Browser. Eingebettete Spiele-iframes dürfen nicht blockiert werden, die Navigation innerhalb von Frames also nicht abfangen.
- **Fehlerseite ohne Internet**: bei `onReceivedError` für die Hauptseite eine kleine lokale Seite aus `assets/offline.html` zeigen (Moki-Logo, Text „Keine Verbindung“, Knopf „Erneut versuchen“ ruft `location.reload` bzw. lädt die Start-URL neu). Diese Seite ist die einzige lokale Seite in der App und enthält keinen Moki-Inhalt.
- **Vollbild/Immersive**: Statusleiste und Navigationsleiste dunkel `#0a0d2b`, Inhalt darf unter die Systemleisten laufen (Edge-to-Edge) mit korrekten Insets. Bildschirm bleibt an, solange die App im Vordergrund ist (`FLAG_KEEP_SCREEN_ON`), weil man Spiele spielt. Hoch- und Querformat erlauben, `configChanges` für Orientierung und Größe so setzen, dass die Seite beim Drehen **nicht** neu lädt.
- **User-Agent**: hänge `" MokiApp/1.0"` an den Standard-User-Agent der WebView an (`settings.userAgentString = settings.userAgentString + " MokiApp/1.0"`). Die Seite erkennt daran, dass sie in der App läuft, und blendet dort die Werbekarte für die App aus.
- Zustand sichern: `onSaveInstanceState` / `webView.saveState` und wiederherstellen, damit Prozess-Tod nicht alles zurücksetzt.
- Berechtigungen: nur `INTERNET` und `ACCESS_NETWORK_STATE`.
- Ladeanzeige: dünner Fortschrittsbalken oben in Mint `#00e5a8`, während die Seite lädt. Kein Splash-Bild nötig, aber ein Android-12-Splash mit dem Moki-Icon auf `#0a0d2b`.
- Datei-Auswahl (`onShowFileChooser`) unterstützen, falls die Seite Dateien öffnen lässt.

## Logo und Farben
Die fertigen Icons liegen im Repository `antoniscrazy/Claude` im Ordner `moki/android-app/icons/` (Branch `claude/eloquent-gates-edpxtc`):

| Datei | Verwendung |
|---|---|
| `moki-icon-512.png`, `moki-icon-192.png`, `moki-icon-1024.png` | normales Icon, abgerundetes Quadrat |
| `moki-icon-maskable-512.png` | vollflächig, für maskierte Formen |
| `moki-icon-foreground-432.png` | Vordergrund für das **adaptive Icon** (`mipmap-anydpi-v26/ic_launcher.xml`), transparenter Hintergrund |
| `moki-icon.svg`, `moki-icon-maskable.svg`, `moki-icon-foreground.svg` | Vorlagen |

Hintergrund des adaptiven Icons: einfarbig `#0a0d2b`. Daraus bitte alle Mipmap-Größen (mdpi bis xxxhdpi) für `ic_launcher` und `ic_launcher_round` erzeugen und das Play-Store-Icon in 512 px als `ic_launcher-playstore.png` ablegen. Markenfarben: Mint `#00e5a8`, Gold `#ffd23f`, Nachtblau `#0a0d2b`.

## Bauen
1. Prüfe zuerst, ob Java (JDK 17), Gradle und das Android-SDK da sind (`java -version`, `sdkmanager --version`). Wenn nicht, installiere sie (cmdline-tools, `platforms;android-34`, `build-tools;34.0.0`), soweit das Netzwerk es erlaubt. Wenn Hosts blockiert sind, sage mir genau welche Hosts du brauchst, statt abzubrechen.
2. Baue **`assembleRelease`** und signiere die APK. Erzeuge dafür einen eigenen Release-Keystore (`keytool`), schreibe Passwörter **nicht** in Dateien, die ins Repository gehen, und committe den Keystore **nicht**. Sage mir am Ende, wo er liegt und dass ich ihn sichern muss, denn ohne denselben Schlüssel kann die App später nicht über die alte hinweg aktualisiert werden. Wenn das Signieren nicht klappt, liefere zumindest eine Debug-APK und sage das klar dazu.
3. Falls im Container kein Android-Build möglich ist: lege stattdessen einen GitHub-Actions-Workflow (`.github/workflows/android.yml`) an, der die APK baut und als Artefakt hochlädt, und sage mir, wie ich ihn starte.
4. Prüfe, wenn möglich, die APK: `aapt dump badging` (Paketname, Berechtigungen, Icon), und starte sie ggf. in einem Emulator. Wenn du das nicht prüfen kannst, schreibe das ehrlich.

## Abgabe
- Projekt in einen eigenen Ordner `moki-android/` im Repository `antoniscrazy/Claude` auf einem **neuen Branch** (nicht in den Ordner `moki/` mischen). Kein Pull Request, außer ich sage es.
- Die fertige, signierte APK mit `SendUserFile` an mich schicken (Dateiname genau `Moki.apk`). Ich lege sie neben `index.html` in den Netlify-Ordner. Die Download-Seite der Web-Seite (`/mokihandyapp`) verlinkt auf `/Moki.apk`.
- Kurze Anleitung (5 Zeilen): installieren (unbekannte Quellen erlauben), wie ich die Start-Adresse ändere, wie ich neu baue.
- Bitte nichts an der Web-Seite selbst ändern. Wenn dir etwas an der Seite fehlt (zum Beispiel ein Web-App-Manifest), schreib es mir als Vorschlag.

## Wichtig zu wissen
- Die Seite nutzt Konten über Supabase und ein Premium-System. Die App braucht dafür nichts Besonderes, nur normalen Internetzugriff, und `localStorage` muss zwischen App-Starts erhalten bleiben (Login und Spielstände hängen daran).
- Die Seite sperrt selbst Kopieren, Markieren und Zoomen. Die WebView-Einstellungen oben sollen dazu passen.
- Die Seite spielt zum ersten Start einen Trailer von etwa einer Minute. Das ist gewollt.
- Sag mir ehrlich, was du nicht testen konntest (zum Beispiel echtes Gerät, Vollbild in Spielen, Drittanbieter-Speicher in eingebetteten Spielen).
