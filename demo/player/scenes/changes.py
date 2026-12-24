"""데이터를 바꾸는 쿼리 Q13~Q15(수정·삭제·인덱스)와 FK 차단 장면."""

import sqlite3

from .queries import RENTAL, RENTAL_KEYS, finish, start
from .recorder import Pane, Recorder, fetch, kept, table

Conn = sqlite3.Connection
TODAY = "2026-11-28"
LATE_IDS = (12, 13, 15)
ACTIVITY = ("SELECT id AS _k, id, name, (SELECT COUNT(*) FROM rental WHERE member_id = m.id) AS 대여, "
            "(SELECT COUNT(*) FROM review WHERE member_id = m.id) AS 리뷰 FROM member AS m")
INDEX_NAME = "idx_rental_member_id"
SAMPLE_MEMBER = 3
PLAN_NOISE = ("id", "parent", "notused")  # SQLite 버전에 따라 달라지는 내부 번호


def q13(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q13", 0)
    pane = table(conn, "t", "rental", RENTAL, "r", hi=["due_date", "status"],
                 on=lambda r: r["status"] == "RENTED" and r["due_date"] < TODAY, off=lambda r: True)
    rec.step("WHERE", f"기준일이 지났는데 아직 RENTED인 {kept(pane)}건을 찾습니다.", "바꾸기 전에 같은 조건으로 먼저 조회합니다. 엉뚱한 행을 고치는 실수를 막는 습관입니다.",
             [[pane]], [("t", "예정일이 지난 행")], ["WHERE status = 'RENTED' AND due_date < '2026-11-28'"])
    finish(rec, conn, [r[0] for r in pane["rows"] if r[2] == "on"], "바꿀 대상은 12, 13, 15번입니다.", "16번은 예정일이 기준일과 같은 11월 28일이라 아직 연체가 아닙니다.")

    start(rec, "Q13", 1)
    rec.step("WHERE", "같은 조건을 UPDATE에 그대로 씁니다.", "WHERE를 빠뜨리면 대여 20건이 모두 연체로 바뀝니다.",
             [[pane]], [("t", "바꿀 행"), ("cmd", "조건 확인")], ["WHERE status = 'RENTED' AND due_date < '2026-11-28'"])
    rec.execute(conn)
    rec.step("SET", "3건의 status가 OVERDUE로 바뀌었습니다.", "출력의 3 rows affected가 앞에서 조회한 건수와 같습니다.",
             [[table(conn, "t", "rental", RENTAL, "r", hi=["status"], on=lambda r: r["status"] == "OVERDUE")]],
             [("t", "OVERDUE로 변경"), ("cmd", "3 rows affected")], ["SET status = 'OVERDUE'"])

    start(rec, "Q13", 2)
    finish(rec, conn, [f"r:{i}" for i in LATE_IDS], "다시 조회하면 연체 3건이 나옵니다.", "변경 전 확인, 변경, 변경 후 확인의 3단계로 결과를 검증했습니다.")


def q14(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q14", 0)

    def idle(row: dict) -> bool:
        return row["대여"] == 0 and row["리뷰"] == 0

    pane = table(conn, "t", "member와 활동 건수", ACTIVITY, "m", hi=["대여", "리뷰"], on=idle, off=lambda r: True)
    rec.step("WHERE", "대여도 리뷰도 없는 회원을 찾습니다.", "한유나는 대여는 없지만 리뷰가 1개 있습니다. 두 조건을 AND로 묶어야 오태윤만 남습니다.",
             [[pane]], [("t", "둘 다 0인 회원")], ["WHERE id NOT IN (SELECT member_id FROM rental) AND id NOT IN (SELECT member_id FROM review)"])
    finish(rec, conn, [r[0] for r in pane["rows"] if r[2] == "on"], "삭제 대상은 오태윤 1명입니다.", "지운 데이터는 되돌리기 어려우므로 삭제도 먼저 조회로 확인합니다.")

    start(rec, "Q14", 1)
    rec.step("WHERE", "이 회원을 가리키는 자식 행이 없습니다.", "대여나 리뷰가 남은 회원을 지우려 하면 FK가 막습니다. 자식이 없는 회원만 골라서 오류가 나지 않습니다.",
             [[table(conn, "t", "member와 활동 건수", ACTIVITY, "m", hi=["대여", "리뷰"], red=idle)]], [("t", "지울 행")], ["DELETE FROM member"], "red")
    rec.execute(conn)
    rec.step("DELETE", "1명이 삭제되어 11명이 남았습니다.", "나머지 회원과 대여, 리뷰 기록은 그대로입니다.",
             [[table(conn, "t", "member와 활동 건수", ACTIVITY, "m")]], [("t", "11명"), ("cmd", "1 rows affected")])

    start(rec, "Q14", 2)
    finish(rec, conn, [], "회원 수가 12에서 11로 줄었습니다.", "변경 전과 후의 숫자가 1만큼 차이 나므로 의도한 행만 지워졌습니다.")


def index_pane(conn: Conn, **options) -> Pane:
    source = f"SELECT id AS _k, member_id, id AS 행 FROM rental INDEXED BY {INDEX_NAME} WHERE member_id > 0 ORDER BY member_id, id"
    return table(conn, "i", INDEX_NAME, source, "i", hi=["member_id"], note="member_id 순으로 정렬", w=1, **options)


def q15(rec: Recorder, conn: Conn) -> None:
    rental = RENTAL_KEYS

    def mine(row: dict) -> bool:
        return row["member_id"] == SAMPLE_MEMBER

    start(rec, "Q15", 0)
    rec.step("계획", "3번 회원의 대여를 찾으려면 어떻게 읽을지 물어봅니다.", "EXPLAIN QUERY PLAN은 쿼리를 어떤 방법으로 실행할지 알려 줍니다. SQLite 전용 문법입니다.",
             [[table(conn, "t", "rental", rental, "r", hi=["member_id"])]], [("cmd", "실행 계획 요청")], ["EXPLAIN QUERY PLAN"])
    rec.execute(conn)
    found = len([r for r in fetch(conn, rental) if mine(r)])
    rec.step("SCAN", f"SCAN rental: {found}건을 찾으려고 20행을 모두 읽습니다.", "member_id가 뒤섞여 있어 끝까지 봐야 합니다. 대여가 쌓일수록 읽을 행도 함께 늘어납니다.",
             [[rec.result_pane(hide=PLAN_NOISE, title="실행 계획")], [table(conn, "t", "rental", rental, "r", hi=["member_id"], on=lambda r: True)]],
             [("t", "20행 모두 읽음"), ("res", "SCAN")], ["WHERE member_id = 3"], "warn")

    start(rec, "Q15", 1)
    rec.step("선택", "자주 찾는 FK 컬럼 member_id에 인덱스를 겁니다.", "회원별 조회, JOIN, GROUP BY에 반복해서 쓰입니다. SQLite는 PK와 달리 FK에는 인덱스를 자동으로 만들지 않습니다.",
             [[table(conn, "t", "rental", rental, "r", hi=["member_id"])]], [("t", "반복되는 조회 조건")], ["ON rental (member_id)"])
    rec.execute(conn)
    base = table(conn, "t", "rental", rental, "r", hi=["member_id"], w=1.7)
    rec.step("생성", "member_id 순으로 정렬된 찾아보기가 생겼습니다.", "책 뒤쪽의 찾아보기와 같습니다. 값마다 원래 행의 위치를 함께 적어 둡니다.",
             [[index_pane(conn), base]], [("i", "새 인덱스")], [f"CREATE INDEX {INDEX_NAME}"])

    start(rec, "Q15", 2)
    rec.execute(conn)
    rec.step("SEARCH", f"SEARCH USING INDEX: 3번이 모인 자리로 바로 가서 {found}행만 읽습니다.", "계획이 SCAN에서 SEARCH로 바뀌었습니다. 대신 INSERT와 UPDATE 때 인덱스도 고쳐야 하므로 필요한 곳에만 겁니다.",
             [[rec.result_pane(hide=PLAN_NOISE, title="실행 계획")],
              [index_pane(conn, on=mine, off=lambda r: True),
               table(conn, "t", "rental", rental, "r", hi=["member_id"], w=1.7, on=mine, off=lambda r: True)]],
             [("i", "3번 회원 자리"), ("res", "SEARCH")], ["WHERE member_id = 3"])


def blocked_insert(rec: Recorder, conn: Conn, section: str = "B5", index: int = 1) -> None:
    """없는 회원 999의 대여를 넣으려다 FK에 막히는 장면."""
    start(rec, section, index)
    members = table(conn, "p", "member", "SELECT id AS _k, id, name FROM member", "m", hi=["id"])
    before = len(fetch(conn, "SELECT id FROM rental"))
    rec.step("FK 검사", "999번 회원이 member에 있는지 확인합니다.", "rental.member_id는 member.id를 가리키는 FK입니다. 저장하기 전에 가리킬 대상이 있는지 먼저 봅니다.",
             [[members, table(conn, "t", "rental", RENTAL_KEYS, "r", hi=["member_id"], w=2.6)]], [("cmd", "member_id 999"), ("p", "999번 없음")], ["999"], "red")
    if not rec.execute(conn).error:
        raise RuntimeError("없는 회원 참조가 막히지 않았습니다")
    after = len(fetch(conn, "SELECT id FROM rental"))
    if before != after:
        raise RuntimeError("차단된 INSERT가 행을 남겼습니다")
    rec.step("차단", f"DB가 저장을 거부했습니다. rental은 그대로 {after}행입니다.", "엑셀이라면 그대로 입력됐을 값입니다. 주인 없는 대여 기록이 생기지 않도록 DB가 규칙을 지킵니다.",
             [[members, table(conn, "t", "rental", RENTAL_KEYS, "r", w=2.6)]], [("cmd", "FOREIGN KEY 오류"), ("t", f"{after}행 그대로")], ["999"], "red")


def blocked_delete(rec: Recorder, conn: Conn) -> None:
    """대여와 리뷰가 남은 5번 책을 지우려다 FK에 막히는 장면."""
    start(rec, "B5", 2)

    def child(row: dict) -> bool:
        return row["book_id"] == 5

    panes = [table(conn, "p", "book", "SELECT id AS _k, id, title FROM book WHERE id BETWEEN 1 AND 10", "b", hi=["id"], red=lambda r: r["id"] == 5, note="15권 중 1~10번"),
             table(conn, "t", "rental", "SELECT id AS _k, id, book_id FROM rental", "r", hi=["book_id"], red=child, w=1.5),
             table(conn, "v", "review", "SELECT id AS _k, id, book_id FROM review WHERE book_id = 5", "v", hi=["book_id"], red=child, note="5번 책만", w=.7)]
    rentals, reviews = kept_red(panes[1]), kept_red(panes[2])
    rec.step("FK 검사", f"5번 책을 가리키는 대여 {rentals}건과 리뷰 {reviews}건이 있습니다.", "부모인 책을 지우면 이 기록들이 가리킬 대상을 잃습니다.",
             [panes], [("p", "지우려는 책"), ("t", "가리키는 대여")], ["WHERE id = 5"], "red")
    if not rec.execute(conn).error:
        raise RuntimeError("자식이 있는 책의 삭제가 막히지 않았습니다")
    rec.step("차단", "삭제도 거부됩니다. 5번 책은 그대로 남아 있습니다.", "입력할 때뿐 아니라 삭제할 때도 관계가 깨지지 않도록 지킵니다.",
             [panes], [("cmd", "FOREIGN KEY 오류"), ("p", "그대로 남음")], ["DELETE FROM book"], "red")


def kept_red(pane: Pane) -> int:
    return sum(1 for row in pane["rows"] if row[2] == "red")


