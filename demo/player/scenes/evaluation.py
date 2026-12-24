"""평가항목 순서로 진행하는 시연. 질문은 'B6-1 평가항목.md'의 문장을 그대로 쓴다."""

import tempfile
from pathlib import Path

from . import bonus, changes, queries
from .recorder import CHANGING, ROOT, SECTIONS, SQL_DIR, Recorder, bundle, erd, fetch, groups, table  # isort: skip
from sql_runner import run_files  # noqa: E402  (recorder가 scripts/를 경로에 넣은 뒤에 불러온다)

CRITERIA = ROOT / "B6-1 평가항목.md"
FLAT = """SELECT r.id AS rental_id, m.name, m.email, b.title
FROM rental AS r
INNER JOIN member AS m ON m.id = r.member_id
INNER JOIN book AS b ON b.id = r.book_id
WHERE m.id = 1
ORDER BY r.id;"""
NEW_EMAIL = "minjun.kim@example.com"
ORPHAN = """INSERT INTO rental (member_id, book_id, rented_at, due_date, status)
VALUES (999, 2, '2026-11-28', '2026-12-12', 'RENTED');"""


def questions() -> dict[str, str]:
    """평가항목 원문을 {'1-1': 질문}으로 읽는다."""
    found: dict[str, str] = {}
    item = number = 0
    for line in CRITERIA.read_text(encoding="utf-8").splitlines():
        if line.startswith("**항목"):
            item, number = int(line.strip("* ").split()[1]), 0
        elif line.startswith("- "):
            number += 1
            found[f"{item}-{number}"] = line[2:].strip()
    return found


def tables_and_keys(rec: Recorder) -> None:
    conn = rec.open_db()
    queries.start(rec, "S2")
    pks = [f"{t}.id" for t in ("category", "book", "rental", "review", "member")]
    rec.step("구조", "관리할 대상과 일어난 사건을 테이블 5개로 나눴습니다.", "대상은 분류(category), 도서(book), 회원(member)이고 사건은 대여(rental), 리뷰(review)입니다.",
             [[erd(conn)]], [("erd", "테이블 5개")], ["FROM sqlite_master AS m"])
    rec.step("PK", "모든 테이블에 id라는 PK가 있습니다.", "PK는 테이블 안에서 한 행을 가리키는 번호입니다. 겹치거나 비어 있을 수 없습니다.",
             [[erd(conn, hi=pks)]], [("erd", "PK 5개")], ["p.pk > 0"])
    queries.finish(rec, conn, [], "실제 DB에 물어봐도 5개 테이블 모두 PK가 나옵니다.", "최소 기준인 4개보다 많은 5개입니다. INTEGER PRIMARY KEY라 번호가 자동으로 붙습니다.")


def relations(rec: Recorder) -> None:
    conn = rec.open_db()
    queries.start(rec, "S3")
    links = [f"{t}.{f['from']}" for t in ("book", "rental", "review") for f in fetch(conn, f"PRAGMA foreign_key_list({t})")]
    rec.step("FK", f"FK {len(links)}개가 테이블을 1:N으로 잇습니다.", "FK는 항상 N 쪽에 둡니다. 회원 1명이 여러 번 빌리므로 번호는 rental에 적습니다.",
             [[erd(conn, hi=links)]], [("erd", f"FK {len(links)}개")], ["pragma_foreign_key_list(m.name) AS f"])
    queries.finish(rec, conn, [], "어떤 컬럼이 어느 테이블을 가리키는지 DB에서 확인했습니다.", "이제 없는 값을 넣어 정말 막히는지 봅니다.")
    changes.blocked_insert(rec, conn)
    changes.blocked_delete(rec, conn)


def row_counts(rec: Recorder) -> None:
    conn = rec.open_db()
    queries.start(rec, "S1")
    rec.step("COUNT", "테이블마다 행 수를 셉니다.", "UNION ALL은 다섯 쿼리의 결과를 위아래로 이어 한 표로 만듭니다.",
             [[erd(conn, counts=True, title="테이블별 행 수")]], [("erd", "모두 10행 이상")], ["COUNT(*) AS row_count"])
    queries.finish(rec, conn, [], "가장 적은 category도 10행입니다.", "부모인 category와 member를 먼저 넣고 자식인 rental과 review를 나중에 넣었습니다. 순서가 바뀌면 FK에 막힙니다.")


