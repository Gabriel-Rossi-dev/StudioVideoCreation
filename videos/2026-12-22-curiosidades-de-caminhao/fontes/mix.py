"""Trilha original (marimba/vibrafone sintetizados), efeitos e narração -> mix.wav"""
import json, wave
from pathlib import Path
import numpy as np
from scipy.signal import resample_poly

P = Path(__file__).resolve().parent.parent
tl = json.loads((P / 'fontes' / 'timeline.json').read_text(encoding='utf-8'))
SR = 48000; N = int(tl['DUR'] * SR)
rng = np.random.default_rng(1)

def add(buf, x, t, g=1.0):
    i = int(t * SR); x = x[:max(0, N - i)]; buf[i:i + len(x)] += x * g

def nota(midi, d=1.2, decay=4.0):
    t = np.arange(int(d * SR)) / SR; f = 440 * 2 ** ((midi - 69) / 12)
    x = np.sin(2*np.pi*f*t) + .25*np.sin(2*np.pi*4*f*t)*np.exp(-12*t) + .12*np.sin(2*np.pi*2*f*t)
    return x * np.exp(-decay*t) * np.minimum(1, t/.004) * np.minimum(1, (d-t)/.05)

voz = np.zeros(N)
for f in tl['falas']:
    with wave.open(str(P / 'audio' / f['file'])) as w:
        sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    add(voz, resample_poly(x, SR, sr), f['t'])
voz = np.tanh(voz / np.abs(voz).max() * 1.6)          # comprime os picos

mus = np.zeros(N); beat = 60 / 96
acordes = [(50, [62, 66, 69, 73]), (47, [59, 62, 66, 69]), (43, [55, 59, 62, 66]), (45, [57, 61, 64, 69])]
for k in range(int(tl['DUR'] / (beat / 2))):
    t = k * beat / 2; baixo, ac = acordes[(k // 8) % 4]
    add(mus, nota(ac[[0, 2, 1, 3, 2, 1, 3, 2][k % 8]] + 12, .9, 5), t, .5 if k % 2 == 0 else .32)
    if k % 8 == 0:
        add(mus, nota(baixo, 2.4, 1.6), t, .8)
        for m in ac: add(mus, nota(m, 2.4, 1.4), t, .16)

sfx = np.zeros(N)
for e in tl.get('EV', []):
    if e['type'] == 'whoosh':
        n = int(.6 * SR); r = rng.standard_normal(n)
        r = np.convolve(r, np.ones(24) / 24, 'same') * np.sin(np.linspace(0, np.pi, n)) ** 2
        add(sfx, r, e['t'], 1.0)
    elif e['type'] == 'hiss':                      # ar escapando
        n = int(1.3 * SR); r = np.diff(rng.standard_normal(n + 1))
        add(sfx, r * np.minimum(1, np.arange(n) / (SR * .03)) * np.exp(-2.6 * np.arange(n) / SR), e['t'], 1.4)
    elif e['type'] == 'clunk':                     # lona no tambor
        t = np.arange(int(.35 * SR)) / SR
        add(sfx, (np.sin(2*np.pi*85*t) + .5*np.sin(2*np.pi*640*t)*np.exp(-30*t)) * np.exp(-14*t), e['t'], 2.5)
    else:
        add(sfx, nota(86, .7, 7), e['t'], .5); add(sfx, nota(93, .7, 8), e['t'] + .06, .35)

rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 1e-3] ** 2))
mus *= rms(voz) / rms(mus) * 10 ** (-12 / 20)
# abaixa a música quando há fala
env = np.convolve((np.abs(voz) > .02).astype(float), np.ones(SR // 4) / (SR // 4), 'same')
mus *= 1 - .4 * np.clip(env * 3, 0, 1)
mus *= np.minimum(1, np.arange(N) / (SR * .2)) * np.minimum(1, (N - np.arange(N)) / (SR * 1.2))
mix = voz * .7 + mus * .7 + sfx * .12
mix *= .9 / np.abs(mix).max()
with wave.open(str(P / 'audio' / 'mix.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('mix ok', tl['DUR'])
