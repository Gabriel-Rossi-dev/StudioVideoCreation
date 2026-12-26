# Studio Video Creation

Projeto de criação de vídeos. Para qualquer pedido de vídeo, use a skill `studio-video-creation`.

- `guia/GUIA_CRIACAO.md`: padrão de qualidade.
- `biblioteca/`: estilos e elementos de terceiros, com as licenças deles. O índice é `biblioteca/CATALOGO.md`.
- `studio.py`: comandos `catalogo`, `buscar`, `novo` e `teste`.
- `canais/`: um perfil por canal.
- `videos/`: uma pasta por vídeo.

O GitHub guarda só o que serve para criar vídeos (skill, guia, regras e ferramentas). Perfis de canal (`canais/`, menos o `_modelo.md`) e produções (`videos/`) são locais e não sobem.

## REGRA OBRIGATÓRIA: o mais chocante primeiro

Seguir ESTRITAMENTE, em todo vídeo, de qualquer canal, formato ou estilo, inclusive em cada episódio de série:

1. O vídeo abre com o momento mais chocante, surpreendente ou forte (poucos segundos), sem vinheta nem apresentação antes.
2. Só depois a história começa.
3. O gancho conversa com o espectador: fala direto com ele ("você"), com pergunta, ordem ou aviso. Palavra ou imagem solta, sem contexto, não é gancho.

Essa regra vale acima de moldes de roteiro e de prompts de estilo. Antes de mostrar um roteiro ou renderizar, conferir a abertura; se não cumprir, refazer.

## REGRA OBRIGATÓRIA: prévia antes de produzir

Vale para todo vídeo, longo e curto, de qualquer canal. Nunca produzir o vídeo completo sem prévia aprovada:

1. Plano de criação, com opções de gancho e de miniatura; esperar a escolha.
2. Roteiro completo; esperar a aprovação.
3. Amostra curta renderizada (cerca de 25 s) com o visual e a voz; esperar a aprovação.
4. Só então o longo e os curtos.

Escolher gancho e miniatura não autoriza produzir tudo. Ao refazer um visual, gerar arquivos novos e manter os anteriores para comparar.

## Geral ou do canal

Regra que vale para qualquer canal vai para a skill `studio-video-creation`. Regra de um canal só (visual, voz, fecho, temas, duração) vai para o perfil dele em `canais/`, que não sobe para o GitHub.
