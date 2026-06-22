# Handoff: Barrierearme Patienten-Befragungs-App (Behinderung & Teilhabe)

## Overview
Eine patientenseitige Befragungs-App, die Behinderungen und Umweltfaktoren erfasst.
Die Befragung ist **zweistufig**: kurze **Screeningfragen** filtern, und nur bei
auffälliger Antwort werden detaillierte **Unterfragen (ICF-Items)** freigeschaltet.
Es gibt zwei Kapitel — *Individuelle Behinderung* und *Umweltfaktoren* — und am Ende
je ein **Sunburst-Diagramm** als Ergebnis. Zielgerät: **Smartphone (zu Hause)**.
Primäres Qualitätsziel: **Barrierearmut** (Sehbeeinträchtigung, Kognition/einfache
Sprache, ältere Menschen, Motorik, Vorlesen).

## About the Design Files
Die Dateien in diesem Paket sind **Design-Referenzen, erstellt in HTML** — Prototypen,
die Aussehen und Verhalten zeigen, **kein produktiver Code zum 1:1-Kopieren**.
Aufgabe ist, diese Designs in der **bestehenden Codebase** nachzubauen. Der Kontext
ist eine **Vue-3-Umgebung** (siehe `qbuilder3` und `icfx3`): Fragebogen-Daten liegen
als verschachteltes JSON vor (`qbuilder3/data/original.json`), und die Sunburst-
Komponenten existieren bereits als Vue-Komponenten (`icfx3/src/components/IcfxSunburstV2.vue`
und `SunburstMini.vue`). Diese sollen **wiederverwendet** und nicht aus dem Prototyp
nachgebaut werden — der Prototyp zeichnet den Sunburst nur als vereinfachten Platzhalter.

Die `.dc.html`-Dateien sind ein streamendes HTML-Prototyp-Format. Sie laufen offline,
wenn `support.js` (mitgeliefert) im selben Ordner liegt. Im Browser öffnen zum Ansehen;
als Vorlage lesen, nicht übernehmen.

## Fidelity
Gemischt — bewusst:

- **`Befragung Prototyp.dc.html` — hi-fi im Verhalten + barrierearme Stil-Richtung.**
  Interaktionsmodell, Flow, Antwortmechanik, Hierarchie-Darstellung, Schrift- und
  Farb-Richtung sind final gedacht. Die *finale Markengrafik* ist offen — Layout,
  Abstände, Typo, Tap-Größen und Farb-Semantik bitte übernehmen; ggf. an ein
  bestehendes Design-System anpassen.
- **`Befragung Wireframes.dc.html` — lo-fi.** Übersichts-/Konzept-Board mit
  Varianten (Flow, Frage-Screen-Layouts, Antwortskalen, Ergebnis). Dient als
  Landkarte der Entwurfsentscheidungen; die Skizzen-Schrift ist Absicht (Entwurfs-
  signal) und gehört **nicht** ins Produkt.

---

## Datenmodell (aus `qbuilder3/data/original.json`)
Verschachtelte Knoten, 3 Ebenen:

- `section` — Kapitel (`label`: „Individuelle Behinderung" / „Umweltfaktoren").
- `question` — **Screeningfrage** (`questionType: "yesno"` oder Skala). Felder:
  `label` (Thema), `question` (Fragetext), `options[]`, `defaultIdx`, `reference`
  (z. B. „WHODAS"), `icon`, `children[]`.
- `icf` — **Unterfrage / ICF-Item** (`questionType: "single"`). Felder: `label`,
  `icfCode` (z. B. `d415`), `subheading` (ICF-Beschreibung), `question`,
  `options[]`, `defaultIdx`, `icon` (`icf:<code>` → Bild unter
  `{VITE_IMAGESERVER}/icf-pics/<code>.jpg`).

**Antwortskalen nach ICF-Kapitel:**
- Kapitel **b, d, s** (Körper/Aktivität): **5-stufig** —
  `Keine Probleme · Wenige Probleme · Einige Probleme · Starke Probleme · Sehr starke Probleme oder gar nicht möglich`.
- Kapitel **e** (Umweltfaktoren): **9-stufig bipolar** —
  von „behindert mich maximal" über „neutral" bis „unterstützt mich maximal".

**Screening-Logik:** Antwort „Keine Probleme / Nein" → Thema überspringen.
Auffällige Antwort („Ja") → Unterfragen dieses Themas einschieben, dann nächstes Thema. 
Diese Logik ist auch im Datenmodell implementiert: Antwortoption == defaultIdx (z. B. „keine Probleme" bei einer 5-stufigen Frage) — das Thema wird nur übersprungen, wenn die Antwort tatsächlich unauffällig (== defaultIdx) ist.

---

## Screens / Views

### 1. Intro / Willkommen
- **Zweck:** Begrüßung, Erwartung setzen, Start.
- **Layout (im Telefonrahmen, vertikal):** großer Illustrations-Platzhalter (Höhe 230px,
  gestrichelter Rahmen, diagonales Streifenmuster), darunter Titel (28px/700), kurzer
  Erklärtext (18px), unten ein großer Start-Button.
- **Komponenten:**
  - Start-Button: volle Breite, `min-height:66px`, `border:3px solid #2b2724`,
    `border-radius:18px`, `background:#e0875f` (Akzent), Text 23px/700,
    `box-shadow:0 4px 0 rgba(0,0,0,.18)`. Copy: „Los geht's →".

### 2. Frage-Screen (Screening / Unterfrage)
Eine Frage pro Bildschirm. Drei Ausprägungen je nach Knotentyp.

- **Status-Leiste (oben, immer):**
  - Zurück-Knopf (rund, 38px, `‹`) — sichtbar wenn zurückgehbar.
  - **Mini-Sunburst (Fortschritt):** 42px Kreis. Außenring = Severity-Farben der
    bereits beantworteten Knoten (grau = offen); Mitte = Fortschrittsbogen in
    Akzentfarbe. (Im Produkt durch `SunburstMini.vue`==100px ersetzen) Für jede Section gibt es einen
    eigenen Mini-Sunburst. Klicken auf diesen Ring, springt zur Ergebnis-Ansicht, mit Fokus auf die aktuelle Section.
  - Kapitel-/Themen-Text (14px/700) + Fortschritt („N von M beantwortet", 13px).
  - **Vorlesen-Button** (Pill, `▶ Vorlesen`) → Web Speech API, `lang="de-DE"`,
    liest Frage + alle Antwortoptionen (inkl. Verzicht-Option).
- **Illustration:** Höhe 172px, gestrichelter Rahmen, Streifenmuster, Label
  (Strichzeichnung / Piktogramm). Bekommt bewusst viel Platz (~⅓). Die Icon-Logik ist aus dem qbuilder Projekt zu übernehmen. Icons sind in den Daten bereits bezeichnet. siehe /Users/peterbernstein/Vue/qbuilder3/docs/ICONS_QUESTIONS_ICF.md
- **Frage:** Sublabel (14px, z. B. „Unterfrage · Stehen"), Fragetext **24px/700**,
  `line-height:1.25`, `text-wrap:pretty`.
- **Antworten:** große gestapelte Buttons, je `min-height:60px` (Screening 66px),
  `border:2px solid #2b2724`, `border-radius:15px`, links farbiger Punkt (18px) +
  Label (18–19px). Vorbelegte Standardantwort (`defaultIdx`) ist dick umrandet
  (`border-width:3px`, `background:#f3ede0`, Glow `0 0 0 4px rgba(224,135,95,.4)`).
  - Antwortoptionen lassen sich aus den Parametern options, questionType, defaultIdx und answerOrder erschliessen. Typisch (aber nicht ausschliesslich) sind folgende Antwortformate:
    - **Screening (yes/no):** zwei Buttons — „Ja, das fällt mir schwer" (roter Punkt
      `#ef4444`), „Nein, kein Problem" (grüner Punkt `#22c55e`), wenn "answerOrder"=="schlecht-gut". Wenn "answerOrder"== "gut-schlecht", dann
     „Ja, kein Problem" (grüner Punkt `#22c55e`), „Nein, das fällt mir schwer" (roter Punkt
      `#ef4444`)
    - **5-stufig (Unterfrage b/d/s):** 5 Buttons mit Severity-Punkten (s. Tokens)
    - **9-stufig (Unterfrage Kapitel e) — ZWEI SCHRITTE:**
      - **Schritt 1 — Richtung:** Label „Schritt 1 von 2 · In welche Richtung wirkt es?"
        + 3 Buttons: „Es unterstützt mich" (`#16a34a`), „Weder noch" (`#cbb8a0`),
        „Es behindert mich" (`#ef4444`). „Weder noch" beantwortet direkt.
      - **Schritt 2 — Stärke:** Die gewählte Richtung bleibt als markierter
        **Krümel-Button** oben stehen (3px Rahmen, leichte Tönung, rechts „ändern ✎",
        antippbar → zurück zu Schritt 1). Darunter, **eingerückt und mit farbiger
        vertikaler Verbindungslinie** in der Richtungsfarbe (`border-left:4px solid
        <dirColor>`, `padding-left:18px`): Überschrift „Wie stark …? · Schritt 2 von 2"
        + 4 Stärke-Buttons.
- **Verzicht (dezent):** unter den Antworten ein **unterstrichener Text-Link**
  „Möchte ich nicht beantworten" (`#8a847a`, 16px, kein Rahmen, zentriert). Auf
  Screening, 5-stufig und 9-stufig-Schritt-1. Zählt zum Fortschritt.

### 3. Ergebnis-Screen
Zwei umschaltbare Ansichten (Segmented-Control „◍ Diagramm" / „☰ Liste").

- **Diagramm (vollflächig, anklickbar):**
  - Kapitel-Umschalter (Pills): „Individuelle Behinderung" / „Umwelt".
  - **Sunburst**, zwei Ringe: innen = Themen (Screening), außen = Detailfragen.
    Segmentfarbe = Severity-Farbe der Antwort; übersprungen = grau. Klick auf ein
    Segment → Mitte zeigt Name + Antwort (+ Farbpunkt), darunter **Detailkarte**
    (Farbpunkt, Thema, Name, „Antwort: …", Vorlesen-Knopf `▶`).
    *Im Produkt: durch `IcfxSunburstV2.vue` ersetzen — die Klick-/Detail-Logik
    existiert dort bereits (Center-Hole + zugängliche Liste).*
  - Mitte ohne Auswahl: Kapitelname + „N Antworten" + Hinweis „Tippen Sie ein Feld an".
- **Liste (Hierarchie):** pro Kapitel eine Überschrift; je Thema eine Zeile (fett,
  Farbpunkt, rechts Screening-Antwort), darunter die **eingerückten Unterfragen**
  (linke Verbindungslinie `border-left:3px solid #ded7c8`, `margin-left:19px`),
  je mit Farbpunkt, Name und Antwort-Label. Voll bedienbar ohne Diagramm
  (barrierearmes Pendant zum Sunburst — entspricht der zugänglichen Liste in
  `IcfxSunburstV2.vue`).
- **Aktion unten:** „Nochmal starten" (Sekundär-Button, weiß, 2.5px Rahmen).

---

## Interactions & Behavior
- **Antippen = antworten + weiter.** Antwort wird ~470 ms markiert (Glow), dann
  Auto-Vorlauf zur nächsten Frage. Verzicht („Keine Angabe") ~320 ms.
- **Screening-Verzweigung:** „Ja" schiebt die Unterfragen des Themas direkt hinter
  die aktuelle Position in die Frage-Queue; „Nein"/Verzicht überspringt.
- **9-stufig zweistufig:** Richtung wählen → Stärke wählen. „ändern ✎" oder Zurück
  führt zu Schritt 1 zurück. Orientierung über fixe Frage oben, Schritt-Zähler,
  Krümel-Chip und farbige Verschachtelung.
- **Vorlesen:** `window.speechSynthesis`, `de-DE`, `rate 0.95`; liest Fragetext +
  Optionen + „Oder: Möchte ich nicht beantworten."; Detailkarte hat eigenen Vorleser.
- **Zurück:** im 2-Schritt zuerst Richtung zurücksetzen, sonst eine Frage zurück
  (löscht deren Antwort).
- **Fortschritt:** Mini-Sunburst füllt sich pro beantworteter Frage (inkl. Verzicht).
- **Ergebnis:** Diagramm ⇄ Liste umschaltbar; Kapitel umschaltbar; Diagramm-Segmente
  klickbar mit Detail.

## State Management
Pro Sitzung (im Prototyp ein Komponenten-State; im Produkt Store/Composable):
- `screen`: `'intro' | 'q' | 'done'`
- `queue`: dynamische Liste der zu stellenden Knoten (Screenings; Unterfragen werden
  bei „Ja" per Splice eingefügt)
- `idx`: aktueller Index in `queue`
- `answers`: `{ [nodeId]: { label, color, skipped? } }`
- `selecting`: kurzlebige Markierung `{ id, val }` für die Auto-Vorlauf-Animation
- `dir9`: gewählte Richtung der 9-stufigen Frage (`'support' | 'hinder' | null`)
- `resultView`: `'chart' | 'list'`
- `resultSection`: `'indiv' | 'env'`
- `detailNode`: im Diagramm angetipptes Segment (`{ name, sub, label, color }`)

Datenbeschaffung: Fragebogen aus `original.json` laden (statt der im Prototyp
fest eingebauten kuratierten Teilmenge). ICF-Icons per URL-Schema (s. Datenmodell).

## Design Tokens

**Farben — Oberfläche/Neutral**
- Tinte/Text: `#2b2724` · gedämpft: `#5f584e`, `#6b655d`, `#8a847a`, `#9a938a`
- Seiten-Hintergrund: `#e9e6df` · Fläche/Karten: `#fbfaf7` · weiß: `#ffffff`
- feine Rahmen: `#e3ded5`, `#ece6da` · Verbindungslinie (Liste): `#ded7c8`
- Akzent (warm, freundlich): `#e0875f` · Auswahl-Tönung: `#f3ede0` ·
  Auswahl-Glow: `rgba(224,135,95,.4)` · Richtungs-Chip-Tönung: `#eef1e8`

**Farben — Severity (5-stufig, gut→schlecht)**
`Keine #22c55e` · `Wenige #a3c95f` · `Einige #eab308` · `Starke #e08a3a` ·
`Sehr starke #ef4444`
> Hinweis: die echte Komponente nutzt eine kontinuierliche Skala grün `#22c55e`
> → gelb `#eab308` → rot `#ef4444` (`icfx3/src/utils/colors.ts`), unbeantwortet `#e2e2e2`.

**Farben — 9-stufig bipolar (Umwelt)**
- Richtung: unterstützt `#16a34a` · neutral `#cbb8a0` · behindert `#ef4444`
- Stärke unterstützt: `#b6cf76 · #86c66a · #4fb85a · #16a34a`
- Stärke behindert: `#eab308 · #e08a3a · #e26b4e · #ef4444`
- „Keine Angabe" (übersprungen): `#d8d2c6`

**Typografie**
- App-Schrift: **Atkinson Hyperlegible** (Fallback `Verdana, system-ui, sans-serif`).
  Vom Braille Institute für sehbeeinträchtigte Leser entwickelt — bewusst gewählt
  statt einer dekorativen Schrift.
- Größen: Frage 24/700 · großer Screening-Button 21/700 · Antwort 18–19 ·
  Titel Intro 28/700 · Ergebnis-Titel 26/700 · Sublabel/Status 13–14 · min. ~15–16.
- *Caveat* (Handschrift) nur im Präsentationsrahmen um das Mockup — nicht im Produkt.

**Spacing / Radius / Shadow**
- Tap-Ziele: Antwortzeilen `min-height:60px`, Screening `66px` (Regel: ≥ 56 px).
- Radius: Buttons/Karten 14–16px · Chips/Pills 22px · Telefonrahmen 42px · Listenzeilen 11–13px.
- Schatten: Telefon `0 8px 0 rgba(0,0,0,.1), 0 18px 44px rgba(0,0,0,.16)` ·
  erhabener Button `0 3px 0 / 0 4px 0 rgba(0,0,0,.12–.18)`.
- Standard-Frame-Breite im Mockup: 384px (Smartphone).

## Accessibility (Kernanforderung)
- Hochlesbare Schrift (Atkinson Hyperlegible), große Schriftgrade, hoher Kontrast
  (Tinte `#2b2724` auf `#fbfaf7`).
- Große Tap-Flächen (≥ 56px), eine Frage pro Screen, einfache Sprache.
- **Vorlesen** auf jedem Screen (Web Speech API, `de-DE`).
- **Verzicht-Option** „Möchte ich nicht beantworten" auf jeder Frage (dezent).
- **Sunburst hat ein gleichwertiges Text-Pendant** (Listen-Ansicht / zugängliche
  Liste der echten Komponente) — Diagramm ist nie alleinige Bedienform.
- Farbe nie allein bedeutungstragend: immer mit Text + Reihenfolge.

## Assets
- **Illustrationen:** im Prototyp Platzhalter (gestrichelte Boxen mit Label).
  Im Produkt einfache **Strichzeichnungen / Piktogramme** je Frage.
- **ICF-Icons:** `icf:<code>` → `{VITE_IMAGESERVER}/icf-pics/<code>.jpg`
  (Konvention aus `qbuilder3/docs/ICONS_QUESTIONS_ICF.md`).
- **Schriften:** Atkinson Hyperlegible (Google Fonts).
- **Sunburst:** bestehende Komponenten `IcfxSunburstV2.vue`, `SunburstMini.vue`
  (in `icfx3`).

## Screenshots (`screens/`)
Referenzbilder der wichtigsten Zustände (Atkinson-Hyperlegible-Stand):
- `01-intro.png` — Willkommen
- `02-screening.png` — Screeningfrage (Ja/Nein)
- `03-unterfrage-5-stufig.png` — 5-stufige Unterfrage mit vorbelegter Antwort
- `04-umwelt-9-stufig-schritt1.png` — 9-stufig, Schritt 1 (Richtung)
- `05-umwelt-9-stufig-schritt2-hierarchie.png` — 9-stufig, Schritt 2 (Krümel + eingerückte Stärke, farbige Verbindungslinie)
- `06-ergebnis-diagramm.png` — Ergebnis als Sunburst, Segment angetippt (Detailkarte)
- `07-ergebnis-liste-hierarchie.png` — Ergebnis als Liste (Thema → Unterfragen)

(Das lo-fi Wireframe-Board ist als `Befragung Wireframes.dc.html` enthalten; im Browser öffnen.)

## Files
- `Befragung Prototyp.dc.html` — interaktiver Frage-Flow (Intro → Fragen → Ergebnis).
  Enthält das vollständige Verhalten, die Skalen-Daten und die Ergebnis-Ansichten.
- `Befragung Wireframes.dc.html` — Konzept-/Varianten-Board (lo-fi).
- `support.js` — Laufzeit für die `.dc.html`-Dateien (muss im selben Ordner liegen,
  damit die Prototypen offline im Browser laufen).

**Referenz-Codebase (nicht in diesem Bundle):** `qbuilder3/data/original.json`
(Fragebogen), `icfx3/src/components/IcfxSunburstV2.vue` + `SunburstMini.vue` (Sunburst),
`icfx3/src/utils/colors.ts` (Severity-Farben).
