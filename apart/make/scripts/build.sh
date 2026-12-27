#!/bin/sh
# 쓰기: sh scripts/build.sh <장면 폴더>   model.cpp가 있으면 모델을 뽑고, 엔진을 모아 <장면 폴더>/site 를 만든다
set -e
K=$(cd "$(dirname "$0")/.." && pwd); D=$(cd "$1" && pwd); mkdir -p "$D/site" "$D/raw"
if [ -f "$D/model.cpp" ] && { [ ! -f "$D/site/models.json" ] || [ "$D/model.cpp" -nt "$D/site/models.json" ] || [ -n "$(find "$K/engine" "$D" -maxdepth 1 -name '*.h' -newer "$D/site/models.json")" ]; }; then
  X=${CXX:-$(command -v g++ || command -v clang++)}; [ -n "$X" ] || { echo "C++ 컴파일러가 필요합니다 (g++ 또는 clang++)"; exit 1; }
  OMP=-fopenmp; echo "int main(){}" > "$D/raw/t.cpp"; $X $OMP "$D/raw/t.cpp" -o "$D/raw/t" 2>/dev/null || OMP=
  $X -std=c++17 -O3 -ffast-math $OMP -w -I"$K/engine" "$D/model.cpp" -o "$D/raw/model" 2>"$D/raw/err.txt" || { grep -m 12 "error" "$D/raw/err.txt" | cut -c1-260; exit 1; }
  rm -f "$D"/raw/*.raw; (cd "$D/raw" && ./model)
  python3 - "$D" <<'P'
import sys,glob,gzip,base64,json,os
d=sys.argv[1];o={os.path.basename(f)[:-4]:base64.b64encode(gzip.compress(open(f,'rb').read(),9)).decode() for f in sorted(glob.glob(d+'/raw/*.raw'))}
json.dump(o,open(d+'/site/models.json','w'));print('models.json KB:',{k:len(v)//1000 for k,v in o.items()})
P
fi
cp "$K"/engine/*.js "$D/site/"; cp "$D"/*.js "$D/index.html" "$D/site/"; for f in "$D"/*.css; do [ -f "$f" ] && cp "$f" "$D/site/"; done
[ -f "$D/slim.py" ] && (cd "$D" && python3 slim.py)
ls "$D/site"
