// Approved English lines from PINK_CHAPTER_SCRIPT_v1.md and PHASE_08_R1_PLAYTEST.md.
import type { Dialogue } from '../src/engine/dialogue'
import { sequence } from './script'

export function branch(base: Dialogue, options: readonly (readonly [string, Dialogue])[]): Dialogue {
  const last = Object.keys(base.nodes).at(-1)!
  const entries = options.map(([text, path], index) => {
    const prefix = String(index) + '-'
    const nodes = Object.fromEntries(Object.entries(path.nodes).map(([key, node]) => [
      prefix + key, { ...node, next: node.next && prefix + node.next },
    ]))
    return { choice: { text, next: prefix + path.start }, nodes }
  })
  return { ...base, nodes: {
    ...base.nodes,
    ...Object.assign({}, ...entries.map(entry => entry.nodes)),
    [last]: { ...base.nodes[last], choices: entries.map(entry => entry.choice) },
  } }
}

export const firstCamp = sequence('P01-S00', [
  ['green', "There's a river nearby. I can hear it."],
  ['violet', "Good. We have a place to come back to."],
  ['pink', "Should we leave our things here?"],
  ['white', "Only what we can afford to lose."],
  ['green', "I'll leave my terrible sense of direction."],
  ['violet', "Please do."],
  ['pink', "Come on, then. Let's find the apple!"],
  [undefined, 'Follow the path into Bramblewood.'],
])

export const firstVictory = sequence('P01-S02', [
  ['violet', "Now THAT was a fight!"],
  ['violet', "Not bad for our first day."],
  ['pink', "Is everyone alright?"],
  ['green', "I'm good! That was actually kind of fun."],
  ['green', "Can we do it again?"],
  ['white', "Preferably not."],
  ['white', "Silver ferns. Moonberries. White moss."],
  ['white', "We must be in Bramblewood."],
  ['pink', "You've been here before?"],
  ['white', "No. I've read about it."],
  ['white', "Those creatures spit hardened spores when disturbed. Nasty little things. They sting for hours."],
  ['white', "Stay away from the thicker bushes."],
  ['violet', "You read books about bushes?"],
  ['white', "You just got attacked by one."],
  ['green', "Can we go back to camp? I'm hungry."],
  ['pink', "Come on. Let's get everyone back in one piece."],
])

export const thanks = sequence('P01-S03', [
  ['green', "Hey, thanks for looking out for me back there."],
  ['green', "I nearly walked straight into one of those things."],
  ['pink', "I'm just glad you're okay."],
  ['green', "Still. You saved me a pretty nasty afternoon."],
  ['pink', "You would have done the same for me."],
  ['green', "Of course. We're friends now, aren't we?"],
  ['green', "I'll be here. Don't go too far!"],
])

export const secondEncounter = sequence('P01-S05', [
  ['little monster', "Don't come any closer!"],
  ['pink', 'Wait. Did you hear that?'],
  ['pink', 'It sounded like he was in pain.'],
  ['violet', "He's still blocking our way."],
  ['green', 'After what he just did to us?'],
  ['white', "Let's keep moving."],
  ['violet', "There it is again."],
  ['pink', "Everyone, stay close to me."],
  ['green', "We've got this!"],
  ['white', "Watch where the spores come from."],
])

export const creatureAttack = sequence('P01-S01', [
  ['little monster', "You'd better stay away from me!"],
  [undefined, 'A strange little creature springs from the bushes. It attacks!'],
])

export const secondVictory = sequence('P01-S06', [
  ['pink', 'We did it!'],
  ['violet', 'Much better.'],
  ['green', 'Right. Now I really am hungry.'],
])

