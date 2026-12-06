#!/bin/bash
# weld -> simplify (error-bounded, keeps silhouette) -> meshopt compress. No textures, so no KTX2 needed yet.
GT=/home/claude/tilelib/tools/node_modules/.bin/gltf-transform
IN=$1; OUT=$2
$GT weld "$IN" /tmp/_w.glb >/dev/null 2>&1 && \
$GT simplify /tmp/_w.glb /tmp/_s.glb --ratio 0.5 --error 0.0008 >/dev/null 2>&1 && \
$GT meshopt /tmp/_s.glb "$OUT" --level medium >/dev/null 2>&1
