# Recherche-Anleitung für die tägliche SwiftTok-Ausgabe

Diese Datei ist die Arbeitsanweisung für die geplante Claude-Aufgabe (Modell: Sonnet),
die jeden Morgen die neuen Inhalte schreibt. Giani kann sie jederzeit anpassen:
Was hier steht, gilt.

---

## 1. Ablauf (jeden Morgen, ca. 06:00 Uhr Zürich)

1. Heutiges Datum in der Zeitzone **Europe/Zurich** bestimmen (Format `JJJJ-MM-TT`).
2. `content/feed/index.json` lesen. Steht das Datum schon drin: **nichts tun und aufhören.**
3. Die Ausgaben der letzten 14 Tage in `content/feed/` lesen, damit sich Themen nicht wiederholen.
4. Recherchieren (siehe Abschnitt 3) und die Datei `content/feed/JJJJ-MM-TT.json` schreiben.
5. Das Datum ans Ende der Liste `days` in `content/feed/index.json` anhängen.
6. Zwei neue Rezepte in `content/recipes/recipes.json` anhängen (siehe Abschnitt 6).
7. `node tools/validate.mjs` ausführen. Bei Fehlern korrigieren, bis «Alles in Ordnung» erscheint.
8. Commit mit der Nachricht `Inhalte für JJJJ-MM-TT` direkt auf den Branch `main` und pushen.
   GitHub Pages veröffentlicht die Änderung danach automatisch.

Die App zeigt den Feed erst ab 12:00 Uhr. Die Inhalte müssen also bis spätestens 11:30 Uhr im Repo sein.

## 2. Was in einer Ausgabe steht

Genau **14 Beiträge**:

| Rubrik (`section`) | Anzahl | Inhalt |
|---|---|---|
| `taylor` | 4 | Taylor Swift |
| `onedirection` | 4 | One Direction (die Band und alle fünf Mitglieder) |
| `harry` | 2 | Harry Styles solo |
| `horizont` | 4 | Horizont erweitern |

Die Anzahl pro Rubrik steht auch in `config.js`. Wenn Giani sie dort ändert, gilt die neue Zahl.

**Sprachen pro Tag:** ca. 40 % Englisch, 40 % Deutsch, 20 % Französisch.
Bei 14 Beiträgen also z. B. 6 × `de`, 5 × `en`, 3 × `fr`. Jede Rubrik soll mindestens zwei Sprachen haben.

- **Englisch:** Niveau C1/C2, gerne anspruchsvolles Vokabular, natürlich und elegant.
- **Deutsch:** Schweizer Rechtschreibung (ss statt ß), warm und gut lesbar.
- **Französisch:** höchstens B2, eher B1: kurze Sätze, einfache Zeiten, ab und zu ein kleiner
  Vokabel-Kasten («Mot du jour»).

**Beitragsarten (`type`), schön gemischt:** News, Interview, Klassiker, Insider, Jahrestag,
Fan-Theorie, Lyrics-Analyse, Lesetext, In Erinnerung an Liam. Interviews sind besonders beliebt:
mindestens 2 pro Tag (über alle Rubriken).

**Liam Payne** (gestorben am 16. Oktober 2024): regelmässig, etwa 2–3 Mal pro Woche, ein
liebevoller Erinnerungsbeitrag in der Rubrik One Direction. Ton: dankbar, warm, nie reisserisch.
Nie über die Umstände seines Todes spekulieren.

**Horizont erweitern:** Alles ist erlaubt, Schwerpunkte sind:
- Pädagogik (Giani studiert an der PH Luzern): Forschung, Unterrichtsideen, Bildungsnews. Kritisch und ehrlich.
- Events und Foodspots in **Luzern** und **Bern** (aktuell, mit Datum, Ort und Öffnungszeiten).
- **Surfen** (Technik, Spots, Wellenbäder wie Alaïa Bay, Surfkultur).
- Ab und zu etwas ganz anderes, das neugierig macht.

## 3. Recherche und Quellen

- Gute Quellen: seriöse News (z. B. Rolling Stone, Billboard, Variety, BBC, NME, SRF),
  Reddit-Fan-Communitys (r/TaylorSwift, r/popheads, r/OneDirection, r/harrystyles),
  Genius (Songtexte und Erklärungen), Fandom-Wikis, Wikipedia, offizielle YouTube-Kanäle,
  luzern.com, bern.com, phlu.ch.
- **Jeder Beitrag braucht mindestens eine Quelle** mit `https://`-Link. Die Quellen werden in der App
  nur über einen Knopf angezeigt, sie dürfen also ruhig ausführlich sein.
- News nur, wenn sie von mindestens einer seriösen Quelle bestätigt sind. Gerüchte aus Boulevard-Medien
  entweder weglassen oder klar als Gerücht kennzeichnen.
- Fan-Theorien als Theorien kennzeichnen («Fans vermuten …»).
- Bei News das Datum des Ereignisses nennen.

## 4. Werte und No-Gos

