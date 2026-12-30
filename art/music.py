"""Our own festival music (decision #91): four short original loops, played by simulated instruments.

    python art/music.py [cny raya merdeka deepavali]      (FFMPEG=path/to/ffmpeg if it isn't on the PATH)

Each loop's ringing tail is folded back onto its start, so it repeats without a seam. Tunes are ours, not traditional
or existing songs. Notes are "degree:beats": 1 to 7 of the scale, ' an octave up, a comma an octave down, # sharp, - rest.
"""
import os
import subprocess
import sys

import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'audio')
rng = np.random.default_rng(31)
hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)
t_ = lambda dur: np.arange(int(dur * SR)) / SR


def band(x, lo=None, hi=None, order=2):
    if lo:
        x = sosfilt(butter(order, lo, 'high', fs=SR, output='sos'), x)
    if hi:
        x = sosfilt(butter(order, hi, 'low', fs=SR, output='sos'), x)
    return x


def bend(x, cents):
    """Replays x with its pitch moved by `cents` (an array over its length)."""
    pos = np.cumsum(2 ** (np.asarray(cents) / 1200))
    return np.interp(pos - pos[0], np.arange(len(x)), x, right=0)


# --- Instruments: each returns one note at about the same loudness ------------------------------------------------

def pluck(f, dur, bright=0.5, ring=2.5, pick=0.13):
    """A plucked string (Karplus-Strong): a burst of noise going round a loop that loses its brightness."""
    n = int((dur + 0.35) * SR)
    burst = np.zeros(n)
    period = SR / f
    m = int(period)
    burst[:m] = band(rng.uniform(-1, 1, m), hi=min(20000, f * (4 + 26 * bright)))
    k = max(1, int(period * pick))
    burst[k:] -= burst[:-k] * 0.9  # where the string is picked
    soft = 0.5 - 0.35 * bright
    whole = int(period - soft)
    frac = period - soft - whole
    g = 0.001 ** (1 / (f * ring))
    taps = g * np.convolve([1 - soft, soft], [1 - frac, frac])
    y = lfilter([1], np.concatenate([[1], np.zeros(whole - 1), -taps]), burst)
    y *= np.minimum(1, np.maximum(0, (dur + 0.35 - t_(dur + 0.35)[:n]) / 0.3))  # damped by the next note
    return y / (np.sqrt(np.mean(y[: SR // 3] ** 2)) + 1e-9)


def guzheng(f, dur):
    y = pluck(f, max(dur, 0.9), 0.75, 3.2, 0.09)
    t = np.arange(len(y)) / SR
    return bend(y, 14 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.18) * 4, 0, 1) if dur >= 1 else np.zeros(len(y)))


def gambus(f, dur):
    y = pluck(f, dur, 0.3, 1.5, 0.2) * 0.8 + pluck(f * 1.0015, dur, 0.45, 1.2, 0.11) * 0.6  # paired strings
    if dur >= 1.5:  # long notes are trembled, as an oud player does
        s = int(SR * 0.125)
        for i in range(2, int(dur / 0.125)):
            again = pluck(f, 0.2, 0.35, 0.9, 0.18) * 0.45
            y[i * s : i * s + len(again)] += again[: max(0, len(y) - i * s)]
    return y


def sitar(f, dur):
    y = pluck(f, max(dur, 0.7), 0.85, 2.6, 0.06)
    t = np.arange(len(y)) / SR
    y = bend(y, -90 * np.exp(-t * 28) + (18 * np.sin(2 * np.pi * 5 * t) * np.clip(t - 0.3, 0, 1) if dur >= 1 else 0))
    buzz = band(np.tanh(y * 3.2) - np.tanh(y), lo=1200, hi=7500)  # the flat bridge's buzz
    return y * 0.75 + buzz * 0.8


def _pitch(f, n, vib=0.0, rate=5.2, scoop=0.0):
    t = np.arange(n) / SR
    cents = vib * np.sin(2 * np.pi * rate * t) * np.clip((t - 0.22) * 3, 0, 1) - scoop * np.exp(-t * 30)
    return 2 * np.pi * np.cumsum(f * 2 ** (cents / 1200)) / SR


def _shape(n, a, r):
    t = np.arange(n) / SR
    return np.clip(t / a, 0, 1) * np.clip((n / SR - t) / r, 0, 1)


def flute(f, dur, breath=0.12, vib=16, scoop=45):
    n = int((dur * 0.97 + 0.06) * SR)
    ph = _pitch(f, n, vib, 5.4, scoop)
    tone = np.sin(ph) + 0.32 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph) + 0.04 * np.sin(4 * ph)
    air = band(rng.normal(0, 1, n), lo=f * 0.9, hi=min(f * 3.2, 15000), order=1)
    return (tone + breath * air) * _shape(n, 0.045, 0.07) * 1.3


def reed(f, dur):
    """An accordion: pairs of reeds slightly out of tune with each other."""
    n = int((dur * 0.95 + 0.05) * SR)
    y = np.zeros(n)
    for cents, g in ((-7, 0.8), (0, 1), (8, 0.8)):
        ph = _pitch(f * 2 ** (cents / 1200), n)
        y += g * sum(np.sin(k * ph) / k ** 1.25 for k in range(1, 12) if k * f < 15000)
    return band(y, lo=180, hi=4200) * _shape(n, 0.03, 0.05) * 0.62


def brass(f, dur, mellow=False):
    n = int((dur * 0.88 + 0.05) * SR)
    env = _shape(n, 0.028, 0.06)
    t = np.arange(n) / SR
    bright = np.clip(0.45 + 0.55 * np.exp(-t * 5), 0, 1) * env  # the attack is brightest
    ph = _pitch(f, n, 9, 5, 30)
    y = sum(np.sin(k * ph + 0.3 * k) * bright ** (1 + 0.22 * k * (1.7 if mellow else 1)) / k ** 0.62 for k in range(1, 15) if k * f < 15000)
    return y * 0.75


def bells(f, dur):
    t = t_(1.1)
    return sum(g * np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) for m, g, d in ((1, 1, 4.5), (2.76, 0.45, 9), (5.4, 0.2, 18))) * 1.5


