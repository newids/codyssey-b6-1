// Step 6: 핵심 쿼리 15개. 모든 결과 행은 results/에서 읽은 값이다.
const R = D.results;
const col = (table, name) => { const i = table.cols.indexOf(name); return table.rows.map(r => r[i]); };
const QX = 130, QW = 1660 / 15;

/** 쿼리 진행 표시. now(t)는 현재 쿼리 번호 */
function queryStrip(now) {
  for (let n = 1; n <= 15; n++) {
    const x = QX + (n - 1) * QW;
    box(x, 178, QW - 8, 42, { r: 6, ...(n === now ? { fill: C.yellow } : n < now ? { fill: C.pale } : { stroke: C.line, lw: 1.5 }) });
    T(`Q${String(n).padStart(2, '0')}`, x + (QW - 8) / 2, 200, { size: 23, w: 700, align: 'center', c: n <= now ? C.ink : C.pale });
  }
}
const nowAt = (marks, t) => [...marks].reverse().find(m => t >= m[0])?.[1] ?? marks[0][1];
const sql = (time, cmd, out, extra = {}) => ({ at: time, cmd, out, prompt: 'sqlite>', ...extra });

// ---- Q01~Q04: 책장에서 골라내기 ----
const SPINE = ['#F7F9F5', '#A8CDBD', '#F2C6B4', '#AFC1F0', '#F3DD9B'];
const due = Object.fromEntries(R.Q02[0].rows.map(r => [r[2], r[4]]));
const SHELF = [
  { at: 0.9, ids: null },
  { at: 1.0, ids: col(R.Q01[0], 'id'), label: b => `${b.published_year}` },
  { at: 3.7, ids: col(R.Q02[0], 'book_id'), label: b => due[b.id].slice(5) },
  { at: 6.3, ids: col(R.Q03[0], 'title').map(v => String(S.book.find(b => b.title === v).id)), label: b => num(b.price) },
  { at: 8.9, ids: col(R.Q04[0], 'id'), label: () => '데이터' },
].map(s => {
  const all = S.book.map(b => String(b.id)), ids = s.ids || [];
  return { ...s, ids, order: [...ids, ...all.filter(id => !ids.includes(id))] };
});
const shelfScene = {
  name: 'Q01-Q04', step: 6, dur: 11.4,
  captions: [[0, '기본 조회: 2022년 이후 출간된 책을 최신순으로'], [3.7, '기본 조회: 지금 대여 중인 기록을 반납 예정일순으로'], [6.3, '기본 조회: 가장 비싼 책 5권'], [8.9, "기본 조회: 제목에 '데이터'가 들어간 책"]],
  term: [
    sql(0.5, 'SELECT … FROM book WHERE published_year >= 2022 ORDER BY published_year DESC, title;', `${R.Q01[0].rows.length}행`),
    sql(3.5, "SELECT … FROM rental WHERE status = 'RENTED' ORDER BY due_date;", `${R.Q02[0].rows.length}행`),
    sql(6.1, 'SELECT title, author, price FROM book ORDER BY price DESC LIMIT 5;', `${R.Q03[0].rows.length}행, 1위 ${R.Q03[0].rows[0][2]}원`),
    sql(8.7, "SELECT … FROM book WHERE title LIKE '%데이터%';", `${R.Q04[0].rows.length}행`),
  ],
  draw(t) {
    queryStrip(nowAt([[0, 1], [3.6, 2], [6.2, 3], [8.8, 4]], t));
    const k = SHELF.findLastIndex(s => t >= s.at), cur = SHELF[Math.max(k, 0)], prev = SHELF[Math.max(k - 1, 0)];
    const p = k < 0 ? 0 : P(t, cur.at, 0.8, 'io');
    line(130, 838, 1790, 838, { c: C.line, lw: 8 });
    S.book.forEach((b, i) => {
      const id = String(b.id), hi = 270 + (b.price / 35000) * 200, w = 98;
      const slot = mix(prev.order.indexOf(id), cur.order.indexOf(id), p);
      const wasIn = !prev.ids.length || prev.ids.includes(id) ? 1 : 0.22, isIn = !cur.ids.length || cur.ids.includes(id) ? 1 : 0.22;
      const drop = P(t, 0.1 + i * 0.03, 0.5);
      at(136 + slot * 110.4 + w / 2, 832 - mix(-60, 0, drop) * -1, { a: mix(wasIn, isIn, p) * drop }, () => {
        box(-w / 2, -hi, w, hi, { r: 6, fill: SPINE[b.category_id % 5] });
        at(0, -hi + 22, { r: Math.PI / 2 }, () => T(b.title, 0, 0, { size: 27, w: 700 }));
        const hot = cur.ids.includes(id) ? P(t, cur.at + 0.6, 0.4) : 0;
        if (hot) at(0, -hi - 28, { a: hot }, () => T(cur.label(b), 0, 0, { size: 28, w: 800, c: C.yellow, align: 'center' }));
      });
    });
  },
};

