import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { getSavedAdvice, patchSavedAdvice, replaceSavedAdvice, saveAdvice } from '@/api/saved'
import { isAdviceSource } from '@/api/validation'
import { Button } from '@/shared/Button'
import { sourceNames } from '@/types/advice'
import type { AdviceSource } from '@/types/advice'

function refreshAdvice(client: QueryClient, id: string) {
  return Promise.all([
    client.invalidateQueries({ queryKey: ['saved'] }),
    client.invalidateQueries({ queryKey: ['saved-advice', id] }),
  ])
}

function RequestError({ error }: { error: Error }) {
  const status = isAxiosError(error) ? error.response?.status : undefined
  return <p role="alert">{status && <strong>HTTP {status}. </strong>}{error.message}</p>
}

export function CreateSavedAdvice({ onOpen }: { onOpen: (id: string) => void }) {
  const [source, setSource] = useState<AdviceSource>('owl')
  const [text, setText] = useState('')
  const client = useQueryClient()
  const create = useMutation({
    mutationFn: saveAdvice,
    onSuccess: async advice => {
      await refreshAdvice(client, advice.id)
      setText('')
      onOpen(advice.id)
    },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!create.isPending) create.mutate({ source, text })
  }

  return (
    <form className="advice-form saved-lab-form" onSubmit={submit}>
      <h2>Добавить совет</h2>
      <div className="source-filter">
        <label htmlFor="new-advice-source">Источник</label>
        <select id="new-advice-source" value={source} disabled={create.isPending} onChange={event => {
          const value = event.target.value
          if (isAdviceSource(value)) setSource(value)
        }}>
          <option value="owl">Сова</option>
          <option value="kanye">Канье</option>
        </select>
      </div>
      <label htmlFor="new-advice-text">Текст нового совета</label>
      <textarea id="new-advice-text" value={text} disabled={create.isPending} onChange={event => setText(event.target.value)} />
      <Button type="submit" disabled={create.isPending}>Создать (POST)</Button>
      {create.isError && <RequestError error={create.error} />}
    </form>
  )
}

export function EditSavedAdvice({ id, onClose }: { id: string; onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [draft, setDraft] = useState<string | null>(null)
  const client = useQueryClient()
  const item = useQuery({ queryKey: ['saved-advice', id], queryFn: ({ signal }) => getSavedAdvice(id, signal) })
  const edit = useMutation({
    mutationFn: ({ method, text }: { method: 'PUT' | 'PATCH'; text: string }) => {
      if (method === 'PUT') return replaceSavedAdvice(id, { text })
      return patchSavedAdvice(id, text === item.data?.text ? {} : { text })
    },
    onSuccess: async () => {
      await refreshAdvice(client, id)
      setDraft(null)
    },
  })

  useEffect(() => {
    heading.current?.focus()
  }, [id])

  function submit(method: 'PUT' | 'PATCH') {
    if (item.data && !edit.isPending) edit.mutate({ method, text: draft ?? item.data.text })
  }

  return (
    <section className="saved-lab-detail" aria-labelledby="saved-detail-title">
      <div className="saved-lab-heading">
        <h2 id="saved-detail-title" tabIndex={-1} ref={heading}>Совет из базы</h2>
        <Button onClick={onClose}>Закрыть</Button>
      </div>
      {item.isPending && <p role="status">Загружаю совет...</p>}
      {item.isError && <><RequestError error={item.error} /><Button onClick={() => void item.refetch()}>Повторить GET</Button></>}
      {item.data && (
        <>
          <p className="saved-lab-source">Источник: {sourceNames[item.data.source]} · GET</p>
          <blockquote>{item.data.text}</blockquote>
          <form className="advice-form saved-lab-form" onSubmit={event => {
            event.preventDefault()
            submit('PUT')
          }}>
            <label htmlFor="saved-advice-text">Текст совета</label>
            <textarea id="saved-advice-text" value={draft ?? item.data.text} disabled={edit.isPending} onChange={event => setDraft(event.target.value)} />
            <div className="saved-lab-actions">
              <Button type="submit" disabled={edit.isPending}>Заменить (PUT)</Button>
              <Button disabled={edit.isPending} onClick={() => submit('PATCH')}>Обновить (PATCH)</Button>
            </div>
            {edit.isError && <RequestError error={edit.error} />}
            {edit.isSuccess && !item.isError && <p role="status">Совет сохранён. Выше показан результат GET.</p>}
          </form>
        </>
      )}
    </section>
  )
}
