import type { AdviceSource, SavedAdvice } from '../../contracts/saved-advice'

export type { AdviceSource, NewAdvice, SavedAdvice, SavedAdviceText } from '../../contracts/saved-advice'

export type SourceFilter = AdviceSource | 'all'

export interface Advice {
  id: string
  text: string
}

export type AdviceTextProps = Omit<SavedAdvice, 'id'>

export type AdviceState =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'empty' }
  | { status: 'success'; data: Advice[] }

export type AdviceResultData = {
  id: AdviceSource
  title: string
  method: string
} & AdviceState

export const sourceNames: Record<AdviceSource, string> = {
  owl: 'Сова',
  kanye: 'Канье',
}
