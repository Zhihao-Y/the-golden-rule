import Phaser from 'phaser'

const names = 'UP,DOWN,LEFT,RIGHT,W,A,S,D,Z,ENTER,H'
type Name = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'W' | 'A' | 'S' | 'D' | 'Z' | 'ENTER' | 'H'
export type Keys = Record<Name, Phaser.Input.Keyboard.Key>

export function controls(scene: Phaser.Scene): Keys {
  return scene.input.keyboard!.addKeys(names) as Keys
}

export function tapped(keys: Keys, first: Name, second?: Name) {
  const tap = (key: Phaser.Input.Keyboard.Key) =>
    Phaser.Input.Keyboard.JustDown(key) && !key.originalEvent?.repeat
  const a = tap(keys[first])
  const b = second ? tap(keys[second]) : false
  return a || b
}

export function dialogueInput(keys: Keys) {
  return { confirm: tapped(keys, 'Z', 'ENTER'), up: tapped(keys, 'UP', 'W'), down: tapped(keys, 'DOWN', 'S') }
}

export function walk(keys: Keys, delta: number) {
  const held = (first: Name, second: Name) => keys[first].isDown || keys[second].isDown
  const dx = Number(held('RIGHT', 'D')) - Number(held('LEFT', 'A'))
  const dy = Number(held('DOWN', 'S')) - Number(held('UP', 'W'))
  const step = Math.min(delta, 23) * 0.084
  return { x: dy ? 0 : dx * step, y: dy * step }
}
