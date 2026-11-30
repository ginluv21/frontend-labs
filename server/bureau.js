const excuses = [
  'Запрос перенесли на вчера. Со вчера пока не связались.',
  'Ответственный сотрудник вышел за рамки полномочий. Рамки уже вернулись.',
  'Дело передали в соседнее окно. Соседнее окно передали в другое здание.',
  'Согласование пройдено. Осталось согласовать само согласование.',
  'Решение находится под сукном. Сукно сегодня на выезде.',
  'Срок исполнения продлён на время, необходимое для определения нового срока.',
]

const dispatches = [
  'Аксолотль способен восстанавливать утраченные конечности.',
  'Аксолотль обычно сохраняет наружные жабры и во взрослом возрасте.',
  'В природе аксолотли сохранились в системе каналов Сочимилько в Мехико.',
  'У аксолотля нет подвижных век.',
]

function bureauReply(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

function nextNote(notes, current) {
  const options = notes.filter(note => note !== current)
  return options[Math.floor(Math.random() * options.length)]
}

async function bureauText(request) {
  let text = ''
  try {
    const value = await request.json()
    if (typeof value?.text === 'string') text = value.text.trim()
  } catch {
    return null
  }
  return text.length >= 12 && text.length <= 1200 ? text : null
}

function bureauCase(record) {
  return {
    id: record.id, text: record.text, decision: record.decision, submittedAt: record.submitted_at,
    appeal: record.appeal, appealReply: record.appeal_reply,
  }
}

export async function handleBureau(request, env) {
  const { pathname, origin, searchParams } = new URL(request.url)
  const method = request.method
  const requestOrigin = request.headers.get('Origin')
  if (requestOrigin && requestOrigin !== origin) {
    return bureauReply({ error: 'Запрос с другого сайта отклонён.' }, 403)
  }

  if (method === 'GET' && pathname === '/api/bureau/excuse') {
    return bureauReply({ text: nextNote(excuses, searchParams.get('previous')) })
  }
  if (method === 'GET' && pathname === '/api/bureau/dispatch') {
    return bureauReply({ text: nextNote(dispatches, searchParams.get('previous')) })
  }

  const match = pathname.match(/^\/api\/bureau\/complaints(?:\/([0-9a-f-]{36}))?$/)
  if (!match) return bureauReply({ error: 'Такого окна в бюро нет.' }, 404)
  const id = match[1]
  if (!env.DB) return bureauReply({ error: 'Реестр дел временно недоступен.' }, 503)

  try {
    if (method === 'POST' && !id) {
      const text = await bureauText(request)
      if (text === null) return bureauReply({ error: 'Напиши от 12 до 1200 символов.' }, 400)
      const decision = 'Жалоба зарегистрирована. Уклонение от ответственности подтверждено. Материалы переданы сове для объяснений.'
      const record = await env.DB.prepare(
        'INSERT INTO bureau_complaints (id, text, decision, submitted_at) VALUES (?, ?, ?, ?) RETURNING *',
      ).bind(crypto.randomUUID(), text, decision, new Date().toISOString()).first()
      return bureauReply(bureauCase(record), 201)
    }

    if (!id || !['GET', 'PATCH'].includes(method)) return bureauReply({ error: 'Метод не поддерживается.' }, 405)
    const caseQuery = env.DB.prepare('SELECT * FROM bureau_complaints WHERE id = ?').bind(id)
    if (method === 'GET') {
      const record = await caseQuery.first()
      return record ? bureauReply(bureauCase(record)) : bureauReply({ error: 'Дело не найдено.' }, 404)
    }

    const text = await bureauText(request)
    if (text === null) return bureauReply({ error: 'Напиши от 12 до 1200 символов.' }, 400)
    const reply = 'Апелляция принята совой. Первоначальное заключение приложено к делу и сохраняет силу.'
    const record = await env.DB.prepare(
      'UPDATE bureau_complaints SET appeal = ?, appeal_reply = ? WHERE id = ? AND appeal IS NULL RETURNING *',
    ).bind(text, reply, id).first()
    if (record) return bureauReply(bureauCase(record))
    if (await caseQuery.first()) return bureauReply({ error: 'Апелляция по этому делу уже подана.' }, 409)
    return bureauReply({ error: 'Дело не найдено.' }, 404)
  } catch {
    return bureauReply({ error: 'Не удалось обработать запрос в реестре дел.' }, 500)
  }
}