def bass(f, dur):
    return band(pluck(f, min(dur, 0.9), 0.15, 1.6, 0.3), hi=900)


def tanpura(f, dur):
    y = pluck(f, dur, 0.9, 5, 0.04)
    return y * 0.6 + band(np.tanh(y * 2.5), lo=700, hi=5000) * 0.35


# --- Drums and metal ----------------------------------------------------------------------------------------------

def skin(f0, f1, dur, click=0.3, click_hz=(900, 5000), drop=26):
    t = t_(dur)
    tone = np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * drop)) / SR) * np.exp(-t * 5.5 / dur)
    return tone + click * band(rng.normal(0, 1, len(t)), *click_hz) * np.exp(-t * 90)


def metal(dur, base, lo, decay, partials=9):
    t = t_(dur)
    ring = sum(np.sin(2 * np.pi * base * r * t + p) for r, p in zip(rng.uniform(1, 7, partials), rng.uniform(0, 6, partials))) / partials
    return (ring + 0.8 * band(rng.normal(0, 1, len(t)), lo=lo)) * np.exp(-t * decay) * np.clip(t * 900, 0, 1)


def gong(f, dur=2.4, rise=0.0):
    t = t_(dur)
    p = np.cumsum(f * (1 + rise * (1 - np.exp(-t * 7)))) * 2 * np.pi / SR
    return sum(g * np.sin(p * m) * np.exp(-t * d) for m, g, d in ((1, 1, 1.7), (1.52, 0.6, 2.4), (2.03, 0.5, 2.8), (2.74, 0.35, 4), (3.6, 0.25, 6))) * np.clip(t * 120, 0, 1)


