"""Build and render The Golden Tree — V3C (Mystery)."""
import argparse
import json

import numpy as np

from compose import Score
from render import ROOT, SETTINGS, oscillator, render
import render as synth

SLUG = 'golden-tree-mystery'


def score():
    s = Score(SLUG, 'The Golden Tree — V3C (Mystery)', 'D Lydian Dominant',
              '6/8', 58, 'dotted quarter', 2, 12, ['The closed book', 'The inscription', 'The distant tree', 'The closed book'])
    # Harp replies use open fifths, displaced accents and space between plucks.
    # The four-note lead cell begins after the downbeat and falls onto the first answer.
    bars = [
        ('D5(add9)','D2','A3 E4', 'D3:3 A3:2 _:1 E4:3 _:3', '_:4 E5:2 A4:2 C5:3 _:1'),
        ('D7(#11,no3)','D2','C4 G#4', '_:1 D4:2 G#4:2 _:1 C5:4 _:2', 'B4:4 _:2 G#4:2 A4:4'),
        ('Bm/D','D2','B3 F#4', 'D3:4 F#4:2 B4:3 _:3', '_:2 F#5:4 E5:2 B4:4'),
        ('E/D','D2','B3 G#4', 'E4:3 _:3 B4:2 G#4:3 _:1', 'C5:3 B4:3 _:6'),
        ('Caug/D','D2','C4 G#4', 'D3:2 C4:2 E4:2 G#4:4 _:2', '_:2 E5:2 A4:2 C5:4 _:2'),
        ('D7/A','A2','C4 F#4', 'A3:3 E4:2 _:1 C5:3 F#4:3', 'D5:5 C5:1 A4:3 _:3'),
        ('E/B','B2','E4 G#4', 'B3:2 E4:2 _:2 B4:3 G#4:3', '_:3 G#5:3 E5:2 B4:4'),
        ('D5(add9)','D2','A3 E4', 'D3:3 A3:3 E4:3 _:3', 'A4:4 E5:4 _:4'),
        ('D7(#11)','D2','C4 F#4 G#4', 'D3:2 A3:2 C4:2 F#4:2 G#4:2 C5:2', '_:4 E5:2 A5:2 C6:4'),
        ('Caug/D','D2','C4 E4 G#4', 'D4:3 C5:3 G#4:2 E4:2 _:2', 'B5:3 G#5:3 E5:4 _:2'),
        ('Bm/A','A2','B3 D4 F#4', 'A3:2 B3:2 F#4:2 D5:4 _:2', 'F#5:2 A5:2 D6:5 C6:2 _:1'),
        ('E/G#','G#2','B3 E4 G#4', 'G#3:3 E4:2 _:1 B4:2 E5:3 _:1', 'B5:2 G#5:4 E5:4 _:2'),
        ('D7/F#','F#2','C4 D4 A4', 'F#3:4 C4:2 A4:3 _:3', '_:4 E5:2 A4:2 C5:3 _:1'),
        ('E/D','D2','B3 G#4', 'D3:4 B3:2 G#4:3 _:3', 'B4:4 _:2 G#4:2 A4:4'),
        ('Caug(add9)/D','D2','C4 E4 G#4', 'D3:4 C4:2 G#4:4 _:2', '_:2 E5:3 C5:3 D5:4'),
        ('D5','D2','D4 A4', 'D3:3 A3:3 D4:3 _:3', 'A4:4 D5:3 _:5'),
    ]
    for bar, (symbol, bass, organ, arpeggio, lead) in enumerate(bars):
        level = [67,65,67,61,70,68,71,60,77,77,80,74,66,59,57,53][bar]
        s.chord(bar, symbol, bass, organ=organ.split(), harp=arpeggio)
        s.line('harp', bar, arpeggio, level - 4, .96)
        s.line('book-lead', bar, lead, level + 7, .92)
        s.event('pedal', bass, bar, 0, 9.75 if bar == 15 else 11.55, level - 13)
        for index, pitch in enumerate(organ.split()):
            entry = 1.15 + .6 * index if bar < 8 else .45 + .36 * index
            s.event('organ', pitch, bar, entry, 11.15 - entry, level - 16 - index * 2)
    for bar, tick, pitch, velocity in [(0,0,'A5',42),(3,8,'B5',39),(6,7,'E6',44),
                                      (8,9,'D6',50),(11,8,'E6',45),(14,8,'D6',37)]:
        s.event('chimes', pitch, bar, tick, 2.1, velocity)
    s.data['events'].sort(key=lambda e: (e['onset'], e['instrument']))
    return s.data


def mystery_oscillator(patch, freq, t, event):
    if patch['voice'] != 'harp':
        return oscillator(patch, freq, t, event)
    # A short, asymmetric excitation falls away fastest in the higher modes.
    # The integer harmonic series keeps the pluck in the same digital sound world.
    point = patch['pluckPosition']
    signal = np.zeros_like(t)
    for harmonic in range(1, 12):
        hz = freq * harmonic
        if hz > synth.RATE * .42:
            break
        strength = np.sin(np.pi * harmonic * point) / (harmonic ** 1.25)
        body = .78 + .32 * np.exp(-((hz - 510) / 310) ** 2)
        signal += strength * body * np.exp(-t * harmonic ** 1.35 * patch['damping']) * np.sin(synth.TAU * hz * t)
    return signal * 1.4


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--render-only', action='store_true')
    args = parser.parse_args()
    path = ROOT / 'score' / (SLUG + '.json')
    if not args.render_only:
        path.write_text(json.dumps(score(), ensure_ascii=False, indent=2) + '\n')
    config = json.loads((ROOT / 'mystery-mix.json').read_text())
    SETTINGS['tracks'][SLUG] = config['track']
    SETTINGS['instruments'].update(config['instruments'])
    synth.oscillator = mystery_oscillator
    render(SLUG, None)
    data = json.loads(path.read_text())
    keys = ('id', 'title', 'mode', 'meter', 'bpm', 'tempoUnit', 'durationSeconds')
    catalog = {key: data[key] for key in keys} | {'stems': list(config['track']['programs'])}
    (ROOT / 'mystery-catalog.json').write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
