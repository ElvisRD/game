import { Clock, WebGLRenderer } from 'three'

export interface Updatable {
  update: (delta: number) => void
}

export class Game {
  readonly renderer: WebGLRenderer
  private readonly clock = new Clock()
  private readonly updatables: Updatable[] = []
  private rafId = 0
  private running = false
  private readonly onResize: () => void

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.shadowMap.enabled = true

    this.onResize = () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight)
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    }
    window.addEventListener('resize', this.onResize)
  }

  add(updatable: Updatable): void {
    this.updatables.push(updatable)
  }

  start(render: (delta: number) => void): void {
    if (this.running) return
    this.running = true
    this.clock.start()
    const loop = (): void => {
      if (!this.running) return
      const delta = Math.min(this.clock.getDelta(), 0.05)
      for (const updatable of this.updatables) updatable.update(delta)
      render(delta)
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  dispose(): void {
    this.running = false
    cancelAnimationFrame(this.rafId)
    window.removeEventListener('resize', this.onResize)
    this.renderer.dispose()
  }
}
