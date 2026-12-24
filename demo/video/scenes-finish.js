// Step 7~9: 보너스, 결과 저장, 검증 + 마무리
function sameFive(t) {
  [['JOIN + DISTINCT', R.B1[0], 130], ['서브쿼리 IN', R.B1[1], 1090]].forEach(([name, table, x], k) => {
    const p = P(t, 0.1 + k * 0.2);
    at(0, mix(40, 0, p), { a: p }, () => {
      T(name, x, 215, { size: 38, w: 700, c: C.card });
      table.rows.forEach((r, i) => {
        const q = P(t, 0.6 + k * 0.7 + i * 0.08);
        at(mix(k ? 40 : -40, 0, q), 0, { a: q }, () => {
          paper(x, 260 + i * 116, 700, 100, { r: 12 });
          T(r[0], x + 40, 311 + i * 116, { size: 32, w: 700, c: C.muted });
          T(r[1], x + 110, 311 + i * 116, { size: 40, w: 700 });
        });
      });
    });
  });
  const e = P(t, 2.2);
  at(960, 540, { s: mix(1.6, 1, e), a: e }, () => { T('=', 0, -30, { size: 150, w: 800, c: C.yellow, align: 'center' }); T('같은 5명', 0, 60, { size: 36, w: 700, c: C.yellow, align: 'center' }); });
}
function monthly(t) {
  const rows = R.B2[0].rows, base = 775;
  line(130, base, 1790, base, { c: C.line, lw: 3 });
  rows.forEach((r, i) => {
    const n = Number(r[1]), p = P(t, 0.4 + i * 0.35, 0.8), x = 200 + i * 410, h = n * 58, last = i === rows.length - 1;
    for (let k = 0; k < n; k++) {
      const q = P(t, 0.4 + i * 0.3 + k * 0.05, 0.4);
      at(0, mix(-50, 0, q), { a: q }, () => box(x, base - 6 - (k + 1) * 58, 290, 52, { r: 6, fill: last ? C.yellow : C.card }));
    }
    fade(p, () => T(`${n}건`, x + 145, base - h - 42, { size: 48, w: 800, align: 'center', c: last ? C.yellow : C.card }));
    T(`${Number(r[0].slice(5))}월`, x + 145, base + 42, { size: 34, w: 600, align: 'center', c: C.pale });
  });
}
function hBars(title, rows, x, w, t, begin, max, fmt) {
  T(title, x, 215, { size: 38, w: 700, c: C.card });
  rows.forEach(([name, v], i) => {
    const p = P(t, begin + i * 0.1, 0.7), y = 285 + i * 118, c = i ? C.card : C.yellow;
    T(name, x, y, { size: 31, w: 600, c });
    box(x, y + 26, w, 40, { r: 6, fill: C.bgDeep });
    box(x, y + 26, Math.max(1, (w * v / max) * p), 40, { r: 6, fill: c });
    fade(p, () => T(fmt(v), x + w, y, { size: 34, w: 800, c, align: 'right' }));
  });
}
const B5_LANES = [
  { title: '없는 회원이 대여', value: 'member_id = 999', when: 13.3, verdict: 'FOREIGN KEY', msg: 'constraint failed: 참조할 회원이 없음' },
  { title: '대여 기록이 남은 도서 삭제', value: 'book id = 5', when: 15.2, verdict: 'FOREIGN KEY', msg: 'constraint failed: 기록이 고아가 됨' },
  { title: '올바른 회원으로 다시 입력', value: 'member_id = 11 (한유나)', ok: true, good: true, when: 17.1, verdict: '입력 성공', msg: `대여 ${R.B5[1].rows[0][0]} · ${R.B5[1].rows[0][2]}` },
];
const bonusScene = {
  name: 'bonus', step: 7, dur: 20.4,
  captions: [[0, "B1: 'IT·컴퓨터' 책을 빌린 회원을 두 방식으로 구해도 결과가 같습니다."], [4.3, 'B2: 월별 대여 건수가 8월 3건에서 11월 9건으로 늘었습니다.'],
    [8.3, 'B3, B4: 인기 도서 TOP 5와 회원별 연체율'], [13, 'B5: FK 오류를 일부러 내고, 올바른 값으로 고칩니다.']],
  term: [{ at: 0.3, cmd: 'sqlite3 -box library.db < sql/04_bonus.sql', out: `B1: ${R.B1[0].rows.length}행 / ${R.B1[1].rows.length}행` },
    sql(4.4, 'SELECT SUBSTR(rented_at, 1, 7), COUNT(*) FROM rental GROUP BY …;', R.B2[0].rows.map(r => r.join(' ')).join('   ')),
    sql(8.4, 'SELECT b.title, COUNT(r.id) … ORDER BY rental_count DESC, b.title LIMIT 5;', `1위 ${R.B3[0].rows[0][0]} ${R.B3[0].rows[0][2]}회`),
    sql(10.6, 'SELECT m.name, … SUM(CASE WHEN … THEN 1 ELSE 0 END) / COUNT(r.id) … AS late_rate_pct', `1위 ${R.B4[0].rows[0][0]} ${R.B4[0].rows[0][3]}%`),
    sql(13.3, 'INSERT INTO rental … VALUES (999, 2, …);', D.affected.B5[0].split('-> ')[1], { err: true, wait: 0.9 }),
    sql(15.2, 'DELETE FROM book WHERE id = 5;', D.affected.B5[1].split('-> ')[1], { err: true, wait: 0.8 }),
    sql(17.1, 'INSERT INTO rental … VALUES (11, 2, …);', D.affected.B5[2], { wait: 0.7 })],
  draw(t) {
    const part = (a, b, fn) => { if (t >= a && t < b) fade((a ? P(t, a, 0.4) : 1) * (b > 20 ? 1 : 1 - P(t, b - 0.3, 0.3, 'in')), () => fn(t - a)); };
    part(0, 4.3, sameFive);
    part(4.3, 8.3, monthly);
    part(8.3, 13, u => {
      hBars('인기 도서 (대여 횟수)', R.B3[0].rows.map(r => [r[0], Number(r[2])]), 130, 780, u, 0.4, 4, v => `${v}회`);
      fade(P(u, 1.9), () => hBars('회원별 연체율', R.B4[0].rows.map(r => [r[0], Number(r[3])]), 1010, 780, u, 2.2, 100, v => `${v}%`));
    });
    part(13, 99, () => B5_LANES.forEach((l, i) => gateLane(l, 225 + i * 205, t, 155)));
  },
};

