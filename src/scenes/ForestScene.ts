import Phaser from 'phaser'
import { bramblewood, camp, chapterGround } from '../../content/bramblewood'
import { forestHint } from '../../content/exploration-hints'
import { sequence } from '../../content/script'
import * as finale from '../../content/pink-finale'
import * as script from '../../content/pink-chapter'
import { drawChapterMap, drawOpenNorth, type ChapterMap } from '../engine/chapter-map'
import { Conversation, type Dialogue } from '../engine/dialogue'
import { DialogueBox } from '../engine/dialogue-box'
import { controls, dialogueInput, tapped, walk, type Keys } from '../engine/controls'
import { colors, figure, label, monster, positionFigure } from '../engine/pixels'
import { campBonds, companions as party, nextEncounter, pinkMaxHp, story, type BondEvent, type Companion, type ForestAftermath } from '../engine/story'
import { Trail } from '../engine/trail'
import { canWalk, inside, type Point, type Rect } from '../engine/world'

const { chapterEvents: completed } = story

type Arrival = { map?: ChapterMap; returning?: boolean; aftermath?: ForestAftermath; firstThree?: boolean; hurt?: boolean; chooseMonster?: boolean; fourthTalk?: boolean }
type Target = { point: Point; label: string; activate: () => void }

export class ForestScene extends Phaser.Scene {
  private map: ChapterMap = 'camp'
  private position!: Point
  private trail?: Trail
  private player!: Phaser.GameObjects.Graphics
  private companions: Phaser.GameObjects.Graphics[] = []
  private obstacles: Rect[] = []
  private keys!: Keys
  private leaving = false
  private box?: DialogueBox
  private completeDialogue?: (lastNode: string, choice?: string) => void
  private creature?: Phaser.GameObjects.Graphics
  private prompt?: Phaser.GameObjects.Graphics
  private promptText = ''

  constructor() { super('Forest') }

  create(data?: Arrival) {
    story.stage = 'forest'
    this.map = data?.map ?? 'camp'
    this.leaving = false
    this.box = this.completeDialogue = this.prompt = this.trail = undefined
    this.promptText = ''
    this.creature = undefined
    this.keys = controls(this)
    this.obstacles = drawChapterMap(this, this.map, completed.has(script.division.id), story.monster.pathOpen)
    const atCamp = this.map === 'camp'
    const arrival = atCamp ? (data?.returning ? camp.arrival : camp.start) :
      (data?.aftermath || data?.chooseMonster || data?.fourthTalk ? bramblewood.returning : bramblewood.arrival)
    this.position = { ...arrival }
    this.player = figure(this, arrival.x, arrival.y, 'pink').setDepth(1)
    if (!atCamp && !data?.aftermath && story.victories < 2) {
      this.trail = new Trail(this.position, 'east')
    }
    const positions = atCamp ? (story.victories ? camp.companions : camp.firstParty) :
      (data?.aftermath ? bramblewood.aftermathParty : this.trail?.followers() ?? [])
    this.companions = positions.map((point, index) =>
      figure(this, point.x, point.y, party[index]).setDepth(1))

    if (atCamp && story.recovery.rescueSeen && !story.recovery.returnedToCamp) {
      this.recoverAtCamp()
    } else if (atCamp && !completed.has(script.firstCamp.id)) {
      this.openOnce(script.firstCamp)
    } else if (!atCamp) {
      if (nextEncounter() || data?.aftermath === 'friendly') this.placeCreature()
      if (data?.chooseMonster) this.chooseMonster()
      else if (data?.fourthTalk) this.talkToMonster()
      else if (data?.aftermath) this.afterBattle(data)
    }
  }

  update(_time: number, delta: number) {
    if (this.leaving) return
    const hint = tapped(this.keys, 'H')
    const input = dialogueInput(this.keys)
    if (this.box) {
      const conversation = this.box.conversation
      const last = conversation.nodeId!
      this.box.update(input, delta)
      if (!this.box.conversation.node) {
        this.box = undefined
        const complete = this.completeDialogue
        this.completeDialogue = undefined
        complete?.(last, conversation.lastChoice)
      }
      return
    }

    if (hint) { this.requestHint(); return }
    const step = walk(this.keys, delta)
    const next = { x: this.position.x + step.x, y: this.position.y + step.y }
    if ((step.x || step.y) && (canWalk(next, chapterGround, this.obstacles) ||
      (this.map === 'bramblewood' && story.monster.pathOpen && canWalk(next, bramblewood.northPassage, this.obstacles)))) {
      this.movePlayer(next)
      this.trail?.record(next)
      this.trail?.followers().forEach((point, index) =>
        positionFigure(this.companions[index], point.x, point.y))
      if (this.tryPassage()) return
    }

    if (!this.recoveryPending && this.map === 'camp' && story.victories && !completed.has(script.thanks.id) &&
      this.near(camp.companions[1], 22)) {
      this.openOnce(script.thanks)
      return
    }

    const target = this.nearestTarget()
    if (target && input.confirm) target.activate()
    else this.showPrompt(target ? target.label + '  [Z / ENTER]' : this.wayfinding())
  }

