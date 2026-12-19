import Phaser from 'phaser'
import { addButton } from './addButton'

export class TestScene extends Phaser.Scene {
  constructor() {
    super('Test')
  }

  create(): void {
    this.add.rectangle(240, 135, 432, 222).setStrokeStyle(2, 0x303849)
    this.add.text(240, 114, 'PHASE 01 — TEST SCENE', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#f6dfab',
    }).setOrigin(0.5)

    addButton(this, 175, 'BACK TO MAIN MENU', () => this.scene.start('MainMenu'))
  }
}
