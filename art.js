// Montagnes et rivière, dans l'esprit des paysages « bleu et vert » (qinglu shanshui).
const rng = s => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 | 0, (s ^ (s >>> 14)) >>> 0) / 2 ** 32);
const f = n => n.toFixed(1);

function hump(cx, base, w, h, lean) {
  const t = cx + lean * w * .16;
  return `M${f(cx - w / 2)} ${base}C${f(cx - w * .3)} ${f(base - h * .18)} ${f(t - w * .25)} ${f(base - h)} ${f(t)} ${f(base - h)}` +
    `S${f(cx + w * .24)} ${f(base - h * .3)} ${f(cx + w / 2)} ${base}Z`;
}
let uid = 0;
/** Montagne du chapitre n ; `level` (0 à 1) = hauteur de la couleur. */
export function mountain(n, level) {
  const r = rng(n * 7919 + 13), B = 150, id = 'm' + (++uid), hs = [];
  const main = 88 + r() * 34, side = r() > .5 ? 1 : -1;
  hs.push([120 + side * 8, 118, main + 18, 'az'], [120 - side * 46, 92, main * .74, 'az'], [120 + side * 52, 88, main * .62, 'ma'],
    [120 - side * 14, 84, main * .52, 'ma'], [120 - side * 74, 62, main * .36, 'ma'], [120 + side * 82, 56, main * .3, 'az']);
  const shapes = hs.map(([x, w, h, c]) => ({ x, w, h, c, l: r() * 2 - 1 }));
  const fold = s => [.72, .46].map(k => `<path class="fold" d="${hump(s.x + s.l * 5, B, s.w * k, s.h * k, s.l)}"/>`).join('');
  const draw = wash => shapes.map(s => `<path fill="url(#${wash ? 'wash' : s.c})" d="${hump(s.x, B, s.w, s.h, s.l)}"/>${fold(s)}`).join('');
  return `<svg class="mount" viewBox="0 0 240 160" aria-hidden="true"><defs><clipPath id="${id}"><path class="rise" d="M-20 4C20-6 40 12 80 3S140-5 170 4 220 10 260 1V330H-20Z" style="--lv:${level}"/></clipPath></defs>
    <g class="washed">${draw(true)}</g><g clip-path="url(#${id})">${draw(false)}</g></svg>`;
}
export const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${[['az', '--g-az', '--g-az2'], ['ma', '--g-ma', '--g-ma2'], ['wash', '--g-wa', '--g-wa2']].map(([i, a, b]) =>
    `<linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(${a})"/><stop offset=".5" style="stop-color:var(${b})"/><stop offset="1" style="stop-color:var(${i === 'wash' ? '--g-wa3' : '--g-oc'})"/></linearGradient>`).join('')}
</defs></svg>`;

/** Rivière qui passe par une liste de points [x, y]. */
export function riverPath(pts) {
  return pts.slice(1).reduce((d, [x, y], i) => {
    const [px, py] = pts[i], m = (y - py) * .55;
    return d + `C${f(px)} ${f(py + m)} ${f(x)} ${f(y - m)} ${f(x)} ${f(y)}`;
  }, `M${f(pts[0][0])} ${f(pts[0][1])}`);
}
/** Berges de largeur variable et rides de l'eau, calculées le long du tracé. */
export function riverShape(path, w) {
  const L = path.getTotalLength(), n = Math.round(L / 16), P = [];
  for (let i = 0; i <= n; i++) {
    const l = L * i / n, a = path.getPointAtLength(Math.max(0, l - 2)), b = path.getPointAtLength(Math.min(L, l + 2)), d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const k = 1 + .2 * Math.sin(l / 97) + .13 * Math.sin(l / 41 + 1);
    P.push([(a.x + b.x) / 2, (a.y + b.y) / 2, -(b.y - a.y) / d, (b.x - a.x) / d, k, l]);
  }
  const at = (p, o) => [p[0] + p[2] * o, p[1] + p[3] * o];
  const line = q => q.slice(1, -1).reduce((d, p, i) => d + `Q${f(p[0])} ${f(p[1])} ${f((p[0] + q[i + 2][0]) / 2)} ${f((p[1] + q[i + 2][1]) / 2)}`, '') ;
  const area = e => { const q = [...P.map(p => at(p, w / 2 * p[4] + e(p[5]))), ...P.map(p => at(p, -w / 2 * p[4] - e(p[5] + 60))).reverse()]; return `M${f(q[0][0])} ${f(q[0][1])}${line(q)}Z`; };
  const ripple = (o, s) => { const out = []; for (let i = 0; i < P.length - 1; i += 12) { const q = P.slice(i, i + 14).map(p => at(p, w * p[4] * o + Math.sin(p[5] / 15 + s) * 2.4)); if (q.length > 2) out.push(`M${f(q[0][0])} ${f(q[0][1])}${line(q)}`); } return out; };
  return { bank: area(l => 7 + 3 * Math.sin(l / 53)), water: area(() => 0), ripples: [ripple(-.27, 0), ripple(.02, 2), ripple(.29, 4)] };
}
export const boat = `<svg class="boat" viewBox="0 0 48 44" aria-hidden="true"><path d="M24 4C35 10 36 22 34 29L24 30Z" fill="var(--sail)"/><path d="M22 9C16 14 14 23 15 29L22 30Z" fill="var(--sail)" opacity=".75"/><path d="M4 31C12 35 36 35 45 30 41 39 34 41 24 41S8 38 4 31Z" fill="var(--hull)"/></svg>`;
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const icons = {
  river: ic('<path d="M3 13C6 6 8 5 10 9s3 1 5-2 4 1 6 6"/><path d="M3 18c3-2 6 2 9 0s6-2 9 0"/>'),
  idea: ic('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z"/><path d="M9.5 15a2.600 2.600 0 0 0 2 2.200"/>'),
  review: ic('<path d="M4.500 12a7.500 7.500 0 0 1 13-5l2 2"/><path d="M19.500 4.500V9H15"/><path d="M19.500 12a7.500 7.500 0 0 1-13 5l-2-2"/><path d="M4.500 19.500V15H9"/>'),
  essay: ic('<path d="M19 4C12 5 8 10 7 16l-2 4"/><path d="M19 4c0 6-4 10-11 11"/><path d="M12 20h7"/>'),
  back: ic('<path d="M15 5c-3 2-5 4-7 7 2 3 4 5 7 7"/>'),
  close: ic('<path d="M6 6l12 12M18 6 6 18"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'),
};
