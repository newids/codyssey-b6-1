// 장면을 이어 붙인다. 렌더러(scripts/render_motion.py)는 window.renderAt(초)로 원하는 프레임을 그린다.
const ANSWERS = {
  '1-1': answerTables, '1-2': answerForeignKeys, '1-3': answerRows, '1-4': answerQueries, '1-5': answerFiles,
  '2-1': answerSplit, '2-2': answerMeaning, '2-3': answerTypes, '2-4': answerIndex,
  '3-1': answerExcel, '3-2': answerKeys, '3-3': answerJoins, '3-4': answerGroups,
  '4-1': answerHardQuery, '4-2': answerTrouble,
};
const DURATION = SOUND.duration;

function renderAt(sec) {
  const time = clamp(sec, 0, DURATION - 0.001), scene = EVALUATION.findLast(s => time >= s.start), t = time - scene.start;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  if (scene.question) { drawItem(scene, ANSWERS[scene.id], t); return; }
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  const last = scene.id === 'outro', out = last ? 1 : 1 - P(t, scene.dur - 0.35, 0.35, 'in');
  fade(out, () => (last ? drawOutro : drawIntro)(t));
  footer(scene, t, out);
}
window.renderAt = renderAt;
window.DURATION = DURATION;
window.SCENE_STARTS = EVALUATION.map(s => ({ name: s.id, start: s.start, dur: s.dur }));

// 브라우저에서 열면 소리 없이 재생한다: 스페이스 = 일시정지, ← → = 5초 이동, ?t=초 로 시작 위치
const params = new URLSearchParams(location.search);
if (!params.has('render')) {
  let now = Number(params.get('t')) || 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, last = performance.now();
  const tick = ts => {
    if (playing) now = Math.min(DURATION, now + (ts - last) / 1000);
    last = ts;
    renderAt(now);
    requestAnimationFrame(tick);
  };
  addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); playing = !playing; }
    if (e.code === 'ArrowRight') now = clamp(now + 5, 0, DURATION);
    if (e.code === 'ArrowLeft') now = clamp(now - 5, 0, DURATION);
  });
  document.fonts.ready.then(() => requestAnimationFrame(tick));
}
