import assert from 'node:assert/strict'
import test from 'node:test'
import { handleBureau } from '../server/bureau.js'
import { openLocalDatabase } from '../server/local-db.js'

function query(path, method = 'GET', text) {
  return new Request('http://localhost/api/bureau/' + path, {
    method, headers: { 'Content-Type': 'application/json' },
    body: text === undefined ? undefined : JSON.stringify({ text }),
  })
}

test('the note endpoints return an original note and avoid repeats', async () => {
  for (const path of ['excuse', 'dispatch']) {
    const first = await handleBureau(query(path), {})
    assert.equal(first.status, 200)
    const { text } = await first.json()
    assert.ok(text.length > 20)
    const second = await handleBureau(query(path + '?previous=' + encodeURIComponent(text)), {})
    assert.notEqual((await second.json()).text, text)
  }
})

test('complaints are persisted, readable and can be appealed once', async () => {
  const db = openLocalDatabase(':memory:')
  try {
    const env = { DB: db }
    assert.equal((await handleBureau(query('complaints', 'POST', 'Мало'), env)).status, 400)
    const response = await handleBureau(query('complaints', 'POST', 'Бюро перенесло ответ на вчера.'), env)
    assert.equal(response.status, 201)
    const record = await response.json()
    const path = 'complaints/' + record.id
    assert.deepEqual(await (await handleBureau(query(path), env)).json(), record)
    const results = await Promise.all([
      handleBureau(query(path, 'PATCH', 'Просьба пересмотреть заключение.'), env),
      handleBureau(query(path, 'PATCH', 'Прошу приложить дополнение.'), env),
    ])
    assert.deepEqual(results.map(r => r.status).sort(), [200, 409])
    const updated = await (await handleBureau(query(path), env)).json()
    assert.equal(updated.id, record.id)
    assert.equal(updated.decision, record.decision)
    assert.match(updated.appealReply, /Апелляция принята/)
  } finally {
    db.close()
  }
})
