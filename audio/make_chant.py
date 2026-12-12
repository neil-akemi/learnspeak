"""Chant version of the hello-song chorus: Audrey's spoken chorus lines, each split at its commas into three
word groups, laid on a 100 bpm beat (one group every half bar) over soft claps, a shaker and a bell.
Each line is exactly two bars, so the four files play back to back in time. song_chorus_intro is one bar of beat."""
import numpy as np, wave, subprocess, sys
SR, BPM = 44100, 100
BEAT = 60 / BPM                     # 0.6 s
LEAD = 0.30                         # each word group starts this much before its beat, so the stressed syllable lands on it
rng = np.random.default_rng(7)

def rd(p):
    w = wave.open(p); return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768

def groups(a):
    hop = int(0.01 * SR); env = np.array([np.sqrt(np.mean(a[j:j + hop] ** 2)) for j in range(0, len(a) - hop, hop)])
    segs, start, sil, end = [], None, 0, 0
    for k, v in enumerate(env > 0.01):
        if v:
            start = k if start is None else start; sil = 0; end = k
        elif start is not None:
            sil += 1
            if sil >= 12: segs.append((start, end)); start = None
    if start is not None: segs.append((start, end))
    return [a[max(0, s * hop - int(0.02 * SR)):(e + 2) * hop] for s, e in segs]

def env_decay(n, t):
    return np.exp(-np.arange(n) / (t * SR))

def clap():
    n = int(0.18 * SR); x = rng.standard_normal(n) * env_decay(n, 0.035)
    x = np.convolve(x, np.ones(6) / 6, 'same')          # soften
    return x * 0.14

def shaker():
    n = int(0.06 * SR); x = rng.standard_normal(n) * env_decay(n, 0.012)
    x = x - np.convolve(x, np.ones(8) / 8, 'same')        # keep the high part
    return x * 0.045

def bell(f):
    n = int(1.2 * SR); t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / d) for m, a, d in [(1, 1, 0.6), (2.76, 0.35, 0.25), (5.4, 0.12, 0.12)])
    return x * 0.07

def thump():
    n = int(0.3 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (60 + 40 * np.exp(-t / 0.03)) * t) * env_decay(n, 0.08) * 0.18

def add(buf, x, at):
    i = int(round(at * SR)); j = min(len(buf), i + len(x))
    if i < len(buf): buf[i:j] += x[:j - i]

def backing(bars):
    buf = np.zeros(int(bars * 4 * BEAT * SR))
    for k in range(bars * 4):
        t = LEAD + k * BEAT
        if k % 4 == 0: add(buf, thump(), t); add(buf, bell(1046.5 if (k // 4) % 2 == 0 else 783.99), t)
        if k % 2 == 1: add(buf, clap(), t)
        add(buf, shaker(), t); add(buf, shaker() * 0.6, t + BEAT / 2)
    return buf

def save(x, name):
    x = np.clip(x, -0.98, 0.98)
    w = wave.open(f'{name}.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{name}.wav', '-c:a', 'aac', '-b:a', '96k', f'out/{name}.m4a'], check=True)

import os; os.makedirs('out', exist_ok=True)
save(backing(1), 'song_chorus_intro')
for i in range(1, 5):
    g = groups(rd(f'c{i}.wav'))
    assert len(g) == 3, (i, len(g))
    buf = backing(2)
    for n, piece in enumerate(g):
        add(buf, piece * 0.95, n * 2 * BEAT)     # word groups on beats 1 and 3 of bar one, beat 1 of bar two
    save(buf, f'song_chorus_{i}')
    print(i, 'groups', [round(len(p) / SR, 2) for p in g], 'length', round(len(buf) / SR, 2))
