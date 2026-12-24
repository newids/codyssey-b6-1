// 그리기 도구 모음. 모든 화면은 시간 t만의 함수라서 어느 시점이든 똑같이 다시 그릴 수 있다.
const W = 1920, H = 1080;
const canvas = document.getElementById('stage');
const g = canvas.getContext('2d');
const D = window.DATA;

const C = {
  bg: '#1F4E41', bgDeep: '#173C32', line: '#8FB5A6', pale: '#C9DED5',
  card: '#F7F9F5', ink: '#13211C', muted: '#5A6B64', rule: '#D5DDD8',
  yellow: '#FFD23F', red: '#D9341F', redSoft: '#FF9C8A', blue: '#2746C4', term: '#0E241D',
};
const SANS = 'Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const MONO = 'Menlo, Consolas, "DejaVu Sans Mono", "Apple SD Gothic Neo", Pretendard, "Noto Sans KR", monospace';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, p) => a + (b - a) * p;
const EASE = {
  out: p => 1 - (1 - p) ** 4,
  io: p => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2),
  in: p => p ** 3,
  lin: p => p,
};
/** 시각 a에 시작해 d초 동안 0→1로 진행한 정도 */
const P = (t, a, d = 0.6, e = 'out') => EASE[e](clamp((t - a) / d));
const num = n => Math.round(n).toLocaleString('en-US');

/** 이동·확대·회전·투명도를 적용한 좌표계 안에서 fn을 그린다 */
function at(x, y, { s = 1, r = 0, a = 1 } = {}, fn) {
  if (a <= 0.003) return;
  g.save();
  g.translate(x, y); g.rotate(r); g.scale(s, s);
  g.globalAlpha *= a;
  fn();
  g.restore();
}
const fade = (a, fn) => at(0, 0, { a }, fn);

function setFont({ size = 30, w = 500, mono = false }) {
  g.font = `${w} ${size}px ${mono ? MONO : SANS}`;
}
function T(str, x, y, o = {}) {
  setFont(o);
  g.fillStyle = o.c || C.ink;
  g.textAlign = o.align || 'left';
  g.textBaseline = 'middle';
  g.fillText(String(str), x, y);
}
function widthOf(str, o = {}) { setFont(o); return g.measureText(String(str)).width; }

function box(x, y, w, h, { r = 10, fill, stroke, lw = 2, dash } = {}) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) {
    g.save(); g.setLineDash(dash || []); g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); g.restore();
  }
}
/** 도서 목록 카드 한 장 */
const paper = (x, y, w, h, o = {}) => box(x, y, w, h, { fill: C.card, ...o });

function line(x1, y1, x2, y2, { c = C.pale, lw = 4, p = 1, dash } = {}) {
  if (p <= 0) return;
  g.save();
  g.setLineDash(dash || []); g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(mix(x1, x2, p), mix(y1, y2, p)); g.stroke();
  g.restore();
}
function check(x, y, size, p, c = C.yellow, lw = 6) {
  if (p <= 0) return;
  const a = clamp(p * 3), b = clamp((p * 3 - 1) / 2);
  g.save();
  g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - size * 0.5, y);
  g.lineTo(x - size * 0.5 + size * 0.35 * a, y + size * 0.35 * a);
  if (b > 0) g.lineTo(x - size * 0.15 + size * 0.7 * b, y + size * 0.35 - size * 0.8 * b);
  g.stroke(); g.restore();
}
/** 고무도장: 크게 내려와 찍힌다 */
function stamp(str, x, y, t, when, { c = C.red, size = 44, r = -0.09 } = {}) {
  const p = P(t, when, 0.22, 'in');
  if (t < when) return;
  at(x, y, { s: mix(1.9, 1, p), r, a: p }, () => {
    const w = widthOf(str, { size, w: 800 }) + size * 0.9;
    box(-w / 2, -size * 0.8, w, size * 1.6, { r: 8, stroke: c, lw: 5, fill: 'rgba(247,249,245,.92)' });
    T(str, 0, 2, { size, w: 800, c, align: 'center' });
  });
}
function tag(str, x, y, { fill = C.yellow, c = C.ink, size = 24, align = 'left' } = {}) {
  const w = widthOf(str, { size, w: 700 }) + size;
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  box(left, y - size * 0.8, w, size * 1.6, { r: 6, fill });
  T(str, left + w / 2, y + 1, { size, w: 700, c, align: 'center' });
  return w;
}
/** 큰 숫자 + 단위 */
function stat(value, unit, x, y, { size = 120, c = C.card, label } = {}) {
  T(value, x, y, { size, w: 800, c });
  const w = widthOf(value, { size, w: 800 });
  T(unit, x + w + 12, y + size * 0.2, { size: size * 0.4, w: 700, c });
  if (label) T(label, x + 4, y - size * 0.72, { size: 30, w: 600, c: C.pale });
}

const STEPS = ['환경 준비', '주제와 테이블 설계', '스키마 작성', '샘플 데이터 입력', '제약조건 동작 확인',
  '핵심 쿼리 15개', '보너스 과제', '실행 결과 저장', '최종 검증과 제출'];

function hud(step, caption, capP, a) {
  fade(a, () => {
    T(`Step ${step}`, 130, 74, { size: 54, w: 800, c: C.yellow });
    const w = widthOf(`Step ${step}`, { size: 54, w: 800 });
    T(STEPS[step - 1], 130 + w + 24, 74, { size: 54, w: 800, c: C.card });
    at(130, 134, { a: capP }, () => T(caption, 0, 0, { size: 31, w: 500, c: C.pale }));
    STEPS.forEach((_, i) => {
      const x = 1790 - (9 - i) * 52 + 6, n = i + 1;
      box(x, 52, 44, 44, n < step ? { r: 8, fill: C.pale } : n === step ? { r: 8, fill: C.yellow } : { r: 8, stroke: C.line });
      T(n, x + 22, 75, { size: 24, w: 700, align: 'center', c: n <= step ? C.ink : C.pale });
    });
  });
}
