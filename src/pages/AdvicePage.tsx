import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAdvice } from '@/hooks/useAdvice'
import { useFilter } from '@/store/useFilter'
import { AdviceForm } from '@/components/AdviceForm'
import { AdviceResult } from '@/components/AdviceResult'
import { BureauStage } from '@/components/BureauStage'
import { BureauDocument } from '@/components/BureauDocument'
import { MagneticButton } from '@/components/MagneticButton'
import { Icon } from '@/shared/Icon'
import { SourceFilter } from '@/components/SourceFilter'
import { getBureauNote } from '@/api/bureau'
import type { BureauAction, BureauCharacter } from '@/scenes/bureauStage'
import type { FormEvent } from 'react'

export function AdvicePage() {
  const [question, setQuestion] = useState('')
  const [error, setError] = useState('')
  const [submittedQuestion, setSubmittedQuestion] = useState('')
  const [character, setCharacter] = useState<BureauCharacter>('owl')
  const [action, setAction] = useState<{ kind: BureauAction; count: number }>({ kind: 'idle', count: 0 })
  const [note, setNote] = useState<{ kind: 'excuse' | 'dispatch'; text: string }>()
  const source = useFilter(state => state.source)
  const { results, loading, reload } = useAdvice(submittedQuestion)
  const bureau = useMutation({
    mutationFn: (kind: 'excuse' | 'dispatch') => getBureauNote(kind, note?.kind === kind ? note.text : undefined),
    onSuccess: (text, kind) => setNote({ kind, text }),
  })

  function cue(kind: BureauAction, actor: BureauCharacter) {
    setCharacter(actor)
    setAction(previous => ({ kind, count: previous.count + 1 }))
  }

  function requestNote(kind: 'excuse' | 'dispatch') {
    if (bureau.isPending) return
    cue(kind, kind === 'excuse' ? 'owl' : 'duck')
    bureau.mutate(kind)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    if (submittedQuestion && loading) return
    const text = question.trim()
    if (!text) {
      setError('Сначала напиши вопрос!')
      return
    }
    setError('')
    cue('excuse', 'owl')
    if (text === submittedQuestion) reload()
    else {
      setSubmittedQuestion(text)
      reload('kanye')
    }
  }

  return (
    <>
      <section className="bureau-hero reception-hero" aria-labelledby="bureau-title">
        <div className="bureau-cover">
          <div className="bureau-cover-body">
            <p className="bureau-mono bureau-overline"><i aria-hidden="true" /> Приёмная по личным вопросам</p>
            <h1 id="bureau-title">Бюро<br />бесполезных<br /><em>консультаций</em></h1>
            <p className="bureau-intro">Выдаём официальные отмазки, вызываем утку и принимаем жалобы на собственную работу.</p>
            <div className="bureau-actions">
              <MagneticButton className="bureau-solid" onClick={() => requestNote('excuse')} disabled={bureau.isPending}><Icon name="stamp" /> Получить отмазку</MagneticButton>
              <MagneticButton className="bureau-outline" onClick={() => requestNote('dispatch')} disabled={bureau.isPending}>Вызвать утку <i aria-hidden="true">↗</i></MagneticButton>
            </div>
            <div className="bureau-response" aria-live="polite" aria-busy={bureau.isPending}>
              {bureau.isPending && <p className="bureau-loader" role="status">Дело передают по инстанции<span /></p>}
              {bureau.isError && <p role="alert" className="bureau-error">{bureau.error.message}</p>}
              {note && !bureau.isPending && (
                <BureauDocument label={note.kind === 'excuse' ? 'Справка об отсутствии ответа' : 'Срочная депеша утки'} text={note.text} stamp={note.kind === 'excuse' ? 'УКЛОНЕНО' : 'ДОСТАВЛЕНО'} />
              )}
            </div>
          </div>
          <div className="bureau-cover-footer bureau-mono"><a href="#departments"><span aria-hidden="true">↓</span> К отделам</a></div>
        </div>
        <BureauStage character={character} action={action} onInspect={() => cue('inspect', character)} />
      </section>
      <nav className="directory bureau-width" id="departments" aria-labelledby="directory-title">
        <div className="directory-heading"><h2 id="directory-title">Отделы бюро</h2><span aria-hidden="true" /></div>
        <div className="directory-list">
          <a href="#ask"><span className="directory-icon"><Icon name="nib" /></span><span><small>Окно приёма</small><strong>Подать заявление</strong></span><i aria-hidden="true">↘</i></a>
          <Link to="/complaints"><span className="directory-icon"><Icon name="caseFile" /></span><span><small>Отдел аксолотля</small><strong>Контроль качества</strong></span><i aria-hidden="true">↗</i></Link>
          <Link to="/saved"><span className="directory-icon"><Icon name="cabinet" /></span><span><small>Читальный зал</small><strong>Копилка советов</strong></span><i aria-hidden="true">↗</i></Link>
        </div>
      </nav>
      <section className="advice-desk" id="ask" aria-labelledby="desk-title">
        <div className="bureau-desk-title"><p className="bureau-mono bureau-overline">Приём заявлений</p><h2 id="desk-title">Сова слушает.</h2><p>Заполни заявление в свободной форме.</p></div>
        <div className="desk-grid">
          <AdviceForm question={question} onQuestionChange={setQuestion} onSubmit={handleSubmit} error={error} loading={Boolean(submittedQuestion) && loading} />
          <div className="answers-column">
            <SourceFilter />
            {results.filter(result => source === 'all' || result.id === source).map(result => (
              <AdviceResult key={result.id} result={result} onRetry={() => reload(result.id)} />
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
