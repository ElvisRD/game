export class Input {
  readonly keys: Record<string, boolean> = {}
  private readonly canvas: HTMLCanvasElement
  private yaw = 0
  private pitch = 0.25
  private pointerLocked = false
  private yawDelta = 0
  private pitchDelta = 0

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (!this.pointerLocked) return
    this.yawDelta -= event.movementX
    this.pitchDelta += event.movementY
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    this.keys[event.code] = true
  }

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keys[event.code] = false
  }

  private readonly onClick = (): void => {
    if (document.pointerLockElement !== this.canvas) {
      void this.canvas.requestPointerLock()
    }
  }

  private readonly onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.canvas
  }

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    canvas.addEventListener('click', this.onClick)
    document.addEventListener('mousemove', this.onMouseMove)
    document.addEventListener('keydown', this.onKeyDown)
    document.addEventListener('keyup', this.onKeyUp)
    document.addEventListener('pointerlockchange', this.onPointerLockChange)
  }

  isDown(code: string): boolean {
    return this.keys[code] === true
  }

  consumeLook(sensitivity: number, pitchMin: number, pitchMax: number): { yaw: number; pitch: number } {
    this.yaw += this.yawDelta * sensitivity
    this.pitch += this.pitchDelta * sensitivity
    this.pitch = Math.max(pitchMin, Math.min(pitchMax, this.pitch))
    this.yawDelta = 0
    this.pitchDelta = 0
    return { yaw: this.yaw, pitch: this.pitch }
  }

  get locked(): boolean {
    return this.pointerLocked
  }

  dispose(): void {
    this.canvas.removeEventListener('click', this.onClick)
    document.removeEventListener('mousemove', this.onMouseMove)
    document.removeEventListener('keydown', this.onKeyDown)
    document.removeEventListener('keyup', this.onKeyUp)
    document.removeEventListener('pointerlockchange', this.onPointerLockChange)
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock()
    }
  }
}
