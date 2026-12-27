// Wörter für die Vorschläge, häufige zuerst. Selbst zusammengestellt, mit Blick auf typische Fragen
const WORDS = `
was wie ist der die das und wer wo wann warum ich kann man ein eine einen einem einer viel viele heute mir du mich nicht
mit für von zu in im auf den dem des es sind hat haben wird werden wurde war waren welche welcher welches welchen gibt
machen mache macht soll sollte muss muss möchte will würde könnte können kannst darf dürfen mein meine meinen meinem meiner
dein deine sein seine ihr ihre wir uns euch sie er aber oder wenn weil dass als auch noch nur schon sehr mehr weniger
am an bei nach aus über unter vor zwischen durch gegen ohne um bis seit während wegen trotz zum zur vom beim ins ans
morgen gestern jetzt immer nie oft manchmal bald später früher zuerst danach dann damals wieder zusammen allein
wieso weshalb woher wohin womit wofür wozu worum wieviel
bitte danke hallo ja nein vielleicht wirklich eigentlich ungefähr genau schnell langsam einfach schwer schwierig leicht
gut besser beste besten schlecht schlimm groß größer größte größten klein kleiner kleinste lang länger längste kurz kürzer
hoch höher höchste höchsten tief alt älter älteste ältesten jung neu neue neuen neuer neues schön hässlich warm kalt heiß
teuer billig günstig gesund ungesund krank müde wach hungrig lustig traurig wichtig richtig falsch gefährlich sicher
stark schwach hell dunkel laut leise voll leer offen nächste nächsten letzte letzten erste ersten zweite dritte
erkläre erklären erklär erzähl erzähle sag sage nenn nenne gib schreib schreibe schreiben übersetze übersetzen berechne
rechne zeig vergleiche hilf helfen hilft empfehle empfiehl
bedeutet bedeuten bedeutung heißt heißen nennt nennen funktioniert funktionieren passiert passieren entsteht entstehen
kostet kosten dauert dauern braucht brauche brauchen lebt leben lebte starb gestorben geboren erfunden erfand entdeckt
gewonnen gewinnt gewinnen verloren gebaut gemacht gegessen getrunken geschlafen gelernt gelesen gesehen gehört gegangen
essen trinken schlafen lernen lesen spielen spielt laufen gehen geht fahren fährt fliegen fliegt schwimmen kochen koche
backen kaufen verkaufen arbeiten arbeitet sparen verdienen verdient finden finde findet suchen suche sehen hören fühlen
denken wissen weiß glauben kennen kennt lieben mögen mag wollen lassen lässt bleiben bleibt kommen kommt nehmen nimmt
geben bekommen bekommt bringen halten stehen steht liegen liegt sitzen sprechen spricht reden sagen fragen antworten
öffnen schließen beginnen beginnt anfangen aufhören enden endet ändern verbessern reparieren reinigen putzen waschen
trainieren abnehmen zunehmen dehnen atmen entspannen einschlafen aufwachen aufstehen reisen
Wetter Regen Schnee Sonne Wind Wolken Gewitter Nebel Temperatur Grad Regenschirm Jacke
Uhr Uhrzeit Zeit Stunde Stunden Minute Minuten Sekunde Sekunden Tag Tage Tagen Woche Wochen Monat Monate Jahr Jahre Jahren
Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag Wochenende Abend Nacht Mittag Nachmittag
Januar Februar März April Mai Juni Juli August September Oktober November Dezember
Frühling Sommer Herbst Winter Weihnachten Ostern Silvester Neujahr Feiertag Ferien Urlaub Geburtstag
Mensch Menschen Mann Männer Frau Frauen Kind Kinder Baby Familie Mutter Vater Mama Papa Eltern Bruder Schwester
Oma Opa Freund Freunde Freundin Freundschaft Leute Person Name Namen Alter Leben Liebe Glück Angst Stress Tod
Kopf Kopfschmerzen Bauch Bauchschmerzen Rücken Rückenschmerzen Schmerzen Hals Halsschmerzen Auge Augen Ohr Nase Mund
Zahn Zähne Hand Hände Arm Bein Beine Fuß Füße Herz Blut Haut Haare Muskeln Muskel Knochen Gehirn Magen Lunge Körper
Arzt Medikament Fieber Erkältung Husten Schnupfen Grippe Allergie Vitamine Schlaf Puls Schritte Kalorien Gewicht
Sport Training Übung Übungen Fußball Basketball Tennis Volleyball Handball Yoga Joggen Fitness Liegestütze Spiel Spiele
Spieler Mannschaft Tor Tore Weltmeister Weltmeisterschaft Bundesliga Olympia Rekord Trainer Verein
Essen Frühstück Mittagessen Abendessen Rezept Rezepte Zutaten Wasser Kaffee Tee Milch Saft Brot Brötchen Butter Käse
Wurst Fleisch Fisch Huhn Hähnchen Ei Eier Reis Nudeln Kartoffeln Kartoffel Gemüse Obst Apfel Äpfel Banane Bananen
Tomate Tomaten Gurke Zwiebel Zwiebeln Knoblauch Salat Suppe Soße Pizza Burger Kuchen Schokolade Zucker Salz Pfeffer Öl
Mehl Honig Nüsse Eiweiß Protein Fett Kohlenhydrate Ofen Pfanne Topf Kühlschrank Gramm Kilo Kilogramm Liter Milliliter
Schule Lehrer Lehrerin Klasse Unterricht Hausaufgaben Prüfung Klausur Test Note Noten Fach Mathe Mathematik Deutsch
Englisch Französisch Spanisch Latein Italienisch Polnisch Türkisch Physik Chemie Biologie Geschichte Erdkunde Geografie
Kunst Musik Religion Informatik Politik Wirtschaft Vokabeln Grammatik Satz Sätze Wort Wörter Text Buch Bücher Aufsatz
Studium Universität Ausbildung Beruf Berufe Arbeit Job Chef Firma Büro Bewerbung Gehalt Gespräch Vorstellungsgespräch
Zahl Zahlen Formel Fläche Umfang Volumen Kreis Dreieck Quadrat Winkel Wurzel Prozent Prozentrechnung Bruch Gleichung
plus minus mal geteilt durchschnitt Summe Ergebnis Meter Kilometer Zentimeter Millimeter Tonnen Geschwindigkeit
Land Länder Hauptstadt Hauptstädte Stadt Städte Dorf Einwohner Bevölkerung Sprache Sprachen Flagge Grenze Kontinent
Deutschland Österreich Schweiz Polen Frankreich Italien Spanien England Türkei Griechenland Portugal Niederlande Belgien
Dänemark Schweden Norwegen Finnland Russland Ukraine Tschechien Ungarn Kroatien Europa Afrika Asien Amerika Australien
Antarktis USA China Japan Indien Brasilien Kanada Mexiko Ägypten Welt Erde
Berlin Hamburg München Köln Frankfurt Stuttgart Düsseldorf Leipzig Dresden Wien Zürich Bern Paris London Rom Madrid
Warschau Krakau Istanbul Tokio Berg Berge Fluss Flüsse Meer See Insel Wüste Wald Strand Küste Ozean
Mond Mars Jupiter Saturn Venus Planet Planeten Stern Sterne Weltall Universum Galaxie Astronaut Rakete Lichtjahr
Tier Tiere Hund Hunde Katze Katzen Pferd Kuh Schwein Vogel Vögel Fische Hai Wal Elefant Löwe Tiger Bär Wolf Affe
Schlange Spinne Biene Bienen Insekt Insekten Dinosaurier Baum Bäume Blume Blumen Pflanze Pflanzen Garten Natur
Klima Klimawandel Umwelt Energie Strom Feuer Luft Licht Atom Sauerstoff Schwerkraft Vulkan Erdbeben
Handy Smartphone Computer Laptop Tablet Internet App Apps Programm Passwort WLAN Bluetooth Akku Batterie Ladegerät
Kamera Foto Fotos Video Videos Film Filme Serie Serien Schauspieler Sänger Lied Lieder Band Konzert Kino Fernseher
YouTube Instagram Google KI Roboter Technik Auto Autos Fahrrad Motorrad Bus Zug Bahn Bahnhof Flugzeug Flughafen Schiff
Führerschein Straße Ampel Verkehr Benzin Tank Parkplatz Reise Hotel Koffer Reisepass Ticket
Geld Euro Dollar Preis Preise Bank Konto Steuer Steuern Rechnung Vertrag Versicherung Miete Geschäft Supermarkt
Geschenk Geschenke Geschenkidee Idee Ideen Tipp Tipps Vorschlag Vorschläge Beispiel Beispiele Unterschied Vorteile Nachteile
Grund Gründe Ursache Lösung Problem Probleme Frage Fragen Antwort Hilfe Anleitung Liste Plan Regel Regeln Definition
Witz Witze Rätsel Spruch Sprüche Zitat Gedicht Geschichte Märchen Fakt Fakten Motivation Quiz Name Kompliment Entschuldigung
Haus Wohnung Zimmer Küche Bad Bett Tisch Stuhl Schrank Tür Fenster Wand Waschmaschine Wäsche Fleck Flecken
Kleidung Hose Hemd Kleid Schuhe Schuh Brille Tasche Farbe Farben rot blau grün gelb schwarz weiß grau braun orange lila rosa
Krieg Weltkrieg Frieden Mauer Mittelalter Römer König Königin Kaiser Präsident Präsidentin Bundeskanzler Kanzler Regierung
Partei Wahl Wahlen Gesetz Gesetze Polizei Demokratie Bibel Gott Kirche Jahrhundert
null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf zwanzig dreißig fünfzig hundert tausend Million
Millionen Milliarde Milliarden
alles alle jeder jede jedes nichts etwas jemand niemand andere anderen anderer anderes selbst eigene dieser diese dieses
diesen dort hier links rechts oben unten vorne hinten innen außen drinnen draußen überall nirgendwo weit nah
deshalb trotzdem außerdem sondern sonst obwohl damit bevor nachdem sobald falls also denn doch mal halt eben
täglich wöchentlich normal typisch berühmt bekannt beliebt verschiedene ähnlich gleich möglich unmöglich kostenlos
`

