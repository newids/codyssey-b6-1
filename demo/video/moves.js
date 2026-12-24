// 움직임 모음. video-shotcraft(Apache-2.0)의 샷 레시피를 캔버스용으로 다시 구현했다.
// 여기 함수도 모두 시간만의 함수다. 프레임 수치는 30fps 기준이라 F를 곱해 초로 바꾼다.
const F = 1 / 30;
const WARM = '255,210,63', APRICOT = '255,184,112';

/** CSS cubic-bezier와 같은 곡선. y가 1을 넘으면 과하게 갔다가 돌아온다 */
function bezier(x1, y1, x2, y2) {
  const at1 = (a, b, u) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  return x => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (at1(x1, x2, m) < x) lo = m; else hi = m; }
    return at1(y1, y2, (lo + hi) / 2);
  };
}
const FALL = bezier(0.5, 0.05, 0.6, 1);
const FLY = bezier(0.45, 0.05, 0.25, 1.12);
const STEP = bezier(0.6, 0, 0.15, 1);
const smooth = p => { const u = clamp(p); return u * u * (3 - 2 * u); };
const mixHex = (a, b, p) => {
  const v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = v(a), B = v(b);
  return `rgb(${A.map((c, i) => Math.round(mix(c, B[i], clamp(p)))).join(',')})`;
};

/** 도형과 같은 모양의 흐린 그림자만 남긴다. 본체는 화면 밖에 그린다 */
const OFFSCREEN = 6000;
function softShape(shape, blur, color, dx = 0, dy = 0) {
  const m = g.getTransform();
  g.save();
  g.shadowColor = color; g.shadowBlur = blur; g.shadowOffsetX = OFFSCREEN + dx; g.shadowOffsetY = dy;
  g.setTransform(m.a, m.b, m.c, m.d, m.e - OFFSCREEN, m.f);
  shape();
  g.restore();
}

// ---- 화면 일부를 흐리게 ----
const lens = document.createElement('canvas');
const lensG = lens.getContext('2d');
/** 지금까지 그린 화면을 축소·블러해 mask(ctx, w, h)가 남긴 부분만 되덮는다 */
function defocus(radius, mask) {
  const k = 4;
  lens.width = W / k; lens.height = H / k;
  lensG.filter = `blur(${radius / k}px)`;
  lensG.drawImage(canvas, 0, 0, W / k, H / k);
  lensG.filter = 'none';
  if (mask) { lensG.globalCompositeOperation = 'destination-in'; mask(lensG, W / k, H / k); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lens, 0, 0, W, H); g.restore();
}

// ---- vertical-word-roll-blur-cycle ----
const rollCurve = u => 0.7 * (1 - (1 - u) ** 5) + 0.3 * (1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2);
/** 세로로만 번지는 흐림: 위아래로 어긋난 사본을 겹친다 */
function smearY(blur, a, fn) {
  if (blur < 0.4) { at(0, 0, { a }, fn); return; }
  const n = 7;
  for (let i = 0; i < n; i++) at(0, ((i - 3) / 3) * blur * 1.8, { a: a * [0.08, 0.15, 0.22, 0.26, 0.22, 0.15, 0.08][i] }, fn);
}
/** starts의 각 시각에 한 줄씩 굴러 올라간다. 가운데 줄만 선명하고 강조색이다 */
function wordRoll(words, x, y, t, starts, { size = 60, row = 88, w = 420 } = {}) {
  const pos = u => starts.reduce((sum, s) => sum + rollCurve(clamp((u - s) / (16.5 * F))), 0);
  const p = pos(t), speed = Math.abs(pos(t + F / 2) - pos(t - F / 2)) * row;
  g.save();
  g.beginPath(); g.rect(x - 10, y - row * 1.5, w, row * 3); g.clip();
  words.forEach((word, i) => {
    const d = Math.abs(i - p);
    if (d > 1.9) return;
    const blur = (d < 1 ? 3 * d : 3 + 2 * Math.min(d - 1, 1)) + Math.min(8, speed * 0.2);
    const a = d < 1 ? 1 - 0.65 * d : Math.max(0, 0.35 - 0.33 * (d - 1));
    at(x, y + (i - p) * row, {}, () => {
      g.scale(1, 1 - 0.14 * Math.min(1, d / 1.4));
      smearY(blur, a, () => T(word, 0, 0, { size, w: 800, c: mixHex(C.line, C.yellow, 1 - 2.4 * d) }));
    });
  });
  g.restore();
}

