import { maxHealth, party, restoreConfig, validateConfig } from '../combat/config'
import type { Trial, TrialSession, TrialState } from '../combat/trials'

type StorageSlot = Pick<Storage, 'getItem' | 'setItem'>
type Snapshot = {
  config: unknown
  hp: Partial<TrialSession['hp']>
  duration: number | null
  shieldWaves: number
  shieldLaneOffset: number
}

function key(trial?: Trial) {
  return 'the-golden-rule.dev-trial.v2.' + (trial?.id ?? 'sandbox')
}

function read(storage: StorageSlot, trial?: Trial): { state?: TrialState; setups?: Partial<Record<TrialState, Snapshot>> } {
  return JSON.parse(storage.getItem(key(trial)) ?? '{}') ?? {}
}

function bounded(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : fallback
}

export function savedState(storage: StorageSlot, trial?: Trial): TrialState | undefined {
  const { state } = read(storage, trial)
  if (trial?.id === 'B04' && (state === 'manual' || state === 'intervention' || state === 'release')) return state
  if (trial?.id === 'B05' && (state === 'hostile' || state === 'friendly')) return state
}

export function saveSetup(storage: StorageSlot, session: TrialSession) {
  const snapshot: Snapshot = {
    config: session.combat.config,
    hp: session.hp,
    duration: session.trial ? session.duration : null,
    shieldWaves: session.shieldWaves,
    shieldLaneOffset: session.shieldLaneOffset,
  }
  const { setups } = read(storage, session.trial)
  storage.setItem(key(session.trial), JSON.stringify({
    state: session.state,
    setups: { ...setups, [session.state]: snapshot },
  }))
}

export function restoreSetup(storage: StorageSlot, session: TrialSession) {
  const snapshot = read(storage, session.trial).setups?.[session.state]
  if (!snapshot) {
    const legacy = restoreConfig(storage, session.trial && session.trial.id + '.' + session.state)
    if (legacy) session.combat.config = legacy
    return Boolean(legacy)
  }

  session.combat.config = validateConfig(snapshot.config)
  for (const { id } of party) {
    session.setHp(id, bounded(snapshot.hp?.[id], 0, maxHealth, session.hp[id]))
  }
  session.duration = bounded(snapshot.duration, 3, 180, session.duration)
  session.shieldWaves = bounded(snapshot.shieldWaves, 1, 60, session.shieldWaves)
  session.shieldLaneOffset = bounded(snapshot.shieldLaneOffset, -48, 90, session.shieldLaneOffset)
  return true
}
