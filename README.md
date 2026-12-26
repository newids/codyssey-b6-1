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

# 3) 테스트 (요구사항과 시연 재생기 자동 검증, 37개)
python3 -m unittest discover -s tests -v
```

> `library.db`는 실행할 때마다 새로 만들어집니다. Q13(UPDATE)과 Q14(DELETE)가 데이터를 바꾸기 때문입니다.

## 시연 재생기

[웹에서 바로 열거나](https://newids.github.io/codyssey-b6-1/) [`demo/player/index.html`](demo/player/index.html)을 브라우저로 열면 SQL이 처리되는 과정을 한 단계씩 볼 수 있습니다. 파일 하나로 되어 있어 인터넷 없이도 열립니다.

평가항목별 답변은 [평가 답변 영상](https://newids.github.io/codyssey-b6-1/evaluation/)으로도 볼 수 있습니다.

| 시연 | 내용 | 1배속 재생 시간 |
|------|------|------|
| 평가 시연 | 평가항목 15개를 질문 순서대로 확인 (비슷한 질문은 한 장으로 묶음) | 약 9분 |
| 쿼리 15개 | Q01~Q15가 FROM, WHERE, GROUP BY 순으로 처리되는 과정 | 약 8분 |
| 보너스 | B1~B5 | 약 4분 |

| 조작 | 동작 |
|------|------|
| Space | 재생 / 일시 정지 |
| ← → | 이전 / 다음 단계 |
| Enter | 다음 명령 (`명령마다 멈춤`을 켜면 명령이 끝날 때마다 멈춰 설명할 시간이 생김) |
| 아래쪽 번호 | 해당 평가항목으로 바로 이동. 주소 끝에 `#e3-3`처럼 붙여도 됨 |

화면의 행과 출력은 `sql/`의 SQL을 메모리 DB에서 실제로 실행해 기록한 값입니다. SQL이나 `demo/player/template.html`을 고쳤다면 다시 만듭니다.

```bash
python3 demo/player/build_player.py
```

## 폴더 구조

```
sql/        00_check · 01_schema · 02_seed · 03_queries · 04_bonus
results/    쿼리별 실행 결과 텍스트 (run_all.sh가 생성)
scripts/    run_all.sh(전체 실행) · sql_runner.py(섹션별 실행·결과 저장) · render_erd.py
demo/       player/(시연 재생기: index.html · build_player.py 생성기 · scenes/ 장면 · template.html 화면) · video/(모션 그래픽: index.html 영상 플레이어 · stage.html 녹화용 화면 · *.js · narration/ 음성) · evaluation/(평가 답변 영상: index.html 플레이어 · stage.html 녹화용 화면 · script.json 대본 · build_evaluation.py 생성기 · *.js · voice/ 음성)
tests/      스키마/데이터/제약조건/쿼리/재생기 검증 (unittest, 표준 라이브러리만)
docs/       STEP_BY_STEP · GUIDE · LEARNING · EVALUATION · DEMO · APPENDIX · erd.html/png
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
| [모션 그래픽 영상(mp4)](https://newids.github.io/codyssey-b6-1/video/walkthrough.mp4) | 모션 그래픽(2분 40초, 한국어 나레이션·배경음악·효과음): STEP_BY_STEP의 과정과 실행 결과(8단계 "실행 결과 저장"은 빼고 번호를 다시 매김). [영상 플레이어](https://newids.github.io/codyssey-b6-1/video/)(`demo/video/index.html`)로도 볼 수 있음. mp4는 저장소에 두지 않고 `main`에 푸시하면 GitHub Actions가 녹화해 배포하며, 직접 만들려면 `python3 scripts/render_motion.py`를 실행. 소리는 mp4에만 있고 브라우저 재생에는 없음. 나레이션은 [Supertonic](https://github.com/supertone-inc/supertonic)으로 만든 AI 합성 음성이며, 대본(`demo/video/narration.json`)을 고치면 `python3 scripts/make_narration.py`로 다시 만듦. 배경음악과 효과음은 `scripts/motion_sound.py`가 직접 합성. 일부 움직임은 [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft)(Apache-2.0)의 샷 레시피를 캔버스로 다시 구현 |
| [평가 답변 영상(mp4)](https://newids.github.io/codyssey-b6-1/evaluation/evaluation.mp4) | 모션 그래픽(약 7분 40초, 한국어 나레이션·배경음악·효과음): 평가항목 15개의 질문을 하나씩 보여 주고 실행 결과로 답함. [평가 영상 플레이어](https://newids.github.io/codyssey-b6-1/evaluation/)(`demo/evaluation/index.html`)에서 항목별로 이동할 수 있고, 주소 끝에 `#3-2`처럼 붙여도 됨. mp4는 저장소에 두지 않고, 관련 파일이 바뀐 채 `main`에 푸시하면 GitHub Actions가 다시 녹화함. 직접 만들려면 `python3 scripts/render_motion.py --film evaluation`. 대본(`demo/evaluation/script.json`)을 고치면 `python3 demo/evaluation/build_evaluation.py --voice`로 음성과 시간표를 다시 만들고, 평가항목이나 SQL만 바뀌면 `--voice` 없이 실행. 확인은 `python3 -m unittest discover -s demo/evaluation` |
| [docs/APPENDIX.md](docs/APPENDIX.md) | 부록: 반복되는 CASE 식을 CTE로 없애기, CHECK 제약조건, ORM, N:N 관계 |
