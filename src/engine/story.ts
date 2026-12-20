export type Character = 'pink' | 'white' | 'green' | 'violet'
export type Encounter = 1 | 2 | 3 | 4 | 5
export type ForestAftermath = 'first' | 'second' | 'shield' | 'victory' | 'release' | 'retreat' | 'monster-return' | 'friendly'

export type Stage = 'title' | 'selection' | 'prologue' | 'garden' | 'forest' | 'encounter' | 'ending'
type Flag = 'talkedToWhite' | 'talkedToGreen' | 'talkedToViolet' |
  'partyAssembled' | 'gardenExitOpen' | 'firstEncounter'
export type Flags = Record<Flag, boolean>
export type Conditions = Partial<Flags>
export type StoryEvent = 'assembleParty' | 'openGardenExit'

export const meetingFlags = {
  white: 'talkedToWhite',
  green: 'talkedToGreen',
  violet: 'talkedToViolet',
} as const

const initialFlags: Flags = {
  talkedToWhite: false,
  talkedToGreen: false,
  talkedToViolet: false,
  partyAssembled: false,
  gardenExitOpen: false,
  firstEncounter: false,
}

export type Companion = Exclude<Character, 'pink'>
export const companions = ['white', 'green', 'violet'] as const

const recoveryState = () => ({
  rescueSeen: false,
  returnedToCamp: false,
  visited: new Set<Companion>(),
  accepted: new Set<Companion>(),
  autonomous: false,
})
const monsterState = () => ({ attempts: 0, talks: 0, reconciled: false, pathOpen: false })

export const story = {
  preview: false,
  recovery: recoveryState(),
  monster: monsterState(),
  route: null as Character | null,
  stage: 'title' as Stage,
  flags: { ...initialFlags },
  victories: 0 as 0 | Encounter,
  chapterEvents: new Set<string>(),
  careRewards: new Set<BondEvent>(),
}

export function resetStory() {
  story.route = null
  story.stage = 'selection'
  story.flags = { ...initialFlags }
  story.victories = 0
  story.recovery = recoveryState()
  story.monster = monsterState()
  story.chapterEvents.clear()
  story.careRewards.clear()
}

export function matches(flags: Flags, conditions?: Conditions) {
  return Object.entries(conditions ?? {}).every(([flag, value]) => flags[flag as Flag] === value)
}

export function nextEncounter(): Encounter | undefined {
  if (story.victories === 0) return 1
  if (story.victories === 1) return 2
  if (story.victories === 2) return 3
  if (story.victories === 3) return 4
  if (story.victories === 4) return 5
}

export const campBonds = ['P01-S08', 'P01-S09', 'P01-S10'] as const
export type BondEvent = typeof campBonds[number] | 'P01-S11'

export function pinkMaxHp() {
  let hp = 3
  for (const id of story.careRewards) hp += id === 'P01-S11' ? 1 : 2
  return Math.min(10, hp)
}
