// 도입 + Step 1~5: 환경, 설계, 스키마, 데이터, 제약조건
const S = D.seed.rows;
const byId = (rows, id) => rows.find(r => r.id === id);
const KO = { category: '도서 분류', book: '도서', member: '회원', rental: '대여 기록', review: '리뷰' };

function drawer(x, y, w, h, { n, label, open = 0, done = 0, on = false }) {
  const lift = open * 14;
  box(x, y, w, h, { r: 10, fill: C.bgDeep });
  at(x + w / 2, y + h / 2 + lift, { s: 1 + open * 0.04 }, () => {
    box(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, { r: 8, fill: on ? '#34705F' : '#2A6153', stroke: C.line, lw: 1.5 });
    paper(-w / 2 + 34, -h / 2 + 30, w - 68, 74, { r: 6 });
    T(n, -w / 2 + 52, -h / 2 + 68, { size: 32, w: 800, c: C.blue });
    T(label, -w / 2 + 84, -h / 2 + 68, { size: label.length > 9 ? 19.5 : label.length > 7 ? 22 : 25, w: 700 });
    if (done > 0) check(0, h / 2 - 48, 34, done, C.yellow, 7);
    else box(-38, h / 2 - 56, 76, 16, { r: 8, fill: C.line });
  });
}
function cabinet(x, y, t, begin, { done } = {}) {
  STEPS.forEach((label, i) => {
    const p = P(t, begin + i * 0.09, 0.6);
    const pulse = done ? 0 : Math.sin(clamp((t - begin - 1.3 - i * 0.16) / 0.6) * Math.PI);
    at(0, mix(60, 0, p), { a: p }, () => drawer(x + (i % 3) * 292, y + Math.floor(i / 3) * 212, 280, 200,
      { n: i + 1, label, open: pulse, on: pulse > 0.1, done: done ? P(t, done + i * 0.12, 0.4) : 0 }));
  });
}

const ROLL_WORDS = ['설계하고', '채우고', '조회하고', '검증한다'];
const introScene = {
  name: 'intro', dur: 6.2,
  draw(t) {
    const a = P(t, 0.2, 0.8), b = P(t, 0.4, 0.8), c = P(t, 0.8, 0.8);
    at(130, mix(390, 350, a), { a }, () => T('동네 도서관', 0, 0, { size: 104, w: 800, c: C.card }));
    at(130, mix(520, 480, b), { a: b }, () => T('도서 대여 DB', 0, 0, { size: 104, w: 800, c: C.yellow }));
    fade(c, () => {
      T('9단계로', 130, 680, { size: 60, w: 800, c: C.card });
      wordRoll(ROLL_WORDS, 130 + widthOf('9단계로 ', { size: 60, w: 800 }), 680, t, [1.5, 2.5, 3.5]);
    });
    cabinet(920, 226, t, 0.3);
  },
};

const envScene = {
  name: 'env', step: 1, dur: 5.6, popTerm: true,
  captions: [[0, '설치할 것은 없습니다. SQLite와 Python 3이 있는지만 확인합니다.']],
  term: [
    { at: 0.9, ready: true, cmd: 'sqlite3 --version', out: D.versions.sqlite.slice(0, 26) },
    { at: 2.6, cmd: 'python3 --version', out: D.versions.python },
  ],
  draw(t) {
    [['SQLite', D.versions.sqlite.split(' ')[0], '3.33 이상이면 통과', 1.5],
      ['Python', D.versions.python.split(' ')[1], '결과 저장과 테스트에만 사용', 3.2]].forEach(([name, ver, note, when], i) => {
      const x = 130 + i * 850, p = P(t, 0.15 + i * 0.15), v = P(t, when, 0.6);
      at(0, mix(50, 0, p), { a: p }, () => {
        paper(x, 260, 810, 500, { r: 16 });
        T(name, x + 60, 345, { size: 48, w: 700, c: C.muted });
        at(x + 60, mix(550, 520, v), { a: v }, () => T(ver, 0, 0, { size: 170, w: 800 }));
        T(note, x + 60, 675, { size: 32, w: 500, c: C.muted });
        check(x + 725, 345, 56, P(t, when + 0.4, 0.5), C.blue, 11);
      });
    });
  },
};

