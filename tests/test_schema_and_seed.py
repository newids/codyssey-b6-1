"""스키마·샘플 데이터·제약조건 검증 (평가항목 1)."""

import sqlite3
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCHEMA_SQL = ROOT / "sql" / "01_schema.sql"
SEED_SQL = ROOT / "sql" / "02_seed.sql"

EXPECTED_TABLES = {"category", "book", "member", "rental", "review"}
MIN_ROWS_PER_TABLE = 10


def build_db() -> sqlite3.Connection:
    conn = sqlite3.connect(":memory:")
    conn.executescript(SCHEMA_SQL.read_text(encoding="utf-8"))
    conn.executescript(SEED_SQL.read_text(encoding="utf-8"))
    return conn


def user_tables(conn: sqlite3.Connection) -> list[str]:
    rows = conn.execute(
        "SELECT name FROM sqlite_master "
        "WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    ).fetchall()
    return [name for (name,) in rows]


class SchemaTest(unittest.TestCase):
    def setUp(self) -> None:
        self.conn = build_db()

    def tearDown(self) -> None:
        self.conn.close()

    def test_has_at_least_four_expected_tables(self) -> None:
        tables = set(user_tables(self.conn))
        self.assertGreaterEqual(len(tables), 4)
        self.assertTrue(EXPECTED_TABLES.issubset(tables))

    def test_every_table_has_primary_key(self) -> None:
        for table in user_tables(self.conn):
            columns = self.conn.execute(f"PRAGMA table_info({table})").fetchall()
            pk_columns = [col for col in columns if col[5] > 0]
            self.assertTrue(pk_columns, f"{table} 테이블에 PK가 없습니다")

    def test_has_at_least_two_foreign_keys(self) -> None:
        fk_count = sum(
            len(self.conn.execute(f"PRAGMA foreign_key_list({table})").fetchall())
            for table in user_tables(self.conn)
        )
        self.assertGreaterEqual(fk_count, 2)

    def test_foreign_keys_pragma_is_enabled(self) -> None:
        (enabled,) = self.conn.execute("PRAGMA foreign_keys").fetchone()
        self.assertEqual(enabled, 1)


class SeedTest(unittest.TestCase):
    def setUp(self) -> None:
        self.conn = build_db()

    def tearDown(self) -> None:
        self.conn.close()

    def test_every_table_has_at_least_ten_rows(self) -> None:
        for table in user_tables(self.conn):
            (count,) = self.conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()
            self.assertGreaterEqual(count, MIN_ROWS_PER_TABLE, table)

    def test_seed_has_no_orphan_rows(self) -> None:
        violations = self.conn.execute("PRAGMA foreign_key_check").fetchall()
        self.assertEqual(violations, [])


class ConstraintTest(unittest.TestCase):
    def setUp(self) -> None:
        self.conn = build_db()

    def tearDown(self) -> None:
        self.conn.close()

    def assert_rejected(self, sql: str) -> None:
        with self.assertRaises(sqlite3.IntegrityError):
            self.conn.execute(sql)

    def test_rejects_rental_with_unknown_member(self) -> None:
        self.assert_rejected(
            "INSERT INTO rental (member_id, book_id, rented_at, due_date, status) "
            "VALUES (999, 1, '2026-11-28', '2026-12-12', 'RENTED')"
        )

    def test_rejects_book_with_unknown_category(self) -> None:
        self.assert_rejected(
            "INSERT INTO book (category_id, title, author, isbn, published_year, price) "
            "VALUES (999, '없는 카테고리 책', '작가', '9790000000000', 2026, 10000)"
        )

    def test_rejects_deleting_parent_that_has_children(self) -> None:
        self.assert_rejected("DELETE FROM member WHERE id = 1")

    def test_rejects_duplicate_member_email(self) -> None:
        self.assert_rejected(
            "INSERT INTO member (name, email, joined_at) "
            "VALUES ('중복', 'minjun@example.com', '2026-11-28')"
        )

    def test_rejects_null_book_title(self) -> None:
        self.assert_rejected(
            "INSERT INTO book (category_id, title, author, isbn, published_year, price) "
            "VALUES (1, NULL, '작가', '9790000000001', 2026, 10000)"
        )

    def test_rejects_rating_out_of_range(self) -> None:
        self.assert_rejected(
            "INSERT INTO review (member_id, book_id, rating, created_at) "
            "VALUES (10, 1, 6, '2026-11-28')"
        )

    def test_rejects_unknown_rental_status(self) -> None:
        self.assert_rejected(
            "INSERT INTO rental (member_id, book_id, rented_at, due_date, status) "
            "VALUES (1, 1, '2026-11-28', '2026-12-12', 'LOST')"
        )


if __name__ == "__main__":
    unittest.main()
