import type { Verdict } from '@/api/factLab'

export function factCardStatus(verdict: Verdict | null) {
  if (verdict === 'useful') return { label: 'В банке', canVote: false }
  if (verdict === 'useless') return { label: 'Забраковано', canVote: false }
  return { label: 'На экспертизе', canVote: true }
}
