import Phaser from 'phaser'
import { game } from '../../content/game'
import { gardenDeparture, gardenIntroduction, gardenReminder, meetings, partyAssembly, sequence } from '../../content/script'
import { controls, dialogueInput, tapped, walk, type Keys } from '../engine/controls'
import { Conversation, chooseDialogue, type Dialogue } from '../engine/dialogue'
import { DialogueBox } from '../engine/dialogue-box'
import { colors, exitArrow, figure, positionFigure } from '../engine/pixels'
import { matches, meetingFlags, story, type StoryEvent } from '../engine/story'
import { gardenHint } from '../../content/exploration-hints'
import { canWalk, inside, type Point, type Rect } from '../engine/world'

const { garden } = game
const [player, ...npcs] = garden.characters
const obstacles = [...garden.beds, garden.fountain]
type NPC = typeof npcs[number]

export class GardenScene extends Phaser.Scene {
  private position: Point = { x: 0, y: 0 }
  private player!: Phaser.GameObjects.Graphics
  private keys!: Keys
  private box?: DialogueBox
  private contact?: NPC
  private blocked = new Set<string>()

  constructor() { super('Garden') }

  create() {
    story.stage = 'garden'
    this.box = undefined
    this.contact = undefined
    this.blocked.clear()
    const draw = ({ x, y, w, h }: Rect, color: number) => {
      this.add.rectangle(x, y, w, h, color).setOrigin(0)
    }
    draw(garden.border, colors.border)
    draw(garden.ground, colors.ground)
    garden.paths.forEach(path => draw(path, colors.path))
    garden.beds.forEach((bed, index) => {
      draw(bed, colors.flowerbed)
      for (let flower = 0; flower < 8; flower++) {
        const x = bed.x + 14 + flower % 4 * 34
        const y = bed.y + 14 + Math.floor(flower / 4) * 28
        const color = garden.characters[(flower + index) % garden.characters.length].color
        draw({ x, y, w: 4, h: 4 }, colors[color])
      }
    })
    draw(garden.fountain, colors.water)
    for (const npc of npcs) figure(this, npc.x, npc.y, npc.id)
    this.position = { x: player.x, y: player.y }
    this.player = figure(this, player.x, player.y, player.id).setDepth(1)
    this.keys = controls(this)
    if (story.flags.gardenExitOpen) this.showExit()
    if (!story.chapterEvents.has(gardenIntroduction.id) && !story.flags.gardenExitOpen) this.open(gardenIntroduction)
  }

  update(_time: number, delta: number) {
    const hint = tapped(this.keys, 'H')
    const input = dialogueInput(this.keys)
    if (this.box) {
      const events = this.box.update(input, delta)
      if (!this.box.conversation.node) this.finish(events ?? [])
      return
    }

    if (hint) { this.requestHint(); return }
    const step = walk(this.keys, delta)
    if (!step.x && !step.y) return
    const next = { x: this.position.x + step.x, y: this.position.y + step.y }
    if (!canWalk(next, garden.ground, obstacles)) return
    const contact = npcs.find(npc => this.touches(npc, next))
    if (contact && Math.abs(contact.x - next.x) < 14 && Math.abs(contact.y - next.y) < 22) return
    this.position = next
    positionFigure(this.player, next.x, next.y)
    for (const npc of npcs) {
      if (!this.touches(npc, next)) this.blocked.delete(npc.id)
    }
    if (contact && !this.blocked.has(contact.id)) {
      const dialogue = chooseDialogue(meetings[contact.id], story.flags)
      if (dialogue) {
        const flag = meetingFlags[contact.id]
        this.contact = contact
        this.open(story.flags.gardenExitOpen ? gardenReminder : story.flags[flag] ? dialogue : {
          ...dialogue,
          flags: { ...dialogue.flags, [flag]: true },
          events: [...(dialogue.events ?? []), 'assembleParty'],
        })
        return
      }
    }
    if (story.flags.gardenExitOpen && inside(next, garden.exit)) this.scene.start('Forest')
  }

  private touches(npc: NPC, point: Point) {
    return Math.abs(npc.x - point.x) <= 16 && Math.abs(npc.y - point.y) <= 24
  }

  private open(dialogue: Dialogue) {
    this.box = new DialogueBox(this, new Conversation(dialogue, story.flags))
  }

  private finish(events: readonly StoryEvent[]) {
    const id = this.box?.conversation.dialogue.id
    this.box = undefined
    if (id === gardenIntroduction.id) story.chapterEvents.add(id)
    if (this.contact) this.blocked.add(this.contact.id)
    this.contact = undefined
    for (const event of events) {
      if (event === 'assembleParty' && matches(story.flags, partyAssembly.conditions)) this.open(partyAssembly)
      if (event === 'openGardenExit') {
        story.flags.gardenExitOpen = true
        this.showExit()
        this.open(gardenDeparture)
      }
    }
  }

  requestHint() {
    if (!this.box) this.open(sequence('hint', [[undefined, gardenHint()]]))
  }

  private showExit() {
    const { y, h } = garden.exit
    this.add.rectangle(garden.ground.x + garden.ground.w, y, 6, h, colors.path).setOrigin(0)
    exitArrow(this, 432, y + h / 2, 1)
  }
}
