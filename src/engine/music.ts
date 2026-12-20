import Phaser from 'phaser'
import prophecy from '../../music/exports/golden-tree-prophecy/golden-tree-prophecy.wav?url'
import self from '../../music/exports/self/self.wav?url'
import fourHearts from '../../music/exports/four-hearts/four-hearts.wav?url'

const tracks: Record<string, string> = {
  MainMenu: prophecy, Selection: prophecy, Prologue: prophecy, ChapterEnding: prophecy,
  Garden: self, Forest: self,
  Battle: fourHearts, CombatSandbox: fourHearts,
}

export function mountMusic(game: Phaser.Game, parent: HTMLElement) {
  const audio = new Audio()
  audio.loop = true
  audio.volume = .65
  const control = document.createElement('button')
  control.className = 'game-music-toggle'
  control.type = 'button'
  control.textContent = 'PLAY MUSIC'
  control.setAttribute('aria-label', 'Play music')
  parent.append(control)

  let unlocked = false
  let muted = false
  let preview = false
  let current: string | undefined
  let pending = false
  let endingFade: number | undefined

  function caption() {
    const verb = unlocked && !muted ? 'Mute' : 'Play'
    control.textContent = verb.toUpperCase() + ' MUSIC'
    control.setAttribute('aria-label', verb + ' music')
  }

  function play() {
    if (!current || !unlocked || muted || preview || pending || !audio.paused) return
    pending = true
    const source = current
    audio.play().catch(() => {
      // Keep listening for user gestures if browser playback remains locked.
      if (current === source && !muted && !preview) {
        unlocked = false
        caption()
      }
    }).finally(() => { pending = false })
  }

  function sync() {
    const key = game.scene.getScenes(true)[0]?.sys.settings.key
    const track = key && tracks[key]
    if (track !== current) {
      audio.pause()
      current = track || undefined
      endingFade = key === 'ChapterEnding' ? performance.now() : undefined
      audio.volume = endingFade === undefined ? .65 : 0
      if (current) audio.src = current
      else audio.removeAttribute('src')
    }
    if (endingFade !== undefined) {
      audio.volume = .65 * Math.min(1, (performance.now() - endingFade) / 650)
      if (audio.volume === .65) endingFade = undefined
    }
    if (muted || preview) audio.pause()
    else play()
  }

  function unlock(event: Event) {
    if (!event.isTrusted || unlocked || event.target === control) return
    unlocked = true
    caption()
    sync()
  }

  control.addEventListener('click', event => {
    if (!event.isTrusted) return
    muted = unlocked && !muted
    unlocked = true
    caption()
    sync()
  })
  window.addEventListener('click', unlock)
  window.addEventListener('keydown', unlock)
  game.events.on(Phaser.Core.Events.POST_STEP, sync)
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    game.events.off(Phaser.Core.Events.POST_STEP, sync)
    window.removeEventListener('click', unlock)
    window.removeEventListener('keydown', unlock)
    audio.pause()
    audio.removeAttribute('src')
    control.remove()
  })
  return (open: boolean) => {
    preview = open
    sync()
  }
}