export const division = sequence('camp-division', [
  ['violet', 'Right. We still need food for tonight.'],
  ['violet', "Green, come with me. Let's see what's in that river."],
  ['green', "Fish! I was hoping you'd say that."],
  ['violet', 'Pink, could you see what we can gather?'],
  ['pink', "Of course. I'll look for berries and nuts."],
  ['white', "I'll stay at camp. We should have something ready when you get back."],
  ['white', 'Moonberries are the blue ones. Avoid the red ones by the thorns.'],
  ['pink', 'Blue ones. Got it.'],
  [undefined, 'Look for moonberries and hazelnuts in Bramblewood.'],
])

export const mealOpening = branch(sequence('P01-S08', [
  ['pink', 'That smells wonderful.'],
  ['green', 'Just in time! I caught more than enough.'],
]), [
  ['Thank you for doing all this for us.', sequence('thanks', [['green', "Aw, Pink. I'm just glad you like it!"]])],
  ["You'd better not have eaten the best ones.", sequence('saved', [['green', "I haven't! I saved enough for everyone."]])],
  ['Good. I was getting hungry.', sequence('hungry', [['green', "Me too. Let's eat!"]])],
])

export const meal = sequence('P01-S08-prep', [
  ['pink', "Look what I found. Moonberries and hazelnuts."],
  ['green', "Moonberries! These are my favourite."],
  ['green', "My grandmother used to make a salad with them."],
  ['pink', "What else goes in it?"],
  ['green', "Nuts, honey... whatever we had, really."],
  ['green', "We never had much, but somehow there was always enough for one more person."],
  ['pink', "Let's make some for everyone."],
])

export const dinner = sequence('P01-S08-dinner', [
  ['violet', "That's a lot of fish."],
  ['green', "One for each of us!"],
  ['white', "And quite a few bones, if you're not careful."],
  ['violet', 'Are we sure those are moonberries?'],
  ['pink', 'White, would you check them for us?'],
  ['white', 'Yes. These are the right ones.'],
  ['pink', "Great. I'll have the first bite!"],
  ['pink', "...They're really good."],
  ['violet', 'Pass them over, then.'],
  ['violet', "...Sour."],
  ['green', "Good sour or bad sour?"],
  ['violet', "Pass it back. I need to make sure."],
  ['pink', "I think that's a compliment."],
])

export const firewood = sequence('P01-S10', [
  ['violet', "Could you hold that end?"],
  ['pink', "Of the log?"],
  ['violet', "Unless you know a lighter way to move a tree."],
  ['pink', "I think I can manage."],
])

export const stackedWood = sequence('P01-S10-stacked', [
  ['pink', "You always seem to know what to do."],
  ['violet', "Someone has to."],
  ['pink', "You don't have to do everything by yourself, though."],
  ['violet', "...I'll remember that."],
  ['violet', "Here. Sit down before GREEN eats the rest of the fish."],
])

export const stars = branch(sequence('P01-S11', [
  ['pink', "Look. You can see so many stars from here."],
  ['green', "I wonder if there are golden apples up there, too."],
  ['violet', "Don't give the trees any ideas."],
  ['pink', "What would you do if you actually found the apple?"],
  ['violet', "I'd bring it home."],
  ['violet', "Just imagine the look on everyone's faces."],
  ['green', "I'd plant it."],
  ['violet', "Plant it?!"],
  ['green', "Well, if there's only one golden apple, I'd rather there be a tree full of them."],
  ['pink', "What about you, White?"],
  ['white', "I'd like to know why it chose us."],
  ['green', "That's not really a wish."],
  ['white', "It is mine."],
  ['violet', "And you, Pink?"],
  ['pink', "I haven't decided yet."],
  ['pink', "I'd like all four of us to make it there, though."],
  ['green', "Then we should get some sleep."],
  ['white', "For once, I agree."],
]), [
  ["I'm glad we're all here together.", sequence('together', [['green', 'Me too.']])],
  ["Let's just get some sleep.", sequence('sleep', [['white', 'Good night, everyone.']])],
])

export const thirdEncounter = sequence('P01-S12', [
  ['pink', "Stay behind me this time."],
  ['violet', "Are you sure?"],
  ['pink', "I've got you."],
])

