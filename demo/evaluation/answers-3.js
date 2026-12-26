// 항목 3: 개념 이해
const kim = byId(S.member, 1), kimRentals = S.rental.filter(r => r.member_id === kim.id);
const NEW_MAIL = 'new@example.com';

/** 3-1 엑셀과 DB: 같은 수정을 왼쪽은 세 번, 오른쪽은 한 번 한다 (before-after 대비) */
function mailCell(x, y, max, t, when) {
  const done = t > when + 0.25;
  flip(kim.email, NEW_MAIL, x, y, clamp((t - when) / 0.5), { size: 27, w: done ? 800 : 500, c: done ? C.blue : C.ink });
}
function sheetSide(t, b) {
  T('엑셀 한 장', X0, 214, { size: 40, w: 800, c: C.card });
  paper(X0, 250, 800, 330, { r: 8 });
  const xs = [30, 160, 500];
  ['회원', '이메일', '도서'].forEach((s, i) => T(s, X0 + xs[i], 286, { size: 26, w: 700, c: C.muted }));
  kimRentals.forEach((r, j) => rise(t, b[0] + 0.4 + j * 0.5, () => {
    const y = 356 + j * 84, forgot = j === 2 && t > b[1] + 3;
    line(X0 + 16, y - 42, X0 + 784, y - 42, { c: C.rule, lw: 2 });
    box(X0 + 146, y - 30, 330, 60, { r: 8, fill: forgot ? '#FFD9D2' : HOT, ...(forgot ? { stroke: C.red, lw: 4 } : {}) });
    T(kim.name, X0 + xs[0], y, { size: 29, w: 700 });
    mailCell(X0 + xs[1], y, 260, t, j < 2 ? b[1] + 0.8 + j * 0.9 : 9999);
    L(byId(S.book, r.book_id).title, X0 + xs[2], y, 282, { size: 28 });
  }));
  rise(t, b[1] + 3.1, () => { tag('하나를 빠뜨리면 어긋남', X0 + 146, 634, { size: 30, fill: C.red, c: '#FFFFFF' }); });
}
function tableSide(t, b) {
  T('DB', 990, 214, { size: 40, w: 800, c: C.yellow });
  paper(990, 250, 800, 132, { r: 12 });
  T('member', 1020, 286, { size: 27, w: 700, mono: true, c: C.muted });
  T(kim.id, 1020, 342, { size: 30, w: 800, c: C.red }); T(kim.name, 1080, 342, { size: 30, w: 700 });
  box(1206, 314, 292, 56, { r: 8, fill: HOT });
  mailCell(1220, 342, 280, t, b[2] + 3);
  fade(P(t, b[2] + 3.6), () => T('한 곳만 수정', 1766, 342, { size: 28, w: 800, c: C.blue, align: 'right' }));
  paper(990, 424, 800, 246, { r: 12 });
  T('rental', 1020, 458, { size: 27, w: 700, mono: true, c: C.muted });
  T('member_id', 1200, 458, { size: 25, w: 600, mono: true, c: C.muted }); T('book_id', 1420, 458, { size: 25, w: 600, mono: true, c: C.muted });
  kimRentals.forEach((r, j) => {
    const y = 510 + j * 56, p = P(t, b[2] + 1 + j * 0.25);
    T(`대여 ${r.id}`, 1020, y, { size: 28, w: 600 }); T(r.member_id, 1200, y, { size: 30, w: 800, c: C.red }); T(r.book_id, 1420, y, { size: 30, w: 600 });
    if (p > 0) at(0, 0, { a: p }, () => box(1184, y - 24, 60, 48, { r: 8, stroke: C.red, lw: 3 }));
  });
  line(1214, 486, 1032, 366, { p: P(t, b[2] + 1.8, 0.6), c: C.red, lw: 4, dash: [12, 8] });
}
function answerExcel(t, b) {
  const right = P(t, b[2], 0.6);
  at(0, 0, { a: P(t, b[0] - 0.2) * mix(1, 0.62, right) }, () => sheetSide(t, b));
  at(mix(60, 0, right), 0, { a: right }, () => tableSide(t, b));
  [['없는 회원 999', 'FOREIGN KEY', 0.3], ['이미 있는 이메일', 'UNIQUE', 1.6]].forEach(([what, rule, d], i) => rise(t, b[3] + d, () => {
    const x = X0 + i * 560;
    box(x, 728, 540, 130, { r: 14, fill: C.bgDeep });
    T(what, x + 32, 770, { size: 32, w: 700, c: C.card }); T(rule, x + 32, 818, { size: 27, w: 600, mono: true, c: C.redSoft });
    stamp('거부', x + 450, 793, t, b[3] + d + 0.5, { size: 38 });
  }));
  rise(t, b[3] + 4, () => {
    box(X0 + 1120, 728, 540, 130, { r: 14, fill: C.bgDeep });
    T('나눈 정보는 다시', X0 + 1152, 770, { size: 32, w: 700, c: C.card }); T('member JOIN rental', X0 + 1152, 818, { size: 27, w: 600, mono: true, c: C.yellow });
    check(X0 + 1580, 790, 44, P(t, b[3] + 4.5, 0.5), C.yellow, 9);
  });
}