const saveScene = {
  name: 'save', step: 8, dur: 6.4,
  captions: [[0, '스크립트 하나로 DB를 새로 만들고 쿼리별 결과를 파일로 남깁니다.'], [3.9, '차단 기록은 일부러 오류를 낸 B5와 전체 합본에만 있습니다.']],
  term: [{ at: 0.3, cmd: 'bash scripts/run_all.sh', out: D.saveLog, wait: 1.6 }, { at: 3.9, cmd: 'grep -l "실행 차단됨" results/*.txt', out: D.blockedFiles.map(f => `results/${f}`).join('  ') }],
  draw(t) {
    D.files.forEach((f, i) => {
      const p = P(t, 0.7 + i * 0.06, 0.6), x = 130 + (i % 7) * 184, y = 190 + Math.floor(i / 7) * 168;
      const hot = D.blockedFiles.includes(f) ? P(t, 4.6, 0.3) : 0, name = f.replace('.txt', '');
      at(mix(960, x + 86, p), mix(1000, y + 75, p), { s: mix(0.4, 1, p), a: p }, () => {
        paper(-86, -75, 172, 150, { r: 10, fill: hot > 0.5 ? C.yellow : C.card });
        T(name === 'ALL_RESULTS' ? 'ALL' : name, 0, -14, { size: 46, w: 800, align: 'center' });
        T(name === 'ALL_RESULTS' ? '전체 합본' : '.txt', 0, 34, { size: 24, w: 600, c: hot > 0.5 ? C.ink : C.muted, align: 'center' });
      });
    });
    const n = D.files.filter((_, i) => t > 0.7 + i * 0.06 + 0.3).length;
    stat(n, '개', 1470, 340, { size: 190, c: C.yellow, label: 'results/' });
    ['핵심 쿼리 15', '보너스 5', '점검 4', '전체 합본 1'].forEach((s, i) => fade(P(t, 2.4 + i * 0.12), () => T(s, 1474, 510 + i * 56, { size: 34, w: 600, c: C.pale })));
  },
};

