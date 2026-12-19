# Konzept: 3D-Hero „Vom Altbau zum modernisierten Haus“

Stand: 19.12.2026 · Status: Prototyp gebaut, Live-Einbau wartet auf Freigabe

## Was wir aus den Referenzen übernehmen (Prinzipien, keine Gestaltung)

| Referenz | Prinzip | Übertragung auf RÜB |
|---|---|---|
| Hubtown (Monolith, Maus-Reveal) | Ein einziges, ruhiges Objekt trägt die Marke | Ein goldenes Haus-Linienmodell als Markenzeichen statt Bildkarussell |
| Sobha Privy | Parallax + WebGL wirken edel, wenn sie langsam sind | Langsame Kamerafahrt, weiche Übergänge, viel Navy-Fläche |
| KINARA (Turm baut sich auf, Höhenmesser) | Scrollen erzählt einen Fortschritt | Haus baut sich vom Grundriss auf; seitliche Skala zeigt die Station |
| Masterplan-Flug | Scrollen ist der Regler | Scroll steuert Kamera, kein Autoplay-Video |
| Torre Calandria (Aufzug) | Eine Bewegung trägt die ganze Führung | Eine vertikale Bewegung: Fundament → Dach |

Gemeinsamer Nenner, den wir einhalten: wenige große Szenen, 3D erklärt etwas, keine Dekoeffekte.

## Die Szene (Fassung 2, nach Emmas Vorgabe vom 19.12.)

Ein Altbau verwandelt sich beim Scrollen in ein modernisiertes Haus. Die Statik bleibt, alles andere wird erneuert. Zu jeder Etappe erscheinen die Frage des Käufers, die passenden Partner und Hinweise direkt am 3D-Modell. Unten rechts sinkt der Energiebedarf des Beispielhauses von 245 auf 46 kWh/m² (Klasse G → A, als Beispielwerte gekennzeichnet).

| Etappe | Bild im Modell | Frage / Text | Partner |
|---|---|---|---|
| Kaufen? | Altbau mit porösem Ziegeldach, kleinen Sprossenfenstern, fleckigem Putz, Schornstein | „Lohnt sich das alte Haus?“ | Bewertung, Finanzierung |
| Statik | Röntgenblick: Putz wird durchsichtig, Tragwerk, Decken, Balken und Fundament leuchten golden | „Was trägt, bleibt.“ | Statiker, Maurer |
| Technik | Wasserleitungen (blau) und Elektrik (gold) wachsen durchs Haus, Wärmepumpe erscheint, Schornstein verschwindet | „Wasser, Strom und Wärme, neu von innen.“ | Sanitär, Elektro, Heizung |
| Hülle | Dämmung wächst von unten über das alte Mauerwerk, große Fenster, Holzverkleidung, neues Dach mit Solarmodulen | „Neue Hülle, dieselben Mauern.“ | Fassade, Fenster, Dach |
| Anbau | Wintergarten fährt aus der Seitenwand, Balkon aus der Front, Abendlicht, Fenster leuchten warm | „Und zum Garten hin ein Wintergarten.“ | Schreiner, Garten |

„Vorher zeigen“ (gedrückt halten) blendet am Ende zurück zum Altbau. So wird der Unterschied direkt sichtbar.

Prototyp: `prototypes/hero-3d/index.html` (eigenständige Seite, ohne Eingriff in die Live-Seite).

## Technik

- **three.js als ES-Modul, selbst gehostet** (kein CDN, wegen DSGVO und Ausfallsicherheit).
- **Geometrie und Texturen prozedural** im Code erzeugt (Putz, Ziegel, Holz). Kein 3D-Modell, keine Fremdbilder, kein Lizenzthema.
- Im Prototyp wird three.js 0.160 von jsDelivr mit SRI-Hash geladen; für die Live-Seite selbst hosten.
- **Budget:** ≤ 150 KB JS gzip, ≤ 1 Draw-Pass mit Linien + 1 mit Flächen, Geräte-Pixelverhältnis auf 1,5 gedeckelt.
- **Ladezeit:** Ein statisches WebP-Standbild der Endszene ist das LCP-Element. Das Canvas startet erst per `IntersectionObserver` und `requestIdleCallback` und blendet sich darüber ein.
- **Rückfallebenen:** `prefers-reduced-motion` → nur Standbild und Text. Kein WebGL oder schwaches Gerät (Probe beim Start) → Standbild + leichter CSS-Parallax. Mobil: Szenen wechseln per Tippen statt per Scrollbindung, 30 fps.
- **Barrierefreiheit:** Alle Inhalte und CTAs als HTML; Canvas `aria-hidden`; Pause-Schalter wie im heutigen Slider.

## Einbau in die bestehende Seite

Die Startseite wird vom Plugin *RÜB Premium V6* gerendert (siehe PROJECT_STATUS §2). Der Hero wird deshalb als eigenes kleines Plugin `rueb-hero-3d` gebaut und über einen neuen Hook im V6-Template (Lösung A) an Stelle der heutigen `rt-tour` eingesetzt. Die bestehende Bildvariante bleibt als Rückfall erhalten und ist per Schalter wiederherstellbar.

## Nächste Schritte

1. ~~Klickbarer Prototyp~~ erledigt; Abstimmung von Tempo, Texten und Etappen mit Emma.
2. Nach Freigabe: Plugin auf Staging, Lighthouse-Messung mobil (Ziel LCP < 2,5 s, CLS < 0,1), dann Freigabe für live.
