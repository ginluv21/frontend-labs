import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { createSavedApp } from '../server/nest/dist/app.js'

async function start(file, failWrites = false) {
  const app = await createSavedApp({ file, failWrites })
  try {
    await app.listen(0, '127.0.0.1')
    const url = await app.getUrl()
    return {
      close: () => app.close(),
      async request(method = 'GET', path = '', body) {
        const response = await fetch(url + '/api/saved' + path, {
          method,
          headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
        })
        return { status: response.status, body: await response.json() }
      },
    }
  } catch (error) {
    await app.close()
    throw error
  }
}

test('NestJS читает SQLite, сохраняет изменения и возвращает 400 и 500', async () => {
  await mkdir('.data', { recursive: true })
  const dir = await mkdtemp('.data/lab9-test-')
  const file = join(dir, 'saved.sqlite')
  let api
  try {
    api = await start(file)
    assert.deepEqual(await api.request(), { status: 200, body: [] })

    const created = await api.request('POST', '', { source: 'owl', text: 'Начни с примера.' })
    assert.equal(created.status, 201)
    const path = '/' + created.body.id
    assert.deepEqual(await api.request('GET', path), { status: 200, body: created.body })
    assert.deepEqual((await api.request()).body, [created.body])

    const replaced = await api.request('PUT', path, { text: 'Запиши решение целиком.' })
    assert.equal(replaced.status, 200)
    assert.deepEqual((await api.request('GET', path)).body, { ...created.body, text: 'Запиши решение целиком.' })

    const updated = await api.request('PATCH', path, { text: 'Проверь крайний случай.' })
    assert.equal(updated.status, 200)
    assert.deepEqual((await api.request('GET', path)).body, { ...created.body, text: 'Проверь крайний случай.' })
    assert.deepEqual(await api.request('PATCH', path, {}), updated)
    assert.deepEqual((await api.request('GET', path)).body, updated.body)

    const invalid = await api.request('PUT', path, {})
    assert.equal(invalid.status, 400)
    assert.match(invalid.body.message, /непустой строкой/)
    assert.equal((await api.request('PATCH', path, { source: 'kanye' })).status, 400)
    assert.equal((await api.request('GET', '/missing')).status, 404)
    assert.deepEqual((await api.request('GET', path)).body, updated.body)

    await api.close()
    api = undefined
    api = await start(file, true)
    assert.deepEqual((await api.request('GET', path)).body, updated.body)
    const failed = await api.request('PATCH', path, { text: 'Эта правка не сохранится.' })
    assert.equal(failed.status, 500)
    assert.equal(failed.body.message, 'Не удалось обновить текст совета из-за внутренней ошибки.')
    assert.equal(failed.body.stack, undefined)
    assert.doesNotMatch(JSON.stringify(failed.body), /SQLite|saved\.sqlite|сбой слоя записи/)
    assert.deepEqual((await api.request('GET', path)).body, updated.body)
  } finally {
    if (api) await api.close()
    await rm(dir, { recursive: true, force: true })
  }
})
