# Soll-Ist-Matrix RÜB Immobilien

Stand: 19.12.2026 · Status: **vorhanden / teilweise / fehlt / blockiert / zu prüfen**
Belegquellen: **[P]** Plugin-Liste über Connector · **[S]** Seitenliste über Connector (118 Seiten: 59 veröffentlicht, 1 privat, 58 Entwürfe) · **[H]** ausgeliefertes HTML der Startseite · **[U]** HTML der Unterseite `/rueb-werkzeuge/` · **[A]** Aktivitätsprotokoll.
„Vorhanden“ heißt hier: im Code bzw. auf der Seite nachweisbar. Eine Funktionsprüfung (Formular absenden, E-Mail-Eingang, mobile Darstellung) steht noch aus und ist als eigener Schritt (P4) offen.

## A. Technik und Betrieb

| ID | Soll | Status | Beleg / Befund |
|---|---|---|---|
| T1 | Quellcode versioniert im Repo | **fehlt** | Repo enthält nur leere Stubs. 30 RÜB-Plugins nur auf dem Server [P] |
| T2 | Neue Version öffentlich sichtbar | **teilweise** | Startseite = V6-Template ohne `wp_head`/`wp_footer` → Hook-Plugins wie RÜB Kompakt unsichtbar [H], siehe PROJECT_STATUS §2 |
| T3 | Staging und Backup vor Änderungen | **teilweise** | WP STAGING 4.23 aktiv (Update 4.25 verfügbar) [P]. Ob ein aktuelles Backup existiert, ist nicht geprüft |
| T4 | Plugins aktuell | **teilweise** | 4 Updates offen: Antispam Bee, SEOWriting, ShortPixel, WP STAGING [P]; LayerSlider im Enfold-Theme meldet Update [A] |
| T5 | Ungenutzte Plugins aufgeräumt | **teilweise** | 8 inaktiv, u. a. Launch Bridge, Kontaktkorrektur, Standortnavigation (Duplikat von Standortlinks), Werkzeugzentrum, onOffice, Akismet, Uncanny Automator, AI Provider for OpenAI (die letzten beiden heute installiert) [P][A] |
| T6 | Ein koordinierter Änderungsweg | **fehlt** | Zwei Agenten ändern live: Codex/ChatGPT über openai-mcp (täglich seit 16.12.) [A] |
| T7 | Erreichbarkeit überwacht | **vorhanden** | Jetpack Monitor meldete Ausfälle am 17.12. (503) und 18.12. (Timeout) [A] |
| T8 | Admin-Kontakt aktuell | **zu prüfen** | Admin-E-Mail in den Einstellungen gehört nicht zur RÜB-Domain, mit Eugen klären |

## B. Design und Navigation (Übergabe §4)

| ID | Soll | Status | Beleg / Befund |
|---|---|---|---|
| D1 | Farben Gold, Hellgrau, Silbergrau, Blau; kein Grün | **vorhanden** | V6-CSS Navy/Gold [H]; Feinprüfung aller Unterseiten offen |
| D2 | Topbar: Standort, Unternehmen, Online-Termine, Telefon | **teilweise** | Kopfzeile hat Telefon + „Online-Termin“; keine eigene Topbar mit Standort/Unternehmen [H] |
| D3 | Hauptnavigation Bewerten, Verkaufen, Kaufen, Finanzieren, Verwalten, Sanieren | **vorhanden** | Alle 6 + „Haus & Partner“ als Dropdown [H] |
| D4 | Weitere Angebote gruppiert (Ausland, Versicherung, NOVA, Ordnerhilfe, Hausservice) | **teilweise** | Ausland unter Kaufen, NOVA unter Verkaufen, Ordnerhilfe unter Verwalten; Versicherung fehlt im Menü [H] |
| D5 | Hero-Slider 1 Immobilien, 2 Hausservice, 3 NOVA, 4 Ordner/Versicherungen | **teilweise** | 5 Szenen: Immobilien, Finanzierung, Hausservice, NOVA, Unterlagen. Reihenfolge weicht ab; Versicherungen fehlen [H] |
| D6 | Responsives Mobilmenü | **zu prüfen** | `<details class="rp-mobile">` ist im HTML leer; wird vermutlich per JS befüllt. Test auf echtem Gerät nötig [H] |
| D7 | Globale Suche | **teilweise** | Lokale Vorschlagssuche „Wobei dürfen wir Ihnen helfen?“ im Hero, keine Volltextsuche über Inhalte [H] |
| D8 | Keine leeren Flächen | **fehlt** | Abschnitt „Aktuelle Immobilien“: „Hier sind derzeit keine Angebote eingebunden“ [H] |
| D9 | Deutschlandweiter Auftritt | **fehlt** | Startseite, Titel und JSON-LD nennen nur Pforzheim, Enzkreis, Nordschwarzwald [H] |
| D10 | Kein verfrühtes Popup | **vorhanden** | Kein Popup im Startseiten-HTML [H] |

