# 5 Prompts für Premium-Spiele

Jeder Prompt besteht aus dem gemeinsamen Teil (immer zuerst einfügen) und dem Spiel-Teil.

## Gemeinsamer Teil (vor jedem Spiel einfügen)

```
Baue ein vollwertiges Browserspiel als EINE einzige HTML-Datei (kein Build, keine externen Dateien, keine CDN-Links, funktioniert offline). Es ist ein Premium-Spiel für die Plattform "Moki" und muss sich wie ein richtiges, gekauftes Spiel anfühlen, nicht wie ein Prototyp.

Technik und Plattform:
- Eine Datei, Vanilla JavaScript, Canvas 2D oder WebGL. Bibliotheken nur, wenn sie komplett in der Datei stehen.
- Oben eine feste Leiste: <div id="bar"><a id="moki-back" href="#" onclick="parent.postMessage('moki-close','*');return false;">&larr; Back to Moki</a><span id="moki-gt"></span></div> (Stil wie die anderen Moki-Spiele: schmale dunkle Leiste, Zurück-Knopf links). Das Spiel füllt den Rest der Höhe.
- Läuft in einem iframe. Muss in jeder Größe funktionieren (Handy hochkant und quer, Tablet, Desktop), mit devicePixelRatio-Skalierung, ohne dass etwas abgeschnitten wird.
- Steuerung: Tastatur und Maus UND Touch (virtuelle Sticks oder große Tasten, die man mit dem Daumen trifft). Mehrfach-Touch muss gehen. Seite darf beim Spielen nie scrollen oder zoomen (touch-action:none auf dem Spielfeld).
- Stabile 60 FPS: feste Update-Schrittweite, requestAnimationFrame, Objekt-Pools für Partikel und Geschosse, keine Speicherlecks. Pausiert automatisch, wenn der Tab im Hintergrund ist.
- Spielstand und Bestwerte in localStorage unter Schlüsseln mit dem Präfix "moki-<spielname>-" speichern (Moki synchronisiert diese Schlüssel mit dem Konto). Alles in try/catch.
- Sound komplett selbst erzeugt mit WebAudio (keine Dateien): Effekte für Treffer, Sammeln, Level-Up, Tod, UI-Klicks, dazu eine einfache loopende Musikspur. Stumm-Knopf, merkt sich die Einstellung. Audio erst nach der ersten Eingabe starten.
- Sprache der Oberfläche: Deutsch. Keine Emojis in der Oberfläche, nur gezeichnete Grafik und Schrift.

Qualität (das ist der wichtigste Teil):
- Eigener, durchgängiger Grafikstil mit Farbpalette, weichen Verläufen, Glow, Schatten. Alles wird im Code gezeichnet, aber es muss hochwertig aussehen.
- "Game Feel": Screenshake, Hit-Pause, Partikel, Zahlen die aufpoppen, weiche Kamerabewegung, Easing bei jeder UI-Animation, Übergänge zwischen den Bildschirmen.
- Vollständiger Spielablauf: Titelbildschirm, kurzes Tutorial im Spiel, Pause-Menü, Game-Over mit Zusammenfassung, Neustart mit einem Tastendruck, Einstellungen (Ton, Effekte-Stärke).
- Fortschritt, der motiviert: Freischaltungen, Aufwertungen oder Ziele, die man über mehrere Runden verfolgt, und Bestwerte.
- Fairer Schwierigkeitsgrad mit sanfter Kurve. Keine unfairen Tode.
- Robust: keine Fehler in der Konsole, kein Absturz beim Größenändern oder Tab-Wechsel.

Am Ende: starte das Spiel selbst mit einem Headless-Browser, spiele es automatisiert eine Weile, mache Screenshots vom Titel, vom Spielgeschehen und vom Game-Over und behebe alles, was kaputt oder hässlich aussieht. Zeige mir die Screenshots.
```

## 1. Void Survivors (Roguelite-Action)

```
Spiel: "Void Survivors", ein Roguelite-Action-Spiel von oben (Top-Down) im Stil von Vampire Survivors und Brotato.

Idee: Du steuerst ein kleines Schiff in einer endlosen Arena im All. Die Waffen feuern automatisch, du steuerst nur Bewegung und Ausweichen. Gegner strömen in immer größeren Wellen heran. Besiegte Gegner lassen Energiekristalle fallen. Mit genug Kristallen steigst du auf und wählst 1 von 3 zufälligen Aufwertungen.

Muss enthalten:
- 6 Waffentypen (z. B. Zielsuchraketen, rotierende Klingen, Kettenblitz, Schockwelle, Laserstrahl, Minen), jede mit 5 Stufen und einer Entwicklung (Evolution), wenn man sie mit einem passenden Passiv kombiniert.
- 8 Passive (Tempo, Schaden, Feuerrate, Reichweite, Magnet, Leben, Rüstung, Glück).
- 10 Gegnertypen mit eigenem Verhalten (Schwärmer, Schütze, Panzer, Kamikaze, Teiler, Heiler, Teleporter) und alle 3 Minuten einen Boss mit mehreren Phasen und lesbaren Angriffsmustern.
- Mindestens 3 Schiffe mit eigenen Startwaffen und Werten, per Meta-Fortschritt (Sterne aus den Runden) freischaltbar. Dauerhafte Verbesserungen in einem Shop zwischen den Runden.
- 15 Minuten pro Runde als Ziel, danach Endlos-Modus.
- Hunderte Gegner gleichzeitig ohne Ruckeln (räumliches Raster für Kollisionen, Objekt-Pools).
- Schadenszahlen, Trefferblitze, Partikel, Screenshake, ein Bildschirm-Rand der bei wenig Leben pulsiert.
- Parallax-Sternenhintergrund mit Nebel, der sich mit der Kamera bewegt.
```

