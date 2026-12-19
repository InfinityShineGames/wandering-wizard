#!/bin/sh
# 방랑 마법사 — Termux에서 실행
#   sh run.sh [포트]   이 폴더를 로컬 서버로 띄우고 휴대폰 브라우저로 연다(기본 포트 8950)
#   sh run.sh check    푸시 전 문: 층 검사 + node 단위 시험 + 장면 시험 + cargo fmt · clippy · test (node가 있어야 한다 — Termux: pkg install nodejs)
#   sh run.sh scene <이름> [--show | --write --why "까닭"]   장면 하나를 엔진만으로 돌린다(scenes/<이름>.json). 기대값은 --write로만 고친다
#   sh run.sh scene --all  모든 장면
#   sh run.sh rust [포트]  Rust 게임 프로그램(crates/4-server, 실행 파일 wandering-wizard)을 빌드해 띄운다(기본 포트 8950).
#                         프로그램이 페이지와 /ws를 내주고 브라우저를 ?engine=rust로 연다. 판 밖 저장은 save/meta.json
# 기본(sh run.sh)은 1단계 판: 같은 페이지 안의 JS 엔진을 python 정적 서버로 띄운다(아티팩트와 같은 판).
set -e
cd "$(dirname "$0")"
case "${1:-}" in
  check)
    node tools/check-layers.mjs
    node tools/check-roam.mjs
    node --test tests/*.test.mjs
    node tools/scene.mjs --all
    # Rust 엔진(crates/) — cargo가 없으면 알리고 넘어간다(Termux: pkg install rust)
    if command -v cargo >/dev/null 2>&1; then
      cargo fmt --check
      cargo clippy --all-targets -- -D warnings
      cargo test
    else
      echo "cargo가 없어 Rust 시험을 건너뜀 (pkg install rust)"
    fi
    exit 0 ;;
  scene)
    shift
    exec node tools/scene.mjs "$@" ;;
  rust)
    # Rust 판 — cargo가 있어야 한다(Termux: pkg install rust). 브라우저는 프로그램이 연다.
    command -v cargo >/dev/null 2>&1 || { echo "cargo가 없습니다. Termux에서: pkg install rust" >&2; exit 1; }
    exec cargo run --release -p wiz-server -- --port "${2:-8950}" --root . ;;
esac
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
