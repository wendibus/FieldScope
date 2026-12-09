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
- Bodenabdeckung und gemeinsame Überlappung als Modellschätzung anzeigen
- Versatz zur Mittellinie, Abstand zur Seitenlinie und Höhe einstellen
- Kameraabstand, symmetrischen Öffnungswinkel und Neigung einstellen
- Perspektivische Einzelbilder und schematisches 200°-Panorama betrachten

## Grenzen

Die aktuelle Vorlage ist Basketball; Fußball und weitere Sportarten sind noch nicht implementiert. Die Visualisierung ist ein vereinfachtes Projektionsmodell. Verzeichnung und Hindernisse werden in der prozentualen Bodenabdeckung nicht berücksichtigt. Die farbigen Bodenflächen und Prozentwerte werden auf einem Raster abgetastet. Blau und Orange zeigen die Einzelkameras, Türkis ihre Überlappung. Gyroflow-Profile werden nur über Kameramatrix und Bildgröße angenähert.

## Datenschutz

Die Anwendung benötigt weder Anmeldung noch Backend und enthält keine Telemetrie. Importierte Profile werden im Browser verarbeitet. Keine persönlichen Profile, Standortdaten, Zugangsdaten oder privaten Dateien in das Repository aufnehmen.

## Projekt

FieldScope wird unabhängig von anderen Anwendungen entwickelt und betrieben.

Die Panoramaansicht verwendet einen virtuellen gemeinsamen Blickpunkt und eine sphärische Projektion auf die Bodenebene. Sie ist keine Simulation eines fertigen Video-Stitchers: Bewegung, Parallaxe und Verzeichnung fehlen. Körbe mit Brett, Ring, Netz und Gestell sowie sieben menschliche Maßstabsfiguren sind in allen Ansichten enthalten. Die Kameravorschauen zeigen Wände, Fenster und Decke; die Übersicht zeigt einen offenen Hallenschnitt. Dunkle Bereiche sind nicht erfasst. Überlappungsprozente beziehen sich auf die gesamte Spielfeldfläche.

Geometrietests: `npm test`.
