import type { Character } from '../engine/story'
import type { Point } from '../engine/world'
import { arena, bulletHalf, directions, heartHalf, defaultHealth, party, type CombatConfig, type Edge } from './config'

type Heart = Point & { id: Character; hp: number }
export type Bullet = Point & { dx: number; dy: number; friendly?: boolean; trail?: Point[] }
export type Wave = (edge: Edge, index: number) => readonly number[] | undefined
type StepOptions = { spawn?: boolean; wave?: Wave; override?: Moves; friendly?: boolean; activeShot?: Bullet | false }

export type Moves = Partial<Record<Character, Point>>

const stationary = { x: 0, y: 0 }
const right = arena.x + arena.w
const bottom = arena.y + arena.h
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

// Swept impact time in the heart's frame of reference, in [0, 1].
// Expanding the heart by the bullet's half-size treats both as rectangles.
function impact(start: Point, end: Point) {
  let entry = 0
  let exit = 1
  for (const axis of ['x', 'y'] as const) {
    const extent = heartHalf[axis] + bulletHalf
    const shift = end[axis] - start[axis]
    if (!shift) {
      if (Math.abs(start[axis]) > extent) return Infinity
      continue
    }
    const near = (-extent - start[axis]) / shift
    const far = (extent - start[axis]) / shift
    entry = Math.max(entry, Math.min(near, far))
    exit = Math.min(exit, Math.max(near, far))
    if (entry > exit) return Infinity
  }
  return entry
}

export class CombatEngine {
  hearts: Heart[] = []
  bullets: Bullet[] = []
  paused = false
  hits = 0
  shots = 0
  lastHits: { bullet: Bullet; heart: Heart }[] = []
  private waveIndex = 0
  private waveProgress = 0

  constructor(public config: CombatConfig, private readonly random = Math.random) {
    this.resetHearts()
  }

  resetHearts() {
    this.hearts = party.map(({ id, x, y }) => ({ id, x, y, hp: defaultHealth }))
  }

  restart() {
    this.resetHearts()
    this.bullets = []
    this.hits = 0
    this.shots = 0
    this.lastHits = []
    this.waveIndex = 0
    this.waveProgress = 0
    this.paused = false
  }

  step(seconds: number, moves: Moves = {}, options: StepOptions = {}) {
    if (this.paused || seconds <= 0) return

    this.lastHits = []
    const starts = this.hearts.map(heart => ({ x: heart.x, y: heart.y }))
    for (const heart of this.hearts) {
      if (heart.hp === 0) continue
      const move = options.override?.[heart.id] ??
        (this.config.auto[heart.id] ? this.dodge(heart) : moves[heart.id] ?? stationary)
      const distance = this.config.heartSpeed * seconds / Math.max(1, Math.hypot(move.x, move.y))
      heart.x = clamp(heart.x + move.x * distance, arena.x + heartHalf.x, right - heartHalf.x)
      heart.y = clamp(heart.y + move.y * distance, arena.y + heartHalf.y, bottom - heartHalf.y)
    }

    const impacts: { bullet: Bullet; heart: Heart; time: number }[] = []
    const travel = this.config.bulletSpeed * seconds
    for (const bullet of this.bullets) {
      if (options.activeShot !== undefined && options.activeShot !== bullet) continue
      const heading = bullet.friendly ? this.steer(bullet, travel) : { x: bullet.dx, y: bullet.dy }
      const x = bullet.x + heading.x * travel
      const y = bullet.y + heading.y * travel
      if (bullet.friendly) {
        bullet.trail ??= []
        bullet.trail.push({ x: bullet.x, y: bullet.y })
        if (bullet.trail.length > 8) bullet.trail.shift()
      }
      this.hearts.forEach((heart, index) => {
        if (!heart.hp || bullet.friendly) return
        const time = impact(
          { x: bullet.x - starts[index].x, y: bullet.y - starts[index].y },
          { x: x - heart.x, y: y - heart.y },
        )
        if (time !== Infinity) impacts.push({ bullet, heart, time })
      })
      bullet.x = x
      bullet.y = y
    }
    // Resolve impacts in travel order, including across bullets. A heart that
    // reaches zero no longer intercepts subsequent bullets in this step.
    const spent = new Set<Bullet>()
    impacts.sort((a, b) => a.time - b.time)
    for (const { bullet, heart } of impacts) {
      if (spent.has(bullet) || !heart.hp) continue
      heart.hp = Math.max(0, heart.hp - this.config.damage)
      spent.add(bullet)
      this.hits++
      this.lastHits.push({ bullet, heart })
    }
    this.bullets = this.bullets.filter(bullet => !spent.has(bullet) &&
      bullet.x >= arena.x - bulletHalf && bullet.x <= right + bulletHalf &&
      bullet.y >= arena.y - bulletHalf && bullet.y <= bottom + bulletHalf)

    if (options.spawn === false) return
    this.waveProgress += seconds * this.config.frequency
    while (this.waveProgress >= 1) {
      this.waveProgress--
      this.spawnWave(options)
      this.waveIndex++
    }
  }

