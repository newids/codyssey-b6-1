// 항목 1: 결과물 확인. 값은 모두 data.js(실행 결과)와 content.js(SQL 파일)에서 읽는다.
const TABLES = ['category', 'book', 'member', 'rental', 'review'];

/** 1-1 테이블과 PK */
function answerTables(t, b) {
  const w = 316, step = 336, y = 300;
  const br = P(t, b[0] + 1.6, 0.7, 'io');
  fade(br, () => {
    line(X0, 262, X0 + (4 * step - 20) * br, 262, { c: C.pale, lw: 4 });
    line(X0, 262, X0, 282, { c: C.pale }); line(X0 + 4 * step - 20, 262, X0 + 4 * step - 20, 282, { c: C.pale });
    T('최소 기준 4개', X0 + 2 * step - 10, 226, { size: 34, w: 700, c: C.pale, align: 'center' });
  });
  rise(t, b[0] + 2.2, () => T('+1', X0 + 4 * step + w / 2, 240, { size: 60, w: 800, c: C.yellow, align: 'center' }));
  TABLES.forEach((name, i) => {
    const p = P(t, b[0] + i * 0.22, 0.6), x = X0 + i * step, typed = clamp((t - b[1] - i * 0.25) / 0.5), pk = R.S2[0].rows.find(r => r[0] === name);
    at(0, mix(90, 0, p), { a: p }, () => lifted(x, y, w, 330, 1 - p, () => {
      T(i + 1, 28, 48, { size: 30, w: 800, c: C.blue });
      T(name, 28, 104, { size: 50, w: 800 });
      T(KO[name], 28, 158, { size: 30, w: 500, c: C.muted });
      box(20, 200, (w - 40) * P(t, b[1] + i * 0.25, 0.4), 104, { r: 8, fill: HOT });
      const text = `${pk[1]} ${pk[2]}`;
      T(text.slice(0, Math.ceil(text.length * typed)), 38, 232, { size: 28, w: 700, mono: true });
      T('PRIMARY KEY'.slice(0, Math.floor(11 * typed)), 38, 272, { size: 28, w: 700, mono: true, c: C.red });
    }));
  });
  pill(X0, 690, FULL, 165, t, b[2] + 0.3, { prompt: 'sql>', cmd: "SELECT m.name, p.name, p.type FROM sqlite_master AS m, pragma_table_info(m.name) AS p WHERE m.type = 'table' AND p.pk > 0;",
    out: `${R.S2[0].rows.map(r => `${r[0]}.${r[1]}`).join('   ')}   (${R.S2[0].rows.length} rows)` });
}

/** 1-2 FK 다섯 개와 차단: 관을 따라 자식이 부모를 가리킨다 (integration-hub-map) */
const PARENTS = ['category', 'book', 'member'];
function fkMap(t, b) {
  const order = PARENTS.flatMap(p => R.S3[0].rows.filter(r => r[2] === p));
  const cy = i => 218 + i * 66, py = k => 240 + k * 110;
  order.forEach(([child, column, parent], i) => {
    const p = P(t, b[0] + i * 0.2), k = PARENTS.indexOf(parent), ends = [X0 + 560, cy(i), 1230, py(k)];
    line(...ends, { p: P(t, b[0] + 0.4 + i * 0.2, 0.6), c: C.line, lw: 4 });
    if (t > b[0] + 1 + i * 0.2) comet(...ends, t, i * 90);
    at(mix(-40, 0, p), 0, { a: p }, () => {
      paper(X0, cy(i) - 28, 560, 56, { r: 10 });
      T(i + 1, X0 + 24, cy(i) + 1, { size: 26, w: 800, c: C.blue });
      T(`${child}.${column}`, X0 + 62, cy(i) + 1, { size: 29, w: 700, mono: true });
      T('N', X0 + 530, cy(i) + 1, { size: 28, w: 800, c: C.red, align: 'right' });
    });
  });
  PARENTS.forEach((name, k) => rise(t, b[0] + 0.3 + k * 0.15, () => {
    paper(1230, py(k) - 42, 560, 84, { r: 10 });
    T('1', 1258, py(k) + 1, { size: 32, w: 800, c: C.red });
    T(`${name}.id`, 1306, py(k) + 1, { size: 32, w: 700, mono: true });
    T(KO[name], 1762, py(k) + 1, { size: 28, w: 500, c: C.muted, align: 'right' });
  }));
}
function attempt(y, t, when, { cmd, ok, note }) {
  const e = { at: when, cmd }, n = Math.floor(clamp((t - when) / typeTime(e)) * cmd.length + 1e-6), hit = when + typeTime(e) + 0.35;
  rise(t, when - 0.3, () => {
    box(X0, y, FULL, 92, { r: 12, fill: C.bgDeep });
    T('sql>', X0 + 30, y + 47, { size: 27, w: 700, mono: true, c: C.line });
    L(cmd.slice(0, n), X0 + 110, y + 47, 860, { size: 27, mono: true, c: '#FFFFFF' });
  });
  if (ok) { check(1200, y + 46, 40, P(t, hit, 0.5), C.yellow, 8); fade(P(t, hit + 0.2), () => L(note, 1260, y + 47, 500, { size: 29, w: 700, c: C.yellow })); } else {
    stamp('차단', 1180, y + 46, t, hit, { size: 36 });
    fade(P(t, hit + 0.2), () => L(note, 1260, y + 47, 500, { size: 26, mono: true, c: C.redSoft }));
  }
}
const fkError = i => D.affected.B5[i].split('IntegrityError: ')[1];
const ATTEMPTS = [
  { cmd: 'INSERT INTO rental … VALUES (999, 2, …);', note: fkError(0) },
  { cmd: 'DELETE FROM book WHERE id = 5;', note: fkError(1) },
  { cmd: 'INSERT INTO rental … VALUES (11, 2, …);', ok: true, note: `대여 ${R.B5[1].rows[0][0]}번으로 입력됨 (${R.B5[1].rows[0][1]})` },
];
function answerForeignKeys(t, b) {
  fkMap(t, b);
  ATTEMPTS.forEach((a, i) => attempt(568 + i * 106, t, b[i + 1] + 0.3, a));
}

