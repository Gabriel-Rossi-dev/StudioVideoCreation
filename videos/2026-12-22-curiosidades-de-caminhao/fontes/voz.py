"""Narração (edge-tts pt-BR, envia o texto à Microsoft), timeline da página e .srt."""
import asyncio, json, re, subprocess, wave
from itertools import combinations
from pathlib import Path
import edge_tts

P = Path(__file__).resolve().parent.parent
VOZ = 'pt-BR-AntonioNeural'
NOME = 'curiosidades-de-caminhao'
# (cena, fala com números por extenso, legenda com algarismos)
FALAS = [
 (0, 'Se o caminhão perde o ar, o freio não some. Ele entra sozinho.', None),
 (1, 'Quem segura o freio solto é o ar.', None),
 (1, 'Se o ar vaza, uma mola forte aciona o freio.', None),
 (1, 'Só não conte com isso para parar em segurança.', None),
 (2, 'O primeiro caminhão, de mil oitocentos e noventa e seis, tinha só quatro cavalos.', 'O primeiro caminhão, de 1896, tinha só 4 cavalos.'),
 (3, 'O maior comboio já registrado teve cento e treze reboques, puxados por um só cavalo mecânico.', 'O maior comboio já registrado teve 113 reboques, puxados por um só cavalo mecânico.'),
 (3, 'Quase um quilômetro e meio. E ele andou só uns cento e cinquenta metros.', 'Quase 1,5 km. E ele andou só uns 150 metros.'),
 (4, 'Já o caminhão de mina Beláz leva, segundo o fabricante, quatrocentas e cinquenta toneladas.', 'Já o caminhão de mina BelAZ leva, segundo o fabricante, 450 toneladas.'),
 (4, 'Vazio, ele já pesa trezentas e sessenta.', 'Vazio, ele já pesa 360.'),
 (5, 'Qual você não sabia? Comenta aí.', None),
]

def pedacos(txt, maximo=28):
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

def sintetizar(texto, w, voz=VOZ):
    mp3 = w.with_suffix('.mp3')
    asyncio.run(edge_tts.Communicate(texto, voz).save(str(mp3)))
    # corta o silêncio das pontas e grava em WAV
    corte = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(mp3), '-af', corte, '-ar', '24000', '-ac', '1', str(w)], check=True)
    mp3.unlink()
t, falas, cues, cenas, ultima = 0.15, [], [], [0.0], 0
(P / 'audio').mkdir(exist_ok=True)
for i, (cena, fala, leg) in enumerate(FALAS):
    if cena != ultima:
        t += 0.3; cenas.append(round(t, 3)); t += 0.4; ultima = cena
    w = P / 'audio' / f'{i}.wav'
    sintetizar(fala, w)
    with wave.open(str(w)) as f:
        d = f.getnframes() / f.getframerate()
    falas.append({'t': round(t, 3), 'd': round(d, 3), 'file': w.name})
    partes = pedacos(leg or fala); total = sum(map(len, partes)); a = t
    for s in partes:
        b = a + d * len(s) / total; cues.append([round(a, 3), round(b, 3), s]); a = b
    t += d + 0.25
data = {'DUR': round(t + 1.8, 2), 'falas': falas, 'cues': cues, 'cenas': cenas}
(P / 'fontes' / 'film' / 'timeline.js').write_text('window.TL=' + json.dumps(data, ensure_ascii=False) + ';', encoding='utf-8')
(P / 'fontes' / 'timeline.json').write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')

def hora(s):
    ms = int(round(s * 1000))
    return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
(P / 'saida' / f'{NOME}.srt').write_text(
    ''.join(f'{i}\n{hora(a)} --> {hora(b)}\n{s}\n\n' for i, (a, b, s) in enumerate(cues, 1)), encoding='utf-8')
assert len(cenas) == 6 and all(len(s) <= 34 for *_, s in cues)
print('dur', data['DUR'], 'cenas', cenas)
