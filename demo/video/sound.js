// 효과음 시간표. 화면과 같은 상수에서 시각을 계산하므로 장면을 고쳐도 소리가 따라온다.
// 소리는 scripts/motion_sound.py가 합성한다. 신호: {t: 초, name, g: 크기, p: 반음, pan: -1~1}
const cue = (t, name, g = 1, p = 0, pan = 0) => ({ t, name, g, p, pan });
const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const climb = i => PENTA[Math.min(i, PENTA.length - 1)];
const across = (i, n) => mix(-0.6, 0.6, n > 1 ? i / (n - 1) : 0.5);

/** 터미널: 글자가 찍히는 동안 자판 소리, 다 치면 엔터 */
function termCues(entries = []) {
  return entries.filter(e => e.at >= 0).flatMap(e => {
    const span = typeTime(e), n = Math.max(2, Math.round(span / 0.075));
    return [...series(n, i => cue(e.at + (i * span) / n, 'key', 0.7 + 0.3 * ((i * 7) % 5) / 4, ((i * 5) % 7) - 3, -0.15)),
      cue(e.at + span, 'enter', 1, 0, 0.35)];
  });
}
/** 문을 통과하거나 막히는 값 */
const gateCues = lanes => lanes.flatMap(l => [cue(l.when + 0.6, 'slide', 0.8),
  ...(l.ok ? [cue(l.when + 1.3, l.good ? 'good' : 'warn')] : [cue(l.when + 1.3, 'deny'), cue(l.when + 1.58, 'stamp', 0.8, 0, -0.2)])]);
const retypeCues = () => {
  const erase = RETYPE_AT + (WRONG.length * 2 + 16) * F, again = erase + WRONG.length * 1.5 * F;
  return [...series(WRONG.length, i => cue(RETYPE_AT + i * 2 * F, 'key')), ...series(WRONG.length, i => cue(erase + i * 1.5 * F, 'key', 0.7, -5)),
    ...series(RIGHT.length, i => cue(again + i * 1.5 * F, 'key', 1, 2))];
};

const SCENE_CUES = {
  intro: () => [...[1.5, 2.5, 3.5].map((t, i) => cue(t, 'slide', 0.7, climb(i))), ...series(STEPS.length, i => cue(1.6 + i * 0.16, 'tick', 0.6, climb(i), across(i % 2, 2)))],
  env: () => [cue(1.9, 'good', 0.8), cue(3.6, 'good', 0.8, 5)],
  design: () => [...retypeCues(), cue(FLIP_AT, 'whoosh'), ...series(4, i => cue(CARDS_AT + 0.05 + i * 0.05, 'pop', 0.7, climb(i), across(i, 4))), cue(LINKS_AT + 0.2, 'good')],
  schema: () => ORDER.map((_, i) => cue(madeAt(i), 'land', 1, climb(i), across(i, 5))),
  'seed-tour': () => TOUR.flatMap(([name], k) => S[name].map((_, j) => cue(rowLand(k, j), 'paper', 0.8, (j % 5) - 2, across(j, S[name].length)))),
  seed: () => [...ORDER.map((_, i) => cue(seedAt(i), 'pop', 0.8, climb(i), across(i, 5))), cue(3.5, 'ping'), cue(3.9, 'ping', 1, -3)],
  constraints: () => gateCues(LANES),
  'query-relay': () => RELAY.map((_, i) => cue(cutAt(i) - 0.15, 'whoosh', 0.8, [0, 7, 0, 7][i])),
  'Q01-Q04': () => SHELF.slice(1).flatMap((s, i) => [cue(s.at, 'slide', 0.9), cue(s.at + 0.65, 'ping', 0.7, climb(i))]),
  'Q05-Q06': () => [...[[1.1, Q5.length], [5.1, Q6.length]].flatMap(([at0, n]) => series(n, j => cue(at0 + 0.3 + j * 0.1, 'paper', 1, j % 4))), cue(2, 'ping'), cue(6, 'ping', 1, 2)],
  'Q07-Q09': () => [...S.rental.map((r, i) => cue(1 + r.id * 0.05, 'tick', 0.5, i % 5, across(r.member_id, 12))), cue(4.3, 'pop'),
    ...S.member.map((m, i) => cue(7.6 + m.id * 0.05, 'tick', 0.8, climb(i), across(i, 12)))],
  'Q10-Q11': () => [...R.Q10[0].rows.map((_, j) => cue(0.6 + j * 0.08, 'tick', 0.8, climb(j))), cue(2.7, 'ping'), cue(6.4, 'fall', 0.7), ...series(3, i => cue(7.6 + i * 0.1, 'ping', 0.7, climb(i * 2), across(i, 3)))],
  'Q12-Q14': () => [cue(1, 'pop'), ...R.Q13[0].rows.flatMap((_, i) => [cue(3.4 + liftAt(i), 'slide', 0.6), cue(3.4 + liftAt(i) + 0.6, 'stamp', 1, 0, across(i, 3))]), cue(DEL_AT + 1.9, 'fall')],
  Q15: () => [...series(20, i => cue(1.1 + i * 0.12, 'tick', 0.8, 0, across(i, 20))), cue(4.3, 'slide'), cue(6.6, 'good')],
  bonus: () => [cue(2.2, 'good', 0.8), ...R.B2[0].rows.flatMap((r, i) => series(Number(r[1]), k => cue(4.9 + i * 0.3 + k * 0.05, 'tick', 0.7, climb(k), across(i, 4)))),
    cue(8.7, 'slide', 0.7), cue(10.5, 'slide', 0.7), ...gateCues(B5_LANES)],
  verify: () => [...series(TESTS, i => cue(1 + i * 0.05, 'tick', 0.7, climb(Math.floor(i / 4)), across(i % 8, 8))), ...DELIVER.map((_, i) => cue(landAt(i), 'land', 1, climb(i), 0.3))],
  outro: () => [...series(5, i => cue(0.75 + i * 0.15, 'tick', 0.8, climb(i), -0.4)), ...series(STEPS.length, i => cue(0.85 + i * 0.12, 'tick', 0.6, climb(i), 0.4))],
};

window.SOUND = {
  duration: DURATION,
  scenes: SCENES.map(s => ({ name: s.name, start: s.start, dur: s.dur })),
  cues: SCENES.flatMap((s, i) => [
    ...(i && !s.joinPrev ? [cue(-0.2, 'whoosh', 0.6)] : []), ...termCues(s.term), ...SCENE_CUES[s.name](),
  ].map(c => ({ ...c, t: s.start + c.t }))).sort((a, b) => a.t - b.t),
};