// ---- typewriter-moves: 치고, 망설이고, 지우고, 더 빨리 고쳐 친다 ----
function retype(wrong, right, x, y, t, { size = 60, c = C.card, hot = C.yellow } = {}) {
  const pause = wrong.length * 2 * F, erase = pause + 16 * F, again = erase + wrong.length * 1.5 * F;
  const done = again + right.length * 1.5 * F;
  if (t < 0) return;
  const text = t < erase ? wrong.slice(0, Math.floor(t / (2 * F)) + 1)
    : t < again ? wrong.slice(0, wrong.length - Math.floor((t - erase) / (1.5 * F)))
      : right.slice(0, Math.floor((t - again) / (1.5 * F)) + 1);
  T(text, x, y, { size, w: 800, c: t < again ? c : hot });
  const idle = t >= pause && t < erase ? t - pause : t >= done ? t - done : -1;
  if (idle < 0 || (idle < 16 * F && Math.floor(idle / (4 * F)) % 2 === 0)) {
    box(x + widthOf(text, { size, w: 800 }) + 8, y - size * 0.52, 7, size * 1.02, { r: 3, fill: C.yellow });
  }
}
const retypeLength = (wrong, right) => (wrong.length * 3.5 + 16 + right.length * 1.5) * F;

// ---- list-stack-press ----
/** 주행거리계처럼 이어서 구르는 숫자 한 자리 */
function digitRoll(pos, x, y, size, c) {
  const row = size * 1.12, w = widthOf('0', { size, w: 800 });
  g.save();
  g.beginPath(); g.rect(x - 4, y - row / 2, w + 12, row); g.clip();
  for (let n = Math.floor(pos); n <= Math.ceil(pos); n++) T(n % 10, x + w / 2, y + (n - pos) * row, { size, w: 800, c, align: 'center' });
  g.restore();
  return w;
}

// ---- integration-hub-map: 관을 따라 흐르는 빛 ----
function comet(x1, y1, x2, y2, flow, phase) {
  const L = Math.hypot(x2 - x1, y2 - y1), tail = 54, head = (flow * 138 + phase) % (L + tail);
  for (let i = 0; i < 9; i++) {
    const a = clamp(head - i * 6, 0, L), b = clamp(head - (i + 1) * 6, 0, L);
    if (a <= b) continue;
    g.save(); g.globalAlpha *= 1 - i / 9;
    line(mix(x1, x2, b / L), mix(y1, y2, b / L), mix(x1, x2, a / L), mix(y1, y2, a / L), { c: C.yellow, lw: 9 - i * 0.5 });
    g.restore();
  }
}

