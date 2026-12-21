import { arena, bulletHalf, defaultConfig, defaultHealth, heartHalf, maxHealth, party, type CombatConfig, type Edge } from './config'
import { CombatEngine, type Moves } from './engine'
import type { Character } from '../engine/story'

export const trials = [
  { id: 'B01', title: 'First Steps', duration: 15, speed: 50, frequency: .5, direction: 'right' },
  { id: 'B02', title: 'Getting Better', duration: 30, speed: 50, frequency: .75, direction: 'right' },
  { id: 'B03', title: 'The Shield', duration: 14, speed: 100, frequency: 1, direction: 'right' },
  { id: 'B04', title: 'Let Go', duration: 22, speed: 135, frequency: 1.75, direction: 'right' },
  { id: 'B05', title: 'The Little Monster', duration: 24, speed: 145, frequency: 2.5, direction: 'right' },
] as const

export type Trial = (typeof trials)[number]
export type TrialState = 'manual' | 'intervention' | 'release' | 'hostile' | 'friendly'
const stationary = { x: 0, y: 0 }
const horizontal = (edge: Edge) => edge === 'left' || edge === 'right'
const pick = (values: number[], index: number) => values[index % values.length]

export class TrialSession {
  trial?: Trial
  state: TrialState = 'manual'
  result?: 'Victory' | 'Defeat'
  elapsed = 0
  duration = Infinity
  shieldWaves = 9
  shieldLaneOffset = 0
  hp = this.startingHp()
  intervention: 'waiting' | 'moving' | 'fired' | 'intercepted' | 'missed' = 'waiting'
  private shot?: ReturnType<CombatEngine['fire']>

  constructor(readonly combat: CombatEngine) {}

  private startingHp(hp = defaultHealth): Record<Character, number> {
    return { pink: hp, white: hp, green: hp, violet: hp }
  }

  select(trial?: Trial, state: TrialState = trial?.id === 'B05' ? 'hostile' : 'manual') {
    const compare = trial?.id === 'B04' && trial === this.trial
    const previous = this.combat.config
    const hp = this.hp
    const duration = this.duration
    this.trial = trial
    this.state = state
    this.hp = this.startingHp()
    this.duration = trial?.duration ?? Infinity
    this.shieldWaves = 9
    this.shieldLaneOffset = 0
    const config = defaultConfig()
    if (trial) this.applyPreset(trial, state, config)
    this.combat.config = compare ? { ...previous, auto: config.auto } : config
    if (compare) {
      this.hp = hp
      this.duration = duration
    }
    this.retry()
  }

  private applyPreset(trial: Trial, state: TrialState, config: CombatConfig) {
    config.bulletSpeed = trial.speed
    config.frequency = trial.frequency
    config.direction = trial.direction
    if (state === 'friendly') {
      config.bulletSpeed = 115
      config.frequency = 1
      this.duration = 9
    }
    if (state === 'release' || state === 'hostile' || state === 'friendly') {
      config.auto = { pink: false, white: true, green: true, violet: true }
    }
  }

  resetHearts() {
    this.combat.resetHearts()
    for (const heart of this.combat.hearts) heart.hp = this.hp[heart.id]
  }

  setHp(id: Character, value: number) {
    const hp = Math.max(0, Math.min(maxHealth, Math.round(value)))
    this.hp[id] = hp
    const heart = this.combat.hearts.find(heart => heart.id === id)
    if (heart) heart.hp = hp
  }

  retry() {
    this.elapsed = 0
    this.result = undefined
    this.intervention = 'waiting'
    this.shot = undefined
    this.combat.restart()
    this.resetHearts()
    if (this.state === 'intervention') {
      // Staging the attempt gives WHITE a clear approach to the shot lane.
      Object.assign(this.combat.hearts[1], { x: party[0].x + 39, y: 160 })
    }
  }

  triggerIntervention() {
    if (this.state !== 'intervention' || this.intervention !== 'waiting') return
    this.intervention = 'moving'
  }

