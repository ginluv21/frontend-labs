import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import type { BureauAction, BureauCharacter, createBureauStage } from '@/scenes/bureauStage'
import { Icon } from '@/shared/Icon'
import './StageDetails.css'

const profiles = {
  owl: { name: 'Сова', post: 'Старший специалист по отговоркам', room: 'Окно 01' },
  duck: { name: 'Утка', post: 'Курьер особых сведений', room: 'Окно 02' },
  axolotl: { name: 'Аксолотль', post: 'Инспектор контроля качества', room: 'Кабинет 03' },
}

interface Props {
  character: BureauCharacter
  action: { kind: BureauAction; count: number }
  onInspect: () => void
}

export function BureauStage({ character, action, onInspect }: Props) {
  const holder = useRef<HTMLDivElement>(null)
  const shutter = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createBureauStage> | null>(null)
  const state = useRef({ character, action })
  const [ready, setReady] = useState(false)
  const profile = profiles[character]

  useEffect(() => {
    state.current = { character, action }
    scene.current?.act(character, action.kind)
  }, [character, action])

  useEffect(() => {
    const art = holder.current
    const surface = canvas.current
    const blind = shutter.current
    if (!art || !surface || !blind) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let active = true
    let revision = 0

    async function load() {
      const ticket = ++revision
      scene.current?.dispose()
      scene.current = null
      setReady(false)
      try {
        const { createBureauStage } = await import('@/scenes/bureauStage')
        if (!active || ticket !== revision || !surface || !blind) return
        const { character: actor, action: cue } = state.current
        scene.current = createBureauStage(surface, blind, actor, media.matches, () => setReady(true))
        onScroll()
        if (cue.count) scene.current.act(actor, cue.kind)
      } catch {
        if (active && ticket === revision) setReady(false)
      }
    }

    function onScroll() {
      if (media.matches || !art) return
      const box = art.getBoundingClientRect()
      if (box.bottom > 0 && box.top < window.innerHeight) {
        scene.current?.progress(Math.min(1, Math.max(0, (82 - box.top) / box.height)))
      }
    }

    function contextLost(event: Event) {
      event.preventDefault()
      setReady(false)
    }

    const near = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      near.disconnect()
      void load()
    }, { rootMargin: '160px' })
    near.observe(art)
    media.addEventListener('change', load)
    surface.addEventListener('webglcontextlost', contextLost)
    surface.addEventListener('webglcontextrestored', load)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      active = false
      near.disconnect()
      media.removeEventListener('change', load)
      surface.removeEventListener('webglcontextlost', contextLost)
      surface.removeEventListener('webglcontextrestored', load)
      window.removeEventListener('scroll', onScroll)
      scene.current?.dispose()
      scene.current = null
    }
  }, [])

  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const stage = event.currentTarget
    const box = stage.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width * 2 - 1
    const y = (event.clientY - box.top) / box.height * 2 - 1
    scene.current?.point(x, y)
    stage.style.setProperty('--stage-pan-x', `${x * -6}px`)
    stage.style.setProperty('--stage-pan-y', `${y * -5}px`)
  }

  function reset(event: PointerEvent<HTMLDivElement>) {
    scene.current?.point(0, 0)
    event.currentTarget.style.removeProperty('--stage-pan-x')
    event.currentTarget.style.removeProperty('--stage-pan-y')
  }

  return (
    <div className={`bureau-stage stage-${character}`} ref={holder} data-rendered={ready} onPointerMove={move} onPointerLeave={reset}>
      <div className="bureau-stage-set" aria-hidden="true" />
      <div className="bureau-stage-reticle" aria-hidden="true" />
      <img className="bureau-poster" src={`/bureau-${character}.webp`} alt="" width="520" height="520" />
      <canvas className="bureau-stage-canvas" ref={canvas} aria-hidden="true" />
      <div className="bureau-window-shutter" ref={shutter} aria-hidden="true"><i /></div>
      <div className="bureau-stage-top"><span>{profile.room}</span><span><i /> На посту</span></div>
      <div className="bureau-stage-caption"><div><strong>{profile.name}</strong><span>{profile.post}</span></div>
        <button type="button" onClick={onInspect} aria-label={`Потревожить: ${profile.name}`}><Icon name="spark" /></button>
      </div>
    </div>
  )
}
