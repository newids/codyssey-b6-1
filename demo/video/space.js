// 평면을 기울여 보는 카메라. 회전 규칙은 CSS의 perspective + rotateX/Y/Z와 같다.
const RAD = Math.PI / 180;

/** cam: 평면의 (cx, cy)가 화면 (sx, sy)에 놓인다. 각도는 도, d는 원근 거리 */
function space({ cx = 0, cy = 0, sx = W / 2, sy = H / 2, rx = 0, ry = 0, rz = 0, scale = 1, d = 2600 }) {
  const [cX, sX, cY, sY, cZ, sZ] = [rx, ry, rz].flatMap(v => [Math.cos(v * RAD), Math.sin(v * RAD)]);
  const near = d * 0.85;
  const view = (x, y, z = 0) => {
    const px = (x - cx) * scale, py = (y - cy) * scale, pz = z * scale;
    const x1 = px * cZ - py * sZ, y1 = px * sZ + py * cZ;
    const x2 = x1 * cY + pz * sY, z2 = -x1 * sY + pz * cY;
    return [x2, y1 * cX - z2 * sX, y1 * sX + z2 * cX];
  };
  const project = ([x, y, z]) => { const f = d / (d - z); return [sx + x * f, sy + y * f]; };
  const clipNear = pts => pts.flatMap((a, i) => {
    const b = pts[(i + 1) % pts.length], inA = a[2] <= near, inB = b[2] <= near;
    if (inA && inB) return [b];
    if (!inA && !inB) return [];
    const u = (near - a[2]) / (b[2] - a[2]), cut = a.map((v, k) => mix(v, b[k], u));
    return inA ? [cut] : [cut, b];
  });
  /** 평면 위 (x, y, z) 근처를 화면으로 옮긴 좌표계. 원점이 (x, y)가 된다 */
  function local(x, y, z, fn, a = 1) {
    const o = view(x, y, z);
    if (a <= 0.003 || o[2] > near) return;
    const p = project(o);
    if (p[0] < -900 || p[0] > W + 900 || p[1] < -500 || p[1] > H + 500) return;
    const u = project(view(x + 1, y, z)), v = project(view(x, y + 1, z));
    g.save();
    g.transform(u[0] - p[0], u[1] - p[1], v[0] - p[0], v[1] - p[1], p[0], p[1]);
    g.globalAlpha *= a;
    fn();
    g.restore();
  }
  /** 둥근 사각형의 외곽을 점으로 찍어 정확히 투영한다 */
  function rect(x, y, w, h, { r = 14, z = 0 } = {}) {
    const corner = (ox, oy, from) => Array.from({ length: 6 }, (_, i) => {
      const q = (from + i * 18) * RAD;
      return view(ox + Math.cos(q) * r, oy + Math.sin(q) * r, z);
    });
    const pts = clipNear([...corner(x + w - r, y + h - r, 0), ...corner(x + r, y + h - r, 90), ...corner(x + r, y + r, 180), ...corner(x + w - r, y + r, 270)]).map(project);
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.closePath();
  }
  const panel = (x, y, w, h, o = {}) => { rect(x, y, w, h, o); g.fillStyle = o.fill || C.card; g.fill(); };
  /** 글자의 가운데를 기준으로 투영해 기울기 오차를 줄인다 */
  function text(str, x, y, o = {}) {
    const w = widthOf(str, o), left = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
    local(left + w / 2, y, o.z || 0, () => T(str, 0, 0, { ...o, align: 'center' }), o.a ?? 1);
  }
  return { local, panel, text };
}