// ---- Q05~Q06: 번호가 이름으로 바뀌는 조인 ----
/** 셀이 뒤집히며 id가 값으로 바뀐다 */
function flipCell(from, to, x, y, p, o = {}) {
  const shown = p < 0.5 ? from : to;
  g.save(); g.translate(x, y); g.scale(1, Math.max(0.02, Math.abs(Math.cos(p * Math.PI))));
  T(shown, 0, 0, { size: 30, w: p < 0.5 ? 500 : 700, c: p < 0.5 ? C.blue : C.ink, ...o });
  g.restore();
}
function joinTable({ heads, rows, xs, t, begin, w }) {
  const rh = 63;
  paper(130, 250, w, 62 + rows.length * rh, { r: 14 });
  heads.forEach((h, i) => flipCell(h[0], h[1], 130 + xs[i], 284, P(t, begin, 0.5, 'lin'), { size: 25, w: 700, c: C.muted }));
  rows.forEach((row, j) => {
    const y = 344 + j * rh;
    line(150, y - 31, 110 + w, y - 31, { c: C.rule, lw: 2 });
    row.forEach((c, i) => (Array.isArray(c)
      ? flipCell(c[0], c[1], 130 + xs[i], y, P(t, begin + 0.1 + j * 0.1 + i * 0.12, 0.45, 'lin'))
      : T(c, 130 + xs[i], y, { size: 30, w: 500 })));
  });
}
function joinSide(names, count, t, when) {
  names.forEach((n, i) => {
    const p = P(t, when + i * 0.2), y = 290 + i * 100;
    at(mix(30, 0, p), 0, { a: p }, () => {
      if (i) line(1600, y - 64, 1600, y - 36, { c: C.pale });
      box(1450, y - 36, 300, 72, { r: 10, stroke: C.pale });
      T(n, 1600, y + 1, { size: 31, w: 700, c: C.card, align: 'center' });
    });
  });
  fade(P(t, when + 1.2), () => stat(count, '행', 1450, 745, { size: 150, c: C.yellow, label: '결과' }));
}
const Q5 = R.Q05[0].rows.map(r => {
  const raw = byId(S.rental, Number(r[0]));
  return [r[0], [raw.member_id, r[1]], [raw.book_id, r[2]], r[4]];
});
const Q6 = R.Q06[0].rows.map(r => [[S.book.find(b => b.title === r[1]).category_id, r[0]], r[1], r[2], r[3]]);
const joinTableScene = {
  name: 'Q05-Q06', step: 6, dur: 7.6,
  captions: [[0, '조인: 번호만 있던 대여 기록에 회원 이름과 책 제목을 이어 붙입니다.'], [4.4, "조인: 'IT·컴퓨터' 분류의 책을 분류명과 함께"]],
  term: [sql(0.3, 'SELECT … FROM rental r JOIN member m ON m.id = r.member_id JOIN book b ON b.id = r.book_id …', `${Q5.length}행`),
    sql(4.4, "SELECT … FROM book b JOIN category c ON c.id = b.category_id WHERE c.name = 'IT·컴퓨터';", `${Q6.length}행`)],
  draw(t) {
    queryStrip(t < 4.4 ? 5 : 6);
    const sw = P(t, 4.1, 0.3, 'in'), inn = P(t, 4.4, 0.4);
    if (sw < 1) at(-30 * sw, 0, { a: 1 - sw }, () => {
      joinTable({ heads: [['rental_id', 'rental_id'], ['member_id', '회원'], ['book_id', '도서'], ['due_date', 'due_date']], rows: Q5, xs: [40, 260, 510, 960], t, begin: 1.1, w: 1230 });
      joinSide(['rental', 'member', 'book'], Q5.length, t, 0.8);
    });
    else at(mix(30, 0, inn), 0, { a: inn }, () => {
      joinTable({ heads: [['category_id', '분류'], ['title', '도서'], ['author', '저자'], ['price', '가격']], rows: Q6, xs: [40, 290, 740, 960], t, begin: 5.1, w: 1230 });
      joinSide(['book', 'category'], Q6.length, t, 4.8);
    });
  },
};

