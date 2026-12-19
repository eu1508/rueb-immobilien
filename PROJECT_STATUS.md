# RÜB Immobilien – Projektstatus

Stand: 19.12.2026, 16:50 MEZ · erstellt bei Übernahme der Projektübergabe (P0)
Grundlage: Live-Abfragen über den WordPress.com/Jetpack-Connector (Site-ID 241308579, nur lesend) und öffentlicher Abruf von rueb-immobilien.com (Firecrawl, `maxAge=0`). Es wurde **nichts** an der Produktion geändert.

## 1. Quellstand – was wo liegt

| Ort | Inhalt | Befund |
|---|---|---|
| Repo `eu1508/rueb-immobilien` (`main`) | Theme-Gerüst `wp-theme-rueb/` + Kopie im Root, `assets/` | **Nur Platzhalter.** Alle PHP-, CSS- und JS-Dateien sind leer oder 1–2 Zeilen. Kein Plugin-Code. Das Theme ist auf der Live-Seite nicht aktiv. |
| Repo, offener PR #1 | `wp-snippets/verkaufen/` (Navy-&-Gold-CSS für das Verkaufsformular) | Nicht gemergt. Muss von Hand in Enfold › Quick CSS eingefügt werden. |
| Upload `RUEB-Kompakt-1.0.zip` | 1 Datei, `rueb-kompakt.php` (Schnellnavigation, hängt an `wp_footer`) | Laut Aktivitätsprotokoll heute 16:31 MEZ installiert und aktiviert. **Auf der Startseite nicht sichtbar**, Grund siehe Abschnitt 2. |
| Live-WordPress (ALL-INKL) | WordPress 7.2, Theme **Enfold**, 43 Plugins (35 aktiv), davon 30 eigene RÜB-Plugins | Der eigentliche Quellcode der RÜB-Plugins liegt **nur auf dem Server** und ist in keinem Repo versioniert. |

**Risiko:** Der produktive Code existiert nur auf dem Server, ohne Versionskontrolle. Seit 16.12. ändert außerdem ein zweiter Agent („openai-mcp (Codex)“) täglich Seiten und Beiträge live (Aktivitätsprotokoll, zuletzt heute 13:43 und 16:11 MEZ). Parallele Änderungen durch zwei Agenten ohne gemeinsamen Quellstand führen zu Konflikten.

## 2. Warum „die alte Seite“ erscheint – Diagnose

Geprüft: aktives Theme, Startseitenzuordnung, ausgelieferter HTML-Code, Cache, Plugins.

1. **Startseite = Seite 102 „Home“** (`show_on_front=page`, `page_on_front=102`). Sie wird nicht vom Theme gerendert, sondern vollständig vom Plugin **RÜB Premium V6 3.1.0** (`<body class="rueb-r9">`). Dieses gibt ein eigenes, komplettes HTML-Dokument aus.
2. **Dieses Startseiten-Template ruft weder `wp_head()` noch `wp_footer()` auf.** Belege im ausgelieferten HTML: kein `wp-includes`, kein Enfold, kein Jetpack, kein `<meta name="generator">`. Unterseiten (z. B. `/rueb-werkzeuge/`) laden dagegen Enfold und `wp-includes` normal.
   → Folge: **Jedes Plugin, das sich per `wp_head`/`wp_footer` auf der Startseite einklinkt, bleibt unsichtbar.** Das betrifft das heute installierte *RÜB Kompakt* (sein Code `#rueb-kompakt` fehlt im HTML), außerdem Jetpack-Statistik, Cookie-/Consent-Lösungen und SEO-Plugins auf der Startseite.
3. **Die „Relaunch“-Seite `/rueb-startseite-relaunch/` (ID 1490) ist kein neueres Design.** Sie wird vom selben V6-Template gerendert und zeigt dieselbe Startseite (gleiche Hero-Szenen, gleiche Abschnitte). Ein „neuer Stand“, der nur noch freigeschaltet werden müsste, existiert dort nicht. Das Plugin *RÜB Launch Bridge* (Weiterleitung auf diese Seite) ist inaktiv, was folglich nichts ändert.
4. **Kein Cache-Plugin installiert.** Ein Server-Cache bei ALL-INKL ist von hier nicht prüfbar. Der öffentliche Abruf ohne Cache zeigt den aktuellen Stand (siehe 1). Das V6-Template bindet Assets mit festen alten Versionsnummern ein (`services.css?ver=2.2.0`, obwohl *Digitale Premiumleistungen* 2.3.1 installiert ist). Browser können daher alte CSS/JS-Dateien aus dem Cache weiterverwenden.

**Schluss:** Öffentlich ausgeliefert wird die V6-Startseite (Hero „Was haben Sie mit Ihrer Immobilie vor?“). Neue Module, die über WordPress-Hooks arbeiten, erscheinen dort grundsätzlich nicht. Wer „die alte Seite“ sieht, sieht entweder genau diese V6-Seite (dann ist sie die aktuelle, und Neuerungen kommen technisch nicht an), oder eine Browser-Cache-Version (dann hilft ein harter Reload bzw. ein privates Fenster).

## 3. Empfohlene Lösung (noch nicht umgesetzt, braucht Freigabe)

- **A (empfohlen):** Im V6-Template einen eigenen Hook-Punkt ergänzen (`do_action('rueb_front_after_main')`) und RÜB Kompakt sowie künftige Startseitenmodule daran hängen. Sicher, weil keine Enfold-Styles in die Startseite gelangen.
- **B:** `wp_head()`/`wp_footer()` in das V6-Template einbauen. Bringt Jetpack, Consent und SEO zurück, kann aber Enfold-CSS in die Startseite ziehen. Nur auf Staging testen (WP STAGING ist installiert).
- Asset-Versionen im V6-Template an die Plugin-Version koppeln (`filemtime()`), damit Browser neue Dateien laden.
- Voraussetzung für beides: **Plugin-Code ins Repo holen** (Download der Plugin-Ordner per ALL-INKL-FTP/Dateimanager oder WP STAGING-Backup), damit Änderungen versioniert, prüfbar und rücksetzbar sind.

## 4. Offene Blocker
- Kein Zugriff auf den Plugin-Quellcode (nur auf dem Server). Benötigt: ZIP der Ordner `wp-content/plugins/rueb-*` oder ein Backup.
- Uploads über den Connector laufen über `public-api.wordpress.com`, das in dieser Cloud-Umgebung blockiert sein kann (Stand 11.12.).
- Abstimmung, welcher Agent (Claude oder Codex/ChatGPT) künftig live ändern darf.
