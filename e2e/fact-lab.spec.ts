import { expect, test } from '@playwright/test'
import type { FactCard } from '../src/api/factLab'

test('opens the secret lab, evaluates both facts and restores the useful card after reload', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/api/owl', route => route.fulfill({ json: { advice: 'Не спеши.' } }))
  await page.route('https://api.kanye.rest/**', route => route.fulfill({ json: { quote: 'Believe in yourself.' } }))
  let current: FactCard | null = null
  const bank: FactCard[] = []
  const facts = ['An octopus has three hearts.', 'A group of crows is called a murder.']
  const visitors: string[] = []
  let next = 0
  await page.route('**/api/fact-lab**', async route => {
    const request = route.request()
    const method = request.method()
    visitors.push(request.headers()['x-fact-visitor'] ?? '')
    if (method === 'POST') {
      const index = next++
      current = { id: String(index), text: facts[index]!, verdict: null }
    } else if (method === 'PATCH' && current) {
      current = { ...current, verdict: request.postDataJSON().verdict }
      if (current.verdict === 'useful') bank.push(current)
    }
    await route.fulfill({ status: method === 'POST' ? 201 : 200, json: { current, bank } })
  })

  await page.goto('/')
  await page.getByRole('button', { name: 'Приоткрыть уголок обоев' }).click()
  const owl = page.getByRole('button', { name: 'Сова под обоями' })
  await owl.click()
  await owl.click()
  await expect(page).not.toHaveURL(/fact-lab/)
  await owl.click()
  await expect(page).toHaveURL(/fact-lab$/)
  const ticket = page.getByRole('article', { name: 'Карточка факта' })
  const list = page.getByRole('list', { name: 'Сохранённые факты' })
  await page.getByRole('button', { name: 'Выдать факт', exact: true }).click()
  await expect(ticket).toContainText('На экспертизе')
  await page.getByRole('button', { name: 'Подозрительно полезно' }).click()
  await expect(ticket).toContainText('В банке')
  await expect(list.getByRole('listitem')).toHaveText(facts[0]!)
  await page.getByRole('button', { name: 'Выдать следующий факт' }).click()
  await page.getByRole('button', { name: 'Бесполезно', exact: true }).click()
  await expect(ticket).toContainText('Забраковано')
  await page.reload()
  await expect(ticket).toContainText(facts[1]!)
  await expect(list.getByRole('listitem')).toHaveText(facts[0]!)
  expect(visitors[0]).toMatch(/^[a-f0-9-]{36}$/)
  expect(new Set(visitors).size).toBe(1)
})

test('shows a provider error and lets the visitor retry', async ({ page }) => {
  let attempts = 0
  await page.route('**/api/fact-lab', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { current: null, bank: [] } })
    if (++attempts === 1) return route.fulfill({ status: 502, json: { error: 'Источник фактов не ответил.' } })
    return route.fulfill({ status: 201, json: { current: { id: '1', text: 'Retry worked.', verdict: null }, bank: [] } })
  })
  await page.goto('/fact-lab')
  const issue = page.getByRole('button', { name: 'Выдать факт', exact: true })
  await issue.click()
  await expect(page.getByRole('alert')).toHaveText('Источник фактов не ответил.')
  await issue.click()
  await expect(page.getByRole('article', { name: 'Карточка факта' })).toContainText('Retry worked.')
})