  incomingAt(id: Character, seconds: number) {
    const travel = this.config.bulletSpeed * seconds
    let priority = Infinity
    let target: Bullet | undefined
    for (const bullet of this.bullets) {
      if (bullet.friendly) continue
      let first: Character | undefined
      let earliest = Infinity
      for (const heart of this.hearts) {
        if (!heart.hp) continue
        const start = { x: bullet.x - heart.x, y: bullet.y - heart.y }
        const time = impact(start, { x: start.x + bullet.dx * travel, y: start.y + bullet.dy * travel })
        if (time < earliest) {
          first = heart.id
          earliest = time
        }
      }
      if (first === id && earliest < priority) {
        target = bullet
        priority = earliest
      }
    }
    return target
  }

  fire(bullet: Bullet) {
    this.shots++
    this.bullets.push(bullet)
    return bullet
  }

  private spawnWave({ wave, friendly }: StepOptions) {
    for (const edge of directions[this.config.direction].edges) {
      const horizontal = edge === 'left' || edge === 'right'
      const base = horizontal ? arena.y : arena.x
      const span = horizontal ? arena.h : arena.w
      const lanes = wave?.(edge, this.waveIndex) ?? [base + 12 + this.random() * (span - 24)]
      for (const lane of lanes) {
        this.fire({
          x: horizontal ? (edge === 'left' ? arena.x - bulletHalf : right + bulletHalf) : lane,
          y: horizontal ? lane : (edge === 'top' ? arena.y - bulletHalf : bottom + bulletHalf),
          dx: edge === 'left' ? 1 : edge === 'right' ? -1 : 0,
          dy: edge === 'top' ? 1 : edge === 'bottom' ? -1 : 0,
          friendly,
        })
      }
    }
  }

  private steer(bullet: Bullet, travel: number): Point {
    const lookahead = Math.max(35, travel + 20)
    let heading = { x: bullet.dx, y: bullet.dy }
    let best = -Infinity
    for (const angle of [0, .34, -.34, .66, -.66, 1, -1, 1.29, -1.29]) {
      const x = bullet.dx * Math.cos(angle) - bullet.dy * Math.sin(angle)
      const y = bullet.dx * Math.sin(angle) + bullet.dy * Math.cos(angle)
      let clearance = 24
      for (const heart of this.hearts) {
        const dx = heart.x - bullet.x
        const dy = heart.y - bullet.y
        const along = clamp(dx * x + dy * y, travel, lookahead)
        clearance = Math.min(clearance, Math.hypot(dx - x * along, dy - y * along))
      }
      const score = clearance - Math.abs(angle) * 8
      if (score > best) {
        best = score
        heading = { x, y }
      }
    }
    return heading
  }

  private dodge(heart: Heart): Point {
    let move = stationary
    let soonest = 0.45
    for (const bullet of this.bullets) {
      if (bullet.friendly) continue
      const horizontal = bullet.dx !== 0
      const primary = horizontal ? 'x' : 'y'
      const lateral = horizontal ? 'y' : 'x'
      const velocity = (horizontal ? bullet.dx : bullet.dy) * this.config.bulletSpeed
      const time = (heart[primary] - bullet[primary]) / velocity
      const offset = heart[lateral] - bullet[lateral]
      if (time < -0.04 || time > soonest || Math.abs(offset) >= heartHalf[lateral] + bulletHalf + 3) continue

      const min = arena[lateral] + heartHalf[lateral]
      const max = (horizontal ? bottom : right) - heartHalf[lateral]
      const preferred = offset < 0 ? -1 : 1
      const room = preferred < 0 ? heart[lateral] - min : max - heart[lateral]
      const sign = room < 14 ? -preferred : preferred
      move = horizontal ? { x: 0, y: sign } : { x: sign, y: 0 }
      soonest = time
    }
    return move
  }
}
