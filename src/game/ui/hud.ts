export interface Hud {
  setScore: (score: number, total: number) => void
  setStatus: (text: string) => void
  setCenter: (text: string) => void
  dispose: () => void
}

export function createHud(container: HTMLElement): Hud {
  const root = document.createElement('div')
  root.id = 'hud'
  root.innerHTML = `
    <div class="hud__panel">
      <div class="hud__title">Orb Quest</div>
      <div class="hud__row">Recolecta todos los orbes</div>
      <div class="hud__row" data-score>Orbes: 0/0</div>
      <div class="hud__row">WASD mover · Mouse mirar · Space saltar</div>
      <div class="hud__status" data-status>Click para jugar</div>
    </div>
    <div class="hud__center" data-center>Haz click para capturar el mouse</div>
  `
  container.appendChild(root)

  const scoreEl = root.querySelector<HTMLElement>('[data-score]')
  const statusEl = root.querySelector<HTMLElement>('[data-status]')
  const centerEl = root.querySelector<HTMLElement>('[data-center]')

  const setScore = (score: number, total: number): void => {
    if (scoreEl) scoreEl.textContent = `Orbes: ${score}/${total}`
  }
  const setStatus = (text: string): void => {
    if (statusEl) statusEl.textContent = text
  }
  const setCenter = (text: string): void => {
    if (centerEl) {
      centerEl.textContent = text
      centerEl.style.display = text ? 'block' : 'none'
    }
  }

  const onLockChange = (): void => {
    const locked = document.pointerLockElement !== null
    setStatus(locked ? 'Jugando' : 'Pausa (click para continuar)')
    if (locked) setCenter('')
    else setCenter('Haz click para capturar el mouse')
  }
  document.addEventListener('pointerlockchange', onLockChange)
  onLockChange()

  return {
    setScore,
    setStatus,
    setCenter,
    dispose: () => {
      document.removeEventListener('pointerlockchange', onLockChange)
      root.remove()
    },
  }
}
