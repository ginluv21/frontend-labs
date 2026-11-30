import { useEffect, useRef } from 'react'
import { Icon } from '@/shared/Icon'
import { desktopMotion, observeScrollScene } from '@/scenes/scrollMotion'

export function LetterScene({ archive = false }: { archive?: boolean }) {
  const stage = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const art = stage.current
    if (!art) return
    const media = window.matchMedia(desktopMotion)
    let motion: ReturnType<typeof observeScrollScene> | undefined

    function configure() {
      motion?.dispose()
      motion = media.matches && art ? observeScrollScene(art, art, 'enter') : undefined
    }

    configure()
    media.addEventListener('change', configure)
    return () => {
      media.removeEventListener('change', configure)
      motion?.dispose()
    }
  }, [])

  return (
    <div ref={stage} className={`letter-scene${archive ? ' letter-archive' : ''}`} aria-hidden="true">
      <div className="letter-orbit" />
      <div className="letter-model">
        <span className="envelope-back" />
        <span className="envelope-flap" />
        <span className="letter-paper"><Icon name="spark" /><i /><i /><i /></span>
        <span className="envelope-pocket" />
        <span className="envelope-seal"><Icon name={archive ? 'book' : 'moon'} /></span>
      </div>
    </div>
  )
}