  step(seconds: number, moves: Moves) {
    if (this.combat.paused || this.result) return
    if (!this.trial) {
      this.combat.step(seconds, moves)
      this.elapsed += seconds
      return
    }

    if (this.state === 'intervention' && this.elapsed >= .8) this.triggerIntervention()
    const staged = this.state === 'intervention' &&
      ['waiting', 'moving', 'fired'].includes(this.intervention)
    if (staged) this.stepIntervention(seconds)
    else this.combat.step(seconds, moves, { wave: (edge, index) => this.pattern(edge, index), friendly: this.state === 'friendly' })
    this.elapsed = Math.min(this.duration, this.elapsed + seconds)

    if (this.combat.hearts.some(heart => heart.hp === 0)) this.result = 'Defeat'
    else if (this.elapsed >= this.duration - 1e-7) this.result = 'Victory'
  }

  private stepIntervention(seconds: number) {
    const [pink, white] = this.combat.hearts
    const options = {
      wave: () => [],
      override: Object.fromEntries(party.map(({ id }) => [id, stationary])) as Moves,
    }
    if (this.intervention === 'moving') {
      const dy = pink.y - white.y
      if (Math.abs(dy) <= .5) {
        this.shot = this.combat.fire({ x: white.x + 36, y: pink.y, dx: -1, dy: 0 })
        this.intervention = 'fired'
      } else {
        options.override.white = { x: 0, y: Math.sign(dy) * Math.min(1,
          Math.abs(dy) / (this.combat.config.heartSpeed * seconds)) }
      }
    }
    this.combat.step(seconds, {}, options)
    if (this.intervention === 'fired' && this.shot && !this.combat.bullets.includes(this.shot)) {
      const hit = this.combat.lastHits.find(hit => hit.bullet === this.shot)
      this.intervention = hit?.heart.id === 'white' ? 'intercepted' : 'missed'
    }
  }

  protected pattern(edge: Edge, index: number): readonly number[] | undefined {
    switch (this.trial?.id) {
      case 'B01':
        return [horizontal(edge) ? pick([72, 144, 92, 124], index) : pick([100, 180, 240, 360], index)]
      case 'B02':
      case 'B03': {
        if (this.trial.id === 'B03' && index >= this.shieldWaves) return []
        const lanes = horizontal(edge)
          ? [pick([82, 108, 140, 170, 194, 224], index), pick([62, 76, 90, 126, 181, 214], index)]
          : [pick([82, 144, 220, 298, 382, 412], index), pick([112, 170, 256, 310, 338, 398], index)]
        if (this.trial.id === 'B02') return lanes
        const start = horizontal(edge) ? arena.y : arena.x
        const span = horizontal(edge) ? arena.h : arena.w
        return lanes.map(lane => Math.max(start + bulletHalf,
          Math.min(start + span - bulletHalf, lane + this.shieldLaneOffset)))
      }
      case 'B04':
        return horizontal(edge)
          ? [pick([54, 114, 172, 78, 138, 202], index), pick([184, 224, 90, 154, 208, 66], index)]
          : [pick([70, 160, 270, 350, 410, 120], index), pick([315, 400, 105, 215, 285, 375], index)]
      case 'B05': {
        const across = horizontal(edge)
        if (this.state === 'friendly') {
          return index < 4 ? [across ? pick([90, 180, 90, 180], index) : pick([170, 310, 170, 310], index)] : []
        }
        const axis = across ? 'y' : 'x'
        const extent = heartHalf[axis] + bulletHalf + 3
        const lanes = across
          ? [pick([54, 116, 145, 159, 199, 219], index), pick([205, 72, 128, 214, 58, 107], index)]
          : [pick([74, 138, 206, 266, 348, 406], index), pick([370, 104, 247, 400, 194, 285], index)]
        // A stationary heart at its initial position is outside both the
        // hitbox and the auto-dodge trigger for every supported edge.
        return lanes.filter(lane => party.every(spawn => Math.abs(spawn[axis] - lane) > extent))
      }
      default:
        return undefined
    }
  }
}
