"""Studio Video Creation: catalogo dos estilos e elementos, busca e criacao de projetos de video.

    python studio.py catalogo              gera biblioteca/CATALOGO.md e catalogo.json
    python studio.py buscar quadro branco  procura estilos e elementos
    python studio.py novo nome --estilo lemo-whiteboard --formato longo|curto
    python studio.py teste
"""
import argparse, json, re, sys, unicodedata
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
BIB = RAIZ / 'biblioteca'
FORMATOS = {'longo': '1920x1080', 'curto': '1080x1920'}


def plano(t):
    return ''.join(c for c in unicodedata.normalize('NFKD', t.lower()) if not unicodedata.combining(c))


def ler(p):
    return p.read_text(encoding='utf-8', errors='replace')


def resumo(texto):
    """Titulo e primeiro paragrafo (ou citacao) de um markdown."""
    titulo = re.search(r'^# (.+)$', texto, re.M)
    par = next((l.lstrip('> ').strip() for l in texto.split('\n')
                if l.strip() and not l.startswith(('#', '!', '|', '[', '<', '-'))), '')
    return (titulo.group(1).split(' — ')[0].strip() if titulo else ''), par


def itens():
    out = []
    def poe(ident, tipo, pasta, readme, prompt, licenca):
        titulo, desc = resumo(ler(readme))
        out.append(dict(id=ident, tipo=tipo, nome=titulo or ident, descricao=desc,
                        prompt=prompt.relative_to(RAIZ).as_posix(), licenca=licenca))
    for tipo, sub in (('estilo', 'video-motion-design'), ('elemento', 'design-elements')):
        for d in sorted((BIB / 'gsartori' / sub).iterdir()):
            if (d / 'prompt.md').exists():
                poe(d.name, tipo, d, d / 'README.md', d / 'prompt.md', 'CC BY 4.0, Gabriel Sartori')
    for d in sorted((BIB / 'gsartori' / 'design-systems').iterdir()):
        if (d / 'rules.md').exists():
            poe(d.name + '-sistema', 'sistema', d, d / 'README.md', d / 'rules.md', 'CC BY 4.0, Gabriel Sartori')
    for d in sorted((BIB / 'lemo' / 'styles').iterdir()):
        if not d.name.startswith('_') and (d / 'STYLE.md').exists():
            poe('lemo-' + d.name, 'estilo', d, d / 'STYLE.md', d / 'STYLE.md', 'CC BY-NC 4.0, LemoLab (filmes seus: livres)')
    cab = BIB / 'claude-animation-base'
    poe('claude-animation-base', 'estilo', cab, cab / 'README.md', cab / 'README.md', 'MIT, John Heibel')
    return out


def catalogo():
    lista = itens()
    (BIB / 'catalogo.json').write_text(json.dumps(lista, ensure_ascii=False, indent=1), encoding='utf-8')
    md = [f'# Catálogo ({len(lista)} itens)', '', 'Gerado por `python studio.py catalogo`. Não editar à mão.']
    for tipo, titulo in (('estilo', 'Estilos de vídeo'), ('elemento', 'Elementos de design'), ('sistema', 'Sistemas de design')):
        grupo = [i for i in lista if i['tipo'] == tipo]
        md += ['', f'## {titulo} ({len(grupo)})', '']
        md += [f"- **{i['id']}** — [{i['nome']}](../{i['prompt']}): {i['descricao'][:160]}" for i in grupo]
    (BIB / 'CATALOGO.md').write_text('\n'.join(md) + '\n', encoding='utf-8')
    return lista


def buscar(termos):
    alvo = [plano(t) for t in termos]
    achados = []
    for i in itens():
        curto = plano(i['id'] + ' ' + i['nome'] + ' ' + i['descricao'])
        nota = sum(t in curto for t in alvo)
        if nota:
            achados.append((nota, i))
    return [i for _, i in sorted(achados, key=lambda x: (-x[0], x[1]['id']))]


def novo(nome, estilo, formato, raiz=None):
    if not re.fullmatch(r'[\w-]+', nome):
        sys.exit('nome: use letras, numeros, - e _')
    item = next((i for i in itens() if i['id'] == estilo), None)
    if estilo and not item:
        sys.exit(f'estilo desconhecido: {estilo} (use: python studio.py buscar ...)')
    p = (raiz or RAIZ / 'videos') / f'{date.today():%Y-%m-%d}-{nome}'
    if p.exists():
        sys.exit(f'ja existe: {p}')
    for sub in ('fontes', 'audio', 'saida'):
        (p / sub).mkdir(parents=True)
    ref = f"`{item['prompt']}` ({item['licenca']})" if item else '(escolher)'
    (p / 'BRIEF.md').write_text(f"""# {nome}

- Canal: (canais/...)
- Formato: {formato}, {FORMATOS[formato]}
- Estilo: {estilo or '(escolher)'} — {ref}
- Elementos: (nenhum)
- Motor: (Remotion, HyperFrames ou o do estilo)

## O que o espectador ganha (uma frase)

## Fontes dos fatos (guardar em fontes/)

## Roteiro

## Primeiro segundo: três versões

## Entrega
Seguir ../../guia/GUIA_CRIACAO.md e marcar a lista de conferência do fim.
""", encoding='utf-8')
    return p


def teste():
    import tempfile
    lista = catalogo()
    ids = [i['id'] for i in lista]
    assert len(ids) == len(set(ids)), 'ids repetidos'
    n = {t: sum(i['tipo'] == t for i in lista) for t in ('estilo', 'elemento', 'sistema')}
    assert n['estilo'] >= 128 and n['elemento'] >= 26, n
    assert all((RAIZ / i['prompt']).is_file() and i['nome'] for i in lista)
    assert any(i['id'] == 'lemo-whiteboard' for i in buscar(['whiteboard']))
    with tempfile.TemporaryDirectory() as t:
        p = novo('x', 'lemo-whiteboard', 'curto', Path(t))
        assert '1080x1920' in (p / 'BRIEF.md').read_text(encoding='utf-8')
    print('ok', n)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest='cmd', required=True)
    sp.add_parser('catalogo'); sp.add_parser('teste')
    sp.add_parser('buscar').add_argument('termos', nargs='+')
    a = sp.add_parser('novo'); a.add_argument('nome'); a.add_argument('--estilo'); a.add_argument('--formato', choices=FORMATOS, default='longo')
    args = ap.parse_args()
    if args.cmd == 'catalogo':
        print(len(catalogo()), 'itens em biblioteca/CATALOGO.md')
    elif args.cmd == 'teste':
        teste()
    elif args.cmd == 'buscar':
        for i in buscar(args.termos)[:25]:
            print(f"{i['id']:34} {i['tipo']:9} {i['descricao'][:90]}")
    else:
        print(novo(args.nome, args.estilo, args.formato))
