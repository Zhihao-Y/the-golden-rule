import type { StoryTrialSession } from '../combat/story-trial'
import { campBonds, companions, resetStory, story } from '../engine/story'

export const checkpoints = {
  'after-b02': 'Story · After B02 victory',
  b03: 'Story · B03 — The Shield',
  b04: 'Story · Before B04',
  'white-rescue': 'Story · Before WHITE interception',
  recovery: 'Story · Camp recovery and conversations',
  released: 'Story · B04 second-half preparation',
  'monster-hostile': 'Story · B05 hostile encounter',
  'monster-short': 'Story · B05 hostile short trial',
  'monster-choice': 'Story · B05 choice after three encounters',
  'monster-talk-four': 'Story · B05 fourth talk',
  'friendly-barrage': 'Story · Friendly barrage',
  'north-exit': 'Story · North exit after reconciliation',
  'chapter-ending': 'Story · PINK chapter ending',
} as const

type Checkpoint = keyof typeof checkpoints

export function isCheckpoint(value: string | null): value is Checkpoint {
  return value !== null && Object.hasOwn(checkpoints, value)
}

export function prepareInterception(session: StoryTrialSession) {
  const [pink, white] = session.combat.hearts
  pink.hp = white.hp = 1
  // The normal collision path resolves this incoming shot.
  session.combat.fire({ x: pink.x + 48, y: pink.y, dx: -1, dy: 0 })
}

export function storyCheckpoint(checkpoint: Checkpoint) {
  resetStory()
  story.route = 'pink'
  story.victories = checkpoint === 'after-b02' || checkpoint === 'b03' ? 2 : 3
  Object.assign(story.flags, {
    talkedToWhite: true, talkedToGreen: true, talkedToViolet: true,
    partyAssembled: true, gardenExitOpen: true, firstEncounter: true,
  })
  for (const id of ['G00', 'P01-S00', 'P01-S01', 'P01-S02', 'P01-S03', 'P01-S05']) story.chapterEvents.add(id)
  if (checkpoint === 'after-b02') return { scene: 'Forest', data: { map: 'bramblewood', aftermath: 'second' } }

  for (const id of [...campBonds, 'P01-S11'] as const) {
    story.careRewards.add(id)
    story.chapterEvents.add(id)
  }
  for (const id of ['P01-S06', 'camp-division', 'P01-S07a', 'P01-S07b', 'P01-S12']) story.chapterEvents.add(id)
  if (story.victories === 3) {
    story.chapterEvents.add('P01-S13')
    story.chapterEvents.add('shield-bridge')
  }
  if (story.victories === 3 && checkpoint !== 'b04') story.chapterEvents.add('monster-fourth')
  if (checkpoint === 'recovery' || checkpoint === 'released' || checkpoint.startsWith('monster-') ||
    checkpoint === 'friendly-barrage' || checkpoint === 'north-exit' || checkpoint === 'chapter-ending') {
    story.recovery.rescueSeen = true
    if (checkpoint === 'recovery') return { scene: 'Forest', data: { map: 'camp', aftermath: 'retreat' } }
    story.recovery.returnedToCamp = true
    story.recovery.autonomous = true
    for (const id of companions) {
      story.recovery.visited.add(id)
      story.recovery.accepted.add(id)
    }
    if (checkpoint !== 'released') {
      story.victories = 4
      if (checkpoint === 'monster-hostile') return { scene: 'Battle', data: {} }
      story.monster.attempts = 3
      if (checkpoint === 'monster-short') {
        story.monster.talks = 1
        return { scene: 'Battle', data: { short: true } }
      }
      if (checkpoint === 'monster-choice') return { scene: 'Forest', data: { map: 'bramblewood', chooseMonster: true } }
      story.monster.talks = 3
      if (checkpoint === 'monster-talk-four') return { scene: 'Forest', data: { map: 'bramblewood', fourthTalk: true } }
      story.monster.talks = 4
      story.monster.reconciled = true
      if (checkpoint === 'chapter-ending' || checkpoint === 'north-exit') {
        story.victories = 5
        story.monster.pathOpen = true
        return checkpoint === 'north-exit' ?
          { scene: 'Forest', data: { map: 'bramblewood' } } : { scene: 'ChapterEnding', data: {} }
      }
    }
  }
  return { scene: 'Battle', data: { prepare: checkpoint === 'white-rescue' ? prepareInterception : undefined } }
}
