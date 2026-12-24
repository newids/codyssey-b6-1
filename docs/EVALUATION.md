# 평가항목별 답변

> 근거 자료: `sql/`(SQL 원본), `results/`(실행 결과), `docs/erd.png`(ERD)
> 시연 전 `./scripts/run_all.sh`를 한 번 실행해 두세요.

---

## 항목 1. 결과물 충족 여부

| 질문 | 답 | 근거 |
|------|----|------|
| 테이블 4개 이상 + 각각 PK? | **5개**(category, book, member, rental, review), 모두 `id INTEGER PRIMARY KEY` | `01_schema.sql`, `results/S2.txt` |
| FK 1:N 2개 이상 + 없는 값 참조 차단? | **FK 5개**. `member_id = 999`로 INSERT하면 `FOREIGN KEY constraint failed`로 막힘 | `results/S3.txt`, `results/B5.txt` |
| 테이블당 10행 이상? | category 10 · member 12 · book 15 · rental 20 · review 13 | `results/S1.txt` |
| 쿼리 15개 범주 충족? | 기본 조회 4(Q01~04) · 조인 4(Q05~08, INNER 3/LEFT 1) · 집계 3(Q09~11) · 서브쿼리 1(Q12) · 수정/삭제 2(Q13 UPDATE, Q14 DELETE) · 인덱스 1(Q15) | `03_queries.sql` |
| 쿼리별 실행 결과? | 쿼리마다 SQL과 결과 표를 텍스트로 저장 | `results/Q01.txt`~`Q15.txt`, `ALL_RESULTS.txt` |

추가로 `python3 -m unittest discover -s tests`의 테스트 37개가 위 조건과 시연 재생기의 내용을 자동으로 검증합니다.

---

## 항목 2. 설계 설명

### Q. 테이블을 왜 이렇게 나눴나요? 각 테이블의 역할은?

> "관리 대상(명사) 하나당 테이블 하나"를 기준으로 나눴습니다. 대상(분류·도서·회원)과 사건(대여·리뷰)을 분리했습니다.

| 테이블 | 역할 | 분리한 이유 |
|--------|------|------------|
| `category` | 분류 목록 | 분류명을 도서마다 글자로 적으면 오타("IT", "IT·컴퓨터")가 생기고 이름을 바꿀 때 전부 고쳐야 함 |
| `book` | 책 정보 | 한 책이 여러 번 대여·리뷰되므로 책 정보는 한 번만 저장 |
| `member` | 회원 정보 | 이메일·연락처는 회원당 1개. 대여할 때마다 반복 저장하지 않음 |
| `rental` | 대여 사건 | 회원과 도서는 N:M 관계(한 회원이 여러 책, 한 책이 여러 회원). 이를 1:N 두 개로 푸는 연결 테이블이며 대여일·반납일 같은 사건 정보를 담음 |
| `review` | 평가 사건 | 대여와 별개로 생길 수 있음(회원 11은 열람실에서 읽고 리뷰만 남김). 그래서 rental에 합치지 않음 |

### Q. 1:N 관계가 도메인에서 어떤 의미인가요?

| 관계 | 의미 | 데이터 예시 |
|------|------|-------------|
| category 1 : N book | 분류 하나에 책 여러 권 | 'IT·컴퓨터'(id=3)에 4권 (Q06) |
| member 1 : N rental | 회원 한 명이 여러 번 대여 | 김민준(id=1)의 대여 1, 4, 12번 (Q07) |
| book 1 : N rental | 책 한 권이 여러 번 대여됨 | 'SQL로 생각하기'(id=5) 4회 (B3) |
| member 1 : N review | 회원 한 명이 여러 책에 리뷰 | 김민준: 4번, 5번 책 리뷰 |
| book 1 : N review | 책 한 권에 리뷰 여러 개 | 'SQL로 생각하기' 리뷰 3개, 평균 4.67 (Q11) |

FK는 항상 N 쪽에 둡니다. 반대로 회원 테이블에 `rental_ids`를 두면 한 칸에 값이 여러 개 들어가게 됩니다.

### Q. 컬럼 타입은 왜 그렇게 골랐나요?

