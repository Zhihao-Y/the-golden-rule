import type { Dialogue, Speaker } from '../src/engine/dialogue'
import type { Character } from '../src/engine/story'

export const prologue = [
  'Long ago, there was a tree\nthat bore a single golden apple.',
  'It was said that only the most virtuous\ncould pluck it from its branch.',
  'Many had set out in search of it.\nNone had returned with it.',
  'And so, four more began their journey.',
]

export function sequence(id: string, lines: readonly (readonly [Speaker | undefined, string, number?])[]): Dialogue {
  return {
    id,
    start: '1',
    nodes: Object.fromEntries(lines.map(([speaker, text, holdMs], index) => [
      String(index + 1),
      { speaker, text, holdMs, next: index + 1 < lines.length ? String(index + 2) : undefined },
    ])),
  }
}

export const gardenIntroduction = sequence('G00', [
  [undefined, 'Your journey begins here. Get to know your companions.'],
  [undefined, 'Use the arrow keys to move. Walk up to a companion to talk.'],
])

export const gardenDeparture = sequence('G02', [[undefined, 'Your little party is ready. Head east to begin your journey.']])
export const gardenReminder = sequence('garden-reminder', [['pink', "Come on. Let's head east."]])

export const meetings = {
  white: [
    sequence('white', [
      ['pink', "Hello! I'm Pink."],
      ['white', 'White. Nice to meet you.'],
      ['pink', 'What are you reading?'],
      ['white', 'A guide to the forest. We may need it.'],
      ['pink', 'Just White?'],
      ['white', 'Is that not enough?'],
    ]),
  ],
  green: [
    sequence('green', [
      ['green', "Hi! I'm Green. Are you coming with us?"],
      ['pink', "I am! I'm Pink."],
      ['green', 'Nice to meet you. This is going to be fun!'],
      ['green', 'Would you like an apple?'],
      ['pink', 'An apple?!'],
      ['green', 'A normal one.\n\nSorry to disappoint you.'],
      ['pink', 'Hehe.\n\nThank you!'],
    ]),
  ],
  violet: [
    sequence('violet', [
      ['violet', "You're here for the golden apple too?"],
      ['pink', "Yes. I'm Pink."],
      ['violet', 'Violet. Good to meet you.'],
      ['violet', 'So, can you fight?'],
      ['pink', 'What?'],
      ['violet', 'Can you cook?'],
      ['pink', 'Well…'],
      ['violet', 'Read a map?'],
      ['pink', 'I’m a very good listener!'],
      ['violet', '…\n\nExcellent.'],
    ]),
  ],
} satisfies Record<Exclude<Character, 'pink'>, readonly Dialogue[]>

export const partyAssembly: Dialogue = {
  ...sequence('party-assembly', [
    ['violet', 'Does everyone have everything?'],
    ['green', 'I have snacks!'],
    ['white', 'I have a book.'],
    ['violet', 'I have a plan.'],
    ['pink', 'And I have you three!'],
    ['violet', '…'],
    ['green', 'Awww.'],
    ['white', 'Shall we?'],
  ]),
  conditions: { talkedToWhite: true, talkedToGreen: true, talkedToViolet: true, partyAssembled: false },
  flags: { partyAssembled: true },
  events: ['openGardenExit'],
}