// ---- Q07~Q09, Q12, Q14: 회원 12명 ----
const MW = 1660 / 12, mx = id => 130 + (id - 1) * MW;
function memberCard(m, y, { a = 1, dy = 0, fill = C.card, r = 0, s = 1 } = {}) {
  at(mx(m.id) + MW / 2, y + 48 + dy, { a, r, s }, () => {
    paper(-MW / 2 + 5, -48, MW - 10, 96, { r: 10, fill });
    T(m.id, 0, -21, { size: 23, w: 700, c: C.muted, align: 'center' });
    T(m.name, 0, 17, { size: 30, w: 700, align: 'center' });
  });
}
const rentalsOf = id => S.rental.filter(r => r.member_id === id);
const joinMemberScene = {
  name: 'Q07-Q09', step: 6, dur: 10.6,
  captions: [[0, '조인: INNER JOIN은 대여한 적 있는 회원만 남깁니다.'], [3.8, '조인: LEFT JOIN은 대여가 없는 회원도 NULL로 남깁니다.'], [7.1, '집계: 회원별 대여 횟수. 기록이 없으면 0입니다.']],
  term: [sql(0.3, 'SELECT … FROM member m INNER JOIN rental r ON r.member_id = m.id;', `${R.Q07[0].rows.length}행`),
    sql(3.8, 'SELECT … FROM member m LEFT JOIN rental r ON r.member_id = m.id;', `${R.Q08[0].rows.length}행 (11번, 12번은 NULL)`),
    sql(7.1, 'SELECT m.name, COUNT(r.id) FROM member m LEFT JOIN rental r … GROUP BY m.id, m.name;', `${R.Q09[0].rows.length}행`)],
  draw(t) {
    queryStrip(nowAt([[0, 7], [3.8, 8], [7.1, 9]], t));
    const left = P(t, 4.2, 0.5), agg = P(t, 7.4, 0.5);
    S.member.forEach(m => {
      const own = rentalsOf(m.id), inn = P(t, 0.1 + m.id * 0.03);
      const drop = own.length ? 0 : P(t, 2.1, 0.5) * (1 - left);
      memberCard(m, 250, { a: inn * mix(1, 0.4, drop), dy: drop * 14, fill: !own.length && left > 0.5 ? C.yellow : C.card });
      own.forEach((r, j) => {
        const p = P(t, 0.8 + r.id * 0.05, 0.5), x = mx(m.id) + 5;
        at(0, mix(140, 0, p), { a: p }, () => {
          box(x, 360 + j * 66, MW - 10, 58, { r: 8, fill: '#CFE0D8' });
          T(`대여 ${r.id}`, x + (MW - 10) / 2, 390 + j * 66, { size: 26, w: 600, align: 'center' });
        });
      });
      if (!own.length) at(0, 0, { a: left * (1 - agg) }, () => {
        box(mx(m.id) + 5, 360, MW - 10, 58, { r: 8, stroke: C.yellow, dash: [9, 7] });
        T('NULL', mx(m.id) + MW / 2, 390, { size: 26, w: 700, c: C.yellow, align: 'center' });
      });
      const c = P(t, 7.5 + m.id * 0.05, 0.5);
      at(mx(m.id) + MW / 2, mix(660, 640, c), { a: c }, () => T(R.Q09[0].rows.find(r => r[0] === String(m.id))[2], 0, 0,
        { size: 84, w: 800, align: 'center', c: own.length ? C.card : C.yellow }));
    });
    fade(P(t, 2.1) * (1 - agg), () => stat(R.Q07[0].rows.length, '행', 130, 760, { size: 130, label: 'INNER JOIN' }));
    fade(left * (1 - agg), () => {
      stat(R.Q08[0].rows.length, '행', 560, 760, { size: 130, c: C.yellow, label: 'LEFT JOIN' });
      T('대여가 없는 회원 2명만큼 늘어납니다', 910, 786, { size: 34, w: 600, c: C.pale });
    });
    fade(P(t, 8.2), () => T('GROUP BY로 묶고 COUNT로 셉니다', 130, 780, { size: 34, w: 600, c: C.pale }));
  },
};

