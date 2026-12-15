"""SQL 파일을 섹션(-- [Q01] 범주 | 설명) 단위로 실행하고 결과를 텍스트로 저장한다.

표준 라이브러리(sqlite3)만 사용한다. 백엔드 프레임워크가 아니라 "결과 캡처 도구"다.

사용 예:
    python3 scripts/sql_runner.py --db library.db --out results \
        sql/03_queries.sql sql/04_bonus.sql
"""

from __future__ import annotations

import argparse
import re
import sqlite3
import sys
import unicodedata
from dataclasses import dataclass
from pathlib import Path

HEADER_PATTERN = re.compile(r"^--\s*\[(?P<id>[A-Z]\d+)\]\s*(?P<category>[^|]+)\|\s*(?P<desc>.+)$")
LEADING_COMMENTS = re.compile(r"\A(?:\s*--[^\n]*\n)+\s*")
NULL_TEXT = "NULL"


@dataclass(frozen=True)
class Section:
    section_id: str
    category: str
    description: str
    sql: str
    statements: tuple[str, ...]


@dataclass(frozen=True)
class StatementResult:
    sql: str
    columns: tuple[str, ...] = ()
    rows: tuple[tuple, ...] = ()
    affected: int | None = None
    error: str | None = None


# ---------------------------------------------------------------- parsing
def split_statements(sql: str) -> tuple[str, ...]:
    """sqlite3.complete_statement로 세미콜론 단위 문장을 안전하게 나눈다."""
    statements: list[str] = []
    buffer = ""
    for line in sql.splitlines(keepends=True):
        buffer += line
        if sqlite3.complete_statement(buffer):
            statements.append(buffer.strip())
            buffer = ""
    return tuple(statements)


def parse_sections(path: Path) -> list[Section]:
    """헤더 주석을 기준으로 파일을 섹션으로 나눈다. 첫 헤더 이전(전처리부)은 무시한다."""
    sections: list[Section] = []
    header: re.Match[str] | None = None
    body: list[str] = []

    def flush() -> None:
        if header is None:
            return
        sql = "".join(body).strip()
        sections.append(
            Section(
                section_id=header["id"],
                category=header["category"].strip(),
                description=header["desc"].strip(),
                sql=sql,
                statements=split_statements(sql),
            )
        )

    for line in path.read_text(encoding="utf-8").splitlines(keepends=True):
        match = HEADER_PATTERN.match(line.strip())
        if match:
            flush()
            header, body = match, []
        elif header is not None:
            body.append(line)
    flush()
    return sections


# -------------------------------------------------------------- execution
def run_statement(conn: sqlite3.Connection, sql: str) -> StatementResult:
    try:
        # 구버전 Python(예: macOS 기본 3.9)은 주석으로 시작하는 DML의 rowcount를 -1로 돌려준다.
        # 실행할 때만 앞쪽 주석을 떼고, 결과 파일에는 원문(sql)을 그대로 남긴다.
        cursor = conn.execute(LEADING_COMMENTS.sub("", sql))
        if cursor.description:
            columns = tuple(col[0] for col in cursor.description)
            return StatementResult(sql=sql, columns=columns, rows=tuple(cursor.fetchall()))
        conn.commit()
        affected = cursor.rowcount if cursor.rowcount >= 0 else None
        return StatementResult(sql=sql, affected=affected)
    except sqlite3.Error as exc:  # 의도된 오류(FK 위반 등)도 결과로 기록한다
        return StatementResult(sql=sql, error=f"{type(exc).__name__}: {exc}")


def run_section(conn: sqlite3.Connection, section: Section) -> list[StatementResult]:
    return [run_statement(conn, stmt) for stmt in section.statements]


# -------------------------------------------------------------- rendering
def display_width(text: str) -> int:
    """한글 등 전각 문자는 2칸으로 계산해 표 정렬을 맞춘다."""
    return sum(2 if unicodedata.east_asian_width(ch) in "WF" else 1 for ch in text)


def pad(text: str, width: int) -> str:
    return text + " " * (width - display_width(text))


def format_cell(value: object) -> str:
    if value is None:
        return NULL_TEXT
    if isinstance(value, float):  # 31250.0 → 31250, 4.666… → 4.67, 66.7 → 66.7
        return str(int(value)) if value.is_integer() else str(round(value, 2))
    return str(value)


def format_table(columns: tuple[str, ...], rows: tuple[tuple, ...]) -> str:
    cells = [[format_cell(v) for v in row] for row in rows]
    widths = [
        max([display_width(col)] + [display_width(r[i]) for r in cells])
        for i, col in enumerate(columns)
    ]
    line = "+" + "+".join("-" * (w + 2) for w in widths) + "+"

    def render_row(values: list[str] | tuple[str, ...]) -> str:
        return "| " + " | ".join(pad(v, w) for v, w in zip(values, widths)) + " |"

    body = [render_row(r) for r in cells]
    return "\n".join([line, render_row(columns), line, *body, line, f"({len(rows)} rows)"])


def render_result(result: StatementResult) -> str:
    if result.error:
        return f"!! 실행 차단됨 -> {result.error}"
    if result.columns:
        return format_table(result.columns, result.rows)
    if result.affected is not None:
        return f"OK ({result.affected} rows affected)"
    return "OK"


def render_section(section: Section, results: list[StatementResult]) -> str:
    parts = [f"[{section.section_id}] {section.category} | {section.description}", "=" * 72]
    for result in results:
        parts += ["", "sql> " + result.sql.replace("\n", "\n     "), "", render_result(result)]
    return "\n".join(parts) + "\n"


# ------------------------------------------------------------------- main
def connect(db_path: Path) -> sqlite3.Connection:
    if not db_path.exists():
        raise FileNotFoundError(f"DB 파일이 없습니다: {db_path} (먼저 scripts/run_all.sh 실행)")
    conn = sqlite3.connect(db_path)
    conn.execute("PRAGMA foreign_keys = ON")  # [SQLite 전용] 연결마다 FK 검사 켜기
    return conn


def run_files(conn: sqlite3.Connection, files: list[Path], out_dir: Path) -> list[str]:
    out_dir.mkdir(parents=True, exist_ok=True)
    rendered: list[str] = []
    for path in files:
        for section in parse_sections(path):
            text = render_section(section, run_section(conn, section))
            (out_dir / f"{section.section_id}.txt").write_text(text, encoding="utf-8")
            rendered.append(text)
    return rendered


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="섹션 단위 SQL 실행 및 결과 저장")
    parser.add_argument("--db", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("files", type=Path, nargs="+")
    args = parser.parse_args(argv)

    conn = connect(args.db)
    try:
        rendered = run_files(conn, args.files, args.out)
    finally:
        conn.close()

    combined = "\n\n".join(rendered)
    (args.out / "ALL_RESULTS.txt").write_text(combined, encoding="utf-8")
    sys.stdout.write(combined)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
