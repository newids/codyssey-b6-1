-- =====================================================================
-- 04_bonus.sql : 보너스 과제
--   B1      : 같은 요구를 JOIN과 서브쿼리 두 방식으로 풀고 비교
--   B2~B4   : 미니 리포트 — 이 DB로 뽑을 수 있는 핵심 지표 3개
--   B5      : 데이터 정합성 깨뜨려 보기 (FK 오류 재현 → 원인 → 수정)
-- 실행 : 03_queries.sql 실행 후
--        python3 scripts/sql_runner.py --db library.db --out results sql/04_bonus.sql
-- =====================================================================

PRAGMA foreign_keys = ON;  -- [SQLite 전용]

-- [B1] 보너스 | 'IT·컴퓨터' 도서를 대여한 적 있는 회원 — (1) JOIN 방식 (2) 서브쿼리 방식, 결과 동일
-- (1) JOIN : 세 테이블을 이어 붙인 뒤 조건으로 거른다. 한 회원이 여러 번 빌리면 중복 → DISTINCT 필요
SELECT DISTINCT m.id, m.name
FROM member AS m
INNER JOIN rental   AS r ON r.member_id = m.id
INNER JOIN book     AS b ON b.id = r.book_id
INNER JOIN category AS c ON c.id = b.category_id
WHERE c.name = 'IT·컴퓨터'
ORDER BY m.id;
-- (2) 서브쿼리 : "IT 도서를 빌린 회원 id 목록"을 먼저 만들고 그 안에 있는지만 본다. 중복이 생기지 않음
SELECT m.id, m.name
FROM member AS m
WHERE m.id IN (
    SELECT r.member_id
    FROM rental AS r
    WHERE r.book_id IN (
        SELECT b.id FROM book AS b
        WHERE b.category_id = (SELECT id FROM category WHERE name = 'IT·컴퓨터')
    )
)
ORDER BY m.id;

-- [B2] 리포트 | 지표1 — 월별 대여 건수 추이 (대여가 늘고 있는가?)
-- SUBSTR은 SQLite/MySQL/PostgreSQL 공통. 날짜 전용 함수(strftime 등)는 DB마다 달라 피했다.
SELECT SUBSTR(rented_at, 1, 7) AS rental_month,
       COUNT(*)                AS rental_count
FROM rental
GROUP BY SUBSTR(rented_at, 1, 7)
ORDER BY rental_month;

-- [B3] 리포트 | 지표2 — 가장 많이 대여된 인기 도서 TOP 5 (구매·비치 수량 결정 근거)
SELECT b.title,
       c.name      AS category_name,
       COUNT(r.id) AS rental_count
FROM book AS b
INNER JOIN category AS c ON c.id = b.category_id
LEFT JOIN rental    AS r ON r.book_id = b.id
GROUP BY b.id, b.title, c.name
ORDER BY rental_count DESC, b.title
LIMIT 5;

-- [B4] 리포트 | 지표3 — 회원별 연체율 (연체 중이거나 늦게 반납한 비율이 높은 회원 관리)
SELECT m.name,
       COUNT(r.id) AS rental_count,
       SUM(CASE WHEN r.status = 'OVERDUE' OR r.returned_at > r.due_date
                THEN 1 ELSE 0 END) AS late_count,
       ROUND(100.0 * SUM(CASE WHEN r.status = 'OVERDUE' OR r.returned_at > r.due_date
                              THEN 1 ELSE 0 END) / COUNT(r.id), 1) AS late_rate_pct
FROM member AS m
INNER JOIN rental AS r ON r.member_id = m.id
GROUP BY m.id, m.name
HAVING SUM(CASE WHEN r.status = 'OVERDUE' OR r.returned_at > r.due_date
                THEN 1 ELSE 0 END) > 0
ORDER BY late_rate_pct DESC, late_count DESC;

-- [B5] 보너스 | FK 정합성 깨뜨려 보기 — 없는 회원 참조·자식 있는 부모 삭제는 막히고, 올바른 값은 통과한다
-- (0) FK 검사가 켜져 있는지 확인 (1 = ON)  [SQLite 전용]
PRAGMA foreign_keys;
-- (1) 실패: 존재하지 않는 회원(999)이 책을 빌리는 기록 → FOREIGN KEY constraint failed
INSERT INTO rental (member_id, book_id, rented_at, due_date, status)
VALUES (999, 2, '2026-11-28', '2026-12-12', 'RENTED');
-- (2) 실패: 대여 기록이 남아 있는 도서(5번)를 삭제 → 자식(rental, review)이 고아가 되므로 차단
DELETE FROM book WHERE id = 5;
-- (3) 수정: 실제 존재하는 회원(11번 한유나)으로 다시 입력 → 성공
INSERT INTO rental (member_id, book_id, rented_at, due_date, status)
VALUES (11, 2, '2026-11-28', '2026-12-12', 'RENTED');
-- (4) 확인: 방금 들어간 행이 회원·도서와 제대로 연결되는지 JOIN으로 확인
SELECT r.id, m.name, b.title, r.rented_at, r.status
FROM rental AS r
INNER JOIN member AS m ON m.id = r.member_id
INNER JOIN book   AS b ON b.id = r.book_id
WHERE r.member_id = 11;
