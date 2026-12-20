import Phaser from 'phaser'
import hit from '../assets/sfx/hit.wav?url'
import death from '../assets/sfx/death.wav?url'
import victory from '../assets/sfx/victory.wav?url'
import { arena, bulletHalf, heartHalf, party } from '../combat/config'
import { type Moves } from '../combat/engine'
import { TrialSession } from '../combat/trials'
import { characterColors, colors, heart, label, monster } from '../engine/pixels'

const effects = { 'combat-hit': hit, 'combat-death': death, 'combat-victory': victory }

export const sandboxKey = 'CombatSandbox'

export class CombatSandboxScene extends Phaser.Scene {
  private keys!: Record<string, Phaser.Input.Keyboard.Key>
  private figures: Phaser.GameObjects.Graphics[] = []
  private ink!: Phaser.GameObjects.Graphics
  private message?: Phaser.GameObjects.Graphics
  private messageText = ''
  private timeLeft = 0

  constructor(readonly session: TrialSession, key = sandboxKey) { super(key) }

  preload() {
    for (const [key, url] of Object.entries(effects)) {
      if (!this.cache.audio.exists(key)) this.load.audio(key, url)
    }
  }

  create() {
    this.session.retry()
    this.timeLeft = 0
    this.message = undefined
    this.messageText = ''
    this.keys = this.input.keyboard!.addKeys(party.flatMap(member => member.keys).join(',')) as typeof this.keys
    this.add.graphics().fillStyle(colors.border).fillRect(arena.x, arena.y, arena.w, arena.h)
    label(this, this.battleTitle.toUpperCase(), 240, 12, true)
    if (this.session.trial?.id === 'B05') monster(this, 26, 108)
    this.ink = this.add.graphics().setDepth(2)
    this.figures = party.map(({ id }) => heart(this, 0, 0, characterColors[id]))
    this.renderArena()
  }

  update(_time: number, delta: number) {
    const moves: Moves = {}
    for (const { id, keys: [up, left, down, right] } of party) {
      const held = (key: string) => Number(this.keys[key].isDown)
      moves[id] = { x: held(right) - held(left), y: held(down) - held(up) }
    }
    const { combat } = this.session
    const hits = combat.hits
    const alive = combat.hearts.filter(heart => heart.hp > 0).length
    const result = this.session.result
    this.timeLeft += Math.min(delta, 50)
    while (this.timeLeft >= 10) {
      this.stepCombat(.01, moves)
      this.timeLeft -= 10
    }
    if (this.session.result === 'Victory' && result !== 'Victory' && this.announceVictory) this.playEffect('combat-victory')
    else if (combat.hearts.filter(heart => heart.hp > 0).length < alive) this.playEffect('combat-death')
    else if (combat.hits > hits) this.playEffect('combat-hit')
    this.renderArena()
  }

  protected get announceVictory() { return true }

  protected get battleTitle(): string { return this.session.trial?.title ?? 'Free Sandbox' }

  protected stepCombat(seconds: number, moves: Moves) {
    this.session.step(seconds, moves)
  }

  private playEffect(key: keyof typeof effects) {
    if (this.cache.audio.exists(key)) this.sound.play(key, { volume: .5 })
  }

  private renderArena() {
    const { combat } = this.session
    this.ink.clear()
    combat.hearts.forEach(({ id, hp, x, y }, index) => {
      const drawX = Math.round(x)
      const drawY = Math.round(y)
      this.figures[index].setPosition(drawX - heartHalf.x, drawY - heartHalf.y).setAlpha(hp ? 1 : 0.25)
      const capacity = this.session.hp[id]
      if (capacity) {
        const width = Math.min(30, capacity * 3)
        const barX = Math.round(drawX - width / 2)
        const barY = Math.min(drawY + 9, arena.y + arena.h - 2)
        this.ink.fillStyle(colors.background).fillRect(barX, barY, width, 2)
        if (hp) this.ink.fillStyle(characterColors[id]).fillRect(barX, barY, width * hp / capacity, 2)
      }
      if (combat.config.debug && hp) {
        this.ink.lineStyle(1, characterColors[id]).strokeRect(x - heartHalf.x, y - heartHalf.y, heartHalf.x * 2, heartHalf.y * 2)
      }
    })
    for (const bullet of combat.bullets) {
      if (bullet.trail) {
        this.ink.fillStyle(colors.apple, .38)
        for (const point of bullet.trail) this.ink.fillRect(Math.round(point.x), Math.round(point.y), 1, 1)
      }
      this.ink.fillStyle(colors.apple).fillRect(Math.round(bullet.x) - bulletHalf, Math.round(bullet.y) - bulletHalf, 4, 4)
      if (combat.config.debug) {
        this.ink.lineStyle(1, colors.text).strokeRect(bullet.x - bulletHalf, bullet.y - bulletHalf, bulletHalf * 2, bulletHalf * 2)
      }
    }

    const status = this.session.result === 'Victory' && !this.announceVictory ? 'PATH STILL BLOCKED' :
      this.session.result?.toUpperCase() ?? (combat.paused ? 'PAUSED' : '')
    if (status !== this.messageText) {
      this.message?.destroy()
      this.message = status ? label(this, status, 240, 245, true).setDepth(3) : undefined
      this.messageText = status
    }
  }
}
