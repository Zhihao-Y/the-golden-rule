import type Phaser from 'phaser'
import { defaultConfig, party } from '../combat/config'
import { CombatEngine, type Moves } from '../combat/engine'
import { trials } from '../combat/trials'
import { StoryTrialSession } from '../combat/story-trial'
import { changedControls, retreat } from '../../content/pink-finale'
import { Conversation } from '../engine/dialogue'
import { DialogueBox } from '../engine/dialogue-box'
import { controls, dialogueInput, tapped, type Keys } from '../engine/controls'
import { characterColors, colors, label } from '../engine/pixels'
import { pinkMaxHp, nextEncounter, story, type Encounter, type ForestAftermath } from '../engine/story'
import { CombatSandboxScene } from './CombatSandboxScene'

type Setup = { prepare?: (session: StoryTrialSession) => void; short?: boolean }
const shieldPreparation = 5

export class BattleScene extends CombatSandboxScene {
  private confirmKeys!: Keys
  private practice = false
  private preparation = 0
  private knockoutTime = 0
  private rescueDialogue?: DialogueBox
  private whiteStatus?: Phaser.GameObjects.Graphics
  private whiteHp?: number
  private controlDialogue?: DialogueBox
  private secondHalf = false
  private readyForEnter = false
  private tutorial?: Phaser.GameObjects.Container
  private outcome?: Phaser.GameObjects.Container
  private actions: Phaser.GameObjects.Zone[] = []
  private encounter: Encounter = 1
  private transitioning = false

  constructor(readonly storyTrial = new StoryTrialSession(new CombatEngine(defaultConfig()))) { super(storyTrial, 'Battle') }

  create(data?: Setup) {
    story.stage = 'encounter'
    this.encounter = nextEncounter() ?? 1
    this.secondHalf = this.encounter === 4 && story.recovery.rescueSeen
    if (this.secondHalf && story.recovery.accepted.size !== 3) {
      this.transitioning = true
      this.scene.start('Forest', { map: 'camp', aftermath: 'retreat' })
      return
    }
    const friendly = this.encounter === 5 && story.monster.reconciled
    this.session.select(trials[this.encounter - 1], friendly ? 'friendly' : this.encounter === 5 ? 'hostile' : 'manual')
    if (this.encounter >= 3) this.session.setHp('pink', pinkMaxHp())
    if (this.encounter === 5) {
      if (!friendly) this.session.duration = data?.short ? 6 : 12
      this.session.combat.config.auto = {
        pink: false, white: story.recovery.autonomous, green: story.recovery.autonomous, violet: story.recovery.autonomous,
      }
    }
    if (this.encounter === 3) {
      this.session.combat.config.frequency *= 2
      this.session.shieldWaves *= 2
    }
    if (this.encounter === 4) this.session.setHp('white', 1)
    super.create()
    this.confirmKeys = controls(this)
    this.tutorial = this.outcome = undefined
    this.actions = []
    this.transitioning = false
    this.practice = false
    this.preparation = 0
    this.knockoutTime = 0
    this.rescueDialogue = this.whiteStatus = undefined
    this.whiteHp = undefined
    this.controlDialogue = undefined
    data?.prepare?.(this.storyTrial)
    this.showWhiteHp()
    if (this.secondHalf) this.prepareSecondHalf()
    if (this.encounter === 3) this.beginShieldPreparation()
    if (this.encounter === 1) this.beginPractice()
  }

