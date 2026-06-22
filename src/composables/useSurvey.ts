import { ref, computed, watch } from 'vue'
import { severityColor } from '@icfx3/utils/colors'
import { fetchIconSuggestions, resolveNodeIcons } from './useIcon'
import defaultData from '@data/original.json'
import type {
  SurveyNode, SurveySection, SurveyData,
  Answer, Screen, ResultView, Dir9, QuestionVariant,
} from '../types'

const ANSWER_DELAY = 470   // ms highlight before advancing
const SKIP_DELAY   = 320
const LS_KEY = 'icfx3_survey_state'

// ── Persistence ────────────────────────────────────────────────────────────

function saveState() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({
      savedAt: new Date().toISOString(),
      variant:  variant.value,
      sections: sections.value,
      queue:    queue.value,
      answers:  answers.value,
      idx:      idx.value,
      screen:   screen.value,
    }))
  } catch (_) {}
}

function loadSaved(expectedVariant?: string): boolean {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return false
    const saved = JSON.parse(raw)
    if (!saved.sections?.length) return false
    // Don't restore if the saved state belongs to a different variant
    if (expectedVariant !== undefined && saved.variant !== expectedVariant) return false
    variant.value  = saved.variant ?? ''
    sections.value = saved.sections
    queue.value    = saved.queue
    answers.value  = saved.answers
    idx.value      = saved.idx
    screen.value   = saved.screen ?? 'q'
    // Rebuild sectionIdxOf from restored queue
    sectionIdxOf.clear()
    saved.sections.forEach((sec: SurveySection, si: number) => {
      for (const q of sec.children ?? []) sectionIdxOf.set(q.id, si)
    })
    saved.queue.forEach((node: SurveyNode) => {
      if (!sectionIdxOf.has(node.id)) sectionIdxOf.set(node.id, 0)
    })
    return true
  } catch (_) { return false }
}

function clearSavedState() {
  localStorage.removeItem(LS_KEY)
}

// ── State ──────────────────────────────────────────────────────────────────

const screen        = ref<Screen>('intro')
const variant       = ref<string>('')
const sections      = ref<SurveySection[]>([])
const queue         = ref<SurveyNode[]>([])
const idx           = ref(0)
const answers       = ref<Record<string, Answer>>({})
const selecting     = ref<{ id: string; val: number } | null>(null)
const dir9          = ref<Dir9>(null)
const resultView    = ref<ResultView>('chart')
const resultSection = ref(0)   // index into sections[]
const detailNode    = ref<{ name: string; sub?: string; label: string; color: string } | null>(null)

/** Maps question/icf node id → its parent section index */
const sectionIdxOf  = new Map<string, number>()

// ── Helpers ────────────────────────────────────────────────────────────────

function icfChapter(node: SurveyNode): string {
  return node.icfCode?.[0] ?? ''
}

function answerColor(node: SurveyNode, selectedIdx: number): string {
  if (selectedIdx < 0) return 'var(--color-skip)'
  const count = node.options?.length ?? 5
  return severityColor(selectedIdx, count)
}

function answerLabel(node: SurveyNode, selectedIdx: number): string {
  if (selectedIdx < 0) return 'Keine Angabe'
  return node.options?.[selectedIdx] ?? (selectedIdx === 0 ? 'Kein Problem' : 'Problem vorhanden')
}

/** Ensure options is always a string array; fill yesno fallback when server sends none */
function normalizeNode(node: SurveyNode): SurveyNode {
  const raw = Array.isArray(node.options) ? node.options : []
  return {
    ...node,
    options: raw.length >= 2 ? raw : ['Keine Probleme', 'Problem vorhanden'],
    children: node.children?.map(normalizeNode),
  }
}

/** Flatten section.children (questions) into the initial queue */
function buildQueue(sects: SurveySection[]): SurveyNode[] {
  sectionIdxOf.clear()
  const result: SurveyNode[] = []
  sects.forEach((sec, si) => {
    for (const q of sec.children ?? []) {
      if (q.type === 'question' || q.type === 'subquestion') {
        sectionIdxOf.set(q.id, si)
        result.push(q)
      }
    }
  })
  return result
}

/** Whether an answer is "auffällig" (triggers drilling into children) */
function isAuffaellig(node: SurveyNode, selectedIdx: number): boolean {
  if (selectedIdx < 0) return false  // skip never drills
  return selectedIdx !== (node.defaultIdx ?? 0)
}

// ── Load ───────────────────────────────────────────────────────────────────

