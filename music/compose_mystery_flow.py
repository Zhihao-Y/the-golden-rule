"""Render the harp-and-strings revision of the Mystery title theme."""
import argparse
import json

from compose import Score
from compose_mystery import mystery_oscillator
import render as synth

SLUG = 'golden-tree-mystery-flow'

# Harmony, moving harp arpeggio on a 12-tick grid, and the singing string line.
BARS = [
    ('D(add9)', 'D3 A3 E4 F#4', 'D3:2 A3:2 E4:2 F#4:3 A4:1 E4:2', '_:2 F#5:2 E5:2 D5:3 A4:3'),
    ('Bm7', 'B2 F#3 A3 D4', 'B2:2 F#3:2 D4:2 A3:2 F#4:2 D4:2', 'B4:4 D5:2 F#5:4 E5:2'),
    ('D/A', 'A2 D3 F#3 A3', 'A2:2 D3:2 F#3:2 A3:3 F#4:1 D4:2', 'A5:3 F#5:3 E5:2 D5:4'),
    ('E5/B', 'B2 E3 B3', 'B2:2 E3:2 B3:3 E4:2 B3:1 _:2', 'E5:4 B4:3 _:5'),
    ('D(add9)', 'D3 A3 E4 F#4', 'D3:2 A3:2 E4:2 F#4:2 A4:2 E4:2', '_:2 F#5:2 E5:2 D5:2 E5:2 F#5:2'),
    ('Bm', 'B2 F#3 D4', 'B2:2 F#3:2 D4:2 B3:3 F#4:1 D4:2', 'A5:4 F#5:2 D5:3 B4:3'),
    ('D7/F#', 'F#3 A3 D4 C5', 'F#3:2 A3:2 D4:2 A4:2 F#4:2 D4:2', 'C5:2 B4:2 A4:2 D5:4 F#5:2'),
    ('A(add9)', 'A2 E3 B3', 'A2:2 E3:2 B3:2 E4:3 B4:1 A4:2', 'E5:3 F#5:2 A5:5 _:2'),
    ('Bm', 'B2 F#3 D4', 'B2:2 F#3:2 D4:2 F#4:2 A4:2 D5:2', 'B5:3 D6:3 F#6:4 D6:2'),
    ('E5–E', 'E3 B3 E4 G#4', 'E3:2 B3:2 E4:2 B4:2 E5:2 B4:2', 'E6:3 G#6:3 E6:2 B5:4'),
    ('D/F#', 'F#3 A3 D4', 'F#3:2 A3:2 D4:2 F#4:2 A4:2 E4:2', 'A5:2 D6:2 F#6:3 E6:1 D6:4'),
    ('E5/B', 'B2 E3 B3', 'B2:2 E3:2 B3:2 E4:3 B4:1 E4:2', 'A5:2 B5:2 E6:2 F#6:4 _:2'),
    ('D/A', 'A2 D3 F#3', 'A2:2 D3:2 F#3:2 A3:2 E4:2 F#4:2', 'F#6:3 E6:1 D6:4 A5:4'),
    ('Bm7', 'B2 F#3 A3 D4', 'B2:2 F#3:2 A3:2 D4:3 F#4:1 D4:2', 'F#5:4 E5:2 B4:4 _:2'),
    ('E(add9)/D', 'D3 B3 E4 F#4', 'D3:2 B3:2 E4:2 F#4:2 E4:2 B3:2', 'G#5:2 F#5:2 E5:4 B4:4'),
    ('D5(add9)', 'D3 A3 E4', 'D3:2 A3:2 E4:2 D4:3 A3:2 _:1', 'A4:3 D5:3 E5:2 D5:2 _:2'),
]


def build_score():
    score = Score(SLUG, 'The Golden Tree — V3D (Mystery)', 'D Lydian Dominant',
                  '6/8', 66, 'dotted quarter', 2, 12,
                  ['The closed book', 'The inscription', 'The distant tree', 'The return'])
    dynamics = [70, 71, 74, 65, 73, 75, 76, 74, 82, 84, 85, 80, 75, 70, 66, 62]
    for bar, (symbol, notes, harp, melody) in enumerate(BARS):
        level = dynamics[bar]
        chord = notes.split()
        score.chord(bar, symbol, chord[0], strings=chord[1:], harp=harp)
        tick = 0
        for index, item in enumerate(harp.split()):
            pitch, length = item.split(':')
            length = int(length)
            if pitch != '_':
                accent = 6 if tick == 0 else 2 if tick in (5, 6) else -5
                push = .11 if index % 3 == 1 else 0
                score.event('harp', pitch, bar, tick + push, length - push, level + accent, .97)
            tick += length
        assert tick == 12
        score.line('strings-lead', bar, melody, level + 5, .985)
        if bar in (1, 3, 5, 7, 8, 9, 10, 11, 12, 15):
            # One restrained inner line under the melody. G# enters after the
            # first beat of the refrain instead of filling the whole harmony.
            score.event('strings-bed', chord[-1], bar, 3 if bar == 9 else 1.5, 7.7, level - 19)
    score.data['events'].sort(key=lambda event: (event['onset'], event['instrument']))
    return score.data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--render-only', action='store_true')
    args = parser.parse_args()
    root = synth.ROOT
    path = root / 'score' / (SLUG + '.json')
    if not args.render_only:
        path.write_text(json.dumps(build_score(), ensure_ascii=False, indent=2) + '\n')
    config = json.loads((root / 'mystery-flow-mix.json').read_text())
    synth.SETTINGS['tracks'][SLUG] = config['track']
    synth.SETTINGS['instruments'].update(config['instruments'])
    synth.oscillator = mystery_oscillator
    synth.render(SLUG, None)
    data = json.loads(path.read_text())
    keys = ('id', 'title', 'mode', 'meter', 'bpm', 'tempoUnit', 'durationSeconds')
    catalog = {key: data[key] for key in keys} | {'stems': list(config['track']['programs'])}
    (root / 'mystery-flow-catalog.json').write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
