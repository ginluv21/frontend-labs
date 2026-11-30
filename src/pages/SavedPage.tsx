import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getSaved } from '@/api/saved'
import { useFilter } from '@/store/useFilter'
import { Button } from '@/shared/Button'
import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { SourceFilter } from '@/components/SourceFilter'
import { CreateSavedAdvice, EditSavedAdvice } from '@/components/SavedLabForms'
import { sourceNames } from '@/types/advice'

const drawers = [
  { source: 'all', label: 'Все записи' },
  { source: 'owl', label: 'Сова' },
  { source: 'kanye', label: 'Канье' },
] as const

export function SavedPage() {
  const lab9 = import.meta.env.MODE === 'lab9'
  const [openedId, setOpenedId] = useState<string | null>(null)
  const [limitInput, setLimitInput] = useState('10')
  const [limit, setLimit] = useState<number | null>(10)
  const source = useFilter(state => state.source)
  const setSource = useFilter(state => state.setSource)
  const saved = useQuery({ queryKey: ['saved'], queryFn: getSaved })
  const items = (saved.data || []).filter(item => source === 'all' || item.source === source).slice(0, limit ?? 0)

  function handleLimitChange(event: ChangeEvent<HTMLInputElement>): void {
    const text = event.target.value
    setLimitInput(text)
    const number = Number(text)
    if (!text.trim() || !Number.isInteger(number) || number < 1 || number > 50) {
      setLimit(null)
      return
    }
    setLimit(number)
  }

  return (
    <section className="saved-page" aria-live="polite" aria-busy={saved.isFetching}>
      <header className="archive-masthead">
        <div className="archive-heading">
          <p className="archive-index">Бюро БК <span>/</span> Общий архив</p>
          <h1>Копилка<br /><em>советов</em></h1>
          <p>Здесь хранятся советы и цитаты, которые сохранили посетители.</p>
        </div>
        <div className="archive-cabinet" role="group" aria-label="Ящики по источникам">
          <div className="cabinet-carcass">
            {drawers.map(drawer => (
              <button key={drawer.source} type="button" className="archive-drawer" aria-pressed={source === drawer.source} onClick={() => setSource(drawer.source)}>
                <span className="drawer-frame"><span>{drawer.label}</span></span>
                <span className="drawer-pull" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </header>
      <div className="archive-register"><h2>Каталог</h2>{saved.isSuccess && limit !== null && <span>Показано {items.length} из {saved.data.length}</span>}</div>
      <div className="saved-toolbar">
        <SourceFilter />
        <div className="saved-limit-control">
          <label htmlFor="saved-limit">Сколько советов показать (1-50)</label>
          <input id="saved-limit" type="number" min="1" max="50" step="1" value={limitInput} onChange={handleLimitChange} aria-invalid={limit === null} aria-describedby={limit === null ? 'limit-error' : undefined} />
        </div>
      </div>
      {lab9 && <div className="saved-lab-forms">
        <CreateSavedAdvice onOpen={setOpenedId} />
        {openedId && <EditSavedAdvice key={openedId} id={openedId} onClose={() => setOpenedId(null)} />}
      </div>}
      {limit === null && <p className="saved-message" id="limit-error" role="alert">Введи целое число от 1 до 50.</p>}
      {saved.isPending && <p className="saved-message" role="status">Сова роется в копилке...</p>}
      {saved.isFetching && !saved.isPending && <p className="saved-message" role="status">Обновляем копилку...</p>}
      {saved.isError && <div className="saved-message" role="alert"><p>{saved.error.message}</p><Button disabled={saved.isFetching} onClick={() => saved.refetch()}>Повторить</Button></div>}
      {saved.isSuccess && limit !== null && items.length === 0 && (
        <p className="saved-message">{saved.data.length ? 'По этому фильтру советов пока нет.' : <>Копилка пока пустая. {!lab9 && <><Link to="/">Спроси сову</Link>, чтобы сохранить первый совет.</>}</>}</p>
      )}
      <div className="saved-grid">
        {items.map(item => (
          <article className={`result result-${item.source}`} key={item.id}>
            <div className="result-heading">
              <span className="archive-mark" aria-hidden="true">{item.source === 'owl' ? 'С' : 'К'}</span>
              <h2>{sourceNames[item.source]}</h2>
            </div>
            <blockquote>{item.text}</blockquote>
            {lab9 && <Button className="retro-button saved-open" onClick={() => setOpenedId(item.id)}>Открыть совет</Button>}
          </article>
        ))}
      </div>
    </section>
  )
}
