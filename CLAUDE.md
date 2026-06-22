# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Was dieses Projekt ist

**Alltagsradar** (Repo: `icfx3-app`) ist eine barriereearme, patientenseitige **Befragungs-App** (Smartphone, zu Hause) für ICF-basierte Behinderungs- und Teilhabeerfassung. Zielgruppe: ältere Menschen, Sehbeeinträchtigte, kognitive Einschränkungen → einfache Sprache, große Tap-Flächen, Vorlese-Funktion.

Die vollständige UI/UX-Spezifikation liegt in [`docs/design/README.md`](docs/design/README.md) — dort sind Screens, Interaktionen, State-Modell, Design-Tokens und Barrierefreiheits-Anforderungen definiert. **Vor jeder Implementierung lesen.**

## Abhängige Repos (Sibling-Verzeichnisse)

| Verzeichnis | Rolle |
|-------------|-------|
| `~/Vue/icfx3` | Liefert **`IcfxSunburstV2.vue`** und **`SunburstMini.vue`** — nur diese zwei Komponenten werden hier verwendet |
| `~/Vue/qbuilder3` | Liefert Fragebogen-Daten (`data/original.json`) und Icon-Konventionen (`docs/ICONS_QUESTIONS_ICF.md`) |

## Commands

```bash
npm run dev      # Vite dev server
npm run build    # vue-tsc + Vite build
npm run preview
```

## Coding-Stil

- Vue 3 Composition API, TypeScript
- Max ~200 Zeilen pro Komponente
- `ponytail`-Prinzip: kürzeste funktionierende Lösung

## Datenmodell (`original.json`, 3 Ebenen)

```
section          – Kapitel ("Individuelle Behinderung" / "Umweltfaktoren")
└── question     – Screeningfrage (questionType: "yesno" | Skala)
    └── icf      – Unterfrage / ICF-Item (questionType: "single")
```

Relevante Felder: `label`, `question`, `options[]`, `defaultIdx`, `answerOrder`, `icon`, `icfCode`, `subheading`, `reference`, `children[]`.

**Antwortskalen nach ICF-Kapitel:**
- Kapitel **b, d, s**: 5-stufig — Keine → Wenige → Einige → Starke → Sehr starke Probleme
- Kapitel **e**: 9-stufig bipolar — in zwei Schritten (Richtung → Stärke), s. Spec

**Screening-Logik:** Antwort == `defaultIdx` (unauffällig) → Unterfragen überspringen; sonst Unterfragen in die Queue einschieben.

## Bekannte Datenqualitätsprobleme (Server)

Der Produktionsserver (`qbuilder.renecol.org`) liefert manchmal fehlerhafte Daten. `normalizeNode()` in `useSurvey.ts` bereinigt diese beim Laden:

- `options: 0` (Integer statt Array) → wird zu `['Keine Probleme', 'Problem vorhanden']`
- `options: ['x']` (nur 1 Element) → wird ebenfalls durch Fallback ersetzt (mind. 2 nötig)
- `question: ""` (leerer String) → `QuestionScreen` zeigt stattdessen `node.label`

**`answerOrder`-Falle:** `defaultIdx` ist nicht immer 0. Bei `["Ja", "Nein"]` mit `defaultIdx: 1` ist "Nein" die gute Antwort — `badIdx` muss als Gegenteil von `goodIdx` berechnet werden, nicht als `length - 1`.

## State-Modell (eine Sitzung)

```ts
screen:        'intro' | 'q' | 'done'
variant:       string             // Name der geladenen Fragebogenvariante (für localStorage)
queue:         IcfNode[]          // dynamisch; Unterfragen per splice eingefügt
idx:           number
answers:       { [nodeId]: { label, color, skipped? } }
selecting:     { id, val } | null // 470ms Glow vor Auto-Vorlauf
dir9:          'support' | 'hinder' | null  // Richtung für 9-stufige Fragen
resultView:    'chart' | 'list'
resultSection: number             // Index in sections[]
detailNode:    { name, sub, label, color } | null
```