async function loadQuestionnaire(nameOrUrl?: string): Promise<void> {
  // Restore from localStorage; pass expected variant so mismatches are rejected
  if (loadSaved(nameOrUrl ?? '')) {
    watchAutoSave()
    return
  }

  let data: SurveyData
  const base = import.meta.env.VITE_UPLOAD_SERVER ?? ''

  if (nameOrUrl) {
    const url = nameOrUrl.startsWith('http')
      ? nameOrUrl
      : `${base}/php/get_variant.php?name=${encodeURIComponent(nameOrUrl)}`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Fragebogen nicht gefunden (HTTP ${res.status})`)
    data = await res.json()
  } else {
    try {
      const res = await fetch(`${base}/php/get_original.php`)
      if (!res.ok) throw new Error()
      data = await res.json()
    } catch {
      // ponytail: bundled JSON as offline fallback
      data = defaultData as unknown as SurveyData
    }
  }

  const variantData = Object.values(data.variants)[0]
  const rawNodes = (variantData.nodes as SurveyNode[]).map(n => normalizeNode(n) as SurveySection)
  await fetchIconSuggestions(rawNodes)
  sections.value   = rawNodes.map(s => resolveNodeIcons(s as any) as SurveySection)
  queue.value      = buildQueue(sections.value)
  answers.value    = {}
  idx.value        = 0
  variant.value    = nameOrUrl ?? ''
  screen.value     = 'intro'
  dir9.value       = null
  detailNode.value = null
  watchAutoSave()
}

let _watcherActive = false
function watchAutoSave() {
  if (_watcherActive) return
  _watcherActive = true
  watch([answers, idx, screen], saveState, { deep: true })
}

// ── Actions ────────────────────────────────────────────────────────────────

function start() {
  screen.value = 'q'
}

function answer(nodeId: string, selectedIdx: number) {
  if (selecting.value) return  // debounce rapid taps
  const node = queue.value[idx.value]
  if (!node || node.id !== nodeId) return

  selecting.value = { id: nodeId, val: selectedIdx }
  answers.value[nodeId] = {
    selectedIdx,
    label: answerLabel(node, selectedIdx),
    color: answerColor(node, selectedIdx),
  }

  setTimeout(() => {
    selecting.value = null
    dir9.value = null

    if (isAuffaellig(node, selectedIdx) && node.children?.length) {
      const kids = node.children.filter(
        c => c.type === 'icf' || c.type === 'subquestion'
      )
      if (kids.length) {
        kids.forEach(k => sectionIdxOf.set(k.id, sectionIdxOf.get(nodeId) ?? 0))
        queue.value.splice(idx.value + 1, 0, ...kids)
      }
    }

    idx.value++
    if (idx.value >= queue.value.length) screen.value = 'done'
  }, ANSWER_DELAY)
}

function skip(nodeId: string) {
  if (selecting.value) return
  const node = queue.value[idx.value]
  if (!node || node.id !== nodeId) return

  selecting.value = { id: nodeId, val: -1 }
  answers.value[nodeId] = {
    selectedIdx: -1,
    label: 'Keine Angabe',
    color: 'var(--color-skip)',
    skipped: true,
  }

  setTimeout(() => {
    selecting.value = null
    dir9.value = null
    idx.value++
    if (idx.value >= queue.value.length) screen.value = 'done'
  }, SKIP_DELAY)
}

function back() {
  if (selecting.value) return

  // 9-stufig in Schritt 2 → zurück zu Schritt 1
  if (dir9.value !== null) {
    dir9.value = null
    return
  }

  if (idx.value === 0) return

  idx.value--
  const prev = queue.value[idx.value]
  delete answers.value[prev.id]

  // If we backed into an ICF item that was spliced in, idx is already correct;
  // the item stays in queue (user might re-answer the parent question).
}

function updateAnswer(nodeId: string, selectedIdx: number) {
  function find(nodes: SurveyNode[]): SurveyNode | null {
    for (const n of nodes) {
      if (n.id === nodeId) return n
      const f = find(n.children ?? [])
      if (f) return f
    }
    return null
  }
  const node = find(sections.value as SurveyNode[])
  if (!node) return
  if (selectedIdx < 0) {
    answers.value[nodeId] = { selectedIdx: -1, label: 'Keine Angabe', color: 'var(--color-skip)', skipped: true }
  } else {
    answers.value[nodeId] = {
      selectedIdx,
      label: answerLabel(node, selectedIdx),
      color: answerColor(node, selectedIdx),
    }
  }
}

function restart() {
  clearSavedState()
  queue.value      = buildQueue(sections.value)
  answers.value    = {}
  idx.value        = 0
  dir9.value       = null
  detailNode.value = null
  screen.value     = 'intro'
}

// ── Computed ───────────────────────────────────────────────────────────────

const currentNode = computed(() => queue.value[idx.value] ?? null)

const currentSectionIdx = computed(
  () => sectionIdxOf.get(currentNode.value?.id ?? '') ?? 0
)

const currentSection = computed(() => sections.value[currentSectionIdx.value] ?? null)

const progress = computed(() => {
  const total = queue.value.length
  const done  = Object.keys(answers.value).length
  return { done, total }
})

/** Sections with selectedIdx filled from answers — for SunburstMini / IcfxSunburstV2 */
function annotateNode(node: SurveyNode): SurveyNode {
  const ans = answers.value[node.id]
  return {
    ...node,
    // skipped → null so sunburst shows gray, not a bogus color for index -1
    selectedIdx: ans ? (ans.skipped ? null : ans.selectedIdx) : null,
    children: node.children?.map(annotateNode),
  }
}

const sectionsAnnotated = computed(() => sections.value.map(s => annotateNode(s)))

const questionVariant = computed((): QuestionVariant => {
  const node = currentNode.value
  if (!node) return 'custom'
  if (node.questionType === 'yesno') return 'yesno'
  const chapter = icfChapter(node)
  if (chapter === 'e' && (node.options?.length ?? 0) === 9) return 'scale9'
  if ((node.options?.length ?? 0) === 5) return 'scale5'
  if ((node.options?.length ?? 0) <= 2) return 'yesno'  // ponytail: server sometimes sends single+0 options
  return 'custom'
})

export function useSurvey() {
  return {
    // state
    screen,
    variant,
    sections,
    queue,
    idx,
    answers,
    selecting,
    dir9,
    resultView,
    resultSection,
    detailNode,
    // computed
    currentNode,
    currentSection,
    currentSectionIdx,
    sectionsAnnotated,
    progress,
    questionVariant,
    // actions
    loadQuestionnaire,
    start,
    answer,
    skip,
    back,
    restart,
    updateAnswer,
    clearSavedState,
  }
}
