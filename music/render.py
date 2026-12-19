"""Render PCM mixes, stems and MIDI from explicit score JSON. Requires NumPy."""
import argparse
import json
import math
import struct
import wave
import zlib
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent
SETTINGS = json.loads((ROOT / 'mix.json').read_text())
RATE = SETTINGS['sampleRate']
TAU = 2 * np.pi
PERCUSSION = {'kick': 36, 'snare': 38, 'hat': 42}


def filter_response(freq, cutoff):
    return 1 / np.sqrt(1 + (freq / cutoff) ** 8)


def filter_signal(signal, cutoff, highpass=None):
    freq = np.fft.rfftfreq(len(signal), 1 / RATE)
    response = filter_response(freq, cutoff)
    if highpass:
        response *= np.sqrt(np.maximum(0, 1 - filter_response(freq, highpass) ** 2))
    return np.fft.irfft(np.fft.rfft(signal) * response, n=len(signal))


def partials(phase, frequency, ratios):
    return sum(amp * np.sin(phase * ratio) for ratio, amp in ratios
               if ratio * frequency < RATE * .42)


def pulse(phase, frequency, width, harmonics):
    return partials(phase, frequency, (
        (n, 2 * np.sin(np.pi * n * width) / (np.pi * n))
        for n in range(1, harmonics + 1)
    ))


def oscillator(patch, freq, t, event):
    voice = patch['voice']
    phase = TAU * freq * t
    if voice == 'bell':
        strike = .72 * np.exp(-18 * t)
        return (.72 * np.sin(phase + strike * np.sin(phase * 2.71))
                + .24 * np.sin(phase * 2) * np.exp(-4*t)
                + .12 * np.sin(phase * 4.08) * np.exp(-8*t))
    if voice == 'chime':
        return (.60*np.sin(phase) + .28*np.sin(phase*1.48)*np.exp(-3.0*t)
                + .20*np.sin(phase*2.42)*np.exp(-11*t))
    if voice == 'organ':
        swell = .90 + .10 * np.sin(TAU * .62 * (t + event['onset']))
        return swell * partials(phase, freq, patch['drawbars'])
    if voice == 'strings':
        blend = np.minimum(1, t / .5)
        vibrato = patch['vibrato'] * (freq / 5.3) * np.sin(TAU * 5.3 * t) * blend
        harmonics = [(n, (.91 if n % 2 else .64) / n) for n in range(1, 9)]
        signal = sum(partials(phase * detune + offset + vibrato, freq, harmonics) * gain
                     for detune, offset, gain in [(1., .2, .46), (1.0026, 1.2, .31), (.9978, 2.1, .23)])
        return signal * (.92 + .08 * np.sin(TAU * .82 * (t + event['onset'])))
    if voice == 'pedal':
        return partials(phase, freq, [(1,.89),(2,.07),(3,-.095),(5,.032),(7,-.017)])
    if voice == 'celesta':
        mallet = .31 * np.exp(-23 * t)
        return (.86 * np.sin(phase + mallet * np.sin(phase * 3.02))
                + .16 * np.sin(phase * 2) * np.exp(-5*t)
                + .08 * np.sin(phase * 5.26) * np.exp(-13*t))
    if voice in {'flute', 'snare', 'hat'}:
        # Noise is used only for timbre. The score and all timings are fixed.
        seed = zlib.crc32(f"{voice}:{event['midi']}:{event['onset']:.9f}".encode())
        noise = np.random.default_rng(seed).standard_normal(len(t))
        if voice == 'flute':
            vibrato = patch['vibrato'] * freq / 5.15 * np.sin(TAU * 5.15 * t) * np.minimum(1,t/.25)
            breath = filter_signal(noise, 3400, 730)
            return .82*np.sin(phase + vibrato) + .14*np.sin(2*(phase + vibrato)) + breath * .12
        if voice == 'snare':
            return filter_signal(noise, 6300, 740) * .75 + .45*np.sin(TAU*174*t)*np.exp(-29*t)
        return filter_signal(noise, 8600, 3750) * .83
    if voice == 'keys':
        return .80*np.sin(phase + (.38*np.exp(-8*t))*np.sin(2*phase)) + .15*np.sin(3*phase)*np.exp(-6*t)
    if voice == 'reed':
        wav = pulse(phase + .11*np.sin(TAU*5.4*t), freq, patch['width'], 12)
        return .96*wav + .23*np.sin(phase) + .11*np.sin(3*phase)
    if voice == 'arp':
        return .81*pulse(phase, freq, .39, 8) + .22*np.sin(2*phase)*np.exp(-15*t)
    if voice == 'drive':
        return .62*pulse(phase, freq, .43, 11) + .46*np.sin(phase) + .15*np.sin(2*phase)*np.exp(-12*t)
    if voice == 'kick':
        return np.sin(TAU * (51*t + 3.6*(1-np.exp(-t*38)))) * .92
    raise ValueError(voice)


