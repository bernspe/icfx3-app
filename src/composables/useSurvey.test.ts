import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useSurvey } from './useSurvey'
import type { SurveyNode, SurveySection } from '../types'

// ── Fixtures ─────────────────────────────────────────────────────────────
// q1 has two ICF children (drills in when answered "auffällig").
// q2 is a plain yes/no question with no children.

const SCALE5 = ['Keine Probleme', 'Wenige Probleme', 'Einige Probleme', 'Starke Probleme', 'Sehr starke Probleme']

function makeSections(): SurveySection[] {
  const childA: SurveyNode = {
    id: 'q1-c1', type: 'icf', label: 'Kind A', icfCode: 'd410',
    options: SCALE5, defaultIdx: 0,
  }
  const childB: SurveyNode = {
    id: 'q1-c2', type: 'icf', label: 'Kind B', icfCode: 'd420',
    options: SCALE5, defaultIdx: 0,
  }
  const q1: SurveyNode = {
    id: 'q1', type: 'question', label: 'Frage 1',
    options: SCALE5, defaultIdx: 0,
    children: [childA, childB],
  }
  const q2: SurveyNode = {
    id: 'q2', type: 'question', label: 'Frage 2',
    options: ['Keine Probleme', 'Problem vorhanden'], defaultIdx: 0,
  }
  return [{ id: 'sec1', type: 'section', label: 'Sektion 1', children: [q1, q2] }]
}

const survey = useSurvey()

function resetSurvey() {
  const sections = makeSections()
  survey.sections.value   = sections
  survey.queue.value      = [sections[0].children[0], sections[0].children[1]] // q1, q2
  survey.answers.value    = {}
  survey.idx.value        = 0
  survey.dir9.value       = null
  survey.selecting.value  = null
  survey.screen.value     = 'q'
}

// answer()/skip() delay their state change by ANSWER_DELAY/SKIP_DELAY ms via
// setTimeout; use fake timers and flush them instead of real waits.
beforeEach(() => {
  vi.useFakeTimers()
  resetSurvey()
})

function answerAndAdvance(nodeId: string, idx: number) {
  survey.answer(nodeId, idx)
  vi.runAllTimers()
}

function skipAndAdvance(nodeId: string) {
  survey.skip(nodeId)
  vi.runAllTimers()
}

describe('einfache Navigation (flache Fragen ohne Kinder)', () => {
  it('back() bei der ersten Frage tut nichts', () => {
    survey.back()
    expect(survey.idx.value).toBe(0)
    expect(survey.screen.value).toBe('q')
  })

  it('answer() rückt zur nächsten Frage vor', () => {
    answerAndAdvance('q1', 0)
    expect(survey.idx.value).toBe(1)
    expect(survey.currentNode.value?.id).toBe('q2')
  })

  it('back() bewahrt die zuvor gegebene Antwort (Regressionstest)', () => {
    // q1 unauffällig beantwortet, dann zu q2 vorgerückt
    answerAndAdvance('q1', 0)
    expect(survey.answers.value['q1']).toBeDefined()

    // ein Schritt zurück zu q1
    survey.back()
    expect(survey.idx.value).toBe(0)
    expect(survey.currentNode.value?.id).toBe('q1')

    // Bug war: back() löschte answers.value['q1'] -> Antwort "verschwand"
    expect(survey.answers.value['q1']).toBeDefined()
    expect(survey.answers.value['q1'].selectedIdx).toBe(0)
    expect(survey.answers.value['q1'].label).toBe(SCALE5[0])
  })

  it('erneutes Beantworten nach back() überschreibt die alte Antwort', () => {
    answerAndAdvance('q1', 0)
    survey.back()
    answerAndAdvance('q1', 3)

    expect(survey.answers.value['q1'].selectedIdx).toBe(3)
    expect(survey.answers.value['q1'].label).toBe(SCALE5[3])
  })

  it('skip() markiert die Antwort als übersprungen, back() bewahrt das', () => {
    skipAndAdvance('q1')
    survey.back()

    expect(survey.answers.value['q1'].skipped).toBe(true)
    expect(survey.answers.value['q1'].selectedIdx).toBe(-1)
  })
})

