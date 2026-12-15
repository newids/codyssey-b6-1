# 부록

- A. 반복되는 CASE 식을 CTE로 없애기 (B4 회원별 연체율)
- B. CHECK 제약조건
- C. ORM (Object-Relational Mapping)
- D. N:N 관계

---

## A. 반복되는 CASE 식을 CTE로 없애기 (B4 회원별 연체율)

### 문제

[`sql/04_bonus.sql`](../sql/04_bonus.sql)의 B4에는 아래 식이 `late_count`, `late_rate_pct`, `HAVING`에서 **세 번** 반복됩니다.

```text
SUM(CASE WHEN r.status = 'OVERDUE' OR r.returned_at > r.due_date
         THEN 1 ELSE 0 END)
```

연체 기준이 바뀌면 세 곳을 모두 고쳐야 하고, 하나라도 빠뜨리면 숫자가 서로 어긋납니다.

### 해결: 연체 여부를 먼저 한 번만 계산

```sql
WITH rental_late AS (
    SELECT member_id,
           CASE WHEN status = 'OVERDUE' OR returned_at > due_date
                THEN 1 ELSE 0 END AS is_late
    FROM rental
)
SELECT m.name,
       COUNT(*)                          AS rental_count,
       SUM(rl.is_late)                   AS late_count,
       ROUND(100.0 * AVG(rl.is_late), 1) AS late_rate_pct
FROM member AS m
INNER JOIN rental_late AS rl ON rl.member_id = m.id
GROUP BY m.id, m.name
HAVING SUM(rl.is_late) > 0
ORDER BY late_rate_pct DESC, late_count DESC;
```

| 부분 | 의미 |
|------|------|
| `WITH rental_late AS (...)` | 대여마다 연체면 1, 아니면 0인 `is_late`를 만든 임시 결과(CTE). 이 쿼리 안에서만 쓰이고 DB에 저장되지 않으므로 과제에서 금지한 뷰(View)가 아님 |
| `SUM(rl.is_late)` | 1을 모두 더한 값 = 연체 건수 |
| `AVG(rl.is_late)` | 0과 1의 평균 = 연체 비율. `SUM / COUNT`를 대신함. 예) 박지호 (1+1+0)/3 = 66.7% |

### 결과: 원래 B4와 같음

Q13(연체 처리)까지 실행한 DB 기준입니다. ([`results/B4.txt`](../results/B4.txt)와 비교)

| name | rental_count | late_count | late_rate_pct |
|------|------|------|------|
| 장서윤 | 1 | 1 | 100.0 |
| 박지호 | 3 | 2 | 66.7 |
| 정예준 | 2 | 1 | 50.0 |
| 김민준 | 3 | 1 | 33.3 |
| 이서연 | 3 | 1 | 33.3 |

### SELECT의 별칭을 바로 쓰면 안 되나?

```text
SUM(CASE ...) AS late_count,
100.0 * late_count / COUNT(r.id)   -- 오류: no such column: late_count
```

- 같은 SELECT 안에서는 방금 붙인 별칭을 다시 쓸 수 없습니다.
- `HAVING late_count > 0`은 SQLite와 MySQL에서는 되지만 PostgreSQL에서는 오류가 나고, SELECT 안의 중복도 남습니다.
- CTE는 SQLite, PostgreSQL, MySQL 8.0 이상에서 쓸 수 있습니다.

---

## B. CHECK 제약조건

### CHECK는 타입이 아니라 제약조건

타입(`INTEGER`, `DATE` 등)은 값의 **종류**를 정하고, `CHECK`는 그 값이 **지켜야 할 조건**을 정합니다. `NOT NULL`, `UNIQUE`, `FOREIGN KEY`와 같은 부류입니다.

```text
rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5)
       타입    제약조건  제약조건
```

`INTEGER`만 쓰면 평점에 100이나 -3도 들어갑니다. `CHECK`를 붙이면 INSERT나 UPDATE를 할 때마다 DB가 조건을 검사하고, 어긋나면 막습니다.

### 이 프로젝트에서 쓴 CHECK ([`sql/01_schema.sql`](../sql/01_schema.sql))