| 컬럼 | 타입 | 이유 |
|------|------|------|
| `id`, `*_id` | INTEGER | 비교·조인이 빠르고, SQLite에서 `INTEGER PRIMARY KEY`는 자동 증가 |
| `price` | INTEGER | 원 단위라 소수점이 없음. 실수(REAL)는 금액 계산 오차가 생길 수 있음 |
| `rating`, `published_year` | INTEGER + CHECK | 숫자 범위(1~5, 1900~2100) 검사와 평균 계산이 필요 |
| `rented_at`, `due_date` 등 | DATE ('YYYY-MM-DD') | 날짜 의미를 드러냄. ISO 형식이라 문자열 비교·정렬이 날짜 순서와 일치 (`due_date < '2026-11-28'`) |
| `name`, `title`, `email` | VARCHAR(n) | 짧은 문자열. 길이로 의도를 표현 (MySQL/PostgreSQL은 길이를 강제) |
| `isbn` | CHAR(13) | 고정 13자리. 숫자처럼 보여도 계산하지 않는 **식별 코드**라 문자열 (앞자리 0 보존) |
| `phone` | VARCHAR(20) | `010-…`의 앞자리 0과 하이픈 보존. 계산하지 않음. 선택 입력이라 NULL 허용 |
| `content` | TEXT | 길이를 예측할 수 없는 자유 서술 |
| `status` | VARCHAR(10) + CHECK | ENUM이 없는 SQLite에서 'RENTED/RETURNED/OVERDUE'만 허용 |

> 참고: SQLite는 타입을 엄격히 강제하지 않습니다(type affinity). 그래도 다른 DB로 옮길 수 있도록 표준 타입 이름으로 의도를 적었습니다.

### Q. 인덱스는 어디에, 왜?

- **`CREATE INDEX idx_rental_member_id ON rental (member_id);`** (Q15)
- 이유:
  1. `member_id`는 회원별 대여 조회, 회원–대여 JOIN, 회원별 GROUP BY(Q07~Q09)에 **반복해서 쓰이는 조회 조건**입니다.
  2. SQLite는 PK에는 인덱스를 자동으로 만들지만 **FK 컬럼에는 만들지 않습니다.** 인덱스가 없으면 회원 한 명을 조회할 때도 rental 전체를 훑습니다.
  3. rental은 대여가 생길 때마다 계속 늘어나는 테이블이라 데이터가 쌓일수록 효과가 커집니다.
- 확인: 실행 계획이 `SCAN rental`에서 `SEARCH rental USING INDEX idx_rental_member_id (member_id=?)`로 바뀝니다. (`results/Q15.txt`)
- 걸지 않은 곳: `status`는 값이 3종류뿐이라 효과가 작고, `title LIKE '%…%'`는 앞에 `%`가 있어 인덱스를 타지 못합니다.

---

## 항목 3. 개념 이해

### Q. DB는 엑셀과 무엇이 다른가요? 왜 테이블을 나누나요?

> 차이는 데이터 양이 아니라 **관계와 규칙**입니다.
> 엑셀 한 시트에 대여 기록을 적으면 "김민준, minjun@example.com, 010-…"이 대여할 때마다 반복됩니다. 이메일이 바뀌면 3행을 모두 고쳐야 하고, 하나라도 빠뜨리면 데이터가 어긋납니다. 오타가 난 회원 이름이나 없는 책 번호도 그대로 입력됩니다.
> DB에서는 회원 정보를 `member`에 **한 번만** 두고 `rental`은 `member_id`로 참조합니다. 수정은 한 곳에서 끝나고, FK·UNIQUE·CHECK가 잘못된 입력을 DB 수준에서 거부합니다(`results/B5.txt`). 흩어진 정보는 JOIN으로 언제든 다시 합칠 수 있습니다.

### Q. PK와 FK의 역할은? 1:N은 어떻게 연결되나요?

- **PK** = 이 테이블 안에서 "나는 누구인가" (`member.id = 1` → 김민준)
- **FK** = 다른 테이블에서 "누구를 가리키는가" (`rental.member_id = 1` → 김민준을 가리킴)
- 연결 확인: `results/Q07.txt`에서 `member_id = 1`인 대여 3건이 김민준 한 사람에게 모입니다. 이것이 1:N입니다.
- 강제 확인: `results/B5.txt`에서 없는 회원(999) 참조, 자식이 남은 책(5번) 삭제가 모두 차단됩니다.

### Q. INNER JOIN과 LEFT JOIN의 차이는? (결과로 보여 주기)

