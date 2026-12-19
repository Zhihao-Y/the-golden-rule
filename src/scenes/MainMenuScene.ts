import Phaser from 'phaser'
import { resetStory, story } from '../engine/story'
import { game } from '../../content/game'
import { apple, figure, label } from '../engine/pixels'

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('MainMenu')
  }

  create() {
    story.stage = 'title'
    apple(this, 42)
    game.garden.characters.forEach((character, index) => {
      figure(this, 168 + index * 48, 116, character.id)
    })
    label(this, game.name, 240, 154, true, 4)
    label(this, 'NEW GAME', 240, 216, true)
    const start = () => {
      resetStory()
      this.scene.start('Selection')
    }
    this.add.zone(240, 224, 120, 28).setInteractive({ useHandCursor: true }).once('pointerup', start)
  }
}