  private tryPassage() {
    const atCamp = this.map === 'camp'
    if (inside(this.position, atCamp ? camp.exit : bramblewood.exit)) {
      this.goTo(atCamp ? 'bramblewood' : 'camp')
      return true
    }
    if (!atCamp && story.monster.pathOpen && inside(this.position, bramblewood.northExit)) {
      this.leaving = true
      this.cameras.main.fadeOut(400)
      this.time.delayedCall(400, () => this.scene.start('ChapterEnding'))
      return true
    }
    const encounter = nextEncounter()
    if (atCamp || !encounter || !this.near(bramblewood.monster, 17)) return false
    if (encounter === 4 && this.recoveryPending) return false
    if (encounter === 5) this.approachMonster()
    else {
      const introduction = [script.creatureAttack, script.secondEncounter, script.thirdEncounter, finale.fourthEncounter][encounter - 1]
      if (completed.has(introduction.id)) this.startBattle()
      else {
        if (encounter === 2 && this.creature) this.tweens.add({ targets: this.creature, y: 4, yoyo: true, duration: 120 })
        this.openOnce(introduction, () => this.startBattle())
      }
    }
    return true
  }

  private get recoveryPending() {
    return story.victories === 3 && story.recovery.rescueSeen && story.recovery.accepted.size < 3
  }

  private startBattle(short = false) {
    this.leaving = true
    story.flags.firstEncounter = true
    completed.add('P01-S01')
    this.scene.start('Battle', { short })
  }

  private placeCreature() {
    this.creature?.destroy()
    this.creature = monster(this, bramblewood.monster.x, bramblewood.monster.y)
  }

  private afterBattle(data: Arrival) {
    switch (data.aftermath) {
      case 'first':
        this.creature?.destroy()
        this.openOnce(finale.firstForestSound, () => this.openOnce(script.firstVictory, () => this.goTo('camp')))
        break
      case 'second':
        this.openOnce(script.secondVictory, () => {
          this.openDialogue(script.nurse, last => {
            completed.add(script.nurse.id)
            this.reward('P01-S09', this.supportive(last), () => {
              this.openOnce(script.division, () => {
                this.companions.forEach(member => member.destroy())
                this.companions = []
                this.placeCreature()
              })
            })
          })
        })
        break
      case 'release':
        this.openOnce(script.releaseVictory, () => this.goTo('camp'))
        break
      case 'victory':
      case 'shield':
        this.openOnce(data.aftermath === 'shield' ? script.shieldVictory : script.ordinaryVictory, () => {
          if (this.creature) this.tweens.add({ targets: this.creature, y: -16, alpha: 0, delay: 600, duration: 450 })
          this.openOnce(finale.shieldHesitation, () => this.openOnce(script.shieldBridge, () => this.goTo('camp')))
        })
        break
      case 'monster-return':
        if (story.monster.attempts === 1 && data.firstThree) this.openOnce(finale.monsterRebuff)
        else if (story.monster.attempts === 3) {
          if (data.firstThree) this.openOnce(finale.monsterApology(Boolean(data.hurt)), () => this.chooseMonster())
          else this.chooseMonster()
        }
        break
      case 'friendly':
        this.openOnce(finale.monsterFarewell, () => this.openNorth())
        break
    }
  }

  private recoverAtCamp() {
    this.cameras.main.fadeIn(300)
    this.movePlayer(camp.firePlayer)
    positionFigure(this.companions[0], 142, 136)
    positionFigure(this.companions[1], 162, 138)
    positionFigure(this.companions[2], 324, 181)
    const bandage = this.add.graphics().setDepth(1).fillStyle(colors.text).fillRect(146, 140, 4, 2)
    this.openOnce(finale.recovery, () => {
      bandage.destroy()
      story.recovery.returnedToCamp = true
      camp.companions.forEach((point, index) => positionFigure(this.companions[index], point.x, point.y))
    })
  }

  private checkIn(id: Companion) {
    const recovery = story.recovery
    const dialogue = finale.recoveryTalks[id][recovery.visited.has(id) ? 1 : 0]
    this.openDialogue(dialogue, last => {
      recovery.visited.add(id)
      if (!last.startsWith('1-')) return
      recovery.accepted.add(id)
      if (recovery.accepted.size === 3) this.openOnce(finale.readyAgain)
    })
  }

