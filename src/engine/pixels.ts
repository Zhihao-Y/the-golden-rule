import type Phaser from 'phaser'
import matrices from '../../content/characters.json'
import type { Character } from './story'
import { game } from '../../content/game'

export const { colors, pixel } = game

// Squared, high-contrast bitmap alphabet on a six-pixel advance.
const glyphs: Record<string, string> = {
  A:'0e11111f111111', B:'1e11111e11111e', C:'1f10101010101f', D:'1e11111111111e',
  E:'1f10101e10101f', F:'1f10101e101010', G:'1f10101711111f', H:'1111111f111111',
  I:'0e04040404040e', J:'0702020202121e', K:'11121418141211', L:'1010101010101f',
  M:'111b1515111111', N:'11191915131311', O:'0e11111111110e', P:'1f11111f101010',
  Q:'0e11111115120d', R:'1e11111e141211', S:'1f10101f01011f', T:'1f040404040404',
  U:'1111111111111f', V:'11111111110a04', W:'1111111515150a', X:'11110a040a1111',
  Y:'11110a04040404', Z:'1f01020408101f',
  a:'00000e010f110f', b:'10101e1111111e', c:'00000f1010100f', d:'01010f1111110f',
  e:'00000e111f100f', f:'0609081c080808', g:'00000f1111110f011e', h:'10101e11111111',
  i:'04000c0404040e', j:'02000602020202120c', k:'10101214181412', l:'0c040404040406',
  m:'00001a15151515', n:'00001e11111111', o:'00000e1111110e', p:'00001e1111111e1010',
  q:'00000f1111110f0101', r:'00001619101010', s:'00000f100e011e', t:'08081e08080906',
  u:'0000111111110f', v:'00001111110a04', w:'0000111115150a', x:'0000110a040a11',
  y:'0000111111110f011e', z:'00001f0204081f',
  '0':'0e11131519110e', '1':'040c040404040e', '2':'0e11010204081f', '3':'1e01010e01011e',
  '4':'02060a121f0202', '5':'1f10101e01011e', '6':'0e10101e11110e', '7':'1f010204080808',
  '8':'0e11110e11110e', '9':'0e11110f01010e',
  '+':'0004041f040400', "'":'04040800000000',
  '!':'04040404040004', '’':'04040800000000', '…':'00000000000015',
  '>':'00100804081000', '.':'00000000000004', ',':'00000000000408', '?':'0e110204040004',
  '[':'0e08080808080e', ']':'0e02020202020e', '<':'00010204020100',
  '/':'01010204081010', '—':'0000001f000000', '-':'0000000e000000', ':':'00040000040000',
}

export function label(scene: Phaser.Scene, value: string, x: number, y: number, centered = false, cell: number = pixel, color: number = colors.text): Phaser.GameObjects.Graphics {
  const art = scene.add.graphics().fillStyle(color)
  const left = centered ? Math.round((x - (value.length * 6 - 1) * cell / 2) / pixel) * pixel : x
  for (const [index, letter] of [...value].entries()) {
    const glyph = glyphs[letter]
    if (!glyph) continue
    for (let row = 0; row < glyph.length / 2; row++) {
      const bits = Number.parseInt(glyph.slice(row * 2, row * 2 + 2), 16)
      for (let col = 0; col < 5; col++) {
        if (bits & (16 >> col)) art.fillRect(left + (index * 6 + col) * cell, y + row * cell, cell, cell)
      }
    }
  }
  return art
}

function sprite(scene: Phaser.Scene, x: number, y: number, rows: string[], color: number) {
  const art = scene.add.graphics({ x, y }).fillStyle(color)
  rows.forEach((row, dy) => [...row].forEach((cell, dx) => {
    if (cell === '#') art.fillRect(dx * pixel, dy * pixel, pixel, pixel)
  }))
  return art
}

export function apple(scene: Phaser.Scene, y: number) {
  return sprite(scene, 224, y, [
    '.........###....', '........###.....', '.......##.......', '..#####..#####..',
    '.##############.', '################', '################', '################',
    '################', '.##############.', '.##############.', '..############..',
    '...#####.####...',
  ], colors.apple)
}

export const characterColors = {
  pink: colors.pink, white: colors.ivory, green: colors.sage, violet: colors.iris,
}

export function positionFigure(art: Phaser.GameObjects.Graphics, x: number, y: number) {
  art.setPosition(Math.round(x / pixel) * pixel - 8, Math.round(y / pixel) * pixel - 12)
}

export function figure(scene: Phaser.Scene, x: number, y: number, id: Character) {
  const matrix = matrices.find(entry => entry.id === id)!
  const palette: Record<string, number> = Object.fromEntries(Object.entries(matrix.palette)
    .filter(([symbol]) => symbol !== '.')
    .map(([symbol, hex]) => [symbol, Number.parseInt(hex.slice(1), 16)]))
  const art = scene.add.graphics()
  matrix.pixels.forEach((row, dy) => [...row].forEach((symbol, dx) => {
    if (symbol !== '.') art.fillStyle(palette[symbol]).fillRect(dx, dy, 1, 1)
  }))
  positionFigure(art, x, y)
  return art
}

export function heart(scene: Phaser.Scene, x: number, y: number, color: number) {
  return sprite(scene, x, y, [
    '.##.##.', '#######', '#######', '.#####.', '..###..', '...#...',
  ], color)
}

export function exitArrow(scene: Phaser.Scene, x: number, y: number, direction: -1 | 1) {
  const art = scene.add.graphics().fillStyle(colors.apple)
  art.fillRect(x - 10, y - 2, 20, 4)
  for (let offset = 0; offset < 4; offset++) {
    const height = 14 - offset * 4
    art.fillRect(x + (direction === 1 ? 2 + offset * 2 : -4 - offset * 2), y - height / 2, 2, height)
  }
  return art
}

export function monster(scene: Phaser.Scene, x: number, y: number) {
  const marker = scene.add.graphics().fillStyle(colors.border)
  marker.fillRect(x - 8, y - 6, 16, 14).fillRect(x - 6, y - 10, 12, 4)
  marker.fillStyle(colors.text).fillRect(x - 4, y - 2, 2, 2).fillRect(x + 2, y - 2, 2, 2)
  return marker
}
