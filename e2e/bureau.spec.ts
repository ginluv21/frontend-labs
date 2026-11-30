import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/api/owl', route => route.fulfill({ json: { advice: 'Не спеши.' } }))
  await page.route('https://api.kanye.rest/**', route => route.fulfill({ json: { quote: 'Believe in yourself.' } }))
})

test('the owl issues an excuse and the duck changes the scene', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Бюро.*бесполезных.*консультаций/s)
  await page.getByRole('button', { name: 'Получить отмазку' }).click()
  await expect(page.getByText('Справка об отсутствии ответа')).toBeVisible()
  await page.getByRole('button', { name: 'Вызвать утку' }).click()
  await expect(page.locator('.stage-duck .bureau-stage-caption')).toContainText('Утка')
  await expect(page.getByText('Срочная депеша утки')).toBeVisible()
  await expect(page.getByText(/аксолотл[ьи]/i)).toBeVisible()
})

test('quality control opens a case and issues the owl appeal', async ({ page }) => {
  let record = {
    id: '765968d3-437b-4492-af32-3ff23b3f71b5',
    text: 'Заявление передали в соседнее окно.',
    decision: 'Жалоба зарегистрирована.',
    submittedAt: '2026-11-25T00:00:00.000Z',
    appeal: null as string | null,
    appealReply: null as string | null,
  }

  await page.route('**/api/bureau/complaints**', async route => {
    const method = route.request().method()
    if (method === 'POST') {
      record = { ...record, text: route.request().postDataJSON().text }
    } else if (method === 'PATCH') {
      record = { ...record, appeal: route.request().postDataJSON().text, appealReply: 'Апелляция принята совой.' }
    }
    await route.fulfill({ status: method === 'POST' ? 201 : 200, json: record })
  })

  await page.goto('/')
  await page.getByRole('link', { name: 'Жалобы' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Контроль.*качества/s)
  await expect(page.locator('.stage-axolotl .bureau-stage-caption')).toContainText('Аксолотль')
  await page.getByLabel('Текст жалобы').fill(record.text)
  await page.getByRole('button', { name: 'Подать жалобу' }).click()
  await expect(page.getByText('Жалоба зарегистрирована.')).toBeVisible()
  await page.getByLabel('Апелляция на заключение').fill('Прошу пересмотреть решение инспектора.')
  await page.getByRole('button', { name: 'Передать сове' }).click()
  await expect(page.getByText('Апелляция принята совой.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Апелляция принята совой.')).toBeVisible()
  await page.getByRole('link', { name: 'Копилка', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Копилка')
})
