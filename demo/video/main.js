// 장면을 이어 붙이고 재생한다. 렌더러는 window.renderAt(초)로 원하는 프레임을 그린다.
const SCENES = [introScene, envScene, designScene, schemaScene, grazeScene, seedScene, constraintScene,
  relayScene, shelfScene, joinTableScene, joinMemberScene, aggregateScene, changeScene, indexScene,
  bonusScene, saveScene, verifyScene, outroScene]
  .reduce((list, s) => [...list, { ...s, start: list.length ? list.at(-1).start + list.at(-1).dur : 0 }], []);
const DURATION = SCENES.at(-1).start + SCENES.at(-1).dur;

function renderAt(sec) {
  const time = clamp(sec, 0, DURATION - 0.001);
  const i = SCENES.findIndex(s => time < s.start + s.dur);
  const s = SCENES[i], prev = SCENES[i - 1], next = SCENES[i + 1];
  const t = time - s.start;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);

  const enter = s.joinPrev ? 1 : P(t, 0, 0.45);
  const leave = next && !next.joinPrev ? P(t, s.dur - 0.3, 0.3, 'in') : 0;
  at(0, mix(24, 0, enter) - 18 * leave, { a: enter * (1 - leave) }, () => s.draw(t));

  if (s.step) {
    const cap = [...s.captions].reverse().find(c => t >= c[0]) || s.captions[0];
    const hudIn = prev && prev.step ? 1 : P(t, 0, 0.5);
    const hudOut = next && next.step ? 1 : 1 - P(t, s.dur - 0.3, 0.3);
    hud(s.step, cap[1], P(t, cap[0], 0.4), hudIn * hudOut);
    const termIn = prev && prev.term ? 1 : P(t, 0, s.popTerm ? 2 * F : 0.4, 'lin');
    const termOut = next && next.term ? 1 : 1 - P(t, s.dur - 0.3, 0.3);
    if (s.term) terminal(s.term, t, termIn * termOut, s.popTerm ? P(t, 0, 20 * F) : 1);
  }
}

window.renderAt = renderAt;
window.DURATION = DURATION;
window.SCENE_STARTS = SCENES.map(s => ({ name: s.name, step: s.step || 0, start: s.start, dur: s.dur }));

// 브라우저에서 열면 자동 재생: 스페이스 = 일시정지, ← → = 5초 이동
const params = new URLSearchParams(location.search);
if (!params.has('render')) {
  let now = Number(params.get('t')) || 0;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = performance.now();
  const tick = ts => {
    if (playing) now = Math.min(DURATION, now + (ts - last) / 1000);
    last = ts;
    renderAt(now);
    requestAnimationFrame(tick);
  };
  addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); if (now >= DURATION) now = 0; playing = !playing || now === 0; }
    if (e.code === 'ArrowRight') now = clamp(now + 5, 0, DURATION);
    if (e.code === 'ArrowLeft') now = clamp(now - 5, 0, DURATION);
  });
  document.fonts.ready.then(() => requestAnimationFrame(tick));
}
