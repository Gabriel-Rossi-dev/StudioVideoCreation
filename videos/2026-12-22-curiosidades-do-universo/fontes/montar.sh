#!/bin/sh
# Refaz o vídeo inteiro (Git Bash): sh fontes/montar.sh
set -e
export PYTHONIOENCODING=utf-8
P=$(cd "$(dirname "$0")/.." && pwd -W 2>/dev/null || pwd)
LIB="$P/../../biblioteca/lemo"
export PLAYWRIGHT_CHROME="D:/Edicao de video/exemplos18/web/node_modules/.remotion/chrome-headless-shell/158.0.8127.2-remotion-v3/win64/chrome-headless-shell-win64/chrome-headless-shell.exe"
PY="D:/Edicao de video/exemplos18/py/Scripts/python.exe"
"$PY" "$P/fontes/voz.py"
cd "$LIB"
node core/render/events.mjs "$P/fontes/film" --size 1080x1920
# os eventos da página entram no timeline que o mixer lê
node -e 'const fs=require("fs"),p=process.argv[1];const e=JSON.parse(fs.readFileSync(p+"/fontes/film/events.json"));const t=JSON.parse(fs.readFileSync(p+"/fontes/timeline.json"));t.EV=e.EV||e.events;fs.writeFileSync(p+"/fontes/timeline.json",JSON.stringify(t))' "$P"
"$PY" "$P/fontes/mix.py"
node core/render/video.mjs "$P/fontes/film" --size 1080x1920 --fps 24 --out "$P/saida/mudo.mp4"
sed 's/-crf 19/-crf 17/' core/render/mux.sh > "$P/fontes/mux.sh"
LEMO_COLOR=bt709 sh "$P/fontes/mux.sh" "$P/saida/mudo.mp4" "$P/audio/mix.wav" "$P/saida/curiosidades-do-universo.mp4" 24 0
rm "$P/saida/mudo.mp4"
