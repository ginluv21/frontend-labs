const factSource = 'https://uselessfacts.jsph.pl/api/v2/facts/random?language=en'
const factUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function parseRandomFact(data) {
  if (typeof data?.id !== 'string' || typeof data.text !== 'string') return null
  const text = data.text.trim()
  if (!/^[a-f0-9]{32}$/.test(data.id) || !text || text.length > 2000) return null
  return { sourceId: data.id, text }
}

export function factVerdict(data) {
  if (data?.verdict === 'useful' || data?.verdict === 'useless') return data.verdict
  return null
}

function factReply(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

function pendingFact(db, visitor) {
  return db.prepare('SELECT id, text, verdict FROM fact_cards WHERE visitor_id = ? AND verdict IS NULL').bind(visitor).first()
}

async function factSnapshot(db, visitor) {
  const { results } = await db.prepare(
    "SELECT id, text, verdict FROM fact_cards WHERE visitor_id = ? AND (verdict = 'useful' OR id = (SELECT id FROM fact_cards WHERE visitor_id = ? ORDER BY rowid DESC LIMIT 1)) ORDER BY rowid DESC",
  ).bind(visitor, visitor).all()
  return { current: results[0] ?? null, bank: results.filter(card => card.verdict === 'useful') }
}

async function fetchFact(fetcher) {
  try {
    const response = await fetcher(factSource, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(7000) })
    return response.ok ? parseRandomFact(await response.json()) : null
  } catch {
    return null
  }
}

async function issueFact(db, visitor, fetcher) {
  if (await pendingFact(db, visitor)) return factReply(await factSnapshot(db, visitor))
  const fact = await fetchFact(fetcher)
  if (!fact) return factReply({ error: 'Источник фактов не ответил. Попробуй выдать факт ещё раз.' }, 502)
  const result = await db.prepare(
    'INSERT INTO fact_cards (id, visitor_id, source_id, text) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id',
  ).bind(crypto.randomUUID(), visitor, fact.sourceId, fact.text).first()
  return factReply(await factSnapshot(db, visitor), result ? 201 : 200)
}

async function rateFact(db, visitor, id, request) {
  const verdict = factVerdict(await request.json().catch(() => null))
  if (!verdict) return factReply({ error: 'Выбери один из двух вердиктов.' }, 400)
  const updated = await db.prepare(
    'UPDATE fact_cards SET verdict = ? WHERE id = ? AND visitor_id = ? AND verdict IS NULL RETURNING id',
  ).bind(verdict, id, visitor).first()
  if (updated) return factReply(await factSnapshot(db, visitor))
  const card = await db.prepare('SELECT id FROM fact_cards WHERE id = ? AND visitor_id = ?').bind(id, visitor).first()
  return card
    ? factReply({ error: 'У карточки уже есть вердикт.' }, 409)
    : factReply({ error: 'Карточка не найдена.' }, 404)
}

export async function handleFactLab(request, env, fetcher = fetch) {
  const url = new URL(request.url)
  const origin = request.headers.get('Origin')
  if (origin && origin !== url.origin) return factReply({ error: 'Запрос с другого сайта отклонён.' }, 403)
  const visitor = request.headers.get('X-Fact-Visitor')
  if (!visitor || !factUuid.test(visitor)) return factReply({ error: 'Не удалось определить банк этого браузера.' }, 400)
  if (!env.DB) return factReply({ error: 'База НИИ временно недоступна.' }, 503)

  const id = url.pathname.slice('/api/fact-lab/'.length)
  try {
    if (url.pathname === '/api/fact-lab') {
      if (request.method === 'GET') return factReply(await factSnapshot(env.DB, visitor))
      if (request.method === 'POST') return await issueFact(env.DB, visitor, fetcher)
    } else if (factUuid.test(id) && request.method === 'PATCH') {
      return await rateFact(env.DB, visitor, id, request)
    } else if (!factUuid.test(id)) {
      return factReply({ error: 'Карточка не найдена.' }, 404)
    }
    return factReply({ error: 'Метод не поддерживается.' }, 405)
  } catch {
    return factReply({ error: 'Не удалось обработать карточку. Попробуй ещё раз.' }, 500)
  }
}
