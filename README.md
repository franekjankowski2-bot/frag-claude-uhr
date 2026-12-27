# Frag Claude – Claude auf der Amazfit Bip 5

Mini-App für Zepp OS 2.1: Schnellfragen antippen oder selbst tippen, Antwort lesen, weiterfragen.
Die Uhr schickt die Frage per Bluetooth an die Zepp-App, das Handy fragt die Claude-API.

## Installieren per QR-Code

1. In der Zepp-App: Profil → Einstellungen → Über → 7-mal auf das Zepp-Logo tippen. Der Entwicklermodus ist an.
2. Profil → deine Uhr → Entwicklermodus → „Scan“ und diesen Code scannen (auf einem zweiten Bildschirm öffnen):

![QR-Code](qr-code-preview.png)

Vorschau-Pakete tragen eine Gültigkeit von 2 Tagen (gebaut am 27.12.2026). Danach muss das Paket neu gebaut werden.

## Installieren per Computer (falls der QR-Code nicht klappt)

Du brauchst einen Computer mit Node.js (https://nodejs.org) und einen kostenlosen Zepp-Entwickleraccount (https://console.zepp.com).

1. Repo herunterladen und im Ordner ein Terminal öffnen.
2. `npm i @zeppos/zeus-cli -g`
3. `zeus login`
4. `zeus preview` – es erscheint ein QR-Code.
5. In der Zepp-App: Profil → Einstellungen → Über → 7-mal auf das Zepp-Logo tippen. Der Entwicklermodus ist an.
6. Im Entwicklermodus „Scan“ wählen und den QR-Code scannen.

## Einrichten

1. API-Key auf https://platform.claude.com erstellen und Guthaben aufladen. Am besten dort ein niedriges Ausgabenlimit setzen.
2. In der Zepp-App die Einstellungen von „Frag Claude“ öffnen und den Key eintragen.
   Er bleibt im Speicher der Zepp-App und wird nur an api.anthropic.com geschickt.
3. Dort lassen sich auch Modell und Schnellfragen ändern.

## Tastatur

- Mehrfach tippen blättert durch die Buchstaben (abcä: 1× a, 2× b, …). Für denselben Buchstaben kurz warten.
- Lange drücken: Ziffer der Taste, 0 auf „Leer“, alles löschen auf „Lösch“.

## Aufbau

- `page/` Bildschirme der Uhr, `app-side/` Teil auf dem Handy, `setting/` Einstellungen in der Zepp-App
- `lib/` Logik, `test/` Tests (`npm test`, Node 22.15 oder neuer)
- `shared/` Bluetooth-Bibliothek aus zepp-health/zeppos-samples (Apache 2.0, Debug-Ausgaben abgeschaltet)
