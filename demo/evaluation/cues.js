// 효과음 시간표. 화면과 같은 시각표(content.js)에서 계산하므로 대본을 고쳐도 소리가 따라온다.
// 소리는 scripts/motion_sound.py가 합성한다. 신호: {t: 초, name, g: 크기, p: 반음, pan: -1~1}
const cue = (t, name, g = 1, p = 0, pan = 0) => ({ t, name, g, p, pan });
const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const climb = i => PENTA[Math.min(i, PENTA.length - 1)];
const across = (i, n) => mix(-0.6, 0.6, n > 1 ? i / (n - 1) : 0.5);
const typing = (when, chars, seconds) => series(Math.max(2, Math.round(seconds / 0.09)), i => cue(when + i * 0.09, 'key', 0.5 + 0.2 * ((i * 7) % 5) / 4, ((i * 5) % 7) - 3, -0.2));
const command = (when, cmd) => [...typing(when, cmd.length, typeTime({ cmd })), cue(when + typeTime({ cmd }), 'enter', 0.9, 0, 0.3)];

const ANSWER_CUES = {
  '1-1': b => [...series(5, i => cue(b[0] + 0.1 + i * 0.22, 'land', 0.8, climb(i), across(i, 5))), ...series(5, i => cue(b[1] + 0.2 + i * 0.25, 'ping', 0.5, climb(i), across(i, 5))), ...command(b[2] + 0.3, 'x'.repeat(60))],
  '1-2': b => [...series(5, i => cue(b[0] + 0.1 + i * 0.2, 'pop', 0.7, climb(i), -0.4)), ...ATTEMPTS.flatMap((a, i) => {
    const hit = b[i + 1] + 0.3 + typeTime(a) + 0.35;
    return [...command(b[i + 1] + 0.3, a.cmd), ...(a.ok ? [cue(hit, 'good')] : [cue(hit, 'deny', 0.8), cue(hit + 0.2, 'stamp', 0.8, 0, 0.2)])];
  })],
  '1-3': b => [...R.S1[0].rows.flatMap(([, n], i) => series(Math.ceil(n / 2), k => cue(b[0] + 0.6 + i * 0.25 + k * 0.1, 'tick', 0.45, climb(k), across(i, 5)))), cue(b[1] + 0.8, 'good', 0.7), cue(b[2] + 1.2, 'fall', 0.7), cue(b[2] + 2.5, 'land', 0.9)],
  '1-4': b => KINDS.map((_, k) => cue(kindAt(k, b), 'slide', 0.8, climb(k) - 5, across(k, 6))).concat(cue(b[1] + 4, 'good'), series(4, i => cue(b[2] + 0.4 + i * 0.2, 'ping', 0.5, climb(i)))),
  '1-5': b => [cue(b[0], 'paper', 1), ...series(15, i => cue(b[1] + 0.9 + i * 0.16, 'tick', 0.6, climb(Math.floor(i / 2)), 0.4)), ...command(b[2] + 0.3, './scripts/run_all.sh'), cue(b[2] + 1.3, 'good', 0.8)],
  '2-1': b => [...series(5, i => cue(b[0] + i * 0.18, 'land', 0.7, climb(i), across(i % 3, 3))), cue(b[1] + 0.4, 'pop'), cue(b[1] + 1.6, 'pop', 1, 5), cue(b[2], 'slide'), cue(b[3], 'slide', 1, 2)],
  '2-2': b => MANY.flatMap((m, i) => [...(i ? [cue(b[i], 'whoosh', 0.6)] : []), ...series(m.rows.length, k => cue(b[i] + 0.7 + k * 0.35, 'pop', 0.7, climb(k), 0.4))]),
  '2-3': b => TYPES.map((r, i) => cue(b[r.turn] + (r.turn === TYPES[i - 1]?.turn ? 0.9 : 0.2), 'slide', 0.6, climb(i) - 5)).concat(cue(b[4] + 0.8, 'stamp', 0.6)),
  '2-4': b => [cue(b[0] + 0.8, 'slide'), cue(b[1] + 0.4, 'pop'), cue(b[2] + 0.6, 'pop', 1, 2), cue(b[2] + 1.8, 'good', 0.8), cue(b[3] + 1.8, 'pop', 1, -3), cue(b[4] + 0.2, 'land', 0.8), cue(b[4] + 1.9, 'good')],
  '3-1': b => [...series(3, i => cue(b[0] + 0.4 + i * 0.5, 'paper', 1, i * 2, -0.4)), cue(b[1] + 0.8, 'tick'), cue(b[1] + 1.7, 'tick', 1, 2), cue(b[1] + 3.1, 'warn'), cue(b[2], 'slide'), cue(b[2] + 3.2, 'good', 0.8), cue(b[3] + 0.9, 'stamp', 0.8, 0, -0.4), cue(b[3] + 2.2, 'stamp', 0.8), cue(b[3] + 4.5, 'good', 0.8, 0, 0.4)],
  '3-2': b => [cue(b[0] + 0.6, 'ping'), cue(b[1] + 0.6, 'ping', 1, 5), cue(b[1] + 1.8, 'whoosh', 0.6), ...series(3, i => cue(b[2] + 1 + i * 0.5, 'slide', 0.6, climb(i))), cue(b[3] + 1.5, 'deny', 0.5), cue(b[3] + 2.6, 'good', 0.8)],
  '3-3': b => [...[0, 1].flatMap(k => series(9, i => cue(b[k] + 0.4 + i * 0.13, 'tick', 0.5, climb(i), k ? 0.4 : -0.4))), cue(b[2] + 0.4, 'ping'), cue(b[2] + 0.6, 'ping', 1, 4), cue(b[3] + 0.5, 'good', 0.7)],
  '3-4': b => [...series(15, i => cue(b[0] + 2.9 + i * 0.12, 'paper', 0.7, i % 5, across(i, 15))), ...[1.9, 3, 5].map((d, i) => cue(b[1] + d, 'ping', 0.9, climb(i * 2), 0.3)), cue(b[2] + 1.5, 'warn', 0.7), cue(b[2] + 2.7, 'good', 0.8), ...series(5, i => cue(b[3] + i * 0.2, 'tick', 0.7, climb(i), across(i, 5))), cue(b[3] + 1.7, 'fall', 0.5)],
  '4-1': b => [...SOLVE(b).map((s, i) => cue(s.at, 'slide', 0.7, climb(i) - 5, -0.3)), ...jihoRentals.map((r, i) => cue(b[2] + 0.8 + i * 0.5, isLate(r) ? 'stamp' : 'tick', 0.7, 0, 0.4)), cue(b[3] + 2.6, 'ping'), cue(b[4] + 2, 'good')],
  '4-2': b => [cue(b[0] + 1.8, 'warn'), cue(b[1] + 0.6, 'pop', 1, -5), cue(b[2] + 0.6, 'pop', 1, 5), ...FACTS.pragma.map((_, i) => cue(b[2] + 1 + i * 0.35, 'land', 0.6, climb(i), 0.2)), cue(b[3] + 0.8, 'deny', 0.7), cue(b[3] + 1, 'stamp', 0.8, 0, 0.4), cue(b[3] + 2.4, 'good', 0.8), ...typing(b[4] + 0.6, 11, 1.9)],
};
const askCues = s => [cue(0.05, 'whoosh', 0.7), ...typing(TYPE_AT, s.question.length, Math.min(2.2, s.question.length / TYPE_SPEED)), cue(s.ask + 0.1, 'slide', 0.7, -5)];
const otherCues = {
  intro: [...series(15, i => cue(0.7 + i * 0.09, 'tick', 0.6, climb(i % 8), 0.4)), ...[2.2, 3.4, 4.6].map((t, i) => cue(t, 'slide', 0.6, climb(i)))],
  outro: [cue(0.05, 'whoosh', 0.7), ...series(15, i => cue(0.6 + i * 0.09, 'tick', 0.7, climb(Math.floor(i / 2)), 0.4)), cue(2.2, 'good')],
};
/** 장면 이름별 편성: (아르페지오, 베이스, 드럼). 항목이 넘어갈 때 조금씩 바뀐다 */
const MOOD = { i: [0.5, 0, 0], 1: [0.7, 0.7, 0], 2: [0.8, 0.8, 0.3], 3: [0.6, 0.9, 0.15], 4: [0.9, 0.9, 0.4], o: [0.8, 0.8, 0.2] };
window.SOUND = {
  duration: EVALUATION.at(-1).start + EVALUATION.at(-1).dur,
  scenes: EVALUATION.map(s => ({ name: s.id, start: s.start, dur: s.dur })),
  narration: EVALUATION.flatMap(s => s.voice.map(v => ({ id: v.id, scene: s.id, at: v.at }))),
  arrange: Object.fromEntries(EVALUATION.map(s => [s.id, MOOD[s.id[0]]])),
  cues: EVALUATION.flatMap(s => (s.question ? [...askCues(s), ...ANSWER_CUES[s.id](s.lines.map(l => l.at))] : otherCues[s.id]).map(c => ({ ...c, t: s.start + c.t }))).sort((a, b) => a.t - b.t),
};