/** 1-3 행 수: 한 칸이 한 행이고, 위에서 떨어져 쌓인다 (list-stack-press) */
function answerRows(t, b) {
  const base = 800, pitch = 25, left = 420, cw = 274, counts = R.S1[0].rows;
  counts.forEach(([name, n], i) => {
    const x = left + i * cw, total = Number(n), last = b[0] + 0.3 + i * 0.25 + total * 0.05;
    const press = Math.sin(clamp((t - last - 0.25) / 0.25) * Math.PI) * 5;
    const gone = name === 'member' ? P(t, b[2] + 1.2, 0.7, 'in') : 0, more = name === 'rental' ? P(t, b[2] + 2.2, 0.6) : 0;
    for (let k = 0; k < total; k++) {
      const p = P(t, b[0] + 0.3 + i * 0.25 + k * 0.05, 0.4), leave = k === total - 1 ? gone : 0;
      at(leave * 60, mix(-160, 0, p) + press * (k / total) + leave * -40, { a: p * (1 - leave) }, () => box(x, base - (k + 1) * pitch, 226, pitch - 4, { r: 4, fill: k < 10 ? C.card : C.pale }));
    }
    if (more) at(0, mix(-80, 0, more), { a: more }, () => box(x, base - (total + 1) * pitch, 226, pitch - 4, { r: 4, fill: C.yellow }));
    const seen = counts[i][1] * clamp((t - b[0] - 0.4 - i * 0.25) / (total * 0.05 + 0.1)), changed = gone >= 1 || more >= 1;
    const now = Math.floor(seen) - (gone >= 1 ? 1 : 0) + (more >= 1 ? 1 : 0);
    if (seen > 0) T(now, x + 113, base - (total + more) * pitch - 52, { size: 64, w: 800, align: 'center', c: changed ? C.yellow : C.card });
    rise(t, b[0] + i * 0.1, () => { T(name, x + 113, base + 38, { size: 32, w: 700, c: C.card, align: 'center' }); });
  });
  line(left - 40, base, X1, base, { c: C.line, lw: 4 });
  const p = P(t, b[1], 0.9, 'io'), y = base - 10 * pitch - 1;
  line(left - 40, y, X1, y, { p, c: C.yellow, lw: 5, dash: [16, 12] });
  fade(p, () => T('기준 10행', left - 60, y, { size: 38, w: 800, c: C.yellow, align: 'right' }));
  rise(t, b[0] + 2.2, () => {
    T(counts.reduce((sum, r) => sum + Number(r[1]), 0), X0, 290, { size: 120, w: 800, c: C.card });
    T('행, 입력 직후', X0 + 4, 372, { size: 32, w: 600, c: C.pale });
  });
  rise(t, b[2] + 1, () => { T('쿼리 실행 뒤', X0, 672, { size: 32, w: 700, c: C.yellow }); T('member −1', X0, 718, { size: 30, w: 600, c: C.pale }); T('rental +1', X0, 760, { size: 30, w: 600, c: C.pale }); });
}

/** 1-4 쿼리 15개가 종류별 자리로 날아간다 (bezier-source-converge-merge의 갈래를 거꾸로 쓴 배치) */
const KINDS = [...new Set(FACTS.queries.map(q => q.kind))];
const PURPOSE = { Q01: '새 책', Q02: '대여 중', Q03: '비싼 책 5권', Q04: '제목 검색', Q05: '대여+회원+책', Q06: '분류+책', Q07: '회원+대여', Q08: '회원+대여', Q09: '회원별 대여', Q10: '분류별 가격',
  Q11: '평점 순위', Q12: '대여 없는 회원', Q13: 'UPDATE', Q14: 'DELETE', Q15: 'member_id' };