def note(event, patch):
    duration = event['duration']
    t = np.arange(math.ceil((duration + patch['release']) * RATE)) / RATE
    attack = .5 - .5*np.cos(np.pi * np.minimum(t / patch['attack'], 1))
    release = .5 + .5*np.cos(np.pi * np.clip((t-duration) / patch['release'], 0, 1))
    env = attack * release * np.exp(-patch['decay'] * t)
    freq = 440 * 2 ** ((event['midi'] - 69) / 12)
    return oscillator(patch, freq, t, event) * env * (event['velocity'] / 100) ** 1.45


def pcm(audio):
    if np.max(np.abs(audio)) >= 1:
        raise ValueError('Clipping. Lower the track gain in mix.json.')
    return np.rint(audio * 32767).astype('<i2')


def write_wav(path, audio):
    with wave.open(str(path), 'wb') as handle:
        handle.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
        handle.writeframes(pcm(audio).tobytes())


def read_wav(path, frames):
    with wave.open(str(path), 'rb') as handle:
        if (handle.getnchannels(), handle.getsampwidth(), handle.getframerate(), handle.getnframes()) != (2, 2, RATE, frames):
            raise ValueError(f'Format or loop length mismatch: {path}')
        return np.frombuffer(handle.readframes(frames), dtype='<i2').reshape(frames, 2) / 32767


def render_stem(score, instrument, frames, master_gain):
    patch = SETTINGS['instruments'][instrument]
    out = np.zeros((frames, 2))
    for event in score['events']:
        if event['instrument'] != instrument:
            continue
        start = round(event['onset'] * RATE)
        sound = note(event, patch)
        count = min(len(sound), frames - start)
        angle = (patch['pan'] + 1) * np.pi / 4
        stereo = sound[:, None] * np.array([np.cos(angle), np.sin(angle)])
        out[start:start+count] += stereo[:count]
        # Place releases from the final bar over the next iteration's start.
        out[:len(sound)-count] += stereo[count:]
    for channel in range(2):
        out[:, channel] = filter_signal(out[:, channel], patch['cutoff'])
    dry = out.copy()
    room = SETTINGS['room']
    mono = filter_signal(dry.mean(1), room['dampingHz'], 135)
    for channel, side in enumerate(('left', 'right')):
        for seconds, gain in room[side]:
            out[:, channel] += patch['room'] * gain * np.roll(mono, round(seconds * RATE))
    if 'delay' in patch:
        seconds, gain = patch['delay']
        for repeat in (1,2,3):
            out += gain**repeat * np.roll(dry[:, ::-1] if repeat % 2 else dry, round(seconds*repeat*RATE), axis=0)
    return out * patch['gain'] * master_gain


def variable(n):
    values = [n & 127]
    while n >> 7:
        n >>= 7
        values.append((n & 127) | 128)
    return bytes(reversed(values))


