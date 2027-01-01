/* Pedal Pull: the patch cables on the Board.
   The Board runs the way players lay theirs out: the guitar comes in on the right and the amp is on the left. So each
   cable goes from the output of one pedal to the input of the next one on its left, and it ends in the sockets that the
   two drawings really have (sockets in js/pedal-art.js). It is drawn once, after the Board is laid out, and never moves. */
import { sockets } from "./pedal-art.js";

const f = v => +v.toFixed(1);
const PLUG = { up: 4.2, down: 8, neck: 2.8 }; // px: how far a bent plug runs each way along the case
const OUT = { l: [-1, 0], r: [1, 0], t: [0, -1], b: [0, 1] }; // the way out of the case, by the edge a socket is on

/* one end of a cable, at its socket: n is the way out of the case, t the way the cable leaves, w how far the plug stands
   out. A plug is bent, so its cable runs along the case, except where straight gives the length of one that stands out */
const plug = ({ x, y, n, t, w, straight, face }) => {
  const [u, v] = straight ? [[-n[1], n[0]], n] : [n, t],
    end = (straight || PLUG.down) + PLUG.neck,
    top = straight ? 0 : -PLUG.up,
    len = straight || PLUG.up + PLUG.down,
    // bent plugs stand beside the socket; straight ones, and those on the pedal's face, sit over it
    x0 = straight || face ? -w / 2 : 0;
  return {
    out: [x + u[0] * (x0 + w / 2) + v[0] * end, y + u[1] * (x0 + w / 2) + v[1] * end],
    t: v,
    svg:
      `<g transform="matrix(${u[0]} ${u[1]} ${v[0]} ${v[1]} ${f(x)} ${f(y)})">` +
      `<rect class="pk" x="${f(x0 + w / 2 - 1.9)}" y="${f(top + len - 1)}" width="3.8" height="${PLUG.neck + 2.5}" rx="1.2"/>` +
      `<rect class="pd" x="${f(x0 - 0.6)}" y="${f(top - 0.6)}" width="${f(w + 1.2)}" height="${f(len + 1.2)}" rx="2.2"/>` +
      `<rect class="pm" x="${f(x0)}" y="${f(top)}" width="${f(w)}" height="${f(len)}" rx="1.7"/>` +
      `<rect class="ph" x="${f(x0 + w * 0.24)}" y="${f(top + 1.4)}" width="1.3" height="${f(len - 2.8)}" rx=".6"/></g>`
  };
};

// brushed nickel, for every plug on the Board
const METAL =
  `<defs><linearGradient id="plugm"><stop stop-color="#8b9096"/><stop offset=".28" stop-color="#f6f7f8"/>` +
  `<stop offset=".6" stop-color="#b4b9be"/><stop offset="1" stop-color="#6b7076"/></linearGradient></defs>`;

// the guitar's own plug, beside its name on the right, when the first pedal has a note: its grip wears the verdict's color
export const PLUG_IN =
  `<svg viewBox="0 0 27 12" aria-hidden="true"><g transform="matrix(-1 0 0 1 27 0)"><path d="M1 2.4h9.6l2.4 1.4v4.4l-2.4 1.4H1z" fill="var(--pbc)" stroke="#0b0a09"/>` +
  `<path d="M2 4h8.4" stroke="#fff" stroke-opacity=".45"/><path d="M13 4h7.6v4H13z" fill="#d5d8db" stroke="#0b0a09" stroke-width=".8"/>` +
  `<path d="M20.6 4h1.2v4h-1.2z" fill="#1a1714"/><path d="M21.8 4.6l2-.6 2 2-2 2-2-.6z" fill="#d5d8db" stroke="#0b0a09" stroke-width=".8"/></g></svg>`;