| 테이블 | 조건 | 막는 것 |
|------|------|------|
| `book` | `published_year BETWEEN 1900 AND 2100` | 잘못된 출간 연도 |
| `book` | `price >= 0` | 음수 가격 |
| `rental` | `status IN ('RENTED', 'RETURNED', 'OVERDUE')` | 오타나 정의되지 않은 상태값 |
| `rental` | `due_date >= rented_at` | 대여일보다 빠른 반납 예정일 |
| `rental` | `returned_at IS NULL OR returned_at >= rented_at` | 대여일보다 빠른 반납일 |
| `review` | `rating BETWEEN 1 AND 5` | 범위를 벗어난 평점 |

`due_date >= rented_at`처럼 **같은 행의 여러 컬럼을 비교**하는 조건은 컬럼 옆이 아니라 테이블 정의의 별도 줄에 적는 것이 표준 방식입니다.

### 직접 확인하기

`library.db`가 없으면 먼저 `bash scripts/run_all.sh`를 실행합니다.

```bash
sqlite3 library.db "INSERT INTO review (member_id, book_id, rating, created_at) VALUES (10, 1, 6, '2026-11-28');"
```

평점이 6이라 `CHECK constraint failed`로 막힙니다.

### 알아둘 점

- **NULL은 통과합니다.** CHECK는 조건이 '거짓'일 때만 막는데, NULL과 비교한 결과는 거짓이 아니라 '알 수 없음'입니다. NULL도 막으려면 `NOT NULL`을 함께 씁니다. `published_year`에는 `NOT NULL`이 없어 NULL을 넣을 수 있습니다.
- **다른 테이블은 검사하지 못합니다.** "존재하는 회원인가?"는 `FOREIGN KEY`가 맡습니다.
- **DB마다 차이가 있습니다.** MySQL은 8.0.16부터 CHECK를 실제로 검사하고, 그 이전 버전은 문법만 받아들이고 무시합니다. SQLite의 CHECK는 FK와 달리 PRAGMA 없이도 기본으로 동작합니다.

---

## C. ORM (Object-Relational Mapping)

### ORM이란

프로그램의 **객체**와 DB의 **테이블**을 연결해 주는 도구입니다. 개발자가 객체를 다루면 ORM이 SQL을 만들어 실행하고, 결과를 다시 객체로 바꿔 줍니다.

| 언어 | 대표 ORM |
|------|------|
| Java | JPA(표준 명세), Hibernate(구현체) |
| Python | Django ORM, SQLAlchemy |
| JavaScript/TypeScript | Prisma, TypeORM |

이 과제는 백엔드 프레임워크를 쓰지 않으므로 ORM을 사용하지 않았습니다. 아래 코드는 이해를 돕는 예시입니다.

### DB와 객체의 대응

| DB | 객체 (JPA 기준) | 이 프로젝트의 예 |
|------|------|------|
| 테이블 | 클래스 (`@Entity`) | `rental` → `Rental` |
| 행 | 객체 1개 | 대여 1건 |
| 컬럼 | 필드 | `due_date` → `dueDate` |
| PK | `@Id` | `rental.id` |
| FK (N 쪽) | `@ManyToOne` | `rental.member_id` → `rental.getMember()` |
| 1:N의 1 쪽 | `@OneToMany` | `member.getRentals()` |

```java
@Entity
public class Rental {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "member_id")   // rental.member_id FK
    private Member member;

    private LocalDate dueDate;
}
```

DB에는 `member_id`라는 **번호**가 저장되지만, 코드에서는 `Member` **객체**로 다룹니다. 이 차이를 ORM이 메워 줍니다.

### ORM이 대신 만드는 SQL

| 하려는 일 | JPA 코드 | 실행되는 SQL (개념) |
|------|------|------|
| 저장 | `em.persist(rental)` | `INSERT INTO rental ...` |
| 조회 | `em.find(Member.class, 1L)` | `SELECT ... FROM member WHERE id = 1` |
| 수정 | `rental.setStatus("OVERDUE")` | `UPDATE rental SET ... WHERE id = ?` (트랜잭션 안에서 변경을 감지해 실행) |
| 삭제 | `em.remove(member)` | `DELETE FROM member WHERE id = ?` |

### 장점과 주의점

