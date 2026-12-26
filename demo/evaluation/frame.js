// 질문 화면, 머리말, 자막, 진행 표시와 답변 장면이 함께 쓰는 도구.
// 움직임은 video-shotcraft(Apache-2.0)의 샷 레시피를 따른다. 괄호 안이 레시피 이름이다.
const S = D.seed.rows, R = D.results;
const byId = (rows, id) => rows.find(r => r.id === id);
const KO = { category: '도서 분류', book: '도서', member: '회원', rental: '대여 기록', review: '리뷰' };
const QUESTIONS = EVALUATION.filter(s => s.question);
const GROUPS = [...new Set(QUESTIONS.map(s => s.group))].map(name => ({ name, items: QUESTIONS.filter(s => s.group === name) }));
const X0 = 130, X1 = 1790, FULL = X1 - X0;
const HOT = '#FFE68F', SOFT = '#DCE7E1';

/** 폭에 맞춰 낱말 단위로 줄을 나눈다 */
function wrap(str, max, o) {
  return str.split(' ').reduce((rows, word) => {
    const last = rows.at(-1), next = last ? `${last} ${word}` : word;
    return !last || widthOf(next, o) <= max ? [...rows.slice(0, -1), next] : [...rows, word];
  }, ['']);
}
/** 정한 줄 수에 들어가는 가장 큰 글자로 줄을 나눈다 */
function fitLines(str, sizes, max, rows, o) {
  for (const size of sizes) {
    const lines = wrap(str, max, { ...o, size });
    if (lines.length <= rows && lines.every(l => widthOf(l, { ...o, size }) <= max)) return { size, lines };
  }
  throw new Error(`글이 너무 깁니다: ${str}`);
}
/** 폭을 넘으면 글자를 줄여 한 줄로 쓴다 */
function L(str, x, y, max, o = {}) {
  const size = o.size || 30, w = widthOf(str, o);
  T(str, x, y, { ...o, size: w > max ? (size * max) / w : size });
}
const rise = (t, when, fn, move = 26, d = 0.5) => { const p = P(t, when, d); at(0, (1 - p) * move, { a: p }, fn); };
/** 지금 설명하는 답변의 차례. 시작 전이면 -1 */
const turnOf = (t, b) => b.filter(x => t >= x).length - 1;
/** begin과 end 사이에만 보인다 */
const during = (t, begin, end, fn) => { if (t >= begin && t < end) fade(P(t, begin, 0.4) * (1 - P(t, end - 0.3, 0.3, 'in')), fn); };
/** 책상에서 들어 올린 카드. 그림자가 높이를 보여 준다 (element-body-moves) */
function lifted(x, y, w, h, lift, fn, o = {}) {
  at(x + w / 2, y + h / 2 - 10 * lift, { s: 1 + 0.035 * lift }, () => {
    softShape(() => box(-w / 2, -h / 2, w, h, { r: 14, fill: '#000' }), 10 + 46 * lift, `rgba(4,18,13,${mix(0.32, 0.42, lift)})`, 0, 4 + 30 * lift);
    paper(-w / 2, -h / 2, w, h, { r: 14, ...o });
    at(-w / 2, -h / 2, {}, fn);
  });
}
/** 유리 알약 모양 명령 창 (glass-pill-dictation-typing) */
function pill(x, y, w, h, t, when, { cmd, out, prompt = '$', err }) {
  const e = { at: when, cmd }, p = P(t, when - 0.5, 0.4);
  at(0, (1 - p) * 30, { a: p }, () => {
    glassPill(x, y, w, h, terminalGlow([{ ...e, ready: true }], t));
    const left = x + 56, x0 = left + widthOf(`${prompt} `, { size: 28, w: 700, mono: true }), room = x + w - 56 - x0;
    const size = Math.min(28, (28 * room) / widthOf(cmd, { size: 28, mono: true })), y1 = out ? y + h * 0.33 : y + h / 2;
    const typed = cmd.slice(0, Math.floor(clamp((t - when) / typeTime(e)) * cmd.length + 1e-6));
    T(prompt, left, y1, { size: 28, w: 700, mono: true, c: C.line });
    T(typed, x0, y1, { size, mono: true, c: '#FFFFFF' });
    if (typed.length < cmd.length) box(x0 + widthOf(typed, { size, mono: true }) + 3, y1 - 17, 14, 34, { r: 2, fill: C.yellow });
    if (out) fade(P(t, when + typeTime(e) + 0.2, 0.3), () => L(out, left, y + h * 0.68, w - 112, { size: 27, mono: true, c: err ? C.redSoft : C.yellow }));
  });
}
/** 뒤집히며 값이 바뀌는 칸 */
function flip(from, to, x, y, p, o = {}) {
  g.save(); g.translate(x, y); g.scale(1, Math.max(0.02, Math.abs(Math.cos(p * Math.PI))));
  T(p < 0.5 ? from : to, 0, 0, o);
  g.restore();
}
function cross(x, y, r, p, c = C.red, lw = 8) {
  line(x - r, y - r, x + r, y + r, { c, lw, p: clamp(p * 2) });
  line(x + r, y - r, x - r, y + r, { c, lw, p: clamp(p * 2 - 1) });
}