// ---- Q10~Q11: 집계 ----
function priceBars(t) {
  const max = 125000, bw = 760;
  ['분류', '총 가격', '권수', '평균'].forEach((h, i) => T(h, [130, 1310, 1500, 1790][i], 262, { size: 25, w: 600, c: C.pale, align: i ? 'right' : 'left' }));
  R.Q10[0].rows.forEach((r, j) => {
    const y = 312 + j * 53, books = S.book.filter(b => byId(S.category, b.category_id).name === r[0]);
    const top = j === 0, c = top ? C.yellow : C.card;
    T(r[0], 130, y, { size: 29, w: 700, c });
    let x = 320;
    books.forEach((b, k) => {
      const p = P(t, 0.5 + j * 0.08 + k * 0.2, 0.5), w = (b.price / max) * bw;
      box(x, y - 18, Math.max(0.1, (w - 4) * p), 36, { r: 4, fill: c });
      if (top) fade(P(t, 1.5 + k * 0.15), () => T(num(b.price), x + w / 2, y + 1, { size: 24, w: 700, align: 'center' }));
      x += w;
    });
    fade(P(t, 1 + j * 0.08), () => {
      T(num(r[2]), 1310, y, { size: 29, w: 700, c, align: 'right' });
      T(r[1], 1500, y, { size: 29, w: 700, c, align: 'right' });
      T(num(r[3]), 1790, y, { size: 29, w: 700, c, align: 'right' });
    });
  });
  const f = P(t, 2.7);
  at(mix(640, 620, f), 640, { a: f }, () => {
    T('IT·컴퓨터 평균', 0, 0, { size: 32, w: 600, c: C.pale });
    T('125,000 ÷ 4 = 31,250', 0, 54, { size: 48, w: 800, c: C.yellow });
  });
}
const RATED = S.book.map(b => ({ b, rs: S.review.filter(v => v.book_id === b.id).map(v => v.rating) })).filter(x => x.rs.length);
const KEEP = R.Q11[0].rows.map(r => r[0]);
function wrapTitle(s) { const w = s.replace('세 시의', '세\u00a0시의').split(' '), k = Math.ceil(w.length / 2); return [w.slice(0, k).join(' '), w.slice(k).join(' ')]; }
function ratingGroups(t0) {
  const cw = 1660 / RATED.length;
  RATED.forEach(({ b, rs }, i) => {
    const inn = P(t0, i * 0.04), k = KEEP.indexOf(b.title), kept = k >= 0, cut = P(t0, 1.5, 0.5), mv = P(t0, 2, 0.8, 'io');
    const cx = mix(130 + i * cw + cw / 2, 130 + 1660 * (k + 0.5) / 3, kept ? mv : 0);
    at(cx, kept ? 0 : cut * 50, { a: inn * (kept ? 1 : 1 - cut) }, () => {
      const [l1, l2] = wrapTitle(b.title);
      const s = mix(1, 1.35, mv * kept);
      at(0, 300, { s }, () => { T(l1, 0, -16, { size: 24, w: 700, c: C.card, align: 'center' }); T(l2, 0, 16, { size: 24, w: 700, c: C.card, align: 'center' }); });
      rs.forEach((v, j) => at(mix(0, (j - (rs.length - 1) / 2) * 112, mv * kept), mix(410 + j * 112, 430, mv * kept), {}, () => {
        paper(-48, -48, 96, 96, { r: 12 });
        T(v, 0, 3, { size: 54, w: 800, align: 'center' });
      }));
      if (kept) at(0, mix(660, 630, P(t0, 2.7)), { a: P(t0, 2.7) }, () => {
        T(R.Q11[0].rows[k][2], 0, 0, { size: 130, w: 800, align: 'center', c: k ? C.card : C.yellow });
        T(`${k ? '공동 2위' : '1위'} · 리뷰 ${rs.length}개 평균`, 0, 105, { size: 30, w: 600, align: 'center', c: C.pale });
      });
    });
  });
}
const aggregateScene = {
  name: 'Q10-Q11', step: 6, dur: 9.6,
  captions: [[0, '집계: 분류별 권수, 총 가격, 평균 가격'], [4.9, '집계: 리뷰가 2개 이상인 책만 남겨 평균 평점 순위를 매깁니다.']],
  term: [sql(0.3, 'SELECT c.name, COUNT(b.id), SUM(b.price), ROUND(AVG(b.price)) … GROUP BY c.id, c.name;', `${R.Q10[0].rows.length}행, ${R.Q10[0].rows[0].join(' / ')}`),
    sql(4.9, 'SELECT b.title, COUNT(rv.id), ROUND(AVG(rv.rating), 2) … HAVING COUNT(rv.id) >= 2;', `${R.Q11[0].rows.length}행, 1위 ${R.Q11[0].rows[0][2]}`)],
  draw(t) {
    queryStrip(t < 4.9 ? 10 : 11);
    const out = P(t, 4.6, 0.3, 'in');
    if (out < 1) fade(1 - out, () => priceBars(t)); else ratingGroups(t - 4.9);
  },
};

