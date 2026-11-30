import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { Owl } from '@/components/Owl'
import { Icon } from '@/shared/Icon'
import { desktopMotion, observeScrollScene } from '@/scenes/scrollMotion'
import type { createOwlRenderer } from '@/scenes/owlRenderer'

interface HeroSceneProps {
  chapter: RefObject<HTMLElement | null>
  loading: boolean
  ready: boolean
}

export function HeroScene({ chapter, loading, ready }: HeroSceneProps) {
  const [lit, setLit] = useState(true)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const look = useRef({ lit, lift: 0 })
  const wake = useRef<(() => void) | null>(null)

  useEffect(() => {
    look.current = { lit, lift: loading ? .8 : ready ? .24 : 0 }
    wake.current?.()
  }, [lit, loading, ready])

  useEffect(() => {
    const section = chapter.current
    const art = stage.current
    const drawing = canvas.current
    if (!section || !art || !drawing) return

    const media = window.matchMedia(desktopMotion)
    let clear: (() => void) | undefined

    function configure() {
      clear?.()
      clear = undefined
      if (!media.matches || !section || !art || !drawing) return

      let active = true
      let renderer: ReturnType<typeof createOwlRenderer>
      let light = Number(look.current.lit)
      let lift = look.current.lift
      const motion = observeScrollScene(section, art, 'hero', (progress, x, y, elapsed) => {
        const blend = 1 - Math.exp(-elapsed / 105)
        light += (Number(look.current.lit) - light) * blend
        lift += (look.current.lift - lift) * blend
        if (renderer?.draw({ progress, x, y, light, lift }) && art.dataset.webgl !== 'true') {
          art.dataset.webgl = 'true'
        }
        return Math.abs(Number(look.current.lit) - light) + Math.abs(look.current.lift - lift) > .002
      })
      wake.current = motion.schedule

      async function startRenderer() {
        try {
          const { createOwlRenderer } = await import('@/scenes/owlRenderer')
          if (!active || !drawing) return
          renderer = createOwlRenderer(drawing)
          motion.schedule()
        } catch {
          renderer = null
        }
      }

      function loseContext(event: Event) {
        event.preventDefault()
        renderer = null
        if (art) delete art.dataset.webgl
      }

      const near = new IntersectionObserver(([entry]) => {
        if (!entry?.isIntersecting) return
        near.disconnect()
        void startRenderer()
      }, { rootMargin: '160px' })
      near.observe(art)
      drawing.addEventListener('webglcontextlost', loseContext)
      drawing.addEventListener('webglcontextrestored', startRenderer)

      clear = () => {
        active = false
        near.disconnect()
        motion.dispose()
        renderer?.dispose()
        wake.current = null
        delete art.dataset.webgl
        drawing.removeEventListener('webglcontextlost', loseContext)
        drawing.removeEventListener('webglcontextrestored', startRenderer)
      }
    }

    configure()
    media.addEventListener('change', configure)
    return () => {
      media.removeEventListener('change', configure)
      clear?.()
    }
  }, [chapter])

  return (
    <div ref={stage} className={`hero-art${lit ? ' scene-lit' : ''}`}>
      <div className="scene-landscape" aria-hidden="true" />
      <div className="scene-light" aria-hidden="true" />
      <div className="scene-fireflies" aria-hidden="true"><span /><span /><span /><span /><span /></div>
      <canvas ref={canvas} className="owl-canvas" aria-hidden="true" />
      <Owl loading={loading} ready={ready} />
      <button className="lantern-button" type="button" aria-pressed={lit} onClick={() => setLit(!lit)}>
        <Icon name={lit ? 'lantern' : 'moon'} />Фонарь
      </button>
    </div>
  )
}
