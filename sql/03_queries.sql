-- =====================================================================
-- 03_queries.sql : 핵심 쿼리 15개
-- 실행 : python3 scripts/sql_runner.py --db library.db --out results sql/03_queries.sql
--        (또는 sqlite3 -box library.db < sql/03_queries.sql)
-- 형식 : "-- [Q번호] 범주 | 무엇을 확인하는 쿼리인지 한 줄 설명"
-- 기준일 : '오늘' = '2026-11-28' 로 고정해 결과가 항상 같게 했다.
--          실서비스라면 CURRENT_DATE(표준) 또는 date('now')([SQLite 전용])를 쓴다.
-- 주의 : Q13(UPDATE), Q14(DELETE)는 데이터를 바꾸므로 순서대로 실행한다.
--        다시 실행하려면 scripts/run_all.sh로 DB를 새로 만든다.
-- =====================================================================

PRAGMA foreign_keys = ON;  -- [SQLite 전용]

-- ---------------------------------------------------------------------
-- A. 기본 조회 (4개) : WHERE / ORDER BY / LIMIT / LIKE
-- ---------------------------------------------------------------------

-- [Q01] 기본 조회 | 2022년 이후 출간된 도서를 최신 출간순으로 조회한다 (WHERE + ORDER BY)
SELECT id, title, author, published_year
FROM book
WHERE published_year >= 2022
ORDER BY published_year DESC, title;

-- [Q02] 기본 조회 | 현재 대여 중(RENTED)인 기록을 반납 예정일이 빠른 순으로 조회한다
SELECT id, member_id, book_id, rented_at, due_date
FROM rental
WHERE status = 'RENTED'
ORDER BY due_date ASC;

-- [Q03] 기본 조회 | 가장 비싼 도서 TOP 5를 조회한다 (ORDER BY + LIMIT)
-- LIMIT은 SQLite/MySQL/PostgreSQL 공통 문법 (표준 SQL은 FETCH FIRST 5 ROWS ONLY)
SELECT title, author, price
FROM book
ORDER BY price DESC
LIMIT 5;

-- [Q04] 기본 조회 | 제목에 '데이터'가 들어간 도서를 검색한다 (LIKE 부분 검색)
SELECT id, title, author, price
FROM book
WHERE title LIKE '%데이터%'
ORDER BY title;

-- ---------------------------------------------------------------------
-- B. 조인 (4개) : INNER JOIN 3개, LEFT JOIN 1개
-- ---------------------------------------------------------------------

-- [Q05] 조인 | 대여 중인 책 목록을 회원 이름·도서 제목과 함께 조회한다 (INNER JOIN 3개 테이블)
SELECT r.id AS rental_id, m.name AS member_name, b.title AS book_title,
       r.rented_at, r.due_date
FROM rental AS r
INNER JOIN member AS m ON m.id = r.member_id
INNER JOIN book   AS b ON b.id = r.book_id
WHERE r.status = 'RENTED'
ORDER BY r.due_date;

-- [Q06] 조인 | 'IT·컴퓨터' 분류에 속한 도서를 분류명과 함께 조회한다 (INNER JOIN)
SELECT c.name AS category_name, b.title, b.author, b.price
FROM book AS b
INNER JOIN category AS c ON c.id = b.category_id
WHERE c.name = 'IT·컴퓨터'
ORDER BY b.price DESC;

-- [Q07] 조인 | 회원과 대여 기록을 INNER JOIN — 대여한 적 있는 회원만 나온다 (Q08과 비교)
SELECT m.id AS member_id, m.name, r.id AS rental_id, r.rented_at
FROM member AS m
INNER JOIN rental AS r ON r.member_id = m.id
ORDER BY m.id, r.rented_at;

-- [Q08] 조인 | 회원과 대여 기록을 LEFT JOIN — 대여 기록이 없는 회원도 NULL로 함께 나온다
SELECT m.id AS member_id, m.name, r.id AS rental_id, r.rented_at
FROM member AS m
LEFT JOIN rental AS r ON r.member_id = m.id
ORDER BY m.id, r.rented_at;

-- ---------------------------------------------------------------------
-- C. 집계 (3개) : COUNT / SUM / AVG + GROUP BY (+ HAVING)
-- ---------------------------------------------------------------------

