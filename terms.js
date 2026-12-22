// Nutzungsbedingungen: erscheinen beim naechsten Besuch bei JEDEM Nutzer und muessen angenommen werden, sonst gibt es keinen Zugang.
// Die Zustimmung wird je Geraet im Browser gemerkt (Version unten). Wird der Text geaendert, TERMS_V erhoehen: dann muss jeder erneut zustimmen.
(function () {
  "use strict";
  var TERMS_V = "2026-12-22";
  var KEY = "moki-terms";
  var ID = "moki-terms";
  function ok() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && v.v === TERMS_V) return true; } catch (e) {}
    try { if (document.cookie.indexOf("moki_terms=" + TERMS_V) >= 0) return true; } catch (e) {}
    return false;
  }
  var needGate = !(ok() || document.getElementById(ID));

  var S = [
    ["Das Wichtigste in Kürze", [
      "<b>Kein Spielen im Unterricht.</b> Moki ist für deine Freizeit. Im Unterricht oder gegen Regeln deiner Schule oder deiner Eltern darfst du Moki nicht benutzen.",
      "<b>Gib keine persönlichen Daten ein.</b> Kein Nachname, keine Adresse, keine Telefonnummer, keine E-Mail, keine Schule, keine Fotos von dir oder anderen.",
      "<b>Deine Nutzung kann beobachtet werden.</b> Der Betreiber kann jederzeit einsehen, was auf Moki passiert, aus Sicherheitsgründen.",
      "<b>Klicke in Spielen nicht auf Links,</b> die nicht zu Moki gehören.",
      "<b>Eigene Spiele im Moki Studio</b> dürfen keine unerlaubten Bilder als Icon und keine unangemessenen Namen haben."
    ]],
    ["1. Geltungsbereich und Betreiber", [
      "Diese Nutzungsbedingungen gelten für die Website „Moki“ und alle dazugehörigen Teile: die Spielesammlung, den Moki-Winter-Bereich mit dem Adventskalender, das Moki Studio, Konten, Chat, Live-Ansicht und alle weiteren Funktionen.",
      "Moki wird privat betrieben, nicht von einer Firma, Schule oder Behörde. „Betreiber“ ist die Person, die Moki betreibt und dir den Link gegeben hat. Du erreichst sie direkt über diese Person.",
      "Mit dem Klick auf „Akzeptieren“ erklärst du, dass du diese Bedingungen gelesen und verstanden hast und dich daran hältst. Ohne Zustimmung kannst du Moki nicht nutzen. Bist du noch nicht volljährig, lies die Bedingungen bitte mit deinen Eltern oder einer erwachsenen Vertrauensperson."
    ]],
    ["2. Kein Spielen während des Unterrichts", [
      "Das Spielen auf Moki ist <b>während des Unterrichts nicht erlaubt</b>. Das gilt für jede Unterrichtsstunde, auch Vertretung, Projekt- und Freiarbeit, solange keine Lehrkraft das Spielen ausdrücklich erlaubt hat.",
      "Nutze Moki nur in deiner Freizeit, zum Beispiel zu Hause oder in Pausen, und nur dort, wo es deine Schule und deine Eltern erlauben.",
      "Tust du es trotzdem, handelst du auf eigene Verantwortung. <b>Die Schuld und alle Folgen kannst du nicht auf den Ersteller oder Betreiber von Moki schieben.</b> Das sind zum Beispiel Ärger mit der Schule, Einträge, Strafen, das Einziehen von Geräten oder Sperren deines Zugangs. Der Betreiber ist nicht verantwortlich dafür, wann, wo und wie du Moki nutzt.",
      "Moki darf nicht dafür benutzt werden, Schulregeln, Filter, Aufsicht oder Sperren zu umgehen."
    ]],
    ["3. Keine persönlichen Daten eingeben", [
      "Gib auf Moki <b>nirgendwo</b> persönliche Daten ein, weder bei der Anmeldung, im Chat, in Spielnamen, Beschreibungen, Namen von Studio-Spielen noch in einem Spiel selbst. Dazu gehören zum Beispiel:",
      ["Nachname und vollständiger Name", "Adresse, Wohnort, Schule, Klasse, Lehrkräfte", "Telefonnummer, E-Mail-Adresse, Social-Media-Namen", "Geburtsdatum, Alter in Verbindung mit deinem Namen", "Fotos, Videos oder Sprachaufnahmen von dir oder anderen Personen", "Passwörter, die du irgendwo anders benutzt, Bank- oder Zahlungsdaten"],
      "Wenn du einen Namen für ein Konto oder dein Gerät brauchst, nimm einen <b>Spitznamen</b>, der nichts über dich verrät. Wähle für dein Moki-Konto ein Passwort, das du sonst nirgends benutzt.",
      "Gib auch keine persönlichen Daten anderer Menschen ein. Wenn du etwas Ungewöhnliches siehst, etwa eine Nachricht, die nach persönlichen Daten fragt, melde das dem Betreiber."
    ]],
    ["4. Beobachtung und Protokollierung aus Sicherheitsgründen", [
      "Aus Sicherheitsgründen und damit die Regeln eingehalten werden, kann der Betreiber <b>deine Nutzung von Moki jederzeit nachvollziehen und mitverfolgen</b>. Du stimmst dem mit deiner Annahme dieser Bedingungen zu. Das kann Folgendes umfassen:",
      ["eine zufällige Geräte-Kennung, die in deinem Browser gespeichert wird, und deine Geräteart (Handy, Tablet, Computer)", "welche Seite von Moki du gerade siehst und welches Spiel du gerade spielst, seit wann und wie lange", "ein <b>Live-Bild</b> deiner Moki-Seite oder deines laufenden Spiels, solange der Betreiber die Beobachtungsansicht geöffnet hat; dann steht auf deinem Gerät unten links ein sichtbarer Hinweis, dass jemand zuschaut", "Nachrichten, die der Betreiber dir im Chat schickt, und deine Antworten", "den Namen oder Spitznamen, den du für dein Gerät oder Konto angibst", "anonyme Zähl-Statistiken (aufgerufene Seiten und Spiele, Spielzeit, Gerätekategorie, Tageszeit); sie werden nicht mit deinem Namen verknüpft und nicht erhoben, wenn dein Browser „Do Not Track“ sendet", "Fehler- und Testmeldungen, wenn du an Tests teilnimmst, auch mit Bildschirmfoto"],
      "Live-Bilder werden nur kurz zwischengespeichert, um sie dem Betreiber anzuzeigen. Fällt die schnelle Verbindung aus, kann ersatzweise das letzte Bild eines Geräts in der Datenbank liegen, bis es durch ein neueres ersetzt wird. Das Live-Bild zeigt nur, was in Moki zu sehen ist, nicht andere Programme oder Tabs.",
      "Der Betreiber nutzt diese Möglichkeiten, um Missbrauch, Regelverstöße und Sicherheitsprobleme zu erkennen und um Moki zu verbessern. Er gibt die Daten nicht für Werbung weiter. Du kannst jederzeit verlangen, dass dein Konto und die zu dir gespeicherten Daten gelöscht werden."
    ]],
    ["5. Links, Werbung und fremde Inhalte in Spielen", [
      "Viele Spiele auf Moki stammen von Dritten und sind in Moki eingebettet. Ihre Inhalte, Werbung und Links gehören <b>nicht</b> zu Moki und werden nicht vom Betreiber geprüft.",
      "<b>Klicke in Spielen nicht auf Links, Buttons oder Anzeigen, die nicht zu Moki gehören</b>, auch nicht auf „Mehr Spiele“, Gewinnspiele, Downloads, Updates oder Seiten, die dich zum Anmelden auffordern. Sie können dich auf unsichere Seiten bringen, Daten abgreifen oder Schadsoftware enthalten.",
      "Lade nichts herunter und installiere nichts, was dir ein Spiel oder eine Seite anbietet. Gib auf fremden Seiten niemals Namen, Passwörter oder andere Daten ein.",
      "Wenn dir etwas komisch vorkommt, schließe den Tab und sag es dem Betreiber."
    ]],
    ["6. Moki Studio und selbst erstellte Spiele", [
      "Im Moki Studio kannst du eigene Spiele bauen und veröffentlichen. Veröffentlichte Spiele können von anderen Nutzern gesehen und gespielt werden. Für deine Spiele bist du selbst verantwortlich. Dafür gilt:",
      ["<b>Bilder und Icons:</b> Benutze nur Bilder, die du selbst gemacht hast oder die du nutzen darfst. Keine Fotos von Personen (auch nicht von dir), keine urheberrechtlich geschützten Figuren, Logos oder Marken ohne Erlaubnis, keine Bilder mit Gewalt, Nacktheit, Hass, Drogen, Waffen gegen Menschen oder anderen unangemessenen Inhalten.", "<b>Namen, Titel und Beschreibungen:</b> Sie müssen angemessen sein: keine Beleidigungen, keine Schimpfwörter, keine rassistischen, sexuellen oder gewaltverherrlichenden Begriffe, keine echten Namen anderer Personen, keine Schule, keine Klassen, keine Werbung und keine Links.", "Du darfst nichts veröffentlichen, was andere bloßstellt, bedroht oder belästigt."],
      "Der Betreiber darf Spiele jederzeit ohne Vorwarnung ausblenden oder löschen und Ersteller sperren, wenn ein Spiel gegen diese Regeln verstößt oder aus anderen Sicherheitsgründen nicht bleiben soll. Ein Anspruch auf Veröffentlichung besteht nicht."
    ]],
    ["7. Konten und Spielstände", [
      "Du kannst ein Moki-Konto mit einem Namen und einem Passwort anlegen, damit deine Spielstände auf mehreren Geräten verfügbar sind. Dafür werden Spielstände aus deinem Browser gesichert (höchstens 20 MB je Konto) und in der Datenbank abgelegt.",
      "Passe auf dein Passwort auf, gib es niemandem und nutze es nirgendwo anders. Der Betreiber fragt dich <b>nie</b> per Chat oder Nachricht nach deinem Passwort. Wer dich danach fragt, ist nicht der Betreiber.",
      "Du kannst dein Konto im Konto-Menü löschen. Spielstände, die nur in deinem Browser liegen, gehen verloren, wenn du die Browser-Daten löschst."
    ]],
    ["8. Hosting, Dienstleister und wohin Daten gehen", [
      "Moki läuft nicht auf einem einzigen Server, sondern nutzt mehrere Dienste. Technisch bedingt sehen diese Dienste beim Aufruf deine <b>IP-Adresse</b> und weitere Verbindungsdaten (Browser, Zeitpunkt, aufgerufene Adresse). Die Anbieter sitzen überwiegend in den <b>USA</b>; deine Daten können also außerhalb der EU verarbeitet werden. Folgende Dienste werden eingesetzt:",
      ["<b>Netlify</b> (Netlify, Inc., USA): Hosting und Auslieferung der Moki-Website, also der Seite, die du im Browser siehst.", "<b>Render</b> (Render Services, Inc., USA; Rechenzentrum in Ohio, USA): Echtzeit-Dienst für die Live-Ansicht, den Chat, die Versionsprüfung und den geschützten Admin-Bereich des Betreibers.", "<b>Supabase</b> (Supabase, Inc., USA): Datenbank für Statistik, Gerätestatus, Konten mit Spielständen, veröffentlichte Studio-Spiele und Testmeldungen.", "<b>GitHub</b> (GitHub, Inc., USA, ein Unternehmen von Microsoft): Einige Spiele laden beim Start ihre Dateien aus einem GitHub-Archiv (raw.githubusercontent.com).", "<b>cdnjs / Cloudflare</b> (Cloudflare, Inc., USA): Auslieferung der Programmbibliothek „html2canvas“, mit der die Live-Ansicht Moki-Seiten abbildet.", "<b>Drittanbieter der Spiele:</b> Viele Spiele sind Werke Dritter. Sie können beim Spielen eigene Verbindungen aufbauen, auf die Moki keinen Einfluss hat."],
      "Der Betreiber hat keinen Einfluss darauf, wie diese Anbieter Verbindungsdaten in ihren Server-Protokollen verarbeiten. Es gelten zusätzlich deren Datenschutzbestimmungen. Der Betreiber gibt von sich aus keine Daten an Werbenetzwerke weiter."
    ]],
    ["9. Sicherheit", [
      "Der Betreiber trifft vernünftige Maßnahmen: Verbindungen sind verschlüsselt (HTTPS), der Admin-Bereich ist durch ein Passwort geschützt, der Zugriff auf die Datenbank ist auf geprüfte Funktionen beschränkt und Nachrichten und Live-Bilder liegen nicht dauerhaft auf dem Server. <b>Eine hundertprozentige Sicherheit gibt es im Internet aber nicht.</b> Deshalb gibt es diese Regeln:",
      ["Gib keine persönlichen Daten ein (siehe Punkt 3).", "Klicke nicht auf fremde Links und lade nichts herunter (siehe Punkt 5).", "Benutze ein Passwort, das du nur für Moki verwendest.", "Halte deinen Browser und dein Gerät aktuell. Installiere keine fragwürdigen Erweiterungen.", "Versuche nicht, Moki, den Admin-Bereich, die Live-Ansicht, den Chat oder andere Nutzer anzugreifen, auszuspähen oder zu stören. Dazu gehört auch, Sperren zu umgehen, Funktionen zu manipulieren, übermäßig viele Anfragen zu senden oder fremde Konten zu nutzen.", "Teile deinen Zugang nicht mit Fremden und lass niemanden unter deinem Namen Dinge veröffentlichen."],
      "Wenn du einen Fehler, eine Sicherheitslücke oder einen Missbrauch bemerkst, sag es bitte sofort dem Betreiber und nutze die Lücke nicht aus."
    ]],
    ["10. Chat und Nachrichten", [
      "Der Betreiber kann dir über den Chat Nachrichten schicken. Antworten kannst du erst, wenn dich der Betreiber angeschrieben hat. Schreibe höflich und sachlich und gib im Chat keine persönlichen Daten preis. Chat-Nachrichten werden nur im Arbeitsspeicher des Servers gehalten und nach einigen Stunden ohne Aktivität gelöscht, können aber vorher vom Betreiber eingesehen werden. Mit „Chat beenden“ kannst du ein Gespräch beenden."
    ]],
    ["11. Haftung", [
      "Du nutzt Moki auf eigene Verantwortung. Moki wird ohne Gewähr bereitgestellt. Es gibt keinen Anspruch auf ständige Verfügbarkeit, auf bestimmte Spiele oder auf den Erhalt von Spielständen.",
      "Der Betreiber haftet nicht für Inhalte, Werbung und Links von Dritten in eingebetteten Spielen, nicht für Schäden durch deren Nutzung und nicht für Folgen daraus, dass du Moki entgegen diesen Bedingungen nutzt, insbesondere im Unterricht. Die gesetzliche Haftung für Vorsatz und für Schäden an Leben, Körper und Gesundheit bleibt unberührt."
    ]],
    ["12. Verstöße und Sperrung", [
      "Verstößt du gegen diese Bedingungen, kann der Betreiber dir den Zugang ohne Vorwarnung sperren, Konten, Spiele und Inhalte löschen und bei schweren Verstößen, etwa bei Angriffen oder dem Veröffentlichen verbotener Inhalte, die Schule oder die Eltern informieren."
    ]],
    ["13. Moki Premium", [
      "Moki Premium ist ein einmaliger Kauf für dein Moki-Konto. Der Preis zum Zeitpunkt der Anfrage ist 0,50 €. Es gibt kein Abo und keine automatische Verlängerung.",
      "In Moki gibt es keine Zahlungsart: kein PayPal, keine Karte, keine Eingabe von Zahlungsdaten. Mit „Jetzt kaufen“ sendest du nur eine Anfrage an den Betreiber. Der Betreiber prüft sie und genehmigt oder lehnt sie ab. Ein Anspruch auf Genehmigung besteht nicht. Wird deine Anfrage genehmigt, bekommt dein Konto sofort Premium. Wird sie abgelehnt, kannst du nach 24 Stunden eine neue Anfrage senden.",
      "Premium gilt für das Konto, nicht für ein Gerät, und kann nicht übertragen werden. Zu Premium gehören zum Beispiel GIFs im Chat, zusätzliche Designs und Hintergründe, animierte Profilrahmen, Statistik, exklusive Spiele, Frühzugriff, mehr Cloud-Speicher und Spiele-Wünsche. Welche Funktionen genau dabei sind, kann sich ändern. Der Betreiber kann Funktionen verbessern, austauschen oder ergänzen.",
      "Der Betreiber kann Premium entziehen, zum Beispiel bei Verstößen gegen diese Bedingungen. In diesem Fall besteht kein Anspruch auf Rückerstattung. Wird Moki eingestellt, endet auch Premium.",
      "„Kein Offline-Bildschirm“ heißt nur, dass Moki dich ohne Internet nicht mit einem Sperrbildschirm unterbricht, sondern dir einen kleinen Hinweis zeigt. Es heißt nicht, dass Spiele offline funktionieren. Die meisten Spiele laden ihre Dateien aus dem Internet und brauchen eine Verbindung, damit sie starten und weiterlaufen. Auch Cloud-Speicher, Profile und Bestenlisten gehen nur mit Internet."
    ]],
    ["14. Profile und Bestenlisten", [
      "Mit einem Moki-Konto bekommst du ein Profil mit Name, Avatar, Beschreibung, Rahmen und Titel. Dein Name, deine Spielzeit und, in der Weihnachts-Ausgabe, deine Glücksflocken und Quiz-Sterne erscheinen in den Bestenlisten. Andere angemeldete Nutzer können dein Profil über die Bestenliste ansehen. Nicht angemeldete Besucher stehen nicht in den Listen.",
      "Wähle keinen Namen und keine Beschreibung, die beleidigen, andere bloßstellen oder persönliche Daten (zum Beispiel Adresse, Telefonnummer, Schule) enthalten. Der Betreiber kann Namen und Texte ändern oder löschen und Konten sperren. Spielzeit wird nur gezählt, solange du ein Spiel offen hast; Manipulationsversuche führen zum Ausschluss aus den Listen."
    ]],
    ["15. Freunde und Chats", [
      "Mit einem Moki-Konto kannst du Freunde hinzufügen und mit ihnen schreiben. Schreibe so, dass es niemanden verletzt: keine Beleidigungen, keine Drohungen, kein Hass, keine sexuellen Inhalte, kein Spam, keine Links zu fremden Seiten und keine persönlichen Daten.",
      "<b>Nachrichten werden automatisch geprüft und können blockiert werden.</b> Bei mehreren Verstößen bekommst du eine Chat-Pause. Blockierte Nachrichten werden bis zu 90 Tage gespeichert. Wird ein Chat gemeldet oder fällt er auf, kann der Betreiber die letzten Nachrichten daraus lesen und das Konto sperren.",
      "Je Chat werden höchstens etwa 200 Nachrichten gespeichert, ältere werden gelöscht. Auf deinem Gerät liegt eine Kopie, damit der Chat auch bei schlechtem Netz funktioniert. Beim Abmelden wird sie gelöscht.",
      "Mit Premium kannst du GIFs von GIPHY schicken. Moki speichert nur den Link. Dein Browser lädt GIFs direkt von GIPHY (USA), dabei erfährt GIPHY deine IP-Adresse. Das gilt auch, wenn dir jemand ein GIF schickt."
    ]],
    ["16. Eigene Profilbilder", [
      "Du kannst ein eigenes Bild als Profilbild hochladen. <b>Verboten sind Fotos von Personen (auch von dir selbst)</b>, Nacktheit, Gewalt, Waffen, Hass, Drogen, beleidigender Text, persönliche Daten, QR-Codes sowie bekannte Marken und Figuren, die dir nicht gehören. Benutze nur Bilder, die du selbst gemacht hast oder nutzen darfst.",
      "<b>Jedes Bild wird vor dem Speichern automatisch geprüft. Dafür wird es an den Dienst Groq in den USA geschickt.</b> Abgelehnte Bilder werden nicht gespeichert, nur der Grund und eine kurze Beschreibung für höchstens etwa 30 Tage. Erlaubte Bilder kann jeder sehen, der dein Profil sieht oder die Adresse des Bildes kennt.",
      "Wechselst du dein Profilbild oder löschst du dein Konto, wird das alte Bild gelöscht. Kopien in Zwischenspeichern können noch kurze Zeit sichtbar sein. Der Betreiber kann Bilder jederzeit löschen und das Hochladen sperren."
    ]],
    ["17. Änderungen und Zustimmung", [
      "Der Betreiber kann diese Bedingungen ändern, zum Beispiel wenn neue Funktionen dazukommen. Bei wesentlichen Änderungen musst du erneut zustimmen, bevor du Moki weiter nutzen kannst.",
      "Deine Zustimmung wird in deinem Browser gespeichert (mit Version dieser Bedingungen). Löschst du die Browser-Daten oder nutzt ein anderes Gerät oder einen anderen Browser, wirst du erneut gefragt. Stand dieser Bedingungen: 22. Dezember 2026."
    ]]
  ];

  function esc(s) { return String(s); }
  function body() {
    var h = "";
    S.forEach(function (sec) {
      h += "<h3" + ' data-sec="' + (/Moki Premium/.test(sec[0]) ? "prem" : parseInt(sec[0], 10)) + '"' + ">" + sec[0] + "</h3>";
      sec[1].forEach(function (p) {
        if (Array.isArray(p)) h += "<ul>" + p.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
        else h += "<p>" + esc(p) + "</p>";
      });
    });
    return h;
  }

  var css = "#" + ID + "{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:14px;background:radial-gradient(1100px 650px at 50% -10%,#1b2a6b,#070a1f 70%);color:#eef1ff;font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif}" +
    "#" + ID + " *{box-sizing:border-box}" +
    "#" + ID + " .tc{width:min(780px,100%);max-height:100%;display:flex;flex-direction:column;border-radius:22px;background:#0e1333f2;border:1px solid #ffffff1f;box-shadow:0 30px 90px #000c;overflow:hidden}" +
    "#" + ID + " .th{padding:20px 24px 14px;border-bottom:1px solid #ffffff14}" +
    "#" + ID + " .th b{display:block;font-size:clamp(1.3rem,3.6vw,1.8rem);font-weight:800;letter-spacing:-.01em;background:linear-gradient(90deg,#00e5a8,#ffd23f);-webkit-background-clip:text;background-clip:text;color:transparent}" +
    "#" + ID + " .th span{display:block;margin-top:5px;color:#aab6e0;font-size:.9rem;line-height:1.4}" +
    "#" + ID + " .tb{flex:1;min-height:0;overflow:auto;padding:6px 24px 18px;-webkit-overflow-scrolling:touch;font-size:.95rem;line-height:1.6;color:#dfe5ff}" +
    "#" + ID + " .tb h3{margin:22px 0 6px;font-size:1.06rem;font-weight:800;color:#fff}" +
    "#" + ID + " .tb h3:first-child{margin-top:14px}" +
    "#" + ID + " .tb p{margin:8px 0}" +
    "#" + ID + " .tb ul{margin:8px 0 8px 1.2em;padding:0}#" + ID + " .tb li{margin:5px 0}" +
    "#" + ID + " .tb b{color:#fff}" +
    "#" + ID + " .tf{padding:14px 24px 18px;border-top:1px solid #ffffff14;background:#0b1030}" +
    "#" + ID + " .hint{margin:0 0 10px;font-size:.82rem;color:#ffd23f;display:flex;gap:8px;align-items:center}" +
    "#" + ID + " label{display:flex;gap:11px;align-items:flex-start;cursor:pointer;font-size:.92rem;line-height:1.4;user-select:none}" +
    "#" + ID + " input[type=checkbox]{flex:none;width:22px;height:22px;margin:0;accent-color:#00e5a8;cursor:pointer}" +
    "#" + ID + " .bt{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}" +
    "#" + ID + " button{font:inherit;font-weight:800;font-size:1rem;padding:13px 22px;border-radius:14px;border:0;cursor:pointer}" +
    "#" + ID + " .ac{flex:1;min-width:200px;color:#04201a;background:linear-gradient(90deg,#00e5a8,#ffd23f)}" +
    "#" + ID + " .ac:disabled{opacity:.35;cursor:not-allowed;filter:grayscale(.5)}" +
    "#" + ID + " .no{color:#cfd6f5;background:#ffffff12;border:1px solid #ffffff26;font-weight:700}" +
    "#" + ID + " .dn{display:none;text-align:center;padding:34px 26px}" +
    "#" + ID + " .dn b{display:block;font-size:1.4rem;margin-bottom:10px}#" + ID + " .dn p{color:#c4cdee;line-height:1.55;margin:0 0 18px}" +
    "#" + ID + ".declined .th,#" + ID + ".declined .tb,#" + ID + ".declined .tf{display:none}#" + ID + ".declined .dn{display:block}" +
    "@media(max-width:520px){#" + ID + "{padding:0}#" + ID + " .tc{border-radius:0;height:100%}#" + ID + " .th,#" + ID + " .tb,#" + ID + " .tf{padding-left:16px;padding-right:16px}}";


  // Nur lesen: Bedingungen oeffnen (zum Beispiel aus der Kasse) und direkt zu einem Abschnitt springen
  var VID = ID + "-view";
  window.MOKI_TERMS_VIEW = function (sec) {
    if (document.getElementById(VID)) return;
    if (!document.getElementById(VID + "-css")) { var vs = document.createElement("style"); vs.id = VID + "-css"; vs.textContent = css.split("#" + ID).join("#" + VID) + "#" + VID + " .th{display:flex;align-items:center;justify-content:space-between;gap:12px}#" + VID + " .th b{margin:0}#" + VID + " .th button{padding:9px 16px;font-size:.9rem}#" + VID + " .tb h3.fl{animation:" + VID + "-fl 1.8s ease}@keyframes " + VID + "-fl{0%,60%{background:#ffd23f33;box-shadow:0 0 0 8px #ffd23f33}100%{background:transparent;box-shadow:0 0 0 8px transparent}}"; document.head.appendChild(vs); }
    var o = document.createElement("div"); o.id = VID; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Nutzungsbedingungen");
    o.innerHTML = '<div class="tc"><div class="th"><b>Nutzungsbedingungen</b><button type="button" class="no" data-x>Schließen</button></div><div class="tb" tabindex="0">' + body() + '</div></div>';
    function close() { o.remove(); var s = document.getElementById(VID + "-css"); if (s) s.remove(); removeEventListener("keydown", key, true); }
    function key(e) { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); close(); } }
    o.addEventListener("click", function (e) { if (e.target === o || (e.target.closest && e.target.closest("[data-x]"))) close(); });
    addEventListener("keydown", key, true);
    document.body.appendChild(o);
    var tb = o.querySelector(".tb"), h = sec ? tb.querySelector('h3[data-sec="' + sec + '"]') : null;
    if (h) { requestAnimationFrame(function () { tb.scrollTo({ top: Math.max(0, h.offsetTop - tb.offsetTop - 8), behavior: "smooth" }); h.classList.add("fl"); }); }
    try { tb.focus({ preventScroll: true }); } catch (e) {}
  };

  var gate = null, others = [], reached = false;
  function build() {
    var st = document.createElement("style"); st.id = ID + "-css"; st.textContent = css; (document.head || document.documentElement).appendChild(st);
    gate = document.createElement("div"); gate.id = ID; gate.setAttribute("role", "dialog"); gate.setAttribute("aria-modal", "true"); gate.setAttribute("aria-label", "Nutzungsbedingungen");
    gate.innerHTML = '<div class="tc"><div class="th"><b>Nutzungsbedingungen</b><span>Bitte lies alles bis zum Ende. Du musst zustimmen, sonst kannst du Moki nicht nutzen.</span></div>' +
      '<div class="tb" tabindex="0">' + body() + '</div>' +
      '<div class="tf"><p class="hint" id="' + ID + '-hint">⬇ Scrolle bis zum Ende, dann kannst du zustimmen.</p>' +
      '<label><input type="checkbox" id="' + ID + '-ck" disabled><span>Ich habe die Nutzungsbedingungen gelesen und verstanden und akzeptiere sie. Ich spiele nicht im Unterricht, gebe keine persönlichen Daten ein und weiß, dass meine Nutzung zur Sicherheit beobachtet werden kann.</span></label>' +
      '<div class="bt"><button type="button" class="ac" id="' + ID + '-ok" disabled>Akzeptieren und weiter</button><button type="button" class="no" id="' + ID + '-no">Ablehnen</button></div></div>' +
      '<div class="dn"><b>Ohne Zustimmung geht es nicht</b><p>Du hast die Nutzungsbedingungen nicht akzeptiert. Deshalb kannst du Moki nicht nutzen. Wenn du es dir anders überlegt hast, kannst du die Bedingungen jederzeit noch einmal lesen und akzeptieren.</p><div class="bt" style="justify-content:center"><button type="button" class="ac" id="' + ID + '-back" style="flex:none">Bedingungen ansehen</button><button type="button" class="no" id="' + ID + '-leave">Seite verlassen</button></div></div></div>';
    document.body.appendChild(gate);
    block();
    var tb = gate.querySelector(".tb"), ck = gate.querySelector("#" + ID + "-ck"), okb = gate.querySelector("#" + ID + "-ok"), hint = gate.querySelector("#" + ID + "-hint");
    function upd() { okb.disabled = !(reached && ck.checked); }
    function check() {
      if (reached) return;
      if (tb.scrollHeight - tb.scrollTop - tb.clientHeight < 24) { reached = true; ck.disabled = false; hint.style.display = "none"; upd(); }
    }
    tb.addEventListener("scroll", check, { passive: true });
    setTimeout(check, 300); setTimeout(check, 1200);
    addEventListener("resize", check);
    ck.addEventListener("change", upd);
    okb.addEventListener("click", accept);
    gate.querySelector("#" + ID + "-no").addEventListener("click", function () { gate.classList.add("declined"); });
    gate.querySelector("#" + ID + "-back").addEventListener("click", function () { gate.classList.remove("declined"); });
    gate.querySelector("#" + ID + "-leave").addEventListener("click", function () { try { location.replace("about:blank"); } catch (e) { history.back(); } });
    gate.addEventListener("keydown", function (e) { if (e.key === "Escape") e.stopPropagation(); }, true);
    try { tb.focus({ preventScroll: true }); } catch (e) {}
  }

  // Alles andere auf der Seite sperren (nicht klickbar, nicht per Tab erreichbar), solange nicht zugestimmt wurde
  var mo = null;
  function block() {
    try { document.documentElement.style.overflow = "hidden"; } catch (e) {}
    function lock(n) { if (n && n.nodeType === 1 && n !== gate && n.tagName !== "SCRIPT" && n.tagName !== "STYLE" && n.id !== ID + "-css") { if (!n.hasAttribute("inert")) { n.setAttribute("inert", ""); others.push(n); } } }
    [].forEach.call(document.body.children, lock);
    try {
      mo = new MutationObserver(function (ms) {
        ms.forEach(function (m) { [].forEach.call(m.addedNodes, lock); });
        if (gate && !document.getElementById(ID)) document.body.appendChild(gate);   // entfernt: sofort wieder einsetzen
      });
      mo.observe(document.body, { childList: true });
    } catch (e) {}
  }
  function unblock() {
    if (mo) { try { mo.disconnect(); } catch (e) {} mo = null; }
    others.forEach(function (n) { try { n.removeAttribute("inert"); } catch (e) {} }); others = [];
    try { document.documentElement.style.overflow = ""; } catch (e) {}
  }
  function accept() {
    var rec = JSON.stringify({ v: TERMS_V, t: Date.now() });
    try { localStorage.setItem(KEY, rec); } catch (e) {}
    try { document.cookie = "moki_terms=" + TERMS_V + ";max-age=31536000;path=/;SameSite=Lax"; } catch (e) {}
    unblock();
    if (gate) { gate.remove(); gate = null; }
    var st = document.getElementById(ID + "-css"); if (st) st.remove();
    try { dispatchEvent(new Event("moki-terms-accepted")); } catch (e) {}
  }

  function start() { if (!needGate) return; if (document.body) build(); else document.addEventListener("DOMContentLoaded", build); }
  start();
})();
