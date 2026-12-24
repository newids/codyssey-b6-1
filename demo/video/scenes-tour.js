// 카메라가 움직이는 두 장면: Step 4 데이터 위 낮은 비행, Step 6 쿼리 필름스트립

// ---- graze-face-tour: 떠 있던 행이 카메라가 지나가는 순서대로 표에 내려앉는다 ----
const PW = 1180, PITCH = 1330, RH = 92, TOP = 190;
const TOUR = [
  ['category', [['id', 50], ['name', 150], ['description', 520]]],
  ['member', [['id', 50], ['name', 150], ['email', 380], ['joined_at', 890]]],
  ['book', [['id', 50], ['title', 150], ['author', 710], ['price', 940]]],
  ['rental', [['id', 50], ['member_id', 170], ['book_id', 420], ['rented_at', 640], ['status', 920]]],
  ['review', [['id', 50], ['book_id', 170], ['rating', 390], ['content', 570]]],
];
const TOUR_DUR = 8.6;
const CAMS = [
  { cx: 520, cy: 330, rx: 16, ry: 30, rz: -6 },
  { cx: 1880, cy: 390, rx: 24, ry: 22, rz: -4 },
  { cx: 3230, cy: 420, rx: 34, ry: 4, rz: 1 },
  { cx: 4560, cy: 420, rx: 26, ry: -20, rz: 5 },
  { cx: 5960, cy: 350, rx: 16, ry: -27, rz: 5 },
];
/** 열쇠 자리마다 멈추지 않도록 Catmull-Rom 곡선으로 잇는다 */
function camAt(u) {
  const v = clamp(u) * (CAMS.length - 1), i = Math.min(Math.floor(v), CAMS.length - 2), f = v - i;
  const pick = k => CAMS[clamp(k, 0, CAMS.length - 1)];
  const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(pick);
  const spline = key => b[key] + 0.5 * f * (c[key] - a[key] + f * (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key] + f * (3 * (b[key] - c[key]) + d[key] - a[key])));
  return Object.fromEntries(Object.keys(b).map(k => [k, spline(k)]));
}
const cruise = bezier(0.3, 0.12, 0.7, 0.88);
const HOVER = 150, FALL_DUR = 0.95;
const rowLand = (k, j) => 1.15 + k * 1.5 + j * 0.09;
function floatText(cam, str, x, y, lift, o) {
  if (lift > 1.5) {
    const w = widthOf(str, o);
    cam.local(x + w / 2 + lift * 0.3, y + lift * 0.35, 0, () => softShape(() => T(str, 0, 0, { ...o, c: '#000', align: 'center' }), 5 + lift * 0.14, `rgba(10,30,22,${mix(0.5, 0.3, lift / HOVER)})`));
  }
  cam.text(str, x, y, { ...o, z: lift });
}
function tourTable(cam, [name, cols], k, t) {
  const rows = S[name], x0 = k * PITCH, h = TOP + rows.length * RH + 30;
  softShape(() => cam.panel(x0 + 10, 20, PW - 20, h - 10, { r: 26, fill: '#000' }), 60, 'rgba(4,18,13,.45)', 0, 24);
  cam.panel(x0, 0, PW, h, { r: 26 });
  cam.text(name, x0 + 50, 68, { size: 64, w: 800 });
  cam.text(`${KO[name]} ${rows.length}행`, x0 + PW - 50, 70, { size: 40, w: 600, c: C.muted, align: 'right' });
  cols.forEach(([key, x]) => cam.text(key, x0 + x, 146, { size: 28, w: 600, mono: true, c: C.muted }));
  rows.forEach((row, j) => {
    const y = TOP + j * RH, lift = HOVER * (1 - FALL(clamp((t - rowLand(k, j)) / FALL_DUR + 1)));
    cam.panel(x0 + 40, y - 1, PW - 80, 3, { r: 1, fill: C.rule });
    cols.forEach(([key, x], i) => floatText(cam, String(row[key]), x0 + x, y + RH / 2, lift,
      { size: 42, w: i === 1 ? 700 : 500, c: i ? C.ink : C.blue }));
  });
}
const grazeScene = {
  name: 'seed-tour', step: 4, dur: TOUR_DUR,
  captions: [[0, '부모 테이블부터 차례로 행을 넣습니다. category → member → book → rental → review']],
  term: [{ at: 0.3, cmd: 'sqlite3 library.db < sql/02_seed.sql' }],
  draw(t) {
    const u = cruise(t / TOUR_DUR), cam = space({ ...camAt(u), scale: 0.86, d: 1150, sy: 560 });
    TOUR.map((table, k) => ({ table, k })).filter(({ k }) => Math.abs(k - u * 4) < 2.2).forEach(({ table, k }) => tourTable(cam, table, k, t));
    // 얕은 초점: 가운데 타원만 선명하게 남긴다
    defocus(13, (c, w, h) => {
      c.save(); c.translate(w * 0.5, h * 0.52); c.scale(1, h / w);
      const m = c.createRadialGradient(0, 0, w * 0.24, 0, 0, w * 0.52);
      m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000');
      c.fillStyle = m; c.fillRect(-w, -w, w * 2, w * 2); c.restore();
    });
    const shade = g.createLinearGradient(0, 0, 0, 260);
    shade.addColorStop(0, C.bg); shade.addColorStop(0.6, 'rgba(31,78,65,.94)'); shade.addColorStop(1, 'rgba(31,78,65,0)');
    g.fillStyle = shade; g.fillRect(0, -40, W, 40 + 260);
  },
};

