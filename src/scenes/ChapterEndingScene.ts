import Phaser from 'phaser'
import { initialDeclaration, finalDeclaration } from '../../content/pink-finale'
import { markPinkComplete } from '../engine/chapter-completion'
import { controls, tapped, type Keys } from '../engine/controls'
import { wrapText } from '../engine/dialogue'
import { apple, characterColors, colors, heart, label, monster } from '../engine/pixels'
import { companions, resetStory, story } from '../engine/story'

export class ChapterEndingScene extends Phaser.Scene {
  private keys!: Keys
  private timeInScene = 0
  private pink!: Phaser.GameObjects.Graphics
  private friends: Phaser.GameObjects.Graphics[] = []
  private little!: Phaser.GameObjects.Graphics
  private opening!: Phaser.GameObjects.Graphics
  private declaration!: Phaser.GameObjects.Graphics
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
  }

  update(_time: number, delta: number) {
    if (this.leaving) return
    const confirm = tapped(this.keys, 'ENTER', 'Z')
    if (this.finished) {
      if (confirm) this.returnToTree()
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
    const flip = ease(5300, 650)
    this.setFace(this.opening, 1 - 2 * flip, ease(3575, 700))
    this.setFace(this.declaration, 2 * flip - 1, 1)
    if (elapsed >= 9250) this.complete()
  }

  private setFace(face: Phaser.GameObjects.Graphics, width: number, opacity: number) {
    const scale = Math.max(0, width)
    face.setAlpha(scale > 0 ? opacity : 0)
    face.setPosition(Math.round(240 * (1 - scale)), 0)
    face.setScale(scale, 1)
  }

  private complete() {
    this.finished = true
    markPinkComplete()
    label(this, "PINK's journey has come to a close.", 240, 191, true, 2)
    const summary = 'She has learned to care for others, to accept their care, and to extend it beyond her own companions.'
    wrapText(summary, 60).forEach((line, index) => label(this, line, 240, 211 + index * 11, true, 1))
    this.add.graphics().lineStyle(1, colors.apple).strokeRect(114, 237, 252, 24)
    label(this, 'Return to the Golden Apple Tree', 240, 245, true, 1, colors.apple)
    this.add.zone(240, 249, 252, 24).setInteractive({ useHandCursor: true })
      .once('pointerup', () => this.returnToTree())
  }

  private returnToTree() {
    if (this.leaving) return
    this.leaving = true
    resetStory()
    this.scene.start('Selection', { completedPink: true })
  }
}