-- [Q09] 집계 | 회원별 대여 횟수를 많은 순으로 집계한다 (LEFT JOIN + COUNT, 0건 회원 포함)
SELECT m.id AS member_id, m.name, COUNT(r.id) AS rental_count
FROM member AS m
LEFT JOIN rental AS r ON r.member_id = m.id
GROUP BY m.id, m.name
ORDER BY rental_count DESC, m.id;

-- [Q10] 집계 | 분류별 보유 도서 수·총 가격·평균 가격을 집계한다 (COUNT + SUM + AVG)
SELECT c.name AS category_name,
       COUNT(b.id)          AS book_count,
       SUM(b.price)         AS total_price,
       ROUND(AVG(b.price))  AS avg_price
FROM category AS c
INNER JOIN book AS b ON b.category_id = c.id
GROUP BY c.id, c.name
ORDER BY book_count DESC, total_price DESC;

-- [Q11] 집계 | 리뷰가 2개 이상인 도서의 평균 평점 랭킹을 구한다 (AVG + COUNT + HAVING)
SELECT b.title,
       COUNT(rv.id)            AS review_count,
       ROUND(AVG(rv.rating), 2) AS avg_rating
FROM book AS b
INNER JOIN review AS rv ON rv.book_id = b.id
GROUP BY b.id, b.title
HAVING COUNT(rv.id) >= 2
ORDER BY avg_rating DESC, review_count DESC;

-- ---------------------------------------------------------------------
-- D. 서브쿼리 (1개)
-- ---------------------------------------------------------------------

-- [Q12] 서브쿼리 | 대여 기록이 한 번도 없는 회원을 찾는다 (NOT IN 서브쿼리)
SELECT id, name, email, joined_at
FROM member
WHERE id NOT IN (SELECT member_id FROM rental)
ORDER BY id;

-- ---------------------------------------------------------------------
-- E. 수정 / 삭제 (2개)
-- ---------------------------------------------------------------------

-- [Q13] 수정/삭제 | 반납 예정일이 지난 대여 기록을 연체(OVERDUE) 상태로 업데이트한다
-- (1) 변경 전: 대상 확인
SELECT id, member_id, book_id, due_date, status
FROM rental
WHERE status = 'RENTED' AND due_date < '2026-11-28';
-- (2) 변경
UPDATE rental
SET status = 'OVERDUE'
WHERE status = 'RENTED' AND due_date < '2026-11-28';
-- (3) 변경 후: 결과 확인
SELECT id, member_id, book_id, due_date, status
FROM rental
WHERE status = 'OVERDUE';

-- [Q14] 수정/삭제 | 대여·리뷰 이력이 전혀 없는 휴면 회원을 삭제한다 (FK에 걸리지 않는 행만 삭제)
-- (1) 삭제 대상 확인
SELECT id, name, email
FROM member
WHERE id NOT IN (SELECT member_id FROM rental)
  AND id NOT IN (SELECT member_id FROM review);
-- (2) 삭제
DELETE FROM member
WHERE id NOT IN (SELECT member_id FROM rental)
  AND id NOT IN (SELECT member_id FROM review);
-- (3) 삭제 후 회원 수 확인 (12 → 11)
SELECT COUNT(*) AS member_count FROM member;

-- ---------------------------------------------------------------------
-- F. 인덱스 (1개)
-- ---------------------------------------------------------------------

-- [Q15] 인덱스 | rental.member_id에 인덱스를 만들고 실행 계획이 SCAN → SEARCH로 바뀌는지 확인한다
-- 적용 이유: member_id는 회원별 대여 조회·JOIN·GROUP BY(Q07~Q09)에 반복 사용되는 FK 컬럼인데,
--           SQLite는 FK 컬럼에 인덱스를 자동으로 만들지 않아 매번 rental 전체를 훑기 때문이다.
-- EXPLAIN QUERY PLAN은 [SQLite 전용] 문법 (MySQL/PostgreSQL은 EXPLAIN)
-- (1) 인덱스 생성 전 실행 계획
EXPLAIN QUERY PLAN
SELECT * FROM rental WHERE member_id = 3;
-- (2) 인덱스 생성
CREATE INDEX idx_rental_member_id ON rental (member_id);
-- (3) 인덱스 생성 후 실행 계획
EXPLAIN QUERY PLAN
SELECT * FROM rental WHERE member_id = 3;
