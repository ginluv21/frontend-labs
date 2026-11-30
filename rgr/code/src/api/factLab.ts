import { http } from '@/api/client'

export type Verdict = 'useful' | 'useless'
export type FactCard = { id: string; text: string; verdict: Verdict | null }
export type FactLabSnapshot = { current: FactCard | null; bank: FactCard[] }

const path = '/api/fact-lab'
const visitorKey = 'fact-lab-visitor'
const visitorIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
let visitorId: string | undefined

function visitorHeaders() {
  if (!visitorId) {
    try {
      const stored = localStorage.getItem(visitorKey)
      if (stored && visitorIdPattern.test(stored)) visitorId = stored
    } catch {}
    if (!visitorId) {
      visitorId = crypto.randomUUID()
      try { localStorage.setItem(visitorKey, visitorId) } catch {}
    }
  }
  return { 'X-Fact-Visitor': visitorId }
}

export async function readFactLab(signal?: AbortSignal) {
  const { data } = await http.get<FactLabSnapshot>(path, { headers: visitorHeaders(), signal })
  return data
}

export async function printFact() {
  const { data } = await http.post<FactLabSnapshot>(path, undefined, { headers: visitorHeaders() })
  return data
}

export async function voteFact({ id, verdict }: { id: string; verdict: Verdict }) {
  const { data } = await http.patch<FactLabSnapshot>(path + '/' + encodeURIComponent(id), { verdict }, { headers: visitorHeaders() })
  return data
}