## 2. Moki Deck (Deckbuilder-Roguelike)

```
Spiel: "Moki Deck", ein rundenbasiertes Deckbuilder-Roguelike im Stil von Slay the Spire.

Idee: Du kletterst einen verzweigten Turm hinauf. Auf einer Karte wählst du deinen Weg: Kämpfe, Elite-Kämpfe, Händler, Rastplätze, Zufallsereignisse, Schätze und am Ende ein Boss. In Kämpfen spielst du Karten aus deiner Hand mit begrenzter Energie pro Runde. Nach jedem Kampf wählst du 1 von 3 neuen Karten oder überspringst.

Muss enthalten:
- Mindestens 3 spielbare Charaktere mit eigenem Kartenpool und eigener Mechanik (zum Beispiel Rüstung und Gift, Schild und Konter, Feuer und Aufladen).
- Mindestens 90 verschiedene Karten (Angriff, Fähigkeit, Kraft) mit Aufwertungen (+), Seltenheiten, Schlüsselwörtern (Rüstung, Gift, Verwundbar, Schwach, Verbrauchen, Ätherisch) und klaren Kartentexten.
- 25 Gegner und 5 Bosse. Gegner zeigen ihre nächste Absicht über dem Kopf (Symbol mit Zahl), wie bei Slay the Spire.
- 30 Relikte mit passiven Effekten und 15 Zufallsereignisse mit Entscheidungen.
- Händler zum Kaufen, Entfernen und Aufwerten von Karten. Rastplatz zum Heilen oder Aufwerten.
- Karten werden per Ziehen mit Maus/Finger gespielt (Karte zum Ziel ziehen, Pfeil zeigt das Ziel) und per Tippen/Klick. Alles mit flüssigen Animationen: Karten ziehen, fächern, ausspielen, ablegen, Schaden fliegt als Zahlen.
- Täglicher Lauf mit festem Zufallswert (Seed) und eine Statistikseite mit gewonnenen Läufen.
- Hochwertige gezeichnete Kartenrahmen, Charakter- und Gegnerfiguren im einheitlichen Stil (Silhouetten mit Verläufen und Animation: Atmen, Zucken, Angriffs-Ausfall).
```

## 3. Moki Bastion (Tower Defense)

```
Spiel: "Moki Bastion", ein Tower-Defense-Spiel mit Tiefe, im Stil von Bloons TD 6 und Kingdom Rush.

Idee: Gegnerwellen laufen über Wege auf deine Basis zu. Du baust und verbesserst Türme auf festen Bauplätzen, setzt Fähigkeiten ein und hältst durch, bis alle Wellen vorbei sind.

Muss enthalten:
- 12 Türme, jeder mit zwei Aufwertungspfaden à 4 Stufen und einer starken Endaufwertung (zum Beispiel Bogenschütze, Kanone, Frostmagier, Blitzspule, Giftwerfer, Kaserne mit Soldaten, Radar-Turm der Gegner sichtbar macht, Gold-Mine).
- 20 Gegnertypen mit Eigenschaften (schnell, gepanzert, fliegend, unsichtbar, heilend, teilt sich beim Tod, Boss) und passenden Konter-Türmen, damit Aufbau und Planung zählen.
- 8 Karten mit unterschiedlichen Wegen (Abzweigungen, Kreuzungen, zwei Eingänge) und je 3 Schwierigkeitsgraden. Karten per Sterne freischalten.
- Zeitlupe, Normal, Schnell und Pause. Wellen vorab ansehen, nächste Welle früher rufen für Bonus-Gold.
- Held-Einheit, die du direkt steuerst (Tippen zum Bewegen) mit 3 Fähigkeiten und Aufstieg.
- Reichweiten-Kreise, Zielpriorität pro Turm (erste, letzte, stärkste, schnellste), Verkaufen mit teilweiser Rückerstattung.
- Hunderte Gegner und Geschosse gleichzeitig flüssig, Wegfindung entlang vorberechneter Pfade.
- Ansehnliche Karten im Code gezeichnet (Gras, Felsen, Wasser, Bäume mit Schatten), animierte Türme mit Rückstoß und Mündungsfeuer.
```