// ---- 질문 화면: 번호가 먼저 서고 질문이 한 글자씩 찍힌 뒤 (typewriter-moves), 통째로 줄어 위쪽 이름표가 된다 (title-demote-to-label) ----
const TYPE_AT = 0.5, TYPE_SPEED = 42; // 1초에 찍는 글자 수
const DEMOTE = bezier(0.6, 0, 0.18, 1), DEMOTE_DUR = 0.87;
const CARD_GONE = 0.625; // 줄어드는 정도(0~1)가 이만큼이면 질문 카드가 완전히 사라진다. 이름표와 답변은 그 뒤에 나타난다
const ASK_Y = 540;
function questionBig(scene, t) {
  const { size, lines } = fitLines(scene.question, [68, 62, 56], FULL, 3, { w: 700 });
  const shown = Math.floor((t - TYPE_AT) * TYPE_SPEED);
  rise(t, 0.05, () => T(`항목 ${scene.id[0]}  ${scene.group}`, X0, 200, { size: 38, w: 600, c: C.pale }));
  rise(t, 0.12, () => T(scene.id, X0 - 6, 345, { size: 210, w: 800, c: C.yellow }), 60);
  lines.reduce((used, row, i) => {
    const part = row.slice(0, clamp(shown - used, 0, row.length)), y = ASK_Y + i * size * 1.42;
    T(part, X0, y, { size, w: 700, c: C.card });
    if (shown >= used && shown < used + row.length) box(X0 + widthOf(part, { size, w: 700 }) + 6, y - size * 0.5, 6, size, { r: 3, fill: C.yellow });
    return used + row.length + 1;
  }, 0);
}
function questionLabel(scene) {
  const w = tag(scene.id, X0, 82, { size: 36 }), x = X0 + w + 26;
  const { size, lines } = fitLines(scene.question, [36, 34, 32, 30], X1 - x, 2, { w: 700 });
  lines.forEach((row, i) => T(row, x, 83 + (i - (lines.length - 1) / 2) * size * 1.35, { size, w: 700, c: C.card }));
}
/** 질문 15개 중 어디인지: 항목마다 한 칸씩 띄운다 */
function progress(scene, t, y) {
  const gap = 8, wide = 30, unit = (FULL - 170 - wide * (GROUPS.length - 1) - gap * (QUESTIONS.length - GROUPS.length)) / QUESTIONS.length;
  const now = QUESTIONS.indexOf(scene);
  QUESTIONS.reduce((x, q, i) => {
    box(x, y - 4, unit, 8, { r: 4, fill: i < now ? C.line : 'rgba(143,181,166,.3)' });
    if (i === now) box(x, y - 4, Math.max(8, unit * clamp(t / scene.dur)), 8, { r: 4, fill: C.yellow });
    return x + unit + (QUESTIONS[i + 1]?.group === q.group ? gap : wide);
  }, X0);
  T(`${now + 1} / ${QUESTIONS.length}`, X1, y, { size: 28, w: 700, c: C.pale, align: 'right' });
}
const FOOT = 900;
function captions(scene, t) {
  const i = scene.lines.findLastIndex(l => t >= l.at);
  if (i < 0) return;
  const { size, lines } = fitLines(scene.lines[i].text, [38, 36, 34], FULL, 2, { w: 600 });
  at(0, 0, { a: P(t, scene.lines[i].at, 0.3) }, () => lines.forEach((row, k) =>
    T(row, X0, FOOT + 57 + (k - (lines.length - 1) / 2) * size * 1.3, { size, w: 600, c: C.card })));
}
function footer(scene, t, a) {
  fade(a, () => {
    g.fillStyle = C.bgDeep; g.fillRect(0, FOOT, W, H - FOOT);
    captions(scene, t);
  });
}
const sourceText = scene => [scene.basis.length ? `근거  ${scene.basis.join(' · ')}` : '', scene.note].filter(Boolean).join('   |   ');

function drawItem(scene, answer, t) {
  const p = DEMOTE(clamp((t - scene.ask) / DEMOTE_DUR)), b = scene.lines.map(l => l.at);
  g.fillStyle = mixHex(C.bgDeep, C.bg, p); g.fillRect(0, 0, W, H);
  const out = 1 - P(t, scene.dur - 0.35, 0.35, 'in');
  if (p < 1) at(mix(0, X0 * 0.62, p), mix(0, -30, p), { s: mix(1, 0.34, p), a: 1 - clamp(p / CARD_GONE) }, () => questionBig(scene, t));
  const next = clamp((p - CARD_GONE) / (0.9 - CARD_GONE)) * out;
  fade(next, () => questionLabel(scene));
  if (next > 0) fade(next, () => answer(t, b));
  footer(scene, t, p * out);
  fade(p * out, () => T(sourceText(scene), X0, 1008 + 2, { size: 23, w: 500, c: C.line }));
  progress(scene, t, 1050);
}