## C. Leistungen (Übergabe §5, Punkte 1–16)

| ID | Soll | Status | Beleg |
|---|---|---|---|
| L1 | Bewertung mit PLZ/Adresse, Preisatlas, Upload | **teilweise** | `/rueb-immobilienbewertung/`, `/rueb-werkzeuge/preisatlas/`, Bewertungsstudio 1.3.0, LeadMarkt-Plugin [S][P]. Upload-Weg ungetestet |
| L2 | Verkäuferstrecke, Lead, Status | **teilweise** | `/rueb-verkaufen/` + Verkaufsassistent 1.2.0 [S][P]; Lead-Status nur in „Mein RÜB“ (geschützte Vorschau) |
| L3 | Käuferstrecke, Suchprofile | **teilweise** | `/rueb-kaufen/` Suchprofil-Formular [H]; kein Objektbestand, keine gespeicherten Suchen |
| L4 | Inseratsplattform verlinkt | **fehlt** | Kein Link gefunden; separates Projekt „RÜB Immobilienmarkt“ nicht geprüft; `REVA – Marktplatz` nur Entwurf [S] |
| L5 | Auslandsimmobilien mit Ländern | **teilweise** | `/rueb-international/` veröffentlicht; alle 6 Länderseiten + 4 Objektartseiten sind Entwürfe [S] |
| L6 | Auktionen (Machbarkeit) | **fehlt** | Keine Seite, kein Plugin |
| L7 | Verwaltung (später) | **teilweise** | Menüpunkt „Verwalten“ verweist auf Objektpass, Vermieten, Objektpflege [H] |
| L8 | Eigentümerbereich | **teilweise** | Plugin „Mein RÜB (geschützte Vorschau)“ 0.4.0 [P]; Mandantentrennung ungeprüft |
| L9 | Finanzierung mit Rechenstudio | **vorhanden** | `/rueb-finanzierung/`, `/rueb-finanzierungsrechner/` (Kaufen-oder-Mieten, Kapitalanlage), Partneranfrage [S][H] |
| L10 | Versicherungen | **teilweise** | `/rueb-rund-ums-haus/versicherung/` [S]; §34d-Partner offen (Übergabe §7) |
| L11 | Sanierung, Energie, Förderung | **teilweise** | Sanierungsvergleich, Sanierungsbudget, Energiestudio 1.0.1, Energieausweis [S][P]; Förder-Seite Entwurf |
| L12 | Hausservice, Handwerker deutschlandweit | **vorhanden** | `/rueb-rund-ums-haus/handwerker/` + 14 Gewerkeseiten [S] |
| L13 | Umzug, Haushaltsauflösung, Nachlass | **teilweise** | Umzug, Haushaltsauflösung, Übergabe veröffentlicht [S]; Nachlass ohne eigene Seite |
| L14 | NOVA | **teilweise** | `/private-werte/` veröffentlicht [S]; Szene im Hero [H]; regulatorische Prüfung offen |
| L15 | Ordnerhilfe | **teilweise** | `/rueb-rund-ums-haus/digitalisierung/` (heute 16:11 von Codex geändert [A]), Ordnerplaner, Objektpass [S]; keine echte OCR/KI-Anbindung |
| L16 | Termin, Kontakt, E-Mail-Bestätigung | **zu prüfen** | Terminbuchung 1.0.0, WP Mail SMTP aktiv [P]; Zustellung nicht getestet |

