# Hero 3D, Fassung 3 (Kinoszene)

Scrollgesteuerte three.js-Szene (r160, ES-Module von jsDelivr): Altbau → Röntgen/Statik → Leitungen → Gerüst, Dämmung, Fenster, Solardach → Wintergarten und Balkon in der blauen Stunde.

- `index.html`: Seite, Texte, Bedienung, Fallback ohne WebGL
- `scene.js`: 3D-Szene (prozedurale Texturen mit Normal-Maps, PBR, weiche Schatten, Bloom, Vignette/Korn, Himmelskuppel, Kamerafahrt)
- `dawn.exr.js`, `sunset.exr.js`: HDR-Umgebungslicht, CC0 aus `@pmndrs/assets` 1.7.0, als Base64-Modul

Lokal testen: `python3 -m http.server` in diesem Ordner, dann `http://localhost:8000`.
Nicht live. Einbau in die Startseite erst nach Freigabe (siehe PROJECT_STATUS.md).