const TESTS = Number(D.tests[0].match(/\d+/)[0]);
const DELIVER = [['스키마 생성 SQL', 'sql/01_schema.sql'], ['샘플 데이터 SQL', 'sql/02_seed.sql'], ['쿼리 15개 SQL', 'sql/03_queries.sql'], ['실행 결과 폴더', 'results/'], ['ERD (선택)', 'docs/erd.png']];
// list-stack-press: 제출물 다섯 장이 아래에서 날아와 쌓이고, 떨어질 때마다 더미가 눌렸다 돌아온다
const DELIVER_AT = 3.7, FLY_DUR = 22 * F, cueAt = i => DELIVER_AT + i * 12 * F, landAt = i => cueAt(i) + FLY_DUR;
const pressAt = (i, t) => DELIVER.reduce((m, _, j) => (j <= i ? m : Math.max(m, Math.sin(clamp((t - landAt(j) + 4 * F) / (8 * F)) * Math.PI) * 8)), 0);
function glaze(t, y, h) {
  const last = landAt(DELIVER.length - 1), p = clamp((t - last) / (16 * F));
  if (p <= 0 || p >= 1) return;
  const x = mix(560, 1900, EASE.io(p)) - (y - 300) * 0.25;
  const grad = g.createLinearGradient(x, y, x + 300, y + 75);
  [[0, 0], [0.45, 0.85], [0.55, 0.85], [1, 0]].forEach(([o, a]) => grad.addColorStop(o, `rgba(255,226,140,${a})`));
  g.save(); g.beginPath(); g.roundRect(960, y, 830, h, 12); g.clip();
  g.fillStyle = grad; g.fillRect(960, y, 830, h); g.restore();
}
function deliverStack(t) {
  const ready = P(t, DELIVER_AT - 6 * F, 6 * F);
  at(960, 232, { a: ready, s: mix(0.96, 1, ready) }, () => {
    T('제출물', 0, 6, { size: 38, w: 700, c: C.card });
    const pos = DELIVER.reduce((sum, _, i) => sum + smooth((t - landAt(i)) / (8 * F)), 0);
    const w = digitRoll(pos, 700, 0, 96, C.yellow);
    T(`/ ${DELIVER.length}`, 700 + w + 14, 14, { size: 44, w: 700, c: C.pale });
  });
  DELIVER.forEach(([a, b], i) => {
    if (t < cueAt(i)) return;
    const h = 102, p = FLY((t - cueAt(i)) / FLY_DUR), up = clamp(1 - p), y = 306 + i * 114 + pressAt(i, t), done = landAt(i);
    at(1375, y + h / 2 + 600 * (1 - p), { r: (i % 2 ? 2 : -2) * RAD * (1 - p), s: 1 + 0.06 * (1 - p) }, () => {
      softShape(() => box(-415, -h / 2, 830, h, { r: 12, fill: '#000' }), 6 + 50 * up, `rgba(4,18,13,${mix(0.35, 0.28, up)})`, 0, 3 + 40 * up);
      paper(-415, -h / 2, 830, h, { r: 12 });
      const mark = P(t, done + 3 * F, 7 * F, 'io');
      if (mark > 0) box(-381, 6, (widthOf(b, { size: 25, mono: true }) + 12) * mark, 32, { r: 4, fill: '#FFE68F' });
      T(a, -375, -17, { size: 32, w: 700 });
      T(b, -375, 23, { size: 25, mono: true, c: C.muted });
      check(350, 0, 44, P(t, done + 5 * F, 0.4), C.blue, 9);
    });
    glaze(t, y, h);
  });
}
const verifyScene = {
  name: 'verify', step: 9, dur: 8.2,
  captions: [[0, `요구사항을 자동 테스트 ${TESTS}개로 확인합니다.`], [3.5, '제출물이 모두 있는지 확인합니다.']],
  term: [{ at: 0.3, cmd: 'python3 -m unittest discover -s tests', out: `${D.tests[0]}   ${D.tests[1]}`, wait: 2 }, { at: 3.7, cmd: 'git status --short' }],
  draw(t) {
    const done = Array.from({ length: TESTS }).filter((_, i) => t > 0.9 + i * 0.05).length;
    stat(done, '개 통과', 130, 345, { size: 180, c: C.yellow, label: '테스트' });
    for (let i = 0; i < TESTS; i++) {
      const p = P(t, 0.9 + i * 0.05, 0.3), x = 130 + (i % 8) * 88, y = 475 + Math.floor(i / 8) * 80;
      box(x, y, 68, 68, { r: 10, stroke: C.line });
      at(x + 34, y + 34, { s: mix(0.5, 1, p), a: p }, () => { box(-34, -34, 68, 68, { r: 10, fill: C.card }); check(0, 0, 30, 1, C.blue, 7); });
    }
    deliverStack(t);
  },
};

const outroScene = {
  name: 'outro', dur: 5.6,
  draw(t) {
    const a = P(t, 0.2, 0.8);
    at(130, mix(290, 260, a), { a }, () => T('9단계 완료', 0, 0, { size: 104, w: 800, c: C.card }));
    [[D.tableList.length, '테이블'], [D.seed.fks.length, '1:N 관계'], [15, '핵심 쿼리'], [D.files.length, '결과 파일'], [TESTS, '테스트 통과']].forEach(([n, l], i) => {
      const p = P(t, 0.7 + i * 0.15);
      at(130, mix(440, 420, p) + i * 100, { a: p }, () => {
        T(n, 120, 0, { size: 76, w: 800, c: C.yellow, align: 'right' });
        T(l, 156, 6, { size: 40, w: 600, c: C.card });
      });
    });
    cabinet(920, 226, t, 0, { done: 0.8 });
  },
};
