import './style.css'
import { Game } from './game/core/Game'
import { Input } from './game/core/Input'
import { createHud } from './game/ui/hud'
import { createPlayer } from './game/player/Player'
import { createWorld } from './game/world/World'
import { WORLD } from './game/config'

function start(): void {
  const app = document.querySelector<HTMLDivElement>('#app')
  if (!app) throw new Error('Missing #app element')

  const canvas = document.createElement('canvas')
  canvas.id = 'game-canvas'
  app.appendChild(canvas)

  const hud = createHud(app)
  const game = new Game(canvas)
  const input = new Input(canvas)
  const world = createWorld()
  const player = createPlayer(input, world)

  hud.setScore(0, WORLD.orbCount)

  const onResize = (): void => {
    player.resize(window.innerWidth, window.innerHeight)
  }
  window.addEventListener('resize', onResize)
  onResize()

  let elapsed = 0
  let lastScore = -1
  let announcedWin = false

  game.add({
    update: (delta) => {
      elapsed += delta
      world.update(elapsed)
      player.update(delta)
      if (player.score !== lastScore) {
        lastScore = player.score
        hud.setScore(player.score, WORLD.orbCount)
      }
      if (player.won && !announcedWin) {
        announcedWin = true
        hud.setCenter('¡Ganaste! Recolectaste todos los orbes')
      }
    },
  })

  game.start(() => {
    game.renderer.render(world.scene, player.camera)
  })

  window.addEventListener('beforeunload', () => {
    window.removeEventListener('resize', onResize)
    input.dispose()
    hud.dispose()
    player.dispose()
    world.dispose()
    game.dispose()
  })
}

start()