// ---- Q12~Q14: 서브쿼리, 수정, 삭제 ----
// element-body-moves: 책상을 비스듬히 내려다보며 한 장씩 집어 든다. 그림자는 책상에 남아 높이를 증명한다
const LIFT_EACH = 34 * F, liftAt = i => 1.4 + i * LIFT_EACH;
function liftOf(u) {
  if (u < 0 || u >= LIFT_EACH) return { lift: 0, s: 1 };
  const f = u / F, lift = 1 - (1 - clamp(f / 10)) ** 3 - clamp((f - 24) / 8) ** 3;
  return { lift, s: f >= 31.5 ? 0.99 : 1 + 0.05 * lift };
}
function overdueCards(t0) {
  const cw = 532, ch = 420, cam = space({ cx: 830, cy: ch / 2, sy: 520, rx: 24 - 4 * smooth(t0 / 5.6), d: 2600 });
  R.Q13[0].rows.forEach((r, i) => {
    const p = P(t0, i * 0.1), x = i * 564, m = byId(S.member, Number(r[1])), b = byId(S.book, Number(r[2]));
    const { lift, s } = liftOf(t0 - liftAt(i)), hit = liftAt(i) + 12 * F;
    fade(p, () => {
      softShape(() => cam.panel(x + 8, 8, cw - 16, ch - 8, { r: 18, fill: '#000' }), mix(18, 90, lift), `rgba(4,18,13,${mix(0.3, 0.4, lift)})`, 34 * lift, mix(10, 60, lift));
      softShape(() => cam.panel(x + 4, 4, cw - 8, ch - 4, { r: 16, fill: '#000' }), mix(5, 46, lift), `rgba(4,18,13,${mix(0.5, 0.22, lift)})`, 12 * lift, mix(4, 28, lift));
      const z = 96 * lift, X = v => x + cw / 2 + (v - cw / 2) * s, Y = v => ch / 2 + (v - ch / 2) * s;
      const text = (str, tx, ty, o) => cam.text(str, X(tx), Y(ty), { ...o, size: o.size * s, z });
      cam.panel(X(0), Y(0), cw * s, ch * s, { r: 16, z });
      text(`대여 ${r[0]}`, 36, 55, { size: 28, w: 700, c: C.muted });
      text(m.name, 36, 118, { size: 44, w: 800 });
      text(b.title, 36, 172, { size: 29, w: 500 });
      cam.panel(X(36), Y(214), (cw - 72) * s, 2, { r: 1, z, fill: C.rule });
      text('반납 예정일', 36, 260, { size: 26, w: 500, c: C.muted });
      text(r[3], 496, 260, { size: 30, w: 700, align: 'right' });
      text('상태', 36, 345, { size: 26, w: 500, c: C.muted });
      if (t0 < hit) text(r[4], 496, 345, { size: 32, w: 700, align: 'right' });
      cam.local(X(368), Y(345), z, () => stamp(R.Q13[1].rows[i][4], 0, 0, t0, hit, { size: 40, r: -0.05 }));
    });
  });
  fade(P(t0, 0.5), () => T('기준일 2026-11-28보다 예정일이 이른 대여 3건', 130, 795, { size: 36, w: 600, c: C.pale }));
}
const DEL_AT = 9;
const changeScene = {
  name: 'Q12-Q14', step: 6, dur: DEL_AT + 4.2,
  captions: [[0, '서브쿼리: 대여 기록에 한 번도 나오지 않는 회원을 찾습니다.'], [3.4, '수정: 예정일이 지난 대여를 연체로 바꿉니다.'], [DEL_AT, '삭제: 대여도 리뷰도 없는 휴면 회원을 지웁니다.']],
  term: [sql(0.3, 'SELECT id, name … FROM member WHERE id NOT IN (SELECT member_id FROM rental);', `${R.Q12[0].rows.length}행 (${col(R.Q12[0], 'name').join(', ')})`),
    sql(3.4, "UPDATE rental SET status = 'OVERDUE' WHERE status = 'RENTED' AND due_date < '2026-11-28';", D.affected.Q13[0], { wait: 0.4 }),
    sql(DEL_AT, 'DELETE FROM member WHERE id NOT IN (… rental) AND id NOT IN (… review);', D.affected.Q14[0], { wait: 0.9 })],
  draw(t) {
    queryStrip(nowAt([[0, 12], [3.4, 13], [DEL_AT, 14]], t));
    if (t >= 3.4 && t < DEL_AT) { fade(1 - P(t, DEL_AT - 0.3, 0.3, 'in'), () => overdueCards(t - 3.4)); return; }
    const del = t >= DEL_AT, u = del ? t - DEL_AT : t, pick = P(u, 0.9, 0.6);
    fade(del ? P(u, 0, 0.4) : 1 - P(t, 3.1, 0.3, 'in'), () => {
      S.member.forEach(m => {
        const none = !rentalsOf(m.id).length, gone = del && m.id === Number(R.Q14[0].rows[0][0]) ? P(u, 1.9, 0.9, 'in') : 0;
        memberCard(m, 330, { a: (none ? 1 : mix(1, 0.42, pick)) * (1 - gone), dy: none ? pick * (del && m.id === 11 ? 0 : 40) + gone * 260 : 0,
          r: gone * 0.35, fill: none && pick > 0.4 && !(del && m.id === 11) ? C.yellow : C.card });
      });
      if (!del) at(130, 640, { a: P(u, 1.3) }, () => {
        stat(R.Q12[0].rows.length, '명', 0, 60, { size: 140, c: C.yellow, label: '대여 기록 없음' });
      });
      else {
        fade(P(u, 1.2) * (1 - P(u, 3.6, 0.3)), () => T('한유나는 리뷰가 있어 남깁니다', mx(11) + MW, 285, { size: 30, w: 600, c: C.pale, align: 'right' }));
        const n = u < 2.5 ? S.member.length : Number(R.Q14[1].rows[0][0]);
        stat(n, '명', 130, 700, { size: 160, c: u < 2.5 ? C.card : C.yellow, label: '전체 회원' });
      }
    });
  },
};