// ---- Step 2~4: 같은 카드 다섯 장이 설계 → 스키마 → 데이터로 자란다 ----
const ROW_H = 33, HEAD = 60, CW = 430;
const SPOT = { category: [130, 180], book: [745, 180], review: [1360, 180], rental: [745, 560], member: [1360, 560] };
const ORDER = ['category', 'member', 'book', 'rental', 'review'];
const fullH = n => HEAD + D.seed.columns[n].length * ROW_H + 10;
function cardRect(name, grow, seed) {
  const [x, y] = SPOT[name], full = fullH(name);
  const h = mix(mix(120, full, grow), 190, seed);
  return { x, y: y + (full - h) / 2, w: CW, h };
}
const LINKS = [['category', 'book', 'h', 285], ['book', 'review', 'h', 320], ['book', 'rental', 'v', 960],
  ['member', 'rental', 'h', 690], ['member', 'review', 'v', 1575]];
function links(rects, prog, flow = null) {
  LINKS.forEach(([from, to, dir, k], i) => {
    const p = prog(i), a = rects[from], b = rects[to];
    if (p <= 0) return;
    const ends = dir === 'h'
      ? (a.x < b.x ? [a.x + a.w, k, b.x, k] : [a.x, k, b.x + b.w, k])
      : (a.y < b.y ? [k, a.y + a.h, k, b.y] : [k, a.y, k, b.y + b.h]);
    line(...ends, { p, c: C.pale, lw: 4 });
    if (flow !== null && p >= 1) comet(...ends, flow, i * 47);
    const [x1, y1, x2, y2] = ends, L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const near = Math.min(28, L * 0.25), size = L < 100 ? 25 : 32;
    const lab = (s, d, q) => at(x1 + ux * d + (dir === 'v' ? 26 : 0), y1 + uy * d - (dir === 'h' ? 28 : 0), { a: q },
      () => T(s, 0, 0, { size, w: 800, c: C.yellow, align: 'center' }));
    lab('1', near, P(p, 0.1, 0.3, 'lin')); lab('N', L - near, P(p, 0.7, 0.3, 'lin'));
  });
}
function columnList(name, r, t, when, a) {
  D.seed.columns[name].forEach((c, i) => {
    const p = P(t, when + 0.15 + i * 0.05, 0.35), y = r.y + HEAD + 14 + i * ROW_H;
    const isFk = D.seed.fks.some(f => f.child === name && f.column === c.name);
    const [mark, col] = c.pk ? ['PK', C.red] : isFk ? ['FK', C.blue] : c.unique ? ['UQ', '#0B7A4B'] : ['', C.ink];
    at(mix(-14, 0, p), 0, { a: p * a }, () => {
      T(mark, r.x + 22, y, { size: 20, w: 800, c: col });
      T(c.name, r.x + 66, y, { size: 24, w: 600 });
      T(c.type + (c.notNull ? ' NN' : ''), r.x + r.w - 20, y, { size: 19, mono: true, c: C.muted, align: 'right' });
    });
  });
}
function modelCard(name, r, { pop = 1, head = null }) {
  at(r.x + r.w / 2, r.y + r.h / 2, { s: mix(0.7, 1, pop), a: pop }, () => {
    paper(-r.w / 2, -r.h / 2, r.w, r.h, { r: 12 });
    T(name, -r.w / 2 + 22, -r.h / 2 + 34, { size: 32, w: 800 });
    T(head ?? KO[name], r.w / 2 - 20, -r.h / 2 + 34, { size: 25, w: 600, c: C.muted, align: 'right' });
  });
}

