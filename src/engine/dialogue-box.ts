import type Phaser from 'phaser'
import { Conversation, LineReveal, wrapText } from './dialogue'
import { characterColors, colors, label } from './pixels'
import type { dialogueInput } from './controls'

const pageRows = 4
const lineHeight = 20

export class DialogueBox {
  private view?: Phaser.GameObjects.Container
  private page = 0
  private selected = 0
  private lines: string[] = []
  private reveal = new LineReveal()
  private hold = 0

  constructor(private scene: Phaser.Scene, readonly conversation: Conversation, private depth = 2) {
    this.startPage()
  }

  update(input: ReturnType<typeof dialogueInput>, delta = 0) {
    if (!this.reveal.done) {
      if (input.confirm) {
        this.reveal.finish()
        this.render()
      } else if (this.reveal.tick(delta)) this.render()
      return
    }
    if (this.hold > 0) {
      this.hold = Math.max(0, this.hold - delta)
      return
    }
    const node = this.conversation.node!
    const pages = Math.ceil(wrapText(node.text, 36).length / pageRows)
    const choices = this.conversation.choices
    if (input.confirm) {
      if (this.page + 1 < pages) {
        this.page++
        this.startPage()
        return
      }
      const events = this.conversation.advance(this.selected)
      this.page = 0
      this.selected = 0
      if (this.conversation.node) this.startPage()
      else this.view?.destroy()
      return events
    }
    if (this.page + 1 === pages && choices.length && input.up !== input.down) {
      this.selected = (this.selected + (input.up ? choices.length - 1 : 1)) % choices.length
      this.render()
    }
  }

  private startPage() {
    const node = this.conversation.node!
    const script = wrapText(node.text, 36)
    const start = this.page * pageRows
    this.lines = script.slice(start, start + pageRows)
    this.reveal.reset(this.lines)
    this.hold = start + pageRows >= script.length ? node.holdMs ?? 0 : 0
    this.render()
  }

  private render() {
    this.view?.destroy()
    const node = this.conversation.node!
    const script = wrapText(node.text, 36)
    const start = this.page * pageRows
    const lines = this.reveal.visible(this.lines)
    const choices = start + pageRows >= script.length ? this.conversation.choices : []
    const optionRows = choices.flatMap((choice, index) => wrapText(choice.text, 33)
      .map((text, row) => ({ text, index, marker: row === 0 && index === this.selected })))
    const selectedRow = optionRows.findIndex(row => row.marker)
    const firstOptionRow = Math.min(Math.max(0, optionRows.length - 5), Math.max(0, selectedRow))
    const visibleOptions = optionRows.slice(firstOptionRow, firstOptionRow + 5)
    const height = 58 + (lines.length + visibleOptions.length) * lineHeight
    const top = 258 - height
    const frame = this.scene.add.graphics().fillStyle(colors.ivory).fillRect(12, top, 456, height)
      .fillStyle(colors.background).fillRect(14, top + 2, 452, height - 4)
    const children = [frame]
    if (node.speaker) {
      const color = node.speaker === 'little monster' ? colors.apple : characterColors[node.speaker]
      children.push(label(this.scene, node.speaker.toUpperCase(), 26, top + 8, false, 2, color))
    }
    children.push(
      ...lines.map((line, row) => label(this.scene, line, 26, top + 28 + row * lineHeight)),
      label(this.scene, 'Z / ENTER', 342, 236),
    )
    if (this.reveal.done) visibleOptions.forEach((option, row) => {
      const y = top + 28 + (lines.length + row) * lineHeight
      children.push(label(this.scene, option.text, 46, y))
      if (option.marker) children.push(label(this.scene, '>', 26, y, false, 2, colors.apple))
    })
    this.view = this.scene.add.container(0, 0, children).setDepth(this.depth)
  }
}
