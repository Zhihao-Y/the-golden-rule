import Phaser from 'phaser'
import { game } from '../../content/game'
import { finalDeclaration } from '../../content/pink-finale'
import { pinkComplete } from '../engine/chapter-completion'
import { story } from '../engine/story'
import { apple, colors, label } from '../engine/pixels'

export class SelectionScene extends Phaser.Scene {
  constructor() {
    super('Selection')
  }

  create(data?: { completedPink?: boolean }) {
    const showFinalDeclaration = data?.completedPink || pinkComplete()
    apple(this, 34)
    const start = () => {
      story.route = 'pink'
      this.scene.start('Prologue')
    }
    game.choices.forEach((choice, index) => {
      const y = 90 + index * 38
      label(this, index === 0 && showFinalDeclaration ? finalDeclaration : choice.line, 24, y, false, 2)
      if (!choice.enabled) {
        label(this, 'Coming Soon', 24, y + 19, false, 1, colors.apple)
        return
      }

      const arrow = this.add.graphics().fillStyle(colors.apple)
      arrow.fillRect(10, y + 6, 10, 2).fillRect(16, y + 4, 4, 2).fillRect(16, y + 8, 4, 2)
      this.add.zone(240, y + 7, 470, 30).setInteractive({ useHandCursor: true }).once('pointerup', start)
    })
    const keyboard = this.input.keyboard
    if (keyboard && game.choices.some(choice => choice.enabled)) {
      const confirm = (event: KeyboardEvent) => { if (!event.repeat) start() }
      keyboard.on('keydown-ENTER', confirm)
      this.events.once('shutdown', () => keyboard.off('keydown-ENTER', confirm))
    }
  }
}
