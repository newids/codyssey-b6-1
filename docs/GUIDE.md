# 과제 수행 가이드

"데이터 모델링 → 데이터 입력 → 요구사항을 SQL로 해결" 순서로 진행합니다.

## 0단계. 환경 준비

| 선택 | 이유 |
|------|------|
| **SQLite** | 설치가 필요 없습니다(macOS 기본 포함). DB가 파일 하나라서 제출과 재현이 쉽습니다. |
| **sqlite3 CLI** | `sqlite3 -box library.db`로 접속하면 결과가 표 모양으로 나옵니다. |

```bash
sqlite3 --version        # 3.x 확인
```

SQLite에서 꼭 알아야 할 점은 두 가지입니다.
1. **FK 검사는 기본값이 OFF입니다.** 연결할 때마다 `PRAGMA foreign_keys = ON;`을 실행해야 없는 값 참조가 막힙니다. 그래서 모든 .sql 파일 첫 줄에 넣었습니다.
2. `INTEGER PRIMARY KEY`는 자동 증가 키(rowid)가 됩니다. MySQL의 `AUTO_INCREMENT`, PostgreSQL의 `SERIAL`/`IDENTITY`에 해당합니다.

## 1단계. 주제와 테이블 정하기

주제는 **동네 도서관 도서 대여**입니다. 먼저 명사(관리 대상)를 뽑고, 각 명사를 테이블로 만듭니다.

| 테이블 | 역할 | 한 행의 의미 |
|--------|------|-------------|
| `category` | 도서 분류 | 분류 1개 (소설, IT·컴퓨터 …) |
| `book` | 도서 정보 | 책 1권 |
| `member` | 회원 정보 | 회원 1명 |
| `rental` | 대여 기록 | "누가, 어떤 책을, 언제" 빌린 사건 1건 |
| `review` | 도서 리뷰 | "누가, 어떤 책에" 남긴 평점 1개 |

판단 기준: **"한 칸에 값이 여러 개 들어가거나, 같은 값이 여러 행에 반복되면 테이블을 나눈다."**
예를 들어 대여 기록에 회원 이름·이메일을 매번 적으면 이메일이 바뀔 때 모든 행을 고쳐야 합니다. 그래서 회원 정보는 `member`에 한 번만 두고, `rental`에는 `member_id`만 적습니다.

## 2단계. 관계(1:N)와 키 정하기

- 각 테이블은 `id INTEGER PRIMARY KEY`를 가집니다.
- "N 쪽"(자식) 테이블에 부모의 id를 FK 컬럼으로 둡니다.

```
category 1 ── N book     book.category_id → category.id
member   1 ── N rental   rental.member_id → member.id
book     1 ── N rental   rental.book_id   → book.id
member   1 ── N review   review.member_id → member.id
book     1 ── N review   review.book_id   → book.id
```

`rental`과 `review`는 회원과 도서 사이의 **N:M 관계를 풀어 주는 연결 테이블**입니다. 각각 1:N 관계 2개로 이루어집니다.

## 3단계. 스키마 작성 — `sql/01_schema.sql`

- 생성 순서는 **부모 → 자식**(category, member → book → rental, review)입니다.
- 다시 실행할 수 있도록 맨 위에서 `DROP TABLE IF EXISTS`를 **자식 → 부모** 순서로 실행합니다.
- 제약조건은 아래와 같습니다.

| 제약 | 적용 위치 | 막는 것 |
|------|----------|---------|
| `NOT NULL` | 이름, 제목, 날짜, FK 컬럼 등 | 필수 값 누락 |
| `UNIQUE` | `member.email`, `book.isbn`, `category.name`, `review(member_id, book_id)` | 중복 가입, 중복 등록, 같은 책 중복 리뷰 |
| `CHECK` | `rating BETWEEN 1 AND 5`, `status IN (...)`, `due_date >= rented_at` | 범위 밖 값, 오타 상태값, 말이 안 되는 날짜 |
| `FOREIGN KEY` | 자식의 `*_id` 컬럼 5개 | 없는 회원·도서 참조, 자식이 남은 부모 삭제 |

