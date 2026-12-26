#!/bin/bash
# Compile shaders/*/*.frag and *.vert -> paket/contents/shaders/*.qsb, one flat folder (needs qt6-shadertools): tools/build-shaders.sh [NAME ...], without names all of them. HLSL is for Direct3D 11 on Windows: there, run windows/compile-shaders.py afterwards.
# In Git Bash: QSB=<path to qsb.exe> (from the package PySide6-Addons). The .glsl files are pasted in where #include stands:
# looked for in the folder of the shader, then in shaders/gemensamt.
# klot.frag and stjarnor.frag are built in several kinds (KINDS): name-kind.frag.qsb.
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")/.."
tmp=$(mktemp -d); trap 'rm -r -- "${tmp:?}"' EXIT
qsb=${QSB:-/usr/lib/qt6/bin/qsb}
declare -A KINDS=([klot]="STEN GAS RING JORD RGB" [stjarnor]="PLAN STEREO")
klistra() { awk -v mapp="$(dirname "$1")" '
  /^#include "[a-z]+\.glsl"$/ { n = substr($2, 2, length($2) - 2); f = mapp "/" n; if ((getline r < f) < 0) { f = "shaders/hamnen/" n; if ((getline r < f) < 0) f = "shaders/gemensamt/" n; if ((getline r < f) < 0) { print "missing include " n > "/dev/stderr"; exit 1 } }
    print r; while ((getline r < f) > 0) print r; close(f); next }
  { print }' "$1"; }
[ -z "$(basename -a shaders/*/*.frag shaders/*/*.vert | sort | uniq -d)" ] || { echo "two shaders have the same name" >&2; exit 1; }
for f in shaders/*/*.frag shaders/*/*.vert; do
  n=$(basename "$f"); b=${n%.*}; [ $# = 0 ] || [[ " $* " == *" $b "* ]] || continue; klistra "$f" > "$tmp/$n"
  if [ -n "${KINDS[$b]:-}" ]; then
    for k in ${KINDS[$b]}; do "$qsb" --glsl "300 es,330" --hlsl 50 -D "$k" -o "paket/contents/shaders/$b-${k,,}.${n##*.}.qsb" "$tmp/$n" & done
  else "$qsb" --glsl "300 es,330" --hlsl 50 -o "paket/contents/shaders/$n.qsb" "$tmp/$n" & fi
done
fel=0; for p in $(jobs -p); do wait "$p" || fel=1; done; [ $fel = 0 ] || { echo "a shader does not compile" >&2; exit 1; }
echo "$(ls paket/contents/shaders/*.qsb | wc -l) shaders ok"
