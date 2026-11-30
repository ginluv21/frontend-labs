import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { gsap } from '@/scenes/bureauMotion'

export function BureauDocument({ label, text, stamp, children }: { label: string; text: string; stamp: string; children?: ReactNode }) {
  const paper = useRef<HTMLElement>(null)
  const mark = useRef<HTMLSpanElement>(null)
  const tool = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    if (!paper.current || !mark.current || !tool.current || !gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timeline = gsap.timeline()
      .fromTo(paper.current, { y: 20, opacity: .6, rotate: -1.8 }, { y: 0, opacity: 1, rotate: 0, duration: .4, ease: 'power3.out' })
      .fromTo(tool.current, { opacity: 0, y: -48, rotate: -15 }, { opacity: 1, y: 0, rotate: -10, duration: .28, ease: 'power2.in' }, .13)
      .fromTo(mark.current, { opacity: 0 }, { opacity: 1, duration: .05, ease: 'none' }, .39)
      .to(tool.current, { scaleY: .83, duration: .07, ease: 'power2.out' }, .4)
      .to(tool.current, { y: -27, opacity: 0, scaleY: 1, duration: .26, ease: 'power3.out' }, .47)
    return () => timeline.kill()
  }, [text, stamp])

  return (
    <article className="bureau-document" ref={paper}>
      <span className="bureau-mono bureau-document-label">{label}</span>
      <p>{text}</p>
      <span ref={mark} className="bureau-stamp">{stamp}</span>
      <span ref={tool} className="bureau-stamp-tool" aria-hidden="true"><i /><b /></span>
      {children}
    </article>
  )
}
