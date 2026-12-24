# 시연 가이드 (약 7~10분)

## 사전 준비

```bash
cd codyssey-b6-1
./scripts/run_all.sh                         # DB 재생성 + results/ 갱신
python3 -m unittest discover -s tests        # 37 tests OK 확인
```

> 재생기로 진행할 때는 `demo/player/index.html`을 열고 `명령마다 멈춤`을 켠 뒤 Space로 넘깁니다. 평가항목 번호를 누르면 그 질문으로 바로 이동합니다.
> 실제 실행을 보여 달라는 요청에는 아래 순서대로 터미널에서 직접 실행합니다.

화면은 터미널과 에디터(`sql/`, `results/` 폴더) 두 개를 띄워 둡니다.

---

## 1. 주제와 설계 (1분) — `docs/erd.png`

- "동네 도서관 대여 DB입니다. 대상 테이블 3개(분류·도서·회원)와 사건 테이블 2개(대여·리뷰)로 나눴습니다."
- "FK는 5개이고 모두 N 쪽에 있습니다. rental과 review는 회원–도서 N:M 관계를 푸는 연결 테이블입니다."

## 2. 스키마와 제약조건 (1분) — `sql/01_schema.sql`

- PK, `NOT NULL`, `UNIQUE(email, isbn)`, `CHECK(rating 1~5, status)`, `FOREIGN KEY`를 짚습니다.
- "SQLite는 FK 검사가 기본 OFF라서 `PRAGMA foreign_keys = ON`을 넣었습니다."

## 3. 데이터 확인 (1분) — CLI 직접 실행

```bash
sqlite3 -box library.db
```
```sql
PRAGMA foreign_keys = ON;
SELECT 'category', COUNT(*) FROM category UNION ALL SELECT 'member', COUNT(*) FROM member
UNION ALL SELECT 'book', COUNT(*) FROM book UNION ALL SELECT 'rental', COUNT(*) FROM rental
UNION ALL SELECT 'review', COUNT(*) FROM review;
```
> 주의: run_all.sh 실행 후라 member는 Q14 삭제가 반영된 **11행**, rental은 B5에서 1건이 추가된 **21행**입니다.
> 초기 상태(12/20)는 `results/S1.txt`로 보여 줍니다.

## 4. FK가 실제로 막는지 (1분) — 같은 CLI에서

```sql
INSERT INTO rental (member_id, book_id, rented_at, due_date, status)
VALUES (999, 2, '2026-11-28', '2026-12-12', 'RENTED');
-- → 오류: FOREIGN KEY constraint failed

DELETE FROM book WHERE id = 5;
-- → 오류: FOREIGN KEY constraint failed
.quit
```
- "없는 회원은 참조할 수 없고, 대여 기록이 남은 책은 지울 수 없습니다. 엑셀이라면 그대로 들어갔을 데이터입니다."

## 5. 쿼리 결과 (3분) — `results/`

| 순서 | 파일 | 말할 포인트 |
|------|------|------------|
| ① | `Q05.txt` | 3테이블 INNER JOIN. id만 있던 rental이 이름·제목으로 바뀌어 보임 |
| ② | `Q07.txt` ↔ `Q08.txt` | **20행 vs 22행**. LEFT JOIN에서 한유나·오태윤이 NULL로 추가됨 |
| ③ | `Q09.txt` | LEFT JOIN + `COUNT(r.id)`로 0건 회원도 집계 |
| ④ | `Q10.txt` | IT·컴퓨터: COUNT 4, SUM 125000, AVG 31250 (= 125000/4) |
| ⑤ | `Q11.txt` | HAVING으로 리뷰 2개 이상만. 평균 평점 랭킹 |
| ⑥ | `Q12.txt` | NOT IN 서브쿼리로 대여 0건 회원 |
| ⑦ | `Q13.txt` | 변경 전 RENTED 3건 → `3 rows affected` → OVERDUE |
| ⑧ | `Q14.txt` | 자식이 없는 회원만 삭제, 12 → 11명 |
| ⑨ | `Q15.txt` | `SCAN rental` → `SEARCH … USING INDEX`. 인덱스 적용 이유 설명 |

## 6. 보너스 (1분)

- `B1.txt`: JOIN(+DISTINCT)과 서브쿼리의 결과가 같은 5명. 차이는 중복 처리 방식
- `B2~B4.txt`: 월별 추이(3 → 4 → 4 → 9), 인기 TOP 5, 연체율
- `B5.txt`: FK 오류 2건 → 올바른 id로 고쳐서 성공

## 7. 마무리 (30초)

- "가장 복잡했던 쿼리는 연체율(B4)입니다. CASE로 0/1 표시 → GROUP BY → 비율 순서로 풀었습니다."
- "가장 어려웠던 점은 SQLite FK가 기본 OFF였던 것입니다. PRAGMA와 foreign_key_check로 해결했습니다."

---

### 예상 질문 대비

답변 전문은 [EVALUATION.md](EVALUATION.md)에 있습니다.
- 컬럼 타입 선택 이유 → 항목 2 표
- 인덱스를 status에 걸지 않은 이유 → 값 종류가 3개뿐이라 효과가 작음
- NOT IN의 함정 → 서브쿼리 결과에 NULL이 섞이면 결과가 0행이 됨. `rental.member_id`는 NOT NULL이라 안전하고, 일반적으로는 `NOT EXISTS`가 더 안전함
