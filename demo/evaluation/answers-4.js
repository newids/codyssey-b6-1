// 항목 4: 문제 해결 경험, 그리고 소개와 마무리

/** 4-1 B4 회원별 연체율: 왼쪽은 풀이 다섯 단계, 오른쪽은 박지호의 실제 대여로 하는 검산 */
const TODAY = '2026-11-28';
const jiho = byId(S.member, 3), jihoRentals = S.rental.filter(r => r.member_id === jiho.id);
const isLate = r => (r.returned_at ? r.returned_at > r.due_date : r.due_date < TODAY);
const SOLVE = b => [
  { at: b[1], name: '연체를 정의', sql: "r.status = 'OVERDUE' OR r.returned_at > r.due_date" },
  { at: b[2], name: '대여마다 1 또는 0', sql: 'CASE WHEN … THEN 1 ELSE 0 END' },
  { at: b[3], name: '회원별로 묶기', sql: 'GROUP BY m.id, m.name' },
  { at: b[3] + 2, name: '비율 계산', sql: 'ROUND(100.0 * SUM(…) / COUNT(r.id), 1)' },
  { at: b[4], name: '연체가 있는 회원만', sql: 'HAVING SUM(…) > 0' },
];
function solveSteps(t, b) {
  const steps = SOLVE(b), now = turnOf(t, steps.map(s => s.at));
  steps.forEach((s, i) => rise(t, b[0] + 0.4 + i * 0.15, () => {
    const y = 200 + i * 134, on = i === now, seen = t >= s.at;
    lifted(X0, y, 850, 118, on ? P(t, s.at, 0.4) : 0, () => {
      T(i + 1, 40, 60, { size: 50, w: 800, c: seen ? C.blue : '#AFC0B8', align: 'center' });
      T(s.name, 84, 38, { size: 33, w: 800, c: seen ? C.ink : C.muted });
      const n = Math.floor(clamp((t - s.at - 0.3) / 0.9) * s.sql.length);
      L(s.sql.slice(0, n), 84, 84, 740, { size: 24, w: 600, mono: true, c: C.muted });
    }, { fill: on ? '#FFF6D6' : C.card });
  }));
}
function checkByHand(t, b) {
  const x = 1030, w = 760, late = jihoRentals.filter(isLate).length, row = R.B4[0].rows.find(r => r[0] === jiho.name);
  rise(t, b[1] + 0.6, () => T(`${jiho.name}의 대여 ${jihoRentals.length}건으로 확인`, x, 222, { size: 36, w: 700, c: C.card }));
  jihoRentals.forEach((r, i) => rise(t, b[1] + 0.9 + i * 0.4, () => {
    const y = 256 + i * 96, bad = isLate(r), k = P(t, b[2] + 0.8 + i * 0.5, 0.35);
    paper(x, y, w, 84, { r: 12 });
    T(`대여 ${r.id}`, x + 26, y + 43, { size: 28, w: 700 }); T(`예정 ${r.due_date.slice(5)}`, x + 160, y + 43, { size: 28, w: 600, c: C.muted });
    T(r.returned_at ? `반납 ${r.returned_at.slice(5)}` : '대여 중', x + 350, y + 43, { size: 28, w: 700, c: bad ? C.red : C.ink });
    if (bad) T('늦음', x + 530, y + 43, { size: 28, w: 800, c: C.red });
    at(x + w - 56, y + 42, { a: k, s: mix(1.7, 1, k) }, () => { box(-32, -32, 64, 64, { r: 10, fill: bad ? C.red : SOFT }); T(bad ? 1 : 0, 0, 2, { size: 42, w: 800, align: 'center', c: bad ? '#FFFFFF' : C.muted }); });
  }));
  rise(t, b[3] + 2.4, () => {
    box(x, 556, w, 96, { r: 14, fill: C.bgDeep });
    T(`100.0 × ${late} ÷ ${jihoRentals.length}`, x + 30, 605, { size: 40, w: 700, c: C.pale }); T(`= ${row[3]}%`, x + w - 30, 605, { size: 50, w: 800, c: C.yellow, align: 'right' });
  });
  fade(P(t, b[4], 0.4), () => {
    T('B4 실행 결과', x, 686, { size: 26, w: 700, c: C.pale });
    R.B4[0].rows.forEach((r, i) => rise(t, b[4] + 0.2 + i * 0.12, () => {
      const cw = 148, cx = x + i * 153, me = r[0] === jiho.name && t > b[4] + 2;
      box(cx, 710, cw, 146, { r: 12, fill: me ? C.yellow : C.card });
      T(r[0], cx + cw / 2, 744, { size: 28, w: 700, align: 'center' }); T(`${r[3]}%`, cx + cw / 2, 792, { size: 36, w: 800, align: 'center', c: me ? C.ink : C.blue });
      T(`${r[1]}건 중 ${r[2]}`, cx + cw / 2, 832, { size: 23, w: 600, align: 'center', c: me ? C.ink : C.muted });
    }));
  });
}
function answerHardQuery(t, b) { solveSteps(t, b); checkByHand(t, b); }

