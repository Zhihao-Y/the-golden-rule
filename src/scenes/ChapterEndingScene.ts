import Phaser from 'phaser'
import { initialDeclaration, finalDeclaration } from '../../content/pink-finale'
import { markPinkComplete } from '../engine/chapter-completion'
import { controls, tapped, type Keys } from '../engine/controls'
import { apple, characterColors, heart, label, monster } from '../engine/pixels'
import { companions, story } from '../engine/story'

export class ChapterEndingScene extends Phaser.Scene {
  private keys!: Keys
  private timeInScene = 0
  private pink!: Phaser.GameObjects.Graphics
  private friends: Phaser.GameObjects.Graphics[] = []
  private little!: Phaser.GameObjects.Graphics
  private opening!: Phaser.GameObjects.Graphics
  private declaration!: Phaser.GameObjects.Graphics
  private prompt!: Phaser.GameObjects.Graphics
  private finished = false
  private leaving = false

  constructor() { super('ChapterEnding') }

  create() {
    story.stage = 'ending'
    this.keys = controls(this)
    this.timeInScene = 0
    this.finished = this.leaving = false
    this.cameras.main.fadeIn(650)
    apple(this, 34)
    this.pink = heart(this, 202, 110, characterColors.pink).setAlpha(0)
    this.friends = companions.map(id => heart(this, 236, 110, characterColors[id]).setAlpha(0))
    this.little = monster(this, 326, 117).setAlpha(0)
    this.opening = label(this, initialDeclaration, 240, 164, true, 2).setAlpha(0)
    this.declaration = label(this, finalDeclaration, 240, 164, true, 2).setAlpha(0)
    this.prompt = label(this, 'ENTER', 240, 232, true, 1).setAlpha(0)
  }

  update(_time: number, delta: number) {
    if (this.leaving) return
    const confirm = tapped(this.keys, 'ENTER')
    if (this.finished) {
      if (confirm) this.returnToTitle()
      return
    }
    const elapsed = this.timeInScene += delta
    const ease = (start: number, duration: number) => Math.max(0, Math.min(1, (elapsed - start) / duration))
    this.pink.setAlpha(ease(450, 400))
    this.friends.forEach((friend, index) => {
      const approach = ease(1150 + index * 550, 500)
      friend.setPosition(Math.round(436 + (236 + index * 34 - 436) * approach), 110)
      friend.setAlpha(approach)
    })
    this.little.setAlpha(ease(2975, 400))
    this.opening.setAlpha(ease(3575, 700) * (1 - ease(5300, 850)))
    this.declaration.setAlpha(ease(6250, 1000))
    this.prompt.setAlpha(ease(7400, 200))
    if (elapsed >= 7400 && confirm) this.complete()
  }

  private complete() {
    this.finished = true
    this.prompt.destroy()
    markPinkComplete()
    label(this, 'PINK — Chapter Complete', 240, 201, true)
    label(this, 'Return to Title', 240, 235, true)
    this.add.zone(240, 243, 200, 30).setInteractive({ useHandCursor: true })
      .once('pointerup', () => this.returnToTitle())
  }

  private returnToTitle() {
    this.leaving = true
    this.scene.start('MainMenu')
  }
}
