import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BureauStage } from '@/components/BureauStage'
import { BureauDocument } from '@/components/BureauDocument'
import { MagneticButton } from '@/components/MagneticButton'
import { appealComplaint, fileComplaint, readComplaint } from '@/api/bureau'
import type { BureauCase } from '@/api/bureau'
import type { BureauAction, BureauCharacter } from '@/scenes/bureauStage'

const receiptKey = 'bureau-receipt'

function storedReceipt() {
  try {
    return localStorage.getItem(receiptKey)
  } catch {
    return null
  }
}

export function ComplaintsPage() {
  const [id, setId] = useState(storedReceipt)
  const [text, setText] = useState('')
  const [appeal, setAppeal] = useState('')
  const [character, setCharacter] = useState<BureauCharacter>('axolotl')
  const [action, setAction] = useState<{ kind: BureauAction; count: number }>({ kind: 'idle', count: 0 })
  const receiptHeading = useRef<HTMLHeadingElement>(null)
  const client = useQueryClient()

  function cue(kind: BureauAction, actor: BureauCharacter) {
    setCharacter(actor)
    setAction(previous => ({ kind, count: previous.count + 1 }))
  }

  const record = useQuery({
    queryKey: ['bureau-complaint', id],
    enabled: Boolean(id),
    queryFn: ({ signal }) => readComplaint(id ?? '', signal),
  })

  function showRecord(data: BureauCase) {
    client.setQueryData(['bureau-complaint', data.id], data)
    setId(data.id)
    try { localStorage.setItem(receiptKey, data.id) } catch {}
  }

  const submitComplaint = useMutation({
    mutationFn: fileComplaint,
    onSuccess: data => {
      showRecord(data)
      setText('')
      cue('stamp', 'axolotl')
    },
  })

  const submitAppeal = useMutation({
    mutationFn: ({ caseId, message }: { caseId: string; message: string }) => appealComplaint(caseId, message),
    onSuccess: data => {
      showRecord(data)
      setAppeal('')
      cue('stamp', 'owl')
    },
  })

  function sendComplaint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitComplaint.isPending || submitAppeal.isPending) return
    cue('inspect', 'axolotl')
    submitComplaint.mutate(text)
  }

  function sendAppeal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!id || submitAppeal.isPending || submitComplaint.isPending) return
    cue('inspect', 'owl')
    submitAppeal.mutate({ caseId: id, message: appeal })
  }

  const pending = submitComplaint.isPending || submitAppeal.isPending

  useEffect(() => {
    if (!submitComplaint.isSuccess) return
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => {
      receiptHeading.current?.focus({ preventScroll: true })
      receiptHeading.current?.scrollIntoView({ block: 'start', behavior: quiet ? 'instant' : 'smooth' })
    }, quiet ? 0 : 330)
    return () => window.clearTimeout(timer)
  }, [submitComplaint.isSuccess, submitComplaint.submittedAt])

  return (
    <section className="control-page bureau-width" aria-labelledby="control-title">
      <section className="inspection-counter">
        <header className="inspection-heading">
          <p className="inspection-index">Отдел аксолотля <span>Кабинет 03</span></p>
          <h1 id="control-title">Контроль<br /><em>качества</em></h1>
          <p className="inspection-intro">Аксолотль рассмотрит жалобу на работу бюро и выдаст заключение.</p>
        </header>
        <div className="inspection-window">
          <BureauStage character={character} action={action} onInspect={() => cue('inspect', character)} />
        </div>
        <form className="control-form inspection-form" onSubmit={sendComplaint}>
          <div className="inspection-field-label"><label htmlFor="complaint">Текст жалобы</label><span>Форма КК-03</span></div>
          <textarea id="complaint" value={text} onChange={event => setText(event.target.value)} placeholder="На что жалуетесь?" required minLength={12} maxLength={1200} aria-describedby="complaint-hint" />
          <div className="inspection-submit"><MagneticButton type="submit" className="bureau-solid" disabled={pending}>Подать жалобу <i aria-hidden="true">↗</i></MagneticButton><p id="complaint-hint">От 12 до 1200 символов</p></div>
          {submitComplaint.isPending && <p className="bureau-loader" role="status">Инспектор регистрирует дело<span /></p>}
          {submitComplaint.isError && <p className="bureau-error" role="alert">{submitComplaint.error.message}</p>}
        </form>
      </section>
      {id && record.isPending && <p className="bureau-loader" role="status">Открываем зарегистрированное дело<span /></p>}
      {record.isError && <p className="bureau-error" role="alert">{record.error.message}</p>}
      {record.data && (
        <section className="control-record" aria-labelledby="record-title" aria-live="polite">
          <div className="bureau-desk-title"><p className="bureau-overline bureau-mono">Реестр дел</p><time dateTime={record.data.submittedAt}>{new Date(record.data.submittedAt).toLocaleDateString('ru-RU')}</time><h2 ref={receiptHeading} tabIndex={-1} id="record-title">Дело № {record.data.id.slice(0, 8).toUpperCase()}</h2></div>
          <div className="control-record-grid">
            <BureauDocument label="Заключение аксолотля" text={record.data.decision} stamp={record.data.appeal ? 'ОБЖАЛОВАНО' : 'ПРИНЯТО'}>
              <details><summary>Исходный текст жалобы</summary><p>{record.data.text}</p></details>
            </BureauDocument>
            {record.data.appealReply ? <BureauDocument label="Ответ совы на апелляцию" text={record.data.appealReply} stamp="ПОДШИТО" /> : (
              <form className="control-form" onSubmit={sendAppeal}>
                <label htmlFor="appeal">Апелляция на заключение</label>
                <textarea id="appeal" required minLength={12} maxLength={1200} value={appeal} onChange={event => setAppeal(event.target.value)} />
                <MagneticButton type="submit" className="bureau-outline" disabled={pending}>Передать сове</MagneticButton>
                {submitAppeal.isPending && <p className="bureau-loader" role="status">Апелляция у совы<span /></p>}
                {submitAppeal.isError && <p className="bureau-error" role="alert">{submitAppeal.error.message}</p>}
              </form>
            )}
          </div>
        </section>
      )}
    </section>
  )
}
