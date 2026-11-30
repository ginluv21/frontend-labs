import { NavLink } from 'react-router-dom'
import { Disclaimer } from '@/components/Disclaimer'

export function SiteFooter() {
  return (
      <footer className="site-footer">
        <div className="footer-intro"><strong>Бюро бесполезных консультаций</strong><NavLink to="/">Спросить ещё раз</NavLink></div>
        <details className="disclaimer-drawer"><summary>Очень важное мелкошрифтовое угу</summary><Disclaimer /></details>
        <p className="footer-bottom">Учебный проект</p>
      </footer>
  )
}