| 장점 | 주의점 |
|------|------|
| 반복되는 INSERT/SELECT 코드를 줄여 줌 | 어떤 SQL이 실행되는지 보이지 않아 느린 쿼리를 놓치기 쉬움 |
| 객체 중심으로 코드를 쓸 수 있음 | 복잡한 집계·리포트(B4 같은 쿼리)는 SQL을 직접 쓰는 편이 나을 때가 많음 |
| DB를 바꿀 때 고칠 코드가 적음 | 관계, 키, JOIN을 모르면 잘못 설계하기 쉬움 |

### 대표적인 문제: N+1

회원 목록을 조회한 뒤 회원마다 대여 기록을 꺼내면, 목록 조회 1번에 회원 수(N)만큼 쿼리가 더 실행됩니다.

```text
SELECT * FROM member;                        -- 1번 (회원 12명)
SELECT * FROM rental WHERE member_id = 1;    -- 회원마다 1번씩,
SELECT * FROM rental WHERE member_id = 2;    -- 모두 12번 추가
...                                          -- 합계 13번
```

JOIN을 쓰면 한 번에 가져옵니다. Q08과 같은 방식이고, JPA에서는 `LEFT JOIN FETCH`로 지시합니다.

```sql
SELECT m.id, m.name, r.id AS rental_id, r.rented_at
FROM member AS m
LEFT JOIN rental AS r ON r.member_id = m.id
ORDER BY m.id, r.rented_at;
```

### 이 과제와의 관계

ORM은 SQL을 **없애는** 것이 아니라 **대신 작성하는** 도구입니다. PK/FK, 1:N, JOIN을 알아야 ORM이 만든 SQL이 맞는지, 왜 느린지 판단할 수 있습니다. 그래서 이 과제에서 먼저 SQL로 직접 다뤄 봅니다.

---

## D. N:N 관계

### N:N 관계도 있을 수 있나?

있습니다. 다만 관계형 DB에서는 테이블 두 개만으로 직접 표현하지 않고, **가운데에 연결 테이블을 두어 1:N 관계 두 개로 풀어서** 저장합니다. (N:M, 다대다라고도 부릅니다.)

### 이 프로젝트의 예: 회원과 도서

- 회원 한 명이 여러 책을 빌립니다. (김민준 → 4번, 5번, 14번 책)
- 책 한 권을 여러 회원이 빌립니다. (5번 'SQL로 생각하기' → 김민준, 박지호, 정예준, 조도현)

```text
member 1 ── N rental N ── 1 book
member 1 ── N review N ── 1 book
```

`rental`의 일부를 보면 관계 하나가 한 행입니다.

| rental.id | member_id | book_id |
|------|------|------|
| 1 | 1 (김민준) | 4 |
| 3 | 3 (박지호) | 5 |
| 4 | 1 (김민준) | 5 |

### 직접 연결하지 않는 이유

FK 컬럼 한 칸에는 값을 하나만 넣을 수 있습니다.

- `member`에 `book_id`를 두면 회원당 책을 한 권만 연결할 수 있습니다.
- `book_ids = '4,5,14'`처럼 한 칸에 여러 값을 넣으면 FK로 검사할 수 없고, 검색과 JOIN도 어려워집니다.

연결 테이블을 쓰면 이 문제가 없어지고, 대여일·반납일·평점처럼 **관계 자체에 딸린 정보**도 함께 저장할 수 있습니다.

### 같은 조합을 중복 허용할지 정하기

| 테이블 | 같은 회원 + 같은 책 | 방법 |
|------|------|------|
| `rental` | 여러 번 가능 (다시 빌릴 수 있음) | 제약 없음 |
| `review` | 한 번만 | `UNIQUE (member_id, book_id)` |

### 조회 방법

연결 테이블을 거쳐 JOIN을 두 번 합니다. Q05가 이 방식입니다. 아래는 5번 책을 빌린 회원을 찾는 예입니다.

```sql
SELECT b.title, m.name
FROM rental AS r
INNER JOIN member AS m ON m.id = r.member_id
INNER JOIN book   AS b ON b.id = r.book_id
WHERE b.id = 5
ORDER BY m.id;
```

| title | name |
|------|------|
| SQL로 생각하기 | 김민준 |
| SQL로 생각하기 | 박지호 |
| SQL로 생각하기 | 정예준 |
| SQL로 생각하기 | 조도현 |
