"""보너스 B1~B5 장면."""

import sqlite3

from .changes import blocked_delete, blocked_insert
from .queries import finish, start
from .recorder import Recorder, bundle, fetch, groups, keys_of, kept, table

Conn = sqlite3.Connection
IT = "IT·컴퓨터"
LATE = "CASE WHEN r.status = 'OVERDUE' OR r.returned_at > r.due_date THEN 1 ELSE 0 END"


def b1_join(rec: Recorder, conn: Conn) -> None:
    start(rec, "B1", 0)
    source = ("SELECT r.id AS _k, r.id AS 대여, m.id AS member_id, m.name, b.title, c.name AS category FROM member AS m "
              "JOIN rental AS r ON r.member_id = m.id JOIN book AS b ON b.id = r.book_id JOIN category AS c ON c.id = b.category_id")
    pane = table(conn, "t", "네 테이블을 이은 행", source + " ORDER BY m.id, r.id", "r", hi=["category"], on=lambda r: r["category"] == IT, off=lambda r: True)
    rec.step("JOIN", f"네 테이블을 이은 뒤 IT·컴퓨터 대여 {kept(pane)}건을 남깁니다.", "회원, 대여, 도서, 분류를 차례로 이어 붙이고 분류명으로 거릅니다.",
             [[pane]], [("t", "IT 도서 대여")], ["INNER JOIN category AS c ON c.id = b.category_id", "WHERE c.name = 'IT·컴퓨터'"])
    rows = fetch(conn, f"{source} WHERE c.name = '{IT}' ORDER BY m.id, r.id")
    first = {r["member_id"]: r["_k"] for r in reversed(rows)}
    rec.step("DISTINCT", f"여러 번 빌린 회원의 중복을 없애 {len(first)}명만 남깁니다.", "JOIN은 대여 1건마다 1행을 만듭니다. 김민준은 IT 책을 3번 빌려 3행이므로 DISTINCT가 필요합니다.",
             [[table(conn, "t", "남은 행", f"{source} WHERE c.name = '{IT}' ORDER BY m.id, r.id", "r", hi=["member_id"],
                     on=lambda r: first[r["member_id"]] == r["_k"], off=lambda r: True)]], [("t", "회원마다 하나")], ["SELECT DISTINCT m.id, m.name"])
    finish(rec, conn, [f"r:{k}" for k in first.values()][::-1], "IT·컴퓨터 책을 빌린 회원은 5명입니다.", "같은 질문을 이번에는 서브쿼리로 풀어 봅니다.")


def b1_subquery(rec: Recorder, conn: Conn) -> None:
    start(rec, "B1", 1)
    books = table(conn, "b", "IT·컴퓨터 도서", f"SELECT b.id AS _k, b.id, b.title FROM book AS b JOIN category AS c ON c.id = b.category_id WHERE c.name = '{IT}'", "b", hi=["id"], w=1.3)
    rec.step("안쪽", f"가장 안쪽부터 풀어 IT·컴퓨터 도서 번호 {len(books['rows'])}개를 구합니다.", "괄호가 깊은 쿼리부터 읽으면 '무엇의 목록인가'가 차례로 드러납니다.",
             [[books]], [("b", "도서 번호 목록")], ["SELECT b.id FROM book AS b WHERE b.category_id = (SELECT id FROM category WHERE name = 'IT·컴퓨터')"])
    rows = fetch(conn, f"SELECT r.id AS _k, r.member_id, 'member_id' AS label FROM rental AS r JOIN book AS b ON b.id = r.book_id "
                       f"JOIN category AS c ON c.id = b.category_id WHERE c.name = '{IT}' ORDER BY r.member_id, r.id")
    ids = {r["member_id"] for r in rows}
    chosen = groups("g", "빌린 회원 번호", bundle(rows, "label", "label", lambda r: str(r["member_id"]), "r"), cols=1, note=f"{len(rows)}개 값")
    members = table(conn, "t", "member", "SELECT id AS _k, id, name FROM member", "m", hi=["id"], on=lambda r: r["id"] in ids, off=lambda r: True)
    rec.step("바깥쪽", "그 책을 빌린 회원 번호 목록에 있는지만 확인합니다.", "member를 1행씩 보며 있는지 없는지만 따지므로 중복이 생기지 않습니다. DISTINCT가 필요 없습니다.",
             [[books, chosen, members]], [("g", "회원 번호 목록"), ("t", "있는 회원만")], ["WHERE m.id IN"])
    finish(rec, conn, [r[0] for r in members["rows"] if r[2] == "on"], "JOIN 방식과 똑같은 5명입니다.",
           "다른 테이블의 열도 함께 보여 줄 때는 JOIN, 있는지만 확인할 때는 서브쿼리가 읽기 쉽습니다.")