/** 3-2 PK와 FK: 비스듬히 스치던 카메라가 정면으로 선다 (graze-face-tour) */
const KEY_ROWS = S.rental.filter(r => r.member_id === 1 || r.member_id === 2 || r.id === 3).sort((a, c) => a.id - c.id);
function keyTables(cam, t, b) {
  const RH = 72, my = i => 170 + i * RH, ry = i => 170 + i * RH, pk = P(t, b[0] + 0.6, 0.5), fk = P(t, b[1] + 0.6, 0.5), tie = P(t, b[2] + 0.4, 0.5);
  cam.panel(0, 0, 640, 560, { r: 18 }); cam.panel(920, 0, 780, 640, { r: 18 });
  cam.text('member', 34, 50, { size: 42, w: 800 }); cam.text('rental', 954, 50, { size: 42, w: 800 });
  fade(pk, () => cam.panel(22, 84, 110, 452, { r: 10, fill: '#FFDAD3' }));
  fade(fk, () => cam.panel(1090, 84, 220, 532, { r: 10, fill: '#D6DEFA' }));
  [['id', 50], ['name', 170], ['email', 320]].forEach(([s, x]) => cam.text(s, x, 116, { size: 27, w: 700, mono: true, c: C.muted }));
  [['id', 954], ['member_id', 1110], ['book_id', 1350], ['rented_at', 1506]].forEach(([s, x]) => cam.text(s, x, 116, { size: 27, w: 700, mono: true, c: C.muted }));
  S.member.slice(0, 5).forEach((m, i) => {
    if (i === 0) fade(tie, () => cam.panel(14, my(0) - 34, 612, 66, { r: 10, fill: C.yellow }));
    cam.text(m.id, 60, my(i), { size: 34, w: 800, c: C.red }); cam.text(m.name, 170, my(i), { size: 33, w: 700 }); cam.text(m.email, 320, my(i), { size: 25 });
  });
  const mine = KEY_ROWS.map((r, i) => ({ r, i })).filter(v => v.r.member_id === 1);
  KEY_ROWS.forEach((r, i) => {
    if (r.member_id === 1) fade(tie, () => cam.panel(934, ry(i) - 33, 752, 64, { r: 10, fill: C.yellow }));
    cam.text(r.id, 960, ry(i), { size: 32, w: 600 }); cam.text(r.member_id, 1190, ry(i), { size: 34, w: 800, c: C.blue });
    cam.text(r.book_id, 1390, ry(i), { size: 32 }); cam.text(r.rented_at.slice(5), 1520, ry(i), { size: 30 });
  });
  mine.forEach(({ i }, k) => {
    const p = P(t, b[2] + 0.9 + k * 0.5, 0.6), x = 934 - 154 * clamp(p * 2);
    if (p <= 0) return;
    cam.panel(x, ry(i) - 3, 934 - x, 6, { r: 2, fill: C.yellow });
    if (p > 0.5) { cam.panel(777, my(0) - 3, 6, Math.max(6, ry(i) - my(0) + 6), { r: 2, fill: C.yellow }); cam.panel(mix(780, 626, p * 2 - 1), my(0) - 3, 154 * (p * 2 - 1), 6, { r: 2, fill: C.yellow }); }
  });
}
function answerKeys(t, b) {
  const f = EASE.io(clamp((t - b[1] - 1.5) / 3.6)), down = P(t, b[3] - 0.2, 0.8, 'io');
  const cam = space({ cx: mix(420, 850, f), cy: mix(250, 320, f), sx: 960, sy: mix(mix(530, 480, f), 425, down), rx: mix(30, 0, f), ry: mix(24, 0, f), rz: mix(-6, 0, f), scale: mix(1.12, mix(0.88, 0.7, down), f), d: 2000 });
  g.save(); g.beginPath(); g.rect(0, 150, W, FOOT - 150); g.clip();
  fade(P(t, b[0] - 0.4), () => keyTables(cam, t, b));
  g.restore();
  const label = (s, note, x, when, fill, c) => at(x, 0, { a: P(t, when) * (1 - down) }, () => { const w = tag(s, 0, 850, { size: 36, fill, c }); box(w + 8, 821, widthOf(note, { size: 34, w: 700 }) + 40, 58, { r: 6, fill: C.bgDeep }); T(note, w + 28, 851, { size: 34, w: 700, c: C.card }); });
  label('PK', '나는 누구인가', X0, b[0] + 0.6, C.red, '#FFFFFF');
  label('FK', '누구를 가리키는가', 1040, b[1] + 0.6, C.blue, '#FFFFFF');
  rise(t, b[3] + 0.6, () => {
    paper(X0, 700, 790, 160, { r: 14, fill: '#FBE9E5' });
    T('회원 쪽에 두면', X0 + 32, 742, { size: 29, w: 700, c: C.muted });
    T(`rental_ids = "${kimRentals.map(r => r.id).join(', ')}"`, X0 + 32, 806, { size: 34, w: 700, mono: true });
    cross(X0 + 720, 780, 30, P(t, b[3] + 1.5, 0.5), C.red, 10);
  });
  rise(t, b[3] + 2, () => {
    paper(1000, 700, 790, 160, { r: 14 });
    T('대여 쪽에 두면', 1032, 742, { size: 29, w: 700, c: C.muted });
    T('member_id = 1', 1032, 806, { size: 34, w: 700, mono: true });
    T('한 칸에 값 하나', 1360, 806, { size: 32, w: 700, c: C.blue });
    check(1725, 776, 50, P(t, b[3] + 2.6, 0.5), C.blue, 10);
  });
}

