// 항목 2: 설계 설명
const ROLE = { category: '분류 이름은 한 번만 적음', book: '책 정보는 한 번만 저장', member: '연락처는 회원마다 하나', rental: '누가 무엇을 언제 빌렸나', review: '누가 무엇을 어떻게 평가했나' };
const PLACE = { category: [130, 195], book: [720, 195], member: [1310, 195], rental: [1015, 530], review: [425, 530] };
const CARD_W = 480, CARD_H = 210;
const EVENTS = ['rental', 'review'];

/** 2-1 대상과 사건: 지금 말하는 카드를 책상에서 들어 올린다 (element-body-moves) */
function answerSplit(t, b) {
  const now = turnOf(t, b), focus = [null, null, ['book', 'member', 'rental'], ['review']][now] || null;
  const mid = n => PLACE[n][0] + CARD_W / 2;
  D.seed.fks.forEach(({ child, parent }) => {
    const p = P(t, b[2] - 0.4, 0.6), hot = now >= 2 && child === (now === 2 ? 'rental' : 'review');
    const flat = child === 'book', a = PLACE[parent], c = PLACE[child];
    const ends = flat ? [a[0] + CARD_W, a[1] + CARD_H / 2, c[0], c[1] + CARD_H / 2]
      : [mid(parent) + (child === 'rental' ? 30 : -30) * (parent === 'book' ? 1 : 0), a[1] + CARD_H, mid(child) + (parent === 'member' ? 90 : -90), c[1]];
    line(...ends, { p, c: hot ? C.yellow : 'rgba(143,181,166,.45)', lw: hot ? 6 : 4 });
    if (hot && now === 2) {
      comet(...ends, t, 0);
      const end = (s, x, y) => fade(P(t, b[2] + 1.6), () => { box(x - 24, y - 24, 48, 48, { r: 24, fill: C.yellow }); T(s, x, y + 1, { size: 30, w: 800, align: 'center' }); });
      end('1', mix(ends[0], ends[2], 0.2), mix(ends[1], ends[3], 0.2)); end('N', mix(ends[0], ends[2], 0.8), mix(ends[1], ends[3], 0.8));
    }
  });
  Object.entries(PLACE).forEach(([name, [x, y]], i) => {
    const p = P(t, b[0] + i * 0.18), on = focus?.includes(name), event = EVENTS.includes(name);
    const lift = on ? P(t, b[now], 0.5) : 0, rest = focus && !on ? 0.6 : 1;
    at(0, mix(70, 0, p), { a: p * rest }, () => lifted(x, y, CARD_W, CARD_H, lift, () => {
      T(name, 32, 58, { size: 46, w: 800 });
      T(KO[name], 32, 112, { size: 29, w: 600, c: C.muted });
      L(ROLE[name], 32, 164, CARD_W - 60, { size: 30, w: 600 });
      const k = P(t, b[1] + (event ? 1.6 : 0.4), 0.35);
      at(CARD_W - 28, 56, { a: k, s: mix(1.5, 1, k) }, () => tag(event ? '사건' : '대상', 0, 0, { size: 27, align: 'right', fill: event ? C.yellow : C.pale }));
    }));
  });
  const only = S.review.find(v => !S.rental.some(r => r.member_id === v.member_id)), who = byId(S.member, only.member_id);
  rise(t, b[3] + 0.6, () => {
    tag(`${who.name}`, 425, 806, { size: 32 });
    T(`리뷰 ${only.id}번: ${byId(S.book, only.book_id).title}, ${only.rating}점`, 585, 807, { size: 34, w: 700, c: C.card });
    T(`대여 ${S.rental.filter(r => r.member_id === who.id).length}건`, 1340, 807, { size: 34, w: 800, c: C.yellow });
  });
}

