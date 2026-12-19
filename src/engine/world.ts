export type Point = { x: number; y: number }
export type Rect = Point & { w: number; h: number }

export function inside({ x, y }: Point, rect: Rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h
}

export function canWalk({ x, y }: Point, ground: Rect, obstacles: readonly Rect[]) {
  // Preserve Phase 02 map clearance independently of the sprite silhouette.
  return x - 8 >= ground.x && y - 12 >= ground.y &&
    x + 8 <= ground.x + ground.w && y + 12 <= ground.y + ground.h &&
    !obstacles.some(rect =>
      x + 8 > rect.x && x - 8 < rect.x + rect.w && y + 12 > rect.y && y - 12 < rect.y + rect.h)
}
