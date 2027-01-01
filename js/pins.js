/* Pedal Pull: the five enamel pins on Challenges, one for each thing done only once (CHALLENGES in js/challenges.js). On a phone
   a pin is about 60 px wide, so each is one bold shape in two or three colours, with no line thinner than 2 units of its box
   of 72 by 72: draw a new one at that size first. A pin starts as bare pewter, its gold and colours rise from the foot as the
   challenge fills up, and a full one is the pin you keep. No makers' names, as on the cards. */
const r = (x, y, w, h, q, f, more = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${more}/>`;
const c = (x, y, q, f, more = "") => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${more}/>`;
const p = (d, f, more = "") => `<path d="${d}" fill="${f}" ${more}/>`;
const line = (d, s, w, more = "") =>
  `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const BARE = `stroke="none"`;
const INK = "#231a14",
  CREAM = "#fff1d2",
  BRASS = "#ffd877";

/* each pin: sil, its outline cut from metal; body, the enamel inside it; gloss, where the light lies on it */
const PINS = {
  // a shut case with its two latches
  open3: {
    sil: "M22 20V13Q22 5 30 5H42Q50 5 50 13V20H61Q68 20 68 27V58Q68 65 61 65H11Q4 65 4 58V27Q4 20 11 20ZM29 20H43V14Q43 12 41 12H31Q29 12 29 14Z",
    body:
      r(7, 23, 58, 39, 4, "#d8722f") +
      r(7, 35, 58, 6, 0, INK, BARE) +
      r(15, 31, 10, 14, 2, BRASS) +
      r(47, 31, 10, 14, 2, BRASS),
    gloss: "M10 26H40L32 33H10Z"
  },
  // one pedal in the colors of four families
  fam4: {
    sil: "M18 3H54Q60 3 60 9V63Q60 69 54 69H18Q12 69 12 63V9Q12 3 18 3Z",
    body:
      p("M15 6H36V36H15Z", "#35a055") +
      p("M36 6H57V36H36Z", "#d9402c") +
      p("M15 36H36V66H15Z", "#3486cf") +
      p("M36 36H57V66H36Z", "#f2b02e") +
      c(36, 36, 13, INK) +
      c(36, 36, 9, CREAM, BARE) +
      line("M36 35V29.500", INK, 4, 'transform="rotate(40 36 36)"'),
    gloss: "M17 8H33V17Q23 19 17 26Z"
  },
  // a magnifying glass over the year of an old pedal
  vint: {
    sil: "M30 3A27 27 0 0 1 51.500 46.300L67 60Q70 64 66.500 67.500T59 67L45.500 51.800A27 27 0 1 1 30 3Z",
    body:
      c(30, 30, 23.5, CREAM) +
      `<g stroke="none" fill="#c23622" font-family="Big Shoulders Display" font-weight="900" font-size="22.500" text-anchor="middle"><text x="30" y="38">1966</text></g>` +
      line("M52 52L62.500 62.500", "#7a3b1c", 6),
    gloss: "M10 30Q11 14 26 9.500Q15 17 15 32Z"
  },
  // an open book with its ribbon
  read5: {
    sil: "M5 12Q23 8 36 16Q49 8 67 12Q69 12.500 69 15V58Q69 61 66 61Q50 59 36 66Q22 59 6 61Q3 61 3 58V15Q3 12.500 5 12Z",
    body:
      p("M6 15H66V58Q48 56 36 62Q24 56 6 58Z", "#2a62b4") +
      p("M11 15Q26 12 36 19V55Q25 49 11 51Z", CREAM) +
      p("M61 15Q46 12 36 19V55Q47 49 61 51Z", "#f3dca9") +
      p("M45 13.500H54V40L49.500 35L45 40Z", "#d9402c"),
    gloss: ""
  },
  // a young plant with its roots showing in the soil
  quiz3: {
    sil: "M33 34V29Q12 27 10 5Q31 4 36 18Q41 4 62 5Q60 27 39 29V34H59Q64 34 64 39V64Q64 69 59 69H13Q8 69 8 64V39Q8 34 13 34Z",
    body:
      p("M33 26Q17 24 14 9Q29 9 33 26Z", "#3fae5e") +
      p("M39 26Q55 24 58 9Q43 9 39 26Z", "#3fae5e") +
      r(11, 37, 50, 29, 2.5, "#7a3f1f") +
      line(
        "M36 38V61.500M36 42Q28 47 17 48.500M36 49Q29 54 25 61M36 42Q44 47 55 48.500M36 49Q43 54 47 61",
        "#ffe3a6",
        3.6
      ),
    gloss: ""
  }
};

/* one pin. full: how much of it is done, 0 to 1. Its metal and colours come up from the foot that far */
let nth = 0;
export function pinArt(id, full) {
  const k = PINS[id],
    u = "pn" + ++nth,
    top = 69 - 66 * full,
    metal = (a, b, d) =>
      `<linearGradient id="${u}${a}" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${b[0]}"/><stop offset=".3" stop-color="${b[1]}"/><stop offset=".55" stop-color="${b[2]}"/><stop offset=".75" stop-color="${b[1]}"/><stop offset="1" stop-color="${d}"/></linearGradient>`;
  // cut from one sheet: the side of the metal under it, its face, and the enamel laid in between thin walls of metal
  const coat = (m, side) =>
    `<path fill-rule="evenodd" d="${k.sil}" transform="translate(0 2.5)" fill="${side}" stroke="${side}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path fill-rule="evenodd" d="${k.sil}" fill="url(#${u}${m})" stroke="url(#${u}${m})" stroke-width="2" stroke-linejoin="round"/>`;
  return (
    `<svg class="pin" viewBox="0 0 72 74" aria-hidden="true"><defs>` +
    (full < 1 ? metal("p", ["#b3bdca", "#7f8b9b", "#657182"], "#4b5563") : "") +
    (full
      ? metal("g", ["#fff3c4", "#e9bd55", "#b9852a"], "#8a5d17") +
        (full < 1 ? `<clipPath id="${u}c"><rect x="-2" y="${top.toFixed(1)}" width="76" height="80"/></clipPath>` : "")
      : "") +
    `</defs>` +
    // the bare pin: the same picture pressed in pewter
    (full < 1
      ? coat("p", "#2f3744") + `<g stroke="#8c98a8" stroke-width="1.8" stroke-linejoin="round">${bare(k.body)}</g>`
      : "") +
    (full
      ? `<g${full < 1 ? ` clip-path="url(#${u}c)"` : ""}>${coat("g", "#6d4712")}<g stroke="url(#${u}g)" stroke-width="2.4" stroke-linejoin="round">${k.body}</g>` +
        (k.gloss ? `<path d="${k.gloss}" fill="#fff" opacity=".32"/>` : "") +
        `</g>`
      : "") +
    `</svg>`
  );
}
// the same drawing without its colours: every one becomes a grey as light or dark as it was
const bare = s =>
  s.replace(/#([0-9a-f]{6})/g, (_, h) => {
    const l =
        (parseInt(h.slice(0, 2), 16) * 0.3 + parseInt(h.slice(2, 4), 16) * 0.59 + parseInt(h.slice(4), 16) * 0.11) /
        255,
      v = a => Math.round(a).toString(16).padStart(2, "0");
    return "#" + v(52 + l * 78) + v(61 + l * 82) + v(74 + l * 86);
  });