def query_list(rec: Recorder) -> None:
    sections = [s for key, s in SECTIONS.items() if key.startswith("Q")]
    with tempfile.TemporaryDirectory() as tmp:
        run_files(rec.open_db(), [SQL_DIR / "03_queries.sql"], Path(tmp))
        files = sorted(p.name for p in Path(tmp).glob("Q*.txt"))
    rows = [{"_k": s.section_id, "category": s.category, "id": s.section_id} for s in sections]
    rec.sql("ls results/Q*.txt", name="터미널")
    rec.step("범주", "쿼리 15개를 요구한 범주대로 작성했습니다.", "기본 조회 4, 조인 4, 집계 3, 서브쿼리 1, 수정/삭제 2, 인덱스 1개입니다.",
             [[groups("g", "sql/03_queries.sql", bundle(rows, "category", "category", lambda r: r["id"], "q", lambda m: [("개수", len(m))]), cols=3, note="6개 범주, 15개")]],
             [("g", "범주별 쿼리")])
    rec.command["out"] = "\n".join("  ".join(f"results/{f}" for f in files[i:i + 2]) for i in range(0, len(files), 2))
    rec.result = True
    named = [{**r, "file": f} for r, f in zip(rows, files)]
    rec.step("결과 파일", f"쿼리마다 결과가 텍스트 파일로 저장되어 있습니다. 모두 {len(files)}개입니다.", "run_all.sh가 DB를 새로 만든 뒤 순서대로 실행하고 SQL과 결과를 함께 저장합니다. 각 쿼리의 과정은 위쪽 '쿼리 15개'에서 볼 수 있습니다.",
             [[groups("g", "results/", bundle(named, "category", "category", lambda r: r["file"], "q"), cols=3, note=f"파일 {len(files)}개")]],
             [("g", "쿼리마다 한 파일"), ("cmd", "파일 목록")])


def split_tables(rec: Recorder) -> None:
    conn = rec.open_db()
    rec.sql(FLAT, name="시연용 SQL")
    rec.execute(conn)
    keys = [f"r:{row[0]}" for row in rec.result.rows]
    rec.step("한 표라면", "엑셀 한 장에 적는다면 이메일이 대여마다 반복됩니다.", "김민준이 3번 빌려서 같은 이메일이 3번 나옵니다. 이메일이 바뀌면 3곳을 모두 고쳐야 하고, 하나라도 빠뜨리면 값이 어긋납니다.",
             [[{**rec.result_pane(keys, title="한 장에 모두 적은 표"), "hi": [1, 2]}]], [("res", "같은 값이 3번")], ["m.name, m.email"], "warn")
    member = "SELECT id AS _k, id, name, email FROM member WHERE id <= 5"
    rental = "SELECT id AS _k, id, member_id, book_id, rented_at FROM rental WHERE member_id = 1"

    def one(row: dict) -> bool:
        return row["id"] == 1

    def panes(**options) -> list:
        return [table(conn, "p", "member", member, "m", hi=["email"], on=one, note="12명 중 5명", w=1.2, **options),
                table(conn, "t", "rental", rental, "r", hi=["member_id"], note="1번 회원의 대여")]

    rec.step("나누면", "나눠 저장하면 이메일은 member에 한 번만 있습니다.", "rental은 회원 번호 1만 적어 둡니다. 회원 정보와 대여 기록이 서로 따로 바뀔 수 있습니다.",
             [panes()], [("p", "한 번만 저장"), ("t", "번호로 가리킴")], ["m.id = r.member_id"])
    rec.sql(f"UPDATE member SET email = '{NEW_EMAIL}'\nWHERE id = 1;", name="시연용 SQL")
    rec.execute(conn)
    rec.step("수정", "이메일이 바뀌어도 한 행만 고치면 됩니다.", "대여 기록 3건은 건드리지 않았습니다.",
             [panes()], [("p", "1행만 수정"), ("cmd", "1 rows affected")], [f"SET email = '{NEW_EMAIL}'"])
    rec.sql(FLAT, name="시연용 SQL")
    rec.execute(conn)
    rec.step("다시 합치기", "JOIN으로 합치면 3행 모두 새 이메일입니다.", "저장은 나눠서 하고, 필요할 때 합쳐서 봅니다. 엑셀과 다른 점은 데이터 양이 아니라 관계와 규칙입니다.",
             [[{**rec.result_pane(keys, title="JOIN으로 합친 결과"), "hi": [2]}]], [("res", "모두 새 값")], ["INNER JOIN member AS m ON m.id = r.member_id"])