  private approachMonster() {
    const { attempts, reconciled } = story.monster
    if (reconciled) this.startBattle()
    else if (attempts >= 3) this.chooseMonster()
    else {
      const dialogue = finale.monsterOpenings[attempts]
      if (dialogue && !completed.has(dialogue.id)) this.openOnce(dialogue, () => this.startBattle())
      else this.startBattle()
    }
  }

  private chooseMonster() {
    this.openDialogue(finale.encounterChoice, (_last, choice) => {
      if (choice === 'talk') this.talkToMonster()
      else this.startBattle()
    })
  }

  private talkToMonster() {
    const index = story.monster.talks
    const dialogue = finale.monsterTalks[index]
    this.openOnce(dialogue, () => {
      story.monster.talks++
      if (index === finale.monsterTalks.length - 1) story.monster.reconciled = true
      this.startBattle(!story.monster.reconciled)
    })
  }

  private openNorth() {
    story.monster.pathOpen = true
    this.creature?.destroy()
    this.creature = undefined
    this.obstacles = this.obstacles.filter(rect => rect !== bramblewood.northGate)
    drawOpenNorth(this)
    this.showPrompt('The path is open. Head north.')
  }

  private goTo(map: ChapterMap) {
    this.leaving = true
    this.scene.start('Forest', { map, returning: true })
  }

  private near(point: Point, radius: number) {
    return distance(this.position, point) <= radius
  }

  private nearestTarget() {
    const targets = this.map === 'camp' ? this.campTargets() : this.fieldTargets()
    return targets.filter(target => this.near(target.point, 26))
      .sort((a, b) => distance(this.position, a.point) - distance(this.position, b.point))[0]
  }

  private campTargets(): Target[] {
    const targets: Target[] = [
      this.inspect({ x: 116, y: 103 }, 'Tent', script.inspections.tent),
      this.inspect({ x: 347, y: 86 }, 'Reading stone', script.inspections.stone),
      this.inspect({ x: 184, y: 118 }, 'Grill', completed.has(script.division.id) ? script.inspections.fish : script.inspections.grill),
      this.inspect({ x: 324, y: 204 }, 'Supply crate', script.inspections.supplies),
      {
        point: { x: 370, y: 82 }, label: 'Book',
        activate: () => completed.has(script.book.id) ? this.openDialogue(script.campRevisits.book) : this.openOnce(script.book),
      },
      {
        point: camp.fire, label: 'Campfire',
        activate: () => {
          if (campBonds.every(id => completed.has(id)) && !completed.has(script.stars.id)) {
            this.gatherAtFire(script.stars, true, last => this.finishCampEvent('P01-S11', this.supportive(last)))
          } else this.openDialogue(script.inspections.fire)
        },
      },
    ]
    if (this.recoveryPending) {
      for (const [index, id] of party.entries()) {
        if (!story.recovery.accepted.has(id)) targets.unshift({
          point: camp.companions[index], label: id.toUpperCase(), activate: () => this.checkIn(id),
        })
      }
      return targets
    }
    if (story.victories) targets.push({ point: camp.companions[1], label: 'GREEN', activate: () => this.talkToGreen() })
    if (!completed.has(script.division.id)) return targets
    if (!story.careRewards.has('P01-S09')) targets.push({
      point: camp.companions[0], label: 'WHITE',
      activate: () => this.followup('P01-S09', script.whiteFollowup),
    })
    targets.push({
      point: camp.companions[2], label: 'VIOLET / Firewood',
      activate: () => this.talkToViolet(),
    })
    return targets
  }

  private inspect(point: Point, label: string, dialogue: Dialogue): Target {
    return { point, label, activate: () => this.openDialogue(dialogue) }
  }

  private talkToGreen() {
    if (!completed.has(script.division.id)) this.openDialogue(script.campRevisits.green)
    else if (completed.has('P01-S08')) {
      if (!story.careRewards.has('P01-S08')) this.followup('P01-S08', script.greenFollowup)
      else if (completed.has('P01-S11') && !story.careRewards.has('P01-S11')) {
        this.openDialogue(script.eveningFollowup, () => this.reward('P01-S11', true))
      } else this.openDialogue(script.campRevisits.meal)
    } else if (completed.has('P01-S07a') && completed.has('P01-S07b')) {
      this.openDialogue(script.mealOpening, last => this.openDialogue(script.meal, () => {
        this.gatherAtFire(script.dinner, false, () => this.finishCampEvent('P01-S08', this.supportive(last)))
      }))
    } else this.openDialogue(script.campRevisits.missingFood)
  }