/** 4-2 문제 → 원인 → 해결 → 확인: 네 칸이 이어달리기처럼 넘어간다 (word-relay-filmstrip) */
function toggle(x, y, on) {
  box(x, y, 150, 74, { r: 37, fill: mixHex('#9FB3AA', C.blue, on) });
  g.beginPath(); g.arc(x + mix(38, 112, on), y + 37, 29, 0, Math.PI * 2); g.fillStyle = '#FFFFFF'; g.fill();
}
const TROUBLE = [
  { name: '문제', draw(t) {
    T('member_id = 999', 0, 40, { size: 31, w: 700, mono: true });
    fade(P(t, 1.2), () => { T(`changes() = ${D.constraints.fkOff}`, 0, 100, { size: 31, w: 600, mono: true, c: C.muted }); });
    fade(P(t, 1.8), () => { tag('없는 회원인데 들어감', 0, 196, { size: 28, fill: C.red, c: '#FFFFFF' }); });
  } },
  { name: '원인', draw(t) {
    T('PRAGMA foreign_keys', 0, 40, { size: 28, w: 700, mono: true });
    fade(P(t, 0.6), () => { toggle(0, 88, 0); T('기본값 꺼짐', 172, 126, { size: 32, w: 800, c: C.red }); });
    fade(P(t, 3.6), () => { T('연결할 때마다', 0, 218, { size: 31, w: 700 }); T('따로 켜야 함', 0, 262, { size: 31, w: 700 }); });
  } },
  { name: '해결', draw(t) {
    toggle(0, 6, P(t, 0.6, 0.4)); T('켬', 172, 44, { size: 34, w: 800, c: C.blue });
    FACTS.pragma.forEach((f, i) => at(0, mix(50, 0, P(t, 1 + i * 0.35)), { a: P(t, 1 + i * 0.35) }, () => { check(14, 112 + i * 36, 20, 1, C.blue, 5); T(f, 42, 112 + i * 36, { size: 27, w: 600, mono: true }); }));
  } },
  { name: '확인', draw(t) {
    T('member_id = 999', 0, 40, { size: 31, w: 700, mono: true });
    stamp('차단', 80, 122, t, 0.8, { size: 44 });
    fade(P(t, 2.4), () => { T('부모 없는 행', 0, 218, { size: 31, w: 700 }); T(`${R.S4[1].rows.length}건`, 336, 214, { size: 72, w: 800, c: C.blue, align: 'right' }); T('foreign_key_check', 0, 272, { size: 27, mono: true, c: C.muted }); });
  } },
];
function answerTrouble(t, b) {
  const w = 400, now = turnOf(t, b);
  TROUBLE.forEach((s, i) => {
    const x = X0 + i * 420, u = t - b[i];
    if (u < 0) { fade(P(t, b[0] - 0.3), () => box(x, 260, w, 350, { r: 14, stroke: C.line, dash: [12, 10] })); }
    rise(t, b[i], () => {
      T(s.name, x, 216, { size: 44, w: 800, c: i === now ? C.yellow : C.card });
      lifted(x, 260, w, 350, i === now ? P(t, b[i], 0.4) : 0, () => at(32, 14, {}, () => s.draw(u)));
    });
    if (i && u > 0) line(x - 250, 216, x - 24, 216, { p: P(t, b[i], 0.4), c: C.line, lw: 4 });
  });
  rise(t, b[4], () => {
    const u = t - b[4];
    box(X0, 668, FULL, 190, { r: 18, fill: C.bgDeep });
    T('연체의 기준일', X0 + 44, 720, { size: 32, w: 700, c: C.pale });
    retype("date('now')", `'${TODAY}'`, X0 + 44, 794, u - 0.6, { size: 58 });
    fade(P(t, b[4] + 2.4), () => { T('언제 실행해도 결과가 같음', X1 - 44, 764, { size: 42, w: 700, c: C.card, align: 'right' }); });
  });
}