// ---- Q15: 인덱스 ----
const SORTED = [...S.rental].sort((a, b) => a.member_id - b.member_id || a.id - b.id);
function rowCells(rows, y, look) {
  const cw = 1660 / 20;
  rows.forEach((r, i) => {
    const { fill = C.card, a = 1, dy = 0 } = look(r, i);
    at(130 + i * cw, y + dy, { a }, () => { box(0, 0, cw - 8, 100, { r: 8, fill }); T(r.member_id, (cw - 8) / 2, 52, { size: 36, w: 700, align: 'center' }); });
  });
}
const indexScene = {
  name: 'Q15', step: 6, dur: 9,
  captions: [[0, '인덱스: member_id = 3을 찾으려고 대여 20행을 모두 훑습니다.'], [4, '인덱스: 정렬된 인덱스가 있으면 해당 행으로 바로 갑니다.']],
  term: [sql(0.3, 'EXPLAIN QUERY PLAN SELECT * FROM rental WHERE member_id = 3;', R.Q15[0].rows[0][3]),
    sql(4, 'CREATE INDEX idx_rental_member_id ON rental (member_id);', D.affected.Q15[0]),
    sql(5.7, 'EXPLAIN QUERY PLAN SELECT * FROM rental WHERE member_id = 3;', R.Q15[1].rows[0][3])],
  draw(t) {
    queryStrip(15);
    const head = clamp((t - 1.1) / 2.4) * 20, seen = Math.floor(head);
    T('인덱스 없음', 130, 280, { size: 34, w: 700, c: C.card });
    rowCells(S.rental, 325, (r, i) => ({ fill: i < head ? (r.member_id === 3 ? C.yellow : '#8FB5A6') : C.card }));
    if (head > 0 && head < 20) box(130 + head * 83 - 45, 313, 90, 124, { r: 12, stroke: C.yellow, lw: 6 });
    fade(P(t, 1), () => { T(`${seen}행 확인`, 1790, 280, { size: 42, w: 800, c: C.card, align: 'right' }); T('SCAN', 130, 480, { size: 34, w: 700, mono: true, c: C.pale }); });
    const b = P(t, 4.2, 0.6);
    fade(b, () => {
      T('인덱스 있음 (member_id 순으로 정렬)', 130, 610, { size: 34, w: 700, c: C.card });
      rowCells(SORTED, 655, (r, i) => {
        const from = S.rental.findIndex(x => x.id === r.id), q = P(t, 4.4 + i * 0.03, 0.8, 'io'), hit = r.member_id === 3 ? P(t, 6.6, 0.3) : 0;
        return { fill: hit > 0.5 ? C.yellow : C.card, dy: mix(-330, 0, q) * (from === i ? 0.2 : 0.2) - hit * 10, a: r.member_id === 3 ? 1 : mix(1, 0.35, P(t, 6.6, 0.3)) };
      });
      const hits = SORTED.filter(r => r.member_id === 3).length;
      fade(P(t, 6.7), () => { T(`${hits}행만 확인`, 1790, 610, { size: 42, w: 800, c: C.yellow, align: 'right' }); T('SEARCH … USING INDEX', 130, 810, { size: 34, w: 700, mono: true, c: C.yellow }); });
    });
  },
};
