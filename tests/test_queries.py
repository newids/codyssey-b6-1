"""핵심 쿼리 15개 + 보너스 쿼리 검증 (평가항목 1, 3)."""

import sqlite3
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from sql_runner import Section, parse_sections, run_section  # noqa: E402

SQL_DIR = ROOT / "sql"
QUERIES_SQL = SQL_DIR / "03_queries.sql"
BONUS_SQL = SQL_DIR / "04_bonus.sql"

REQUIRED_CATEGORY_COUNTS = {
    "기본 조회": 4,
    "조인": 4,
    "집계": 3,
    "서브쿼리": 1,
    "수정/삭제": 2,
    "인덱스": 1,
}


def build_db() -> sqlite3.Connection:
    conn = sqlite3.connect(":memory:")
    for name in ("01_schema.sql", "02_seed.sql"):
        conn.executescript((SQL_DIR / name).read_text(encoding="utf-8"))
    return conn


def run_all(conn: sqlite3.Connection, path: Path) -> dict[str, list]:
    """파일의 모든 섹션을 순서대로 실행하고 {섹션ID: 결과 목록}을 돌려준다."""
    return {s.section_id: run_section(conn, s) for s in parse_sections(path)}


def rows_of(results: list, index: int = 0) -> list[tuple]:
    selects = [r for r in results if r.columns]
    return selects[index].rows


class QueryFileStructureTest(unittest.TestCase):
    def setUp(self) -> None:
        self.sections: list[Section] = parse_sections(QUERIES_SQL)

    def test_has_fifteen_queries(self) -> None:
        self.assertEqual(len(self.sections), 15)

    def test_each_query_has_one_line_description(self) -> None:
        for section in self.sections:
            self.assertTrue(section.description.strip(), section.section_id)

    def test_category_minimums_are_met(self) -> None:
        for category, minimum in REQUIRED_CATEGORY_COUNTS.items():
            count = sum(1 for s in self.sections if s.category == category)
            self.assertGreaterEqual(count, minimum, category)

    def test_join_queries_cover_inner_and_left(self) -> None:
        joins = [s.sql.upper() for s in self.sections if s.category == "조인"]
        self.assertGreaterEqual(sum("INNER JOIN" in q for q in joins), 2)
        self.assertGreaterEqual(sum("LEFT JOIN" in q for q in joins), 1)

    def test_basic_queries_use_where_order_by_limit(self) -> None:
        basic = " ".join(s.sql.upper() for s in self.sections if s.category == "기본 조회")
        for keyword in ("WHERE", "ORDER BY", "LIMIT"):
            self.assertIn(keyword, basic)

    def test_aggregates_use_group_by_and_two_functions(self) -> None:
        aggs = " ".join(s.sql.upper() for s in self.sections if s.category == "집계")
        self.assertIn("GROUP BY", aggs)
        used = [fn for fn in ("COUNT(", "SUM(", "AVG(") if fn in aggs]
        self.assertGreaterEqual(len(used), 2)

    def test_modify_queries_include_update_and_delete(self) -> None:
        mods = " ".join(s.sql.upper() for s in self.sections if s.category == "수정/삭제")
        self.assertIn("UPDATE", mods)
        self.assertIn("DELETE", mods)

    def test_index_query_has_reason(self) -> None:
        index = next(s for s in self.sections if s.category == "인덱스")
        self.assertIn("CREATE INDEX", index.sql.upper())
        self.assertIn("이유", index.description + index.sql)


class QueryResultTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.conn = build_db()
        cls.results = run_all(cls.conn, QUERIES_SQL)

    @classmethod
    def tearDownClass(cls) -> None:
        cls.conn.close()

    def test_no_query_raises_error(self) -> None:
        for section_id, results in self.results.items():
            errors = [r.error for r in results if r.error]
            self.assertEqual(errors, [], section_id)

    def test_every_query_produces_visible_result(self) -> None:
        for section_id, results in self.results.items():
            self.assertTrue(results, section_id)

    def test_left_join_returns_more_rows_than_inner_join(self) -> None:
        inner_rows = rows_of(self.results["Q07"])
        left_rows = rows_of(self.results["Q08"])
        self.assertGreater(len(left_rows), len(inner_rows))
        self.assertTrue(any(row[-1] is None for row in left_rows))

    def test_subquery_finds_members_without_rental(self) -> None:
        names = {row[1] for row in rows_of(self.results["Q12"])}
        self.assertEqual(names, {"한유나", "오태윤"})

    def test_update_marks_three_rentals_overdue(self) -> None:
        dml = [r for r in self.results["Q13"] if r.affected is not None]
        self.assertEqual(dml[0].affected, 3)

    def test_delete_removes_only_inactive_member(self) -> None:
        dml = [r for r in self.results["Q14"] if r.affected is not None]
        self.assertEqual(dml[0].affected, 1)

    def test_index_changes_plan_from_scan_to_search(self) -> None:
        plans = [" ".join(map(str, r.rows)) for r in self.results["Q15"] if r.columns]
        self.assertIn("SCAN", plans[0])
        self.assertIn("idx_rental_member_id", plans[-1])


class BonusTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.conn = build_db()
        run_all(cls.conn, QUERIES_SQL)
        cls.results = run_all(cls.conn, BONUS_SQL)

    @classmethod
    def tearDownClass(cls) -> None:
        cls.conn.close()

    def test_join_and_subquery_give_same_rows(self) -> None:
        self.assertEqual(
            sorted(rows_of(self.results["B1"], 0)),
            sorted(rows_of(self.results["B1"], 1)),
        )

    def test_fk_violation_is_blocked_then_fixed(self) -> None:
        errors = [r.error for r in self.results["B5"] if r.error]
        self.assertTrue(errors)
        self.assertTrue(all("FOREIGN KEY" in e for e in errors))
        fixed = [r for r in self.results["B5"] if r.affected == 1]
        self.assertTrue(fixed)

    def test_mini_report_sections_run_without_error(self) -> None:
        for section_id in ("B2", "B3", "B4"):
            errors = [r.error for r in self.results[section_id] if r.error]
            self.assertEqual(errors, [], section_id)
            self.assertTrue(rows_of(self.results[section_id]), section_id)


if __name__ == "__main__":
    unittest.main()
