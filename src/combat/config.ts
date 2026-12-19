import type { Character } from '../engine/story'

export const arena = { x: 50, y: 38, w: 380, h: 194 }
export const heartHalf = { x: 7, y: 6 }
export const bulletHalf = 2
export const defaultHealth = 3
export const maxHealth = 100

export const party = [
  { id: 'pink', keys: ['UP', 'LEFT', 'DOWN', 'RIGHT'], hint: 'Arrows', x: 310, y: 90 },
  { id: 'white', keys: ['I', 'J', 'K', 'L'], hint: 'IJKL', x: 170, y: 90 },
  { id: 'green', keys: ['T', 'F', 'G', 'H'], hint: 'TFGH', x: 310, y: 180 },
  { id: 'violet', keys: ['W', 'A', 'S', 'D'], hint: 'WASD', x: 170, y: 180 },
] as const

export const directions = {
  left: { label: 'From left', edges: ['left'] },
  right: { label: 'From right', edges: ['right'] },
  top: { label: 'From top', edges: ['top'] },
  bottom: { label: 'From bottom', edges: ['bottom'] },
  horizontal: { label: 'Left + right', edges: ['left', 'right'] },
  vertical: { label: 'Top + bottom', edges: ['top', 'bottom'] },
  topLeft: { label: 'Top + left', edges: ['top', 'left'] },
  topRight: { label: 'Top + right', edges: ['top', 'right'] },
  bottomLeft: { label: 'Bottom + left', edges: ['bottom', 'left'] },
  bottomRight: { label: 'Bottom + right', edges: ['bottom', 'right'] },
  all: { label: 'All four edges', edges: ['left', 'right', 'top', 'bottom'] },
} as const
export type Direction = keyof typeof directions
export type Edge = (typeof directions)[Direction]['edges'][number]

export const sliders = {
  bulletSpeed: { label: 'Bullet speed (px/s)', min: 40, max: 400, step: 10, initial: 150 },
  frequency: { label: 'Waves per second', min: 0, max: 8, step: 0.25, initial: 2 },
  damage: { label: 'Damage per hit', min: 1, max: 10, step: 1, initial: 1 },
  heartSpeed: { label: 'Heart speed (px/s)', min: 40, max: 200, step: 10, initial: 100 },
} as const

type Setting = keyof typeof sliders
export type CombatConfig = Record<Setting, number> & {
  direction: Direction
  auto: Record<Character, boolean>
  debug: boolean
}

export function defaultConfig(): CombatConfig {
  return {
    bulletSpeed: sliders.bulletSpeed.initial, frequency: sliders.frequency.initial,
    damage: sliders.damage.initial, heartSpeed: sliders.heartSpeed.initial,
    direction: 'right', auto: { pink: false, white: false, green: false, violet: false }, debug: false,
  }
}

const cacheKey = 'the-golden-rule.dev-combat.v1'

export function saveConfig(storage: Pick<Storage, 'setItem'>, config: CombatConfig, scope?: string) {
  storage.setItem(scope ? cacheKey + '.' + scope : cacheKey, JSON.stringify(config))
}

export function restoreConfig(storage: Pick<Storage, 'getItem'>, scope?: string): CombatConfig | undefined {
  const saved = storage.getItem(scope ? cacheKey + '.' + scope : cacheKey)
  if (saved === null) return
  return validateConfig(JSON.parse(saved))
}

export function validateConfig(value: unknown): CombatConfig {
  const parsed = value as Partial<CombatConfig> | null
  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid combat configuration')
  const config = defaultConfig()
  for (const key of Object.keys(sliders) as Setting[]) {
    const value = parsed[key]
    if (typeof value === 'number' && Number.isFinite(value)) {
      const { min, max, step } = sliders[key]
      config[key] = Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step))
    }
  }
  const direction = parsed.direction
  if (direction && Object.hasOwn(directions, direction)) config.direction = direction
  for (const { id } of party) config.auto[id] = id !== 'pink' && parsed.auto?.[id] === true
  config.debug = parsed.debug === true
  return config
}

