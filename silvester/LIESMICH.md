# Moki Silvester 2026

Wird von `build.py` in die normale Seite eingebaut (nicht in die Weihnachts-Ausgabe). Musik, Klänge und Stadtbilder liegen als eigene Dateien in `moki-assets/` und werden erst bei Bedarf geladen.

- **Bis 3. Januar 2027:** Bühne mit Countdown auf der Startseite, dazu die Silvesternacht. Die Show geht am 31. Dezember um 23:59 Uhr von allein auf.
- **Ab 4. Januar 2027:** Auf der Startseite bleibt nur ein Knopf, mit dem man die Show wieder ansehen kann.
- **Testen:** `moki_neu.html?silvester-test` lokal öffnen, dort lässt sich die Zeit verstellen. Auf der echten Seite geht das nicht.

- `silvester.js` Event und Bedienung, `show.js` Ablauf um Mitternacht (Takt der Musik), `buehne.js` Grafik (WebGL2), `himmel.js` Formen und Ersatz ohne WebGL2, `klang.js` Ton
- `stadt/` Skyline: `stadt.py` (Blender, `pip install bpy`) und `backen.py` (macht daraus die drei WebP-Bilder)
- `ton/` Klänge und Musik, Herkunft in `ton/QUELLEN.md`

