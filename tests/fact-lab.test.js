import assert from 'node:assert/strict'
import test from 'node:test'
import { factVerdict, handleFactLab, parseRandomFact } from '../server/fact-lab.js'
import { openLocalDatabase } from '../server/local-db.js'

const sample = { id: '0'.repeat(32), text: 'A useful fact to test.' }

test('validates the source response and trims the fact', () => {
  assert.deepEqual(parseRandomFact({ ...sample, text: '  Text  ' }), { sourceId: sample.id, text: 'Text' })
  for (const invalid of [null, {}, { ...sample, id: 'broken' }, { ...sample, text: ' ' }, { ...sample, text: 'a'.repeat(2001) }]) {
    assert.equal(parseRandomFact(invalid), null)
  }
})

test('accepts exactly the two fact verdicts', () => {
  assert.equal(factVerdict({ verdict: 'useful' }), 'useful')
  assert.equal(factVerdict({ verdict: 'useless' }), 'useless')
  for (const invalid of [undefined, {}, { verdict: 'pending' }, { verdict: true }]) assert.equal(factVerdict(invalid), null)
})

function setup(t) {
  const DB = openLocalDatabase(':memory:')
  t.after(() => DB.close())
  const visitor = crypto.randomUUID()
  const fetcher = async () => Response.json(sample)
  const request = (method = 'GET', path = '', body, options = {}) => handleFactLab(
    new Request('http://localhost/api/fact-lab' + path, {
      method,
      headers: { 'X-Fact-Visitor': options.visitor ?? visitor },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    { DB },
    options.fetcher ?? fetcher,
  )
  return { request }
}

test('issues one pending card, persists both verdicts and isolates each bank', async t => {
  const { request } = setup(t)
  assert.deepEqual(await (await request()).json(), { current: null, bank: [] })
  const [one, two] = await Promise.all([request('POST'), request('POST')])
  assert.deepEqual([one.status, two.status].sort(), [200, 201])
  const { current } = await one.json()
  assert.deepEqual((await two.json()).current, current)
  assert.equal(current.text, sample.text)
  const wrongOwner = { visitor: crypto.randomUUID() }
  assert.equal((await request('PATCH', '/' + current.id, { verdict: 'useful' }, wrongOwner)).status, 404)
  const vote = await request('PATCH', '/' + current.id, { verdict: 'useful' })
  assert.equal(vote.status, 200)
  assert.deepEqual((await vote.json()).bank, [{ ...current, verdict: 'useful' }])
  assert.equal((await request('PATCH', '/' + current.id, { verdict: 'useless' })).status, 409)

  const { current: next } = await (await request('POST')).json()
  assert.notEqual(next.id, current.id)
  assert.equal((await request('PATCH', '/' + next.id, { verdict: 'pending' })).status, 400)
  assert.equal((await request('PATCH', '/' + next.id, { verdict: 'useless' })).status, 200)
  const restored = await (await request()).json()
  assert.equal(restored.current.verdict, 'useless')
  assert.deepEqual(restored.bank.map(card => card.id), [current.id])
  assert.deepEqual(await (await request('GET', '', undefined, wrongOwner)).json(), { current: null, bank: [] })
})

test('provider failure does not issue a card', async t => {
  const { request } = setup(t)
  const fetcher = async () => { throw new Error('Offline') }
  assert.equal((await request('POST', '', undefined, { fetcher })).status, 502)
  assert.deepEqual(await (await request()).json(), { current: null, bank: [] })
})
