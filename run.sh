#!/bin/sh
# 방랑마법사. Termux에서 돌린다
#   sh run.sh            게임을 연다 (mage/)
#   sh run.sh island     하늘섬 뜯어보기
#   sh run.sh dens       곰굴 두 개
#   sh run.sh den        불곰의 겨울 굴
#   sh run.sh lair       만티코어 둥지
#   sh run.sh check      엔진의 짧은 시험
set -e
cd "$(dirname "$0")"
case "${1:-mage}" in
  mage) page=mage/index.html ;;
  island) page=apart/island/index.html ;;
  dens|den|lair) page=apart/$1/site/index.html ;;
  check) cd mage; exec node tools/check.mjs ;;
  *) sed -n 2,9p "$0"; exit 1 ;;
esac
port=${2:-8950}
url="http://127.0.0.1:$port/$page"
if command -v python3 >/dev/null 2>&1; then set -- python3 -m http.server "$port" --bind 127.0.0.1
elif command -v busybox >/dev/null 2>&1; then set -- busybox httpd -f -p "127.0.0.1:$port"
else echo "로컬 서버를 띄울 것이 없습니다. Termux에서: pkg install python" >&2; exit 1; fi
( sleep 1
  for o in termux-open-url xdg-open open; do command -v $o >/dev/null 2>&1 && { $o "$url" >/dev/null 2>&1; break; }; done ) &
echo "$url  (끄려면 Ctrl+C)"
exec "$@"
