import { http } from '@/api/client'
import { readSavedAdvice } from '@/api/validation'
import type { NewAdvice, SavedAdvice, SavedAdviceText } from '@/types/advice'

export async function getSaved({ signal }: { signal: AbortSignal }): Promise<SavedAdvice[]> {
  const { data } = await http.get<unknown>('/api/saved', { signal })
  if (!Array.isArray(data)) throw new Error('Копилка прислала непонятный список.')
  return data.map((item: unknown) => readSavedAdvice(item))
}

export async function saveAdvice(advice: NewAdvice): Promise<SavedAdvice> {
  const { data } = await http.post<unknown>('/api/saved', advice)
  return readSavedAdvice(data)
}

function savedUrl(id: string): string {
  return `/api/saved/${encodeURIComponent(id)}`
}

export async function getSavedAdvice(id: string, signal?: AbortSignal): Promise<SavedAdvice> {
  const { data } = await http.get<unknown>(savedUrl(id), { signal })
  return readSavedAdvice(data)
}

export async function replaceSavedAdvice(id: string, advice: SavedAdviceText): Promise<SavedAdvice> {
  const { data } = await http.put<unknown>(savedUrl(id), advice)
  return readSavedAdvice(data)
}

export async function patchSavedAdvice(id: string, advice: Partial<SavedAdviceText>): Promise<SavedAdvice> {
  const { data } = await http.patch<unknown>(savedUrl(id), advice)
  return readSavedAdvice(data)
}
