import { http } from '@/api/client'

export type BureauCase = {
  id: string
  text: string
  decision: string
  submittedAt: string
  appeal: string | null
  appealReply: string | null
}

export async function getBureauNote(kind: 'excuse' | 'dispatch', previous?: string) {
  const { data } = await http.get<{ text: string }>(`/api/bureau/${kind}`, { params: { previous } })
  return data.text
}

export async function fileComplaint(text: string) {
  const { data } = await http.post<BureauCase>('/api/bureau/complaints', { text })
  return data
}

export async function readComplaint(id: string, signal?: AbortSignal) {
  const { data } = await http.get<BureauCase>(`/api/bureau/complaints/${encodeURIComponent(id)}`, { signal })
  return data
}

export async function appealComplaint(id: string, text: string) {
  const { data } = await http.patch<BureauCase>(`/api/bureau/complaints/${encodeURIComponent(id)}`, { text })
  return data
}