def b1(rec: Recorder, conn: Conn) -> None:
    b1_join(rec, conn)
    b1_subquery(rec, conn)


def b2(rec: Recorder, conn: Conn) -> None:
    start(rec, "B2")
    source = "SELECT id AS _k, id, rented_at, SUBSTR(rented_at, 1, 7) AS month FROM rental ORDER BY rented_at"
    rows = fetch(conn, source)
    rec.step("SUBSTR", "대여일에서 앞 7글자만 떼어 '연-월'을 만듭니다.", "2026-08-03에서 2026-08을 얻습니다. 날짜 형식이 일정해서 가능한 방법입니다.",
             [[table(conn, "t", "rental", source, "r", hi=["month"])]], [("t", "연-월 만들기")], ["SUBSTR(rented_at, 1, 7) AS rental_month"])
    rec.step("GROUP BY", "같은 달의 대여를 한 묶음으로 모읍니다.", "칩 하나가 대여 1건입니다. 11월 묶음이 눈에 띄게 큽니다.",
             [[groups("g", "월별 묶음", bundle(rows, "month", "month", lambda r: f"대여 {r['id']}", "r", lambda m: [("COUNT(*)", len(m))],
                                          lambda m: "on" if m[0]["month"] == "2026-11" else ""))]],
             [("g", "달마다 한 묶음")], ["GROUP BY SUBSTR(rented_at, 1, 7)"])
    finish(rec, conn, [], "대여가 3, 4, 4, 9건으로 늘었습니다.", "11월에 두 배 넘게 늘었습니다. 책을 더 준비해야 할지 판단하는 근거가 됩니다.")


def b3(rec: Recorder, conn: Conn) -> None:
    start(rec, "B3")
    rows = fetch(conn, "SELECT COALESCE(r.id, 'n' || b.id) AS _k, r.id AS rid, b.id AS bid, b.title FROM book AS b "
                       "LEFT JOIN rental AS r ON r.book_id = b.id ORDER BY b.id, r.id")

    def count(members: list) -> list:
        return [("COUNT", sum(m["rid"] is not None for m in members))]

    rec.step("GROUP BY", "책 15권마다 대여 기록을 모아 셉니다.", "LEFT JOIN이라 한 번도 대여되지 않은 책도 묶음으로 남고, 개수는 0입니다.",
             [[groups("g", "책별 묶음", bundle(rows, "bid", "title", lambda r: "NULL" if r["rid"] is None else str(r["rid"]), "r", count,
                                          lambda m: "on" if len(m) >= 3 else ""))]],
             [("g", "책마다 한 묶음")], ["LEFT JOIN rental AS r ON r.book_id = b.id", "GROUP BY b.id, b.title, c.name"])
    finish(rec, conn, [], "'SQL로 생각하기'가 4회로 가장 많이 대여됐습니다.", "정렬한 뒤 5행만 남겼습니다. 상위 3권이 모두 IT·컴퓨터 분류라 이 분야를 더 비치할 근거가 됩니다.")