// ---- word-relay-filmstrip: 왼쪽 결과 표가 한 칸 넘어갈 때만 오른쪽 동사가 바뀐다 ----
const RELAY = [
  { verb: '고른다', q: 'Q01', group: '기본 조회', range: 'Q01~Q04', note: '2022년 이후 출간된 책', table: R.Q01[0], cols: [0, 1, 2, 3], xs: [36, 130, 480] },
  { verb: '잇는다', q: 'Q05', group: '조인', range: 'Q05~Q08', note: '대여 기록 + 회원 + 도서', table: R.Q05[0], cols: [0, 1, 2, 4], xs: [36, 170, 340] },
  { verb: '센다', q: 'Q10', group: '집계', range: 'Q09~Q11', note: '분류별 권수와 가격', table: R.Q10[0], cols: [0, 1, 2, 3], xs: [36, 430, 640], numeric: true },
  { verb: '고친다', q: 'Q13', group: '수정·삭제', range: 'Q13~Q14', note: '예정일이 지난 대여를 연체로', table: R.Q13[1], cols: [0, 1, 3, 4], xs: [36, 170, 400] },
];
const FILM = { x: 130, w: 860, h: 500, pitch: 580, mid: 610 };
const cutAt = i => 0.35 + i * 1.75;
function filmCard(r, i, pos) {
  const dist = Math.abs(i - pos), dark = i % 2 === 1, ink = dark ? C.card : C.ink, soft = dark ? C.line : C.muted;
  if (dist > 1.5) return;
  at(FILM.x + FILM.w / 2, FILM.mid + (i - pos) * FILM.pitch, { s: 1 - 0.06 * Math.min(1, dist) }, () => {
    const x = -FILM.w / 2, y = -FILM.h / 2, xs = [...r.xs, FILM.w - 36], first = r.cols.map(c => r.table.cols[c]);
    softShape(() => box(x, y, FILM.w, FILM.h, { r: 16, fill: '#000' }), 50, 'rgba(4,18,13,.4)', 0, 20);
    box(x, y, FILM.w, FILM.h, { r: 16, fill: dark ? C.term : C.card });
    T(r.q, x + 36, y + 52, { size: 40, w: 800, c: dark ? C.yellow : C.blue });
    T(r.note, x + 130, y + 54, { size: 28, w: 600, c: ink });
    T(`${r.table.rows.length}행`, x + FILM.w - 36, y + 54, { size: 28, w: 700, c: soft, align: 'right' });
    const place = k => ({ x: x + xs[k], align: k === 3 || (r.numeric && k) ? 'right' : 'left' });
    first.forEach((c, k) => T(c, place(k).x, y + 118, { size: 21, mono: true, c: soft, align: place(k).align }));
    r.table.rows.slice(0, 5).forEach((row, j) => {
      const ry = y + 176 + j * 64;
      line(x + 36, ry - 32, x + FILM.w - 36, ry - 32, { c: dark ? '#29473D' : C.rule, lw: 2 });
      r.cols.forEach((c, k) => T(r.numeric && k ? num(Number(row[c])) : row[c], place(k).x, ry, { size: 28, w: k === 3 || k === 1 ? 700 : 500, align: place(k).align,
        c: row[c] === 'OVERDUE' ? C.redSoft : ink }));
    });
    fade(0.68 * Math.min(1, dist), () => box(x, y, FILM.w, FILM.h, { r: 16, fill: C.bgDeep }));
  });
}
/** 이전 단어가 위로 빠진 뒤, 다음 단어가 한 글자씩 올라온다 */
function relayWord(t, x, y, size) {
  const i = RELAY.findLastIndex((_, k) => t >= cutAt(k)), h = size * 1.18;
  if (i < 0) return;
  g.save();
  g.beginPath(); g.rect(x - 10, y - h / 2, 720, h); g.clip();
  const old = RELAY[i - 1], out = clamp((t - cutAt(i)) / (8 * F)) ** 2;
  if (old && out < 1) T(old.verb, x, y - h * out, { size, w: 800, c: C.line });
  const next = RELAY[i + 1], dim = next ? P(t, cutAt(i + 1) - 10 * F, 10 * F, 'lin') : 0;
  let left = x;
  [...RELAY[i].verb].forEach((ch, k) => {
    const p = P(t, cutAt(i) + (7 + k * 1.2) * F, 16 * F);
    if (p > 0) T(ch, left, y + h * (1 - p), { size, w: 800, c: mixHex(C.yellow, C.line, dim) });
    left += widthOf(ch, { size, w: 800 });
  });
  g.restore();
}
const relayScene = {
  name: 'query-relay', step: 6, dur: cutAt(RELAY.length) + 0.5,
  captions: [[0, '쿼리 15개를 네 가지 일로 묶어, 실제 결과 표와 함께 먼저 훑어봅니다.']],
  draw(t) {
    const pos = RELAY.reduce((sum, _, i) => (i ? sum + STEP(clamp((t - cutAt(i) + 10 * F) / (22 * F))) : 0), 0);
    RELAY.forEach((r, i) => filmCard(r, i, pos));
    [[0, 330], [H, 900]].forEach(([from, to]) => {
      const veil = g.createLinearGradient(0, from, 0, to);
      veil.addColorStop(0, C.bg); veil.addColorStop(from ? 0.25 : 0.5, C.bg); veil.addColorStop(1, 'rgba(31,78,65,0)');
      g.fillStyle = veil; g.fillRect(100, Math.min(from, to), 920, Math.abs(to - from));
    });
    const i = Math.max(0, RELAY.findLastIndex((_, k) => t >= cutAt(k))), x = 1140, size = 150, lh = 172;
    const next = i + 1 < RELAY.length ? P(t, cutAt(i + 1) - 6 * F, 6 * F, 'io') : 0;
    const drawn = P(t, cutAt(i) + 10 * F, 16 * F) * (1 - next);
    line(1020, FILM.mid, 1020 + 84 * drawn, FILM.mid, { c: C.yellow, lw: 5, p: drawn > 0.02 ? 1 : 0 });
    T('SQL로', x, FILM.mid - lh / 2, { size, w: 800, c: C.card });
    relayWord(t, x, FILM.mid + lh / 2, size);
    const side = P(t, cutAt(i) + 7 * F, 0.4) * (1 - next);
    fade(side, () => {
      T(`0${i + 1} / 0${RELAY.length}`, x + 6, FILM.mid - lh - 60, { size: 30, w: 700, mono: true, c: C.pale });
      T(`${RELAY[i].group} ${RELAY[i].range}`, x + 6, FILM.mid + lh + 60, { size: 38, w: 600, c: C.pale });
    });
  },
};
