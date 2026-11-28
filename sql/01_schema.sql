-- =====================================================================
-- 01_schema.sql : 동네 도서관 "도서 대여" 스키마 생성 스크립트
-- DB      : SQLite 3 (표준 SQL 위주로 작성, DB 전용 문법은 주석으로 표시)
-- 실행    : sqlite3 library.db < sql/01_schema.sql
-- 관계(1:N) :
--   category 1 ── N book      (book.category_id   → category.id)
--   member   1 ── N rental    (rental.member_id   → member.id)
--   book     1 ── N rental    (rental.book_id     → book.id)
--   member   1 ── N review    (review.member_id   → member.id)
--   book     1 ── N review    (review.book_id     → book.id)
-- =====================================================================

-- [SQLite 전용] FK 검사는 연결(connection)마다 켜야 한다. 기본값은 OFF.
PRAGMA foreign_keys = ON;

-- 다시 실행할 수 있도록 자식 → 부모 순서로 삭제한다.
DROP TABLE IF EXISTS review;
DROP TABLE IF EXISTS rental;
DROP TABLE IF EXISTS book;
DROP TABLE IF EXISTS member;
DROP TABLE IF EXISTS category;

-- ---------------------------------------------------------------------
-- 1) category : 도서 분류 (부모 테이블)
-- ---------------------------------------------------------------------
CREATE TABLE category (
    id          INTEGER      PRIMARY KEY,          -- [SQLite] INTEGER PRIMARY KEY = 자동 증가(rowid)
    name        VARCHAR(50)  NOT NULL UNIQUE,      -- 분류 이름은 중복 불가
    description VARCHAR(200)
);

-- ---------------------------------------------------------------------
-- 2) member : 도서관 회원 (부모 테이블)
-- ---------------------------------------------------------------------
CREATE TABLE member (
    id        INTEGER      PRIMARY KEY,
    name      VARCHAR(50)  NOT NULL,
    email     VARCHAR(100) NOT NULL UNIQUE,        -- 로그인/연락용, 회원마다 유일
    phone     VARCHAR(20),                         -- 선택 입력(NULL 허용)
    joined_at DATE         NOT NULL                -- 'YYYY-MM-DD'
);

-- ---------------------------------------------------------------------
-- 3) book : 도서 (category의 자식, rental/review의 부모)
-- ---------------------------------------------------------------------
CREATE TABLE book (
    id             INTEGER      PRIMARY KEY,
    category_id    INTEGER      NOT NULL,
    title          VARCHAR(200) NOT NULL,
    author         VARCHAR(100) NOT NULL,
    isbn           CHAR(13)     NOT NULL UNIQUE,   -- 국제 표준 도서 번호(13자리)
    published_year INTEGER      CHECK (published_year BETWEEN 1900 AND 2100),
    price          INTEGER      NOT NULL CHECK (price >= 0),  -- 원 단위 정수
    FOREIGN KEY (category_id) REFERENCES category (id)
);

-- ---------------------------------------------------------------------
-- 4) rental : 대여 기록 (member, book의 자식) — 회원 1명 : 대여 N건, 도서 1권 : 대여 N건
-- ---------------------------------------------------------------------
CREATE TABLE rental (
    id          INTEGER     PRIMARY KEY,
    member_id   INTEGER     NOT NULL,
    book_id     INTEGER     NOT NULL,
    rented_at   DATE        NOT NULL,
    due_date    DATE        NOT NULL,
    returned_at DATE,                              -- 아직 반납 전이면 NULL
    status      VARCHAR(10) NOT NULL DEFAULT 'RENTED'
                CHECK (status IN ('RENTED', 'RETURNED', 'OVERDUE')),
    CHECK (due_date >= rented_at),
    CHECK (returned_at IS NULL OR returned_at >= rented_at),
    FOREIGN KEY (member_id) REFERENCES member (id),
    FOREIGN KEY (book_id)   REFERENCES book (id)
);

-- ---------------------------------------------------------------------
-- 5) review : 도서 리뷰 (member, book의 자식) — 회원은 같은 책에 리뷰 1개만
-- ---------------------------------------------------------------------
CREATE TABLE review (
    id         INTEGER PRIMARY KEY,
    member_id  INTEGER NOT NULL,
    book_id    INTEGER NOT NULL,
    rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    content    TEXT,                               -- 길이 제한 없는 자유 서술
    created_at DATE    NOT NULL,
    UNIQUE (member_id, book_id),
    FOREIGN KEY (member_id) REFERENCES member (id),
    FOREIGN KEY (book_id)   REFERENCES book (id)
);