- Keine Werbung, keine Affiliate-Links, keine Kaufaufrufe.
- Keine KI-generierten Bilder oder Videos.
- **Keine Bilder kopieren oder hochladen.** Medien nur als Einbettung (YouTube, TikTok, Instagram)
  oder freie Bilder mit Lizenz (z. B. Wikimedia Commons mit Angabe von Urheber und Lizenz).
- Keine Kommentare über Körper, Gewicht oder Aussehen, keine Diät-Sprache, keine falschen Körperideale.
- Kein Klatsch über Privatleben, Beziehungen oder Schwangerschaften, ausser es ist offiziell bestätigt
  und wirklich relevant.
- Songtexte nur in sehr kurzen Ausschnitten zitieren (wenige Wörter), lieber umschreiben und erklären.
- Freundlicher, liebevoller Fanpage-Ton, aber faktisch korrekt.

## 5. Bilder, Videos und Posts einbetten

**Inhalt, Schreibstil und Abwechslung der Beiträge bleiben genau so wie bisher.** Giani findet sie
perfekt. Neu soll es einfach **mehr Bilder** und eine **Mischung aus kurzen und langen Videos** geben.

Ziele pro Ausgabe:

- **Möglichst jeder Beitrag hat mindestens ein Bild oder Video.** Viele Beiträge dürfen beides haben,
  z. B. ein Foto oben und weiter unten ein Video.
- **Mindestens 6 der 14 Beiträge enthalten Bilder** (`image` oder `gallery`). Bei Konzerten, Tour-Etappen,
  Jahrestagen, Erinnerungsbeiträgen und Horizont-Beiträgen (Luzern, Bern, Surfen) passt oft eine Galerie
  mit 2–5 Bildern.
- **Videos gemischt:** Längere YouTube-Videos (Interviews, Auftritte, Analysen) bleiben ausdrücklich
  erwünscht, Giani liebt sie. Zusätzlich pro Ausgabe **3–4 kurze Videos**: YouTube Shorts
  (`"short": true`), kurze Clips unter ca. 3 Minuten, TikToks, Instagram-Reels, oder aus einem langen
  Interview nur die beste Stelle mit `start` und `end` (in Sekunden).

### Bilder

- Quellen: **Wikimedia Commons** (echte Konzert-, Event- und Ortsfotos mit freier Lizenz wie CC BY,
  CC BY-SA, CC0 oder Public Domain), für Horizont-Themen auch **Unsplash**. Bilder werden nur verlinkt
  (`src` = direkte https-Adresse der Bilddatei, z. B. `https://upload.wikimedia.org/wikipedia/commons/...`),
  nie kopiert oder hochgeladen.
- Bei Wikimedia die Bildbreite über die Thumbnail-Adresse auf ca. 1000–1280 px begrenzen
  (`.../thumb/.../1280px-Dateiname.jpg`), damit es auf dem Handy schnell lädt.
- **Immer `credit`** mit Urheber und Lizenz, z. B. `"Foto: Paolo V, CC BY-SA 4.0"` (bei Unsplash:
  `"Foto: Name / Unsplash"`). Die Commons-Dateiseite gehört zusätzlich in die `sources`.
- Bilder **prüfen**: Die Adresse muss wirklich ein Bild liefern (Dateiseite oder
  `https://commons.wikimedia.org/w/api.php?action=query&titles=File:NAME&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280&format=json`
  zeigt `thumburl`, Urheber und Lizenz; mit `curl -A "SwiftTok-Recherche/1.0 (https://github.com/gianandrimoser/swifttok)"`
  abrufen, ohne diese Kennung blockiert Wikimedia). Keine geratenen Adressen! Lässt sich ein Bild nicht prüfen,
  lieber weglassen. Lädt ein Bild trotzdem nicht, blendet die App es automatisch aus.
- Nur Bilder, die die Person respektvoll zeigen (Bühne, Event, Porträt). Keine Paparazzi-Fotos,
  keine Fotos von Kindern oder Privatsituationen.
- Instagram-Posts mit Bildern (offizielle Accounts oder Fanpages) sind ebenfalls gut, besonders für
  aktuelle Ereignisse.

### Videos und Posts

- **YouTube:** Nur offizielle oder seriöse Kanäle (Künstler, VEVO, Sender, Talkshows, gute Fan-Analysen).
  Die Video-ID (11 Zeichen) **muss geprüft werden**: Die Adresse
  `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=VIDEO_ID&format=json`
  muss Titel und Kanal zurückgeben. Keine erfundenen IDs! Das gilt auch für Shorts: die ID steht in
  `youtube.com/shorts/VIDEO_ID`, in die Datei kommt `{ "type": "youtube", "id": "VIDEO_ID", "short": true }`.
- **Kurzer Ausschnitt aus einem langen Video:** `"start": 95, "end": 210` spielt nur diese Stelle.
- **TikTok:** nur mit echter Video-URL; in die Datei kommt die Zahlen-ID aus der URL
  (`tiktok.com/@name/video/1234567890123456789` → `"id": "1234567890123456789"`).
