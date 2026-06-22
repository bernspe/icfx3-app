# Alltagsradar

Patientenseitige Befragungs-App für ICF-basierte Teilhabe- und Behinderungserfassung. Entwickelt für den Einsatz zuhause auf dem Smartphone — barrierefrei, offline-fähig, mehrsprachig vorbereitet.

## Was es tut

Alltagsradar führt Nutzer:innen durch einen adaptiven Fragebogen nach ICF-Systematik (Internationale Klassifikation der Funktionsfähigkeit). Unauffällige Antworten überspringen Unterfragen automatisch; auffällige Antworten öffnen vertiefende ICF-Items. Am Ende gibt es ein interaktives Sunburst-Diagramm und eine Listenansicht der Ergebnisse, in der einzelne Antworten nachträglich geändert werden können.

## Tech-Stack

- **Vue 3** (Composition API) + **TypeScript** + **Vite 8**
- **Tailwind CSS v4**
- Sunburst-Visualisierung aus [`~/Vue/icfx3`](../icfx3) (`IcfxSunburstV2`, `SunburstMini`)
- Fragebogen-Daten aus [`~/Vue/qbuilder3`](../qbuilder3)

## Entwicklung

```bash
npm install
npm run dev      # Vite Dev-Server auf http://localhost:5173
npm run build    # vue-tsc + Vite Build nach dist/
npm run preview  # Build-Vorschau
```

## Umgebungsvariablen (`.env`)

| Variable | Bedeutung |
|---|---|
| `VITE_UPLOAD_SERVER` | Basis-URL des qbuilder-Servers (z. B. `https://qbuilder.renecol.org`) |
| `VITE_IMAGESERVER` | Basis-URL für ICF-Piktogramme |

## Fragebogen-Varianten

Ohne URL-Parameter wird der Standard-Fragebogen geladen (erst vom Server, bei Fehler aus dem gebündelten `original.json`). Eine spezifische Variante lädt man per:

```
https://alltagsradar.renecol.org?name=<variante>
```

Der Sitzungsstand wird im `localStorage` gespeichert und beim nächsten Öffnen wiederhergestellt — sofern die Variante übereinstimmt.

## Dev-Shortcuts

```
?test=result     # Alle Fragen mit Mock-Antworten befüllen → direkt zum Ergebnis-Screen
```

## Barrierefreiheit

- Atkinson Hyperlegible als Schrift (optimiert für Sehbeeinträchtigte)
- Tap-Flächen ≥ 56 px (Screening-Fragen ≥ 66 px)
- Vorlesen-Funktion via Web Speech API (`de-DE`)
- „Möchte ich nicht beantworten" auf jeder Frage
- Sunburst immer mit Listenansicht als Textalternative

## Lizenz

Privat / nicht öffentlich lizenziert.