def b4(rec: Recorder, conn: Conn) -> None:
    start(rec, "B4")
    source = (f"SELECT r.id AS _k, r.id, m.id AS mid, m.name, r.due_date, r.returned_at, r.status, {LATE} AS 연체 "
              "FROM member AS m JOIN rental AS r ON r.member_id = m.id ORDER BY m.id, r.id")
    shown = source.replace("m.id AS mid, ", "")
    rows = fetch(conn, source)
    rec.step("정의", "먼저 무엇이 연체인지 정합니다.", "지금 연체 중이거나(OVERDUE), 반납했지만 예정일보다 늦은 경우입니다. 두 경우를 OR로 묶습니다.",
             [[table(conn, "t", "회원과 대여", shown.replace(f", {LATE} AS 연체", ""), "r", hi=["due_date", "returned_at", "status"])]], [("t", "판단에 쓸 열")],
             ["r.status = 'OVERDUE' OR r.returned_at > r.due_date"])
    late = table(conn, "t", "회원과 대여", shown, "r", hi=["연체"], on=lambda r: r["연체"] == 1)
    rec.step("CASE", f"행마다 연체면 1, 아니면 0을 붙입니다. 연체는 {kept(late)}건입니다.", "조건을 숫자로 바꾸면 더하기만 해도 연체 건수가 나옵니다.",
             [[late]], [("t", "1 또는 0")], ["SUM(CASE WHEN r.status = 'OVERDUE' OR r.returned_at > r.due_date THEN 1 ELSE 0 END) AS late_count"])

    def rate(members: list) -> list:
        count = sum(m["연체"] for m in members)
        return [("COUNT", len(members)), ("SUM", count), ("연체율", f"{round(100 * count / len(members), 1):g}%")]

    def flag(row: dict) -> str:
        return str(row["연체"])

    rec.step("GROUP BY", "회원별로 묶어 1의 합을 대여 건수로 나눕니다.", "박지호는 1, 1, 0이라 2 ÷ 3 = 66.7%입니다. 100.0을 곱해야 정수 나눗셈으로 소수점이 버려지지 않습니다.",
             [[groups("g", "회원별 묶음", bundle(rows, "mid", "name", flag, "r", rate, lambda m: "on" if m[0]["name"] == "박지호" else ""), cols=4)]],
             [("g", "회원마다 계산")], ["GROUP BY m.id, m.name", "ROUND(100.0 *"])
    rec.step("HAVING", "연체가 1건 이상인 회원만 남깁니다.", "SUM은 묶은 뒤에야 알 수 있는 값이라 WHERE가 아니라 HAVING에서 거릅니다.",
             [[groups("g", "회원별 묶음", bundle(rows, "mid", "name", flag, "r", rate, lambda m: "on" if any(x["연체"] for x in m) else "off"), cols=4)]],
             [("g", "1건 이상만")], ["HAVING SUM("])
    finish(rec, conn, [], "연체율이 높은 순으로 5명이 나옵니다.", "장서윤은 1건 중 1건이라 100%입니다. 비율만 보지 말고 대여 건수도 함께 봐야 합니다.")


def b5(rec: Recorder, conn: Conn) -> None:
    start(rec, "B5", 0)
    finish(rec, conn, [], "FK 검사가 켜져 있습니다. 1이 ON입니다.", "SQLite는 기본값이 꺼짐(0)이라 연결할 때마다 PRAGMA로 켜야 합니다.", op="확인")
    blocked_insert(rec, conn)
    blocked_delete(rec, conn)
    start(rec, "B5", 3)
    rec.step("FK 검사", "실제로 있는 11번 한유나로 고쳐 다시 넣습니다.", "바꾼 것은 회원 번호뿐입니다. 이번에는 가리킬 대상이 있습니다.",
             [[table(conn, "p", "member", "SELECT id AS _k, id, name FROM member", "m", hi=["id"], on=lambda r: r["id"] == 11)]],
             [("cmd", "member_id 11"), ("p", "11번 있음")], ["(11, 2,"])
    rec.execute(conn)
    pane = table(conn, "t", "rental", "SELECT id AS _k, id, member_id, book_id, due_date, status FROM rental", "r", on=lambda r: r["member_id"] == 11)
    rec.step("저장", "21번 대여로 저장됐습니다.", "id를 적지 않으면 SQLite가 다음 번호를 자동으로 붙입니다.",
             [[pane]], [("t", "새 행"), ("cmd", "1 rows affected")])
    start(rec, "B5", 4)
    finish(rec, conn, keys_of(pane)[-1:], "JOIN으로 확인하니 회원과 도서가 제대로 연결됩니다.", "FK를 지킨 데이터는 언제든 JOIN으로 이름과 제목을 찾을 수 있습니다.")