export const book = branch(sequence('P01-S04', [
  [undefined, "A small, weathered book rests on a stone. Its cover bears no title."],
]), [
  ['Open the book.', sequence('open', [
    [undefined, "The pages are covered in unfamiliar symbols. Between them are drawings of flowers, stars and creatures."],
    [undefined, "A pressed white flower falls into your lap."],
    ['white', "Ah. You've found it."],
    ['pink', "Sorry. I didn't mean to lose your place."],
    ['white', "It's alright. I know where I was."],
  ])],
  ['Leave it where it is.', sequence('leave', [
    [undefined, "You leave the book untouched."],
    ['white', "I thought I'd lost this."],
    ['pink', "It was right here."],
    ['white', "Thank you."],
  ])],
  ['Ask WHITE about it.', sequence('ask', [
    ['pink', "What are you reading?"],
    ['white', "Things people used to believe."],
    ['white', "Some of them have been forgotten for centuries."],
    ['pink', "Can you read all those symbols?"],
    ['white', "Not all. That's why I keep reading."],
  ])],
])

const helpWhite = sequence('help', [
  ['white', "You don't have to."],
  ['pink', 'I know. I want to.'],
  [undefined, 'You help White clean and cover the little scratch.'],
  ['white', '...Thank you, Pink.'],
])
const whiteChoices = [
  ['Let me help you clean it.', helpWhite],
  ["If you say so. Let's get going.", sequence('later', [['white', "Alright. I'll take care of it at camp."]])],
  ['You should have been more careful.', sequence('accident', [['white', 'Perhaps. Accidents do happen.']])],
] as const

export const nurse = branch(sequence('P01-S09', [
  ['pink', 'White, your hand!'],
  ['white', "One of the thorns caught it. It's nothing."],
  ['pink', 'Does it hurt?'],
  ['white', "A little. I'll be fine."],
]), whiteChoices)

export const whiteFollowup = branch(sequence('white-followup', [
  ['pink', "How's your hand?"],
  ['white', 'Still stings a little.'],
]), whiteChoices)

export const greenFollowup = branch(sequence('green-followup', [
  ['pink', 'I never thanked you for catching all those fish.'],
]), [
  ['It meant a lot to us.', sequence('thanks', [['green', "Aw, Pink. I'm just glad you like it!"]])],
  ["Anyway, what's for tomorrow?", sequence('tomorrow', [['green', "Let's see what we find."]])],
])

export const fishingTalk = branch(sequence('violet-fishing', [
  ['violet', "I couldn't catch a single fish today."],
  ['violet', 'Green made it look so easy.'],
  ['pink', '...', 500],
]), [
  ['That sounds frustrating. You still helped us a lot.', sequence('thanks', [
    ['violet', 'Well. Someone had to carry them back.'],
    ['violet', '...Thanks.'],
  ])],
  ["Maybe you're just not as good as Green.", sequence('fish', [['violet', 'I know. I was there.']])],
  ['Why are you always so competitive?', sequence('care', [['violet', "I like doing things well. What's wrong with that?"]])],
])

export const violetFollowup = branch(sequence('violet-followup', [['pink', 'About today...']]), [
  ["I didn't mean to make you feel worse. You did a lot for us today.", sequence('thanks', [['violet', '...Thanks.']])],
  ["It's only a fish.", sequence('fish', [['violet', 'I know. I was there.']])],
])

export const eveningFollowup = sequence('evening-followup', [['pink', "I'm really glad I met you all."]])

export const inspections = {
  tent: sequence('tent', [[undefined, 'Our little home in the forest. At least for tonight.']]),
  fire: sequence('fire', [[undefined, "A little fire. There's room for all four of us."]]),
  stone: sequence('reading-stone', [[undefined, "White's reading spot."]]),
  grill: sequence('grill', [[undefined, 'A small cooking fire.']]),
  fish: sequence('fish-grill', [[undefined, 'Fish roasting over the embers.']]),
  supplies: sequence('supplies', [[undefined, 'Wood, bandages and a few things for the road.']]),
  river: sequence('quiet-river', [[undefined, 'A clear little river runs through the forest.']]),
  fishingRiver: sequence('fishing-river', [[undefined, 'A clear little river. Green and Violet sometimes fish here.']]),
}

