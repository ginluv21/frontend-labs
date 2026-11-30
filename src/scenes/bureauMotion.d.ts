export const gsap: {
  fromTo: (target: Element, from: Record<string, unknown>, to: Record<string, unknown>) => { kill: () => void }
  timeline: (options?: Record<string, unknown>) => {
    to: (target: object | object[], vars: Record<string, unknown>, position?: string | number) => ReturnType<typeof gsap.timeline>
    fromTo: (target: object, from: Record<string, unknown>, to: Record<string, unknown>, position?: string | number) => ReturnType<typeof gsap.timeline>
    kill: () => void
  }
}