const FLAT = S.rental.filter(r => r.member_id === 1).map(r => {
  const m = byId(S.member, r.member_id), b = byId(S.book, r.book_id);
  return [m.name, m.email, b.title, byId(S.category, b.category_id).name, r.rented_at];
});
const LEDGER = { w: 1430, h: 390, xs: [40, 220, 560, 960, 1200], heads: ['회원', '이메일', '도서', '분류', '대여일'] };
function ledgerFace(cam, t) {
  cam.panel(0, 0, LEDGER.w, LEDGER.h);
  LEDGER.heads.forEach((h, i) => cam.text(h, LEDGER.xs[i], 52, { size: 27, w: 700, c: C.muted }));
  FLAT.forEach((row, j) => {
    const p = P(t, 0.3 + j * 0.15), y = 140 + j * 92, hot = P(t, 1.3 + j * 0.15, 0.4);
    cam.panel(30, y - 47, 1370, 2, { r: 1, fill: C.rule });
    fade(hot, () => cam.panel(24, y - 30, 510, 60, { r: 8, fill: '#FFE68F' }));
    row.forEach((v, i) => cam.text(v, LEDGER.xs[i], y + mix(16, 0, p), { size: 30, w: i ? 500 : 700, a: p }));
  });
}
const kind = n => (['rental', 'review'].includes(n) ? '사건' : '대상');
function bookFace(cam) {
  cam.panel(0, 0, CW, 120, { r: 12 });
  cam.text('book', 22, 34, { size: 32, w: 800 });
  cam.text(KO.book, CW - 20, 34, { size: 25, w: 600, c: C.muted, align: 'right' });
  cam.text(kind('book'), 22, 86, { size: 25, w: 600, c: C.blue });
}
const WRONG = '한 장부에 다 적는다', RIGHT = '테이블 다섯 개로 나눈다';
const RETYPE_AT = 1.8, FLIP_AT = RETYPE_AT + retypeLength(WRONG, RIGHT) + 1, FLIP_DUR = 35 * F;
const CARDS_AT = FLIP_AT + FLIP_DUR - 0.2, LINKS_AT = CARDS_AT + 10 * F;
/** integration-hub-map: 장부가 한 번에 뒤집혀 뒷면의 book 카드가 된다 */
function ledgerFlip(t) {
  const p = 1 - (1 - clamp((t - FLIP_AT) / FLIP_DUR)) ** 3, turn = p * 180, { x: bx, y: by } = cardRect('book', 0, 0);
  const sx = mix(960, bx + CW / 2, p), sy = mix(400, by + 60, p), s = mix(1, CW / LEDGER.w, p);
  const edge = clamp(1 - Math.abs(turn - 90) / 38);
  if (edge > 0) {
    const glow = g.createRadialGradient(sx, sy, 0, sx, sy, 320);
    glow.addColorStop(0, `rgba(255,244,205,${0.55 * edge})`); glow.addColorStop(1, 'rgba(255,244,205,0)');
    g.fillStyle = glow; g.fillRect(sx - 420, sy - 420, 840, 840);
  }
  if (turn < 90) ledgerFace(space({ cx: LEDGER.w / 2, cy: LEDGER.h / 2, sx, sy, ry: turn, scale: s, d: 2200 }), t);
  else bookFace(space({ cx: CW / 2, cy: 60, sx, sy, ry: turn - 180, scale: (s * LEDGER.w) / CW, d: 2200 }));
}

const designScene = {
  name: 'design', step: 2, dur: LINKS_AT + 3.2,
  captions: [[0, '한 장부에 다 적으면 같은 회원 정보가 대여할 때마다 반복됩니다.'], [FLIP_AT, '대상 3개와 사건 2개를 테이블로 뽑습니다.'],
    [LINKS_AT, '1:N 관계를 찾아 N 쪽에 FK를 둡니다. 관계는 5개입니다.']],
  term: [{ at: 0.4, cmd: '# 주제: 동네 도서관 도서 대여' }, { at: FLIP_AT, cmd: '# 대상: category, book, member   사건: rental, review' },
    { at: LINKS_AT + 0.6, cmd: `# FK ${D.seed.fks.length}개: ${D.seed.fks.map(f => `${f.child}.${f.column}`).join(', ')}` }],
  draw(t) {
    const rects = Object.fromEntries(ORDER.map(n => [n, cardRect(n, 0, 0)]));
    links(rects, () => P(t, LINKS_AT, 9 * F, 'io'), t);
    ORDER.filter(n => n !== 'book').forEach(n => {
      const r = rects[n], p = P(t, CARDS_AT, 0.4);
      modelCard(n, r, { pop: p });
      fade(P(t, CARDS_AT + 0.2, 0.3), () => T(kind(n), r.x + 22, r.y + 86, { size: 25, w: 600, c: C.blue }));
    });
    ledgerFlip(t);
    fade(1 - P(t, FLIP_AT, 0.25), () => retype(WRONG, RIGHT, 245, 725, t - RETYPE_AT, { size: 68 }));
  },
};