// ---- 소개와 마무리 ----
/** 항목 네 묶음의 번호표 */
function numberBoard(t, begin, done) {
  GROUPS.forEach((group, k) => {
    const y = 180 + k * 178;
    rise(t, begin + k * 0.18, () => {
      T(`항목 ${k + 1}  ${group.name}`, 960, y, { size: 32, w: 700, c: C.pale });
      group.items.forEach((q, i) => {
        const p = P(t, begin + 0.2 + k * 0.18 + i * 0.07), ok = done === null ? 0 : P(t, done + QUESTIONS.indexOf(q) * 0.09, 0.4);
        at(960 + i * 168 + 77, y + 84, { a: p, s: mix(0.7, 1, p) }, () => {
          paper(-77, -50, 154, 100, { r: 12, fill: ok > 0.5 ? C.yellow : C.card });
          T(q.id, ok > 0 ? mix(0, -26, ok) : 0, 2, { size: 40, w: 800, align: 'center' }); check(44, 0, 30, ok, C.ink, 7);
        });
      });
    });
  });
}
const SAY = ['보여 주고', '설명하고', '비교하고', '돌아봅니다'];
function drawIntro(t) {
  rise(t, 0.1, () => T('B6-1 도서 대여 DB', X0, 290, { size: 48, w: 700, c: C.pale }));
  rise(t, 0.25, () => T('평가 답변', X0, 410, { size: 130, w: 800, c: C.yellow }), 50);
  rise(t, 0.7, () => T(`질문 ${QUESTIONS.length}개에`, X0, 590, { size: 58, w: 800, c: C.card }));
  fade(P(t, 0.9), () => wordRoll(SAY, X0, 762, t, [2.2, 3.4, 4.6], { size: 58, row: 82 }));
  numberBoard(t, 0.5, null);
}
function drawOutro(t) {
  rise(t, 0.1, () => T('평가 답변', X0, 290, { size: 48, w: 700, c: C.pale }));
  rise(t, 0.2, () => T(`${QUESTIONS.length} / ${QUESTIONS.length}`, X0, 420, { size: 170, w: 800, c: C.yellow }), 50);
  [['실행 결과', 'results/'], ['원본 SQL', 'sql/'], ['시연 재생기', 'demo/player/']].forEach(([a, c], i) => rise(t, 3.8 + i * 0.3, () => {
    T(a, X0, 600 + i * 68, { size: 40, w: 700, c: C.card }); T(c, X0 + 260, 601 + i * 68, { size: 34, w: 600, mono: true, c: C.pale });
  }));
  numberBoard(t, 0, 0.5);
}
