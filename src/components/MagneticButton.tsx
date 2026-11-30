import type { ComponentProps, PointerEvent } from 'react'

export function MagneticButton({ children, className, ...props }: ComponentProps<'button'>) {
  function move(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const button = event.currentTarget
    const bounds = button.getBoundingClientRect()
    button.style.setProperty('--magnet-x', `${(event.clientX - bounds.left - bounds.width / 2) * .13}px`)
    button.style.setProperty('--magnet-y', `${(event.clientY - bounds.top - bounds.height / 2) * .22}px`)
  }

  function reset(event: PointerEvent<HTMLButtonElement>) {
    event.currentTarget.style.removeProperty('--magnet-x')
    event.currentTarget.style.removeProperty('--magnet-y')
  }

  return <button type="button" {...props} className={`bureau-magnet ${className ?? ''}`} onPointerMove={move} onPointerLeave={reset}><span>{children}</span></button>
}
