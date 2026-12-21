import type Phaser from 'phaser'
import { bramblewood, camp, chapterGround } from '../../content/bramblewood'
import { colors, exitArrow, label } from './pixels'
import type { Rect } from './world'

export type ChapterMap = 'camp' | 'bramblewood'

export function drawChapterMap(scene: Phaser.Scene, map: ChapterMap, fishVisible = false, northOpen = false): Rect[] {
  const art = scene.add.graphics()
  const rect = (x: number, y: number, w: number, h: number, color: number) =>
    art.fillStyle(color).fillRect(x, y, w, h)
  const block = ({ x, y, w, h }: Rect, color: number) => rect(x, y, w, h, color)
  const layout = map === 'camp' ? camp : bramblewood
  rect(8, 8, 464, 254, colors.border)
  block(chapterGround, colors.ground)
  layout.paths.forEach(path => block(path, colors.path))

  // The same 2-pixel trees, silver ferns and white moss appear on both maps.
  const trunks = layout.trees.map(([x, y]) => {
    rect(x - 2, y, 4, 8, colors.path)
    rect(x - 4, y - 14, 8, 4, colors.flowerbed)
    rect(x - 8, y - 10, 16, 6, colors.flowerbed)
    rect(x - 12, y - 4, 24, 8, colors.border)
    rect(x - 8, y - 4, 12, 4, colors.flowerbed)
    return { x: x - 4, y, w: 8, h: 6 }
  })
  for (const [index, [x, y]] of layout.trees.entries()) {
    if (index % 2 === 0) {
      rect(x + 14, y + 8, 2, 6, colors.sage)
      rect(x + 10, y + 8, 4, 2, colors.sage)
      rect(x + 16, y + 6, 4, 2, colors.sage)
    } else {
      rect(x + 12, y + 8, 4, 2, colors.ivory)
      rect(x + 16, y + 10, 2, 2, colors.ivory)
    }
  }

  const clusters = map === 'camp' ? [[70, 142], [208, 68], [396, 172], [298, 100]] :
    [[66, 190], [136, 58], [182, 166], [292, 170], [422, 114]]
  for (const [x, y] of clusters) {
    rect(x, y, 12, 4, colors.border)
    rect(x + 2, y - 4, 8, 4, colors.flowerbed)
    rect(x + 14, y + 4, 6, 4, colors.path)
    rect(x - 4, y + 2, 2, 6, colors.sage)
    rect(x - 8, y + 2, 4, 2, colors.sage)
  }

  if (map === 'camp') {
    const { tent, readingStone, grill, supplies, fire, seats } = camp
    for (let row = 0; row < tent.h; row += 2) {
      const half = 2 + Math.floor(row * 0.35) * 2
      const center = tent.x + tent.w / 2
      rect(center - half, tent.y + row, half * 2, 2, colors.ivory)
      if (row >= 18) {
        const opening = 2 + Math.floor((row - 18) * 0.23) * 2
        rect(center - opening, tent.y + row, opening * 2, 2, colors.border)
      }
    }
    rect(readingStone.x + 2, readingStone.y + 2, 38, 10, 0x686e72)
    rect(344, 82, 16, 2, 0x81888b)
    rect(350, 88, 8, 2, 0x4d5559)
    rect(362, 78, 16, 8, colors.ivory)
    rect(369, 78, 2, 8, colors.path)
    rect(364, 81, 4, 1, colors.path)
    rect(372, 82, 4, 1, colors.path)
    block(grill, colors.background)
    rect(176, 120, 2, 4, colors.border)
    rect(190, 120, 2, 4, colors.border)
    rect(176, 114, 14, 4, 0xc57849)
    for (let x = 176; x <= 190; x += 4) rect(x, 110, 2, 8, colors.path)
    if (fishVisible) {
      rect(182, 110, 8, 4, colors.apple)
      rect(184, 108, 4, 8, colors.apple)
      rect(178, 110, 2, 6, colors.apple)
      rect(180, 112, 2, 2, colors.apple)
    }
    block(supplies, colors.path)
    rect(314, 200, 20, 2, colors.border)
    rect(314, 206, 20, 2, colors.border)
    seats.forEach(seat => block(seat, colors.path))
    rect(fire.x - 10, fire.y + 4, 20, 6, colors.border)
    rect(fire.x - 8, fire.y, 16, 6, colors.apple)
    rect(fire.x - 6, fire.y - 6, 10, 6, colors.apple)
    rect(fire.x - 2, fire.y - 12, 4, 6, colors.apple)
    rect(fire.x - 2, fire.y - 2, 6, 6, colors.ivory)
    rect(466, camp.exit.y, 6, camp.exit.h, colors.path)
    exitArrow(scene, 448, 142, 1)
    label(scene, 'BRAMBLEWOOD', 382, 110, false, 1)
    return [...trunks, { x: tent.x + 4, y: tent.y + 24, w: tent.w - 8, h: 18 },
      readingStone, grill, supplies, ...seats, { x: fire.x - 8, y: fire.y, w: 16, h: 8 }]
  }

  const { moonberries: berries, hazelnuts: nuts, silverleaf: leaf } = bramblewood
  block(bramblewood.clearing, colors.flowerbed)
  for (const [index, water] of bramblewood.water.entries()) {
    block(water, colors.water)
    rect(water.x + 10 + index % 3 * 8, water.y + 8, 10, 2, colors.sage)
    rect(water.x + 16, water.y + 16, 14, 2, colors.sage)
  }
  rect(berries.x - 12, berries.y - 4, 24, 10, colors.flowerbed)
  rect(berries.x - 6, berries.y - 8, 16, 8, colors.sage)
  for (const [dx, dy] of [[-8, 0], [-2, -4], [2, 2], [8, -2]]) {
    rect(berries.x + dx, berries.y + dy, 4, 4, colors.iris)
  }
  rect(nuts.x - 4, nuts.y - 16, 8, 16, colors.path)
  rect(nuts.x - 12, nuts.y - 28, 24, 14, colors.flowerbed)
  rect(nuts.x - 8, nuts.y - 32, 16, 6, colors.sage)
  rect(nuts.x - 10, nuts.y + 2, 4, 4, colors.apple)
  rect(nuts.x + 6, nuts.y + 4, 4, 2, colors.apple)
  rect(leaf.x, leaf.y - 8, 2, 12, colors.sage)
  rect(leaf.x - 6, leaf.y - 8, 6, 4, colors.ivory)
  rect(leaf.x + 2, leaf.y - 10, 6, 4, colors.sage)
  rect(leaf.x - 12, leaf.y + 2, 6, 4, colors.path)
  rect(8, bramblewood.exit.y, 6, bramblewood.exit.h, colors.path)
  exitArrow(scene, 29, 138, -1)
  label(scene, 'CAMP', 20, 106, false, 1)
  if (northOpen) drawOpenNorth(scene)
  else {
    block(bramblewood.northGate, colors.border)
    rect(228, 16, 12, 8, colors.flowerbed)
    rect(240, 20, 10, 8, colors.sage)
    rect(250, 16, 10, 8, colors.flowerbed)
  }
  return [...trunks, ...bramblewood.water, ...(northOpen ? [] : [bramblewood.northGate]),
    { x: nuts.x - 4, y: nuts.y - 16, w: 8, h: 16 }]
}

export function drawOpenNorth(scene: Phaser.Scene) {
  const { x, y, w, h } = bramblewood.northPassage
  const center = x + w / 2
  scene.add.graphics().fillStyle(colors.path).fillRect(x, y, w, h)
    .fillStyle(colors.apple).fillRect(center - 2, 22, 4, 12)
    .fillRect(center - 6, 22, 12, 2)
    .fillRect(center - 4, 20, 8, 2)
    .fillRect(center - 2, 18, 4, 2)
}
