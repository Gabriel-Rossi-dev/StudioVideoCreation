"""Gera a narração (Piper pt-BR), o timeline.js da página e o .srt."""
import json, re, wave
from itertools import combinations
from pathlib import Path
from piper import PiperVoice, SynthesisConfig

P = Path(__file__).resolve().parent.parent
VOZ = Path(r'D:\Edicao de video\exemplos18\mar\voz')
# (cena, fala para a voz, legenda). Números por extenso na fala, em algarismos na legenda.
FALAS = [
 (0, 'Em Vênus, um dia dura mais que um ano.', None),
 (0, 'Mas o mais estranho é o último: quase todo o universo é um mistério.', None),
 (0, 'Ele leva duzentos e quarenta e três dias da Terra para girar em torno de si.', 'Ele leva 243 dias da Terra para girar em torno de si.'),
 (0, 'E só duzentos e vinte e cinco para dar a volta no Sol.', 'E só 225 para dar a volta no Sol.'),
 (1, 'A luz do Sol demora uns oito minutos e vinte segundos para alcançar a Terra.', 'A luz do Sol demora uns 8 minutos e 20 segundos para alcançar a Terra.'),
 (1, 'Você sempre vê o Sol do passado.', None),
 (2, 'Imagine uma estrela de nêutrons.', None),
 (2, 'Um cubinho de açúcar feito dela pesaria cerca de um bilhão de toneladas.', 'Um cubinho de açúcar feito dela pesaria cerca de 1 bilhão de toneladas.'),
 (3, 'E tudo o que conhecemos, estrelas, planetas e você, é só cinco por cento do universo.', 'E tudo o que conhecemos, estrelas, planetas e você, é só 5% do universo.'),
 (3, 'O resto é matéria escura e energia escura. E ninguém sabe o que são.', None),
 (4, 'Qual dessas você não sabia? Comenta aí.', None),
]

def pedacos(txt, maximo=30):
    # divide por frase e equilibra as partes, sem deixar palavra solta
    out = []
    for frase in re.split(r'(?<=[.?])\s+', txt):
        w, n = frase.split(), -(-len(frase) // maximo)
        while True:
            cortes = min(combinations(range(1, len(w)), n - 1),
                         key=lambda c: max(len(' '.join(w[i:j])) for i, j in zip((0, *c), (*c, len(w)))))
            partes = [' '.join(w[i:j]) for i, j in zip((0, *cortes), (*cortes, len(w)))]
            if max(map(len, partes)) <= maximo + 4:
                break
            n += 1
        out += partes
    return out

voz = PiperVoice.load(next(VOZ.glob('*.onnx')))
t, falas, cues, cenas, ultima = 0.15, [], [], [0.0], 0
for i, (cena, fala, leg) in enumerate(FALAS):
    if cena != ultima:
        t += 0.25; cenas.append(round(t, 3)); t += 0.45; ultima = cena
    w = P / 'audio' / f'{i}.wav'
    with wave.open(str(w), 'wb') as f:
        voz.synthesize_wav(fala, f, syn_config=SynthesisConfig(length_scale=0.95))
    with wave.open(str(w)) as f:
        d = f.getnframes() / f.getframerate()
    falas.append({'t': round(t, 3), 'd': round(d, 3), 'file': w.name})
    partes = pedacos(leg or fala); total = sum(map(len, partes)); a = t
    for s in partes:
        b = a + d * len(s) / total; cues.append([round(a, 3), round(b, 3), s]); a = b
    t += d + 0.2
dur = round(t + 1.4, 2)
data = {'DUR': dur, 'falas': falas, 'cues': cues, 'cenas': cenas}
(P / 'fontes' / 'film' / 'timeline.js').write_text('window.TL=' + json.dumps(data, ensure_ascii=False) + ';', encoding='utf-8')
(P / 'fontes' / 'timeline.json').write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')

def hora(s):
    ms = int(round(s * 1000))
    return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
(P / 'saida' / 'curiosidades-do-universo.srt').write_text(
    ''.join(f'{i}\n{hora(a)} --> {hora(b)}\n{s}\n\n' for i, (a, b, s) in enumerate(cues, 1)), encoding='utf-8')
assert len(cenas) == 5 and all(len(s) <= 34 for *_, s in cues)
print('dur', dur, 'cenas', cenas)
for f in falas: print(f)