def snare(dur=0.17, g=1.0):
    t = t_(dur)
    return g * (0.6 * np.sin(2 * np.pi * 195 * t) * np.exp(-t * 30) + band(rng.normal(0, 1, len(t)), lo=1400, hi=9000) * np.exp(-t * 26))


HITS = {
    # Lion dance: the big drum, its rim, the cymbals (open and choked) and the small gong whose note rises.
    'D': lambda: skin(150, 78, 0.5, 0.25), 'd': lambda: skin(165, 92, 0.28, 0.2) * 0.6, 'r': lambda: skin(900, 700, 0.06, 0.6) * 0.5,
    'C': lambda: metal(0.6, 640, 3000, 7), 'c': lambda: metal(0.13, 640, 3000, 30) * 0.8, 'G': lambda: gong(310, 1.1, 0.12) * 0.6, 'W': lambda: gong(98, 3.2) * 0.9,
    # Kompang: the open "pung", the slapped "pak", and a deep frame drum under them.
    'P': lambda: skin(235, 178, 0.24, 0.3, (700, 3500)), 'k': lambda: skin(520, 430, 0.07, 0.9, (1500, 7000)) * 0.75, 'B': lambda: skin(120, 82, 0.4, 0.15),
    # The marching band.
    'S': lambda: snare(), 's': lambda: snare(0.09, 0.45), 'M': lambda: skin(105, 58, 0.42, 0.2, (300, 1800)), 'X': lambda: metal(1.5, 520, 2600, 3.2),
    # Tabla (na, tin, and ge, whose note is pushed up by the palm), dhol, and finger cymbals.
    'n': lambda: (skin(588, 587, 0.2, 0.5, (2000, 9000)) + 0.5 * skin(1175, 1174, 0.2, 0)) * 0.7, 't': lambda: skin(440, 440, 0.32, 0.2, (1500, 6000)) * 0.6,
    'g': lambda: skin(84, 118, 0.42, 0.2, (300, 1500), drop=9), 'H': lambda: skin(135, 70, 0.38, 0.3), 'm': lambda: (np.sin(2 * np.pi * 2637 * t_(0.9)) + 0.6 * np.sin(2 * np.pi * 3960 * t_(0.9))) * np.exp(-t_(0.9) * 6) * 0.35,
}

# --- The mixer ----------------------------------------------------------------------------------------------------

MAJOR, MINOR = (0, 2, 4, 5, 7, 9, 11), (0, 2, 3, 5, 7, 8, 10)