describe('Hierarchie: Unterfragen / ICF-Items', () => {
  it('auffällige Antwort schiebt die ICF-Kinder in die Queue ein', () => {
    answerAndAdvance('q1', 3) // != defaultIdx(0) => auffällig
    expect(survey.queue.value.map(n => n.id)).toEqual(['q1', 'q1-c1', 'q1-c2', 'q2'])
    expect(survey.currentNode.value?.id).toBe('q1-c1')
  })

  it('unauffällige (default) Antwort überspringt die Kinder', () => {
    answerAndAdvance('q1', 0) // === defaultIdx => unauffällig
    expect(survey.queue.value.map(n => n.id)).toEqual(['q1', 'q2'])
    expect(survey.currentNode.value?.id).toBe('q2')
  })

  it('back() aus dem ersten Kind zeigt die Elternfrage weiterhin als beantwortet', () => {
    answerAndAdvance('q1', 3)
    expect(survey.currentNode.value?.id).toBe('q1-c1')

    survey.back()
    expect(survey.currentNode.value?.id).toBe('q1')
    // Regressionsfall: Elternantwort darf nicht verschwinden, sonst zeigt der
    // Screen den Default statt der zuvor gewählten (auffälligen) Antwort.
    expect(survey.answers.value['q1']).toBeDefined()
    expect(survey.answers.value['q1'].selectedIdx).toBe(3)
    // Kinder bleiben eingeschoben (Elternfrage könnte erneut auffällig beantwortet werden)
    expect(survey.queue.value.map(n => n.id)).toEqual(['q1', 'q1-c1', 'q1-c2', 'q2'])
  })

  it('back() durch die ganze Kinderkette bewahrt jede zuvor gegebene Antwort', () => {
    answerAndAdvance('q1', 3)
    answerAndAdvance('q1-c1', 2)
    answerAndAdvance('q1-c2', 1)
    expect(survey.currentNode.value?.id).toBe('q2')

    survey.back() // zurück zu q1-c2
    expect(survey.currentNode.value?.id).toBe('q1-c2')
    expect(survey.answers.value['q1-c2'].selectedIdx).toBe(1)
    expect(survey.answers.value['q1-c1'].selectedIdx).toBe(2)
    expect(survey.answers.value['q1'].selectedIdx).toBe(3)

    survey.back() // zurück zu q1-c1
    expect(survey.currentNode.value?.id).toBe('q1-c1')
    expect(survey.answers.value['q1-c1'].selectedIdx).toBe(2)
    expect(survey.answers.value['q1'].selectedIdx).toBe(3)

    survey.back() // zurück zur Elternfrage q1
    expect(survey.currentNode.value?.id).toBe('q1')
    expect(survey.answers.value['q1'].selectedIdx).toBe(3)
  })

  it('erneutes Beantworten eines Kindes nach back() überschreibt dessen alte Antwort', () => {
    answerAndAdvance('q1', 3)
    answerAndAdvance('q1-c1', 2)
    survey.back() // zurück zu q1-c1
    answerAndAdvance('q1-c1', 4)

    expect(survey.answers.value['q1-c1'].selectedIdx).toBe(4)
  })

  it('erneutes auffälliges Beantworten der Elternfrage nach back() dupliziert die Kinder nicht', () => {
    answerAndAdvance('q1', 3)
    survey.back() // zurück zu q1, Kinder bleiben in der Queue
    answerAndAdvance('q1', 2) // wieder auffällig

    expect(survey.queue.value.map(n => n.id)).toEqual(['q1', 'q1-c1', 'q1-c2', 'q2'])
  })
})

describe('9-stufige Fragen (dir9 Zwischenschritt)', () => {
  it('back() im zweiten Schritt (dir9 gesetzt) geht nur einen Zwischenschritt zurück', () => {
    survey.dir9.value = 'hinder'
    survey.back()
    expect(survey.dir9.value).toBeNull()
    expect(survey.idx.value).toBe(0) // keine Frage gewechselt
  })

  it('back() nach dir9-Reset geht zur vorherigen Frage und bewahrt deren Antwort', () => {
    answerAndAdvance('q1', 0)
    survey.dir9.value = 'support' // z.B. beim Editieren von q2 gesetzt
    survey.back()
    expect(survey.dir9.value).toBeNull()
    expect(survey.idx.value).toBe(1) // dir9-Schritt hat idx nicht verändert

    survey.back()
    expect(survey.currentNode.value?.id).toBe('q1')
    expect(survey.answers.value['q1'].selectedIdx).toBe(0)
  })
})

describe('Grenzfälle', () => {
  it('back() während selecting (Debounce-Fenster) tut nichts', () => {
    survey.answer('q1', 0) // Timer läuft noch, selecting ist gesetzt
    survey.back()
    expect(survey.idx.value).toBe(0)
    expect(survey.selecting.value).not.toBeNull()
    vi.runAllTimers()
  })
})