  override update(time: number, delta: number) {
    if (this.transitioning) return
    if (this.storyTrial.rescued) {
      this.updateRescue(delta)
      return
    }
    if (this.controlDialogue) {
      this.controlDialogue.update(dialogueInput(this.confirmKeys), delta)
      if (this.controlDialogue.conversation.node) return
      story.recovery.autonomous = this.controlDialogue.conversation.lastChoice === 'auto'
      this.controlDialogue = undefined
      this.storyTrial.resume(story.recovery.autonomous)
      this.showSecondHalfPractice()
      return
    }
    if (this.practice) {
      if (this.secondHalf && tapped(this.confirmKeys, 'Z')) {
        this.prepareSecondHalf()
        return
      }
      const enter = tapped(this.confirmKeys, 'ENTER')
      if (this.readyForEnter && enter) {
        this.practice = false
        this.tutorial?.destroy()
        this.tutorial = undefined
        return
      }
      if (!this.confirmKeys.ENTER.isDown && !enter) this.readyForEnter = true
    } else if (dialogueInput(this.confirmKeys).confirm && this.session.result) {
      this.finish()
      return
    }
    super.update(time, delta)
    this.showWhiteHp()
    if (this.encounter === 3 && this.preparation <= 0 && this.tutorial) {
      this.tutorial.destroy()
      this.tutorial = undefined
    }
    if (this.session.result && this.encounter === 5 && this.session.state === 'friendly') {
      this.completeVictory()
      return
    }
    if (this.session.result && !this.outcome) {
      this.showOutcome()
    }
  }

  protected override get announceVictory() { return this.encounter !== 5 || this.session.state === 'friendly' }

  protected override get battleTitle() {
    return this.encounter === 1 ? 'First Fight' : super.battleTitle
  }

  protected override stepCombat(seconds: number, moves: Moves) {
    if (this.practice) this.session.combat.step(seconds, moves, { spawn: false })
    else if (this.preparation > 0) {
      this.session.combat.step(seconds, moves, { spawn: false })
      this.preparation = Math.max(0, this.preparation - seconds)
      if (this.preparation < 1e-7) this.preparation = 0
    } else super.stepCombat(seconds, moves)
  }

  private beginShieldPreparation() {
    this.preparation = shieldPreparation
    this.tutorial = this.add.container(0, 0, [
      label(this, 'Get into position.', 240, 250, true, 1),
    ])
  }

  private updateRescue(delta: number) {
    const input = dialogueInput(this.confirmKeys)
    story.recovery.rescueSeen = true
    if (!this.rescueDialogue) {
      this.knockoutTime += delta
      if (this.knockoutTime >= 450) this.rescueDialogue = new DialogueBox(this, new Conversation(retreat, story.flags), 4)
      return
    }
    this.rescueDialogue.update(input, delta)
    if (this.rescueDialogue.conversation.node) return
    this.transitioning = true
    this.cameras.main.fadeOut(300)
    this.time.delayedCall(300, () => this.scene.start('Forest', { map: 'camp', aftermath: 'retreat' }))
  }

  private prepareSecondHalf() {
    this.tutorial?.destroy()
    this.tutorial = undefined
    this.practice = true
    this.storyTrial.resume(story.recovery.autonomous)
    this.showWhiteHp()
    this.controlDialogue = new DialogueBox(this, new Conversation(changedControls, story.flags), 4)
  }

  private showSecondHalfPractice() {
    this.readyForEnter = false
    const entries = party.map(({ id, hint }, index) => label(this,
      id.toUpperCase() + ' - ' + (this.session.combat.config.auto[id] ? 'Auto' : hint),
      54 + index * 97, 235, false, 1, characterColors[id]))
    this.tutorial = this.add.container(0, 0, [
      ...entries,
      label(this, 'ENTER to start   /   Z to change controls', 240, 252, true, 1),
    ]).setDepth(4)
    this.showWhiteHp()
  }

  private showWhiteHp() {
    if (this.encounter !== 4) return
    const hp = this.session.combat.hearts[1].hp
    if (hp === this.whiteHp) return
    this.whiteHp = hp
    this.whiteStatus?.destroy()
    this.whiteStatus = label(this, 'WHITE HP ' + hp + '/' + this.session.hp.white, 54, 27, false, 1, characterColors.white)
  }

