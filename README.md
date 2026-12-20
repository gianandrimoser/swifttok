# SwiftTok

*Your daily dose of Taylor, Harry and quality recipes that will guide you in the One right Direction.*

Eine private, nicht-kommerzielle Web-App (PWA) im Stil eines ruhigen Feeds:
jeden Tag 14 Beiträge über Taylor Swift, One Direction, Harry Styles und «Horizont erweitern»,
dazu zwei Rezepte. Keine Werbung, kein Tracking, kein Endlos-Scrollen.

## So funktioniert die App

- **Feed:** Ab 12:00 Uhr (Zürich) erscheinen die 14 Beiträge des Tages. Von Mitternacht bis 12:00 ist
  der Feed leer. Unten angekommen ist Schluss: «Fertig für heute».
- **Beiträge:** Jeder Beitrag öffnet sich als scrollbare Seite. Videos laufen direkt in der App.
  Die Quellen gibt es über den Knopf «Quellen anzeigen».
- **Rezepte:** «Your daily 2 recipes» sind immer sichtbar. Mit dem Stern merkst du dir ein Rezept,
  es erscheint dann unter «Gemerkt» (gespeichert auf dem Handy).

## Was du selbst ändern kannst

| Was | Wo |
|---|---|
| Satz auf der Startseite, Anzeigedauer, Uhrzeit, Farben, Anzahl Beiträge | `config.js` |
| Beiträge eines Tages | `content/feed/JJJJ-MM-TT.json` |
| Liste der vorhandenen Tage | `content/feed/index.json` |
| Rezepte | `content/recipes/recipes.json` |
| Anweisungen für die tägliche Recherche | `RECHERCHE.md` |
| Widmung «Personally made with love for» (Text, ein/aus) | `config.js` (`dedicationText`, `askName`) |
| Logo / App-Icon | `assets/logo.jpg` und die Bilder in `icons/` (altes Logo: `assets/logo-alt.svg`) |

Am einfachsten: Sag Claude im Projekt, was du ändern möchtest.

Nach einer Änderung an App-Dateien (`js/`, `css/`, `index.html`) in `sw.js` die Versionsnummer
erhöhen (z. B. `swifttok-v2`), damit alle Handys die neue Version laden.

## Testen

- Andere Uhrzeit ausprobieren: `…/swifttok/?now=2026-12-20T09:00` (Feed geschlossen)
  oder `?now=2026-12-20T13:00` (Feed offen).
- Inhalte prüfen: `node tools/validate.mjs`

## Aufbau

```
index.html            Grundgerüst der App
config.js             Einstellungen
css/style.css         Design
js/app.js             App-Logik
sw.js                 Offline-Funktion (Service Worker)
manifest.webmanifest  Infos für «Zum Home-Bildschirm»
content/              Alle Inhalte als JSON-Dateien
tools/validate.mjs    Prüft die Inhalte
RECHERCHE.md          Anleitung für die tägliche Recherche
```

Texte werden mit Hilfe von KI recherchiert und geschrieben. Videos und Posts sind eingebettet und
gehören den jeweiligen Urheber:innen.