**localStorage:** Sitzungsstand wird unter `icfx3_survey_state` gespeichert inkl. `variant`-Name. Beim Wiederherstellen wird geprüft ob `variant` mit dem aktuellen `?name=`-Parameter übereinstimmt — bei Abweichung wird frisch geladen.

## Answer-Komponenten

Alle Answer-Komponenten (`AnswerYesNo`, `AnswerScale5`, `AnswerScale9`, `AnswerCustomScale`) müssen in `QuestionScreen` mit `:key="currentNode.id"` versehen werden, damit Vue sie bei jedem Fragewechsel neu erstellt. Ohne `:key` werden `const`-Werte aus `<script setup>` nicht neu berechnet.

## Ergebnis-Screen

- **Diagramm-Ansicht:** `IcfxSunburstV2` emittiert `select-question` → `ResultChart` propagiert als `edit-node` → `ResultScreen` öffnet `DetailEditCard` unten
- **Listen-Ansicht:** `ResultList` verwaltet Inline-Editing selbst (Stift-Button je Zeile klappt Optionen auf), kein separates Panel
- Hierarchie in der Liste: Themenzeilen (`topic-row`) + eingerückte Kindzeilen (`child-row`) mit linkem Border

## Icon-Auflösung

Feld `icon` im Knoten:
- `icf:d415` → `{VITE_IMAGESERVER}/icf-pics/d415.jpg`
- `{iconset}:{name}` (z. B. `mdi:home`) → Iconify
- `svg:...` → inline SVG
- `https://...` → externe URL

`VITE_IMAGESERVER` = `https://storage.googleapis.com/icfx_imageserver/icfx-image-server`

## Sunburst-Komponenten (aus `~/Vue/icfx3`)

- **`SunburstMini.vue`** — 42px-Fortschrittsring in der Status-Leiste
- **`IcfxSunburstV2.vue`** — Ergebnis-Diagramm; emittiert `select-question` (IcfNode) und `select-section` (idx); hat internes `SunburstDetailPanel` mit ✏-Button der `edit-question` emittiert

Severity-Farben (kontinuierliche Skala in `~/Vue/icfx3/src/utils/colors.ts`):
`#22c55e` (keine) → `#eab308` (einige) → `#ef4444` (sehr starke), unanswered `#e2e2e2`

## Design-Tokens (Kurzreferenz)

**Oberfläche:** Hintergrund `#e9e6df` · Karte `#fbfaf7` · Text `#2b2724` · Akzent `#e0875f`  
**Tap-Ziele:** ≥ 56 px (Screening ≥ 66 px) · Radius Buttons 14–16 px · Pills 22 px  
**Schrift:** Atkinson Hyperlegible (Google Fonts) — Fallback `Verdana, system-ui, sans-serif`  
Frage 24px/700 · Antwort 18–19px · Status/Sublabel 13–14px

## Barrierefreiheit (Kernanforderung)

- Vorlesen-Button auf jedem Screen: Web Speech API, `de-DE`, `rate 0.95`
- Verzicht-Option „Möchte ich nicht beantworten" auf jeder Frage
- Sunburst immer mit Text-Pendant (Listen-Ansicht)
- Farbe nie allein bedeutungstragend (immer + Text + Reihenfolge)

## Fragebogen laden

```ts
// Dev: direkt aus qbuilder3
import data from '~/Vue/qbuilder3/data/original.json'

// Prod / per URL-Parameter ?name=X:
fetch('https://qbuilder.renecol.org/php/get_variant.php?name=X')
```

## Dev-Test-Shortcuts

`?test=result` in der URL lädt `DevTestResult.vue` — füllt alle Queue-Antworten mit Mock-Daten und springt direkt zum Ergebnis-Screen, ohne den Fragebogen durchzuklicken.
