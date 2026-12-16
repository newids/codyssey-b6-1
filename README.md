# codyssey-b6-1 · 정보를 깔끔하게 정리하는 디지털 서랍장

동네 도서관의 **"도서 대여"** 데이터베이스를 SQLite로 설계하고, 요구사항을 SQL로 해결한 결과물입니다.
백엔드 프레임워크는 쓰지 않았습니다. 순수 SQL 파일에 결과 저장용 표준 라이브러리 스크립트만 더했습니다.

![ERD](docs/erd.png)

## 한눈에 보기

| 항목 | 내용 |
|------|------|
| DB | SQLite 3 (파일 기반, 서버 불필요) · 도구: `sqlite3` CLI |
| 테이블 | `category`, `book`, `member`, `rental`, `review` (5개, 모두 PK 보유) |
| 1:N 관계 | 분류→도서, 회원→대여, 도서→대여, 회원→리뷰, 도서→리뷰 (FK 5개) |
| 제약조건 | NOT NULL, UNIQUE(email·isbn·category.name·(member_id, book_id)), CHECK, FK |
| 샘플 데이터 | category 10 · member 12 · book 15 · rental 20 · review 13 행 |
| 쿼리 | 기본 조회 4 · 조인 4 · 집계 3 · 서브쿼리 1 · 수정/삭제 2 · 인덱스 1 = **15개** |
| 보너스 | JOIN↔서브쿼리 비교, 미니 리포트(지표 3개), FK 정합성 깨뜨리기 |

## 제출물 구성

| 제출물 | 파일 |
|--------|------|
| 스키마 생성 SQL | [`sql/01_schema.sql`](sql/01_schema.sql) |
| 샘플 데이터 INSERT SQL | [`sql/02_seed.sql`](sql/02_seed.sql) |
| 쿼리 15개 SQL | [`sql/03_queries.sql`](sql/03_queries.sql) |
| 실행 결과(텍스트) 폴더 | [`results/`](results/) — `Q01.txt`~`Q15.txt`, `ALL_RESULTS.txt` |
| (선택) ERD 이미지 | [`docs/erd.png`](docs/erd.png) |
| (선택) 테이블 관계 그래프 | [`docs/erd-graphify.svg`](docs/erd-graphify.svg) · [`docs/erd-graphify.html`](docs/erd-graphify.html) — graphify로 `sql/01_schema.sql`에서 추출 |
| (보너스) | [`sql/04_bonus.sql`](sql/04_bonus.sql) → `results/B1~B5.txt` |
| (점검용) | [`sql/00_check.sql`](sql/00_check.sql) → `results/S1~S4.txt` (행 수·PK·FK 목록) |

## 실행 방법

```bash
# 1) 한 번에: DB 새로 만들기 → 스키마 → 데이터 → 점검 → 쿼리 15개 → 보너스 → results/ 저장
./scripts/run_all.sh

# 2) 직접 하나씩 (sqlite3 CLI)
sqlite3 library.db < sql/01_schema.sql
sqlite3 library.db < sql/02_seed.sql
sqlite3 -box library.db < sql/03_queries.sql

# 3) 테스트 (요구사항 자동 검증, 31개)
python3 -m unittest discover -s tests -v
```

> `library.db`는 실행할 때마다 새로 만들어집니다. Q13(UPDATE)과 Q14(DELETE)가 데이터를 바꾸기 때문입니다.

## 폴더 구조

```
sql/        00_check · 01_schema · 02_seed · 03_queries · 04_bonus
results/    쿼리별 실행 결과 텍스트 (run_all.sh가 생성)
scripts/    run_all.sh(전체 실행) · sql_runner.py(섹션별 실행·결과 저장) · render_erd.py
tests/      스키마/데이터/제약조건/쿼리 검증 (unittest, 표준 라이브러리만)
docs/       STEP_BY_STEP · GUIDE · LEARNING · EVALUATION · DEMO · APPENDIX · erd.html/png · erd-graphify.html/svg
```

## 문서

| 문서 | 용도 |
|------|------|
| [B6-1.md](B6-1.md) | 과제 원문 (읽기 편하게 서식만 정리) |
| [docs/STEP_BY_STEP.md](docs/STEP_BY_STEP.md) | 따라 하기: 단계별 실행 명령과 확인 기준 |
| [docs/GUIDE.md](docs/GUIDE.md) | 과제 수행 가이드: 단계별로 무엇을 어떻게 했는지 |
| [docs/LEARNING.md](docs/LEARNING.md) | 학습 내용 요약: 개념 정리 |
| [docs/EVALUATION.md](docs/EVALUATION.md) | 평가항목별 답변 |
| [docs/DEMO.md](docs/DEMO.md) | 시연 순서와 멘트 |
| [docs/APPENDIX.md](docs/APPENDIX.md) | 부록: 반복되는 CASE 식을 CTE로 없애기, CHECK 제약조건, ORM, N:N 관계 |
