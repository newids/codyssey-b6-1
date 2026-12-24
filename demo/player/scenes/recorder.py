"""시연 기록 도구: SQL을 실제로 실행하면서 화면에 그릴 표·묶음·출력을 단계별로 남긴다.

문장 실행과 값 표기는 결과 파일을 만드는 scripts/sql_runner.py를 그대로 쓰므로 results/*.txt와 같은 값이 나온다.
중간 단계(FROM 직후, WHERE 직후 등)의 행도 같은 DB에 보조 SELECT를 실행해 얻는다.
"""

import re
import sqlite3
import sys
from collections.abc import Callable, Sequence
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts"))

from sql_runner import LEADING_COMMENTS, Section, StatementResult, format_cell, parse_sections, run_statement  # noqa: E402

SQL_DIR = ROOT / "sql"
TABLES = ("category", "book", "rental", "review", "member")
SECTION_FILES = ("00_check.sql", "03_queries.sql", "04_bonus.sql")
SECTIONS: dict[str, Section] = {s.section_id: s for f in SECTION_FILES for s in parse_sections(SQL_DIR / f)}
FK_ON = "PRAGMA foreign_keys = ON;"
CHANGING = ("Q13", "Q14", "Q15")

Row = dict[str, object]
Pane = dict[str, object]
Test = Callable[[Row], bool]


def open_db(*done: str, foreign_keys: bool = True) -> sqlite3.Connection:
    """스키마와 샘플 데이터를 새로 넣고 done에 적은 섹션까지 실행한 DB.

    foreign_keys=False면 SQL 파일의 PRAGMA 줄을 빼서, FK 검사를 건드리지 않은 SQLite 기본 상태로 둔다.
    """
    conn = sqlite3.connect(":memory:", isolation_level=None)
    for name in ("01_schema.sql", "02_seed.sql"):
        script = (SQL_DIR / name).read_text(encoding="utf-8")
        conn.executescript(script if foreign_keys else script.replace(FK_ON, ""))
    for section_id in done:
        for statement in SECTIONS[section_id].statements:
            result = run_statement(conn, statement)
            if result.error:
                raise RuntimeError(f"{section_id} 실행 실패: {result.error}")
    return conn


def fetch(conn: sqlite3.Connection, sql: str) -> list[Row]:
    cursor = conn.execute(sql)
    names = [c[0] for c in cursor.description]
    return [dict(zip(names, row)) for row in cursor.fetchall()]


def mark(row: Row, on: Test | None, off: Test | None, red: Test | None) -> str:
    for name, test in (("red", red), ("on", on), ("off", off)):
        if test and test(row):
            return name
    return ""


def table(conn: sqlite3.Connection, at: str, title: str, sql: str, key: str, *, on: Test | None = None,
          off: Test | None = None, red: Test | None = None, hi: Sequence[str] = (), note: str = "", w: float = 1) -> Pane:
    """보조 SELECT의 결과를 표로 만든다. `_k` 열은 행의 정체(움직임 추적용)이고 화면에는 나오지 않는다."""
    rows = fetch(conn, sql)
    cols = [c for c in rows[0] if c != "_k"] if rows else []
    return {
        "t": "table", "at": at, "title": title, "note": note or f"{len(rows)}행", "cols": cols, "w": w,
        "hi": [cols.index(c) for c in hi],
        "rows": [[f"{key}:{r['_k']}", [cell(r[c]) for c in cols], mark(r, on, off, red)] for r in rows],
    }


def cell(value: object) -> str | None:
    """NULL은 None으로 남겨 화면에서 글자 'NULL'과 다르게 그린다."""
    return None if value is None else format_cell(value)


def groups(at: str, title: str, items: list[dict], *, note: str = "", cols: int = 4, w: float = 1) -> Pane:
    return {"t": "groups", "at": at, "title": title, "note": note or f"{len(items)}묶음", "items": items, "cols": cols, "w": w}


def bundle(rows: list[Row], by: str, name: str, chip: Callable[[Row], str], key: str,
           agg: Callable[[list[Row]], list[tuple[str, object]]] | None = None,
           mark_group: Callable[[list[Row]], str] | None = None) -> list[dict]:
    """행을 by 값이 같은 것끼리 묶는다(GROUP BY 장면). 순서는 처음 나온 순서를 따른다."""
    order = list(dict.fromkeys(r[by] for r in rows))
    items = []
    for value in order:
        members = [r for r in rows if r[by] == value]
        items.append({
            "k": f"g:{value}", "name": str(members[0][name]),
            "chips": [[f"{key}:{r['_k']}", chip(r)] for r in members],
            "agg": [[label, format_cell(v)] for label, v in agg(members)] if agg else [],
            "c": mark_group(members) if mark_group else "",
        })
    return items


def stats(at: str, title: str, items: list[tuple[str, object, str]], *, note: str = "", w: float = 1) -> Pane:
    return {"t": "stats", "at": at, "title": title, "note": note, "items": [[a, format_cell(b), c] for a, b, c in items], "w": w}


