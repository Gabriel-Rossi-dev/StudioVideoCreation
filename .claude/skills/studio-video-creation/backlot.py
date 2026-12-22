"""Mostra a produção no Backlot do OpenMontage (usado no lugar, sem copiar o código).

    python backlot.py abrir [video]                      sobe o painel em http://127.0.0.1:4751 e abre o navegador
    python backlot.py etapa <video> <etapa> <status>     [dados.json com os artifacts da etapa]
    python backlot.py importar <video>                   video já pronto: roteiro, cenas e MP4 no painel
    python backlot.py teste

<video> é o nome da pasta em videos/. Etapas e status: ver ETAPAS e STATUS.
"""
import json, os, shutil, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
VIDEOS = RAIZ / 'videos'
OM = Path(os.environ.get('OPENMONTAGE_DIR', r'D:\3d\OpenMontage'))
ETAPAS = ['research', 'proposal', 'idea', 'script', 'scene_plan', 'assets', 'edit', 'compose', 'publish']
STATUS = ['in_progress', 'awaiting_human', 'completed', 'failed']


def gravar(p, obj):
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix('.tmp')
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding='utf-8')
    tmp.replace(p)


def pasta(video):
    p = VIDEOS / video
    if not p.is_dir():
        sys.exit(f'não existe: {p}')
    if not (p / 'project.json').exists():
        gravar(p / 'project.json', {'version': '1.0', 'project_id': video, 'title': video[11:].replace('-', ' ').capitalize(),
                                     'created_at': datetime.now(timezone.utc).isoformat()})
    return p


def copiar_renders(p):
    # o Backlot só procura MP4 em renders/; os nossos saem em saida/
    for mp4 in (p / 'saida').glob('*.mp4'):
        if not mp4.name.startswith(('versao-', 'mudo')):
            (p / 'renders').mkdir(exist_ok=True)
            shutil.copy2(mp4, p / 'renders' / mp4.name)


def etapa(video, nome, status, artifacts=None):
    if nome not in ETAPAS or status not in STATUS:
        sys.exit(f'etapa: {ETAPAS}\nstatus: {STATUS}')
    p = pasta(video)
    dados = {'version': '1.0', 'project_id': video, 'stage': nome, 'status': status,
             'timestamp': datetime.now(timezone.utc).isoformat(), 'artifacts': artifacts or {}}
    for art, valor in dados['artifacts'].items():
        gravar(p / 'artifacts' / f'{art}.json', valor)
    gravar(p / f'checkpoint_{nome}.json', dados)
    copiar_renders(p)


def cenas_de(tl):
    """(início, fim, texto) de cada cena, a partir do timeline.json do estúdio."""
    cortes = [*tl['cenas'], tl['DUR']]
    return [(a, b, ' '.join(t for x, _, t in tl['cues'] if a - .05 <= x < b - .05)) for a, b in zip(cortes, cortes[1:])]


def importar(video):
    p = pasta(video)
    cenas = cenas_de(json.loads((p / 'fontes' / 'timeline.json').read_text(encoding='utf-8')))
    mp4 = p / 'saida' / f'{video[11:]}.mp4'
    secoes, plano, assets = [], [], []
    for i, (a, b, texto) in enumerate(cenas, 1):
        quadro = f'assets/images/cena-{i}.jpg'
        (p / quadro).parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str((a + b) / 2), '-i', str(mp4), '-frames:v', '1', str(p / quadro)], check=True)
        secoes.append({'id': f's{i}', 'label': f'Cena {i}', 'text': texto, 'start_seconds': a, 'end_seconds': b})
        plano.append({'id': f'c{i}', 'script_section_id': f's{i}', 'description': texto, 'start_seconds': a, 'end_seconds': b})
        assets.append({'id': f'q{i}', 'type': 'image', 'scene_id': f'c{i}', 'path': quadro})
    total = cenas[-1][1]
    arte = {'script': {'script': {'title': json.loads((p / 'project.json').read_text(encoding='utf-8'))['title'], 'total_duration_seconds': total, 'sections': secoes}},
            'scene_plan': {'scene_plan': {'scenes': plano}},
            'assets': {'asset_manifest': {'assets': assets}}}
    for nome in ETAPAS:
        etapa(video, nome, 'completed', arte.get(nome))


def abrir(video=None):
    py = OM / '.venv' / 'Scripts' / 'python.exe'
    if not py.exists():
        sys.exit(f'OpenMontage não encontrado em {OM} (defina OPENMONTAGE_DIR). Siga sem o painel.')
    env = {**os.environ, 'OPENMONTAGE_PROJECTS_DIR': str(VIDEOS), 'BACKLOT_PORT': '4751'}   # 4750 é o do OpenMontage
    sys.exit(subprocess.run([str(py), '-m', 'backlot', 'open', *([video] if video else [])], cwd=OM, env=env).returncode)


def teste():
    import tempfile
    global VIDEOS
    assert cenas_de({'cenas': [0, 5], 'DUR': 9, 'cues': [[.1, 2, 'a'], [2, 4, 'b'], [5.4, 8, 'c']]}) == [(0, 5, 'a b'), (5, 9, 'c')]
    with tempfile.TemporaryDirectory() as t:
        VIDEOS = Path(t)
        (VIDEOS / '2026-01-01-x' / 'saida').mkdir(parents=True)
        (VIDEOS / '2026-01-01-x' / 'saida' / 'x.mp4').write_bytes(b'0')
        etapa('2026-01-01-x', 'script', 'awaiting_human', {'script': {'sections': []}})
        p = VIDEOS / '2026-01-01-x'
        assert json.loads((p / 'checkpoint_script.json').read_text(encoding='utf-8'))['status'] == 'awaiting_human'
        assert (p / 'artifacts' / 'script.json').exists() and (p / 'renders' / 'x.mp4').exists() and (p / 'project.json').exists()
    print('ok')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    cmd, a = (sys.argv[1:] or [''])[0], sys.argv[2:]
    if cmd == 'abrir':
        abrir(*a)
    elif cmd == 'etapa' and len(a) >= 3:
        etapa(*a[:3], json.loads(Path(a[3]).read_text(encoding='utf-8')) if len(a) > 3 else None)
    elif cmd == 'importar' and len(a) == 1:
        importar(a[0])
    elif cmd == 'teste':
        teste()
    else:
        sys.exit(__doc__)
