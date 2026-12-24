# Step By Step 실습 가이드

[B6-1.md](../B6-1.md) 미션을 처음부터 순서대로 따라 하는 문서입니다.
각 단계는 **할 일 → 실행 → 확인** 순서이며, "확인"이 맞으면 다음 단계로 넘어갑니다.

- 설계 이유는 [GUIDE.md](GUIDE.md), 개념은 [LEARNING.md](LEARNING.md), 평가 답변은 [EVALUATION.md](EVALUATION.md)에 있습니다.
- 모든 명령은 **저장소 최상위 폴더**에서 실행합니다.
- 직접 작성하며 연습한다면 각 단계의 파일을 먼저 스스로 써 보고, 저장소의 완성본과 비교하세요.

| 단계 | 만드는 것 | 요구사항 |
|------|-----------|----------|
| [1](#step-1-환경-준비) | 실행 환경 | 4-1 |
| [2](#step-2-주제와-테이블-설계) | 테이블·관계 설계, ERD | 4-2 |
| [3](#step-3-스키마-작성) | `sql/01_schema.sql` | 4-2, 4-3 |
| [4](#step-4-샘플-데이터-입력) | `sql/02_seed.sql` | 4-4 |
| [5](#step-5-제약조건-동작-확인) | 제약조건 동작 확인 | 4-3 |
| [6](#step-6-핵심-쿼리-15개-작성) | `sql/03_queries.sql` | 4-5 |
| [7](#step-7-보너스-과제) | `sql/04_bonus.sql` | 5 |
| [8](#step-8-실행-결과-저장) | `results/` | 4-6 |
| [9](#step-9-최종-검증과-제출) | 검증과 제출 | 4-7 |

---

## Step 1. 환경 준비

**할 일**: SQLite와 Python 3을 확인합니다. SQLite는 서버가 필요 없고 macOS에 기본으로 들어 있습니다.

```bash
sqlite3 --version
python3 --version
```

**확인**
- [ ] sqlite3가 3.33 이상입니다. (표 모양 출력 `-box`에 필요)
- [ ] python3 버전이 나옵니다. Python은 결과 저장과 테스트에만 쓰며 추가 패키지는 필요 없습니다.

## Step 2. 주제와 테이블 설계

**할 일**: SQL을 쓰기 전에 종이에 아래 순서로 정합니다.

1. 주제를 정합니다. → 동네 도서관 도서 대여
2. 관리할 대상과 사건을 뽑아 테이블로 만듭니다. → 대상 `category` `book` `member`, 사건 `rental` `review`
3. "하나에 여러 개가 딸리는가?"를 물어 1:N 관계를 찾고, **N 쪽에 FK**를 둡니다.

| 1 (부모) | N (자식) | FK |
|----------|----------|----|
| category | book | `book.category_id` |
| member | rental | `rental.member_id` |
| book | rental | `rental.book_id` |
| member | review | `review.member_id` |
| book | review | `review.book_id` |

**확인**
- [ ] 테이블 4개 이상, 1:N 관계 2개 이상입니다. (여기서는 5개, 5개)
- [ ] 설계가 [ERD](erd.png)와 같습니다.

## Step 3. 스키마 작성

**할 일**: [`sql/01_schema.sql`](../sql/01_schema.sql)을 아래 순서로 작성합니다.

1. `PRAGMA foreign_keys = ON;`
2. `DROP TABLE IF EXISTS`: **자식 → 부모** 순서
3. `CREATE TABLE`: **부모 → 자식** 순서 (category, member → book → rental, review)
4. 컬럼마다 타입과 제약조건(`NOT NULL`, `UNIQUE`, `CHECK`, `FOREIGN KEY`)

**실행**

```bash
rm -f library.db
sqlite3 library.db < sql/01_schema.sql
sqlite3 library.db ".tables"
```

**확인**
- [ ] 오류 메시지 없이 `book category member rental review` 5개가 나옵니다.

## Step 4. 샘플 데이터 입력

**할 일**: [`sql/02_seed.sql`](../sql/02_seed.sql)에 테이블마다 10행 이상을 **부모 → 자식** 순서로 INSERT합니다.
뒤에서 쓸 쿼리의 결과가 비지 않도록 다음 데이터를 일부러 넣습니다.

| 넣을 데이터 | 쓰이는 곳 |
|-------------|-----------|
| 대여 기록이 없는 회원 (11, 12번) | Q08 LEFT JOIN, Q12 서브쿼리 |
| 대여도 리뷰도 없는 회원 (12번) | Q14 DELETE |
| 반납 예정일이 지난 `RENTED` (12, 13, 15번) | Q13 UPDATE |

**실행**

```bash
sqlite3 library.db < sql/02_seed.sql
sqlite3 -box library.db < sql/00_check.sql
```

**확인**
- [ ] 행 수가 category 10, member 12, book 15, rental 20, review 13입니다.
- [ ] PK 5개, FK 5개가 보입니다.
- [ ] `foreign_keys`가 `1`이고 그 뒤에 아무 행도 나오지 않습니다. (고아 행 없음)

> `UNIQUE constraint failed`가 나오면 데이터를 두 번 넣은 것입니다. Step 3부터 다시 실행하세요.

## Step 5. 제약조건 동작 확인

**할 일**: 잘못된 값이 정말 막히는지 봅니다. SQLite는 FK 검사가 **기본 OFF**이고 연결할 때마다 켜야 합니다.

**실행 ①** PRAGMA 없이 없는 회원(999)을 넣고 바로 되돌립니다.

```bash
sqlite3 library.db "BEGIN; INSERT INTO rental (member_id, book_id, rented_at, due_date) VALUES (999, 2, '2026-11-28', '2026-12-12'); SELECT changes(); ROLLBACK;"
```

**실행 ②** 이번에는 FK 검사를 켜고 넣습니다.

```bash
sqlite3 library.db "PRAGMA foreign_keys = ON; INSERT INTO rental (member_id, book_id, rented_at, due_date) VALUES (999, 2, '2026-11-28', '2026-12-12');"
```

**실행 ③** `UNIQUE`와 `NOT NULL`을 차례로 어겨 봅니다.

```bash
sqlite3 library.db "INSERT INTO member (name, email, joined_at) VALUES ('중복', 'minjun@example.com', '2026-11-28');"
sqlite3 library.db "INSERT INTO member (name, email, joined_at) VALUES (NULL, 'new@example.com', '2026-11-28');"
```

**확인**
- [ ] ①은 `1`이 나옵니다. 잘못된 값이 **들어가 버린** 것이고, PRAGMA가 필요한 이유입니다.
- [ ] ②는 `FOREIGN KEY constraint failed`로 막힙니다.
- [ ] ③은 `UNIQUE constraint failed`, `NOT NULL constraint failed`로 막힙니다.

## Step 6. 핵심 쿼리 15개 작성

**할 일**: [`sql/03_queries.sql`](../sql/03_queries.sql)에 쿼리를 작성합니다. 쿼리마다 아래 형식의 설명을 붙입니다.
Step 8의 스크립트가 이 줄로 쿼리를 나누므로 형식을 지켜야 합니다.

```sql
-- [Q01] 기본 조회 | 2022년 이후 출간된 도서를 최신 출간순으로 조회한다
```

`sqlite3 -box library.db`로 접속해 하나씩 실행하며 작성합니다. 접속 직후 `PRAGMA foreign_keys = ON;`을 입력하고, 끝낼 때는 `.quit`을 입력합니다.

| 순서 | 쿼리 | 작성할 내용 | 맞는 결과 |
|------|------|-------------|-----------|
| 기본 조회 | Q01 | `WHERE` + `ORDER BY` | 7행 |
| | Q02 | 대여 중인 기록 | 8행 |
| | Q03 | 비싼 책 `LIMIT 5` | 5행, 1위 35000원 |
| | Q04 | `LIKE '%데이터%'` | 3행 |
| 조인 | Q05 | 3개 테이블 INNER JOIN | 8행 |
| | Q06 | 도서 + 분류 INNER JOIN | 4행 |
| | Q07 | 회원 + 대여 INNER JOIN | 20행 |
| | Q08 | 회원 + 대여 LEFT JOIN | 22행 (11, 12번은 NULL) |
| 집계 | Q09 | `COUNT` | 12행, 11·12번은 0 |
| | Q10 | `COUNT` `SUM` `AVG` | 10행, IT·컴퓨터 4권 / 125000 / 31250 |
| | Q11 | `AVG` + `HAVING` | 3행, 1위 4.67 |
| 서브쿼리 | Q12 | `NOT IN (SELECT ...)` | 2행 (한유나, 오태윤) |
| 수정 | Q13 | `UPDATE` 연체 처리 | 3건이 OVERDUE로 변경 |
| 삭제 | Q14 | `DELETE` 휴면 회원 | 회원 12 → 11명 |
| 인덱스 | Q15 | `CREATE INDEX` + 적용 이유 | `SCAN` → `SEARCH ... USING INDEX` |

Q13과 Q14는 **같은 WHERE로 SELECT → 변경 → 다시 SELECT** 순서로 작성합니다.

**실행**: 파일이 완성되면 DB를 새로 만들고 전체를 실행합니다.

```bash
rm -f library.db
sqlite3 library.db < sql/01_schema.sql
sqlite3 library.db < sql/02_seed.sql
sqlite3 -box library.db < sql/03_queries.sql
grep -cE '^-- \[Q[0-9]+\]' sql/03_queries.sql
```

**확인**
- [ ] 오류가 없고 결과가 위 표와 같습니다.
- [ ] 마지막 줄의 쿼리 개수가 `15`입니다.

> Q13~Q15는 DB를 바꿉니다. 다시 실행할 때 DB를 새로 만들지 않으면 Q15에서 `index ... already exists` 오류가 나고 Q08, Q09, Q12~Q14의 결과도 달라집니다.

## Step 7. 보너스 과제

**할 일**: [`sql/04_bonus.sql`](../sql/04_bonus.sql)을 작성합니다. Step 6을 마친 DB에서 이어서 실행합니다.

| 쿼리 | 내용 | 맞는 결과 |
|------|------|-----------|
| B1 | 같은 요구를 JOIN과 서브쿼리로 풀기 | 두 결과가 같은 5명 |
| B2 | 지표 1: 월별 대여 건수 | 3 → 4 → 4 → 9 |
| B3 | 지표 2: 인기 도서 TOP 5 | 1위 'SQL로 생각하기' 4회 |
| B4 | 지표 3: 회원별 연체율 | 5명, 1위 장서윤 100% |
| B5 | FK 오류 내고 고치기 | 오류 2건 뒤 1건 입력 성공 |

**실행**

```bash
sqlite3 -box library.db < sql/04_bonus.sql
```

**확인**
- [ ] 결과가 위 표와 같습니다.
- [ ] `FOREIGN KEY constraint failed`가 **정확히 2번** 나옵니다. B5에서 일부러 낸 오류이므로 정상입니다.

## Step 8. 실행 결과 저장

**할 일**: 스크립트로 DB를 새로 만들고 쿼리별 결과를 텍스트로 저장합니다.

```bash
bash scripts/run_all.sh
```

> `library.db`와 `results/*.txt`를 **지우고 다시 만듭니다.** `results/`에 직접 쓴 메모가 있다면 먼저 옮겨 두세요.

**확인**
- [ ] `완료: 25개 결과 파일`이 나옵니다. (Q 15개 + B 5개 + S 4개 + ALL_RESULTS)
- [ ] `results/Q13.txt`에 `OK (3 rows affected)`가 있습니다.
- [ ] `results/`에서 "실행 차단됨"은 B5(와 이를 합친 ALL_RESULTS)에만 있습니다.

```bash
grep -l "실행 차단됨" results/*.txt
```

## Step 9. 최종 검증과 제출

**실행**

```bash
python3 -m unittest discover -s tests
git status --short
```

**확인**
- [ ] `Ran 37 tests`와 `OK`가 나옵니다.
- [ ] 제출물이 모두 있습니다.

| 제출물 | 위치 |
|--------|------|
| 스키마 생성 SQL | `sql/01_schema.sql` |
| 샘플 데이터 SQL | `sql/02_seed.sql` |
| 쿼리 15개 SQL | `sql/03_queries.sql` |
| 실행 결과 폴더 | `results/` |
| (선택) ERD | `docs/erd.png` |

- [ ] 뷰, 프로시저, 트리거, 백엔드 프레임워크를 쓰지 않았습니다.
- [ ] [EVALUATION.md](EVALUATION.md)의 질문에 문서를 보지 않고 답할 수 있습니다. 특히 항목 4의 "가장 어려웠던 부분"은 **본인의 경험**으로 바꿔 말하세요.

변경된 파일을 확인한 뒤 커밋하고 push하면 끝입니다. `library.db`는 `.gitignore`에 있어 제출되지 않습니다.

---

## 문제가 생겼을 때

| 증상 | 원인 | 해결 |
|------|------|------|
| `no such table` | 스키마를 실행하지 않았거나 다른 폴더에서 실행함 | 저장소 최상위에서 Step 3부터 실행 |
| `UNIQUE constraint failed: category.id` | 데이터를 두 번 입력함 | Step 3부터 다시 실행 |
| `index idx_rental_member_id already exists` | Q15를 두 번 실행함 | DB를 새로 만들고 실행 |
| 없는 회원 id가 그대로 입력됨 | 이 연결에서 FK 검사가 꺼져 있음 | `PRAGMA foreign_keys = ON;` 실행 |
| `permission denied: ./scripts/run_all.sh` | 실행 권한이 없음 | `bash scripts/run_all.sh`로 실행 |
