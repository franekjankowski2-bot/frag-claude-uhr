# Frag KI – Gemini oder Claude auf der Amazfit Bip 5

Mini-App für Zepp OS 2.1: Schnellfragen antippen oder selbst tippen, Antwort lesen, weiterfragen.
Die Uhr schickt die Frage per Bluetooth an die Zepp-App, das Handy fragt die KI: Gemini (Voreinstellung, mit kostenloser Stufe) oder Claude.

## Installieren per QR-Code

1. In der Zepp-App: Profil → Einstellungen → Über → 7-mal auf das Zepp-Logo tippen. Der Entwicklermodus ist an.
2. Profil → deine Uhr → Entwicklermodus → „Scan“ und diesen Code scannen (auf einem zweiten Bildschirm öffnen):

![QR-Code](qr-code-1.7.0.png)

Vorschau-Pakete tragen eine Gültigkeit von 2 Tagen (gebaut am 28.12.2026). Danach muss das Paket neu gebaut werden.
Wer schon „Frag Claude“ 1.0.0 installiert hat, bekommt damit ein Update.

## Installieren per Computer (falls der QR-Code nicht klappt)

Du brauchst einen Computer mit Node.js (https://nodejs.org) und einen kostenlosen Zepp-Entwickleraccount (https://console.zepp.com).

1. Repo herunterladen und im Ordner ein Terminal öffnen.
2. `npm i @zeppos/zeus-cli -g`
3. `zeus login`
4. `zeus preview` – es erscheint ein QR-Code.
5. In der Zepp-App: Profil → Einstellungen → Über → 7-mal auf das Zepp-Logo tippen. Der Entwicklermodus ist an.
6. Im Entwicklermodus „Scan“ wählen und den QR-Code scannen.

## Einrichten

1. Gemini-Key auf https://aistudio.google.com/apikey erstellen (Google-Konto, Mindestalter laut Google 18 Jahre).
   Die kostenlose Stufe braucht keine Zahlungsart, ist aber nicht in jedem Land verfügbar.
2. In der Zepp-App die Einstellungen von „Frag KI“ öffnen und den Key bei „Gemini-Key“ eintragen.
3. Dort lassen sich auch die KI und die Schnellfragen ändern.

Für die Claude-Modelle gibt es ein eigenes Feld „Claude-Key“. Den Key gibt es auf https://platform.claude.com,
dort ist Guthaben nötig. Am besten ein niedriges Ausgabenlimit setzen.

Die Keys bleiben im Speicher der Zepp-App. Der Gemini-Key geht nur an generativelanguage.googleapis.com,
der Claude-Key nur an api.anthropic.com. Außerhalb von EU, Schweiz und Großbritannien darf Google Fragen aus der
kostenlosen Stufe zur Verbesserung seiner Produkte nutzen, also nichts Vertrauliches eintippen.

## Funktionen

- **Wetter:** Ort in den Einstellungen eintragen, dann beantwortet die KI Wetterfragen mit echten Daten für 7 Tage.
  Daten von [open-meteo.com](https://open-meteo.com) (CC BY 4.0, kostenlos nur für private Nutzung).
- **Letzte Antworten:** Die Uhr speichert die letzten 20 Antworten, lesbar auch ohne Handy.
- **Anschlussfragen:** „Kürzer“, „Einfacher“, „Mehr dazu“ und „Noch eins“ unter jeder Antwort.
- **Stil:** In den Einstellungen wählbar, dazu ein eigener Wunsch als Text.
- **Lücken:** Schnellfragen mit „…“ öffnen die Tastatur, getippt wird nur das fehlende Wort.
- **Sortierung:** Schnellfragen mit Lücke stehen auf der Uhr oben, darunter die anderen, jeweils die oft angetippten zuerst.
- **Haustier:** Katze, Hund oder Drache zum Füttern, Streicheln und Reden. 500 Schritte bringen einen Keks. Schritte
  bleiben auf der Uhr; beim Reden gehen Name, Tierart, Stimmung und der Text an die gewählte KI.
- **Farbe:** Sieben Farben, wählbar in den Einstellungen.

## Tastatur

- Über den Tasten stehen bis zu drei Wortvorschläge. Eigene Wörter merkt sich die Uhr ab dem zweiten Mal.
- Normal ist eine QWERTZ-Tastatur mit Umlauten. Sie ist breiter als der Bildschirm: nach links oder rechts wischen
  (oder „»“ antippen) zeigt den anderen Teil. „123“ zeigt Ziffern und Zeichen, lange auf „Lösch“ löscht alles.
- Der Knopf oben rechts wechselt zu großen Tasten und zurück. Die Uhr merkt sich die Wahl.

Bei den großen Tasten:

- Mehrfach tippen blättert durch die Buchstaben (abcä: 1× a, 2× b, …). Für denselben Buchstaben kurz warten.
- Lange drücken: Ziffer der Taste, 0 auf „Leer“, alles löschen auf „Lösch“.

## Aufbau

- `page/` Bildschirme der Uhr, `app-side/` Teil auf dem Handy, `setting/` Einstellungen in der Zepp-App
- `lib/` Logik, `test/` Tests (`npm test`, Node 22.15 oder neuer)
- `shared/` Bluetooth-Bibliothek aus zepp-health/zeppos-samples (Apache 2.0, Debug-Ausgaben abgeschaltet)
