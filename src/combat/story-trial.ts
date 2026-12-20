import { arena, heartHalf, bulletHalf, party } from './config'
import type { Bullet, Moves } from './engine'
import type { Point } from '../engine/world'
import { TrialSession } from './trials'

const still = { x: 0, y: 0 }
const horizontalReach = heartHalf.x + bulletHalf

export class StoryTrialSession extends TrialSession {
  rescued = false
  private resumed = false
  private interception?: { bullet: Bullet; position: Point }

  override retry() {
    super.retry()
    this.rescued = false
    this.interception = undefined
  }

  override select(...args: Parameters<TrialSession['select']>) {
    this.resumed = false
    super.select(...args)
  }

  resume(autonomous: boolean) {
    if (this.trial?.id !== 'B04') return
    this.resumed = true
    this.state = autonomous ? 'release' : 'manual'
    this.combat.config.frequency = this.trial.frequency
    this.combat.config.auto = { pink: false, white: autonomous, green: autonomous, violet: autonomous }
    this.retry()
  }

  override step(seconds: number, moves: Moves) {
    if (this.trial?.id !== 'B04' || this.resumed) return super.step(seconds, moves)
    if (this.result || this.combat.paused || this.rescued) return

    const [pink, white] = this.combat.hearts
    if (!this.interception && pink.hp === 1 && white.hp === 1) {
      const bullet = this.combat.incomingAt('pink', .38)
      if (bullet?.dx === -1 && bullet.dy === 0 && bullet.x > pink.x + horizontalReach) {
        this.interception = {
          bullet,
          position: { x: Math.min(pink.x + 24, arena.x + arena.w - heartHalf.x, bullet.x - 1), y: bullet.y },
        }
        // At the arena wall WHITE can still intercept from the edge of
        // PINK's collision lane. Use normal defeat if no space is available.
        if (this.interception.position.x <= pink.x) this.interception = undefined
      }
    }
    if (this.interception) {
      this.stepRescue(seconds, this.interception)
      return
    }

    // Ordinary hits do all damage. The manual half continues under pressure
    // until there is an actual lethal shot to intercept or the party loses.
    this.combat.config.frequency = this.trial.frequency + Math.min(3, Math.floor(this.elapsed / 4)) * .45
    this.combat.step(seconds, moves, {
      wave: (edge, index) => {
        const lanes = this.pattern(edge, index) ?? []
        return index >= 4 && index % (this.elapsed >= 12 ? 2 : 3) === 0 ? [...lanes, pink.y] : lanes
      },
    })
    this.elapsed += seconds
    if (this.combat.hearts.some(heart => !heart.hp)) this.result = 'Defeat'
  }

  private stepRescue(seconds: number, { bullet, position }: { bullet: Bullet; position: Point }) {
    const white = this.combat.hearts[1]
    const x = position.x - white.x
    const y = position.y - white.y
    const step = this.combat.config.heartSpeed * seconds
    const arrived = Math.hypot(x, y) <= .05
    const override: Moves = Object.fromEntries(party.map(({ id }) => [id, still]))
    if (!arrived) {
      const scale = Math.max(step, Math.hypot(x, y))
      override.white = { x: x / scale, y: y / scale }
    }
    this.combat.step(seconds, {}, { spawn: false, override, activeShot: arrived ? bullet : false })
    if (this.combat.bullets.includes(bullet)) return
    this.interception = undefined
    this.rescued = this.combat.lastHits.some(hit => hit.bullet === bullet && hit.heart.id === 'white') && white.hp === 0
    if (!this.rescued && this.combat.hearts.some(heart => !heart.hp)) this.result = 'Defeat'
  }
}
