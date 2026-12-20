import { campBonds, companions, meetingFlags, story } from '../src/engine/story'

export function gardenHint() {
  const remaining = Object.entries(meetingFlags).filter(([, flag]) => !story.flags[flag])
  if (!remaining.length) return 'Head east to begin your journey.'
  if (remaining.length === 1) {
    const name = remaining[0][0]
    return `Let's meet ${name[0].toUpperCase() + name.slice(1)} before we leave.`
  }
  return "Let's meet the others before we leave."
}

export function forestHint(atCamp: boolean) {
  const { chapterEvents: done, careRewards: earned, victories } = story
  if (story.monster.pathOpen) return 'The path is open. Continue east.'
  if (victories === 4) {
    if (story.monster.attempts >= 3) return story.monster.talks ?
      "Let's try talking to him again." : 'Maybe we can talk to him.'
    return 'The little monster is still in Bramblewood.'
  }
  if (victories === 3) {
    if (!story.recovery.rescueSeen) return "Let's head further into Bramblewood."
    const missing = companions.filter(id => !story.recovery.accepted.has(id))
      .map(id => id[0].toUpperCase() + id.slice(1))
    if (!missing.length) return "Let's return to Bramblewood."
    if (missing.length === 1) return `Let's talk to ${missing[0]}.`
    return "Let's talk to the others."
  }
  if (victories === 2 && earned.size === 4) {
    return "It's time to head back into Bramblewood."
  }
  if (!victories) return atCamp ? 'Follow the path into Bramblewood.' :
    'Explore the forest. Stay close to your companions.'
  if (!done.has('P01-S03')) return "Let's see how Green is doing back at camp."
  if (victories === 1) return "Let's return to the forest and see if we can handle the creature this time."
  if (!done.has('P01-S09')) return "White's hand is hurt. Let's see how we can help."
  const berries = done.has('P01-S07a')
  const nuts = done.has('P01-S07b')
  if (!berries || !nuts) {
    const ingredients = berries ? 'hazelnuts' : nuts ? 'moonberries' : 'moonberries and hazelnuts'
    return `Look for ${ingredients} in the forest.`
  }
  if (!done.has('P01-S08')) return "Green is preparing our meal at camp. Let's bring the berries and nuts."
  if (!done.has('P01-S10')) return 'Violet is preparing the campfire. Perhaps we can lend a hand.'
  const names = { 'P01-S08': 'Green', 'P01-S09': 'White', 'P01-S10': 'Violet', 'P01-S11': 'Green' } as const
  for (const id of [...campBonds, 'P01-S11'] as const) {
    if (done.has(id) && !earned.has(id)) return `Let's check in with ${names[id]} again.`
  }
  if (!done.has('P01-S11')) return "Everyone's gathering around the fire. Let's join them."
  return victories === 2 ? "It's time to head back into Bramblewood." : "Let's rest at camp."
}