// ---- glass-pill-dictation-typing: 기다릴 때 빛나고, 글자가 들어오면 빛이 물러난다 ----
function glassPill(x, y, w, h, glow) {
  at(x + w * 0.84, y + h / 2, {}, () => {
    g.scale(1, 0.32); // 위쪽 장면의 흰 카드에 번지지 않게 납작하게 편다
    const sun = g.createRadialGradient(0, 0, 0, 0, 0, 520);
    sun.addColorStop(0, `rgba(${WARM},${0.6 * glow})`); sun.addColorStop(1, `rgba(${WARM},0)`);
    g.fillStyle = sun; g.fillRect(-520, -520, 1040, 1040);
  });
  const r = h / 2;
  softShape(() => box(x, y, w, h, { r, fill: '#000' }), 44, 'rgba(6,20,15,.5)', 0, 16);
  g.save();
  g.beginPath(); g.roundRect(x, y, w, h, r); g.clip();
  defocus(22);
  const fill = (stops, x2, y2) => {
    const grad = g.createLinearGradient(x, y, x2, y2);
    stops.forEach(([o, c]) => grad.addColorStop(o, c));
    g.fillStyle = grad; g.fillRect(x, y, w, h);
  };
  fill([[0, 'rgba(16,42,34,.80)'], [1, 'rgba(9,28,22,.90)']], x, y + h);
  fill([[0, `rgba(${WARM},0)`], [0.38, `rgba(${WARM},${0.12 * glow})`], [0.78, `rgba(${WARM},${0.5 * glow})`], [1, `rgba(${APRICOT},${0.92 * glow})`]], x + w, y);
  g.restore();
  box(x, y, w, h, { r, stroke: 'rgba(255,255,255,.24)', lw: 1.5 });
}
function enterKey(x, y, glow) {
  g.save();
  g.beginPath(); g.arc(x, y, 44, 0, Math.PI * 2);
  g.fillStyle = `rgba(${WARM},${glow})`; g.fill();
  g.lineWidth = 2; g.strokeStyle = `rgba(255,255,255,${0.3 * (1 - glow)})`; g.stroke();
  g.strokeStyle = mixHex(C.pale, C.ink, glow); g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x + 16, y - 15); g.lineTo(x + 16, y + 5); g.lineTo(x - 15, y + 5);
  g.moveTo(x - 4, y - 7); g.lineTo(x - 16, y + 5); g.lineTo(x - 4, y + 17); g.stroke();
  g.restore();
}
const typeTime = e => Math.min(0.9, e.cmd.length / 60);
function terminalGlow(entries, t) {
  if (t < entries[0].at && entries[0].ready) return 1;
  return entries.reduce((m, e) => Math.max(m, t < e.at ? smooth((t - e.at + 0.4) / 0.4) : 1 - smooth((t - e.at) / typeTime(e))), 0);
}
/** 아래 터미널: 입력한 명령과 실제 출력. entries: {at, cmd, out, err, prompt, ready} */
function terminal(entries, t, a = 1, pop = 1) {
  const x = 130, y = 895, w = 1660, h = 145, left = 192, right = 1656;
  at(960, y + h / 2, { a, s: mix(1.15, 1, pop) }, () => at(-960, -(y + h / 2), {}, () => {
    const glow = terminalGlow(entries, t);
    glassPill(x, y, w, h, glow);
    enterKey(x + w - 72, y + h / 2, glow);
    const e = [...entries].reverse().find(v => t >= v.at);
    const prompt = (e || entries[0]).prompt || '$';
    T(prompt, left, 940, { size: 28, w: 700, mono: true, c: C.line });
    const x0 = left + widthOf(`${prompt} `, { size: 28, w: 700, mono: true });
    if (!e) { if (entries[0].ready) box(x0, 923, 15, 34, { r: 2, fill: C.yellow }); return; }
    const fit = (str, room) => Math.min(28, Math.floor((280 * room) / widthOf(str, { size: 28, mono: true })) / 10);
    const size = fit(e.cmd, right - x0), n = Math.floor(clamp((t - e.at) / typeTime(e)) * e.cmd.length + 1e-6);
    const typed = e.cmd.slice(0, n);
    T(typed, x0, 940, { size, mono: true, c: '#FFFFFF' });
    if (n < e.cmd.length) box(x0 + widthOf(typed, { size, mono: true }) + 3, 923, 15, 34, { r: 2, fill: C.yellow });
    if (e.out && t > e.at + typeTime(e) + (e.wait || 0.15)) {
      T(e.out, left, 995, { size: fit(e.out, right - left), mono: true, c: e.err ? C.redSoft : C.yellow });
    }
  }));
}
