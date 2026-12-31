/* Pedal Pull: the patch cables on the Board.
   Each cable runs between the sockets that the two pedals' drawings really have (k.jack in js/draw-kit.js), with a
   right-angle plug at each end. It is drawn once, after the Board is laid out, and never moves. */
import { sockets } from "./pedal-art.js";

const f = v => +v.toFixed(1);
const PLUG = { w: 6.4, up: 4.2, down: 8, neck: 2.8 }; // px: how far it stands out, and how far it runs each way along the case

// the socket a cable uses: the one nearest the other pedal, at the side before the top
const pick = (p, right) => {
  const { box, list } = sockets(p),
    far = right ? 1 : -1,
    side = right ? "r" : "l",
    at = list.filter(j => j[0] === side);
  if (at.length) return at[0];
  const top = list.filter(j => j[0] === "t").sort((a, b) => far * (b[1] - a[1]));
  return top[0] || [side, right ? box[0] + box[2] : box[0], box[1] + box[3] * 0.42];
};

// a plug: [x, y] of its socket, n the way out of the case, t the way its cable leaves
const plug = ([x, y], n, t, w) => {
  const m = `matrix(${n[0]} ${n[1]} ${t[0]} ${t[1]} ${f(x)} ${f(y)})`,
    end = PLUG.down + PLUG.neck;
  return {
    out: [x + (n[0] * w) / 2 + t[0] * end, y + (n[1] * w) / 2 + t[1] * end],
    svg:
      `<g transform="${m}"><rect class="pk" x="${f(w / 2 - 1.9)}" y="${PLUG.down - 1}" width="3.8" height="${PLUG.neck + 2.5}" rx="1.2"/>` +
      `<rect class="pd" x="-.6" y="${-PLUG.up - 0.6}" width="${f(w + 1.2)}" height="${PLUG.up + PLUG.down + 1.2}" rx="2.2"/>` +
      `<rect class="pm" x="0" y="${-PLUG.up}" width="${w}" height="${PLUG.up + PLUG.down}" rx="1.7"/>` +
      `<rect class="ph" x="${f(w * 0.24)}" y="${-PLUG.up + 1.4}" width="1.3" height="${PLUG.up + PLUG.down - 2.8}" rx=".6"/></g>`
  };
};

// brushed nickel, for every plug on the Board
const METAL =
  `<defs><linearGradient id="plugm"><stop stop-color="#8b9096"/><stop offset=".28" stop-color="#f6f7f8"/>` +
  `<stop offset=".6" stop-color="#b4b9be"/><stop offset="1" stop-color="#6b7076"/></linearGradient></defs>`;

// the guitar's own plug, beside its name, when the first pedal has a note: its grip wears the verdict's color
export const PLUG_IN =
  `<svg viewBox="0 0 27 12" aria-hidden="true"><path d="M1 2.4h9.6l2.4 1.4v4.4l-2.4 1.4H1z" fill="var(--pbc)" stroke="#0b0a09"/>` +
  `<path d="M2 4h8.4" stroke="#fff" stroke-opacity=".45"/><path d="M13 4h7.6v4H13z" fill="#d5d8db" stroke="#0b0a09" stroke-width=".8"/>` +
  `<path d="M20.6 4h1.2v4h-1.2z" fill="#1a1714"/><path d="M21.8 4.6l2-.6 2 2-2 2-2-.6z" fill="#d5d8db" stroke="#0b0a09" stroke-width=".8"/></svg>`;

export function runCables(root, ps) {
  const art = [...root.querySelectorAll(".pbslot.full .gart svg")].map(s => s.getBoundingClientRect());
  const cabs = [...root.querySelectorAll(".pbcab[data-link]")].map(c => [c, c.getBoundingClientRect()]);
  cabs.forEach(([c, r], i) => {
    const end = (k, right) => {
      const [side, x, y] = pick(ps[k], right),
        a = art[k],
        z = a.height / 200,
        mid = a.left + a.width / 2;
      return [side, [mid + (x - 100) * z - r.left, a.top + y * z - r.top]];
    };
    const [sa, a] = end(i, true),
      [sb, b] = end(i + 1, false),
      ta = sa === "t",
      tb = sb === "t",
      gap = b[0] - a[0],
      w = ta || tb ? 5.6 : Math.min(PLUG.w, Math.max(4, gap / 2 - 1)),
      na = ta ? [0, -1] : [1, 0],
      nb = tb ? [0, -1] : [-1, 0],
      da = ta ? [1, 0] : [0, tb ? -1 : 1],
      db = tb ? [-1, 0] : [0, ta ? -1 : 1],
      A = plug(a, na, da, w),
      B = plug(b, nb, db, w),
      [p, q] = [A.out, B.out],
      d = Math.hypot(q[0] - p[0], q[1] - p[1]),
      k = ta && tb ? d * 0.35 : ta || tb ? Math.min(11, d * 0.6) : Math.min(26, Math.max(8, d * 0.6)),
      sag = ta && tb ? 4 : 0,
      path =
        `M${f(p[0])} ${f(p[1])}C${f(p[0] + da[0] * k)} ${f(p[1] + da[1] * k + sag)} ` +
        `${f(q[0] + db[0] * k)} ${f(q[1] + db[1] * k + sag)} ${f(q[0])} ${f(q[1])}`;
    // room for the plugs, the slack and the ring of a picked cable
    const x = Math.floor(Math.min(a[0], p[0])) - 14,
      y = Math.floor(Math.min(a[1], b[1])) - 28,
      sw = Math.ceil(Math.max(b[0], q[0])) + 14 - x,
      sh = Math.ceil(Math.max(a[1], b[1])) + 44 - y;
    c.innerHTML =
      `<svg viewBox="${x} ${y} ${sw} ${sh}" style="left:${x}px;top:${y}px;width:${sw}px;height:${sh}px" aria-hidden="true">${i ? "" : METAL}<path class="cs" d="${path}"/><path class="cg" d="${path}"/>` +
      `<path class="co" d="${path}"/><path class="cj" d="${path}"/><path class="ch" d="${path}"/>${A.svg}${B.svg}</svg>`;
  });
}
