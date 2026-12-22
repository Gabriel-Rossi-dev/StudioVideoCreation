# Studio Video Creation

Estúdio de criação de vídeos operado com o Claude Code: pauta, roteiro com fatos conferidos, estilo, narração, animação, revisão e entrega. Para qualquer pedido de vídeo, o Claude usa a skill `studio-video-creation`.

## Painel

A produção aparece no Backlot, o painel do [OpenMontage](https://github.com/OpenMontageInc/OpenMontage) (AGPL-3.0, instalado à parte):

```powershell
python .claude/skills/studio-video-creation/backlot.py abrir
```

![Biblioteca do Backlot com os vídeos do estúdio](docs/backlot-biblioteca.png)

![Projeto no Backlot: etapas, roteiro e cenas](docs/backlot-projeto.png)

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `.claude/skills/studio-video-creation/` | Fluxo de produção, motores e vozes |
| `guia/GUIA_CRIACAO.md` | Padrão de qualidade e lista antes de entregar |
| `canais/` | Um perfil por canal (`_modelo.md`) |
| `videos/` | Uma pasta por vídeo: `BRIEF.md`, `fontes/`, `saida/` |
| `studio.py` | Catálogo, busca de estilos e criação de projetos |

## Vídeos

| Pasta | Assunto |
|---|---|
| `videos/2026-12-22-curiosidades-de-caminhao` | Curto vertical em desenho técnico, voz Antonio |
| `videos/2026-12-22-curiosidades-do-universo` | Curto vertical, voz Piper |
| `videos/2026-12-22-teste-do-estudio` | Teste do fluxo |

## O que não está no repositório

A biblioteca de estilos e as skills de terceiros têm licenças próprias e não são redistribuídas aqui. Baixe nas fontes:

| Pasta | Origem | Licença |
|---|---|---|
| `biblioteca/lemo/` | https://github.com/lemomo-ai/lemo-opuscar | código MIT, documentos CC BY-NC 4.0 |
| `biblioteca/gsartori/` | https://github.com/gssartori/skills | CC BY 4.0 |
| `biblioteca/claude-animation-base/` | projeto de John Heibel | MIT |
| `.claude/skills/*` | skills de terceiros | a de cada uma |

Também ficam de fora os áudios intermediários, que os scripts geram de novo.

## Uso

```powershell
python studio.py catalogo
```

```powershell
python studio.py buscar quadro branco
```

```powershell
python studio.py novo meu-video --estilo lemo-whiteboard --formato curto
```

Os comandos acima precisam da `biblioteca/`.

Para refazer um vídeo, no Git Bash, dentro da pasta dele:

```bash
sh fontes/montar.sh
```

## Vozes

- **Português:** `pt-BR-AntonioNeural` (edge-tts, online). Reserva local: Piper.
- **Inglês:** Kokoro (local), padrão `af_heart`.

## Requisitos

Windows, Python, Node, FFmpeg e Git Bash. A skill e os scripts usam caminhos deste computador (`D:\Edicao de video\exemplos18`, `D:\Videos3D\.voz`): ajuste-os em outra máquina.
