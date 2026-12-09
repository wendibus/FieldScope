# FieldScope

Eigenständiger Kameraplaner für Sportflächen. Die erste Version bietet eine Basketballhalle mit zwei Kameramodulen und einer interaktiven räumlichen Vorschau.

## Lokal starten

Voraussetzung: Node.js 22.12 oder neuer.

```sh
npm ci
npm run dev
```

```sh
npm run build
npm run preview
```

## Funktionen

- Hallen- und Spielfeldmaße einstellen
- Kameraposition, Montagehöhe, Ausrichtung und Neigung ändern
- Zwei Kameras mit Brennweite, Sensorbreite und Modulabstand simulieren
- Objektivprofile mit Kameramatrix lokal laden
- Bodenabdeckung als Modellschätzung anzeigen

## Grenzen

Die aktuelle Vorlage ist Basketball; Fußball und weitere Sportarten sind noch nicht implementiert. Die Visualisierung ist ein vereinfachtes Projektionsmodell. Verzeichnung, Hindernisse und Sicht auf Spieler oberhalb der Bodenebene werden nicht berücksichtigt. Die farbigen Flächen sind eine vereinfachte Vorschau und keine exakte Abdeckungsgrenze. Gyroflow-Profile werden nur über Kameramatrix und Bildgröße angenähert.

## Datenschutz

Die Anwendung benötigt weder Anmeldung noch Backend und enthält keine Telemetrie. Importierte Profile werden im Browser verarbeitet. Keine persönlichen Profile, Standortdaten, Zugangsdaten oder privaten Dateien in das Repository aufnehmen.

## Projekt

FieldScope wird unabhängig von anderen Anwendungen entwickelt und betrieben.