## 4. Dune Rush (Physik-Rennspiel mit Werkstatt)

```
Spiel: "Dune Rush", ein physikbasiertes 2D-Seitenansicht-Rennspiel im Stil von Hill Climb Racing 2 und Trials.

Idee: Du fährst ein Fahrzeug über hügeliges Gelände. Gas und Bremse (oder Neigung in der Luft), Balance halten, Sprünge und Überschläge meistern, Sprit einsammeln, so weit wie möglich kommen. Mit den gesammelten Münzen verbesserst du dein Fahrzeug in der Werkstatt.

Muss enthalten:
- Echte Fahrzeugphysik: Federung, Radaufhängung, Gewichtsverteilung, Reifenhaftung, Schwerpunkt. Kippt man zu weit, fällt der Fahrer vom Fahrzeug (Game Over bei Kopfkontakt mit dem Boden). Selbstgeschriebene Physik oder eine kleine, vollständig eingebettete Physikbibliothek.
- Endloses prozedurales Gelände mit Hügeln, Rampen, Löchern mit Brücken, Schnee/Eis/Matsch-Abschnitten mit anderem Grip.
- 5 Fahrzeuge (Buggy, Geländewagen, Motorrad, Monstertruck, Raupenfahrzeug) mit eigenem Fahrverhalten.
- 5 Strecken mit eigenem Look und eigener Physik (Wüste, Wald, Schnee, Vulkan, Mond mit wenig Schwerkraft).
- Werkstatt: Motor, Reifen, Federung, Tank, Allrad, Luftsteuerung, jeweils 8 Stufen. Aufwertungen sind spürbar und werden im Fahrverhalten sichtbar.
- Tricks mit Bonus: Salto, Frontflip, Wheelie, lange Flüge, knapper Kontakt. Kombo-Anzeige.
- Tägliche Aufgaben und Erfolge. Geister (Ghost) der besten Fahrt auf jeder Strecke.
- Kamera zoomt mit der Geschwindigkeit, Staubwolken, Funken, Motorgeräusch das mit der Drehzahl steigt (WebAudio).
- Steuerung am Handy: zwei große Pedale links und rechts. Am Computer Pfeiltasten oder A/D.
```

## 5. Moki Kart (3D-Arcade-Rennen)

```
Spiel: "Moki Kart", ein 3D-Arcade-Kartrennen im Stil von Mario Kart, in Low-Poly-Optik.

Idee: Du fährst gegen 7 KI-Fahrer drei Runden auf Strecken mit Kurven, Rampen, Abkürzungen und Items. Driften lädt einen Turbo auf, Items bringen Spannung.

Muss enthalten:
- Echtes 3D mit WebGL, selbst geschrieben (ohne Bibliothek) oder mit einer vollständig eingebetteten kleinen 3D-Bibliothek. Low-Poly-Welt mit weichem Licht, Nebel, Schatten unter den Karts, Himmel mit Wolken und Sonne, Wasserflächen mit Wellen.
- 4 Strecken mit eigenem Thema (Sommerküste, Bergpass, Neon-Stadt bei Nacht, Eisgipfel), jede mit mindestens einer Abkürzung und Streckenhindernissen. Strecken aus Spline-Kurven im Code erzeugt, mit automatisch gebauter Fahrbahn, Leitplanken, Dekoration und Minimap.
- Fahrphysik im Arcade-Stil: Beschleunigung, Lenkung die vom Tempo abhängt, Driften mit 3 Turbo-Stufen (blau, orange, lila), Boost-Streifen, Offroad-Verlangsamung, Kollisionen mit Wänden und anderen Karts.
- 8 Items (Rakete, Schild, Ölfleck, Turbo-Pilz, Blitz, Seifenblasen-Falle und weitere), die man von Item-Boxen bekommt, wobei hintere Fahrer bessere Items bekommen (Aufholmechanik).
- KI-Gegner mit Persönlichkeit (aggressiv, vorsichtig, Drift-Profi), die der Ideallinie folgen, Items einsetzen und Fehler machen. 3 Schwierigkeitsgrade.
- 6 Fahrer mit unterschiedlichen Werten und 6 Karts in verschiedenen Farben. Freischaltungen über Pokale (Cups mit 4 Rennen und Punktewertung).
- Zeitfahren mit Geist der besten Runde. Rundenzeiten, Platzierung, Rückspiegel-Taste.
- Steuerung am Handy: Lenken per Neigung oder Daumen-Slider links, Gas automatisch, Drift- und Item-Knopf rechts. Am Computer Pfeile/WASD, Leertaste für Drift, Shift für Item.
- Kamera schwingt weich hinterher, Sichtfeld weitet sich bei Turbo, Partikel für Staub, Funken und Drift-Rauch.
```