def one_to_many(rec: Recorder) -> None:
    conn = rec.open_db()
    rec.sql("SELECT id, member_id, book_id, rented_at\nFROM rental\nWHERE member_id = 1;", name="시연용 SQL")
    members = table(conn, "p", "member", "SELECT id AS _k, id, name FROM member", "m", hi=["id"], on=lambda r: r["id"] == 1)
    rec.step("PK", "member의 id 1은 김민준 한 사람입니다.", "PK는 '나는 누구인가'에 답합니다. 1번 회원은 테이블에 한 명뿐입니다.",
             [[members]], [("p", "PK는 유일")], ["member_id = 1"])
    source = "SELECT id AS _k, id, member_id, rented_at FROM rental"
    pane = table(conn, "t", "rental", source, "r", hi=["member_id"], on=lambda r: r["member_id"] == 1, w=2.6)
    rec.step("FK", "rental에서 member_id가 1인 행은 3개입니다.", "FK는 '누구를 가리키는가'에 답합니다. 같은 값이 여러 번 나올 수 있어 회원 1명에 대여 N건이 됩니다.",
             [[members, pane]], [("p", "1명"), ("t", "대여 3건")], ["WHERE member_id = 1"])
    queries.finish(rec, conn, [r[0] for r in pane["rows"] if r[2] == "on"], "김민준이 빌린 1번, 4번, 12번 대여입니다.", "실제 도서관에서 회원 한 명이 여러 번 책을 빌리는 일이 이 관계로 표현됩니다.")
    rec.sql("SELECT id, category_id, title\nFROM book\nWHERE category_id = 3;", name="시연용 SQL")
    books = table(conn, "t", "book", "SELECT id AS _k, id, category_id, title FROM book", "b", hi=["category_id"], on=lambda r: r["category_id"] == 3, w=2.6)
    rec.step("FK", "분류와 도서도 같은 방식입니다.", "3번 분류(IT·컴퓨터) 하나를 책 4권이 가리킵니다.",
             [[table(conn, "p", "category", "SELECT id AS _k, id, name FROM category", "c", hi=["id"], on=lambda r: r["id"] == 3), books]],
             [("p", "분류 1개"), ("t", "책 4권")], ["WHERE category_id = 3"])
    queries.finish(rec, conn, [r[0] for r in books["rows"] if r[2] == "on"], "IT·컴퓨터 분류에 책 4권이 연결되어 있습니다.", "분류명을 책마다 적지 않으므로 이름을 바꿔도 category의 1행만 고치면 됩니다.")


def column_types(rec: Recorder) -> None:
    conn = rec.open_db()
    rec.sql("SELECT name, type, \"notnull\", pk\nFROM pragma_table_info('book');", name="시연용 SQL")
    queries.finish(rec, conn, [], "값을 어떻게 쓸지에 따라 타입을 골랐습니다.", "가격(price)과 출간 연도는 계산하고 비교하므로 INTEGER, 제목과 저자는 글자라서 VARCHAR입니다. ISBN은 계산하지 않는 13자리 코드라 CHAR(13)입니다.")
    rec.sql("SELECT phone, CAST(phone AS INTEGER) AS as_integer\nFROM member\nWHERE id = 1;", name="시연용 SQL")
    queries.finish(rec, conn, [], "전화번호를 숫자로 바꾸면 10만 남습니다.", "앞자리 0과 하이픈이 사라집니다. 숫자처럼 보여도 계산하지 않는 값은 문자열로 저장해야 합니다.")
    rec.sql("SELECT id, due_date, due_date < '2026-11-28' AS is_past\nFROM rental\nWHERE id IN (15, 16, 17);", name="시연용 SQL")
    queries.finish(rec, conn, [], "DATE는 YYYY-MM-DD로 적어 그대로 비교합니다.", "글자 순서가 날짜 순서와 같아서 연체 여부를 바로 판단할 수 있습니다. SQLite는 타입을 엄격히 강제하지 않지만 의도를 드러내려고 표준 이름을 썼습니다.")


