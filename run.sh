#!/bin/sh
# 방랑 마법사 — Termux에서 실행
#   sh run.sh [포트]   이 폴더를 로컬 서버로 띄우고 휴대폰 브라우저로 연다(기본 포트 8950)
# 지금은 화면(JS)과 게임이 한 덩어리인 판이다. 엔진을 Rust로 떼어 내면 이 파일이 빌드 · 서버 실행으로 바뀐다.
set -e
cd "$(dirname "$0")"
port=${1:-8950}
url="http://127.0.0.1:$port/index.html"
if command -v python3 >/dev/null 2>&1; then
  set -- python3 -m http.server "$port" --bind 127.0.0.1
elif command -v busybox >/dev/null 2>&1; then
  set -- busybox httpd -f -p "127.0.0.1:$port"
else
  echo "로컬 서버를 띄울 프로그램이 없습니다. Termux에서: pkg install python" >&2
  exit 1
fi
# 서버가 뜬 뒤 브라우저를 연다(Termux는 termux-open-url, PC는 xdg-open · open). 전체 화면은 게임의 설정에서 켠다.
(
  sleep 1
  if command -v termux-open-url >/dev/null 2>&1; then termux-open-url "$url"
  elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$url" >/dev/null 2>&1
  elif command -v open >/dev/null 2>&1; then open "$url"
  fi
) &
echo "방랑 마법사: $url  (끄려면 Ctrl+C)"
exec "$@"
