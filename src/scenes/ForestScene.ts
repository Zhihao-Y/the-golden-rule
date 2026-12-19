import Phaser from 'phaser'
import { game } from '../../content/game'
import { bondNotice, forestAftermath, forestCompanions } from '../../content/script'
import { Conversation, type Dialogue } from '../engine/dialogue'
import { DialogueBox } from '../engine/dialogue-box'
import { controls, dialogueInput, walk, type Keys } from '../engine/controls'
import { colors, figure, monster, positionFigure } from '../engine/pixels'
import { bondRewards, nextEncounter, story, type Encounter, type ForestAftermath } from '../engine/story'
import { Trail } from '../engine/trail'
import { canWalk, type Point, type Rect } from '../engine/world'

const { forest } = game
const [pink, ...party] = game.garden.characters

type Arrival = { returning?: boolean; aftermath?: ForestAftermath }

export class ForestScene extends Phaser.Scene {
  private position!: Point
  private trail!: Trail
  private player!: Phaser.GameObjects.Graphics
  private followers: Phaser.GameObjects.Graphics[] = []
  private keys!: Keys
  private enteringBattle = false
  private marker?: Phaser.GameObjects.Graphics
  private companions: Point[] = []
  private blocked = new Set<number>()
  private box?: DialogueBox
  private completeDialogue?: () => void

  constructor() { super('Forest') }

  create(data?: Arrival) {
    story.stage = 'forest'
    this.enteringBattle = false
    this.marker = undefined
    this.box = undefined
    this.completeDialogue = undefined
    this.blocked.clear()
    this.keys = controls(this)
    this.position = { ...(data?.returning ? forest.return : forest.start) }
    this.trail = new Trail(this.position)
    const draw = ({ x, y, w, h }: Rect, color: number) =>
      this.add.rectangle(x, y, w, h, color).setOrigin(0)

    draw({ x: 8, y: 8, w: 464, h: 254 }, colors.border)
    draw(forest.ground, colors.ground)
    forest.paths.forEach(path => draw(path, colors.path))
    for (const grove of forest.groves) {
      draw(grove, colors.flowerbed)
      for (let y = grove.y + 14; y + 12 <= grove.y + grove.h; y += 30) {
        for (let x = grove.x + 14; x + 10 <= grove.x + grove.w; x += 28) {
          draw({ x: x - 6, y: y - 8, w: 16, h: 14 }, colors.border)
          draw({ x, y: y + 6, w: 4, h: 6 }, colors.ground)
        }
      }
    }

    this.player = figure(this, this.position.x, this.position.y, pink.id).setDepth(1)
    this.companions = this.trail.followers()
    this.followers = party.map((member, index) =>
      figure(this, this.companions[index].x, this.companions[index].y, member.id))

    if (data?.aftermath === 'first') {
      this.placeMonster(1)
      this.openDialogue(forestAftermath.first, () => this.placeMonster(nextEncounter()))
    } else {
      this.placeMonster(nextEncounter())
      if (data?.aftermath) this.openDialogue(forestAftermath[data.aftermath])
    }
  }

  update(_time: number, delta: number) {
    if (this.enteringBattle) return
    const input = dialogueInput(this.keys)
    if (this.box) {
      this.box.update(input, delta)
      if (!this.box.conversation.node) {
        this.box = undefined
        const complete = this.completeDialogue
        this.completeDialogue = undefined
        complete?.()
      }
      return
    }
    const step = walk(this.keys, delta)
    if (!step.x && !step.y) return
    const next = { x: this.position.x + step.x, y: this.position.y + step.y }
    if (!canWalk(next, forest.ground, forest.groves)) return
    this.position = next
    positionFigure(this.player, next.x, next.y)
    if (story.victories !== 2) {
      this.trail.record(next)
      this.trail.followers().forEach((point, index) => positionFigure(this.followers[index], point.x, point.y))
    } else if (this.tryCompanion(next)) return

    const encounter = nextEncounter()
    if (encounter && this.near(next, forest.encounters[encounter])) {
      this.enteringBattle = true
      story.flags.firstEncounter = true
      this.scene.start('Battle')
    }
  }

  private near(a: Point, b: Point) {
    return Math.abs(a.x - b.x) < 14 && Math.abs(a.y - b.y) < 18
  }

  private tryCompanion(position: Point) {
    for (const index of this.blocked) {
      if (!this.near(position, this.companions[index])) this.blocked.delete(index)
    }
    const contact = this.companions.findIndex((point, index) =>
      !this.blocked.has(index) && this.near(position, point))
    if (contact === -1) return false

    const { id } = party[contact]
    this.blocked.add(contact)
    this.openDialogue(forestCompanions[id], () => {
      if (story.bonded.has(id)) return
      story.bonded.add(id)
      this.openDialogue(bondNotice(bondRewards[id]))
    })
    return true
  }

  private placeMonster(encounter?: Encounter) {
    this.marker?.destroy()
    this.marker = undefined
    if (!encounter) return
    const { x, y } = forest.encounters[encounter]
    this.marker = monster(this, x, y)
  }

  private openDialogue(dialogue: Dialogue, complete?: () => void) {
    this.box = new DialogueBox(this, new Conversation(dialogue, story.flags))
    this.completeDialogue = complete
  }
}
