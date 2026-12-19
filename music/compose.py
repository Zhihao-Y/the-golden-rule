"""Author the three V1 scores. Regenerate one JSON score with --track."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PITCH_CLASS = dict(zip('C C# D D# E F F# G G# A A# B'.split(), range(12)))
PITCH_CLASS['Bb'] = 10
PITCH_CLASS['Eb'] = 3


def midi(pitch):
    return 12 * (int(pitch[-1]) + 1) + PITCH_CLASS[pitch[:-1]]


class Score:
    def __init__(self, slug, title, mode, meter, bpm, beat_unit, beats, grid, sections):
        self.data = dict(id=slug, title=title, mode=mode, meter=meter, bpm=bpm,
                         tempoUnit=beat_unit, beatsPerBar=beats, ticksPerBar=grid,
                         durationSeconds=16 * beats * 60 / bpm,
                         sections=[dict(name=name, startBar=index * 4 + 1)
                                   for index, name in enumerate(sections)],
                         harmony=[], events=[])

    def event(self, instrument, pitch, bar, step, length, velocity, gate=1):
        self.data['events'].append(dict(
            instrument=instrument, pitch=pitch, midi=midi(pitch),
            onset=(bar * self.data['ticksPerBar'] + step) * self.tick,
            duration=length * self.tick * gate, velocity=round(velocity),
            bar=bar + 1, tick=step))

    @property
    def tick(self):
        return self.data['durationSeconds'] / (16 * self.data['ticksPerBar'])

    def line(self, instrument, bar, phrase, velocity, gate):
        step = 0
        for index, cell in enumerate(phrase.split()):
            pitch, length = cell.split(':')
            length = float(length)
            if pitch != '_':
                self.event(instrument, pitch, bar, step, length,
                           velocity + [4, -2, 1, -3, 0][index % 5], gate)
            step += length
        if phrase and step != self.data['ticksPerBar']:
            raise ValueError(f'{instrument}: bar {bar + 1}, wrong length {step}')

    def chord(self, bar, symbol, bass, **voicings):
        self.data['harmony'].append(dict(bar=bar + 1, symbol=symbol, bass=bass, voicings=voicings))


def golden_apple():
    s = Score('golden-apple', 'The Golden Apple', 'D Lydian Dominant',
              '6/8', 72, 'dotted quarter', 2, 12, ['A', 'A′', 'B', 'C'])
    s.data['markers'] = {'climax': {'startBar': 9, 'onsetSeconds': 8 * 12 * s.tick}}
    harmony = [
        ('D','D2','A3 D4 F#4','A4'), ('E/D','D2','B3 E4 G#4','B4'),
        ('D','D2','A3 D4 F#4','A4'), ('Caug/D','D2','C4 E4 G#4','C5'),
        ('D','D2','A3 D4 F#4 A4','F#4 A4'), ('Bm/D','D2','B3 D4 F#4 B4','F#4 D5'),
        ('E/D','D2','B3 E4 G#4 B4','G#4 E5'), ('D','D2','A3 D4 F#4 A4','A4 F#5'),
        ('Bm','B2','F#3 B3 D4 F#4','B4 D5'), ('E','E2','B3 E4 G#4 B4','G#4 E5'),
        ('D/F#','F#2','A3 D4 F#4 A4','A4 F#5'), ('E/G#','G#2','B3 E4 G#4 B4','B4 E5'),
        ('D/A','A2','A3 D4 F#4','A4 D5'), ('Caug/D','D2','C4 E4 G#4','G#4 C5'),
        ('E/D','D2','B3 E4 G#4','E4 B4'), ('D5','D2','A3 D4 A4','D4 A4'),
    ]
    melody = [
        'D5:3 G#5:2 A5:3 F#5:2 _:2', 'E5:4 B5:2 G#5:4 _:2',
        'A5:3 F#5:3 E5:2 D5:2 _:2', 'C5:4 E5:2 G#5:3 E5:1 _:2',
        'D5:2 F#5:2 G#5:1 A5:4 D6:2 _:1', 'B5:4 F#5:2 D5:4 F#5:2',
        'E5:2 G#5:2 B5:3 C6:1 B5:2 G#5:2', 'A5:3 F#5:3 D5:4 _:2',
        'B5:3 D6:3 F#6:4 D6:2', 'E6:3 G#6:3 E6:2 B5:4',
        'A5:2 D6:2 F#6:3 E6:1 D6:4', 'G#5:2 B5:2 E6:2 G#6:4 _:2',
        'F#6:3 E6:1 D6:4 A5:2 _:2', 'G#5:4 E5:2 C5:4 _:2',
        'B4:2 E5:2 G#5:4 E5:2 _:2', 'D5:4 A4:4 D5:1 _:3',
    ]
    accents = [71,62,65,64,76,71,75,70,86,88,89,91,76,68,64,62]
    for bar, (symbol, bass, organ, strings) in enumerate(harmony):
        s.chord(bar, symbol, bass, organ=organ.split(), strings=strings.split())
        s.line('bell', bar, melody[bar], accents[bar], .89)
        s.event('pedal', bass, bar, 0, 11.25 if bar == 15 else 11.8, 79 if 8 <= bar < 12 else 62)
        for index, pitch in enumerate(organ.split()):
            offset = index * .17 + (1.4 if bar in (0, 3) else .3)
            s.event('organ', pitch, bar, offset, 11.8-offset, accents[bar] - 12 - 2 * index)
        if bar >= 3:
            for index, pitch in enumerate(strings.split()):
                s.event('strings', pitch, bar, .55 + index * .5, 10.85-index * .5, accents[bar] - 8)
    for bar, tick, pitch, vel in [(1,6,'E7',45),(4,9,'A6',44),(7,0,'D7',50),
                                   (8,6,'F#7',57),(10,3,'A6',49),(11,6,'E7',65),(14,6,'B6',40)]:
        s.event('chimes', pitch, bar, tick, 3, vel)
    return s


def self_theme():
    s = Score('self', 'Self (Pink’s Theme)', 'F Major', '3/4', 96, 'quarter', 3, 12,
              ['A', 'A′', 'B', 'A″'])
    chords = [
        ('F','F3','A3 C4 F4','A3 C4'), ('C/E','E3','G3 C4 E4','G3 C4'),
        ('Dm','D3','A3 D4 F4','A3 F4'), ('Am/C','C3','A3 C4 E4','A3 E4'),
        ('Bb','Bb2','Bb3 D4 F4','D4 F4'), ('F/A','A2','A3 C4 F4','C4 F4'),
        ('Gm7','G2','Bb3 D4 F4','G3 F4'), ('C7','C3','Bb3 C4 E4','G3 E4'),
        ('Dm','D3','A3 D4 F4','D4 F4'), ('Am','A2','A3 C4 E4','A3 E4'),
        ('Bb','Bb2','Bb3 D4 F4','Bb3 F4'), ('F/A','A2','A3 C4 F4','A3 C4'),
        ('Gm7','G2','Bb3 D4 F4','G3 F4'), ('C7','C3','Bb3 C4 E4','G3 E4'),
        ('F','F3','A3 C4 F4','C4 F4'), ('F','F3','A3 C4 F4','C4 A3'),
    ]
    melody = [
        'F5:4 Bb5:2 C6:2 A5:4', 'G5:4 E5:2 G5:2 C5:4',
        'D5:4 F5:2 A5:2 F5:4', 'E5:6 C5:4 _:2',
        'F5:2 D5:2 Bb5:2 C6:2 D6:4', 'C6:3 A5:1 G5:2 A5:2 F5:4',
        'G5:4 Bb5:2 A5:2 G5:2 F5:2', 'E5:3 G5:1 C6:4 _:2 A5:2',
        'A5:4 D6:2 C6:2 A5:4', 'E5:4 A5:2 G5:2 E5:4',
        'F5:2 D5:2 Bb4:4 D5:2 F5:2', 'A5:4 C6:2 A5:2 F5:2 _:2',
        'G5:2 F5:2 Bb5:4 D6:2 Bb5:2', 'C6:4 Bb5:2 G5:2 E5:3 _:1',
        'F5:4 A5:2 G5:2 F5:4', 'C5:4 F5:4 _:4',
    ]
    flute = ['', '', 'A4:6 D5:4 _:2', 'A4:7 _:5', 'D5:6 F5:5 _:1',
             'A4:4 C5:3 _:5', 'D5:6 F5:4 _:2', 'G4:4 Bb4:6 _:2',
             'F5:6 E5:2 D5:4', 'C5:6 E5:4 _:2', 'D5:8 F5:4', 'C5:6 _:6',
             'D5:6 F5:4 _:2', 'G4:4 Bb4:4 G4:4', 'A4:6 C5:4 _:2', 'A4:4 _:8']
    for bar, (symbol, bass, shell, closing) in enumerate(chords):
        s.chord(bar, symbol, bass, keys=shell.split(), keysClosing=closing.split())
        v = [83,77,80,73,85,83,81,78,81,74,73,78,82,85,77,67][bar]
        s.line('celesta', bar, melody[bar], v, .96)
        s.line('flute', bar, flute[bar], 57 if bar in range(8,12) else 51, .96)
        s.event('pluck-bass', bass, bar, 0, 4.7 if bar != 15 else 6.3, 69 if bar < 12 else 64)
        for index, pitch in enumerate(shell.split()):
            s.event('keys', pitch, bar, 4 + index * .16, 2.7, 54 - index * 3)
        for index, pitch in enumerate(closing.split()):
            s.event('keys', pitch, bar, 8 + index * .21, 2.45, 49 - index * 3)
    return s


def four_hearts():
    s = Score('four-hearts', 'Four Hearts', 'D Minor (Aeolian / harmonic dominant)',
              '4/4', 144, 'quarter', 4, 16, ['A', 'A′', 'B', 'C'])
    chords = [
        ('Dm','D2','D4 F4 A4 D5'), ('Bb','Bb1','Bb3 D4 F4 Bb4'),
        ('Gm','G2','G3 D4 G4 Bb4'), ('A','A1','A3 C#4 E4 A4'),
        ('Dm','D2','D4 F4 A4 D5'), ('Bb','Bb1','Bb3 D4 F4 Bb4'),
        ('C','C2','C4 E4 G4 C5'), ('A','A1','A3 E4 A4 C#5'),
        ('Gm','G2','G3 Bb3 D4 G4'), ('Dm/F','F2','A3 D4 F4 A4'),
        ('Bb','Bb1','Bb3 D4 F4 Bb4'), ('A','A1','A3 C#4 E4 A4'),
        ('Dm','D2','D4 F4 A4 D5'), ('C','C2','C4 E4 G4 C5'),
        ('Bb','Bb1','Bb3 D4 F4 Bb4'), ('A','A1','A3 E4 A4 C#5'),
    ]
    melody = [
        'D5:3 G5:2 _:1 A5:2 F5:2 D5:2 _:2 A4:2',
        'Bb4:3 D5:1 F5:2 _:2 D5:2 Bb4:2 C5:2 D5:2',
        'G5:3 D5:2 _:1 G5:2 Bb5:2 A5:2 G5:2 D5:2',
        'E5:3 A5:3 C#6:2 B5:2 A5:2 G5:1 E5:1 C#5:2',
        'D5:2 F5:1 G5:2 _:1 A5:2 D6:2 C6:2 A5:2 F5:2',
        'Bb5:3 F5:2 _:1 D5:2 F5:2 D5:2 C5:2 Bb4:2',
        'C5:3 E5:3 G5:2 E5:2 C5:2 D5:2 E5:2',
        'E5:3 A5:2 _:1 C#6:2 A5:4 _:4',
        'G5:4 Bb5:2 A5:2 G5:3 D5:1 G5:4',
        'A5:4 D6:2 C6:2 A5:2 F5:2 D5:4',
        'F5:4 Bb5:2 C6:2 D6:4 C6:2 Bb5:2',
        'A5:3 C#6:1 E6:3 D6:1 C#6:2 A5:2 E5:2 C#5:2',
        'D5:2 D5:1 G5:2 _:1 A5:2 F5:2 A5:2 D6:4',
        'C6:3 G5:1 E5:2 _:2 G5:3 E5:1 D5:2 C5:2',
        'Bb4:3 D5:1 F5:2 Bb5:2 A5:2 F5:2 D5:2 F5:2',
        'E5:2 A5:2 C#6:4 B5:2 A5:2 E5:2 C#5:2',
    ]
    counter = ['Bb4:4 D5:4 Bb4:4 _:4', 'F4:4 A4:4 D5:4 _:4', 'D5:6 F5:4 Bb4:4 _:2',
               'A4:4 E5:4 C#5:4 _:4', 'F4:4 A4:4 F4:4 A4:4', 'E4:4 G4:4 C5:4 _:4',
               'F4:4 D5:4 F5:4 D5:4', 'C#5:4 E5:4 A4:6 _:2']
    patterns = [
        [0,2,1,3,1,2,0,2,0,3,1,2,1,0,2,3],
        [0,1,2,3,2,3,1,2,0,2,1,3,2,1,0,2],
        [2,0,1,3,2,1,3,1,0,3,2,1,0,2,1,3],
        [0,2,1,2,3,1,2,0,3,2,1,2,0,1,2,3],
    ]
    bass_fifths = 'A2 F2 D3 E2 A2 F2 G2 E2 D3 A2 F2 E2 A2 G2 F2 E2'.split()
    for bar, (symbol, bass, pitches) in enumerate(chords):
        notes = pitches.split()
        s.chord(bar, symbol, bass, arp=notes, bassFifth=bass_fifths[bar])
        s.line('reed', bar, melody[bar], 80 + (7 if bar >= 8 else 0), .76 if bar not in (8,9,10) else .92)
        if bar >= 8:
            s.line('counter', bar, counter[bar-8], 57, .87)
        for tick, index in enumerate(patterns[bar % 4]):
            if (bar == 7 and tick >= 12) or (bar == 8 and tick % 4 == 3) or (bar == 15 and tick == 15):
                continue
            s.event('arp', notes[index], bar, tick, .86, [64,48,57,48][tick%4] + (5 if bar >= 12 else 0))
        for index, tick in enumerate(range(0, 16, 2)):
            if (bar in (3,7,11,15) and tick == 14) or (bar == 8 and tick == 6):
                continue
            pitch = bass_fifths[bar] if index in (3,6) else bass
            s.event('drive-bass', pitch, bar, tick, 1.55, [89,69,77,71][index % 4])
        for tick in ([0, 8, 11] if bar in (3, 7, 12) else [0, 8]):
            s.event('kick', 'C2', bar, tick, 1.4, 95 if tick == 0 else 83)
        for tick in ([4,12,14] if bar in (7,11,15) else [4,12]):
            s.event('snare', 'D2', bar, tick, 1.1, 82 if tick != 14 else 59)
        for tick in ([2,6,10,13,14,15] if bar in (3,11,15) else [2,6,10,14]):
            if bar in (0,8) and tick == 2:
                continue
            s.event('hat', 'F#2', bar, tick, .58, 58 if tick % 4 == 2 else 45)
    return s


TRACKS = {'golden-apple': golden_apple, 'self': self_theme, 'four-hearts': four_hearts}

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--track', choices=TRACKS)
    args = parser.parse_args()
    for slug in [args.track] if args.track else TRACKS:
        score = TRACKS[slug]().data
        score['events'].sort(key=lambda event: (event['onset'], event['instrument']))
        (ROOT / 'score' / (slug + '.json')).write_text(json.dumps(score, ensure_ascii=False, indent=2) + '\n')
