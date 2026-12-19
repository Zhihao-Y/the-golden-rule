import type Phaser from 'phaser'

export function addButton(
  scene: Phaser.Scene,
  y: number,
  label: string,
  onClick: () => void,
): void {
  const button = scene.add.rectangle(240, y, 176, 32, 0x222939)
    .setStrokeStyle(2, 0x9b8252)
    .setInteractive({ useHandCursor: true })

  scene.add.text(240, y, label, {
    fontFamily: 'monospace',
    fontSize: '14px',
    color: '#f6dfab',
  }).setOrigin(0.5)

  button.on('pointerover', () => button.setFillStyle(0x37384a))
  button.on('pointerout', () => button.setFillStyle(0x222939))
  button.on('pointerup', onClick)
}