export const shieldVictory = sequence('P01-S13', [
  ['pink', "At least nobody got hurt."],
  ['white', "Nobody?"],
  ['pink', "...", 500],
  ['white', "I counted four of us. Did you?"],
])

export const ordinaryVictory = sequence('P01-S13', [
  ['pink', "We made it."],
  ['white', "All four of us."],
  ['white', "Let's keep it that way."],
])

export const campRevisits = {
  green: sequence('green-revisit', [['green', "I'll be here. Don't go too far!"]]),
  book: sequence('book-revisit', [['white', "Give me a moment. I'm almost at the end of this page."]]),
  missingFood: sequence('missing-food', [['green', "Have you seen any nuts or moonberries? They would go nicely with these."]]),
  meal: sequence('meal-revisit', [['green', "There's still some salad left, if you want any."]]),
  firewood: sequence('firewood-revisit', [['violet', 'That should keep the fire going all night.']]),
}

export const fieldNotes = {
  moonberries: { id: 'P01-S07a', label: 'Moonberries', intro: sequence('P01-S07a', [
  [undefined, "Little blue berries grow beneath the silver leaves."],
]), pick: 'Pick a handful.', leave: 'Leave them for now.', after: 'You gathered moonberries.', repeat: 'You already have enough berries for everyone.' },
  hazelnuts: { id: 'P01-S07b', label: 'Hazelnuts', intro: sequence('P01-S07b', [
  [undefined, "A few hazelnuts lie among the roots."],
]), pick: 'Gather the nuts.', leave: 'Leave them for now.', after: 'You gathered hazelnuts.', repeat: 'You already have a pocketful of nuts.' },
  silverleaf: { id: 'P01-S07c', label: 'Silverleaf', intro: sequence('P01-S07c', [
  [undefined, "A soft silver leaf grows beside the stones."],
  [undefined, "WHITE mentioned that these soothe spore stings."],
]), pick: 'Gather some silverleaf.', leave: 'Leave it for now.', after: 'You gathered silverleaf.', repeat: 'There is enough silverleaf in your bag.' },
} as const

export const river = sequence('P01-S07d', [
  [undefined, "The water is surprisingly clear. Something flickers beneath the surface."],
  [undefined, "There are little footprints in the mud, and a much larger set beside them."],
])

export function gather(note: typeof fieldNotes[keyof typeof fieldNotes], collected: boolean): Dialogue {
  if (collected) return sequence(note.id, [[undefined, note.repeat]])
  const last = Object.keys(note.intro.nodes).at(-1)!
  return { ...note.intro, nodes: {
    ...note.intro.nodes,
    [last]: { ...note.intro.nodes[last], choices: [
      { text: note.pick, next: 'picked' }, { text: note.leave },
    ] },
    picked: { text: note.after },
  } }
}

export const chapterHints = {
  departure: 'Follow the path into Bramblewood.',
  deeper: 'Continue deeper into Bramblewood.',
}

export function hpNotice(amount: number): Dialogue {
  return sequence('hp-notice', [
    [undefined, 'A warm feeling fills your heart.'],
    [undefined, 'Maximum HP +' + amount],
  ])
}

export const shieldBridge = sequence('shield-bridge', [
  ['white', "You don't have to take every hit, Pink."],
  ['pink', "It's alright. I can handle it now."],
  ['white', '...'],
])

export const releaseVictory = sequence('P01-S15', [
  ['pink', "I didn't know you could do that."],
  ['green', 'Well, you never really gave me a chance.'],
  ['violet', 'Next time, try not to take all the hits yourself.'],
  ['pink', "I'll try."],
  ['white', 'Good. I would prefer not to have to carry you back.'],
])