/** 3-3 INNER와 LEFT: 결과 표 두 장을 나란히 놓고 다른 줄만 들어 올린다. 행 수는 구르는 숫자로 센다 */
const TAIL = R.Q08[0].rows.filter(r => Number(r[0]) >= 8), SAME = R.Q08[0].rows.length - TAIL.length;
function joinSheet(x, title, query, rows, total, t, when, hot) {
  const xs = [36, 170, 370, 560], RH = 74, top = 384;
  rise(t, when, () => {
    paper(x, 185, 800, 690, { r: 16 });
    T(query, x + 36, 230, { size: 28, w: 800, c: C.blue }); T(title, x + 36, 282, { size: 46, w: 800 });
    const n = Math.round(total * P(t, when + 0.4, 1.4)), size = 92, w = widthOf(n, { size, w: 800 });
    T('행', x + 764, 272, { size: 36, w: 700, align: 'right' }); T(n, x + 716 - w, 254, { size, w: 800, c: hot ? C.red : C.ink });
    ['회원 번호', '이름', '대여 번호', '대여일'].forEach((s, i) => T(s, x + xs[i], 342, { size: 25, w: 700, c: C.muted }));
    box(x + 20, top - 18, 760, 52, { r: 8, fill: SOFT });
    T(`회원 1~7의 대여 ${SAME}행, 두 결과가 같음`, x + 400, top + 9, { size: 26, w: 600, c: C.muted, align: 'center' });
    rows.forEach((r, i) => fade(P(t, when + 0.5 + i * 0.12), () => {
      const y = top + 78 + i * RH, extra = r[2] === 'NULL';
      const draw = () => r.forEach((v, k) => T(v, x + xs[k], y, { size: 32, w: k === 1 ? 700 : 500, c: v === 'NULL' ? C.red : C.ink }));
      line(x + 20, y - RH / 2, x + 780, y - RH / 2, { c: C.rule, lw: 2 });
      if (extra && hot > 0) box(x + 16 - 4 * hot, y - 33, 768 + 8 * hot, 66, { r: 10, fill: C.yellow });
      draw();
    }));
  });
}
function answerJoins(t, b) {
  const tail = TAIL.filter(r => r[2] !== 'NULL'), hot = P(t, b[2] + 0.4, 0.4);
  joinSheet(X0, 'INNER JOIN', 'Q07', tail, R.Q07[0].rows.length, t, b[0], 0);
  joinSheet(990, 'LEFT JOIN', 'Q08', TAIL, R.Q08[0].rows.length, t, b[1], hot);
  if (hot > 0) TAIL.filter(r => r[2] === 'NULL').forEach((r, i) => fade(hot, () => {
    const y = 384 + 78 + (tail.length + i) * 74;
    box(X0 + 16, y - 33, 768, 66, { r: 10, stroke: C.line, dash: [10, 8] });
    T(`${r[1]}: 짝이 없어 빠짐`, X0 + 400, y, { size: 30, w: 600, c: C.muted, align: 'center' });
  }));
  rise(t, b[3] + 0.5, () => {
    const zero = R.Q09[0].rows.filter(r => r[2] === '0');
    box(1006, 806, 768, 58, { r: 10, fill: C.yellow });
    T(`Q09 회원별 통계: ${zero.map(r => `${r[1]} ${r[2]}건`).join(', ')}`, 1390, 836, { size: 30, w: 700, align: 'center' });
  });
}

