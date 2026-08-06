export interface SurveyNode {
  id: string
  type: 'section' | 'question' | 'icf' | 'subquestion' | 'branch'
  label: string
  question?: string
  questionType?: 'yesno' | 'single' | 'e-screen'
  options?: string[]
  defaultIdx?: number
  answerOrder?: string
  icon?: string
  icfCode?: string
  subheading?: string
  reference?: string
  helpText?: string
  children?: SurveyNode[]
  selectedIdx?: number | null  // filled by annotateNode for sunburst rendering
}

export interface SurveySection extends SurveyNode {
  type: 'section'
  children: SurveyNode[]
}

export interface SurveyData {
  exportedAt: string
  variants: Record<string, { id: string; label: string; nodes: SurveyNode[] }>
}

export interface Answer {
  selectedIdx: number  // -1 = skipped
  label: string
  color: string
  skipped?: boolean
}

export type Screen = 'intro' | 'q' | 'done'
export type ResultView = 'chart' | 'list'
export type Dir9 = 'support' | 'hinder' | null

/** Which answer component to render */
export type QuestionVariant = 'yesno' | 'scale5' | 'scale9' | 'e-screen' | 'custom'
