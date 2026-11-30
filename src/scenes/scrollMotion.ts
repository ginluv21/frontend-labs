export const desktopMotion = '(min-width: 800px) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export function clampProgress(value: number) {
  return Math.max(0, Math.min(1, value))
}

export function observeScrollScene(
  section: HTMLElement,
  stage: HTMLElement,
  mode: 'hero' | 'enter',
  draw?: (progress: number, x: number, y: number, elapsed: number) => boolean | void,
) {
  let frame = 0
  let visible = false
  let previousTime = 0
  let aimX = 0
  let aimY = 0
  let x = 0
  let y = 0
  let progress: number | undefined
  let sectionMoved = true
  let target = 0

  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(update)
  }

  function update(time: number) {
    frame = 0
    if (!visible || document.hidden) return
    const elapsed = previousTime ? Math.min(time - previousTime, 48) : 16
    previousTime = time
    if (sectionMoved) {
      const bounds = section.getBoundingClientRect()
      const viewportHeight = window.innerHeight
      target = mode === 'hero'
        ? clampProgress(-bounds.top / Math.max(220, bounds.height - stage.clientHeight + 200))
        : clampProgress((viewportHeight * .91 - bounds.top) / Math.min(390, viewportHeight * .64))
      sectionMoved = false
    }
    const blend = 1 - Math.exp(-elapsed / 79)
    progress = (progress ?? target) + (target - (progress ?? target)) * blend
    x += (aimX - x) * blend
    y += (aimY - y) * blend
    stage.style.setProperty('--scene-progress', progress.toFixed(4))
    stage.style.setProperty('--pointer-x', x.toFixed(4))
    stage.style.setProperty('--pointer-y', y.toFixed(4))
    const needsFrame = draw?.(progress, x, y, elapsed)
    if (needsFrame || Math.abs(progress - target) + Math.abs(x - aimX) + Math.abs(y - aimY) > .001) {
      schedule()
    } else {
      previousTime = 0
    }
  }

  function onScroll() {
    sectionMoved = true
    schedule()
  }

  function onPointer(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return
    const bounds = stage.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    aimX = clampProgress((event.clientX - bounds.left) / bounds.width) * 2 - 1
    aimY = clampProgress((event.clientY - bounds.top) / bounds.height) * 2 - 1
    schedule()
  }

  function resetPointer() {
    aimX = 0
    aimY = 0
    schedule()
  }

  const visibility = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting)
    if (visible) onScroll()
    else {
      progress = undefined
      previousTime = 0
      resetPointer()
    }
  })
  visibility.observe(stage)
  const size = new ResizeObserver(onScroll)
  size.observe(section)
  size.observe(stage)

  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  document.addEventListener('visibilitychange', onScroll)
  stage.addEventListener('pointermove', onPointer)
  stage.addEventListener('pointerleave', resetPointer)

  return {
    schedule,
    dispose() {
      cancelAnimationFrame(frame)
      visibility.disconnect()
      size.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      document.removeEventListener('visibilitychange', onScroll)
      stage.removeEventListener('pointermove', onPointer)
      stage.removeEventListener('pointerleave', resetPointer)
      for (const property of ['--scene-progress', '--pointer-x', '--pointer-y']) stage.style.removeProperty(property)
    },
  }
}
