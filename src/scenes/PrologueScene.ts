import Phaser from 'phaser'
import { prologue } from '../../content/script'
import { controls, dialogueInput, type Keys } from '../engine/controls'
import { LineReveal, wrapText } from '../engine/dialogue'
import { label } from '../engine/pixels'
import { story } from '../engine/story'

export class PrologueScene extends Phaser.Scene {
  private keys!: Keys
  private page = 0
  private lines: string[] = []
  private reveal = new LineReveal()
  private text?: Phaser.GameObjects.Container

  constructor() { super('Prologue') }

  create() {
    story.stage = 'prologue'
    this.keys = controls(this)
    this.page = 0
    this.text = undefined
    label(this, 'Z / ENTER', 240, 220, true)
    this.startPage()
  }

  update(_time: number, delta: number) {
    const { confirm } = dialogueInput(this.keys)
    if (!this.reveal.done) {
      if (confirm) {
        this.reveal.finish()
        this.showPage()
      } else if (this.reveal.tick(delta)) this.showPage()
      return
    }
    if (!confirm) return
    this.page++
    if (this.page === prologue.length) this.scene.start('Garden')
    else this.startPage()
  }

  private startPage() {
    this.lines = wrapText(prologue[this.page], 38)
    this.reveal.reset(this.lines)
    this.showPage()
  }

  private showPage() {
    this.text?.destroy()
    const lines = this.reveal.visible(this.lines)
    this.text = this.add.container(0, 0, lines.map((line, index) => {
      const x = 240 - (this.lines[index].length * 12 - 2) / 2
      return label(this, line, x, 128 - (lines.length - 1) * 12 + index * 24)
    }))
  }
}