## D. Daten und Rechner (Soll-Katalog 1–30)

| Werkzeug | Status | Beleg |
|---|---|---|
| 1 Immobilienwert, 4 Kaufpreisvergleich, 29 Preisentwicklung | teilweise | Preisatlas, Kundenwege 1.21 „amtliche Kaufpreisdaten“ [P][S] |
| 2 Bodenrichtwert | teilweise | `/rueb-werkzeuge/bodenrichtwert/`, BORIS-D-Punktabfrage in „Amtliche Standortkarten“ 0.2.2 [S][P] |
| 3 Mietspiegel, 5 Mietpreisvergleich | teilweise | `/rueb-werkzeuge/mietspiegel/`, Werkzeugkomfort „Mietspiegel-Quellensuche“ [S][P] |
| 6–9 Nebenkosten, GrESt, Notar, Makler | teilweise | Verkaufserlös-Rechner, Immobilien Werkzeuge 0.1.0 [S][P]; Formeln nicht dokumentiert |
| 10–14 Rate, Tilgung, Restschuld, Anschluss, Eigenkapital | teilweise | Finanzierungsrechner [S]; Anschlussfinanzierung als Seite nur Entwurf |
| 16 Kaufen oder Mieten, 17–18 Rendite/Cashflow | vorhanden | `?rechner=kaufmiete`, `?rechner=kapitalanlage` [H] |
| 19 Sanierungskosten, 21–22 Wärmepumpe/Dämmung | teilweise | Sanierungsbudget, Sanierungsvergleich, Energiestudio [S][P] |
| 20 PV, 23 Fördermittel | zu prüfen | Sonnenstudio (Sonnenstand) vorhanden; PV-Wirtschaftlichkeit nicht gefunden |
| 24 Hochwasser, 26 Infrastruktur, 27 Lärm | teilweise | Amtliche Standortkarten / Kartenstudio (BKG) [P] |
| 25 Glasfaser | zu prüfen | nicht gefunden |
| 28 Bevölkerung | vorhanden | `/rueb-werkzeuge/bevoelkerungsentwicklung/`, Kreis-Zeitreihen 2022–2025 [S][P] |
| 30 Inserats-Plausibilität | vorhanden | `/rueb-werkzeuge/inseratscheck-objektvergleich/` [S] |
| 15 Haushaltsbudget | zu prüfen | nicht gefunden |

Dazu: Plugin „RÜB Werkzeugzentrum“ (40 Werkzeuge) ist **inaktiv** [P]. Vor einer Aktivierung prüfen, ob es vorhandene Rechner doppelt.

## E. Recht, SEO, Sicherheit (Übergabe §6–7)

| ID | Soll | Status | Beleg |
|---|---|---|---|
| R1 | Impressum, Datenschutz aktuell | **teilweise** | Veröffentlichte Fassungen + **Freigabeentwürfe Dezember 2026 als Entwurf** (IDs 1669, 1670) warten auf Freigabe [S] |
| R2 | Cookie-Einwilligung soweit nötig | **zu prüfen** | Startseite lädt keinen Consent-Code (kein `wp_footer`) [H] |
| R3 | Strukturierte Daten passend | **teilweise** | JSON-LD RealEstateAgent ohne Adresse/Telefon [H] |
| R4 | Keine Duplikate | **fehlt** | `/rueb-startseite-relaunch/` öffentlich, indexierbar, Kopie der Startseite (Canonical auf `/`) [H] |
| R5 | Regionale Seiten | **teilweise** | Pforzheim, Enzkreis, Baden-Württemberg als Entwürfe in Arbeit (Codex) [S][A] |
| R6 | News tatsächlich veröffentlicht | **vorhanden** | 3 Beiträge am 16.12. veröffentlicht; weitere als Entwurf [A] |
| R7 | Sicherheitsprüfung (Nonce, Upload, REST) | **blockiert** | Ohne Plugin-Quellcode nicht prüfbar (T1) |