  private talkToViolet() {
    if (completed.has('P01-S10')) {
      if (!story.careRewards.has('P01-S10')) this.followup('P01-S10', script.violetFollowup)
      else this.openDialogue(script.campRevisits.firewood)
      return
    }
    this.openDialogue(script.firewood, () => {
      this.movePlayer(camp.firePlayer)
      positionFigure(this.companions[2], camp.fireCircle[2].x, camp.fireCircle[2].y)
      this.openDialogue(script.fishingTalk, last => this.openDialogue(script.stackedWood, () =>
        this.finishCampEvent('P01-S10', this.supportive(last))))
    })
  }

  private fieldTargets(): Target[] {
    const divided = completed.has(script.division.id)
    const river = this.inspect(bramblewood.riverbank, 'River', divided ? script.inspections.fishingRiver : script.inspections.river)
    const encounters: Target[] = story.victories === 4 ? [{
      point: { x: bramblewood.monster.x, y: bramblewood.monster.y + 17 },
      label: story.monster.attempts > 0 && story.monster.attempts < 3 ? 'Retry' : 'Little Monster',
      activate: () => this.approachMonster(),
    }] : []
    if (!divided) return [...encounters, river]
    return [
      ...encounters,
      ...Object.entries(script.fieldNotes).map(([key, note]) => ({
        point: bramblewood[key as keyof typeof script.fieldNotes], label: note.label,
        activate: () => this.openDialogue(script.gather(note, completed.has(note.id)), last => {
          if (last === 'picked') completed.add(note.id)
        }),
      })),
      { ...river, activate: () => this.openDialogue(script.inspections.fishingRiver, () => {
        if (!completed.has(script.river.id)) this.openOnce(script.river)
      }) },
    ]
  }

  private supportive(last: string) {
    // Care dialogues place the supportive response first in the authored branch.
    return last.startsWith('0-')
  }

  private followup(id: BondEvent, dialogue: Dialogue) {
    this.openDialogue(dialogue, last => this.reward(id, this.supportive(last)))
  }

  private gatherAtFire(dialogue: Dialogue, evening: boolean, finish: (last: string) => void) {
    for (const [index, point] of camp.fireCircle.entries()) {
      positionFigure(this.companions[index], point.x, point.y)
    }
    this.movePlayer(camp.firePlayer)
    const night = evening ? this.add.graphics().setDepth(1) : undefined
    if (night) {
      night.fillStyle(colors.background, 0.65).fillRect(14, 14, 452, 242).fillStyle(colors.ivory)
      for (const [x, y] of [[52, 48], [114, 64], [186, 40], [238, 66], [290, 40], [352, 44], [396, 62], [434, 42]]) {
        night.fillRect(x, y, 2, 2)
      }
    }
    this.openDialogue(dialogue, last => {
      night?.destroy()
      finish(last)
    })
  }

  private finishCampEvent(id: BondEvent, supportive: boolean) {
    camp.companions.forEach((point, index) => positionFigure(this.companions[index], point.x, point.y))
    completed.add(id)
    this.reward(id, supportive)
  }

  private reward(id: BondEvent, supportive: boolean, after?: () => void) {
    if (supportive && !story.careRewards.has(id)) {
      const before = pinkMaxHp()
      story.careRewards.add(id)
      const gain = pinkMaxHp() - before
      if (gain) {
        this.openDialogue(script.hpNotice(gain), after)
        return
      }
    }
    after?.()
  }

  requestHint() {
    if (!this.box && !this.leaving) this.openDialogue(sequence('hint', [[undefined, forestHint(this.map === 'camp')]]))
  }

  private movePlayer(point: Point) {
    this.position = point
    positionFigure(this.player, point.x, point.y)
  }

  private wayfinding() {
    if (story.victories >= 3) return forestHint(this.map === 'camp')
    if (this.map !== 'camp') return ''
    if (story.victories === 0) return script.chapterHints.departure
    return story.victories === 2 && completed.has('P01-S11') ? script.chapterHints.deeper : ''
  }

  private showPrompt(text: string) {
    if (this.promptText === text) return
    this.promptText = text
    this.prompt?.destroy()
    this.prompt = text ? label(this, text, 240, 246, true, 1).setDepth(1) : undefined
  }

  private openOnce(dialogue: Dialogue, after?: () => void) {
    this.openDialogue(dialogue, () => {
      completed.add(dialogue.id)
      after?.()
    })
  }

  private openDialogue(dialogue: Dialogue, complete?: (last: string, choice?: string) => void) {
    this.showPrompt('')
    this.box = new DialogueBox(this, new Conversation(dialogue, story.flags))
    this.completeDialogue = complete
  }
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