const madeAt = i => 0.9 + i * 1.05;
const schemaScene = {
  name: 'schema', step: 3, dur: 8.6, joinPrev: true,
  captions: [[0, '부모를 먼저, 자식을 나중에 만듭니다.'], [6.4, `테이블 ${D.tableList.length}개가 오류 없이 만들어졌습니다.`]],
  term: [{ at: 0.3, cmd: 'sqlite3 library.db < sql/01_schema.sql' }, { at: 6.2, cmd: 'sqlite3 library.db ".tables"', out: D.tableList.join('  ') }],
  draw(t) {
    const rects = Object.fromEntries(ORDER.map((n, i) => [n, cardRect(n, P(t, madeAt(i), 0.7), 0)]));
    links(rects, () => 1, t + designScene.dur);
    ORDER.forEach((n, i) => {
      const r = rects[n], old = 1 - P(t, madeAt(i), 0.2);
      modelCard(n, r, {});
      fade(old, () => T(kind(n), r.x + 22, r.y + 86, { size: 25, w: 600, c: C.blue }));
      columnList(n, r, t, madeAt(i), 1);
    });
    ['NOT NULL', 'UNIQUE', 'CHECK', 'FOREIGN KEY'].forEach((s, i) => {
      const p = P(t, 1.6 + i * 1.1, 0.5), notes = ['필수 값 누락을 막음', '중복 등록을 막음', '범위 밖 값을 막음', '없는 값 참조를 막음'];
      at(130, mix(590, 575, p) + i * 72, { a: p }, () => {
        T(s, 0, 0, { size: 30, w: 800, c: C.card });
        T(notes[i], 235, 0, { size: 27, w: 500, c: C.pale });
      });
    });
  },
};

function seedCells(name, r, t, begin) {
  const rows = S[name], cols = 10, cw = (CW - 44) / cols;
  rows.forEach((row, i) => {
    const p = P(t, begin + i * 0.045, 0.4), x = r.x + 22 + (i % cols) * cw, y = r.y + 72 + Math.floor(i / cols) * 54;
    const quiet = name === 'member' && row.id >= 11;
    const late = name === 'rental' && [12, 13, 15].includes(row.id);
    const m = P(t, 3.4, 0.4);
    at(0, mix(-90, 0, p), { a: p }, () => {
      box(x + 2, y, cw - 5, 46, { r: 5, fill: '#DCE7E1' });
      if (quiet || late) fade(m, () => box(x + 2, y, cw - 5, 46, { r: 5, fill: quiet ? C.yellow : C.red }));
      T(row.id, x + cw / 2, y + 24, { size: 21, w: 700, align: 'center', c: late && m > 0.5 ? '#FFFFFF' : C.ink });
    });
  });
}
const seedAt = i => 0.35 + i * 0.4;
const seedScene = {
  name: 'seed', step: 4, dur: 6.4,
  captions: [[0, '다섯 테이블이 모두 10행 이상 채워졌습니다.'], [3.4, '뒤에서 쓸 데이터도 일부러 넣어 둡니다.']],
  term: [{ at: -9, cmd: 'sqlite3 library.db < sql/02_seed.sql' },
    { at: 2.9, cmd: 'sqlite3 -box library.db < sql/00_check.sql', out: D.results.S1[0].rows.map(r => r.join(' ')).join('   ') }],
  draw(t) {
    const rects = Object.fromEntries(ORDER.map(n => [n, cardRect(n, 1, 1)]));
    links(rects, () => 1);
    ORDER.forEach((n, i) => {
      const count = S[n].filter((_, k) => t > seedAt(i) + k * 0.045 + 0.1).length;
      modelCard(n, rects[n], { head: `${count}행` });
      seedCells(n, rects[n], t, seedAt(i));
    });
    [[C.yellow, C.ink, '회원 11, 12', '대여 기록 없음', 3.5], [C.red, '#FFFFFF', '대여 12, 13, 15', '예정일이 지난 대여 중', 3.9]].forEach(([fill, c, a, b, when], i) => {
      const p = P(t, when);
      at(130, mix(630, 610, p) + i * 120, { a: p }, () => {
        tag(a, 0, 0, { fill, c, size: 29 });
        T(b, 2, 50, { size: 28, w: 500, c: C.pale });
      });
    });
  },
};