def fk_default_off(rec: Recorder) -> None:
    conn = rec.open_db(foreign_keys=False)
    rec.sql("PRAGMA foreign_keys;", name="새로 연 연결")
    if rec.execute(conn).rows != ((0,),):
        raise RuntimeError("이 SQLite는 FK 검사가 기본으로 켜져 있어 장면을 재현할 수 없습니다")
    rec.step("원인", "가장 어려웠던 점은 FK 검사가 기본으로 꺼져 있던 것입니다.", "SQLite는 연결할 때마다 FK 검사가 0(OFF)에서 시작합니다. 스키마에 FK를 적어 두는 것만으로는 부족했습니다.",
             [[rec.result_pane()]], [("res", "0은 OFF")], tone="warn")
    rec.sql(ORPHAN, name="FK OFF 상태")
    rec.execute(conn)
    rental = "SELECT id AS _k, id, member_id, book_id, due_date, status FROM rental"
    rec.step("문제", "없는 회원 999의 대여가 오류 없이 들어갔습니다.", "OK라고 나와서 잘못된 줄 모르고 지나치기 쉽습니다.",
             [[table(conn, "t", "rental", rental, "r", hi=["member_id"], red=lambda r: r["member_id"] == 999)]], [("t", "주인 없는 행"), ("cmd", "오류 없음")], ["999"], "red")
    rec.sql("PRAGMA foreign_key_check;", name="FK OFF 상태")
    rec.execute(conn)
    rec.step("찾기", "foreign_key_check로 잘못된 행을 찾았습니다.", "rental의 21번 행이 member에 없는 값을 가리킨다고 알려 줍니다.",
             [[rec.result_pane(on=lambda row: True, hide=("fkid",))]], [("res", "고아 행 1개")])
    rec.sql("DELETE FROM rental WHERE member_id = 999;", name="FK OFF 상태")
    rec.execute(conn)
    rec.step("정리", "잘못 들어간 1건을 지워 20행으로 되돌립니다.", "FK 검사를 켜도 이미 들어간 잘못된 행은 저절로 사라지지 않습니다. 찾아서 직접 정리해야 합니다.",
             [[table(conn, "t", "rental", rental, "r", hi=["member_id"])]], [("t", "20행"), ("cmd", "1 rows affected")], ["WHERE member_id = 999"])
    rec.sql("PRAGMA foreign_keys = ON;", name="검사 켜기")
    rec.execute(conn)
    rec.command["out"] = "OK"
    rec.step("해결", "연결할 때마다 FK 검사를 켭니다.", "모든 SQL 파일의 첫머리와 실행 스크립트에 이 한 줄을 넣었습니다.",
             [[table(conn, "t", "rental", rental, "r")]], [("cmd", "검사 ON")], ["foreign_keys = ON"])
    changes.blocked_insert(rec, conn)