## 4단계. 샘플 데이터 — `sql/02_seed.sql`

- 입력 순서는 **부모 먼저**(category, member → book → rental, review)입니다. 반대로 넣으면 FK 오류가 납니다.
- 모든 테이블에 10행 이상을 넣었습니다(10/12/15/20/13).
- 쿼리 결과가 "의미 있게" 나오도록 일부러 넣은 데이터:
  - 회원 11(대여 없음, 리뷰만 있음), 회원 12(활동 없음): LEFT JOIN·서브쿼리·DELETE 결과를 보여 주기 위해
  - 반납 예정일이 지난 RENTED 3건(12, 13, 15번): UPDATE로 연체 처리할 대상
  - 늦게 반납한 기록 3건: 연체율 리포트용
- 기준일은 **2026-11-28로 고정**했습니다. 언제 실행해도 결과가 같습니다.

## 5단계. 쿼리 15개 — `sql/03_queries.sql`

각 쿼리 위에 `-- [Q번호] 범주 | 한 줄 설명` 형식으로 무엇을 확인하는 쿼리인지 적었습니다.

| 범주 | 번호 | 핵심 |
|------|------|------|
| 기본 조회 | Q01~Q04 | WHERE, ORDER BY, LIMIT, LIKE |
| 조인 | Q05~Q08 | INNER 3개(3테이블 조인 포함), LEFT 1개, Q07과 Q08은 비교용 짝 |
| 집계 | Q09~Q11 | COUNT, SUM, AVG, GROUP BY, HAVING |
| 서브쿼리 | Q12 | `NOT IN (SELECT …)` |
| 수정/삭제 | Q13~Q14 | 변경 전 SELECT → UPDATE/DELETE → 변경 후 SELECT |
| 인덱스 | Q15 | 인덱스 생성 전후 `EXPLAIN QUERY PLAN` 비교 + 적용 이유 |

## 6단계. 결과 남기기 — `results/`

`./scripts/run_all.sh` 하나로 DB 재생성부터 결과 저장까지 끝납니다.
- `scripts/sql_runner.py`는 `-- [Q01]` 헤더를 기준으로 쿼리를 나눠 실행하고, SQL과 결과 표를 `results/Q01.txt` 형태로 저장합니다. 의도된 오류(FK 위반)도 `!! 실행 차단됨` 메시지로 기록합니다.
- `tests/`는 요구사항(테이블 4개 이상, PK, FK 2개 이상, 행 10개 이상, 제약 동작, 쿼리 범주별 개수, 결과값)을 자동으로 검증합니다.

## 7단계. 보너스 — `sql/04_bonus.sql`

| 번호 | 내용 |
|------|------|
| B1 | 'IT·컴퓨터 도서를 빌린 회원'을 JOIN(+DISTINCT)과 서브쿼리(IN)로 각각 풀어 결과가 같은지 확인 |
| B2 | 지표 1: 월별 대여 건수 추이 (8월 3건 → 11월 9건) |
| B3 | 지표 2: 인기 도서 TOP 5 (1위 `SQL로 생각하기` 4회) |
| B4 | 지표 3: 회원별 연체율 (연체 중이거나 늦게 반납한 비율) |
| B5 | 없는 회원(999) INSERT, 자식이 있는 도서 DELETE를 시도해 차단 확인 → 올바른 id로 고쳐서 성공 |

## 체크리스트

- [x] 테이블 4개 이상, 모두 PK 보유 (5개)
- [x] FK 1:N 관계 2개 이상 (5개), 없는 값 참조 차단 확인 (B5, 테스트)
- [x] NOT NULL / UNIQUE 각 1개 이상
- [x] 테이블당 10행 이상
- [x] 쿼리 15개 범주 충족 + 한 줄 설명
- [x] 쿼리별 실행 결과 텍스트
- [x] View, Procedure, Trigger 미사용 / 프레임워크 미사용
- [x] (선택) ERD, (보너스) 3종
