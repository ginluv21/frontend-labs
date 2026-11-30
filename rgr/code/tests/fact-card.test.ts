import { factCardStatus } from '@/utils/factCard'

test('a printed card can be evaluated', () => {
  expect(factCardStatus(null)).toEqual({ label: 'На экспертизе', canVote: true })
})

test('the displayed verdict matches the bank or rejection and closes voting', () => {
  expect(factCardStatus('useful')).toEqual({ label: 'В банке', canVote: false })
  expect(factCardStatus('useless')).toEqual({ label: 'Забраковано', canVote: false })
})
