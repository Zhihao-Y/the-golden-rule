import Phaser from 'phaser'
import { game } from '../content/game'
import { BattleScene } from './scenes/BattleScene'
import { ChapterEndingScene } from './scenes/ChapterEndingScene'
import { ForestScene } from './scenes/ForestScene'
import { PrologueScene } from './scenes/PrologueScene'
import { GardenScene } from './scenes/GardenScene'
import { MainMenuScene } from './scenes/MainMenuScene'
import { SelectionScene } from './scenes/SelectionScene'
import { mountMusic } from './engine/music'

const parent = document.querySelector<HTMLElement>('#game')!
const zoom = () => Math.max(1, Math.floor(Math.min(
  parent.clientWidth / game.width, parent.clientHeight / game.height,
)))

document.title = game.name
parent.setAttribute('aria-label', game.name)
parent.style.backgroundColor = '#' + game.colors.background.toString(16)

const instance = new Phaser.Game({
  type: Phaser.AUTO,
  parent,
  width: game.width,
  height: game.height,
  backgroundColor: game.colors.background,
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, zoom: zoom() },
  scene: [MainMenuScene, SelectionScene, PrologueScene, GardenScene, ForestScene, BattleScene, ChapterEndingScene],
})
const setPreview = mountMusic(instance, parent)
const hint = document.createElement('button')
hint.type = 'button'
hint.className = 'game-hint-toggle'
hint.textContent = 'HINT [H]'
hint.hidden = true
parent.append(hint)

function exploring() {
  return instance.scene.getScenes(true).find(scene => scene instanceof GardenScene || scene instanceof ForestScene) as
    GardenScene | ForestScene | undefined
}

hint.addEventListener('click', () => {
  const scene = exploring()
  if (!scene) return
  scene.requestHint()
  if (!instance.canvas.hasAttribute('tabindex')) instance.canvas.tabIndex = -1
  instance.canvas.focus({ preventScroll: true })
})
instance.events.on(Phaser.Core.Events.POST_STEP, () => {
  hint.hidden = !exploring()
})
window.addEventListener('resize', () => instance.scale.setZoom(zoom()))

if (import.meta.env.DEV && new URLSearchParams(location.search).get('dev') === '1') {
  void import('./developer/mode').then(({ mountDeveloperMode }) => {
    const mount = () => mountDeveloperMode(instance, parent, () => instance.scale.setZoom(zoom()), setPreview)
    if (instance.isRunning) mount()
    else instance.events.once(Phaser.Core.Events.READY, mount)
  })
}
