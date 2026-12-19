# DESIGN.md: RÜB Immobilien

Gestaltungsregeln für alle neuen Seiten, Module und Prototypen von RÜB Immobilien (Pforzheim).
Wer eine Seite baut oder ändert, liest diese Datei zuerst. Abweichungen nur mit Freigabe.

## 1. Haltung

- **Ruhig, hochwertig, regional.** Ein Maklerbüro mit Handwerker-Netzwerk, kein Start-up und kein Portal.
- **Zeigen statt behaupten.** Was RÜB kann, wird an einem Haus sichtbar gemacht (Altbau wird modernisiert), nicht mit Superlativen beschrieben.
- **Weniger Weiß.** Grundfläche ist Navy, Gold setzt Akzente. Helle Flächen nur für Inhalte, die gelesen werden müssen (Formulare, Rechner-Ergebnisse).

## 2. Farben

| Rolle | Token | Wert | Einsatz |
|---|---|---|---|
| Grund tief | `--deep` | `#0a1d33` | Seitenhintergrund, Footer |
| Grund | `--navy` | `#0e2742` | Bänder, Karten |
| Marke | `--navy2` | `#112e4f` | Logo-Fläche, aktive Zustände |
| Akzent | `--gold` | `#c6a86b` | Primärbutton, Linien, Markierungen |
| Akzent hell | `--gold2` | `#d9c294` | Hover, Zahlen im Dunkeln |
| Akzent dunkel | — | `#a58a55` | Gold auf hellem Grund (Kontrast) |
| Silber | `--silver` | `#c9ced6` | Sekundärtext, feine Rahmen |
| Nebel | `--mist` | `#e8ebef` | helle Inhaltsflächen |
| Text | `--ink` | `#f3f1ec` | Fließtext auf Navy |
| Leise | `--mute` | `#a9b4c2` | Hinweise, Labels |
| Technik | `--blue` | `#7fa6d1` | nur für Leitungen/Technik in Grafiken |

Regeln: Kein Grün als Gestaltungsfarbe (Rasen und Bäume in 3D-Szenen sind Natur, keine UI-Farbe). Keine Verläufe in Lila/Pink/Türkis. Gold nie flächig über mehr als einen Button pro Blickfeld.

## 3. Schrift

- **Überschriften:** Cormorant Garamond 500/600. Groß, eng (`line-height: 1.05`), nie in Versalien.
- **Text und UI:** Open Sans 400/600. Fließtext 16–17 px, Labels 13–14 px.
- **Zahlen:** `font-variant-numeric: tabular-nums` bei allem, was sich zählt (Energiewert, Preise, Rechner).
- Maximal zwei Schriftgrößen pro Block. Keine Emojis, keine Icons als Satzzeichen.

## 4. Bausteine

- **Primärbutton:** Gold-Fläche, Navy-Text, eckig (Radius 0–2 px), Höhe mind. 44 px.
- **Sekundärbutton:** 1 px Gold-Rahmen, transparent.
- **Partner-Chips:** Goldpunkt plus Gewerk, unterstrichen, verlinkt auf die passende Leistungsseite.
- **Zeilenlisten (Werkzeuge):** Nummer, Titel, eine Zeile Nutzen, Pfeil. Pfeil bewegt sich beim Hover, das Layout nicht.
- **3D-Hinweise:** Goldpunkt mit Halo, Text auf halbtransparentem Navy mit Goldkante links. Klappen am Bildrand automatisch um.
- **Formulare:** Ein Feld, wenn eines reicht. Fehler direkt am Feld mit `aria-invalid`, Fokus zurück ins Feld.

## 5. Raster und Abstände

- Inhalt max. 1200 px, Ränder `clamp(20px, 5vw, 64px)`.
- Abstände in Stufen 8 / 16 / 24 / 40 / 64 / 96 px.
- Hero-Text links in der Spalte bis ca. 40 % Breite, das Bild/die 3D-Szene rechts daneben. Auf dem Handy: Szene oben, Text unten auf einem Verlauf.

## 6. Tiefe, Licht, Bewegung

- **3D statt Effekte.** Tiefe entsteht durch echtes Licht (HDR-Umgebung, weiche Schatten), Nebel in der Ferne und eine ruhige Kamerafahrt. Keine Glassmorphism-Karten, keine Neon-Glows in der UI.
- **Tageslicht erzählt:** grauer Vormittag (Altbau) → goldene Stunde (Hülle) → blaue Stunde mit warm leuchtenden Fenstern (Einzug).
- **Bewegung folgt dem Scrollen**, nichts läuft endlos von selbst, außer leichtem Wind und Staub. Kamera immer weich (Easing), nie schneller als der Nutzer scrollt.
- **Pflicht:** Schalter „Bewegung anhalten“, `prefers-reduced-motion` respektieren, Standbild (SVG) wenn WebGL fehlt.

## 7. Bildsprache

- Eigene 3D-Szenen und echte Fotos von RÜB-Objekten. Keine Stockfotos mit lächelnden Paaren vor Schlüsselübergabe.
- Häuser sehen aus wie Häuser in Pforzheim und im Enzkreis: Satteldach, Putz, Klappläden, Gärten. Keine Glas-Villen am Meer.

## 8. Sprache

- Sie-Form, kurze Sätze, konkrete Gewerke statt Oberbegriffe („Statiker, Sanitär, Elektro“ statt „unser Expertennetzwerk“).
- Überschrift als Frage oder klare Aussage, darunter ein Absatz mit max. drei Sätzen.
- Zahlen nur mit Quelle oder als „Beispielhaus“ gekennzeichnet. Keine erfundenen Bewertungen, Kundenzahlen oder Auszeichnungen.

## 9. Anti-KI-Regeln

Damit nichts nach Baukasten oder KI aussieht:

- Keine Floskeln wie „nahtlos“, „ganzheitlich“, „maßgeschneidert“, „Ihr Partner für …“, „Entdecken Sie …“.
- Keine Dreier-Kachelreihen mit Icon, Titel und zwei Zeilen Text als Standardlösung.
- Keine lila-blauen Verläufe, keine weichgezeichneten Farbkleckse im Hintergrund, keine Emojis.
- Keine Gedankenstriche als Stilmittel in Überschriften, keine „—“-Ketten.
- Kein „Hero mit großer Zahl + drei Badges“. Lieber eine Szene, die etwas erklärt.
- Texte laut lesen: Würde Herr Rüb das am Telefon so sagen? Wenn nicht, umschreiben.

## 10. Responsiv und Qualität

- Geprüft bei 390 px (Handy), 1440 px (Laptop), 2560 px (Breitbild). Ab 2000 px wird die UI-Schicht um ca. 30 % skaliert.
- Kein horizontales Scrollen. Tippflächen mind. 44 px. `scroll-margin-top` für Anker unter dem festen Header.
- Kontrast Text/Grund mind. 4,5 : 1. Sichtbarer Fokus.
- Vor jeder Veröffentlichung: Playwright-Screenshots Desktop/Handy, Konsole ohne Fehler, Ladezeit der 3D-Szene unter 3 s auf gutem WLAN, Standbild als Fallback.