/** 2-2 1:N 네 가지: 관계 이름이 세로로 구르고 (vertical-word-roll-blur-cycle) 오른쪽에 N개의 행이 펼쳐진다 (brace-expand) */
const itBooks = S.book.filter(v => v.category_id === 3), sqlBook = byId(S.book, 5);
const MANY = [
  { word: '분류 1 : N 도서', one: byId(S.category, 3).name, unit: '권', rows: itBooks.map(v => [v.title, `${v.author}, ${num(v.price)}원`]) },
  { word: '회원 1 : N 대여', one: byId(S.member, 1).name, unit: '번', rows: S.rental.filter(r => r.member_id === 1).map(r => [byId(S.book, r.book_id).title, `대여 ${r.id}번, ${r.rented_at}`]) },
  { word: '도서 1 : N 대여', one: sqlBook.title, unit: '번', rows: S.rental.filter(r => r.book_id === 5).map(r => [byId(S.member, r.member_id).name, `대여 ${r.id}번, ${r.rented_at}`]) },
  { word: '도서 1 : N 리뷰', one: sqlBook.title, unit: '개', rows: S.review.filter(r => r.book_id === 5).map(r => [`${byId(S.member, r.member_id).name}, ${r.rating}점`, r.content]) },
];
function manyRows(m, t) {
  const h = 136, gap = 22, y0 = 530 - (m.rows.length * (h + gap) - gap) / 2, cy = 530;
  m.rows.forEach(([a, c], i) => {
    const y = y0 + i * (h + gap), when = 0.7 + i * 0.35, p = P(t, when);
    line(640, cy, 940, y + h / 2, { p: P(t, when - 0.2, 0.4), c: C.yellow, lw: 5 });
    at(mix(-60, 0, p), 0, { a: p }, () => {
      paper(940, y, 850, h, { r: 14 });
      T(i + 1, 980, y + h / 2 + 1, { size: 44, w: 800, c: C.blue, align: 'center' });
      T(a, 1030, y + 46, { size: 36, w: 700 });
      T(c, 1030, y + 94, { size: 29, w: 500, c: C.muted });
    });
  });
  rise(t, 0, () => {
    paper(X0, cy - 90, 510, 180, { r: 14 });
    T('1', X0 + 36, cy + 2, { size: 60, w: 800, c: C.red });
    L(m.one, X0 + 96, cy + 2, 390, { size: 46, w: 800 });
  });
  rise(t, 0.9 + m.rows.length * 0.35, () => stat(m.rows.length, m.unit, X0, 780, { size: 150, c: C.yellow }));
}
function answerMeaning(t, b) {
  wordRoll(MANY.map(m => m.word), X0, 288, t, b.slice(1), { size: 56, row: 78, w: 640 });
  MANY.forEach((m, i) => during(t, b[i] - (i ? 0 : 0.5), b[i + 1] ?? 999, () => manyRows(m, t - b[i])));
}

/** 2-3 컬럼 타입: 물음표 칸이 뒤집혀 타입이 된다 (card-flip-reveal) */
const typeOf = (table, name) => D.seed.columns[table].find(c => c.name === name).type;
const lent = byId(S.rental, 13);
const TYPES = [
  { table: 'book', name: 'price', value: num(sqlBook.price).replace(',', ''), why: '더하고 평균을 냄', turn: 0 },
  { table: 'review', name: 'rating', value: '5', why: '평균을 냄', turn: 0, check: 'CHECK 1~5' },
  { table: 'book', name: 'isbn', value: sqlBook.isbn, why: '13자리 식별 번호, 계산하지 않음', turn: 1 },
  { table: 'member', name: 'phone', value: byId(S.member, 1).phone, why: '맨 앞의 0과 하이픈을 그대로 보존', turn: 1, zero: true },
  { table: 'rental', name: 'due_date', value: lent.due_date, why: `'${lent.due_date}' < '2026-11-28'`, turn: 2 },
  { table: 'review', name: 'content', value: byId(S.review, 3).content, why: '길이를 알 수 없는 글', turn: 3 },
  { table: 'rental', name: 'status', value: 'RENTED', why: '정해 둔 세 값만 허용', turn: 4, check: 'CHECK 3가지' },
];
function answerTypes(t, b) {
  const xs = [30, 420, 800, 1090], now = turnOf(t, b), h = 84;
  rise(t, b[0] - 0.4, () => {
    paper(X0, 190, FULL, 690, { r: 16 });
    ['컬럼', '실제 값', '타입', '고른 이유'].forEach((s, i) => T(s, X0 + xs[i], 228, { size: 27, w: 700, c: C.muted }));
  });
  TYPES.forEach((r, i) => {
    const y = 262 + i * (h + 3), when = b[r.turn] + (r.turn === TYPES[i - 1]?.turn ? 0.9 : 0.2), hot = r.turn === now || (now === 4 && r.check);
    fade(P(t, b[0] - 0.2 + i * 0.06), () => {
      if (hot) box(X0 + 12, y + 2, FULL - 24, h - 4, { r: 10, fill: HOT });
      else line(X0 + 20, y, X1 - 20, y, { c: C.rule, lw: 2 });
      const m = y + h / 2 + 1;
      T(`${r.table}.`, X0 + xs[0], m, { size: 26, mono: true, c: C.muted });
      T(r.name, X0 + xs[0] + widthOf(`${r.table}.`, { size: 26, mono: true }), m, { size: 28, w: 700, mono: true });
      if (r.zero && t > when) box(X0 + xs[1] - 4, m - 21, 25, 42, { r: 5, stroke: C.red, lw: 4 });
      L(r.value, X0 + xs[1], m, 350, { size: 30, w: 600 });
      flip('?', typeOf(r.table, r.name), X0 + xs[2], m, clamp((t - when) / 0.5), { size: 30, w: 800, mono: true, c: t > when + 0.25 ? C.blue : C.muted });
      fade(P(t, when + 0.4), () => L(r.why, X0 + xs[3], m, r.check ? 330 : 540, { size: 29, w: 600 }));
      if (r.check) { const k = P(t, b[4] + 0.8 + (i > 2 ? 0.4 : 0), 0.3); at(X1 - 30, m, { a: k, s: mix(1.5, 1, k) }, () => tag(r.check, 0, 0, { size: 26, align: 'right', fill: C.red, c: '#FFFFFF' })); }
    });
  });
}

