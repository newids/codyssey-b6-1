#!/usr/bin/env bash
# DB를 처음부터 새로 만들고 → 점검 → 핵심 쿼리 15개 → 보너스 실행, 결과를 results/에 저장한다.
# 사용: ./scripts/run_all.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB="$ROOT/library.db"
OUT="$ROOT/results"

command -v sqlite3 >/dev/null || { echo "sqlite3 CLI가 필요합니다 (brew install sqlite)"; exit 1; }
command -v python3 >/dev/null || { echo "python3가 필요합니다"; exit 1; }

echo "1) DB 초기화: $DB"
rm -f "$DB"
rm -f "$OUT"/*.txt

echo "2) 스키마 생성 (sqlite3 CLI로 01_schema.sql 실행)"
sqlite3 "$DB" < "$ROOT/sql/01_schema.sql"

echo "3) 샘플 데이터 입력 (sqlite3 CLI로 02_seed.sql 실행)"
sqlite3 "$DB" < "$ROOT/sql/02_seed.sql"

echo "4) 점검 → 핵심 쿼리 15개 → 보너스 실행 및 결과 저장"
python3 "$ROOT/scripts/sql_runner.py" --db "$DB" --out "$OUT" \
  "$ROOT/sql/00_check.sql" "$ROOT/sql/03_queries.sql" "$ROOT/sql/04_bonus.sql" > /dev/null

echo "완료: $(ls "$OUT"/*.txt | wc -l | tr -d ' ')개 결과 파일 → $OUT"
ls "$OUT"
