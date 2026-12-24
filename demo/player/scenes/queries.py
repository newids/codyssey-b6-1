"""핵심 쿼리 Q01~Q12(조회·조인·집계·서브쿼리) 장면. SQL이 적힌 순서가 아니라 처리되는 순서로 보여 준다."""

import sqlite3

from .recorder import SECTIONS, Recorder, bundle, fetch, groups, keys_of, kept, stats, table

Conn = sqlite3.Connection
BOOK = "SELECT id AS _k, id, title, author, published_year, price FROM book"
RENTAL = "SELECT id AS _k, id, member_id, book_id, due_date, status FROM rental"
RENTAL_KEYS = "SELECT id AS _k, id, member_id, book_id FROM rental"
MEMBER = "SELECT id AS _k, id, name FROM member"
MEMBER_RENTAL = ("SELECT COALESCE(r.id, 'n' || m.id) AS _k, m.id AS member_id, m.name, r.id AS rental_id, r.rented_at "
                 "FROM member AS m {} JOIN rental AS r ON r.member_id = m.id ORDER BY m.id, r.rented_at")


def start(rec: Recorder, section: str, index: int = 0) -> None:
    rec.sql(SECTIONS[section].statements[index], section)


def finish(rec: Recorder, conn: Conn, keys: list[str], cap: str, why: str, op: str = "결과", **options) -> None:
    rec.execute(conn)
    rec.step(op, cap, why, [[rec.result_pane(keys, **options)]], [("res", "실행 결과"), ("cmd", "출력")])


