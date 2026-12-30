#!/bin/bash
# 전체 검토. 쓰는 법: tests/run.sh [시작번호]  시작번호를 바꾸면 처음 보는 논문으로 검토한다
cd "$(dirname "$0")"; export LC_ALL=C.UTF-8 CSP=1; s=${1:-$((RANDOM + 5000))}; o=$(mktemp -d); echo "시작 번호 $s"
g() { n=$1; shift; timeout 170 node "$@" > "$o/$n" 2>&1; }
g 1 fuzz.js $s 6 0 & g 2 fuzz.js $((s + 100)) 16 8 .8 & g 3 mut.js & g 4 ui.js main & wait
g 5 cross.js $((s + 200)) 6 8 hwpx docx & g 6 ui.js stop & g 7 worker.js & g 8 num2.js & g 9 pick.js & wait
echo "== 오류 하나씩"; head -2 "$o/1"; echo "== 여러 오류와 흐려진 그림"; head -2 "$o/2"; echo "== 한글과 워드"; grep -m1 심은 "$o/5"
echo "== 정해진 사고"; echo "통과 $(grep -c ✓ "$o/3"), 실패 $(grep -c ✗ "$o/3")"; echo "== 화면"; for k in 4 6 9; do echo "통과 $(grep -c ✓ "$o/$k"), 실패 $(grep -c ✗ "$o/$k")$(grep -q "끝까지 돌았음" "$o/$k" || echo ", 중간에 끊김. $o/$k 를 보세요")"; done; grep -h ✗ "$o"/[3469]; echo "== 일꾼"; tail -1 "$o/7"; echo "자세한 기록 $o"
