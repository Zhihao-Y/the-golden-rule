import type { Point } from './world'

const spacing = 24
const history = 240
const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export class Trail {
  private points: Point[]

  constructor(start: Point, initialSide: 'west' | 'east' = 'west') {
    this.points = Array.from({ length: 4 }, (_, index) => ({
      x: start.x + (initialSide === 'west' ? -1 : 1) * index * spacing, y: start.y,
    }))
  }

  record(position: Point) {
    this.points.unshift(position)
    let distance = 0
    for (let index = 1; index < this.points.length; index++) {
      distance += length(this.points[index - 1], this.points[index])
      if (distance > history) {
        this.points.length = index + 1
        return
      }
    }
  }

  followers(): Point[] {
    const placed = [this.points[0]]
    let distance = 0
    let target = spacing
    // Sample along the actual path. At a tight turn or reversal, leave extra
    // space before placing the next member so the party does not stack.
    for (let index = 1; index < this.points.length && placed.length < 4; index++) {
      const from = this.points[index - 1]
      const to = this.points[index]
      const segment = length(from, to)
      while (segment > 0 && target <= distance + segment && placed.length < 4) {
        const ratio = (target - distance) / segment
        const point = { x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio }
        const available = placed.every(other => Math.abs(point.x - other.x) >= 16 || Math.abs(point.y - other.y) >= 24)
        if (available) placed.push(point)
        target += available ? spacing : 2
      }
      distance += segment
    }
    return placed.slice(1)
  }
}
