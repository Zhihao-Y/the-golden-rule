import type { Dialogue, Speaker } from '../src/engine/dialogue'
import type { Companion, ForestAftermath, Character } from '../src/engine/story'

export const prologue = [
  'Long ago, there was a tree\nthat bore a single golden apple.',
  'It was said that only the most virtuous\ncould pluck it from its branch.',
  'Many had set out in search of it.\nNone had returned with it.',
  'And so, four more began their journey.',
]

function sequence(id: string, lines: readonly (readonly [Speaker | undefined, string, number?])[]): Dialogue {
  return {
    id,
    start: '1',
    nodes: Object.fromEntries(lines.map(([speaker, text, holdMs], index) => [
      String(index + 1),
      { speaker, text, holdMs, next: index + 1 < lines.length ? String(index + 2) : undefined },
    ])),
  }
}

// Approved Phase 03 text. Explicit blank lines mark pauses within a single node.
export const meetings = {
  white: [
    sequence('white', [
      ['pink', 'What should I call you?'],
      ['white', 'White.'],
      ['pink', 'Just White?'],
      ['white', 'Is that not enough?'],
      ['pink', 'Oh! No, that’s fine.\n\nI’m Pink!'],
      ['white', 'I can see that.'],
    ]),
  ],
  green: [
    sequence('green', [
      ['green', 'Hello, stranger!'],
      ['pink', 'Hello!'],
      ['green', 'Would you like an apple?'],
      ['pink', 'An apple?!'],
      ['green', 'A normal one.\n\nSorry to disappoint you.'],
      ['pink', 'Hehe.\n\nThank you!'],
    ]),
  ],
  violet: [
    sequence('violet', [
      ['violet', 'Can you fight?'],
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

export const forestAftermath: Record<ForestAftermath, Dialogue> = {
  first: sequence('first-victory', [
    ['green', 'We did it!'],
    ['violet', 'Speak for yourself. I nearly lost my coat.'],
    ['pink', 'Is everyone all right?'],
    ['little monster', 'Stay out of my forest!'],
  ]),
  shield: sequence('shield-victory', [
    ['pink', 'At least nobody got hurt.'],
    ['white', 'Nobody?'],
    ['pink', '...', 500],
    ['white', 'I counted four of us. Did you?'],
  ]),
  victory: sequence('victory', [['pink', 'We made it through.']]),
}

export const forestCompanions: Record<Companion, Dialogue> = {
  green: sequence('forest-green', [
    ['green', 'I found some berries! Here, have some.'],
    ['pink', 'Have you eaten any yourself?'],
    ['green', 'Oh. I almost forgot!'],
    ['pink', "Come on. Let's eat together."],
  ]),
  violet: sequence('forest-violet', [
    ['pink', "You've been checking the map this whole time."],
    ['violet', 'Someone has to.'],
    ['pink', "I'm glad you're here. Thank you."],
    ['violet', '...Anytime.'],
  ]),
  white: sequence('forest-white', [
    ['pink', 'Do you want to talk?'],
    ['white', 'Not particularly.'],
    ['pink', 'Can I stay?'],
    ['white', '...Of course.'],
  ]),
}

export function bondNotice(amount: number): Dialogue {
  return sequence('bond-notice', [[undefined, 'Your heart feels a little fuller.\nMAX HP +' + amount]])
}