def q01(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q01")
    source = "SELECT id AS _k, id, title, author, published_year FROM book"
    rec.step("FROM", "book 테이블의 도서 15권에서 시작합니다.", "SQL은 SELECT부터 적지만 처리는 FROM부터 합니다. 어디서 읽을지가 먼저 정해집니다.",
             [[table(conn, "t", "book", source, "b")]], [("t", "읽을 테이블")], ["FROM book"])
    pane = table(conn, "t", "book", source, "b", on=lambda r: r["published_year"] >= 2022, off=lambda r: True, hi=["published_year"])
    rec.step("WHERE", f"2022년 이후에 나온 {kept(pane)}권만 남깁니다.", "WHERE는 행마다 조건을 검사합니다. 조건이 거짓인 행은 다음 단계로 넘어가지 않습니다.",
             [[pane]], [("t", "행마다 검사")], ["WHERE published_year >= 2022"])
    pane = table(conn, "t", "남은 행", f"{source} WHERE published_year >= 2022 ORDER BY published_year DESC, title", "b", hi=["published_year"])
    rec.step("ORDER BY", "최신 출간순으로 줄을 세웁니다.", "DESC는 큰 값부터입니다. 출간 연도가 같으면 제목 가나다순으로 정합니다.",
             [[pane]], [("t", "정렬")], ["ORDER BY published_year DESC, title"])
    finish(rec, conn, keys_of(pane), "SELECT에 적은 4개 열이 출력됩니다.", "2025년 책이 맨 위에 있고 아래로 갈수록 오래된 책입니다.")


def q02(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q02")
    pane = table(conn, "t", "rental", RENTAL, "r", on=lambda r: r["status"] == "RENTED", off=lambda r: True, hi=["status"])
    rec.step("WHERE", f"대여 20건 중 아직 반납하지 않은 {kept(pane)}건을 고릅니다.", "status는 RENTED, RETURNED, OVERDUE 중 하나만 들어갈 수 있습니다. CHECK 제약이 다른 값을 막습니다.",
             [[pane]], [("t", "status 검사")], ["FROM rental", "WHERE status = 'RENTED'"])
    pane = table(conn, "t", "남은 행", f"{RENTAL} WHERE status = 'RENTED' ORDER BY due_date", "r", hi=["due_date"])
    rec.step("ORDER BY", "반납 예정일이 빠른 순으로 정렬합니다.", "날짜를 YYYY-MM-DD로 저장해서 글자 순서와 날짜 순서가 같습니다.",
             [[pane]], [("t", "예정일 순")], ["ORDER BY due_date ASC"])
    finish(rec, conn, keys_of(pane), "먼저 돌려받아야 할 대여가 위에 나옵니다.", "회원과 책이 번호로만 보입니다. 이름으로 바꾸려면 JOIN이 필요하고, Q05에서 이어집니다.")


def q03(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q03")
    source = "SELECT id AS _k, title, author, price FROM book"
    rec.step("FROM", "book 테이블의 도서 15권을 읽습니다.", "WHERE가 없으므로 모든 행이 다음 단계로 갑니다.",
             [[table(conn, "t", "book", source, "b")]], [("t", "읽을 테이블")], ["FROM book"])
    ranked = fetch(conn, f"{source} ORDER BY price DESC")
    top = {r["_k"] for r in ranked[:5]}
    rec.step("ORDER BY", "가격이 높은 순으로 정렬합니다.", "자르기 전에 먼저 정렬해야 '가장 비싼' 책이 앞에 모입니다.",
             [[table(conn, "t", "가격순", f"{source} ORDER BY price DESC", "b", hi=["price"])]], [("t", "정렬")], ["ORDER BY price DESC"])
    rec.step("LIMIT", "앞에서 5행만 남깁니다.", "정렬 없이 LIMIT만 쓰면 어떤 5권이 나올지 보장되지 않습니다.",
             [[table(conn, "t", "가격순", f"{source} ORDER BY price DESC", "b", hi=["price"], on=lambda r: r["_k"] in top, off=lambda r: True)]],
             [("t", "앞의 5행")], ["LIMIT 5"])
    finish(rec, conn, [f"b:{r['_k']}" for r in ranked[:5]], "가장 비싼 책은 35,000원짜리 '데이터 모델링 실전'입니다.", "가격은 원 단위라 INTEGER로 저장했습니다. 그래서 크기 비교가 정확합니다.")


def q04(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q04")
    source = "SELECT id AS _k, id, title, author, price FROM book"
    pane = table(conn, "t", "book", source, "b", on=lambda r: "데이터" in r["title"], off=lambda r: True, hi=["title"])
    rec.step("WHERE", f"제목에 '데이터'가 들어간 {kept(pane)}권을 찾습니다.", "%는 아무 글자나 몇 개든 된다는 뜻입니다. 앞뒤에 붙이면 위치와 상관없이 찾습니다.",
             [[pane]], [("t", "제목 검사")], ["LIKE '%데이터%'"])
    pane = table(conn, "t", "남은 행", f"{source} WHERE title LIKE '%데이터%' ORDER BY title", "b", hi=["title"])
    finish(rec, conn, keys_of(pane), "제목 가나다순으로 출력됩니다.", "앞에 %가 있으면 시작 글자를 알 수 없어 인덱스를 쓰지 못합니다. 데이터가 많다면 느려질 수 있습니다.")


def q05(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q05")
    rec.step("JOIN", "대여 기록의 member_id로 회원 이름을 찾습니다.", "rental에는 회원 번호만 있습니다. ON 조건은 이 번호와 member의 id가 같은 행끼리 이으라는 뜻입니다.",
             [[table(conn, "t", "rental", RENTAL_KEYS, "r", hi=["member_id"], w=3), table(conn, "p", "member", MEMBER, "m", hi=["id"])]],
             [("t", "FK member_id"), ("p", "PK id")], ["INNER JOIN member AS m ON m.id = r.member_id"])
    joined = ("SELECT r.id AS _k, r.id, m.name, b.title, r.status FROM rental AS r "
              "JOIN member AS m ON m.id = r.member_id JOIN book AS b ON b.id = r.book_id")
    rec.step("JOIN", "같은 방법으로 book_id를 책 제목으로 잇습니다.", "세 테이블이 이어져 번호 대신 이름과 제목이 보입니다. 대여 1건이 여전히 1행입니다.",
             [[table(conn, "t", "이어 붙인 행", joined, "r", hi=["name", "title"])]], [("t", "이름과 제목")], ["INNER JOIN book AS b ON b.id = r.book_id"])
    pane = table(conn, "t", "이어 붙인 행", joined, "r", hi=["status"], on=lambda r: r["status"] == "RENTED", off=lambda r: True)
    rec.step("WHERE", f"대여 중인 {kept(pane)}건만 남깁니다.", "논리적으로는 JOIN으로 이어 붙인 뒤에 WHERE가 행을 거릅니다.",
             [[pane]], [("t", "status 검사")], ["WHERE r.status = 'RENTED'"])
    pane = table(conn, "t", "남은 행", f"{joined} WHERE r.status = 'RENTED' ORDER BY r.due_date", "r")
    finish(rec, conn, keys_of(pane), "누가 어떤 책을 언제까지 빌렸는지 한눈에 보입니다.", "Q02와 같은 8건입니다. 번호가 이름과 제목으로 바뀐 것이 차이입니다.")


def q06(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q06")
    rec.step("JOIN", "도서의 category_id로 분류 이름을 찾습니다.", "분류명은 category에 한 번만 저장되어 있습니다. book은 번호로 가리키기만 합니다.",
             [[table(conn, "t", "book", "SELECT id AS _k, category_id, title FROM book", "b", hi=["category_id"], w=2.4),
               table(conn, "p", "category", "SELECT id AS _k, id, name FROM category", "c", hi=["id"])]],
             [("t", "FK category_id"), ("p", "PK id")], ["INNER JOIN category AS c ON c.id = b.category_id"])
    joined = "SELECT b.id AS _k, c.name, b.title, b.author, b.price FROM book AS b JOIN category AS c ON c.id = b.category_id"
    pane = table(conn, "t", "이어 붙인 행", joined, "b", hi=["name"], on=lambda r: r["name"] == "IT·컴퓨터", off=lambda r: True)
    rec.step("WHERE", f"분류명이 IT·컴퓨터인 {kept(pane)}권만 남깁니다.", "분류 번호 3을 외울 필요 없이 이름으로 조건을 걸 수 있습니다.",
             [[pane]], [("t", "분류명 검사")], ["WHERE c.name = 'IT·컴퓨터'"])
    pane = table(conn, "t", "남은 행", f"{joined} WHERE c.name = 'IT·컴퓨터' ORDER BY b.price DESC", "b")
    finish(rec, conn, keys_of(pane), "IT·컴퓨터 분류의 책 4권이 가격순으로 나옵니다.", "분류 1개에 책이 여러 권 연결되는 1:N 관계가 그대로 보입니다.")


def join_sources(conn: Conn, waiting: str) -> list:
    absent = {r["id"] for r in fetch(conn, "SELECT id FROM member WHERE id NOT IN (SELECT member_id FROM rental)")}
    return [table(conn, "p", "member", MEMBER, "m", hi=["id"], **{waiting: lambda r: r["id"] in absent}),
            table(conn, "t", "rental", "SELECT id AS _k, id, member_id, rented_at FROM rental", "r", hi=["member_id"], w=2.4)]


def q07(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q07")
    rec.step("JOIN", "회원과 대여를 짝짓습니다. 11번과 12번은 짝이 없습니다.", "INNER JOIN은 양쪽에 모두 있는 짝만 남깁니다. 대여 기록이 없는 한유나와 오태윤은 결과에서 빠집니다.",
             [join_sources(conn, "off")], [("p", "짝 없는 회원 2명"), ("t", "대여 20건")], ["INNER JOIN rental AS r ON r.member_id = m.id"])
    pane = table(conn, "t", "짝지은 행", MEMBER_RENTAL.format("INNER"), "r")
    finish(rec, conn, keys_of(pane), "결과는 20행입니다. 대여한 적 있는 회원만 나옵니다.", "김민준은 3번 빌려서 3행에 나옵니다. 회원 1명에 대여 N건이라는 관계가 보이는 부분입니다.")


def q08(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q08")
    rec.step("JOIN", "이번에는 짝이 없는 회원도 남깁니다.", "LEFT JOIN은 왼쪽 테이블(member)의 행을 모두 지킵니다. 짝이 없으면 오른쪽 열을 NULL로 채웁니다.",
             [join_sources(conn, "on")], [("p", "모두 남김"), ("t", "없으면 NULL")], ["LEFT JOIN rental AS r ON r.member_id = m.id"])
    pane = table(conn, "t", "짝지은 행", MEMBER_RENTAL.format("LEFT"), "r")
    finish(rec, conn, keys_of(pane), "결과는 22행입니다. 마지막 2행의 대여 정보가 NULL입니다.", "Q07보다 늘어난 2행이 한유나와 오태윤입니다. JOIN 종류만 바꿨는데 결과가 달라졌습니다.",
           on=lambda row: row[2] is None)
    counts = {kind: len(fetch(conn, MEMBER_RENTAL.format(kind))) for kind in ("INNER", "LEFT")}
    rec.step("비교", f"INNER {counts['INNER']}행, LEFT {counts['LEFT']}행. 차이는 대여 0건 회원입니다.", "대여한 사람만 볼 때는 INNER, 한 번도 안 빌린 사람까지 세어야 할 때는 LEFT를 씁니다.",
             [[stats("cmp", "행 수 비교", [("INNER JOIN (Q07)", counts["INNER"], ""), ("LEFT JOIN (Q08)", counts["LEFT"], "on"),
                                         ("짝 없는 회원", counts["LEFT"] - counts["INNER"], "on")])],
              [table(conn, "only", "LEFT JOIN에만 있는 행",
                     "SELECT * FROM (" + MEMBER_RENTAL.format("LEFT") + ") WHERE rental_id IS NULL", "r", on=lambda r: True)]],
             [("cmp", "20행과 22행"), ("only", "늘어난 2행")])


def q09(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q09")
    source = MEMBER_RENTAL.format("LEFT")
    rows = fetch(conn, source)
    rec.step("JOIN", "회원 12명과 대여를 LEFT JOIN으로 이어 22행을 만듭니다.", "대여가 없는 회원도 0건으로 세려면 먼저 행이 남아 있어야 합니다.",
             [[table(conn, "t", "이어 붙인 행", source, "r", on=lambda r: r["rental_id"] is None)]], [("t", "NULL 행도 남음")], ["LEFT JOIN rental AS r ON r.member_id = m.id"])

    def chip(row: dict) -> str:
        return "NULL" if row["rental_id"] is None else f"대여 {row['rental_id']}"

    rec.step("GROUP BY", "같은 회원의 행을 한 묶음으로 모읍니다.", "22행이 회원별 12묶음이 됩니다. 이제부터 결과는 묶음마다 1행입니다.",
             [[groups("g", "회원별 묶음", bundle(rows, "member_id", "name", chip, "r"))]], [("g", "회원마다 한 묶음")], ["GROUP BY m.id, m.name"])

    def count(members: list) -> list:
        return [("COUNT(r.id)", sum(m["rental_id"] is not None for m in members)), ("COUNT(*)", len(members))]

    rec.step("COUNT", "묶음마다 NULL이 아닌 rental id를 셉니다.", "COUNT(*)는 행을 세므로 한유나도 1이 됩니다. COUNT(r.id)는 NULL을 세지 않아 정확히 0이 됩니다.",
             [[groups("g", "회원별 묶음", bundle(rows, "member_id", "name", chip, "r", count,
                                            lambda m: "on" if m[0]["rental_id"] is None else ""))]], [("g", "0건은 0으로")], ["COUNT(r.id) AS rental_count"])
    finish(rec, conn, [], "대여가 많은 순으로 12명이 모두 나옵니다.", "대여 횟수가 같으면 회원 번호순입니다. 한유나와 오태윤은 0으로 맨 아래에 있습니다.")


def q10(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q10")
    source = ("SELECT b.id AS _k, c.id AS cid, c.name AS category, b.title, b.price FROM category AS c "
              "JOIN book AS b ON b.category_id = c.id ORDER BY c.id, b.id")
    rows = fetch(conn, source)
    rec.step("JOIN", "도서 15권에 분류 이름을 붙입니다.", "묶는 기준이 될 분류와 계산할 가격이 한 행에 모입니다.",
             [[table(conn, "t", "이어 붙인 행", source.replace("c.id AS cid, ", ""), "b", hi=["category", "price"])]], [("t", "분류와 가격")],
             ["INNER JOIN book AS b ON b.category_id = c.id"])

    def price(row: dict) -> str:
        return f"{row['price']:,}"

    rec.step("GROUP BY", "분류가 같은 책을 한 묶음으로 모읍니다.", "칩 하나가 책 한 권의 가격입니다. 15행이 10묶음으로 줄었습니다.",
             [[groups("g", "분류별 묶음", bundle(rows, "cid", "category", price, "b"))]], [("g", "분류마다 한 묶음")], ["GROUP BY c.id, c.name"])

    def total(members: list) -> list:
        prices = [m["price"] for m in members]
        return [("COUNT", len(prices)), ("SUM", sum(prices)), ("AVG", round(sum(prices) / len(prices)))]

    rec.step("집계", "IT·컴퓨터는 4권, 합계 125,000원, 평균 31,250원입니다.", "COUNT는 개수, SUM은 합계, AVG는 합계를 개수로 나눈 값입니다. 125,000 ÷ 4 = 31,250으로 검산됩니다.",
             [[groups("g", "분류별 묶음", bundle(rows, "cid", "category", price, "b", total, lambda m: "on" if m[0]["category"] == "IT·컴퓨터" else ""))]],
             [("g", "묶음마다 계산")], ["COUNT(b.id)", "SUM(b.price)", "ROUND(AVG(b.price))"])
    finish(rec, conn, [], "묶음 하나가 결과 1행이 됩니다.", "책이 많은 분류부터, 권수가 같으면 총 가격이 높은 분류부터 나옵니다.")


def q11(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q11")
    source = "SELECT rv.id AS _k, b.id AS bid, b.title, rv.rating FROM book AS b JOIN review AS rv ON rv.book_id = b.id ORDER BY b.id, rv.id"
    rows = fetch(conn, source)

    def star(row: dict) -> str:
        return f"{row['rating']}점"

    def average(members: list) -> list:
        ratings = [m["rating"] for m in members]
        return [("COUNT", len(ratings)), ("AVG", round(sum(ratings) / len(ratings), 2))]

    rec.step("GROUP BY", "리뷰 13개를 책별로 묶습니다.", "칩 하나가 리뷰 한 개의 평점입니다. 리뷰가 있는 책은 9권입니다.".replace("9권", f"{len({r['bid'] for r in rows})}권"),
             [[groups("g", "책별 묶음", bundle(rows, "bid", "title", star, "v"), cols=3)]], [("g", "책마다 한 묶음")], ["GROUP BY b.id, b.title"])
    rec.step("HAVING", "리뷰가 2개 이상인 묶음만 남깁니다.", "WHERE는 묶기 전의 행을, HAVING은 묶은 뒤의 묶음을 거릅니다. 리뷰 1개짜리 만점이 1위가 되는 일을 막습니다.",
             [[groups("g", "책별 묶음", bundle(rows, "bid", "title", star, "v", average, lambda m: "on" if len(m) >= 2 else "off"), cols=3)]],
             [("g", "2개 이상만")], ["HAVING COUNT(rv.id) >= 2"])
    finish(rec, conn, [], "'SQL로 생각하기'가 평균 4.67점으로 1위입니다.", "평점 5, 4, 5의 평균입니다. (5 + 4 + 5) ÷ 3 = 4.67로 확인됩니다.")


def q12(rec: Recorder, conn: Conn) -> None:
    start(rec, "Q12")
    borrowed = fetch(conn, "SELECT id AS _k, member_id, 'member_id' AS label FROM rental ORDER BY member_id, id")
    ids = {r["member_id"] for r in borrowed}
    sub = groups("g", "안쪽 쿼리 결과", bundle(borrowed, "label", "label", lambda r: str(r["member_id"]), "r"), cols=1, note=f"{len(borrowed)}개 값")
    rec.step("서브쿼리", "괄호 안의 쿼리가 먼저 '빌린 회원 번호' 목록을 만듭니다.", "rental의 member_id 20개입니다. 같은 회원이 여러 번 나와도 '있는지'만 볼 것이므로 괜찮습니다.",
             [[sub, table(conn, "t", "member", MEMBER, "m")]], [("g", "빌린 회원 번호")], ["(SELECT member_id FROM rental)"])
    pane = table(conn, "t", "member", "SELECT id AS _k, id, name, email, joined_at FROM member", "m", hi=["id"], on=lambda r: r["id"] not in ids, off=lambda r: True, w=2.2)
    rec.step("WHERE", f"목록에 없는 회원 {kept(pane)}명을 찾습니다.", "NOT IN은 목록에 NULL이 섞이면 결과가 0행이 됩니다. member_id는 NOT NULL이라 여기서는 안전합니다.",
             [[sub, pane]], [("t", "목록에 없는 id")], ["WHERE id NOT IN"])
    finish(rec, conn, [r[0] for r in pane["rows"] if r[2] == "on"], "대여 기록이 없는 회원은 한유나와 오태윤입니다.", "Q08에서 NULL로 나왔던 두 사람과 같습니다. 다른 방법으로 같은 답을 확인했습니다.")
