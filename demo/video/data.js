// scripts/collect_motion_data.py가 생성한 파일. 직접 고치지 않는다.
window.DATA = {
 "versions": {
  "sqlite": "3.54.0 2026-04-09 12:25:13 8fa8248e303219400c646a885e36dfc52eae33d83f4412e3f369b2be5373aapl (64-bit)",
  "python": "Python 3.13.5"
 },
 "tableList": [
  "book",
  "category",
  "member",
  "rental",
  "review"
 ],
 "seed": {
  "rows": {
   "category": [
    {
     "id": 1,
     "name": "소설",
     "description": "장편·단편 문학"
    },
    {
     "id": 2,
     "name": "에세이",
     "description": "일상과 생각을 담은 산문"
    },
    {
     "id": 3,
     "name": "IT·컴퓨터",
     "description": "프로그래밍, 데이터, 개발 실무"
    },
    {
     "id": 4,
     "name": "과학",
     "description": "자연과학 교양"
    },
    {
     "id": 5,
     "name": "역사",
     "description": "한국사·세계사"
    },
    {
     "id": 6,
     "name": "경제·경영",
     "description": "재테크와 경영 실무"
    },
    {
     "id": 7,
     "name": "자기계발",
     "description": "습관과 성장"
    },
    {
     "id": 8,
     "name": "인문",
     "description": "철학·사회 교양"
    },
    {
     "id": 9,
     "name": "예술",
     "description": "미술·음악·디자인"
    },
    {
     "id": 10,
     "name": "아동",
     "description": "어린이 그림책과 동화"
    }
   ],
   "member": [
    {
     "id": 1,
     "name": "김민준",
     "email": "minjun@example.com",
     "phone": "010-1111-0001",
     "joined_at": "2025-01-15"
    },
    {
     "id": 2,
     "name": "이서연",
     "email": "seoyeon@example.com",
     "phone": "010-1111-0002",
     "joined_at": "2025-02-03"
    },
    {
     "id": 3,
     "name": "박지호",
     "email": "jiho@example.com",
     "phone": "010-1111-0003",
     "joined_at": "2025-03-21"
    },
    {
     "id": 4,
     "name": "최수아",
     "email": "sua@example.com",
     "phone": "010-1111-0004",
     "joined_at": "2025-04-10"
    },
    {
     "id": 5,
     "name": "정예준",
     "email": "yejun@example.com",
     "phone": "010-1111-0005",
     "joined_at": "2025-05-05"
    },
    {
     "id": 6,
     "name": "강하은",
     "email": "haeun@example.com",
     "phone": "010-1111-0006",
     "joined_at": "2025-06-18"
    },
    {
     "id": 7,
     "name": "조도현",
     "email": "dohyun@example.com",
     "phone": "010-1111-0007",
     "joined_at": "2025-07-22"
    },
    {
     "id": 8,
     "name": "윤지민",
     "email": "jimin@example.com",
     "phone": "010-1111-0008",
     "joined_at": "2025-08-30"
    },
    {
     "id": 9,
     "name": "장서윤",
     "email": "seoyun@example.com",
     "phone": "010-1111-0009",
     "joined_at": "2025-09-14"
    },
    {
     "id": 10,
     "name": "임건우",
     "email": "gunwoo@example.com",
     "phone": "010-1111-0010",
     "joined_at": "2025-10-01"
    },
    {
     "id": 11,
     "name": "한유나",
     "email": "yuna@example.com",
     "phone": "010-1111-0011",
     "joined_at": "2026-10-20"
    },
    {
     "id": 12,
     "name": "오태윤",
     "email": "taeyun@example.com",
     "phone": null,
     "joined_at": "2026-11-01"
    }
   ],
   "book": [
    {
     "id": 1,
     "category_id": 1,
     "title": "새벽 세 시의 도서관",
     "author": "한지우",
     "isbn": "9791100000011",
     "published_year": 2021,
     "price": 14000
    },
    {
     "id": 2,
     "category_id": 1,
     "title": "바다로 가는 기차",
     "author": "오세린",
     "isbn": "9791100000028",
     "published_year": 2019,
     "price": 13500
    },
    {
     "id": 3,
     "category_id": 2,
     "title": "느리게 걷는 연습",
     "author": "김다온",
     "isbn": "9791100000035",
     "published_year": 2022,
     "price": 12000
    },
    {
     "id": 4,
     "category_id": 3,
     "title": "처음 배우는 데이터베이스",
     "author": "박서준",
     "isbn": "9791100000042",
     "published_year": 2023,
     "price": 28000
    },
    {
     "id": 5,
     "category_id": 3,
     "title": "SQL로 생각하기",
     "author": "이도윤",
     "isbn": "9791100000059",
     "published_year": 2024,
     "price": 32000
    },
    {
     "id": 6,
     "category_id": 3,
     "title": "파이썬 데이터 분석 입문",
     "author": "최하린",
     "isbn": "9791100000066",
     "published_year": 2020,
     "price": 30000
    },
    {
     "id": 7,
     "category_id": 4,
     "title": "별을 세는 과학",
     "author": "정우주",
     "isbn": "9791100000073",
     "published_year": 2018,
     "price": 18000
    },
    {
     "id": 8,
     "category_id": 5,
     "title": "지도로 읽는 조선사",
     "author": "윤한결",
     "isbn": "9791100000080",
     "published_year": 2017,
     "price": 22000
    },
    {
     "id": 9,
     "category_id": 6,
     "title": "작은 가게의 숫자 경영",
     "author": "강민호",
     "isbn": "9791100000097",
     "published_year": 2022,
     "price": 17000
    },
    {
     "id": 10,
     "category_id": 7,
     "title": "아침 30분의 기적",
     "author": "서예린",
     "isbn": "9791100000103",
     "published_year": 2021,
     "price": 15000
    },
    {
     "id": 11,
     "category_id": 8,
     "title": "질문하는 인문학",
     "author": "임재현",
     "isbn": "9791100000110",
     "published_year": 2019,
     "price": 16500
    },
    {
     "id": 12,
     "category_id": 9,
     "title": "색으로 보는 미술사",
     "author": "문가을",
     "isbn": "9791100000127",
     "published_year": 2020,
     "price": 25000
    },
    {
     "id": 13,
     "category_id": 10,
     "title": "구름 위의 고양이",
     "author": "조하늘",
     "isbn": "9791100000134",
     "published_year": 2023,
     "price": 11000
    },
    {
     "id": 14,
     "category_id": 3,
     "title": "데이터 모델링 실전",
     "author": "박서준",
     "isbn": "9791100000141",
     "published_year": 2025,
     "price": 35000
    },
    {
     "id": 15,
     "category_id": 1,
     "title": "겨울 정원의 편지",
     "author": "한지우",
     "isbn": "9791100000158",
     "published_year": 2024,
     "price": 14500
    }
   ],
   "rental": [
    {
     "id": 1,
     "member_id": 1,
     "book_id": 4,
     "rented_at": "2026-08-03",
     "due_date": "2026-08-17",
     "returned_at": "2026-08-15",
     "status": "RETURNED"
    },
    {
     "id": 2,
     "member_id": 2,
     "book_id": 1,
     "rented_at": "2026-08-10",
     "due_date": "2026-08-24",
     "returned_at": "2026-08-22",
     "status": "RETURNED"
    },
    {
     "id": 3,
     "member_id": 3,
     "book_id": 5,
     "rented_at": "2026-08-21",
     "due_date": "2026-09-04",
     "returned_at": "2026-09-07",
     "status": "RETURNED"
    },
    {
     "id": 4,
     "member_id": 1,
     "book_id": 5,
     "rented_at": "2026-09-02",
     "due_date": "2026-09-16",
     "returned_at": "2026-09-14",
     "status": "RETURNED"
    },
    {
     "id": 5,
     "member_id": 4,
     "book_id": 7,
     "rented_at": "2026-09-08",
     "due_date": "2026-09-22",
     "returned_at": "2026-09-20",
     "status": "RETURNED"
    },
    {
     "id": 6,
     "member_id": 5,
     "book_id": 4,
     "rented_at": "2026-09-15",
     "due_date": "2026-09-29",
     "returned_at": "2026-10-03",
     "status": "RETURNED"
    },
    {
     "id": 7,
     "member_id": 6,
     "book_id": 10,
     "rented_at": "2026-09-27",
     "due_date": "2026-10-11",
     "returned_at": "2026-10-09",
     "status": "RETURNED"
    },
    {
     "id": 8,
     "member_id": 2,
     "book_id": 6,
     "rented_at": "2026-10-04",
     "due_date": "2026-10-18",
     "returned_at": "2026-10-16",
     "status": "RETURNED"
    },
    {
     "id": 9,
     "member_id": 7,
     "book_id": 1,
     "rented_at": "2026-10-11",
     "due_date": "2026-10-25",
     "returned_at": "2026-10-24",
     "status": "RETURNED"
    },
    {
     "id": 10,
     "member_id": 3,
     "book_id": 14,
     "rented_at": "2026-10-18",
     "due_date": "2026-11-01",
     "returned_at": "2026-11-05",
     "status": "RETURNED"
    },
    {
     "id": 11,
     "member_id": 8,
     "book_id": 9,
     "rented_at": "2026-10-25",
     "due_date": "2026-11-08",
     "returned_at": "2026-11-07",
     "status": "RETURNED"
    },
    {
     "id": 12,
     "member_id": 1,
     "book_id": 14,
     "rented_at": "2026-11-01",
     "due_date": "2026-11-15",
     "returned_at": null,
     "status": "RENTED"
    },
    {
     "id": 13,
     "member_id": 9,
     "book_id": 12,
     "rented_at": "2026-11-03",
     "due_date": "2026-11-17",
     "returned_at": null,
     "status": "RENTED"
    },
    {
     "id": 14,
     "member_id": 5,
     "book_id": 5,
     "rented_at": "2026-11-07",
     "due_date": "2026-11-21",
     "returned_at": "2026-11-20",
     "status": "RETURNED"
    },
    {
     "id": 15,
     "member_id": 2,
     "book_id": 4,
     "rented_at": "2026-11-10",
     "due_date": "2026-11-24",
     "returned_at": null,
     "status": "RENTED"
    },
    {
     "id": 16,
     "member_id": 10,
     "book_id": 8,
     "rented_at": "2026-11-14",
     "due_date": "2026-11-28",
     "returned_at": null,
     "status": "RENTED"
    },
    {
     "id": 17,
     "member_id": 4,
     "book_id": 15,
     "rented_at": "2026-11-18",
     "due_date": "2026-12-02",
     "returned_at": null,
     "status": "RENTED"
    },
    {
     "id": 18,
     "member_id": 6,
     "book_id": 3,
     "rented_at": "2026-11-20",
     "due_date": "2026-12-04",
     "returned_at": null,
     "status": "RENTED"
    },
    {
     "id": 19,
     "member_id": 3,
     "book_id": 13,
     "rented_at": "2026-11-22",
     "due_date": "2026-12-06",
     "returned_at": null,
     "status": "RENTED"
    },
    {
     "id": 20,
     "member_id": 7,
     "book_id": 5,
     "rented_at": "2026-11-25",
     "due_date": "2026-12-09",
     "returned_at": null,
     "status": "RENTED"
    }
   ],
   "review": [
    {
     "id": 1,
     "member_id": 1,
     "book_id": 4,
     "rating": 5,
     "content": "입문자에게 딱 맞는 설명",
     "created_at": "2026-08-16"
    },
    {
     "id": 2,
     "member_id": 2,
     "book_id": 1,
     "rating": 4,
     "content": "새벽 감성이 좋았다",
     "created_at": "2026-08-23"
    },
    {
     "id": 3,
     "member_id": 3,
     "book_id": 5,
     "rating": 5,
     "content": "JOIN이 드디어 이해됐다",
     "created_at": "2026-09-08"
    },
    {
     "id": 4,
     "member_id": 1,
     "book_id": 5,
     "rating": 4,
     "content": "예제가 실무에 가깝다",
     "created_at": "2026-09-15"
    },
    {
     "id": 5,
     "member_id": 4,
     "book_id": 7,
     "rating": 3,
     "content": "후반부는 조금 어렵다",
     "created_at": "2026-09-21"
    },
    {
     "id": 6,
     "member_id": 5,
     "book_id": 4,
     "rating": 4,
     "content": "정규화 파트가 유익하다",
     "created_at": "2026-10-04"
    },
    {
     "id": 7,
     "member_id": 6,
     "book_id": 10,
     "rating": 2,
     "content": "기대보다 평범했다",
     "created_at": "2026-10-10"
    },
    {
     "id": 8,
     "member_id": 2,
     "book_id": 6,
     "rating": 5,
     "content": "데이터 분석 입문서로 최고",
     "created_at": "2026-10-17"
    },
    {
     "id": 9,
     "member_id": 7,
     "book_id": 1,
     "rating": 5,
     "content": "결말이 인상적이다",
     "created_at": "2026-10-25"
    },
    {
     "id": 10,
     "member_id": 3,
     "book_id": 14,
     "rating": 4,
     "content": "ERD 그리는 법이 좋았다",
     "created_at": "2026-11-06"
    },
    {
     "id": 11,
     "member_id": 8,
     "book_id": 9,
     "rating": 3,
     "content": "숫자 공부 동기부여가 된다",
     "created_at": "2026-11-08"
    },
    {
     "id": 12,
     "member_id": 11,
     "book_id": 13,
     "rating": 5,
     "content": "아이와 함께 열람실에서 읽었다",
     "created_at": "2026-11-21"
    },
    {
     "id": 13,
     "member_id": 5,
     "book_id": 5,
     "rating": 5,
     "content": "두 번 읽을 가치가 있다",
     "created_at": "2026-11-21"
    }
   ]
  },
  "columns": {
   "category": [
    {
     "name": "id",
     "type": "INTEGER",
     "pk": true,
     "notNull": false,
     "unique": false
    },
    {
     "name": "name",
     "type": "VARCHAR(50)",
     "pk": false,
     "notNull": true,
     "unique": true
    },
    {
     "name": "description",
     "type": "VARCHAR(200)",
     "pk": false,
     "notNull": false,
     "unique": false
    }
   ],
   "member": [
    {
     "name": "id",
     "type": "INTEGER",
     "pk": true,
     "notNull": false,
     "unique": false
    },
    {
     "name": "name",
     "type": "VARCHAR(50)",
     "pk": false,
     "notNull": true,
     "unique": false
    },
    {
     "name": "email",
     "type": "VARCHAR(100)",
     "pk": false,
     "notNull": true,
     "unique": true
    },
    {
     "name": "phone",
     "type": "VARCHAR(20)",
     "pk": false,
     "notNull": false,
     "unique": false
    },
    {
     "name": "joined_at",
     "type": "DATE",
     "pk": false,
     "notNull": true,
     "unique": false
    }
   ],
   "book": [
    {
     "name": "id",
     "type": "INTEGER",
     "pk": true,
     "notNull": false,
     "unique": false
    },
    {
     "name": "category_id",
     "type": "INTEGER",
     "pk": false,
     "notNull": true,
     "unique": false
    },
    {
     "name": "title",
     "type": "VARCHAR(200)",
     "pk": false,
     "notNull": true,
     "unique": false
    },
    {
     "name": "author",
     "type": "VARCHAR(100)",
     "pk": false,
     "notNull": true,
     "unique": false
    },
    {
     "name": "isbn",
     "type": "CHAR(13)",
     "pk": false,
     "notNull": true,
     "unique": true
    },
    {
     "name": "published_year",
     "type": "INTEGER",
     "pk": false,
     "notNull": false,
     "unique": false
    },
    {
     "name": "price",
     "type": "INTEGER",
     "pk": false,
     "notNull": true,
     "unique": false
    }
   ],
   "rental": [
    {
     "name": "id",
     "type": "INTEGER",
     "pk": true,
     "notNull": false,
     "unique": false
    },
    {
     "name": "member_id",
     "type": "INTEGER",
     "pk": false,
     "notNull": true,
     "unique": false
    },
    {
     "name": "book_id",
     "type": "INTEGER",
     "pk": false,
     "notNull": true,
     "unique": false
    },
    {
     "name": "rented_at",
     "type": "DATE",
     "pk": false,
     "notNull": true,
     "unique": false
    },
    {
     "name": "due_date",
     "type": "DATE",
     "pk": false,
     "notNull": true,
     "unique": false
    },
    {
     "name": "returned_at",
     "type": "DATE",
     "pk": false,
     "notNull": false,
     "unique": false
    },
    {
     "name": "status",
     "type": "VARCHAR(10)",
     "pk": false,
     "notNull": true,
     "unique": false
    }
   ],
   "review": [
    {
     "name": "id",
     "type": "INTEGER",
     "pk": true,
     "notNull": false,
     "unique": false
    },
    {
     "name": "member_id",
     "type": "INTEGER",
     "pk": false,
     "notNull": true,
     "unique": false
    },
    {
     "name": "book_id",
     "type": "INTEGER",
     "pk": false,
     "notNull": true,
     "unique": false
    },
    {
     "name": "rating",
     "type": "INTEGER",
     "pk": false,
     "notNull": true,
     "unique": false
    },
    {
     "name": "content",
     "type": "TEXT",
     "pk": false,
     "notNull": false,
     "unique": false
    },
    {
     "name": "created_at",
     "type": "DATE",
     "pk": false,
     "notNull": true,
     "unique": false
    }
   ]
  },
  "fks": [
   {
    "child": "book",
    "column": "category_id",
    "parent": "category"
   },
   {
    "child": "rental",
    "column": "book_id",
    "parent": "book"
   },
   {
    "child": "rental",
    "column": "member_id",
    "parent": "member"
   },
   {
    "child": "review",
    "column": "book_id",
    "parent": "book"
   },
   {
    "child": "review",
    "column": "member_id",
    "parent": "member"
   }
  ]
 },
 "constraints": {
  "fkOff": "1",
  "fkOn": "Error in 2nd command line argument: FOREIGN KEY constraint failed",
  "unique": "Error in 2nd command line argument: UNIQUE constraint failed: member.email",
  "notNull": "Error in 2nd command line argument: NOT NULL constraint failed: member.name"
 },
 "results": {
  "B1": [
   {
    "cols": [
     "id",
     "name"
    ],
    "rows": [
     [
      "1",
      "김민준"
     ],
     [
      "2",
      "이서연"
     ],
     [
      "3",
      "박지호"
     ],
     [
      "5",
      "정예준"
     ],
     [
      "7",
      "조도현"
     ]
    ]
   },
   {
    "cols": [
     "id",
     "name"
    ],
    "rows": [
     [
      "1",
      "김민준"
     ],
     [
      "2",
      "이서연"
     ],
     [
      "3",
      "박지호"
     ],
     [
      "5",
      "정예준"
     ],
     [
      "7",
      "조도현"
     ]
    ]
   }
  ],
  "B2": [
   {
    "cols": [
     "rental_month",
     "rental_count"
    ],
    "rows": [
     [
      "2026-08",
      "3"
     ],
     [
      "2026-09",
      "4"
     ],
     [
      "2026-10",
      "4"
     ],
     [
      "2026-11",
      "9"
     ]
    ]
   }
  ],
  "B3": [
   {
    "cols": [
     "title",
     "category_name",
     "rental_count"
    ],
    "rows": [
     [
      "SQL로 생각하기",
      "IT·컴퓨터",
      "4"
     ],
     [
      "처음 배우는 데이터베이스",
      "IT·컴퓨터",
      "3"
     ],
     [
      "데이터 모델링 실전",
      "IT·컴퓨터",
      "2"
     ],
     [
      "새벽 세 시의 도서관",
      "소설",
      "2"
     ],
     [
      "겨울 정원의 편지",
      "소설",
      "1"
     ]
    ]
   }
  ],
  "B4": [
   {
    "cols": [
     "name",
     "rental_count",
     "late_count",
     "late_rate_pct"
    ],
    "rows": [
     [
      "장서윤",
      "1",
      "1",
      "100"
     ],
     [
      "박지호",
      "3",
      "2",
      "66.7"
     ],
     [
      "정예준",
      "2",
      "1",
      "50"
     ],
     [
      "김민준",
      "3",
      "1",
      "33.3"
     ],
     [
      "이서연",
      "3",
      "1",
      "33.3"
     ]
    ]
   }
  ],
  "B5": [
   {
    "cols": [
     "foreign_keys"
    ],
    "rows": [
     [
      "1"
     ]
    ]
   },
   {
    "cols": [
     "id",
     "name",
     "title",
     "rented_at",
     "status"
    ],
    "rows": [
     [
      "21",
      "한유나",
      "바다로 가는 기차",
      "2026-11-28",
      "RENTED"
     ]
    ]
   }
  ],
  "Q01": [
   {
    "cols": [
     "id",
     "title",
     "author",
     "published_year"
    ],
    "rows": [
     [
      "14",
      "데이터 모델링 실전",
      "박서준",
      "2025"
     ],
     [
      "5",
      "SQL로 생각하기",
      "이도윤",
      "2024"
     ],
     [
      "15",
      "겨울 정원의 편지",
      "한지우",
      "2024"
     ],
     [
      "13",
      "구름 위의 고양이",
      "조하늘",
      "2023"
     ],
     [
      "4",
      "처음 배우는 데이터베이스",
      "박서준",
      "2023"
     ],
     [
      "3",
      "느리게 걷는 연습",
      "김다온",
      "2022"
     ],
     [
      "9",
      "작은 가게의 숫자 경영",
      "강민호",
      "2022"
     ]
    ]
   }
  ],
  "Q02": [
   {
    "cols": [
     "id",
     "member_id",
     "book_id",
     "rented_at",
     "due_date"
    ],
    "rows": [
     [
      "12",
      "1",
      "14",
      "2026-11-01",
      "2026-11-15"
     ],
     [
      "13",
      "9",
      "12",
      "2026-11-03",
      "2026-11-17"
     ],
     [
      "15",
      "2",
      "4",
      "2026-11-10",
      "2026-11-24"
     ],
     [
      "16",
      "10",
      "8",
      "2026-11-14",
      "2026-11-28"
     ],
     [
      "17",
      "4",
      "15",
      "2026-11-18",
      "2026-12-02"
     ],
     [
      "18",
      "6",
      "3",
      "2026-11-20",
      "2026-12-04"
     ],
     [
      "19",
      "3",
      "13",
      "2026-11-22",
      "2026-12-06"
     ],
     [
      "20",
      "7",
      "5",
      "2026-11-25",
      "2026-12-09"
     ]
    ]
   }
  ],
  "Q03": [
   {
    "cols": [
     "title",
     "author",
     "price"
    ],
    "rows": [
     [
      "데이터 모델링 실전",
      "박서준",
      "35000"
     ],
     [
      "SQL로 생각하기",
      "이도윤",
      "32000"
     ],
     [
      "파이썬 데이터 분석 입문",
      "최하린",
      "30000"
     ],
     [
      "처음 배우는 데이터베이스",
      "박서준",
      "28000"
     ],
     [
      "색으로 보는 미술사",
      "문가을",
      "25000"
     ]
    ]
   }
  ],
  "Q04": [
   {
    "cols": [
     "id",
     "title",
     "author",
     "price"
    ],
    "rows": [
     [
      "14",
      "데이터 모델링 실전",
      "박서준",
      "35000"
     ],
     [
      "4",
      "처음 배우는 데이터베이스",
      "박서준",
      "28000"
     ],
     [
      "6",
      "파이썬 데이터 분석 입문",
      "최하린",
      "30000"
     ]
    ]
   }
  ],
  "Q05": [
   {
    "cols": [
     "rental_id",
     "member_name",
     "book_title",
     "rented_at",
     "due_date"
    ],
    "rows": [
     [
      "12",
      "김민준",
      "데이터 모델링 실전",
      "2026-11-01",
      "2026-11-15"
     ],
     [
      "13",
      "장서윤",
      "색으로 보는 미술사",
      "2026-11-03",
      "2026-11-17"
     ],
     [
      "15",
      "이서연",
      "처음 배우는 데이터베이스",
      "2026-11-10",
      "2026-11-24"
     ],
     [
      "16",
      "임건우",
      "지도로 읽는 조선사",
      "2026-11-14",
      "2026-11-28"
     ],
     [
      "17",
      "최수아",
      "겨울 정원의 편지",
      "2026-11-18",
      "2026-12-02"
     ],
     [
      "18",
      "강하은",
      "느리게 걷는 연습",
      "2026-11-20",
      "2026-12-04"
     ],
     [
      "19",
      "박지호",
      "구름 위의 고양이",
      "2026-11-22",
      "2026-12-06"
     ],
     [
      "20",
      "조도현",
      "SQL로 생각하기",
      "2026-11-25",
      "2026-12-09"
     ]
    ]
   }
  ],
  "Q06": [
   {
    "cols": [
     "category_name",
     "title",
     "author",
     "price"
    ],
    "rows": [
     [
      "IT·컴퓨터",
      "데이터 모델링 실전",
      "박서준",
      "35000"
     ],
     [
      "IT·컴퓨터",
      "SQL로 생각하기",
      "이도윤",
      "32000"
     ],
     [
      "IT·컴퓨터",
      "파이썬 데이터 분석 입문",
      "최하린",
      "30000"
     ],
     [
      "IT·컴퓨터",
      "처음 배우는 데이터베이스",
      "박서준",
      "28000"
     ]
    ]
   }
  ],
  "Q07": [
   {
    "cols": [
     "member_id",
     "name",
     "rental_id",
     "rented_at"
    ],
    "rows": [
     [
      "1",
      "김민준",
      "1",
      "2026-08-03"
     ],
     [
      "1",
      "김민준",
      "4",
      "2026-09-02"
     ],
     [
      "1",
      "김민준",
      "12",
      "2026-11-01"
     ],
     [
      "2",
      "이서연",
      "2",
      "2026-08-10"
     ],
     [
      "2",
      "이서연",
      "8",
      "2026-10-04"
     ],
     [
      "2",
      "이서연",
      "15",
      "2026-11-10"
     ],
     [
      "3",
      "박지호",
      "3",
      "2026-08-21"
     ],
     [
      "3",
      "박지호",
      "10",
      "2026-10-18"
     ],
     [
      "3",
      "박지호",
      "19",
      "2026-11-22"
     ],
     [
      "4",
      "최수아",
      "5",
      "2026-09-08"
     ],
     [
      "4",
      "최수아",
      "17",
      "2026-11-18"
     ],
     [
      "5",
      "정예준",
      "6",
      "2026-09-15"
     ],
     [
      "5",
      "정예준",
      "14",
      "2026-11-07"
     ],
     [
      "6",
      "강하은",
      "7",
      "2026-09-27"
     ],
     [
      "6",
      "강하은",
      "18",
      "2026-11-20"
     ],
     [
      "7",
      "조도현",
      "9",
      "2026-10-11"
     ],
     [
      "7",
      "조도현",
      "20",
      "2026-11-25"
     ],
     [
      "8",
      "윤지민",
      "11",
      "2026-10-25"
     ],
     [
      "9",
      "장서윤",
      "13",
      "2026-11-03"
     ],
     [
      "10",
      "임건우",
      "16",
      "2026-11-14"
     ]
    ]
   }
  ],
  "Q08": [
   {
    "cols": [
     "member_id",
     "name",
     "rental_id",
     "rented_at"
    ],
    "rows": [
     [
      "1",
      "김민준",
      "1",
      "2026-08-03"
     ],
     [
      "1",
      "김민준",
      "4",
      "2026-09-02"
     ],
     [
      "1",
      "김민준",
      "12",
      "2026-11-01"
     ],
     [
      "2",
      "이서연",
      "2",
      "2026-08-10"
     ],
     [
      "2",
      "이서연",
      "8",
      "2026-10-04"
     ],
     [
      "2",
      "이서연",
      "15",
      "2026-11-10"
     ],
     [
      "3",
      "박지호",
      "3",
      "2026-08-21"
     ],
     [
      "3",
      "박지호",
      "10",
      "2026-10-18"
     ],
     [
      "3",
      "박지호",
      "19",
      "2026-11-22"
     ],
     [
      "4",
      "최수아",
      "5",
      "2026-09-08"
     ],
     [
      "4",
      "최수아",
      "17",
      "2026-11-18"
     ],
     [
      "5",
      "정예준",
      "6",
      "2026-09-15"
     ],
     [
      "5",
      "정예준",
      "14",
      "2026-11-07"
     ],
     [
      "6",
      "강하은",
      "7",
      "2026-09-27"
     ],
     [
      "6",
      "강하은",
      "18",
      "2026-11-20"
     ],
     [
      "7",
      "조도현",
      "9",
      "2026-10-11"
     ],
     [
      "7",
      "조도현",
      "20",
      "2026-11-25"
     ],
     [
      "8",
      "윤지민",
      "11",
      "2026-10-25"
     ],
     [
      "9",
      "장서윤",
      "13",
      "2026-11-03"
     ],
     [
      "10",
      "임건우",
      "16",
      "2026-11-14"
     ],
     [
      "11",
      "한유나",
      "NULL",
      "NULL"
     ],
     [
      "12",
      "오태윤",
      "NULL",
      "NULL"
     ]
    ]
   }
  ],
  "Q09": [
   {
    "cols": [
     "member_id",
     "name",
     "rental_count"
    ],
    "rows": [
     [
      "1",
      "김민준",
      "3"
     ],
     [
      "2",
      "이서연",
      "3"
     ],
     [
      "3",
      "박지호",
      "3"
     ],
     [
      "4",
      "최수아",
      "2"
     ],
     [
      "5",
      "정예준",
      "2"
     ],
     [
      "6",
      "강하은",
      "2"
     ],
     [
      "7",
      "조도현",
      "2"
     ],
     [
      "8",
      "윤지민",
      "1"
     ],
     [
      "9",
      "장서윤",
      "1"
     ],
     [
      "10",
      "임건우",
      "1"
     ],
     [
      "11",
      "한유나",
      "0"
     ],
     [
      "12",
      "오태윤",
      "0"
     ]
    ]
   }
  ],
  "Q10": [
   {
    "cols": [
     "category_name",
     "book_count",
     "total_price",
     "avg_price"
    ],
    "rows": [
     [
      "IT·컴퓨터",
      "4",
      "125000",
      "31250"
     ],
     [
      "소설",
      "3",
      "42000",
      "14000"
     ],
     [
      "예술",
      "1",
      "25000",
      "25000"
     ],
     [
      "역사",
      "1",
      "22000",
      "22000"
     ],
     [
      "과학",
      "1",
      "18000",
      "18000"
     ],
     [
      "경제·경영",
      "1",
      "17000",
      "17000"
     ],
     [
      "인문",
      "1",
      "16500",
      "16500"
     ],
     [
      "자기계발",
      "1",
      "15000",
      "15000"
     ],
     [
      "에세이",
      "1",
      "12000",
      "12000"
     ],
     [
      "아동",
      "1",
      "11000",
      "11000"
     ]
    ]
   }
  ],
  "Q11": [
   {
    "cols": [
     "title",
     "review_count",
     "avg_rating"
    ],
    "rows": [
     [
      "SQL로 생각하기",
      "3",
      "4.67"
     ],
     [
      "처음 배우는 데이터베이스",
      "2",
      "4.5"
     ],
     [
      "새벽 세 시의 도서관",
      "2",
      "4.5"
     ]
    ]
   }
  ],
  "Q12": [
   {
    "cols": [
     "id",
     "name",
     "email",
     "joined_at"
    ],
    "rows": [
     [
      "11",
      "한유나",
      "yuna@example.com",
      "2026-10-20"
     ],
     [
      "12",
      "오태윤",
      "taeyun@example.com",
      "2026-11-01"
     ]
    ]
   }
  ],
  "Q13": [
   {
    "cols": [
     "id",
     "member_id",
     "book_id",
     "due_date",
     "status"
    ],
    "rows": [
     [
      "12",
      "1",
      "14",
      "2026-11-15",
      "RENTED"
     ],
     [
      "13",
      "9",
      "12",
      "2026-11-17",
      "RENTED"
     ],
     [
      "15",
      "2",
      "4",
      "2026-11-24",
      "RENTED"
     ]
    ]
   },
   {
    "cols": [
     "id",
     "member_id",
     "book_id",
     "due_date",
     "status"
    ],
    "rows": [
     [
      "12",
      "1",
      "14",
      "2026-11-15",
      "OVERDUE"
     ],
     [
      "13",
      "9",
      "12",
      "2026-11-17",
      "OVERDUE"
     ],
     [
      "15",
      "2",
      "4",
      "2026-11-24",
      "OVERDUE"
     ]
    ]
   }
  ],
  "Q14": [
   {
    "cols": [
     "id",
     "name",
     "email"
    ],
    "rows": [
     [
      "12",
      "오태윤",
      "taeyun@example.com"
     ]
    ]
   },
   {
    "cols": [
     "member_count"
    ],
    "rows": [
     [
      "11"
     ]
    ]
   }
  ],
  "Q15": [
   {
    "cols": [
     "id",
     "parent",
     "notused",
     "detail"
    ],
    "rows": [
     [
      "2",
      "0",
      "216",
      "SCAN rental"
     ]
    ]
   },
   {
    "cols": [
     "id",
     "parent",
     "notused",
     "detail"
    ],
    "rows": [
     [
      "3",
      "0",
      "61",
      "SEARCH rental USING INDEX idx_rental_member_id (member_id=?)"
     ]
    ]
   }
  ],
  "S1": [
   {
    "cols": [
     "table_name",
     "row_count"
    ],
    "rows": [
     [
      "category",
      "10"
     ],
     [
      "member",
      "12"
     ],
     [
      "book",
      "15"
     ],
     [
      "rental",
      "20"
     ],
     [
      "review",
      "13"
     ]
    ]
   }
  ],
  "S2": [
   {
    "cols": [
     "table_name",
     "pk_column",
     "pk_type"
    ],
    "rows": [
     [
      "book",
      "id",
      "INTEGER"
     ],
     [
      "category",
      "id",
      "INTEGER"
     ],
     [
      "member",
      "id",
      "INTEGER"
     ],
     [
      "rental",
      "id",
      "INTEGER"
     ],
     [
      "review",
      "id",
      "INTEGER"
     ]
    ]
   }
  ],
  "S3": [
   {
    "cols": [
     "child_table",
     "child_column",
     "parent_table",
     "parent_column"
    ],
    "rows": [
     [
      "book",
      "category_id",
      "category",
      "id"
     ],
     [
      "rental",
      "book_id",
      "book",
      "id"
     ],
     [
      "rental",
      "member_id",
      "member",
      "id"
     ],
     [
      "review",
      "book_id",
      "book",
      "id"
     ],
     [
      "review",
      "member_id",
      "member",
      "id"
     ]
    ]
   }
  ],
  "S4": [
   {
    "cols": [
     "foreign_keys"
    ],
    "rows": [
     [
      "1"
     ]
    ]
   },
   {
    "cols": [
     "table",
     "rowid",
     "parent",
     "fkid"
    ],
    "rows": []
   }
  ]
 },
 "affected": {
  "Q13": [
   "OK (3 rows affected)"
  ],
  "Q14": [
   "OK (1 rows affected)"
  ],
  "Q15": [
   "OK"
  ],
  "B5": [
   "!! 실행 차단됨 -> IntegrityError: FOREIGN KEY constraint failed",
   "!! 실행 차단됨 -> IntegrityError: FOREIGN KEY constraint failed",
   "OK (1 rows affected)"
  ]
 },
 "saveLog": "완료: 25개 결과 파일 → ./results",
 "files": [
  "ALL_RESULTS.txt",
  "B1.txt",
  "B2.txt",
  "B3.txt",
  "B4.txt",
  "B5.txt",
  "Q01.txt",
  "Q02.txt",
  "Q03.txt",
  "Q04.txt",
  "Q05.txt",
  "Q06.txt",
  "Q07.txt",
  "Q08.txt",
  "Q09.txt",
  "Q10.txt",
  "Q11.txt",
  "Q12.txt",
  "Q13.txt",
  "Q14.txt",
  "Q15.txt",
  "S1.txt",
  "S2.txt",
  "S3.txt",
  "S4.txt"
 ],
 "blockedFiles": [
  "ALL_RESULTS.txt",
  "B5.txt"
 ],
 "tests": [
  "Ran 37 tests in 0.059s",
  "OK"
 ]
};