class Song:
    def __init__(self, bpm, bars, key, scale=MAJOR, swing=0.0):
        self.beat, self.bars, self.key, self.scale, self.swing = 60 / bpm, bars, key, scale, swing
        self.n = int(round(bars * 4 * self.beat * SR))
        self.stems = {}

    def _put(self, stem, y, beat, g):
        whole, part = divmod(beat, 1)
        if self.swing and abs(part - 0.5) < 0.01:
            part += self.swing
        at = max(0, int(((whole + part) * self.beat + rng.normal(0, 0.004)) * SR))
        s = self.stems.setdefault(stem, np.zeros(self.n + 6 * SR))
        s[at : at + len(y)] += y[: len(s) - at] * g

    def degree(self, d):
        up = d.count("'") - d.count(',')
        sharp = d.count('#') - d.count('b')
        i = int(d.strip("',#b")) - 1
        return self.key + self.scale[i] + 12 * up + sharp

    def triad(self, root):
        i = int(root.strip('#')) - 1
        notes = [self.key + self.scale[(i + s) % 7] + 12 * ((i + s) // 7) for s in (0, 2, 4)]
        notes[1] += '#' in root  # a major chord on the fifth of a minor key
        return notes

    def tune(self, stem, voice, text, bar=0, octave=0, g=1.0, harmony=''):
        """Plays "degree:beats" notes from a bar. `harmony`: its chords, for a second voice on the chord note below."""
        at = bar * 4.0
        for tok in text.replace('|', ' ').split():
            d, _, b = tok.partition(':')
            b = float(b or 1)
            if d != '-':
                midi = self.degree(d) + 12 * octave
                accent = 1.08 if at % 4 < 0.01 else 0.92 if at % 1 else 1.0
                self._put(stem, voice(hz(midi), b * self.beat), at, g * accent * rng.uniform(0.94, 1.04))
                if harmony:
                    chord = {m % 12 for m in self.triad(harmony.split()[int((at - bar * 4) // 2)])}
                    low = next(m for m in range(midi - 3, 0, -1) if m % 12 in chord)
                    self._put(stem, voice(hz(low), b * self.beat), at, g * 0.55)
            at += b
        assert abs((at / 4) % 1) < 1e-6, f'{stem}: the tune does not fill its bars ({at} beats)'

    def drums(self, stem, pattern, bar, times=1, g=1.0):
        """One bar of sixteenths a time: letters are HITS, a dot is silence."""
        steps = pattern.replace(' ', '')
        assert len(steps) % 16 == 0, pattern
        for rep in range(times):
            for i, ch in enumerate(steps):
                if ch != '.':
                    self._put(stem, HITS[ch](), (bar + rep * len(steps) // 16) * 4 + i / 4, g * (1.0 if i % 4 == 0 else 0.82) * rng.uniform(0.92, 1.05))

    def chords(self, stem, voice, names, bar, rhythm, g=1.0, octave=-1, low=None):
        """names: one chord root (a scale degree) per half bar; rhythm: beats within the half bar it is played on."""
        for h, root in enumerate(names.replace('|', ' ').split()):
            notes = self.triad(root)
            for b, length in rhythm:
                for m in notes if low is None else [notes[0]]:
                    self._put(stem, voice(hz(m + 12 * (octave if low is None else low)), length * self.beat), bar * 4 + h * 2 + b, g)

    def mix(self, levels, room=1.1, wet=0.16):
        """levels: stem -> (loudness in dB, left-right -1..1, echo 0..1). Each stem is set to its loudness, then summed."""
        t = t_(room * 1.6)
        ir = np.stack([band(rng.normal(0, 1, len(t)), lo=220, hi=5200) * np.exp(-6.9 * t / room) for _ in 'lr'])
        ir /= np.sqrt((ir**2).sum(axis=1, keepdims=True))
        out = np.zeros((2, self.n + 6 * SR))
        send = np.zeros_like(out)
        assert set(levels) == set(self.stems), set(levels) ^ set(self.stems)
        for name, (db, pan, echo) in levels.items():
            s = self.stems[name]
            block = np.sqrt(np.convolve(s[: self.n] ** 2, np.ones(SR // 5) / (SR // 5), 'same')[:: SR // 20])
            s = s * 10 ** (db / 20) / (np.percentile(block[block > block.max() * 0.05], 80) + 1e-9)
            for c, side in enumerate((np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4))):
                out[c] += s * side
                send[c] += s * side * echo
        for c in (0, 1):
            out[c] += wet * fftconvolve(send[c], ir[c])[: out.shape[1]]
        # Fold the tail onto the start, so the loop has no seam.
        tail = out[:, self.n :]
        out = out[:, : self.n]
        out[:, : tail.shape[1]] += tail
        out = lfilter([1 - 0.42], [1, -0.42], out)  # a little softer on top, like the recorded tracks
        return np.tanh(out / np.percentile(np.abs(out), 99.9) * 0.8)


# --- The four pieces ----------------------------------------------------------------------------------------------

def cny():
    """Chinese New Year: a guzheng tune, a bamboo flute answer, and a lion dance."""
    s = Song(118, 32, 62)  # D, the five-note scale
    a = "5:.5 6:.5 1':1 1':.5 2':.5 1':1 | 6:.5 1':.5 6:.5 5:.5 3:2 | 5:.5 6:.5 5:.5 3:.5 2:1 3:1 | 5:3 -:1 | 5:.5 6:.5 1':1 1':.5 2':.5 3':1 | 2':.5 3':.5 2':.5 1':.5 6:2 | 5:.5 3:.5 5:.5 6:.5 1':.5 6:.5 5:.5 3:.5 | 2:1 3:.5 2:.5 1:2"
    b = "3':2 2':1 1':1 | 2':1.5 3':.5 2':2 | 1':1.5 2':.5 1':1 6:1 | 5:4 | 6:1.5 1':.5 2':1 1':1 | 3':1 2':1 1':1 6:1 | 5:1 6:1 1':1 2':1 | 1':4"
    one, five, six = "1:.5 3:.5 5:.5 1':.5 5:.5 3:.5 5:.5 3:.5", "5,:.5 2:.5 5:.5 6:.5 5:.5 2:.5 5:.5 2:.5", "6,:.5 1:.5 3:.5 6:.5 3:.5 1:.5 3:.5 1:.5"
    call = "1':.5 1':.5 1':1 6:.5 5:.5 6:1 | -:4 | 3:.5 5:.5 6:1 5:.5 6:.5 1':1 | -:4"
    s.tune('zheng', guzheng, a, 0)
    s.tune('zheng', guzheng, a, 16)
    s.tune('flute', flute, a, 16, g=0.8)
    s.tune('flute', flute, b, 8)
    s.tune('zheng2', guzheng, ' | '.join([one, five, six, five, six, one, five, one]), 8, octave=-1)
    s.tune('zheng', guzheng, call + ' | ' + call, 24)
    s.tune('flute', flute, call, 28, g=0.8)
    roots = '1 1 6 6 5 5 5 5 1 1 6 6 5 5 5 1'
    for bar in (0, 16):
        s.chords('bass', bass, roots, bar, [(0, 1), (1.5, 0.5)], low=-2)
    s.chords('bass', bass, '1 1 5 5 6 6 5 5 6 6 1 1 5 5 1 1', 8, [(0, 1.5)], low=-2)
    s.drums('drum', 'D...d.d.D...d...', 0, 7)
    s.drums('drum', 'D.d.D.d.DdDdD...', 7)
    s.drums('drum', 'D.......d...d...', 8, 8)
    s.drums('drum', 'D..dD.d.D.d.D.d.', 16, 7)
    s.drums('drum', 'DdDdDdDdD...D...', 23)
    lion = 'D..dD.d.D.D.D...' 'rrd.rrd.DdDdD...'
    s.drums('drum', lion, 24, 4)
    s.drums('metal', '....c.......c...', 0, 8, 0.7)
    s.drums('metal', '....c.c.....c.c.', 16, 8, 0.8)
    s.drums('metal', 'C...c.c.C.c.C...' '....c...c.c.C...', 24, 4)
    s.drums('gong', 'G...............' '........G.......', 16, 4)
    s.drums('gong', 'W...............' + '.' * 112, 0)
    s.drums('gong', 'W...............' + '.' * 112, 24)
    return s.mix({'zheng': (-17, -0.2, 0.9), 'zheng2': (-24, 0.4, 1), 'flute': (-19, 0.2, 1), 'bass': (-21, 0, 0.1), 'drum': (-17.5, 0, 0.5), 'metal': (-26, 0.3, 0.6), 'gong': (-25, -0.4, 1)})


def raya():
    """Hari Raya: a zapin tune on the gambus, a joget answer on the accordion, and interlocking kompang."""
    s = Song(106, 36, 62, MINOR, swing=0.04)  # D minor, its middle part in F major
    a = "5:1 5:.5 6:.5 5:.5 4:.5 3:1 | 4:.5 5:.5 4:.5 3:.5 2:2 | 2:.5 3:.5 4:1 4:.5 3:.5 2:1 | 3:.5 2:.5 #7,:.5 2:.5 1:2 | 5:1 5:.5 6:.5 5:.5 4:.5 3:1 | 4:.5 5:.5 6:.5 5:.5 1':2 | 1':.5 7:.5 6:.5 5:.5 4:.5 3:.5 2:1 | 4:.5 3:.5 2:.5 #7,:.5 1:2"
    # In F major, written on the D minor scale: 3 is F.
    b = "7:1.5 1':.5 7:1 5:1 | 6:1 5:.5 6:.5 7:2 | 1':1.5 7:.5 6:1 4:1 | 5:3 -:1 | 7:1.5 1':.5 3':1 1':1 | 7:1 6:.5 5:.5 4:2 | 6:1 7:.5 6:.5 5:1 4:1 | 3:.5 2:.5 #7,:.5 2:.5 1:2"
    fill = "-:3 1:.5 2:.5 | -:4 | -:3 5:.5 4:.5 | -:4 | -:3 1:.5 2:.5 | -:4 | -:4 | -:4"
    chords_a = '1 1 5# 5# 4 4 5# 1 1 1 4 1 4 4 5# 1'
    chords_b = '3 3 6 7 6 4 3 3 3 1 7 7 4 4 5# 1'
    for bar in (2, 26):
        s.tune('gambus', gambus, a, bar)
        s.chords('bass', bass, chords_a, bar, [(0, 0.75), (1.5, 0.5)], low=-2)
        s.chords('strum', gambus, chords_a, bar, [(0.5, 0.25), (1, 0.25)], octave=0, g=0.5)
    s.tune('flute', flute, a, 26, octave=1, g=0.6)
    s.tune('reed', reed, b, 10, harmony=chords_b)
    s.tune('gambus', gambus, fill, 10, g=0.7)
    s.tune('reed', reed, b, 18, harmony=chords_b)
    s.tune('gambus', gambus, b, 18, g=0.8)
    for bar in (10, 18):
        s.chords('bass', bass, chords_b, bar, [(0, 0.75), (1, 0.5), (1.5, 0.5)], low=-2)
        s.chords('strum', gambus, chords_b, bar, [(0.5, 0.25), (1.5, 0.25)], octave=0, g=0.5)
    # Two kompang players answer each other; together they fill the bar.
    one, two = 'P...k.k.P..kk...', '..k.P..k..k.P.kk'
    s.drums('kompang', one, 0, 36)
    s.drums('kompang2', two, 1, 35)
    s.drums('kompang', 'P.PkP.PkP.PkPkPk', 9)
    s.drums('kompang', 'P.PkP.PkP.PkPkPk', 25)
    s.drums('kompang2', 'P.k.P.k.PkPkP...', 34, 2)
    s.drums('low', 'B.....B.B.......', 0, 36)
    return s.mix({'gambus': (-16.5, -0.15, 0.8), 'reed': (-19, 0.2, 0.7), 'flute': (-25, 0.35, 1), 'strum': (-27, 0.35, 0.6), 'bass': (-20, 0, 0.1), 'kompang': (-20, -0.4, 0.6), 'kompang2': (-22, 0.45, 0.6), 'low': (-20, 0, 0.3)})


def merdeka():
    """Merdeka: a marching band. The tune is ours and is not the national anthem or any patriotic song."""
    s = Song(114, 34, 58)  # B flat major
    a = "1:1 1:.75 1:.25 3:1 5:1 | 6:1.5 5:.5 5:2 | 4:1 4:.75 4:.25 3:1 1:1 | 2:3 -:1 | 1:1 1:.75 1:.25 3:1 5:1 | 1':1.5 7:.5 6:2 | 5:1 4:.5 3:.5 2:1 3:.5 2:.5 | 1:3 -:1"
    b = "5:2 3:1 1:1 | 6:2 4:2 | 5:1 5:.5 6:.5 7:1 5:1 | 1':3 -:1 | 1':2 7:1 6:1 | 5:2 3:2 | 4:1 3:1 2:1 7,:1 | 1:3 -:1"
    top = "1':.5 5:.5 3:.5 5:.5 1':1 5:1 | 1':.5 6:.5 4:.5 6:.5 1':2 | 6:.5 4:.5 6:.5 1':.5 5:1 3:1 | 2:.5 5:.5 7:.5 5:.5 2':2 | 1':.5 5:.5 3:.5 5:.5 1':1 5:1 | 6:.5 1':.5 6:.5 4:.5 1':2 | 3':1 2':1 7:1 2':1 | 1':3 -:1"
    top_b = "1':.5 5:.5 3:.5 5:.5 1':1 5:1 | 1':.5 6:.5 4:.5 6:.5 1':1 6:1 | 2':.5 7:.5 5:.5 7:.5 2':1 7:1 | 1':.5 5:.5 3:.5 5:.5 3':1 -:1 | 3':.5 1':.5 6:.5 1':.5 3':1 1':1 | 3':.5 1':.5 5:.5 1':.5 3':1 5:1 | 2':.5 6:.5 4:.5 6:.5 2':1 7:1 | 1':3 -:1"
    chords_a = '1 1 4 1 4 1 5 5 1 1 4 4 1 5 1 1'
    chords_b = '1 1 4 4 5 5 1 1 6 6 1 1 2 5 1 1'
    for bar in (2, 26):
        s.tune('brass', brass, a, bar, octave=1, harmony=chords_a)
        s.chords('tuba', lambda f, d: brass(f, d, True), chords_a, bar, [(0, 0.8)], low=-1)
        s.chords('horns', lambda f, d: brass(f, d, True), chords_a, bar, [(1, 0.4), (1.5, 0.3)], octave=0, g=0.6)
    s.tune('flute', flute, b, 10, octave=1)
    s.tune('bells', bells, b, 10, octave=2, g=0.6)
    s.tune('brass', brass, b, 18, octave=1, harmony=chords_b)
    s.tune('flute', flute, top_b, 18, octave=1, g=0.6)
    s.tune('flute', flute, top, 26, octave=1, g=0.6)
    for bar in (10, 18):
        s.chords('tuba', lambda f, d: brass(f, d, True), chords_b, bar, [(0, 0.8)], low=-1)
        s.chords('horns', lambda f, d: brass(f, d, True), chords_b, bar, [(1, 0.5)], octave=0, g=0.6)
    beat, roll = 'S..sS.s.S..sS.s.', 'S.ssS.ssSsssSsss'
    s.drums('snare', beat, 0, 9)
    s.drums('snare', '....s.......s.s.', 10, 7)
    for bar in (1, 9, 17, 25, 33):
        s.drums('snare', roll, bar)
    s.drums('snare', beat, 18, 7)
    s.drums('snare', beat, 26, 7)
    s.drums('big', 'M.......M.......', 0, 34)
    for bar in (2, 18, 26):
        s.drums('crash', 'X...............', bar)
    return s.mix({'brass': (-17, 0, 0.9), 'flute': (-23, 0.3, 1), 'bells': (-26, -0.3, 1), 'tuba': (-21, -0.1, 0.4), 'horns': (-26, 0.35, 0.8), 'snare': (-24, 0.1, 0.7), 'big': (-19, 0, 0.4), 'crash': (-26, -0.2, 0.9)}, room=1.5)


def deepavali():
    """Deepavali: a sitar tune on a bright five-note scale, a bansuri answer, tabla, dhol and finger cymbals."""
    s = Song(116, 32, 62)  # D, using 1 2 3 5 7
    a = "1:.5 2:.5 3:1 3:.5 5:.5 3:1 | 2:.5 3:.5 2:.5 1:.5 7,:1 1:1 | 2:.5 3:.5 5:1 5:.5 7:.5 5:1 | 3:.5 5:.5 3:.5 2:.5 3:2 | 5:.5 7:.5 1':1 1':.5 2':.5 1':1 | 7:.5 1':.5 7:.5 5:.5 3:2 | 5:.5 3:.5 2:.5 3:.5 5:.5 3:.5 2:.5 1:.5 | 7,:.5 2:.5 1:3"
    b = "5:2 7:1 1':1 | 2':2 1':1 7:1 | 1':1.5 7:.5 5:2 | 3:1 5:1 7:2 | 1':1 2':1 3':2 | 2':1 1':.5 2':.5 1':1 7:1 | 5:1 3:1 2:1 3:1 | 1:4"
    quick = "1':.25 7:.25 5:.25 7:.25 1':.5 2':.5 1':.25 7:.25 5:.25 3:.25 5:1 | -:4 | 3:.25 5:.25 7:.25 5:.25 7:.5 1':.5 2':.25 1':.25 7:.25 5:.25 1':1 | -:4"
    answer = "-:4 | 3':.5 2':.5 1':.5 2':.5 1':1 7:1 | -:4 | 5:.5 7:.5 1':.5 2':.5 1':2"
    s.tune('sitar', sitar, a, 0)
    s.tune('flute', flute, b, 8)
    s.tune('sitar', sitar, a, 16)
    s.tune('flute', flute, a, 16, octave=1, g=0.6)
    s.tune('sitar', sitar, quick + ' | ' + quick, 24)
    s.tune('flute', flute, answer + ' | ' + answer, 24)
    s.tune('drone', tanpura, ' '.join(["5,:1 1:1 1:1 1,:1"] * 32), 0, octave=-1)
    # Keherwa, the eight-beat cycle: dha ge na tin, na ke dhin na.
    s.drums('tabla', 'n.t.n.t.n.t.n.n.', 0, 32)
    s.drums('tabla low', 'g..g......g.g...', 0, 32)
    s.drums('dhol', 'H..H..H...H.H...', 16, 7)
    s.drums('dhol', 'H.HHH.HHH.HHHHHH', 23)
    s.drums('dhol', 'H..HH.H.H..HH.HH', 24, 8)
    s.drums('cymbals', 'm.......m.......', 0, 16)
    s.drums('cymbals', 'm...m...m...m...', 16, 16)
    return s.mix({'sitar': (-17, -0.15, 0.8), 'flute': (-20, 0.2, 1), 'drone': (-29, 0.1, 0.7), 'tabla': (-22, 0.25, 0.4), 'tabla low': (-20, -0.1, 0.3), 'dhol': (-20, 0, 0.4), 'cymbals': (-31, -0.35, 1)})


SONGS = {'cny': cny, 'raya': raya, 'merdeka': merdeka, 'deepavali': deepavali}


def save(name, y):
    pcm = (y.T * 32767 * 0.9).astype('<i2').tobytes()
    # Levelled like the recorded tracks: -16 LUFS, measured first so the level never moves within the loop.
    ff = os.environ.get('FFMPEG', 'ffmpeg')
    raw = ['-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-']
    log = subprocess.run([ff, '-hide_banner', *raw, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], input=pcm, capture_output=True, check=True).stderr.decode(errors='ignore')
    now = float(log.rsplit('I:', 1)[1].split('LUFS')[0])
    path = os.path.join(OUT, f'music-{name}.mp3')
    subprocess.run([ff, '-v', 'error', '-y', *raw, '-af', f'volume={-16 - now}dB', '-b:a', '96k', path], input=pcm, check=True)
    print(f'{name}: {y.shape[1] / SR:.1f} s, {now:.1f} LUFS before levelling, {os.path.getsize(path) // 1024} KB')


if __name__ == '__main__':
    for name in sys.argv[1:] or SONGS:
        save(name, SONGS[name]())