  private beginPractice() {
    this.practice = true
    this.readyForEnter = false
    const keyLabels = party.map(({ id, hint }, index) =>
      label(this, id.toUpperCase() + ' - ' + hint, 60 + index % 2 * 185, 234 + Math.floor(index / 2) * 17,
        false, 1, characterColors[id]))
    this.tutorial = this.add.container(0, 0, [
      label(this, 'Try moving all four hearts.', 120, 28, true, 1),
      label(this, "Press ENTER when you're ready.", 357, 28, true, 1),
      ...keyLabels,
    ]).setDepth(4)
  }

  private showOutcome() {
    const lost = this.session.result === 'Defeat'
    const canRetreat = lost && (this.encounter === 3 || this.encounter === 4)
    const width = canRetreat ? 346 : 188
    const backing = this.add.graphics().fillStyle(colors.background).fillRect(240 - width / 2, 111, width, 53)
    const controls = [backing]
    const primaryX = canRetreat ? 153 : 240
    controls.push(
      label(this, this.encounter === 5 ? 'CONTINUE' : lost ? 'RETRY' : 'CONTINUE', primaryX, 120, true),
      label(this, 'CLICK / Z / ENTER', primaryX, 145, true, 1),
    )
    this.addAction(primaryX, canRetreat ? 158 : 188, () => this.finish())
    if (canRetreat) {
      controls.push(
        label(this, 'RETURN TO CAMP', 328, 122, true, 1),
        label(this, 'CLICK', 328, 145, true, 1),
      )
      this.addAction(328, 158, () => this.returnToForest())
    }
    this.outcome = this.add.container(0, 0, controls).setDepth(4)
  }

  private addAction(x: number, width: number, activate: () => void) {
    this.actions.push(this.add.zone(x, 137, width, 53).setDepth(5)
      .setInteractive({ useHandCursor: true }).once('pointerup', activate))
  }

  private finish() {
    if (this.transitioning) return
    if (this.encounter === 5 && this.session.result && this.session.state !== 'friendly') {
      this.finishMonsterAttempt()
      return
    }
    if (this.session.result === 'Defeat') {
      this.outcome?.destroy()
      this.outcome = undefined
      for (const action of this.actions) action.destroy()
      this.actions = []
      this.session.retry()
      if (this.encounter === 1) this.beginPractice()
      if (this.encounter === 3) this.beginShieldPreparation()
      if (this.secondHalf) this.prepareSecondHalf()
    } else if (this.session.result === 'Victory') this.completeVictory()
  }

  completeVictory() {
    if (this.transitioning || this.session.result !== 'Victory') return
    if (this.encounter === 4 && !this.secondHalf) return
    if (this.encounter === 5 && this.session.state !== 'friendly') {
      this.finishMonsterAttempt()
      return
    }
    story.victories = this.encounter
    this.returnToForest(this.aftermath())
  }

  private finishMonsterAttempt() {
    this.transitioning = true
    const firstThree = story.monster.attempts < 3
    if (firstThree) story.monster.attempts++
    this.scene.start('Forest', {
      map: 'bramblewood',
      aftermath: 'monster-return',
      firstThree,
      hurt: this.session.combat.hits > 0,
    })
  }

  get beforeRescue() {
    return this.encounter === 4 && !this.secondHalf
  }

  get trialNumber() {
    return this.encounter
  }

  private aftermath(): ForestAftermath | undefined {
    if (this.encounter === 1) return 'first'
    if (this.encounter === 2) return 'second'
    if (this.encounter === 4) return 'release'
    if (this.encounter === 5) return 'friendly'
    const [pink, ...companions] = this.session.combat.hearts
    const onlyPinkHurt = pink.hp < this.session.hp.pink &&
      companions.every(heart => heart.hp === this.session.hp[heart.id])
    return onlyPinkHurt ? 'shield' : 'victory'
  }

  private returnToForest(aftermath?: ForestAftermath) {
    if (this.transitioning) return
    this.transitioning = true
    this.scene.start('Forest', { map: aftermath ? 'bramblewood' : 'camp', returning: true, aftermath })
  }
}
