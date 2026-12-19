# Konzept: 3D-Hero „Vom Grundriss zum Zuhause“

Stand: 19.12.2026 · Status: Konzeptvorschlag, nicht umgesetzt

## Was wir aus den Referenzen übernehmen (Prinzipien, keine Gestaltung)

| Referenz | Prinzip | Übertragung auf RÜB |
|---|---|---|
| Hubtown (Monolith, Maus-Reveal) | Ein einziges, ruhiges Objekt trägt die Marke | Ein goldenes Haus-Linienmodell als Markenzeichen statt Bildkarussell |
| Sobha Privy | Parallax + WebGL wirken edel, wenn sie langsam sind | Langsame Kamerafahrt, weiche Übergänge, viel Navy-Fläche |
| KINARA (Turm baut sich auf, Höhenmesser) | Scrollen erzählt einen Fortschritt | Haus baut sich vom Grundriss auf; seitliche Skala zeigt die Station |
| Masterplan-Flug | Scrollen ist der Regler | Scroll steuert Kamera, kein Autoplay-Video |
| Torre Calandria (Aufzug) | Eine Bewegung trägt die ganze Führung | Eine vertikale Bewegung: Fundament → Dach |

Gemeinsamer Nenner, den wir einhalten: wenige große Szenen, 3D erklärt etwas, keine Dekoeffekte.

## Die Szene

Dunkler Navy-Grund (#112e4f). In der Mitte zeichnet sich ein **Grundriss aus feinen Goldlinien** (#c6a86b), wie eine Bauzeichnung. Beim Scrollen wachsen die Linien in die Höhe: Wände, Geschosse, Dach. Die Flächen füllen sich mit **halbtransparentem Silbergrau** (#c9ced6), wie mattes Glas. Eine dezente Lichtkante in Hellblau setzt Akzente. Der Text bleibt echtes HTML links daneben.

Vier Stationen, passend zum Soll-Slider der Übergabe:

| Station | Bild im Modell | Text + CTA |
|---|---|---|
| 1 Immobilien | Grundriss schließt sich zum Haus, Wert-Skala am Rand steigt | „Was ist Ihre Immobilie wert?“ → Bewerten |
| 2 Hausservice | Einzelne Räume leuchten nacheinander warm auf | „Wer kümmert sich ums Haus?“ → Handwerker & Service |
| 3 NOVA | Kamera fährt in einen Raum, ein Objekt (Rahmen/Vitrine) glänzt golden | „Wohin mit Wertvollem?“ → NOVA |
| 4 Ordner & Versicherung | Haus wird wieder zur Zeichnung, Linien ordnen sich zu Ordnerreitern | „Wo sind Ihre Unterlagen?“ → Ordnerhilfe |

Maus-Effekt (Desktop): Ein weicher Lichtkegel folgt dem Zeiger und legt unter dem Glas die goldene Bauzeichnung frei.

## Technik

- **three.js als ES-Modul, selbst gehostet** (kein CDN, wegen DSGVO und Ausfallsicherheit).
- **Geometrie prozedural** aus einem einfachen Grundriss-JSON (Linien + Extrusion). Kein schweres 3D-Modell, kein Lizenzthema bei Assets.
- **Budget:** ≤ 150 KB JS gzip, ≤ 1 Draw-Pass mit Linien + 1 mit Flächen, Geräte-Pixelverhältnis auf 1,5 gedeckelt.
- **Ladezeit:** Ein statisches WebP-Standbild der Endszene ist das LCP-Element. Das Canvas startet erst per `IntersectionObserver` und `requestIdleCallback` und blendet sich darüber ein.
- **Rückfallebenen:** `prefers-reduced-motion` → nur Standbild und Text. Kein WebGL oder schwaches Gerät (Probe beim Start) → Standbild + leichter CSS-Parallax. Mobil: Szenen wechseln per Tippen statt per Scrollbindung, 30 fps.
- **Barrierefreiheit:** Alle Inhalte und CTAs als HTML; Canvas `aria-hidden`; Pause-Schalter wie im heutigen Slider.

## Einbau in die bestehende Seite

Die Startseite wird vom Plugin *RÜB Premium V6* gerendert (siehe PROJECT_STATUS §2). Der Hero wird deshalb als eigenes kleines Plugin `rueb-hero-3d` gebaut und über einen neuen Hook im V6-Template (Lösung A) an Stelle der heutigen `rt-tour` eingesetzt. Die bestehende Bildvariante bleibt als Rückfall erhalten und ist per Schalter wiederherstellbar.

## Nächste Schritte

1. Klickbarer Prototyp als eigenständige HTML-Seite (ohne Produktionseingriff) zur Abstimmung von Tempo, Farben und Stationen.
2. Nach Freigabe: Plugin auf Staging, Lighthouse-Messung mobil (Ziel LCP < 2,5 s, CLS < 0,1), dann Freigabe für live.
