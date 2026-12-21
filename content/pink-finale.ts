import { branch } from './pink-chapter'
import { sequence } from './script'
import type { Dialogue, Speaker } from '../src/engine/dialogue'

export const initialDeclaration = 'If it hurts you, it matters.'
export const finalDeclaration = 'No one should face their pain alone.'

type Line = readonly [Speaker | undefined, string]
const choice = (id: string, text: string, options: readonly [string, string][]): Dialogue => ({
  id,
  start: '1',
  nodes: { '1': { text, choices: options.map(([id, text]) => ({ id, text })) } },
})

export const retreat = sequence('white-retreat', [
  ['pink', 'White? WHITE!'],
  ['green', 'White!'],
  ['violet', 'Come on. Back to camp.'],
])
export const recovery = sequence('camp-recovery', [
  ['pink', "White, I'm so sorry."],
  ['green', "She's alright. I've got this."],
  ['violet', "Let's stay here for a bit."],
  ['white', "...I'll be fine."],
])
export const readyAgain = sequence('ready-again', [[undefined, 'Everyone is ready to leave again.']])
export const changedControls = choice('choose-control', 'Everyone has rested and recovered.', [
  ['auto', 'Let the others move on their own.'],
  ['manual', 'Keep controlling all four hearts.'],
])

function companion(id: string, intro: readonly Line[], options: readonly (readonly [string, Dialogue])[]) {
  return [
    branch(sequence(id, intro), options),
    branch(sequence(id + '-revisit', intro.slice(-1)), options),
  ] as const
}
export const recoveryTalks = {
  white: companion('recovery-white', [
    ['pink', "I really didn't want you to get hurt."],
    ['white', 'I know.'],
    ['pink', 'But I\'m strong. I can take it.'],
    ['white', 'So can I.'],
    ['white', "Sometimes we'll get hurt. That's alright."],
  ], [
    ["It's alright. I can handle it all.", sequence('handle', [['white', 'I know you can.'], ['white', "But you don't have to."]])],
    ['Well... I guess I could let you help.', sequence('help', [['white', 'Good.']])],
  ]),
  green: companion('recovery-green', [
    ['green', 'You look exhausted, Pink.'],
    ['pink', 'I just want everyone to be okay.'],
    ['green', "We're glad you're here."],
    ['green', "You don't have to take every hit for us."],
  ], [
    ["Really, I'm fine. I'll look after everyone.", sequence('handle', [['green', 'Okay... but let me know if you need a hand.']])],
    ['Okay. Maybe we can look after each other.', sequence('help', [['green', "I'd like that!"]])],
  ]),
  violet: companion('recovery-violet', [
    ['violet', 'Next time, let me handle my own part.'],
    ['pink', 'What if you get hurt?'],
    ['violet', "Then I'll deal with it."],
    ['violet', "You've got your own heart to look after, you know."],
  ], [
    ['I can keep all four of us safe.', sequence('handle', [['violet', "We'll see."]])],
    ["Alright. Let's give it a try.", sequence('help', [['violet', "That's more like it."]])],
  ]),
}

export const firstForestSound = sequence('forest-crow', [
  [undefined, 'A crow calls somewhere in the trees.'],
])
export const shieldHesitation = sequence('monster-hesitation', [
  ['little monster', '...', 400],
])
export const fourthEncounter = sequence('monster-fourth', [['little monster', 'Why do you keep coming back?']])

export const monsterOpenings = [
  sequence('monster-first', [
    ['little monster', "Stop! You're not getting past me!"],
    ['pink', 'But we only want to—'],
    ['little monster', "I don't want to hear it!"],
  ]),
  sequence('monster-second', [
    ['little monster', 'I told you not to come here.'],
    ['pink', 'You sound frightened.'],
    ['little monster', "I'm not frightened!"],
  ]),
]
export const monsterRebuff = sequence('monster-rebuff', [
  ['little monster', 'Just go away.'],
  ['pink', "Why won't you let us through?"],
])
export function monsterApology(hurt: boolean) {
  return sequence('monster-apology', [
    ['little monster', "Oh my God... I'm so sorry."],
    ['little monster', 'Are you all right?'],
    ['little monster', "I didn't mean to hurt you."],
    ['pink', hurt ? "I'm alright." : "We're alright."],
    ['pink', 'Are you?'],
    ['little monster', 'What?'],
    ['pink', "You don't look alright either."],
  ])
}

export const encounterChoice = choice('monster-choice', 'Little Monster is still here.', [
  ['fight', 'Fight'],
  ['talk', 'Try talking to him'],
])
export const monsterTalks = [
  sequence('monster-talk-1', [
    ['pink', 'Can we talk for a moment?'],
    ['little monster', 'Go away.'],
  ]),
  sequence('monster-talk-2', [
    ['pink', "You don't have to be scared of us."],
    ['little monster', "I'm not supposed to talk to you."],
    ['pink', 'Not supposed to?'],
  ]),
  sequence('monster-talk-3', [
    ['pink', 'Does it hurt when you fight us?'],
    ['little monster', 'It...'],
    ['little monster', 'Please. Just leave.'],
  ]),
  sequence('monster-talk-4', [
    ['pink', "We can stop fighting. I just want to know why you're here."],
    ['little monster', "It's my job to guard this road."],
    ['pink', 'Who do you work for?'],
    ['little monster', '...', 450],
    ['little monster', "I can't tell you."],
    ['pink', 'Why not?'],
    ['little monster', "Please. Don't ask.", 250],
    ['pink', 'Okay.'],
    ['little monster', 'If no one gets through, I get a bonus.'],
    ['little monster', "I need it. There hasn't been much work lately."],
    ['pink', "Oh. I didn't know."],
    ['little monster', "I didn't want anyone to get hurt!"],
    ['pink', 'I know. But we got hurt. And so did you.'],
    ['little monster', '...'],
    ['pink', "We're looking for the golden apple. We heard it might help this land."],
    ['pink', 'We just want things to get better for everyone here.'],
    ['little monster', 'Even for me?'],
    ['pink', 'Even for you.'],
    ['little monster', "...Alright. I'll let you through."],
    ['little monster', 'There goes my bonus, though.'],
    ['pink', 'Wait. Here.'],
    [undefined, 'You give him a little bracelet you made out of grass.'],
    ['pink', "It's not worth much. But it's for you."],
    ['little monster', "...Well. I suppose that's something."],
    ['pink', 'Little Monster... Is that your name?'],
    ['little monster', "Yeah. Little's my first name. Monster's my last name."],
    ['pink', 'Can I call you Little?'],
    ['little monster', 'Whatever.'],
    ['pink', 'Who gave you that name?'],
    ['little monster', 'Dunno. Someone passing by, I think.'],
    ['little monster', "They called me a little monster. I guess it stuck."],
    ['pink', "That doesn't sound like they put much thought into it."],
    ['little monster', "Oh, yeah? What's your name, then?"],
    ['pink', 'Pink.'],
    ['little monster', '...', 350],
    ['pink', '...', 350],
    ['little monster', 'Right.'],
    ['little monster', 'You can go.'],
    ['little monster', "But I've still got to make it look like I'm doing my job."],
    ['little monster', 'One last fight. Try to look frightened.'],
  ]),
]

export const monsterFarewell = sequence('monster-farewell', [
  ['little monster', "There. That looked convincing, didn't it?"],
  ['violet', 'Very.'],
  ['green', 'Almost terrifying.'],
  ['little monster', 'Good.'],
  ['little monster', 'Well. Off you go, then.', 450],
  ['little monster', 'Wait.'],
  ['little monster', "You'll come back, right?"],
  ['pink', 'Of course.'],
])
