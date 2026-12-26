"""STEP_BY_STEP.md의 명령을 임시 폴더에서 실제로 실행하고, 그 출력을 모션 그래픽용 데이터로 저장한다.

사용: python3 scripts/collect_motion_data.py   →  demo/video/data.js
저장소의 library.db와 results/는 건드리지 않는다. 표준 라이브러리만 사용한다.
"""

import json
import shutil
import sqlite3
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "demo" / "video" / "data.js"
TABLES = ("category", "member", "book", "rental", "review")
RENTAL_VALUES = "(member_id, book_id, rented_at, due_date) VALUES (999, 2, '2026-11-28', '2026-12-12')"
MEMBER_INSERT = "INSERT INTO member (name, email, joined_at) VALUES "


def run(cwd: Path, *args: str, stdin: Path | None = None, may_fail: bool = False) -> str:
    """명령을 실행해 stdout+stderr를 돌려준다. 예상하지 못한 실패는 즉시 멈춘다."""
    data = stdin.read_text(encoding="utf-8") if stdin else None
    done = subprocess.run(args, cwd=cwd, input=data, capture_output=True, text=True)
    output = (done.stdout + done.stderr).strip()
    if done.returncode != 0 and not may_fail:
        raise RuntimeError(f"{' '.join(args)} 실패\n{output}")
    return output


def parse_result_tables(path: Path) -> list[dict]:
    """results/*.txt의 +---+ 표를 [{cols, rows}]로 바꾼다."""
    tables: list[dict] = []
    block: list[list[str]] = []
    for line in [*path.read_text(encoding="utf-8").splitlines(), ""]:
        if line.startswith("|"):
            block = [*block, [cell.strip() for cell in line.strip("|").split("|")]]
        elif not line.startswith("+") and block:
            tables = [*tables, {"cols": block[0], "rows": block[1:]}]
            block = []
    return tables


def read_seed(db: Path) -> dict:
    """쿼리가 데이터를 바꾸기 전(Step 4 직후)의 행과 스키마를 읽는다."""
    conn = sqlite3.connect(db)
    conn.row_factory = sqlite3.Row
    try:
        rows = {t: [dict(r) for r in conn.execute(f"SELECT * FROM {t} ORDER BY id")] for t in TABLES}
        unique = {(t, c["name"]) for t in TABLES for i in conn.execute(f"PRAGMA index_list({t})")
                  if i["origin"] == "u"
                  for cols in [conn.execute(f"PRAGMA index_info({i['name']})").fetchall()] if len(cols) == 1
                  for c in cols}
        columns = {
            t: [{"name": c["name"], "type": c["type"], "pk": bool(c["pk"]),
                 "notNull": bool(c["notnull"]), "unique": (t, c["name"]) in unique}
                for c in conn.execute(f"PRAGMA table_info({t})")]
            for t in TABLES
        }
        fks = [
            {"child": t, "column": f["from"], "parent": f["table"]}
            for t in TABLES for f in conn.execute(f"PRAGMA foreign_key_list({t})")
        ]
    finally:
        conn.close()
    return {"rows": rows, "columns": columns, "fks": fks}


def check_constraints(cwd: Path) -> dict:
    """Step 5: FK 검사 OFF/ON, UNIQUE, NOT NULL 위반을 가이드 순서대로 시도한다."""
    insert = f"INSERT INTO rental {RENTAL_VALUES};"
    statements = {
        "fkOff": f"BEGIN; {insert} SELECT changes(); ROLLBACK;",
        "fkOn": f"PRAGMA foreign_keys = ON; {insert}",
        "unique": f"{MEMBER_INSERT}('중복', 'minjun@example.com', '2026-11-28');",
        "notNull": f"{MEMBER_INSERT}(NULL, 'new@example.com', '2026-11-28');",
    }
    return {k: run(cwd, "sqlite3", "library.db", s, may_fail=True).splitlines()[0] for k, s in statements.items()}


def collect(work: Path) -> dict:
    for name in ("sql", "scripts", "tests", "demo"):
        shutil.copytree(ROOT / name, work / name, ignore=shutil.ignore_patterns("__pycache__", "video", "evaluation"))
    shutil.copy(ROOT / "B6-1 평가항목.md", work)  # 재생기 테스트가 질문 원문을 읽는다
    db = work / "library.db"
    versions = {"sqlite": run(work, "sqlite3", "--version"), "python": run(work, "python3", "--version")}
    run(work, "sqlite3", "library.db", stdin=work / "sql" / "01_schema.sql")
    table_list = run(work, "sqlite3", "library.db", ".tables").split()
    run(work, "sqlite3", "library.db", stdin=work / "sql" / "02_seed.sql")
    seed = read_seed(db)
    constraints = check_constraints(work)

    save_log = run(work, "bash", "scripts/run_all.sh").replace(str(work.resolve()), ".").replace(str(work), ".")
    results = work / "results"
    files = sorted(p.name for p in results.glob("*.txt"))
    blocked = sorted(p.name for p in results.glob("*.txt") if "실행 차단됨" in p.read_text(encoding="utf-8"))
    test_log = run(work, "python3", "-m", "unittest", "discover", "-s", "tests").splitlines()
    return {
        "versions": versions,
        "tableList": table_list,
        "seed": seed,
        "constraints": constraints,
        "results": {p.stem: parse_result_tables(p) for p in sorted(results.glob("[QBS]*.txt"))},
        "affected": {q: [ln for ln in (results / f"{q}.txt").read_text(encoding="utf-8").splitlines()
                         if ln.startswith(("OK", "!!"))] for q in ("Q13", "Q14", "Q15", "B5")},
        "saveLog": next(ln for ln in save_log.splitlines() if ln.startswith("완료")),
        "files": files,
        "blockedFiles": blocked,
        "tests": [ln for ln in test_log if ln.startswith("Ran") or ln == "OK"],
    }


def main() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        data = collect(Path(tmp))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(data, ensure_ascii=False, indent=1)
    OUT.write_text(f"// scripts/collect_motion_data.py가 생성한 파일. 직접 고치지 않는다.\nwindow.DATA = {body};\n", encoding="utf-8")
    print(f"saved: {OUT}")


if __name__ == "__main__":
    main()