/** 3-4 묶고, 계산하고, 거른다 */
const SHELVES = R.Q10[0].rows.map(r => ({ name: r[0], books: S.book.filter(v => byId(S.category, v.category_id).name === r[0]) }));
function grouping(t) {
  const cw = FULL / SHELVES.length, all = SHELVES.flatMap((s, k) => s.books.map((v, j) => ({ v, k, j })));
  SHELVES.forEach((s, k) => rise(t, 1.6 + k * 0.08, () => {
    box(X0 + k * cw + 5, 400, cw - 10, 400, { r: 14, stroke: C.line, lw: 3 });
    T(s.name, X0 + (k + 0.5) * cw, 842, { size: 28, w: 700, c: k ? C.card : C.yellow, align: 'center' });
  }));
  all.forEach(({ v, k, j }) => {
    const i = v.id - 1, p = P(t, 2.4 + i * 0.12, 0.8, 'io'), inn = P(t, i * 0.04);
    const x = mix(X0 + (i % 8) * 208 + 4, X0 + k * cw + 14, p), y = mix(200 + Math.floor(i / 8) * 84, 712 - j * 86, p), w = mix(196, cw - 28, p);
    fade(inn, () => { box(x, y, w, 74, { r: 10, fill: k ? C.card : C.yellow }); T(num(v.price), x + w / 2, y + 38, { size: 29, w: 700, align: 'center' }); });
  });
  rise(t, 6, () => { T('GROUP BY 분류', X0, 240, { size: 50, w: 800, c: C.yellow }); T('책 15권 → 묶음 10개', X0, 306, { size: 38, w: 700, c: C.card }); });
}
function computing(t) {
  const row = R.Q10[0].rows[0], { books } = SHELVES[0];
  T(`${row[0]} 묶음`, X0, 228, { size: 40, w: 800, c: C.yellow });
  books.forEach((v, j) => rise(t, 0.1 + j * 0.1, () => {
    const y = 270 + j * 148;
    paper(X0, y, 620, 128, { r: 14 }); L(v.title, X0 + 30, y + 44, 560, { size: 32, w: 700 }); T(`${num(v.price)}원`, X0 + 30, y + 92, { size: 31, w: 600, c: C.muted });
  }));
  [['COUNT', `${row[1]}권`, '몇 개인가', 1.9], ['SUM', `${num(row[2])}원`, '모두 더하면', 3], ['AVG', `${num(row[3])}원`, `${num(row[2])} ÷ ${row[1]}`, 5]].forEach(([f, v, note, when], k) => {
    const y = 270 + k * 202, p = P(t, when, 0.5);
    books.forEach((_, j) => line(750, 334 + j * 148, 1000, y + 86, { p: P(t, when - 0.4, 0.5), c: `rgba(${WARM},.55)`, lw: 4 }));
    at(mix(40, 0, p), 0, { a: p }, () => {
      box(1000, y, 790, 172, { r: 16, fill: C.bgDeep });
      T(f, 1040, y + 58, { size: 38, w: 800, mono: true, c: C.pale }); T(note, 1040, y + 118, { size: 30, w: 600, c: C.line });
      T(v, 1750, y + 90, { size: 72, w: 800, c: C.yellow, align: 'right' });
    });
  });
}
function nullCount(t) {
  const who = R.Q08[0].rows.find(r => r[2] === 'NULL');
  rise(t, 0, () => {
    T('LEFT JOIN 결과에서 한유나의 묶음', X0, 232, { size: 36, w: 700, c: C.card });
    paper(X0, 270, FULL, 130, { r: 14 });
    [['이름', who[1], 60], ['대여 번호 r.id', who[2], 520], ['대여일', who[3], 1060]].forEach(([h, v, x]) => { T(h, X0 + x, 306, { size: 26, w: 600, c: C.muted }); T(v, X0 + x, 358, { size: 40, w: 800, c: v === 'NULL' ? C.red : C.ink }); });
  });
  [['COUNT(*)', '1', 'NULL로 채운 줄도 한 행', 1, false], ['COUNT(r.id)', '0', 'NULL은 세지 않음', 2.2, true]].forEach(([f, v, note, when, good], i) => rise(t, when, () => {
    const x = X0 + i * 840;
    box(x, 450, 820, 390, { r: 18, fill: good ? C.card : C.bgDeep });
    T(f, x + 48, 520, { size: 46, w: 800, mono: true, c: good ? C.ink : C.pale }); T(note, x + 48, 584, { size: 32, w: 600, c: good ? C.muted : C.line });
    T(v, x + 48, 736, { size: 190, w: 800, c: good ? C.blue : C.line });
    if (good) check(x + 720, 740, 76, P(t, when + 0.5, 0.5), C.blue, 14); else cross(x + 720, 740, 40, P(t, when + 0.5, 0.5), C.redSoft, 13);
  }));
}
function having(t) {
  const groups = S.book.map(v => S.review.filter(r => r.book_id === v.id).length).filter(Boolean).length;
  [['WHERE', '행 거르기'], ['GROUP BY', '묶기'], ['COUNT · AVG', '계산'], ['HAVING', '묶음 거르기'], ['ORDER BY', '정렬']].forEach(([a, c], i) => rise(t, i * 0.2, () => {
    const w = 308, x = X0 + i * 338, hot = i === 3;
    box(x, 200, w, 120, { r: 14, fill: hot ? C.yellow : C.bgDeep });
    T(a, x + w / 2, 240, { size: 34, w: 800, mono: i !== 2, c: hot ? C.ink : C.card, align: 'center' }); T(c, x + w / 2, 288, { size: 27, w: 600, c: hot ? C.ink : C.pale, align: 'center' });
    if (i) line(x - 24, 260, x - 7, 260, { c: C.pale, lw: 5 });
  }));
  rise(t, 1.1, () => { T(`리뷰가 달린 책 ${groups}권`, X0, 420, { size: 42, w: 700, c: C.pale }); });
  rise(t, 1.7, () => { T('2개 이상', X0, 520, { size: 60, w: 800, c: C.yellow }); T(`${R.Q11[0].rows.length}권만 남음`, X0, 606, { size: 60, w: 800, c: C.card }); });
  R.Q11[0].rows.forEach((r, i) => rise(t, 1.9 + i * 0.25, () => {
    const y = 380 + i * 158;
    paper(750, y, 1040, 138, { r: 14 }); T(r[0], 790, y + 48, { size: 36, w: 700 }); T(`리뷰 ${r[1]}개`, 790, y + 98, { size: 29, w: 600, c: C.muted });
    T(r[2], 1750, y + 72, { size: 72, w: 800, c: C.blue, align: 'right' });
  }));
}
function answerGroups(t, b) {
  [grouping, computing, nullCount, having].forEach((fn, i) => during(t, b[i], b[i + 1] ?? 999, () => fn(t - b[i])));
}
