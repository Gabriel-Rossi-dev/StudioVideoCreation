# curiosidades-de-caminhao (produzido em 22/12/2026)

- Canal: não definido (criar canais/<nome>.md)
- Formato: curto, 1080x1920, 24 fps, ~45 s (suposição)
- Estilo: lemo-hardcore-info (caminhão em desenho técnico 3D que gira e abre) — `biblioteca/lemo/styles/hardcore-info/STYLE.md`, CC BY-NC 4.0; o filme é seu
  - Alternativas: lemo-iso-infographic (mais simples de fazer), lemo-blueprint (planta técnica azul)
- Elementos: nenhum
- Motor: o do estilo (biblioteca/lemo/core)
- Voz: edge-tts pt-BR-AntonioNeural (online; o texto vai para a Microsoft). Música e efeitos gerados em código. -14 LUFS

## O que o espectador ganha
Quatro fatos de caminhão que contrariam o que se imagina sobre freio, potência, tamanho e carga.

## Fontes dos fatos
fontes/FACTS.md

## Roteiro
| Tempo | Fala | Imagem |
|---|---|---|
| 0–3 s | Se o caminhão perde o ar, o freio não some. Ele entra sozinho. | Roda em corte; o ar escapa e a mola empurra a lona |
| 3–12 s | Quem segura o freio solto é o ar. Sem ar, uma mola forte aciona. Só não conte com isso pra parar em segurança. | Câmara de mola aberta, passo a passo |
| 12–21 s | O primeiro caminhão, de 1896, tinha 4 cavalos. | Carroça motorizada em linha; contador "4 cv" |
| 21–32 s | O maior comboio do mundo: 113 reboques, quase um quilômetro e meio, puxados por um só cavalo mecânico. Andou uns 150 metros. | Câmera recua ao longo dos reboques |
| 32–42 s | E o BelAZ 75710 leva, segundo o fabricante, 450 toneladas. Vazio, já pesa 360. | Caminhão de mina ao lado de um carro, em escala; balança |
| 42–45 s | Qual você não sabia? Comenta. | Os quatro em miniatura |

## Primeiro segundo: três versões
1. **Escolhida:** ar escapando e a mola travando a roda, "SEM AR, O FREIO ENTRA" (surpresa e movimento, entende sem som).
2. Comboio sem fim passando, "113 REBOQUES, 1 CAVALO".
3. Carro minúsculo ao lado do BelAZ, "450 TONELADAS".

## Etapas de produção
Refazer: `sh fontes/montar.sh` no Git Bash. Cenas em fontes/film/main.js; falas em fontes/voz.py (o roteiro final é o de lá).

## Publicação
- Título: "O freio do caminhão que entra quando o ar acaba"
- Sucesso: retenção e comentários; comparar depois de uns 10 vídeos.

## Entrega
Seguir ../../guia/GUIA_CRIACAO.md e marcar a lista de conferência do fim.
