export type AdviceSource = 'owl' | 'kanye'

export interface NewAdvice {
  source: AdviceSource
  text: string
}

export interface SavedAdvice extends NewAdvice {
  id: string
}

export interface SavedAdviceText {
  text: string
}
