import type Phaser from 'phaser'
import { defaultConfig } from '../combat/config'
import { CombatEngine, type Moves } from '../combat/engine'
import { TrialSession, trials } from '../combat/trials'
import { controls, dialogueInput, type Keys } from '../engine/controls'
import { characterColors, colors, label } from '../engine/pixels'
import { bondRewards, nextEncounter, story, type Encounter, type ForestAftermath } from '../engine/story'
import { CombatSandboxScene } from './CombatSandboxScene'

const practiceSeconds = 6

export class BattleScene extends CombatSandboxScene {
  private confirmKeys!: Keys
  private practice = 0
  private shownSeconds = 0
  private tutorial?: Phaser.GameObjects.Container
  private countdown?: Phaser.GameObjects.Graphics
  private outcome?: Phaser.GameObjects.Container
  private actions: Phaser.GameObjects.Zone[] = []
  private encounter: Encounter = 1
  private transitioning = false

  constructor() { super(new TrialSession(new CombatEngine(defaultConfig())), 'Battle') }

  create() {
    story.stage = 'encounter'
    this.encounter = nextEncounter() ?? 1
    this.session.select(trials[this.encounter - 1])
    if (this.encounter === 3) {
      const bonus = [...story.bonded].reduce((hp, id) => hp + bondRewards[id], 0)
      this.session.setHp('pink', this.session.hp.pink + bonus)
    }
    super.create()
    this.confirmKeys = controls(this)
    this.tutorial = this.countdown = this.outcome = undefined
    this.actions = []
    this.transitioning = false
    this.practice = 0
    if (this.encounter === 1) this.beginPractice()
  }

  override update(time: number, delta: number) {
    if (this.transitioning) return
    if (dialogueInput(this.confirmKeys).confirm && this.session.result) {
      this.finish()
      return
    }
    super.update(time, delta)
    if (this.tutorial) {
      if (this.practice <= 0) {
        this.tutorial.destroy()
        this.tutorial = undefined
        this.countdown?.destroy()
        this.countdown = undefined
      } else if (Math.ceil(this.practice) !== this.shownSeconds) this.showCountdown()
    }
    if (this.session.result && !this.outcome) this.showOutcome()
  }

  protected override stepCombat(seconds: number, moves: Moves) {
    if (this.practice > 0) {
      this.practice = Math.max(0, this.practice - seconds)
      if (this.practice < 1e-7) this.practice = 0
      this.session.combat.step(seconds, moves, { spawn: false })
    } else super.stepCombat(seconds, moves)
  }

  private beginPractice() {
    this.practice = practiceSeconds
    const backing = this.add.graphics().fillStyle(colors.background).fillRect(0, 0, 480, 38)
    this.tutorial = this.add.container(0, 0, [
      backing,
      label(this, 'Keep all four hearts safe.', 240, 7, true, 2),
      label(this, 'PINK — Arrow keys', 60, 234, false, 2, characterColors.pink),
      label(this, 'WHITE — IJKL', 288, 234, false, 2, characterColors.white),
      label(this, 'GREEN — TFGH', 60, 253, false, 2, characterColors.green),
      label(this, 'VIOLET — WASD', 288, 253, false, 2, characterColors.violet),
    ]).setDepth(4)
    this.showCountdown()
  }

  private showCountdown() {
    this.countdown?.destroy()
    this.shownSeconds = Math.ceil(this.practice)
    this.countdown = label(this, 'PRACTICE ' + this.shownSeconds, 240, 26, true, 1).setDepth(4)
  }

  private showOutcome() {
    const lost = this.session.result === 'Defeat'
    const canRetreat = lost && this.encounter === 3
    const width = canRetreat ? 346 : 188
    const backing = this.add.graphics().fillStyle(colors.background).fillRect(240 - width / 2, 111, width, 53)
    const controls = [backing]
    const primaryX = canRetreat ? 153 : 240
    controls.push(
      label(this, lost ? 'RETRY' : 'CONTINUE', primaryX, 120, true),
      label(this, 'CLICK / Z / ENTER', primaryX, 145, true, 1),
    )
    this.addAction(primaryX, canRetreat ? 158 : 188, () => this.finish())
    if (canRetreat) {
      controls.push(
        label(this, 'RETURN TO FOREST', 328, 122, true, 1),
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
    if (this.session.result === 'Defeat') {
      this.outcome?.destroy()
      this.outcome = undefined
      for (const action of this.actions) action.destroy()
      this.actions = []
      this.session.retry()
      if (this.encounter === 1) this.beginPractice()
    } else if (this.session.result === 'Victory') {
      story.victories = this.encounter
      this.returnToForest(this.aftermath())
    }
  }

  private aftermath(): ForestAftermath | undefined {
    if (this.encounter === 1) return 'first'
    if (this.encounter !== 3) return
    const [pink, ...companions] = this.session.combat.hearts
    const onlyPinkHurt = pink.hp < this.session.hp.pink &&
      companions.every(heart => heart.hp === this.session.hp[heart.id])
    return onlyPinkHurt ? 'shield' : 'victory'
  }

  private returnToForest(aftermath?: ForestAftermath) {
    if (this.transitioning) return
    this.transitioning = true
    this.scene.start('Forest', { returning: true, aftermath })
  }
}