def write_midi(path, score, programs):
    quarter_bpm = score['bpm'] * (1.5 if score['tempoUnit'] == 'dotted quarter' else 1)
    tpq = 480
    ticks_per_second = quarter_bpm * tpq / 60
    end = round(score['durationSeconds'] * ticks_per_second)
    numerator, denominator = map(int, score['meter'].split('/'))
    tempo = round(60_000_000 / quarter_bpm)
    tracks = []

    def meta(kind, data):
        return bytes([255, kind]) + variable(len(data)) + data

    def add(events):
        last = 0
        stream = bytearray()
        for tick, order, data in sorted(events):
            stream.extend(variable(tick-last) + data)
            last = tick
        stream.extend(variable(end-last) + meta(47, b''))
        tracks.append(b'MTrk' + struct.pack('>I', len(stream)) + stream)

    mode_key = 1 if score['id'] == 'four-hearts' else 0
    accidental = -1 if score['id'] in ('self','four-hearts') else 2
    conductor = [(0,0,meta(3,score['title'].encode())),
                 (0,1,meta(81,tempo.to_bytes(3,'big'))),
                 (0,2,meta(88,bytes([numerator,int(math.log2(denominator)),36 if denominator == 8 else 24,8]))),
                 (0,3,meta(89,struct.pack('bb', accidental, mode_key)))]
    for section in score['sections']:
        at = round((section['startBar']-1)*score['durationSeconds']/16*ticks_per_second)
        conductor.append((at,4,meta(6,section['name'].encode())))
    add(conductor)
    for index, (instrument, program) in enumerate(programs.items()):
        percussion = instrument in PERCUSSION
        channel = 9 if percussion else index
        events = [(0,0,meta(3,instrument.encode()))]
        if not percussion:
            events.append((0,1,bytes([192 | channel,program])))
        for event in score['events']:
            if event['instrument'] != instrument:
                continue
            pitch = PERCUSSION.get(instrument,event['midi'])
            on = round(event['onset']*ticks_per_second)
            off = min(end,round((event['onset']+event['duration'])*ticks_per_second))
            events.extend([(on,3,bytes([144 | channel,pitch,event['velocity']])),
                           (off,2,bytes([128 | channel,pitch,0]))])
        add(events)
    path.write_bytes(b'MThd' + struct.pack('>IHHH',6,1,len(tracks),tpq) + b''.join(tracks))


def render(slug, selected):
    score = json.loads((ROOT / 'score' / (slug + '.json')).read_text())
    settings = SETTINGS['tracks'][slug]
    output = ROOT / 'exports' / slug
    output.mkdir(parents=True, exist_ok=True)
    frames = round(RATE * score['durationSeconds'])
    stems = list(settings['programs'])
    if selected and selected not in stems:
        raise ValueError(f'{slug} has no {selected} stem')
    if selected:
        missing = [stem for stem in stems if stem != selected and not (output / (stem + '.wav')).is_file()]
        if missing:
            raise ValueError(f'Render the whole track first, missing stems: {missing}')
    mix = np.zeros((frames, 2))
    for instrument in stems:
        path = output / (instrument + '.wav')
        if selected is None or selected == instrument:
            audio = render_stem(score, instrument, frames, settings['gain'])
            write_wav(path, audio)
        mix += read_wav(path, frames)
    write_wav(output / (slug + '.wav'), mix)
    write_midi(output / (slug + '.mid'), score, settings['programs'])
    peak = 20 * np.log10(np.max(np.abs(mix)))
    seam = np.max(np.abs(mix[0] - mix[-1]))
    print(f'{slug}: {frames} frames, peak {peak:.2f} dBFS, loop seam step {seam:.6f}')


def catalog():
    tracks = []
    for slug, config in SETTINGS['tracks'].items():
        score = json.loads((ROOT / 'score' / (slug + '.json')).read_text())
        tracks.append({key: score[key] for key in ('id','title','mode','meter','bpm','tempoUnit','durationSeconds')}
                      | {'stems': list(config['programs'])})
    (ROOT / 'catalog.json').write_text(json.dumps(tracks, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--track', choices=SETTINGS['tracks'])
    parser.add_argument('--stem', help='Rerender just this stem and rebuild its mix and MIDI')
    args = parser.parse_args()
    if args.stem and not args.track:
        parser.error('--stem requires --track')
    for track in [args.track] if args.track else SETTINGS['tracks']:
        render(track, args.stem)
    catalog()
