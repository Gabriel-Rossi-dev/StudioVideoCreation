"""Teste de ponta a ponta do fluxo: studio.py novo -> voz Piper -> HyperFrames -> -14 LUFS -> MP4 + SRT."""
import shutil, subprocess, sys, wave
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
VOZ = Path(r'D:\Edicao de video\exemplos18\mar\voz')
sys.path.insert(0, str(RAIZ))
import studio
from piper import PiperVoice

existente = sorted((RAIZ / 'videos').glob('*-teste-do-estudio'))
p = existente[0] if existente else studio.novo('teste-do-estudio', 'whiteboard-explainer-motion', 'curto')
linhas = ['Este é o seu estúdio.', 'Cento e vinte e nove estilos e vinte e seis elementos.', 'Escolha um e comece.']
voz = PiperVoice.load(next(VOZ.glob('*.onnx')))
faixas, t, cues = [], 0.4, []
for i, frase in enumerate(linhas):
    w = p / 'audio' / f'{i}.wav'
    with wave.open(str(w), 'wb') as f:
        voz.synthesize_wav(frase, f)
    with wave.open(str(w)) as f:
        d = f.getnframes() / f.getframerate()
    cues.append((t, t + d, frase)); faixas.append(w); t += d + 0.35
dur = round(t + 0.6, 2)

comp = p / 'fontes' / 'comp'
comp.mkdir(exist_ok=True)
cartoes = ''.join(
    f'<div id="c{i}" class="clip" data-start="{a - .15:.2f}" data-duration="{b - a + .3:.2f}" data-track-index="1"><p>{s}</p></div>'
    for i, (a, b, s) in enumerate(cues))
anim = ''.join(f"tl.from('#c{i} p',{{opacity:0,y:60,duration:.4,ease:'power3.out'}},{a - .15:.2f});" for i, (a, b, s) in enumerate(cues))
(comp / 'index.html').write_text(f"""<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
<style>html,body{{margin:0;background:#f7f5ef}}#root{{width:1080px;height:1920px;position:relative;font-family:sans-serif}}
.clip{{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 110px}}
p{{font-size:96px;font-weight:800;line-height:1.15;text-align:center;color:#1c2a39;margin:0}}</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{dur}" data-width="1080" data-height="1920">{cartoes}</div>
<script>window.__timelines=window.__timelines||{{}};const tl=gsap.timeline({{paused:true}});{anim}window.__timelines.main=tl;</script>
</body></html>""", encoding='utf-8')

def hora(s):
    ms = int(round(s * 1000))
    return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'

(p / 'saida' / 'teste.srt').write_text(
    ''.join(f'{i}\n{hora(a)} --> {hora(b)}\n{s}\n\n' for i, (a, b, s) in enumerate(cues, 1)), encoding='utf-8')

mudo = p / 'saida' / 'sem_audio.mp4'
subprocess.run([shutil.which('npx'), '--offline', 'hyperframes', 'render', str(comp), '-o', str(mudo), '--quality', 'high'], check=True)
ent = [x for w in faixas for x in ('-i', str(w))]
filtro = ''.join(f'[{i + 1}:a]adelay={int(a * 1000)}:all=1[v{i}];' for i, (a, _, _) in enumerate(cues))
filtro += ''.join(f'[v{i}]' for i in range(len(cues))) + f'amix=inputs={len(cues)}:normalize=0,apad=whole_dur={dur}'
final = p / 'saida' / 'teste.mp4'
import json, re
alvo = 'loudnorm=I=-14:TP=-1.5:LRA=11'
m = subprocess.run(['ffmpeg', '-hide_banner', *ent, '-filter_complex', re.sub(r'\[(\d+):a\]', lambda g: f'[{int(g[1]) - 1}:a]', filtro) + ',' + alvo + ':print_format=json', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
m = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
filtro += f",{alvo}:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}[a]"
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mudo), *ent, '-filter_complex', filtro, '-map', '0:v', '-map', '[a]',
                '-c:v', 'copy', '-c:a', 'aac', '-ar', '48000', '-b:a', '192k', '-t', str(dur), str(final)], check=True)
mudo.unlink()
print(final, dur)