export function runCables(root, ps) {
  const art = [...root.querySelectorAll(".pbslot.full .gart svg")].map(s => s.getBoundingClientRect());
  const cabs = [...root.querySelectorAll(".pbcab[data-link]")].map(c => [c, c.getBoundingClientRect()]);
  cabs.forEach(([c, r], i) => {
    // k: which pedal, io: which of its sockets, to: which way the other pedal is (-1 left, 1 right)
    const end = (k, io, to) => {
      const so = sockets(ps[k]),
        [side, sx, sy] = so[io],
        [other, ox, oy] = so[io === "in" ? "out" : "in"],
        both = ps[k - 1] && ps[k + 1], // a pedal in the middle of the chain has a plug in each socket
        a = art[k],
        z = Math.min(a.width, a.height) / 200, // a narrow spot squeezes the drawing to its width, in the middle of its box
        at = (x, y) => [a.left + a.width / 2 + (x - 100) * z - r.left, a.top + a.height / 2 + (y - 100) * z - r.top],
        [x, y] = at(sx, sy),
        [bx, by, bw, bh] = so.box;
      return {
        side,
        x,
        y,
        to,
        n: OUT[side] || [to, 0],
        face: side === "f",
        beside: side === "l" || side === "r",
        // on the far side of its pedal, so the cable goes round it
        far: (side === "l" && to > 0) || (side === "r" && to < 0),
        // the pedal's other plug stands between this one and where its cable goes, so the two cables cross
        cross: both && side === other && (ox - sx) * to > 0,
        // both sockets on one side: this one is the upper (-1) or the lower (1)
        pair: both && side === other && (oy < sy ? 1 : -1),
        low: sy > by + bh / 2,
        ox: at(ox, 0)[0],
        top: at(bx + bw / 2, by),
        foot: at(bx + bw / 2, by + bh)
      };
    };
    const A = end(i, "out", -1),
      B = end(i + 1, "in", 1),
      free = q => q.beside && !q.far, // straight across from its neighbor
      up = q => q.side === "t" || (q.far && q.pair !== 1);
    for (const [q, o] of [
      [A, B],
      [B, A]
    ]) {
      q.w = free(q) && free(o) && !A.pair && !B.pair ? Math.min(6.4, Math.max(4, Math.abs(A.x - B.x) / 2 - 1)) : 5.2;
      // straight where a bent one would lie on the pedal's other plug
      q.straight = q.side === "t" && q.cross ? 11 : free(q) && q.pair ? 8 : 0;
      q.t = q.beside ? [0, q.far ? q.pair || -1 : up(o) ? -1 : 1] : q.face && q.cross ? [0, q.low ? 1 : -1] : [q.to, 0];
      if (q.face && !q.cross) q.n = [0, -1];
      // round the pedal, over its top or along its foot
      if (q.far) q.via = q.t[1] < 0 ? [q.top[0], q.top[1] - 2] : [q.foot[0], q.foot[1] + 9];
      // under the other plug, where both are on the front edge
      if (q.side === "b" && q.cross && q === B) q.via = [q.ox, q.y + 8];
    }
    const a = plug(A),
      b = plug(B),
      pts = [{ p: a.out, d: a.t }];
    for (const q of [A, B]) if (q.via) pts.push({ p: q.via, d: [-1, 0] });
    pts.push({ p: b.out, d: [-b.t[0], -b.t[1]] });
    const box = [
      [A.x, A.y],
      [B.x, B.y]
    ];
    let path = `M${f(pts[0].p[0])} ${f(pts[0].p[1])}`;
    for (let q = 1; q < pts.length; q++) {
      const { p, d } = pts[q - 1],
        { p: p2, d: d2 } = pts[q],
        gap = Math.hypot(p2[0] - p[0], p2[1] - p[1]),
        // how far each end holds its own direction: a short cable keeps some slack, a long one stays in reach
        k = Math.min(26, Math.max(7, gap * (pts.length > 2 ? 0.45 : 0.55))),
        // a cable that goes up stays under the Board's top rail, and one from a panel turns before the pedal's name
        lid = (up, face, v) => Math.min(v, up ? (pts.length > 2 ? 7 : 13) : face ? 8 : 99),
        h1 = lid(d[1] < 0, q === 1 && A.face && A.cross, k),
        h2 = lid(d2[1] > 0, q === pts.length - 1 && B.face && B.cross, k),
        c1 = [p[0] + d[0] * h1, p[1] + d[1] * h1],
        c2 = [p2[0] - d2[0] * h2, p2[1] - d2[1] * h2];
      path += `C${[...c1, ...c2, ...p2].map(f).join(" ")}`;
      box.push(p, p2, c1, c2);
    }
    // room for the plugs, the slack and the ring of a picked cable
    const xs = box.map(q => q[0]),
      ys = box.map(q => q[1]),
      x = Math.floor(Math.min(...xs)) - 14,
      y = Math.floor(Math.min(...ys)) - 14,
      sw = Math.ceil(Math.max(...xs)) + 14 - x,
      sh = Math.ceil(Math.max(...ys)) + 16 - y;
    c.innerHTML =
      `<svg viewBox="${x} ${y} ${sw} ${sh}" style="left:${x}px;top:${y}px;width:${sw}px;height:${sh}px" aria-hidden="true">${i ? "" : METAL}<path class="cs" d="${path}"/><path class="cg" d="${path}"/>` +
      `<path class="co" d="${path}"/><path class="cj" d="${path}"/><path class="ch" d="${path}"/>${a.svg}${b.svg}</svg>`;
  });
}
