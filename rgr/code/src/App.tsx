import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { matchPath, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { AdvicePage } from '@/pages/AdvicePage'
import { ComplaintsPage } from '@/pages/ComplaintsPage'
import { SavedPage } from '@/pages/SavedPage'
import { SiteFooter } from '@/components/SiteFooter'
import { BackgroundWorld } from '@/components/BackgroundWorld'
import { Icon } from '@/shared/Icon'
import { gsap } from '@/scenes/bureauMotion'
import './App.css'
import './components/ScrollScenes.css'
import './components/Bureau.css'
import './components/Chancery.css'
import './pages/CabinetPages.css'

const FactLabPage = lazy(() => import('@/pages/FactLabPage'))

export default function App() {
  const location = useLocation()
  const content = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0, behavior: 'instant' })
    if (!content.current || !gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const entrance = gsap.fromTo(content.current, { opacity: .72, y: 8 }, { opacity: 1, y: 0, duration: .38, clearProps: 'opacity,transform', ease: 'power3.out' })
    return () => entrance.kill()
  }, [location.pathname, location.hash])

  if (matchPath('/fact-lab', location.pathname)) {
    return <Suspense fallback={<p role="status">Открываем терминал…</p>}><FactLabPage /></Suspense>
  }

  return (
    <BackgroundWorld footer={<SiteFooter />}>
      <a className="skip-link" href="#content">К содержимому</a>
      <header className="bureau-header bureau-width">
        <NavLink className="bureau-brand" to="/" aria-label="Бюро бесполезных консультаций, на главную">
          <span className="bureau-emblem" aria-hidden="true"><Icon name="owlSeal" /></span>
          <span>Бюро БК<small>Канцелярия</small></span>
        </NavLink>
        <nav className="bureau-nav" aria-label="Страницы бюро">
          <NavLink to="/" end>Приёмная</NavLink>
          <NavLink to="/complaints">Жалобы</NavLink>
          <NavLink to="/saved">Копилка</NavLink>
        </nav>
        <a className="bureau-header-note bureau-mono" href="#world">За кулисами <span aria-hidden="true">↗</span></a>
      </header>
      <main id="content" ref={content}>
        <Routes>
          <Route path="/" element={<AdvicePage />} />
          <Route path="/complaints" element={<ComplaintsPage />} />
          <Route path="/saved" element={<SavedPage />} />
          <Route path="*" element={<section className="not-found bureau-width"><p className="bureau-mono bureau-overline">Дело 404</p><h1>Кабинет<br />не найден.</h1><p>Проверь адрес или вернись в приёмную.</p><NavLink className="primary-link" to="/">В приёмную</NavLink></section>} />
        </Routes>
      </main>
    </BackgroundWorld>
  )
}