/** 2-4 인덱스: 후보 컬럼을 세 가지로 따져 보고, 고른 줄을 들어 올린다 */
const CANDIDATES = [
  { name: 'id', use: '한 행을 찾을 때', trait: 'PK라 이미 바로 찾음', verdict: '필요 없음', at: [1, 2, 2] },
  { name: 'member_id', use: 'Q07 · Q08 · Q09', trait: 'FK지만 자동 인덱스 없음', verdict: '인덱스 생성', at: [1, 2, 2], pick: true },
  { name: 'status', use: 'Q02 · Q13', trait: '값이 세 가지뿐', verdict: '걸지 않음', at: [1, 3, 3] },
];
function answerIndex(t, b) {
  const xs = [36, 420, 830, 1624], h = 118;
  rise(t, b[0] - 0.4, () => ['rental의 컬럼', '쓰는 곳', '특징', '판단'].forEach((s, i) => T(s, X0 + xs[i], 212, { size: 29, w: 700, c: C.pale, align: i === 3 ? 'right' : 'left' })));
  CANDIDATES.forEach((r, i) => {
    const y = 244 + i * (h + 16), lift = r.pick ? P(t, b[0] + 0.8) * (1 - P(t, b[3], 0.4)) : 0, dim = !r.pick && t > b[0] + 0.8 && !(i === 2 && t > b[3] && t < b[4]);
    rise(t, b[0] - 0.3 + i * 0.12, () => at(0, 0, { a: dim ? 0.75 : 1 }, () => lifted(X0, y, FULL, h, lift, () => {
      const cell = (k, fn) => { const d = [0.4, 0.6, 1.8][k]; at(mix(-20, 0, P(t, b[r.at[k]] + d)), 0, { a: P(t, b[r.at[k]] + d) }, fn); };
      T(r.name, xs[0], h / 2 + 1, { size: 38, w: 800, mono: true, c: r.pick ? C.blue : C.ink });
      cell(0, () => T(r.use, xs[1], h / 2 + 1, { size: 32, w: 700 }));
      cell(1, () => T(r.trait, xs[2], h / 2 + 1, { size: 32, w: 600 }));
      cell(2, () => tag(r.verdict, xs[3], h / 2, { size: 30, align: 'right', fill: r.pick ? C.yellow : SOFT }));
    }, { fill: r.pick && lift > 0.3 ? '#FFF6D6' : C.card })));
  });
  [['인덱스 전', R.Q15[0].rows[0][3], C.pale], ['인덱스 후', R.Q15[1].rows[0][3], C.yellow]].forEach(([label, plan, c], i) => rise(t, b[4] + 0.2 + i * 1.7, () => {
    const y = 672 + i * 104;
    box(X0, y, FULL, 90, { r: 45, fill: C.bgDeep });
    T(label, X0 + 44, y + 46, { size: 30, w: 700, c });
    T(plan, X0 + 230, y + 46, { size: 33, w: 700, mono: true, c });
  }));
}