const kindAt = (k, b) => (k < 3 ? b[0] + 0.5 + k * 0.9 : b[1] + 0.3 + (k - 3) * 1.1);
function answerQueries(t, b) {
  const cw = FULL / KINDS.length;
  KINDS.forEach((kind, k) => {
    const n = FACTS.queries.filter(q => q.kind === kind).length;
    rise(t, kindAt(k, b), () => {
      T(kind, X0 + k * cw + 6, 215, { size: 34, w: 700, c: C.card });
      T(n, X0 + k * cw + 4, 292, { size: 88, w: 800, c: C.yellow });
      T('개', X0 + k * cw + 62, 308, { size: 34, w: 700, c: C.yellow });
    });
  });
  FACTS.queries.forEach((q, i) => {
    const k = KINDS.indexOf(q.kind), nth = FACTS.queries.filter(v => v.kind === q.kind).indexOf(q);
    const inn = P(t, b[0] - 0.6 + i * 0.03), p = FLY(clamp((t - kindAt(k, b) - nth * 0.1) / 0.75));
    const x = mix(X0 + i * (FULL / 15), X0 + k * cw, p), y = mix(560, 365 + nth * 104, p) - Math.sin(clamp(p) * Math.PI) * 70, w = mix(98, cw - 16, p);
    const join = q.kind === '조인' ? P(t, b[2] + 0.3 + nth * 0.2, 0.4) : 0;
    fade(inn, () => {
      box(x, y, w, 90, { r: 12, fill: join > 0.5 ? (q.left ? C.yellow : HOT) : C.card });
      T(q.id, x + 18, y + mix(46, 30, clamp(p)), { size: 30, w: 800, c: C.blue });
      fade(clamp(p * 3 - 2), () => L(join > 0.5 ? (q.left ? 'LEFT JOIN' : 'INNER JOIN') : PURPOSE[q.id], x + 18, y + 64, w - 30, { size: 25, w: 600 }));
    });
  });
  rise(t, b[1] + 4, () => { T(`모두 ${FACTS.queries.length}개`, X1, 832, { size: 68, w: 800, c: C.yellow, align: 'right' }); }, 40);
}

/** 1-5 결과 파일: 종이 한 장을 펼쳐 보이고 (scanline-annotate-focus), 나머지 14장을 센다 */
function resultSheet(t, b) {
  const p = P(t, b[0], 0.7), rows = R.Q04[0].rows, cols = [[0, 38], [1, 98], [2, 486], [3, 740]];
  at(mix(-80, 0, p), 0, { a: p }, () => lifted(X0, 200, 780, 670, 1 - p, () => {
    T('results/Q04.txt', 34, 50, { size: 32, w: 800, mono: true });
    const sqlOn = P(t, b[0] + 1.6, 0.4), rowsOn = P(t, b[0] + 2.8, 0.4);
    box(20, 90, 740 * sqlOn, 236, { r: 10, fill: HOT }); box(20, 350, 740 * rowsOn, 296, { r: 10, fill: SOFT });
    T('SQL', 742, 116, { size: 25, w: 800, c: C.red, align: 'right' });
    FACTS.q04.forEach((row, i) => T(row, 38, 132 + i * 46, { size: 26, w: 500, mono: true }));
    R.Q04[0].cols.forEach((c, i) => T(c, cols[i][1], 384, { size: 24, w: 700, c: C.muted, align: i === 3 ? 'right' : 'left' }));
    rows.forEach((r, j) => {
      line(30, 412 + j * 64, 750, 412 + j * 64, { c: '#B9C9C1', lw: 2 });
      r.forEach((v, i) => T(v, cols[i][1], 446 + j * 64, { size: 28, w: i === 1 ? 700 : 500, align: i === 3 ? 'right' : 'left' }));
    });
    T(`(${rows.length} rows)`, 38, 622, { size: 25, mono: true, c: C.muted });
  }));
}
function answerFiles(t, b) {
  resultSheet(t, b);
  const files = D.files.filter(f => /^Q\d+\.txt$/.test(f)), w = 270, h = 80;
  files.forEach((f, i) => {
    const x = 970 + (i % 3) * 275, y = 200 + Math.floor(i / 3) * 90;
    rise(t, b[1] - 0.3 + i * 0.05, () => { paper(x, y, w, h, { r: 10 }); T(f, x + 24, y + 41, { size: 30, w: 700, mono: true }); });
    check(x + w - 44, y + 40, 32, P(t, b[1] + 0.8 + i * 0.16, 0.4), C.blue, 7);
  });
  pill(970, 690, 820, 170, t, b[2] + 0.3, { cmd: './scripts/run_all.sh', out: D.saveLog });
}
