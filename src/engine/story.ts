export type Character = 'pink' | 'white' | 'green' | 'violet'
export const bondRewards = { green: 2, violet: 2, white: 3 } as const
export type Companion = keyof typeof bondRewards
export type Encounter = 1 | 2 | 3
export type ForestAftermath = 'first' | 'shield' | 'victory'

export type Stage = 'title' | 'selection' | 'prologue' | 'garden' | 'forest' | 'encounter'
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

export const story = {
  route: null as Character | null,
  stage: 'title' as Stage,
  flags: { ...initialFlags },
  victories: 0 as 0 | Encounter,
  bonded: new Set<Companion>(),
}

export function resetStory() {
  story.route = null
  story.stage = 'selection'
  story.flags = { ...initialFlags }
  story.victories = 0
  story.bonded.clear()
}

export function matches(flags: Flags, conditions?: Conditions) {
  return Object.entries(conditions ?? {}).every(([flag, value]) => flags[flag as Flag] === value)
}

export function nextEncounter(): Encounter | undefined {
  if (story.victories === 0) return 1
  if (story.victories === 1) return 2
  if (story.victories === 2) return 3
}