def erd(conn: sqlite3.Connection, *, hi: Sequence[str] = (), counts: bool = False, title: str = "테이블 5개와 관계") -> Pane:
    """PRAGMA로 읽은 스키마를 관계도로 만든다. hi는 강조할 '테이블.컬럼' 목록이다."""
    fks = {(t, f["from"]): f["table"] for t in TABLES for f in fetch(conn, f"PRAGMA foreign_key_list({t})")}
    tables = [{
        "name": t,
        "count": fetch(conn, f"SELECT COUNT(*) AS n FROM {t}")[0]["n"] if counts else None,
        "cols": [[c["name"], "PK" if c["pk"] else "FK" if (t, c["name"]) in fks else ""]
                 for c in fetch(conn, f"PRAGMA table_info({t})")],
    } for t in TABLES]
    links = [[t, column, parent] for (t, column), parent in fks.items()]
    return {"t": "erd", "at": "erd", "title": title, "note": "선은 FK, N 쪽에서 1 쪽을 가리킵니다", "tables": tables,
            "links": links, "hi": list(hi), "w": 1}


def output_text(result: StatementResult) -> str:
    if result.error:
        return "Error: " + result.error.split(": ", 1)[1]
    if result.columns:
        return f"({len(result.rows)} rows)"
    return f"OK ({result.affected} rows affected)" if result.affected is not None else "OK"


class Recorder:
    """장(chapter) → 명령(cmd) → 단계(step) 순서로 기록을 쌓는다."""

    def __init__(self) -> None:
        self.chapters: list[dict] = []
        self.command: dict = {}
        self.result: StatementResult | None = None
        self._connections: list[sqlite3.Connection] = []

    def open_db(self, *done: str, foreign_keys: bool = True) -> sqlite3.Connection:
        """장면용 DB를 연다. 기록이 끝나면 done()이 모두 닫는다."""
        conn = open_db(*done, foreign_keys=foreign_keys)
        self._connections.append(conn)
        return conn

    def done(self) -> list[dict]:
        for conn in self._connections:
            conn.close()
        return self.chapters

    def chapter(self, chapter_id: str, label: str, title: str, desc: str, question: str) -> None:
        self.chapters.append({"id": chapter_id, "label": label, "title": title, "desc": desc, "q": question, "cmds": []})

    def sql(self, statement: str, section: str = "", name: str = "") -> None:
        """새 명령을 시작한다. 아직 실행하지 않는다."""
        text = LEADING_COMMENTS.sub("", statement)
        self.command = {"line": text, "sec": section, "name": name or section, "out": "", "err": False, "steps": []}
        self.result = None
        self.chapters[-1]["cmds"].append(self.command)

    def execute(self, conn: sqlite3.Connection) -> StatementResult:
        self.result = run_statement(conn, self.command["line"])
        self.command.update(out=output_text(self.result), err=bool(self.result.error))
        return self.result

    def step(self, op: str, cap: str, why: str, stage: list[list[Pane]], at: list[tuple[str, str]],
             hl: Sequence[str] = (), tone: str = "") -> None:
        areas = [p["at"] for line in stage for p in line]
        for area, _ in at:
            if area != "cmd" and area not in areas:
                raise ValueError(f"{cap}: 화면에 없는 영역 {area}")
        self.command["steps"].append({
            "op": op, "cap": cap, "why": why, "stage": stage, "at": [list(a) for a in at],
            "hl": [self._find(text) for text in hl], "tone": tone, "done": self.result is not None,
        })

    def _find(self, text: str) -> list[int]:
        """강조할 절의 위치. 띄어쓰기 개수는 달라도 된다."""
        pattern = r"\s+".join(re.escape(word) for word in text.split())
        found = re.search(pattern, self.command["line"])
        if not found:
            raise ValueError(f"SQL에 없는 강조 대상: {text}")
        return list(found.span())

    def result_pane(self, keys: Sequence[str] = (), *, title: str = "실행 결과", hide: Sequence[str] = (),
                    on: Callable[[tuple], bool] | None = None, w: float = 1) -> Pane:
        """방금 실행한 문장의 결과 표. keys를 주면 직전 단계의 행이 결과 행으로 이어져 움직인다."""
        result = self.result
        if result is None or result.error:
            raise RuntimeError("표로 보여 줄 실행 결과가 없습니다")
        if keys and len(keys) != len(result.rows):
            raise ValueError(f"행 수가 다릅니다: 추적 {len(keys)}, 결과 {len(result.rows)}")
        shown = [i for i, c in enumerate(result.columns) if c not in hide]
        section = self.command["sec"]
        note = f"{len(result.rows)}행" + (f" · results/{section}.txt" if section else "")
        return {"t": "table", "at": "res", "title": title, "note": note, "cols": [result.columns[i] for i in shown], "hi": [],
                "w": w, "res": True,
                "rows": [[keys[n] if keys else f"o:{n}", [cell(row[i]) for i in shown], "on" if on and on(row) else ""]
                         for n, row in enumerate(result.rows)]}


def keys_of(pane: Pane) -> list[str]:
    return [row[0] for row in pane["rows"]]


def kept(pane: Pane) -> int:
    """조건에 맞아 남는 행 수."""
    return sum(1 for row in pane["rows"] if row[2] == "on")
