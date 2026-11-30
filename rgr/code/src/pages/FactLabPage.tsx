import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Link } from 'react-router-dom'
import { printFact, readFactLab, voteFact } from '@/api/factLab'
import type { FactLabSnapshot, Verdict } from '@/api/factLab'
import { factCardStatus } from '@/utils/factCard'
import './FactLabPage.css'

const labKey = ['fact-lab'] as const

export default function FactLabPage() {
  const client = useQueryClient()
  const lab = useQuery({ queryKey: labKey, queryFn: ({ signal }) => readFactLab(signal), staleTime: 0 })

  async function refresh(snapshot: FactLabSnapshot) {
    await client.cancelQueries({ queryKey: labKey })
    client.setQueryData(labKey, snapshot)
  }

  const printer = useMutation({ mutationFn: printFact, onSuccess: refresh })
  const vote = useMutation({
    mutationFn: voteFact,
    onSuccess: refresh,
    onError(error) {
      if (isAxiosError(error) && error.response?.status === 409) void lab.refetch()
    },
  })

  const card = lab.data?.current
  const bank = lab.data?.bank ?? []
  const status = card && factCardStatus(card.verdict)
  const busy = printer.isPending || vote.isPending
  const error = printer.error ?? vote.error ?? lab.error

  function issue() {
    vote.reset()
    printer.mutate()
  }

  function rate(verdict: Verdict) {
    if (!card) return
    vote.mutate({ id: card.id, verdict })
  }

  return (
    <main id="content" className="fact-lab">
      <div className="fact-shell">
        <header className="fact-top">
          <Link to="/">← Назад в Бюро</Link>
          <a href="#fact-bank">Банк карточек <span>{bank.length}</span></a>
        </header>
        <div className="fact-heading">
          <div>
            <h1>НИИ <span>бесполезных</span><br />фактов</h1>
            <p>Терминал выдаёт случайный факт. Реши, достоин ли он попасть в банк.</p>
          </div>
          <div className="fact-owl" aria-hidden="true">
            <img src="/bureau-avatar.webp" alt="" width="96" height="96" />
          </div>
        </div>
        <div className="fact-layout">
          <section className="fact-machine" aria-labelledby="fact-machine-title">
            <h2 id="fact-machine-title">Терминал выдачи</h2>
            <div className="fact-console">
              <div className="fact-slot" aria-hidden="true" />
              <div className="fact-output" aria-live="polite">
                {card && status ? (
                  <article className="fact-ticket" key={card.id} aria-label="Карточка факта">
                    <div className="fact-ticket-meta"><span>КАРТОЧКА ФАКТА</span><span data-verdict={card.verdict ?? 'pending'}>{status.label}</span></div>
                    <p lang="en">{card.text}</p>
                  </article>
                ) : <p className="fact-empty">{lab.isPending ? 'Загружаем терминал…' : 'В лотке пока пусто.'}</p>}
              </div>
              {error && <p className="fact-error" role="alert">{error.message}</p>}
              {lab.isError && <button type="button" className="fact-button" onClick={() => void lab.refetch()} disabled={lab.isFetching}>Повторить загрузку</button>}
            </div>
            <div className="fact-controls">
              {status?.canVote ? (
                <>
                  <button className="fact-button fact-discard" type="button" disabled={busy} onClick={() => rate('useless')}>Бесполезно</button>
                  <button className="fact-button fact-keep" type="button" disabled={busy} onClick={() => rate('useful')}>Подозрительно полезно</button>
                </>
              ) : (
                <button className="fact-button fact-print" type="button" disabled={busy || lab.isPending || lab.isError} onClick={issue}>
                  {printer.isPending ? 'Печатаем…' : card ? 'Выдать следующий факт' : 'Выдать факт'}
                </button>
              )}
            </div>
          </section>
          <section id="fact-bank" className="fact-bank" aria-labelledby="fact-bank-title">
            <h2 id="fact-bank-title">Банк карточек <span>{bank.length}</span></h2>
            {lab.isPending ? <p>Открываем банк…</p> : !lab.isError && (bank.length ? (
              <ol aria-label="Сохранённые факты">{bank.map(item => <li key={item.id} lang="en">{item.text}</li>)}</ol>
            ) : <p>Пока пусто. Полезные факты из этого браузера будут здесь.</p>)}
          </section>
        </div>
        <footer className="fact-footer"><a href="https://uselessfacts.jsph.pl/">Источник фактов · Random Useless Facts</a></footer>
      </div>
    </main>
  )
}