def trace_evaluation() -> list[dict]:
    asked = questions()
    rec = Recorder()

    def chapter(key: str, title: str, desc: str, *more: str) -> None:
        rec.chapter("e" + key, " · ".join((key, *more)), title, desc, "\n".join(asked[k] for k in (key, *more)))

    chapter("1-1", "테이블 5개와 PK", "스키마를 그림으로 보고, DB에 직접 물어 PK를 확인합니다.")
    tables_and_keys(rec)
    chapter("1-2", "FK 관계와 차단", "FK 5개를 확인하고, 없는 회원 입력과 대여 중인 책 삭제가 막히는지 봅니다.")
    relations(rec)
    chapter("1-3", "샘플 데이터", "테이블마다 10행 이상인지 세어 봅니다.")
    row_counts(rec)
    chapter("1-4", "쿼리 15개와 결과 파일", "범주별 개수와 저장된 결과 파일을 확인합니다.", "1-5")
    query_list(rec)
    chapter("2-1", "테이블을 나눈 이유", "한 장에 적은 표와 나눈 테이블에서 이메일을 바꿔 보며 비교합니다.", "3-1")
    split_tables(rec)
    chapter("2-2", "PK와 FK로 잇는 1:N", "김민준의 대여 3건과 IT·컴퓨터 책 4권으로 관계를 확인합니다.", "3-2")
    one_to_many(rec)
    chapter("2-3", "컬럼 타입", "가격, 전화번호, 날짜를 예로 타입을 고른 이유를 봅니다.")
    column_types(rec)
    chapter("2-4", "인덱스", "인덱스를 만들기 전과 후의 실행 계획을 비교합니다.")
    changes.q15(rec, rec.open_db())
    chapter("3-3", "INNER JOIN과 LEFT JOIN", "JOIN 종류만 바꾼 두 쿼리의 결과가 20행과 22행으로 달라지는 이유를 봅니다.")
    conn = rec.open_db()
    queries.q07(rec, conn)
    queries.q08(rec, conn)
    chapter("3-4", "GROUP BY와 집계", "행이 묶음으로 모이고 숫자 하나로 계산되는 과정을 봅니다.")
    queries.q09(rec, conn)
    queries.q10(rec, conn)
    chapter("4-1", "가장 복잡했던 쿼리: 연체율", "연체를 정의하고, 0과 1로 바꾸고, 묶어서 나누는 순서로 풉니다. Q15까지 실행한 상태에서 시작합니다.")
    bonus.b4(rec, rec.open_db(*CHANGING))
    chapter("4-2", "가장 어려웠던 부분: 꺼져 있던 FK 검사", "잘못된 값이 들어가는 문제를 재현하고, 원인을 찾아 해결합니다.")
    fk_default_off(rec)
    return rec.done()


def trace_queries() -> list[dict]:
    parts = (("qa", "기본 조회", ("Q01", "Q02", "Q03", "Q04"), "조건으로 거르고, 줄을 세우고, 필요한 만큼 자릅니다."),
             ("qb", "조인", ("Q05", "Q06", "Q07", "Q08"), "번호로 이어진 테이블을 합쳐 이름과 제목으로 봅니다."),
             ("qc", "집계", ("Q09", "Q10", "Q11"), "행을 묶어 개수, 합계, 평균을 구합니다."),
             ("qd", "서브쿼리", ("Q12",), "쿼리 안의 쿼리로 목록을 먼저 만듭니다."),
             ("qe", "수정/삭제", ("Q13", "Q14"), "먼저 조회로 확인하고, 바꾸고, 다시 조회합니다."),
             ("qf", "인덱스", ("Q15",), "전체를 훑던 조회가 필요한 행만 읽도록 바뀝니다."))
    scenes = {name.upper(): getattr(module, name) for module in (queries, changes) for name in dir(module) if name[0] == "q" and name[1:].isdigit()}
    rec = Recorder()
    conn = rec.open_db()
    for chapter_id, title, ids, desc in parts:
        rec.chapter(chapter_id, title, f"{title} {len(ids)}개", desc, "\n".join(f"{i} {SECTIONS[i].description}" for i in ids))
        for section_id in ids:
            scenes[section_id](rec, conn)
    return rec.done()


def trace_bonus() -> list[dict]:
    titles = {"B1": ("JOIN과 서브쿼리 비교", "같은 질문을 두 방법으로 풀어 결과와 과정을 비교합니다."),
              "B2": ("월별 대여 추이", "대여가 늘고 있는지 달마다 세어 봅니다."),
              "B3": ("인기 도서 TOP 5", "어떤 책이 가장 많이 대여됐는지 봅니다."),
              "B4": ("회원별 연체율", "연체를 숫자로 바꿔 회원마다 비율을 구합니다."),
              "B5": ("정합성 깨뜨려 보기", "일부러 잘못된 값을 넣고, 원인을 찾아 고칩니다.")}
    rec = Recorder()
    conn = rec.open_db(*CHANGING)
    for section_id, (title, desc) in titles.items():
        rec.chapter(section_id.lower(), section_id, title, desc, SECTIONS[section_id].description)
        getattr(bonus, section_id.lower())(rec, conn)
    return rec.done()