export const WORD_LIST = WORDS.trim().split(/\s+/)

// Was auf ein Wort oft folgt; '' ist der Anfang der Frage
export const NEXT = {
  '': ['Was', 'Wie', 'Wer'],
  was: ['ist', 'sind', 'kann'],
  wie: ['viel', 'ist', 'kann'],
  wer: ['ist', 'hat', 'war'],
  wo: ['ist', 'liegt', 'gibt'],
  wann: ['ist', 'wurde', 'war'],
  warum: ['ist', 'sind', 'haben'],
  welche: ['Farbe', 'Länder', 'Tiere'],
  kann: ['ich', 'man', 'du'],
  ist: ['der', 'die', 'das'],
  sind: ['die', 'das', 'wir'],
  hat: ['der', 'die', 'das'],
  wird: ['das', 'der', 'die'],
  soll: ['ich', 'man', 'das'],
  gibt: ['es', 'man', 'der'],
  viel: ['ist', 'kostet', 'Uhr'],
  viele: ['Menschen', 'Kalorien', 'Tage'],
  das: ['Wetter', 'beste', 'Leben'],
  die: ['Hauptstadt', 'beste', 'Welt'],
  der: ['größte', 'beste', 'Unterschied'],
  ich: ['schnell', 'am', 'mich'],
  erkläre: ['mir', 'einfach', 'den'],
  erzähl: ['mir', 'einen', 'eine'],
  gib: ['mir', 'Tipps', 'ein'],
  mir: ['einen', 'eine', 'Tipps'],
  einen: ['Witz', 'Tipp', 'Plan'],
  hauptstadt: ['von', 'der', 'in'],
  wetter: ['heute', 'morgen', 'in']
}