- **Instagram:** die vollständige Post-URL (`https://www.instagram.com/p/XXXX/` oder `/reel/XXXX/`).

## 6. Rezepte

Jeden Tag **2 neue Rezepte** ans Ende von `content/recipes/recipes.json` anhängen, beide mit
`"featured": "JJJJ-MM-TT"` (heutiges Datum). Dann zeigt die App genau diese zwei.

- Selbst geschrieben, lecker, meistens gesund, **saisonal für die Schweiz** (passend zum Monat).
- Verteilung über die Tage: je ein Drittel `fleisch` (Fleisch & Fisch), `vegi`, `vegan`.
  Regel: Tagesnummer = Anzahl Tage seit 1.1.1970 (UTC), Rest bei Division durch 3:
  0 → fleisch + vegi, 1 → vegi + vegan, 2 → vegan + fleisch.
- Sprache: Deutsch (Schweizer Begriffe wie Rahm, Poulet, Peperoni).
- Mengen für 2 Portionen, `qty` als Zahl (die App rechnet beim Ändern der Portionen um).
- Die `id` ist ein kurzer, eindeutiger Name aus Kleinbuchstaben und Bindestrichen.
- Keine Rezepte doppeln: vorher die vorhandenen Titel anschauen.
- Rezepte mit `"pinned": true` sind Gianis vorab gemerkte Lieblingsrezepte. Nicht ändern und nicht löschen.

## 7. Dateiformat

### Feed: `content/feed/JJJJ-MM-TT.json`

```json
{
  "date": "2026-12-21",
  "posts": [
    {
      "id": "2026-12-21-taylor-1",
      "section": "taylor",
      "type": "Interview",
      "lang": "en",
      "title": "Titel des Beitrags",
      "teaser": "Ein bis zwei Sätze, die neugierig machen.",
      "readingMinutes": 4,
      "blocks": [
        { "type": "p", "text": "Absatz. **fett**, *kursiv* und [Links](https://...) sind möglich." },
        { "type": "youtube", "id": "M2lX9XESvDE", "caption": "Bildunterschrift", "start": 0 },
        { "type": "h", "text": "Zwischentitel" },
        { "type": "quote", "text": "Zitat", "by": "Wer es gesagt hat" },
        { "type": "list", "items": ["Punkt 1", "Punkt 2"], "ordered": false },
        { "type": "facts", "items": [{ "label": "Album", "value": "evermore" }] },
        { "type": "callout", "text": "**Insider:** Kasten mit Hintergrundfarbe" },
        { "type": "tiktok", "id": "1234567890123456789", "title": "Titel", "author": "@fanpage" },
        { "type": "instagram", "url": "https://www.instagram.com/p/XXXX/", "title": "Titel", "author": "@fanpage" },
        { "type": "image", "src": "https://upload.wikimedia.org/...", "alt": "Beschreibung", "caption": "…", "credit": "Foto: Name, CC BY-SA 4.0" },
        { "type": "gallery", "caption": "Bildunterschrift für die ganze Galerie (optional)", "images": [
          { "src": "https://upload.wikimedia.org/...", "alt": "Beschreibung", "caption": "…", "credit": "Foto: Name, CC BY 2.0" },
          { "src": "https://upload.wikimedia.org/...", "alt": "Beschreibung", "credit": "Foto: Name, CC0" }
        ] },
        { "type": "youtube", "id": "XXXXXXXXXXX", "short": true, "caption": "YouTube Short (Hochformat)" },
        { "type": "youtube", "id": "XXXXXXXXXXX", "start": 95, "end": 210, "caption": "Nur die beste Stelle" }
      ],
      "sources": [
        { "title": "Name der Quelle – Titel des Artikels", "url": "https://..." }
      ]
    }
  ]
}
```

Ein Beitrag ist ein «One-Pager»: ca. 300–700 Wörter, gegliedert mit Zwischentiteln,
gut lesbar auf dem Handy. Das erste Bild oder Video im Beitrag erscheint auch als Vorschau im Feed. Ein Bild weit oben macht die Karte im Feed schöner.

### Rezept (ein Eintrag in `content/recipes/recipes.json`)

```json
{
  "id": "kuerbis-risotto-salbei",
  "title": "Kürbis-Risotto mit Salbeibutter",
  "diet": "vegi",
  "time": "40 Min.",
  "difficulty": "einfach",
  "servings": 2,
  "season": "Winter",
  "featured": "2026-12-21",
  "intro": "Ein bis zwei Sätze, die Lust machen.",
  "ingredients": [ { "qty": 160, "unit": "g", "item": "Risottoreis" }, { "qty": null, "unit": "", "item": "Salz, Pfeffer" } ],
  "steps": [ "Schritt 1", "Schritt 2" ],
  "tip": "optional",
  "why": "optional: warum es gut tut"
}
```