// ---- Step 5 & B5: 잘못된 값이 문을 통과하는지 ----
function gateIcon(x, y, state) {
  g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2);
  if (state === 'closed') { g.fillStyle = C.red; g.fill(); } else { g.lineWidth = 5; g.strokeStyle = state === 'wait' ? C.line : C.yellow; g.stroke(); }
  if (state === 'closed') { line(x - 11, y - 11, x + 11, y + 11, { c: '#FFFFFF', lw: 6 }); line(x + 11, y - 11, x - 11, y + 11, { c: '#FFFFFF', lw: 6 }); }
  if (state === 'leak') T('!', x, y + 2, { size: 38, w: 800, c: C.yellow, align: 'center' });
  if (state === 'open') check(x, y, 24, 1, C.yellow, 5);
}
/** lane: {title, value, note, ok, when, verdict, msg} */
function gateLane(l, y, t, h = 135) {
  const inn = P(t, l.when, 0.5), go = P(t, l.when + 0.6, 0.7, l.ok ? 'io' : 'in');
  const hit = l.when + 1.3, back = l.ok ? 0 : P(t, hit, 0.35) * 46;
  const x = mix(130, l.ok ? 1190 : 520, go) - back;
  const gate = 1090;
  gateIcon(gate, y + h / 2, t <= hit ? 'wait' : !l.ok ? 'closed' : l.good ? 'open' : 'leak');
  fade(1 - inn, () => {
    box(130, y, 560, h, { r: 12, stroke: C.line, dash: [10, 9] });
    T(l.title, 158, y + h / 2, { size: 28, w: 600, c: C.pale });
  });
  if (inn <= 0) return;
  fade(inn, () => {
    paper(x, y, 560, h, { r: 12 });
    T(l.title, x + 28, y + h / 2 - 27, { size: 25, w: 600, c: C.muted });
    T(l.value, x + 28, y + h / 2 + 22, { size: 33, w: 700 });
  });
  const said = P(t, hit + 0.1);
  if (l.ok) at(130, y + h / 2, { a: said }, () => {
    T(l.verdict, 0, -24, { size: 36, w: 800, c: l.good ? C.card : C.yellow });
    T(l.msg, 0, 26, { size: 27, w: 500, c: C.pale });
  });
  else {
    stamp('차단', x + 475, y + h / 2, t, hit + 0.1);
    at(gate + 64, y + h / 2, { a: said }, () => {
      T(l.verdict, 0, -24, { size: 36, w: 800, c: C.card });
      T(l.msg, 0, 26, { size: 27, w: 500, c: C.pale });
    });
  }
}
const errText = s => s.replace(/^.*?argument: /, '');
const LANES = [
  { title: '대여 기록 · FK 검사 OFF', value: 'member_id = 999', ok: true, when: 0.3, verdict: '없는 회원인데 들어가 버림', msg: `changes() = ${D.constraints.fkOff}, 확인 후 ROLLBACK` },
  { title: '대여 기록 · FK 검사 ON', value: 'member_id = 999', when: 3.3, verdict: 'FOREIGN KEY', msg: 'constraint failed: 없는 회원 참조' },
  { title: '회원 등록', value: 'minjun@example.com', when: 6.1, verdict: 'UNIQUE', msg: 'constraint failed: 이미 있는 이메일' },
  { title: '회원 등록', value: 'name = NULL', when: 8.7, verdict: 'NOT NULL', msg: 'constraint failed: 이름 누락' },
];
const constraintScene = {
  name: 'constraints', step: 5, dur: 11.6,
  captions: [[0, 'SQLite는 FK 검사가 기본 OFF라서 없는 회원 999도 통과합니다.'], [3.3, 'PRAGMA로 FK 검사를 켜면 같은 값이 막힙니다.'], [6.1, 'UNIQUE와 NOT NULL도 어겨 봅니다.']],
  term: [
    { at: 0.3, cmd: 'BEGIN; INSERT INTO rental … VALUES (999, 2, …); SELECT changes(); ROLLBACK;', out: D.constraints.fkOff, wait: 0.7, prompt: 'sqlite>' },
    { at: 3.3, cmd: 'PRAGMA foreign_keys = ON; INSERT INTO rental … VALUES (999, 2, …);', out: errText(D.constraints.fkOn), err: true, wait: 0.5, prompt: 'sqlite>' },
    { at: 6.1, cmd: "INSERT INTO member … VALUES ('중복', 'minjun@example.com', …);", out: errText(D.constraints.unique), err: true, wait: 0.5, prompt: 'sqlite>' },
    { at: 8.7, cmd: "INSERT INTO member … VALUES (NULL, 'new@example.com', …);", out: errText(D.constraints.notNull), err: true, wait: 0.5, prompt: 'sqlite>' },
  ],
  draw(t) { LANES.forEach((l, i) => gateLane(l, 195 + i * 168, t)); },
};
