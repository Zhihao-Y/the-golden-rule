"""Build Golden Tree variants from the original score, then render only those variants."""
import argparse
from copy import deepcopy
import json

from compose import midi
from render import ROOT, SETTINGS, render

REVISION = json.loads((ROOT / 'tree-revision.json').read_text())
SOURCE = REVISION['source']


def build_score(original, slug, title, prophecy):
    score = deepcopy(original)
    score.update(id=slug, title=title, sourceScore=SOURCE)
    score['sections'] = [dict(name=name, startBar=bar) for name, bar in
                         [('The Legend', 1), ('The Awakening', 5), ('The Prophecy', 9), ('The Return', 13)]]
    tick = score['durationSeconds'] / (16 * 12)
    edited = []
    for bar in range(1, 17):
        events = [event for event in score['events'] if event['bar'] == bar]

        def add(template, step, length, velocity, pitch=None):
            pitch = pitch or template['pitch']
            assert 0 <= step < step + length <= 12
            edited.append({**template, 'pitch': pitch, 'midi': midi(pitch),
                           'tick': step, 'onset': ((bar - 1) * 12 + step) * tick,
                           'duration': length * tick, 'velocity': velocity})

        organ = sorted((e for e in events if e['instrument'] == 'organ'), key=lambda e: e['midi'])
        bass = next(e for e in events if e['instrument'] == 'pedal')
        bell = [e for e in events if e['instrument'] == 'bell']
        strings = [e for e in events if e['instrument'] == 'strings']
        chimes = [e for e in events if e['instrument'] == 'chimes']
        if bar <= 4 or bar >= 15:
            edited.append(bass)
        else:
            primary, secondary = {
                5:(63,50), 6:(65,48), 7:(66,56), 8:(63,48),
                9:(79,62), 10:(81,65), 11:(82,66), 12:(83,67),
                13:(69,50), 14:(63,45),
            }[bar]
            upper_octave = bar in (5, 7, 9, 12, 13) or (prophecy and bar in (10, 11))
            octave = bass['pitch'][:-1] + str(int(bass['pitch'][-1]) + 1)
            add(bass, 0, 5.5 if bar < 13 else 5.82, primary)
            add(bass, 6, 5.35 if bar < 13 else 5.78, secondary,
                octave if upper_octave else bass['pitch'])

        if bar <= 4:
            for index, note in enumerate(organ):
                if index == 1 and bar in (2, 4):
                    add(note, note['tick'], 5.65 - note['tick'], note['velocity'] - 4)
                    add(note, 6, 5.55, note['velocity'] - 9)
                else:
                    edited.append(note)
        elif bar <= 8:
            # The outer voices sustain while the inner voices articulate the subdivisions.
            edited.extend((organ[0], organ[-1]))
            middle = organ[1:3]
            offsets = {5: (3, 9), 6: (2.8, 9), 7: (3, 8.5), 8: (2.5, 9.5)}[bar]
            for index, note in enumerate(middle):
                add(note, offsets[0] + .22 * index, 2.5, note['velocity'] + 2)
                add(note, offsets[1] + .19 * index, 1.85, note['velocity'] - 5)
        elif bar <= 12:
            if prophecy and bar in (9, 11):
                edited.append(organ[0])
                for step, lift in [(0, 3), (4, -2), (8, 0)]:
                    for index, note in enumerate(organ[1:]):
                        add(note, step + index * .12, 2.72, note['velocity'] + lift)
            else:
                edited.extend((organ[0], organ[-1]))
                for index, note in enumerate(organ[1:3]):
                    add(note, index * .21, 3.65, note['velocity'] + 2)
                    add(note, 6 + index * .22, 2.5, note['velocity'] - 4)
                if prophecy:
                    add(organ[1], 4.15, 1.26, organ[1]['velocity'] - 9)
                    add(organ[2], 9, 1.72, organ[2]['velocity'] - 6)
        else:
            edited.extend(organ)
            if bar == 13:
                note = organ[1]
                edited.remove(note)
                add(note, note['tick'], 5.72 - note['tick'], note['velocity'])
                add(note, 6, 5.66, note['velocity'] - 11)

        for index, note in enumerate(bell):
            length = note['duration'] / tick
            velocity = note['velocity']
            step = note['tick']
            if bar in (9, 10, 11, 12):
                next_step = bell[index+1]['tick'] if index+1 < len(bell) else 12
                if length >= 2.6:
                    length = min(next_step - step - .04, length + (.33 if prophecy else .19))
                velocity += (3 if prophecy else 1) if index in (0, 2) else -1
            elif bar in (5, 7, 8) and index == 0:
                velocity += 2
            add(note, step, length, velocity)
        for note in strings:
            if 9 <= bar <= 12:
                velocity = note['velocity'] + (bar - 8) * (2 if prophecy else 1)
                add(note, note['tick'], min(11.9 - note['tick'], note['duration'] / tick + .4), velocity)
            else:
                edited.append(note)
        for note in chimes:
            if prophecy and bar in (9, 11):
                add(note, 8, 3, note['velocity'] + 4)
            else:
                edited.append(note)

    score['events'] = sorted(edited, key=lambda event: (event['onset'], event['instrument']))
    return score


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = REVISION['variants']
    parser.add_argument('--variant', choices=variants)
    parser.add_argument('--score-only', action='store_true')
    parser.add_argument('--render-only', action='store_true',
                        help='Render the existing editable V2 scores without rebuilding them')
    args = parser.parse_args()
    if args.score_only and args.render_only:
        parser.error('Select only one of --score-only and --render-only')
    original = json.loads((ROOT / 'score' / (SOURCE + '.json')).read_text())
    for slug in [args.variant] if args.variant else variants:
        settings = variants[slug]
        if not args.render_only:
            score = build_score(original, slug, settings['title'], slug.endswith('prophecy'))
            (ROOT / 'score' / (slug + '.json')).write_text(json.dumps(score, ensure_ascii=False, indent=2) + '\n')
        if not args.score_only:
            SETTINGS['tracks'][slug] = {**SETTINGS['tracks'][SOURCE], 'gain': settings['gain']}
            render(slug, None)


if __name__ == '__main__':
    main()
