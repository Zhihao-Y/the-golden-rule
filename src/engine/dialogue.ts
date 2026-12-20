import { matches, type Character, type Conditions, type Flags, type StoryEvent } from './story'

type Choice = { text: string; id?: string; next?: string; conditions?: Conditions }
export type Speaker = Character | 'little monster'
type Node = {
  speaker?: Speaker
  holdMs?: number
  text: string
  next?: string
  choices?: readonly Choice[]
}

export type Dialogue = {
  id: string
  start: string
  nodes: Record<string, Node>
  conditions?: Conditions
  flags?: Partial<Flags>
  events?: readonly StoryEvent[]
}

export function chooseDialogue(variants: readonly Dialogue[], flags: Flags) {
  return variants.find(variant => matches(flags, variant.conditions))
}

export class Conversation {
  lastChoice?: string
  private current: string | undefined

  constructor(readonly dialogue: Dialogue, private readonly flags: Flags) {
    this.current = dialogue.start
  }

  get nodeId() { return this.current }

  get node() {
    return this.current === undefined ? undefined : this.dialogue.nodes[this.current]
  }

  get choices() {
    return this.node?.choices?.filter(choice => matches(this.flags, choice.conditions)) ?? []
  }

  advance(selected = 0): readonly StoryEvent[] {
    if (!this.node) return []
    const choices = this.choices
    if (choices.length && !choices[selected]) return []
    if (choices.length) this.lastChoice = choices[selected].id
    this.current = choices.length ? choices[selected].next : this.node.next
    if (this.current !== undefined) return []
    Object.assign(this.flags, this.dialogue.flags)
    return this.dialogue.events ?? []
  }
}

export function wrapText(text: string, columns: number): string[] {
  return text.split('\n').flatMap(paragraph => {
    const lines: string[] = []
    let line = ''
    for (const word of paragraph.trim().split(/\s+/)) {
      if (line && line.length + word.length + 1 > columns) {
        lines.push(line)
        line = ''
      }
      let remaining = word
      while (remaining.length > columns) {
        lines.push(remaining.slice(0, columns))
        remaining = remaining.slice(columns)
      }
      line = line ? line + ' ' + remaining : remaining
    }
    lines.push(line)
    return lines
  })
}

export class LineReveal {
  private cursor = 0
  private length = 0

  reset(lines: string[]) {
    this.cursor = 0
    this.length = lines.reduce((total, line) => total + line.length, 0)
  }

  get done() { return this.cursor >= this.length }

  finish() { this.cursor = this.length }

  tick(delta: number) {
    if (this.done) return false
    const before = Math.floor(this.cursor)
    this.cursor = Math.min(this.length, this.cursor + Math.max(0, delta) / 24)
    return before !== Math.floor(this.cursor)
  }

  visible(lines: string[]) {
    let remaining = Math.floor(this.cursor)
    return lines.map(line => {
      const visible = line.slice(0, Math.max(remaining, 0))
      remaining -= line.length
      return visible
    })
  }
}
