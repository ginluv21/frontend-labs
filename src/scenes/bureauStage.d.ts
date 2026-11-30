export type BureauCharacter = 'owl' | 'duck' | 'axolotl'
export type BureauAction = 'idle' | 'excuse' | 'dispatch' | 'stamp' | 'inspect'

export function createBureauStage(
  canvas: HTMLCanvasElement,
  shutter: HTMLDivElement,
  initial: BureauCharacter,
  quiet: boolean,
  firstRender: () => void,
): {
  act: (kind: BureauCharacter, action: BureauAction) => void
  point: (x: number, y: number) => void
  progress: (value: number) => void
  ready: () => void
  dispose: () => void
}
