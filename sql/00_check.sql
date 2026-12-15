-- =====================================================================
-- 00_check.sql : 스키마·샘플 데이터 점검 (평가항목 1 확인용, 제출 필수 파일 아님)
-- 실행 : 01_schema.sql, 02_seed.sql 실행 직후
-- =====================================================================

PRAGMA foreign_keys = ON;  -- [SQLite 전용] 연결마다 FK 검사 켜기

-- [S1] 점검 | 테이블 목록과 각 테이블의 행 수 — 5개 테이블 모두 10행 이상인지 확인한다
SELECT 'category' AS table_name, COUNT(*) AS row_count FROM category
UNION ALL SELECT 'member', COUNT(*) FROM member
UNION ALL SELECT 'book',   COUNT(*) FROM book
UNION ALL SELECT 'rental', COUNT(*) FROM rental
UNION ALL SELECT 'review', COUNT(*) FROM review;

-- [S2] 점검 | 테이블별 PK 컬럼 — 모든 테이블에 PK가 있는지 확인한다 [SQLite 전용: pragma_table_info]
SELECT m.name AS table_name, p.name AS pk_column, p.type AS pk_type
FROM sqlite_master AS m, pragma_table_info(m.name) AS p
WHERE m.type = 'table' AND p.pk > 0
ORDER BY m.name;

-- [S3] 점검 | FK 목록 — 어떤 자식 컬럼이 어떤 부모를 참조하는지(1:N 관계) 확인한다 [SQLite 전용: pragma_foreign_key_list]
SELECT m.name AS child_table, f."from" AS child_column,
       f."table" AS parent_table, f."to" AS parent_column
FROM sqlite_master AS m, pragma_foreign_key_list(m.name) AS f
WHERE m.type = 'table'
ORDER BY m.name, f."from";

-- [S4] 점검 | FK 검사 ON 여부(1)와 고아 행 검사 — foreign_key_check 결과가 0행이면 정합성 OK
PRAGMA foreign_keys;
PRAGMA foreign_key_check;
