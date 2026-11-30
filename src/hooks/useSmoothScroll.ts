import { useEffect } from 'react'
import { desktopMotion } from '@/scenes/scrollMotion'

export function useSmoothScroll() {
  useEffect(() => {
    const media = window.matchMedia(desktopMotion)
    let frame = 0
    let target = 0
    let position = 0
    let previousTime = 0

    function cancel() {
      cancelAnimationFrame(frame)
      frame = 0
      previousTime = 0
    }

    function step(time: number) {
      const elapsed = previousTime ? Math.min(48, time - previousTime) : 16
      previousTime = time
      position += (target - position) * (1 - Math.exp(-elapsed / 82))
      const finished = Math.abs(target - position) < .75
      window.scrollTo({ top: finished ? target : position, behavior: 'instant' })
      if (finished) cancel()
      else frame = requestAnimationFrame(step)
    }

    function wheel(event: WheelEvent) {
      if (!media.matches || !event.cancelable || event.defaultPrevented || event.ctrlKey || event.shiftKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
      if (event.target instanceof Element && event.target.closest('textarea, input, select, [contenteditable="true"]')) return
      const limit = document.documentElement.scrollHeight - window.innerHeight
      if (limit <= 0) return
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight : 1
      event.preventDefault()
      if (!frame) target = position = window.scrollY
      target = Math.max(0, Math.min(limit, target + event.deltaY * unit))
      if (!frame) frame = requestAnimationFrame(step)
    }

    function configure() {
      cancel()
      window.removeEventListener('wheel', wheel)
      if (media.matches) window.addEventListener('wheel', wheel, { passive: false })
    }

    configure()
    window.addEventListener('keydown', cancel)
    window.addEventListener('pointerdown', cancel)
    window.addEventListener('hashchange', cancel)
    window.addEventListener('popstate', cancel)
    document.addEventListener('visibilitychange', cancel)
    media.addEventListener('change', configure)
    return () => {
      cancel()
      window.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', cancel)
      window.removeEventListener('pointerdown', cancel)
      window.removeEventListener('hashchange', cancel)
      window.removeEventListener('popstate', cancel)
      document.removeEventListener('visibilitychange', cancel)
      media.removeEventListener('change', configure)
    }
  }, [])
}