| 쿼리 | 방식 | 행 수 | 차이 |
|------|------|------|------|
| `Q07` | member **INNER JOIN** rental | **20행** | 대여 기록이 있는 회원만 나옴 |
| `Q08` | member **LEFT JOIN** rental | **22행** | 한유나(11), 오태윤(12)이 `rental_id = NULL`로 추가됨 |

> "INNER는 교집합, LEFT는 왼쪽 테이블을 전부 지킵니다. '대여 0건 회원까지 포함한 통계'(Q09)를 내려면 LEFT JOIN이 필요합니다. 이때 `COUNT(*)`가 아니라 `COUNT(r.id)`를 써야 NULL 행이 1이 아니라 0으로 세어집니다."

### Q. GROUP BY와 집계 함수는 어떻게 동작하나요? (결과로 보여 주기)

- `Q09`: rental 행을 회원별 "바구니"로 묶고 바구니마다 `COUNT`합니다. 김민준 3, …, 한유나 0
- `Q10`: 도서를 분류별로 묶습니다. IT·컴퓨터는 `COUNT` 4권, `SUM` 125,000원, `AVG` 31,250원(= 125,000 / 4)
- `Q11`: 리뷰를 도서별로 묶고 `AVG(rating)`을 구한 뒤 `HAVING COUNT >= 2`로 리뷰가 적은 책을 제외합니다. 'SQL로 생각하기'는 (5+4+5)/3 = 4.67로 1위
- 실행 순서: WHERE(행 거르기) → GROUP BY(묶기) → 집계 → HAVING(그룹 거르기) → ORDER BY

---

## 항목 4. 문제 해결 경험

### Q. 가장 복잡했던 쿼리와 단계별 풀이

**B4 회원별 연체율** (`sql/04_bonus.sql`, `results/B4.txt`)

1. **"연체"부터 정의**합니다. 지금 연체 중(`status = 'OVERDUE'`)이거나 늦게 반납한 경우(`returned_at > due_date`)입니다.
2. **행마다 0/1 표시**: `CASE WHEN (연체 조건) THEN 1 ELSE 0 END`
3. **회원별로 묶기**: `member INNER JOIN rental` 후 `GROUP BY m.id`
4. **비율 계산**: `SUM(0/1 표시) * 100.0 / COUNT(r.id)`. `100.0`을 곱해 정수 나눗셈(2/3 = 0)을 피합니다.
5. **연체 1건 이상만** 남기기: `HAVING SUM(...) > 0`, 연체율 높은 순으로 정렬합니다.
6. **결과를 손으로 검산**합니다. 박지호는 3건 중 2건이 늦은 반납(3, 10번)이라 66.7%. 계산이 일치합니다.

> 핵심 쿼리 15개 중에서는 Q14(DELETE)가 가장 까다로웠습니다. "대여도 리뷰도 없는 회원"이라는 조건을 서브쿼리 두 개로 표현해야 FK 오류 없이 지울 수 있었습니다.

### Q. 가장 어려웠던 부분과 해결 방법

| 문제 | 원인 | 해결 |
|------|------|------|
| 없는 회원 id로 INSERT했는데 **오류 없이 들어감** | SQLite는 FK 검사가 **기본 OFF**이고 연결마다 따로 켜야 함 | 모든 .sql 파일과 실행 스크립트에 `PRAGMA foreign_keys = ON;`. `PRAGMA foreign_key_check`로 고아 행 0건 확인 (`results/S4.txt`) |
| 회원 DELETE가 `FOREIGN KEY constraint failed`로 실패 | 대여·리뷰(자식)가 남은 부모는 지울 수 없음. FK가 정상 동작한 것 | 삭제 대상을 "자식이 없는 회원"으로 좁힘(Q14). 실무라면 삭제 대신 `is_active` 같은 상태값으로 처리하는 방법도 있음 |
| 실행할 때마다 연체 결과가 달라질 수 있음 | `date('now')`는 실행일에 따라 결과가 바뀜 | 기준일을 `'2026-11-28'`로 고정해 재현 가능하게 만들고, 실서비스용 함수는 주석으로 남김 |
| Q13, Q14를 다시 실행하면 결과가 다름 | UPDATE/DELETE가 데이터를 이미 바꿈 | `run_all.sh`가 매번 DB를 새로 만든 뒤 순서대로 실행 |
| LEFT JOIN 집계에서 0건 회원이 1로 나옴 | `COUNT(*)`는 NULL 행도 1행으로 셈 | `COUNT(r.id)`로 변경 (Q09) |
