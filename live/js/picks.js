/* Pedal Pull: the Pick case.
   A side collection of 32 guitar picks in five eras, at most 8 to an era so each era is one row. Picks are earned only by playing, never from boxes (see
   PICK_EARN): a Battle win, a three-star gig, a perfect quiz, the day's challenge and a finished family. The pick you carry gives a small boost in Battle of the Bands and Gig Night, and picks
   you own add questions to the daily quiz.

   House rules, as for pedals: no company names, logos or people's names on the drawings, every fact on a pick
   comes from the sources listed with it, and real tortoiseshell is drawn, never sold. Product names can appear in
   the text. Nothing here is shown as a price. */
import { $, esc, S, save, TIERS, toast } from "./core.js";
import { SFX } from "./sound.js";
import { rng, seedOf } from "./pedal-art.js";

/* ---------- the rules ---------- */
export const PICK_ODDS = [50, 26, 14, 7, 3]; // rarity of that pick, Common to Legendary, adds up to 100
export const PICK_DUP_PARTS = [3, 5, 10, 25, 60]; // parts for a copy of a pick you already own
export const PICK_SET_BONUS = 2; // boxes for finding every pick
/* picks are earned by playing:
   - Battle: the day's first win gives a pick; a 2 to 0 win rolls one rarity higher
   - Gig Night: the first gig to reach 3 stars today gives a pick (one a day)
   - Quiz: all of the day's questions right gives a pick
   - Today's challenge: claiming it gives a pick
   - Crate Dig: the day's first crate with 3 stars gives a pick
   - Mystery Pedal: the day's first set with 3 stars gives a pick
   - A finished family gives a pick from the era its sound comes from (PICK_ERA_OF), one you don't have if any
   One Battle pick and one Gig Night pick a day keep the Pick case a few weeks' chase: at 3 of each, a player who
   played everything filled it in about 11 days (econ pacing sim, 2026-12-24). */
export const PICK_EARN = {
  battle: "for a Battle win",
  gig: "for a three-star gig",
  quiz: "for a perfect quiz",
  day: "for today's challenge",
  fam: "for a finished family",
  crate: "for a three-star crate",
  mystery: "for three Mystery Pedal stars"
};
// the pick era a family's sound comes from, by the first year of its pedals: 1 celluloid, 2 nylon, 3 modern plastics
export const PICK_ERA_OF = year => (year < 1961 ? 1 : year < 1981 ? 2 : 3);
/* Battle: the pick you carry adds to the first card you play in one row, once per match. Its feel picks the row:
   a light pick suits the Effects row, a medium one Drive and a heavy one Fuzz. Epic and legendary picks add 3. */
export const PICK_ROW = { light: 2, medium: 0, heavy: 1 };
export const pickBoost = p => (p.t >= 3 ? 3 : 2);
// Gig Night: a band that asks for a light touch or a heavy attack adds this to the Crowd when your pick matches
export const PICK_CROWD = 0.5;
export const FEEL = { light: "Light", medium: "Medium", heavy: "Heavy" };

const W = "https://en.wikipedia.org/wiki/Guitar_pick",
  PG = "https://www.premierguitar.com/gear/the-surprisingly-long-history-of-the-guitar-pick",
  PGS = "https://www.premierguitar.com/the-spectrum-of-plectrum",
  SJ = "https://stringjoy.com/history-of-guitar-pick-materials/",
  VG = "https://vintageguitar.com/30362/whats-so-special-about-guitar-picks",
  MR =
    "https://www.musicradar.com/news/jimmy-dunlop-its-the-dunlop-way-wed-take-a-product-and-deconstruct-it-and-then-rebuild-it-the-way-we-think-it-should-be-built",
  TX = "https://www.jimdunlop.com/tortex-jazz-iii-pick-heavy/",
  TXC = "https://www.zzounds.com/item--DNP41812",
  NY = "https://lifestyle.jimdunlop.com/the-original-color-coded-pick-line/",
  HF = "https://www.jimdunlop.com/herco-flex-50-pick-medium/",
  J3 = "https://www.guitarcenter.com/Dunlop/Nylon-Jazz-III-Guitar-Pick-Red-6-Pack-1274228081977.gc",
  FC = "https://www.fender.com/en-US/accessories/picks/premium-celluloid-picks-351-shape--12-pack/1980351702.html",
  TP = "https://en.wikipedia.org/wiki/Thumbpick",
  TW = "https://en.wikipedia.org/wiki/Dunlop_Manufacturing",
  JD = "https://jimdunlop.com/jazz-iii-nylon-pick",
  JX = "https://jimdunlop.com/jazz-iii-xl-nylon-pick",
  BS = "https://jimdunlop.com/big-stubby-nylon-pick-3-0mm",
  FP = "https://fender.com/articles/tech-talk/pick-your-pick-a-plectrum-primer",
  GW = "https://www.guitarworld.com/news/brian-may-explains-why-he-uses-a-sixpence-as-a-pick",
  DZ = "https://guitarpickzone.com/delrin-guitar-picks/";
// the photos the drawings follow (Wikimedia Commons)
const PH17 = "https://commons.wikimedia.org/wiki/File:17_Assorted_Guitar_Picks.jpg",
  PHK = "https://commons.wikimedia.org/wiki/Category:Guitar_picks",
  AP = "https://anniespicks.weebly.com/",
  PHT = AP + "tortoiseshellgenuine.html",
  PHC = AP + "kork-grip.html",
  PHF = AP + "finger-and-thumbpicks.html",
  PHG = AP + "gemstones-glass-etc.html",
  PHM = AP + "mannys.html",
  PHD = AP + "dunlop.html",
  PHE = AP + "fender1.html",
  PH6 = "https://commons.wikimedia.org/wiki/File:English_Sixpence_1958.jpg",
  PHL = "https://hufschmidguitars.bigcartel.com/product/tortoise_shell_galalith",
  PHH =
    "https://commons.wikimedia.org/wiki/File:HERCO_FLEX_75_guitar_pick_-_Taken_with_closeup_lens_No.3_and_10_(photozou_26713054)_by_Ludwig_D._Omen.jpg",
  PHN =
    "https://commons.wikimedia.org/wiki/File:Animal_horn_guitar_pick_handcrafted_by_picksmith_Dustin_Michael_Headrick_of_Master_Artisan_Guitar_Picks_and_Nashville_Picks.jpg";

export const PICK_ERAS = [
  { n: "Before plastic", b: "Quill, horn and shell, before the 1920s." },
  { n: "Celluloid", b: "The first plastic picks, and the numbered shapes still made today." },
  { n: "Nylon", b: "Bendy, grippy and colour-coded by gauge, from 1961." },
  { n: "Modern plastics", b: "Matte acetal and harder plastics, from 1981." },
  { n: "Rare materials", b: "Wood, stone, glass and an early milk-based plastic." }
];

/* Every pick: id, n name, e era, t tier, f feel, y year (only where a source gives one), yr the year as shown,
   s shape, m material (its look in pickArt), g gauge printed on it, story, src sources, ph the photo it follows,
   fl what the sources disagree on. */
export const PICKS = [
  {
    id: "pk-quill",
    n: "Feather quill",
    e: 0,
    t: 2,
    f: "light",
    yr: "Before the 1800s",
    s: "quill",
    m: "quill",
    story:
      "Before shell and plastic, players plucked with cut feather quills, likely the first standard picks. Harpsichords used quill plectra until about 1800.",
    src: [W, TP]
  },
  {
    id: "pk-horn",
    n: "Horn pick",
    e: 0,
    t: 1,
    f: "heavy",
    yr: "Oldest materials",
    s: "351",
    m: "horn",
    story:
      "Horn, bone and leather are among the oldest pick materials. A horn pick is thick and stiff, with a honey-coloured glow when held to the light.",
    src: [W],
    ph: PHN
  },
  {
    id: "pk-shell",
    n: "Tortoiseshell pick",
    e: 0,
    t: 4,
    f: "heavy",
    y: 1885,
    yr: "1885",
    s: "354",
    m: "tortoise",
    story:
      "A pick cut from hawksbill turtle shell was patented in 1885. Shell was prized for its stiffness and bright tone until the trade was banned under CITES in 1973. Real ones can't be sold without antique papers, so this one stays in the case.",
    src: [SJ, PG, W],
    ph: PHT
  },
  {
    id: "pk-thumb",
    n: "Thumb pick",
    e: 0,
    t: 1,
    f: "medium",
    yr: "Before the 1920s",
    s: "thumb",
    m: "thumbShell",
    story:
      "A thumb pick sits on a ring around the thumb, so the fingers stay free to pick. Banjo and mandolin players used thumb and finger picks before the 1920s.",
    src: [TP, W],
    ph: PHF
  },
  {
    id: "pk-cork",
    n: "Cork-grip pick",
    e: 0,
    t: 3,
    f: "medium",
    y: 1917,
    yr: "1917",
    s: "354",
    m: "cork",
    story:
      "Early makers fought slipping picks with rubber discs (1896), ridged faces and thumb holes. A pick with a cork grip was patented in 1917.",
    src: [W],
    ph: PHC
  },
  {
    id: "pk-cel351",
    n: "Shell celluloid 351",
    e: 1,
    t: 0,
    f: "medium",
    y: 1922,
    yr: "1920s",
    s: "351",
    m: "celluloid",
    story:
      "Celluloid was the first plastic used for picks, often made in a tortoiseshell pattern. The rounded-triangle 351 became the standard shape and is still the most common pick.",
    src: [PG, W, FC],
    ph: PH17,
    fl: ["The first celluloid picks are dated 1922 by some sources and 1902 by others."]
  },
  {
    id: "pk-pearl",
    n: "Pearloid celluloid 351",
    e: 1,
    t: 0,
    f: "light",
    yr: "Celluloid era",
    s: "351",
    m: "pearl",
    g: ".46",
    story:
      "Celluloid comes in swirled finishes, from white pearl to abalone, and in gauges as thin as 0.46 mm. It feels a little soft and gives a mellower tone.",
    src: [FC, PGS],
    ph: PHK
  },
  {
    id: "pk-354",
    n: "Large teardrop 354",
    e: 1,
    t: 1,
    f: "medium",
    yr: "1920s",
    s: "354",
    m: "celluloidAmber",
    story:
      "The first celluloid pick maker numbered his shapes, and many of the numbers stuck. The 354 is a larger, rounder teardrop than the 351.",
    src: [PG]
  },
  {
    id: "pk-358",
    n: "Small teardrop 358",
    e: 1,
    t: 1,
    f: "heavy",
    yr: "1920s",
    s: "358",
    m: "celluloidBlack",
    story: "The 358 is a small, pointed teardrop, one of the numbered shapes from the 1920s that are still made.",
    src: [PG]
  },
  {
    id: "pk-print",
    n: "Custom printed pick",
    e: 1,
    t: 3,
    f: "medium",
    y: 1938,
    yr: "1938",
    s: "351",
    m: "printed",
    story:
      "From the early 1930s players had their names printed on picks, and by 1938 you could order up to 12 block letters. Printed picks are where pick collecting began.",
    src: [W, PG],
    ph: PHM
  },
  {
    id: "pk-shop",
    n: "Music shop pick",
    e: 1,
    t: 2,
    f: "medium",
    yr: "Shop giveaway",
    s: "351",
    m: "shop",
    story:
      "Music shops once gave away picks printed with the shop's name. Some collectors chase only these, and one has picks from 49 US states.",
    src: [VG],
    ph: PHM
  },
  {
    id: "pk-nylon",
    n: "First nylon pick",
    e: 2,
    t: 1,
    f: "light",
    y: 1961,
    yr: "1961",
    s: "351",
    m: "nylonGrip",
    story:
      "The first nylon pick came out in 1961. Nylon bends without cracking, and a raised pattern on the face stops it slipping.",
    src: [W, HF],
    ph: PHH
  },
  {
    id: "pk-grey",
    n: "Grey nylon .60",
    e: 2,
    t: 0,
    f: "light",
    y: 1975,
    yr: "1975",
    s: "351",
    m: "nylonGrey",
    g: ".60",
    story:
      "These nylon picks printed each gauge in millimetres and gave every gauge its own shade of grey. They began the colour-coded gauges most picks use now.",
    src: [NY, TX, MR],
    fl: ["The year comes from an interview that dates the next shape to 'a year after'."]
  },
  {
    id: "pk-jazz",
    n: "Jazz III",
    e: 2,
    t: 2,
    f: "heavy",
    y: 1976,
    yr: "1976",
    s: "jazz",
    m: "redNylon",
    story:
      "In 1976 a small, sharp pick was shaped after the teardrops jazz players used. The red nylon Jazz III is 1.38 mm thick with a molded grip, and a brighter black version is called the Stiffo.",
    src: [MR, J3, JD],
    ph: PH17
  },
  {
    id: "pk-fin",
    n: "Shark's fin",
    e: 2,
    t: 2,
    f: "medium",
    yr: "Odd shape",
    s: "fin",
    m: "yellowNylon",
    story:
      "The shark's fin can be played on its blunt end, or its little teeth can be raked across the strings for a fuller chord.",
    src: [W],
    ph: PHK
  },
  {
    id: "pk-orange",
    n: "Tortex .60",
    e: 3,
    t: 0,
    f: "light",
    y: 1981,
    yr: "1981",
    s: "351",
    m: "matteOrange",
    g: ".60",
    story:
      "Tortex picks, made of acetal, came out in 1981 to feel like old tortoiseshell, with a treated surface for grip. Each gauge has its own colour, and orange is 0.60 mm.",
    src: [TX, TXC, TW],
    ph: PH17
  },
  {
    id: "pk-yellow",
    n: "Tortex .73",
    e: 3,
    t: 0,
    f: "medium",
    y: 1981,
    yr: "1981",
    s: "351",
    m: "matteYellow",
    g: ".73",
    story: "Yellow marks 0.73 mm, a medium gauge. Acetal is hard-wearing, with a fairly neutral tone.",
    src: [TXC, SJ],
    ph: PH17
  },
  {
    id: "pk-blue",
    n: "Tortex 1.0",
    e: 3,
    t: 0,
    f: "heavy",
    y: 1981,
    yr: "1981",
    s: "351",
    m: "matteBlue",
    g: "1.0",
    story:
      "Blue marks 1.0 mm, a heavy gauge. These picks are still made in California and are their maker's bestselling line.",
    src: [TXC, TX],
    ph: PH17
  },
  {
    id: "pk-amber",
    n: "Amber polyetherimide",
    e: 3,
    t: 2,
    f: "heavy",
    yr: "Around 2000",
    s: "351",
    m: "amber",
    g: "1.0",
    story:
      "Picks of extruded polyetherimide appeared around 2000. The amber plastic is harder and brighter than acetal, and its maker says it comes closest to real tortoiseshell.",
    src: [PGS, MR],
    ph: PH17,
    fl: ["The year is worked out from a 2008 interview, not stated outright."]
  },
  {
    id: "pk-carbon",
    n: "Carbon fibre pick",
    e: 3,
    t: 1,
    f: "heavy",
    yr: "Modern",
    s: "351",
    m: "carbon",
    story: "Carbon fibre picks are very durable and stiff for their weight.",
    src: [W]
  },
  {
    id: "pk-wood",
    n: "Hardwood pick",
    e: 4,
    t: 1,
    f: "heavy",
    yr: "Handmade",
    s: "351",
    m: "wood",
    story:
      "Hardwoods like rosewood and cocobolo give a warmer tone. Wooden picks don't flex, and soft woods wear down quickly.",
    src: [W, PGS, SJ]
  },
  {
    id: "pk-stone",
    n: "Stone pick",
    e: 4,
    t: 2,
    f: "heavy",
    yr: "Handmade",
    s: "354",
    m: "stone",
    story: "Stone is one of the most durable pick materials, outlasted only by metal.",
    src: [SJ, W],
    ph: PHG
  },
  {
    id: "pk-galalith",
    n: "Galalith pick",
    e: 4,
    t: 3,
    f: "heavy",
    yr: "Early plastic",
    s: "354",
    m: "galalith",
    story:
      "Galalith is an early plastic made from casein, a milk protein. Its fans say it comes close to the tone of tortoiseshell.",
    src: [W],
    ph: PHL
  },
  {
    id: "pk-glass",
    n: "Glass pick",
    e: 4,
    t: 3,
    f: "heavy",
    yr: "Handmade",
    s: "351",
    m: "glass",
    story:
      "Glass is harder and heavier than metal or plastic, with a wide range of tones. It's rare because it's hard to shape.",
    src: [W],
    ph: PHG
  },
  {
    id: "pk-finger",
    n: "Metal finger pick",
    e: 0,
    t: 1,
    f: "medium",
    yr: "Before the 1920s",
    s: "finger",
    m: "brass",
    story:
      "A finger pick is a thin metal band that wraps the fingertip, with a blade that curls under it. Most guitar players used thumb and finger picks before the 1920s, and banjo players still do.",
    src: [W, TP],
    ph: PHD
  },
  {
    id: "pk-355",
    n: "Triangle 355",
    e: 1,
    t: 1,
    f: "medium",
    yr: "Numbered shape",
    s: "tri355",
    m: "celluloid",
    lab: "MEDIUM",
    story:
      "The 355 is a large triangle with three pointed ends, so any corner can play. The rounder 346 has three rounded edges instead.",
    src: [FP],
    ph: PHE
  },
  {
    id: "pk-jazzxl",
    n: "Jazz III XL",
    e: 2,
    t: 1,
    f: "heavy",
    yr: "Jazz III family",
    s: "jazzxl",
    m: "redNylonClear",
    story:
      "The XL keeps the sharp tip and quick-release edge of the Jazz III in a larger shape that's easier to hold. It's 1.38 mm red nylon too.",
    src: [JX, JD],
    ph: JX
  },
  {
    id: "pk-acrylic",
    n: "Acrylic pick",
    e: 3,
    t: 2,
    f: "heavy",
    yr: "From about 1980",
    s: "home",
    m: "acrylic",
    story:
      "Acrylic picks date from as early as 1980. Acrylic doesn't crack or yellow, it can be heat tempered to last, and it's often cut thick in shapes like this home plate.",
    src: [W],
    ph: PHG
  },
  {
    id: "pk-delrin",
    n: "Delrin 500",
    e: 3,
    t: 0,
    f: "medium",
    yr: "Acetal",
    s: "351",
    m: "delrin",
    g: ".71",
    story:
      "Delrin is a trade name for acetal, the plastic many players moved to once tortoiseshell was outlawed. These smooth white picks have been a staple for years, though they can slip in sweaty fingers.",
    src: [W, DZ],
    ph: PHD
  },
  {
    id: "pk-stubby",
    n: "Clear Stubby",
    e: 3,
    t: 1,
    f: "heavy",
    yr: "Thick pick",
    s: "stubby",
    m: "lexan",
    story:
      "Lexan is glossy and glass-like, and it's used for thick picks over 1 mm, like this small clear one with a raised grip. Its maker later remade the Big Stubby in nylon, up to 3 mm thick.",
    src: [W, BS],
    ph: PHD
  },
  {
    id: "pk-coin",
    n: "Sixpence coin",
    e: 4,
    t: 3,
    f: "heavy",
    yr: "Coin pick",
    s: "coin",
    m: "coin",
    story:
      "Some players pick with a coin. A famous rock guitarist uses an old British sixpence: its milled edge, turned to the string, adds a gritty bite, and soft pre-1950 coins don't hurt the strings.",
    src: [GW, W, FP],
    ph: PH6
  },
  {
    id: "pk-felt",
    n: "Felt pick",
    e: 4,
    t: 2,
    f: "light",
    yr: "Soft pick",
    s: "354",
    m: "felt",
    story:
      "Felt is one of the softest pick materials, alongside rubber and leather. Collectors keep old felt picks like this blue one, made in Germany in the 1970s.",
    src: [W, PHG],
    ph: PHG
  }
];
export const pickById = Object.fromEntries(PICKS.map(p => [p.id, p]));
export const pickFound = () => PICKS.filter(p => S.picks[p.id]).length;

/* ---------- drawing ----------
   Each pick is drawn from above in a 100 x 110 frame, in the same flat style as the pedals: an outline from its
   shape (s) and a face from its material (m). No logos or names are drawn; a gauge number is the only print. */
const SHAPES = {
  351: "M50 103C44 103 13 62 9 38C5 17 24 6 50 6C76 6 95 17 91 38C87 62 56 103 50 103Z",
  354: "M50 104C42 104 15 72 12 46C9 20 27 5 50 5C73 5 91 20 88 46C85 72 58 104 50 104Z",
  358: "M50 96C45 96 24 66 22 45C20 25 33 14 50 14C67 14 80 25 78 45C76 66 55 96 50 96Z",
  jazz: "M50 95C48 95 28 65 26 45C24 26 36 17 50 17C64 17 76 26 74 45C72 65 52 95 50 95Z",
  tri: "M44 93Q50 104 56 93L87 39Q93 27 79 26L21 26Q7 27 13 39Z",
  quill: "M47 6C55 6 58 18 57 38C56 60 53 84 50 104C47 84 44 60 43 38C42 18 41 6 47 6Z",
  fin: (() => {
    // a curved fin: smooth on the right, six small teeth down the left edge
    let d = "M33 104C62 96 87 70 92 41C96 18 77 6 55 8C37 10 24 21 22 35";
    const x0 = 22,
      y0 = 35,
      x1 = 33,
      y1 = 104,
      n = 6;
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n,
        xa = x0 + (x1 - x0) * a,
        ya = y0 + (y1 - y0) * a,
        xb = x0 + (x1 - x0) * b,
        yb = y0 + (y1 - y0) * b;
      d += `Q${(xa + (xb - xa) * 0.35 - 9).toFixed(1)} ${(ya + (yb - ya) * 0.2).toFixed(1)} ${xb.toFixed(1)} ${yb.toFixed(1)}`;
    }
    return d + "Z";
  })(),
  thumb: "M58 46C74 56 84 78 76 104C67 98 58 80 50 58Z",
  // the shapes added with the second set of picks, each drawn from its photo
  tri355: "M50 101Q46 105 42 98L9 31Q5 20 17 20L83 20Q95 20 91 31L58 98Q54 105 50 101Z",
  jazzxl: "M50 103C47 99 21 70 18 46C15 22 31 9 50 9C69 9 85 22 82 46C79 70 53 99 50 103Z",
  home: "M25 12L75 12Q85 12 85 22L85 64Q85 68 82 71L54 100Q50 104 46 100L18 71Q15 68 15 64L15 22Q15 12 25 12Z",
  stubby: "M50 101C44 101 12 44 10 31C8 19 16 13 28 13L72 13C84 13 92 19 90 31C88 44 56 101 50 101Z",
  coin: "M10 56A40 40 0 1 0 90 56A40 40 0 1 0 10 56Z",
  finger: "M38 40C44 37 56 37 62 40C64 66 58 92 50 104C42 92 36 66 38 40Z"
};
// flat colours of each material: [base, light, dark]
const MAT = {
  quill: ["#efe8d6", "#fbf8ef", "#cfc3a4"],
  horn: ["#b8731f", "#e8b45a", "#5c2f0c"],
  tortoise: ["#2e1206", "#e0a043", "#120602"],
  thumbShell: ["#3a1a08", "#e3cf6a", "#170802"],
  cork: ["#4a1a10", "#c76a34", "#1f0905"],
  celluloid: ["#6e1b13", "#dc6c3a", "#260806"],
  celluloidAmber: ["#8a4a17", "#e7a14a", "#3a1a06"],
  celluloidBlack: ["#1c1c1f", "#5a5a62", "#000000"],
  pearl: ["#f3efe6", "#ffffff", "#d9d1c2"],
  printed: ["#4a1c0c", "#d98a3a", "#1c0904"],
  shop: ["#f6f4ef", "#ffffff", "#d7d3ca"],
  nylonGrip: ["#8e959c", "#c0c6cc", "#5d636a"],
  nylonGrey: ["#b5babf", "#d9dde0", "#868b91"],
  redNylon: ["#c4142e", "#f0566a", "#7a0717"],
  yellowNylon: ["#f2cf1f", "#fbe878", "#b8960b"],
  matteOrange: ["#ee7a28", "#f7a463", "#b9561a"],
  matteYellow: ["#f2c12e", "#f8dc7d", "#bf9213"],
  matteBlue: ["#2b58c9", "#5f86e0", "#183b91"],
  amber: ["#e3a62f", "#f7d27a", "#a56d12"],
  carbon: ["#1e2023", "#4a4e54", "#0b0c0d"],
  wood: ["#dcbf92", "#efdcb9", "#a07a4c"],
  stone: ["#b23e1a", "#e9763e", "#6a1d0b"],
  galalith: ["#cf5418", "#f39143", "#7c2808"],
  glass: ["#dfe5e8", "#ffffff", "#98a8b0"],
  brass: ["#b3a27a", "#e6dab6", "#6f6243"],
  redNylonClear: ["#e8242c", "#ff7262", "#a3101a"],
  acrylic: ["#3db3b0", "#93e4dd", "#1c6e6c"],
  delrin: ["#f3f4f1", "#ffffff", "#c9cbc6"],
  lexan: ["#e6ecef", "#ffffff", "#9fb0b8"],
  coin: ["#a3a49f", "#dcddd8", "#5f605b"],
  felt: ["#2d4ea6", "#5a7bd0", "#1a2f6e"]
};
let pid = 0;
// a few soft blobs for mottled materials (tortoiseshell, horn, celluloid), placed by the pick's id
function blobs(seed, n, cols, op) {
  const r = rng(seedOf(seed));
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = 8 + r() * 84,
      y = 6 + r() * 98,
      rx = 6 + r() * 14,
      ry = 4 + r() * 10,
      a = Math.round(r() * 180);
    s +=
      `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" ` +
      `transform="rotate(${a} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${cols[i % cols.length]}" opacity="${op}"/>`;
  }
  return s;
}
/* the SVG for one pick. dim draws the outline of a pick you haven't found. */
export function pickArt(p, dim) {
  const k = "pk" + ++pid,
    d = SHAPES[p.s],
    [c, hi, lo] = MAT[p.m];
  const thumb = p.s === "thumb",
    finger = p.s === "finger";
  // a finger pick's band round the fingertip, with its side holes, as on the photo
  const band = (fill, st) =>
    `<path d="M18 24C34 9 66 9 82 24L80 46C64 35 36 35 20 46Z" fill="${fill}"${st ? ` stroke="${st}" stroke-width="1.2"` : ""}/>` +
    (st
      ? `<path d="M22 41C36 31 64 31 78 41" stroke="#000" stroke-width="2" fill="none" opacity=".25"/>` +
        `<circle cx="28" cy="30" r="3.4" fill="#000" opacity=".5"/><circle cx="72" cy="30" r="3.4" fill="#000" opacity=".5"/>`
      : "");
  const ring = finger
    ? band
    : thumb
      ? (fill, st) =>
          `<ellipse cx="44" cy="34" rx="30" ry="15" fill="none" stroke="${fill}" stroke-width="10"/>` +
          (st ? `<ellipse cx="44" cy="34" rx="30" ry="15" fill="none" stroke="${st}" stroke-width="1"/>` : "")
      : () => "";
  if (dim)
    return (
      `<svg class="pkart" viewBox="0 0 100 110" aria-hidden="true">${ring("rgba(128,128,140,.22)")}` +
      `<path d="${d}" fill="rgba(128,128,140,.18)" stroke="rgba(128,128,140,.55)" stroke-width="1.6" ` +
      `stroke-dasharray="4 3"/></svg>`
    );
  let face = "";
  const m = p.m;
  if (m === "tortoise" || m === "thumbShell")
    // real shell, from the photos: dark see-through brown with a few big honey patches
    face =
      `<filter id="${k}f" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2"/></filter>` +
      `<g filter="url(#${k}f)">${blobs(p.id, 12, [hi, "#c27526", hi], 0.72)}${blobs(p.id + "b", 7, [lo], 0.75)}</g>`;
  else if (m === "celluloid" || m === "cork" || m === "celluloidAmber" || m === "printed")
    // soft mottling: many small patches, blurred, light over dark
    face =
      `<filter id="${k}f" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.6"/></filter>` +
      `<g filter="url(#${k}f)">${blobs(p.id, 26, [hi, "#f2b866", hi], 0.5).replace(/rx="([\d.]+)"/g, (_, r) => `rx="${(r * 0.6).toFixed(1)}"`)}` +
      `${blobs(p.id + "b", 14, [lo], 0.65).replace(/ry="([\d.]+)"/g, (_, r) => `ry="${(r * 0.6).toFixed(1)}"`)}</g>`;
  else if (m === "horn")
    face =
      blobs(p.id, 8, [hi], 0.5) +
      `<path d="M30 10C40 40 36 70 48 104M60 8C56 40 66 70 54 104" stroke="${lo}" stroke-width="5" fill="none" opacity=".35"/>`;
  else if (m === "pearl")
    face =
      blobs(p.id, 10, ["#f6d9df", "#d8e8f5", "#efe6cf", "#ffffff"], 0.7) +
      `<path d="M14 30C34 22 52 44 80 30M18 56C40 48 58 70 82 58" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/>`;
  else if (m === "galalith")
    // orange casein with darker swirls, as on the maker's photo (the inlay is left off)
    face =
      `<filter id="${k}f" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2"/></filter>` +
      `<g filter="url(#${k}f)">${blobs(p.id, 10, [lo, "#a83a10"], 0.45).replace(/ry="([\d.]+)"/g, (_, r) => `ry="${(r * 0.45).toFixed(1)}"`)}${blobs(p.id + "b", 6, [hi], 0.4)}</g>`;
  else if (m === "wood") {
    // pale hardwood with short dark streaks running tip to top, as on the photo
    const r = rng(seedOf(p.id + "w"));
    for (let n = 0; n < 34; n++) {
      const x = 6 + r() * 88,
        y = r() * 90,
        h = 10 + r() * 34,
        w = (x + (r() - 0.5) * 3).toFixed(1);
      face += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}Q${w} ${(y + h / 2).toFixed(1)} ${(x + (r() - 0.5) * 2).toFixed(1)} ${(y + h).toFixed(1)}" stroke="${n % 3 ? "#9a6a3a" : "#7a4a22"}" stroke-width="${(0.5 + r() * 1.6).toFixed(1)}" stroke-linecap="round" fill="none" opacity="${(0.35 + r() * 0.4).toFixed(2)}"/>`;
    }
  } else if (m === "stone")
    // banded agate, from the photo: soft rings of darker and lighter red
    face =
      `<filter id="${k}f" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.8"/></filter><g filter="url(#${k}f)">` +
      [0, 1, 2, 3, 4, 5]
        .map(
          i =>
            `<ellipse cx="${44 + i * 1.6}" cy="${50 - i * 2.2}" rx="${42 - i * 6.5}" ry="${36 - i * 5.5}" fill="none" ` +
            `stroke="${i % 2 ? hi : lo}" stroke-width="${3 + (i % 3)}" opacity=".5"/>`
        )
        .join("") +
      `</g>`;
  else if (m === "carbon")
    face =
      `<pattern id="${k}w" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
      `<rect width="4" height="8" fill="${hi}" opacity=".35"/><rect x="4" width="4" height="4" fill="${hi}" opacity=".2"/></pattern>` +
      `<rect width="100" height="110" fill="url(#${k}w)"/>`;
  else if (m === "glass")
    // clear glass with coloured strips and a few bubbles inside, as on the photo
    face =
      `<path d="M30 20L41 20L39 66L33 80Z" fill="#4c5fd4" opacity=".9"/>` +
      `<path d="M57 12L57 96M57 30L67 84M70 24L70 80" stroke="#15181c" stroke-width="2.6" fill="none"/>` +
      `<circle cx="27" cy="52" r="2" fill="none" stroke="#8a979e" stroke-width=".8"/><circle cx="24" cy="66" r="1.1" fill="#8a979e"/>` +
      `<circle cx="74" cy="44" r="1.2" fill="#8a979e"/>`;
  else if (m === "acrylic") {
    // turquoise acrylic set like a mosaic, pieces split by thin dark cracks, as on the photo (the maker's mark is left off)
    const r = rng(seedOf(p.id + "k")),
      pt = [];
    for (let y = 0; y < 7; y++) {
      pt.push([]);
      for (let x = 0; x < 6; x++) pt[y].push([x * 20 - 4 + r() * 12, y * 18 - 4 + r() * 10]);
    }
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 6; x++) {
        const [ax, ay] = pt[y][x];
        if (r() < 0.5)
          face += `<circle cx="${(ax + 8).toFixed(1)}" cy="${(ay + 8).toFixed(1)}" r="${(5 + r() * 4).toFixed(1)}" fill="${hi}" opacity=".35"/>`;
        for (const [bx, by] of [x < 5 && pt[y][x + 1], y < 6 && pt[y + 1][x]].filter(Boolean))
          face += `<path d="M${ax.toFixed(1)} ${ay.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}" stroke="#163231" stroke-width="${(0.7 + r() * 0.9).toFixed(1)}" opacity=".75"/>`;
      }
  } else if (m === "felt") {
    // soft blue felt: a fuzzy, matte face
    const r = rng(seedOf(p.id + "f"));
    for (let n = 0; n < 90; n++)
      face += `<circle cx="${(r() * 100).toFixed(1)}" cy="${(r() * 110).toFixed(1)}" r="${(0.5 + r() * 1.1).toFixed(1)}" fill="${n % 2 ? hi : lo}" opacity=".55"/>`;
  } else if (m === "lexan") {
    // clear and thick, with a round raised grip in the middle covered in tiny squares, as on the photo
    let dots = "";
    for (let y = 30; y <= 56; y += 3)
      for (let x = 36; x <= 64; x += 3)
        if ((x - 50) ** 2 + (y - 43) ** 2 < 15 * 15)
          dots += `<rect x="${x - 0.8}" y="${y - 0.8}" width="1.6" height="1.6" fill="#fff" opacity=".7"/>`;
    face =
      `<circle cx="50" cy="43" r="16" fill="#fff" opacity=".18" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/>` +
      dots;
  } else if (m === "coin") {
    // a worn cupronickel coin: a raised rim with a ring of beads and a faint plant in the middle (no head or lettering)
    let beads = "";
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      beads += `<circle cx="${(50 + Math.cos(a) * 33).toFixed(1)}" cy="${(56 + Math.sin(a) * 33).toFixed(1)}" r="1.1" fill="${lo}" opacity=".7"/>`;
    }
    face =
      `<circle cx="50" cy="56" r="37" fill="none" stroke="${hi}" stroke-width="3" opacity=".7"/>` +
      beads +
      `<path d="M50 80V38M50 56C40 50 34 52 30 46M50 56C60 50 66 52 70 46M50 66C42 62 36 66 32 62M50 66C58 62 64 66 68 62" stroke="${lo}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".55"/>` +
      `<circle cx="50" cy="36" r="5" fill="none" stroke="${lo}" stroke-width="2" opacity=".55"/>`;
  } else if (m === "brass") face = `<circle cx="50" cy="62" r="5.5" fill="#000" opacity=".55"/>`;
  else if (m === "nylonGrip") {
    // raised dots round the edge and a raised ring in the middle, as on the photo (the logo inside is left off)
    let dots = "";
    for (let y = 12; y < 66; y += 4.2)
      for (let x = 10; x < 92; x += 4.2) {
        const dx = x - 50,
          dy = y - 40;
        if (dx * dx + dy * dy < 25 * 25) continue;
        dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.25" fill="${hi}" opacity=".85"/>`;
      }
    face =
      dots +
      `<circle cx="50" cy="40" r="21" fill="none" stroke="${hi}" stroke-width="2.2"/>` +
      `<circle cx="50" cy="40" r="17" fill="none" stroke="${lo}" stroke-width="1.2" opacity=".7"/>`;
  } else if (m === "redNylon") {
    let dots = "";
    for (let y = 30; y < 52; y += 3.6)
      for (let x = 34; x < 68; x += 3.6)
        dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1" fill="${lo}" opacity=".55"/>`;
    face = dots;
  } else if (m === "cork") face += "";
  let over = "";
  if (m === "cork") {
    // a cork cap over the top half with a straight lower edge, as on the photos (the maker's stamp is left off)
    const r = rng(seedOf(p.id + "c"));
    let sp = "";
    for (let i = 0; i < 70; i++)
      sp += `<circle cx="${(4 + r() * 92).toFixed(1)}" cy="${(2 + r() * 46).toFixed(1)}" r="${(0.5 + r() * 1.1).toFixed(1)}" fill="${i % 3 ? "#8f6236" : "#ecc995"}"/>`;
    over =
      `<rect x="0" y="0" width="100" height="50" fill="#c99a63"/>${sp}` +
      `<path d="M0 50H100" stroke="#6e4822" stroke-width="1.8"/><path d="M0 52.5H100" stroke="#000" stroke-width="2" opacity=".25"/>`;
  }
  if (m === "printed")
    // block letters in pale ink on shell celluloid, laid out like the shop picks in the photos
    over =
      `<text x="50" y="40" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="700" ` +
      `font-size="9.5" letter-spacing=".8" fill="#ece6dc">YOUR NAME</text><text x="50" y="53" text-anchor="middle" ` +
      `font-family="Archivo, Arial, sans-serif" font-weight="700" font-size="6.5" letter-spacing="1.2" fill="#ece6dc">MEDIUM</text>`;
  if (m === "shop")
    // plain white celluloid with the shop's name in black over the gauge, as in the photos (this shop is made up)
    over =
      `<text x="50" y="40" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="700" font-size="9.5" letter-spacing=".8" fill="#1b1c20">MUSIC SHOP</text>` +
      `<text x="50" y="52" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="700" font-size="6" letter-spacing="1.2" fill="#1b1c20">MEDIUM</text>`;
  if (m === "galalith" || m === "glass")
    // a thick pick: a polished bevel round the edge
    over += `<path d="${d}" fill="none" stroke="#fff" stroke-width="${m === "glass" ? 10 : 7}" opacity="${m === "glass" ? 0.5 : 0.28}"/>`;
  if (m === "quill") over = `<path d="M47 8C49 40 50 70 50 102" stroke="${lo}" stroke-width="1.6" fill="none"/>`;
  if (p.lab)
    over += `<text x="50" y="44" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="700" font-size="8" letter-spacing="1.6" fill="#f4efe6">${esc(p.lab)}</text>`;
  if (m === "redNylonClear") over += `<path d="${d}" fill="none" stroke="${hi}" stroke-width="7" opacity=".45"/>`; // the molded edge
  if (m === "lexan") over += `<path d="${d}" fill="none" stroke="#fff" stroke-width="8" opacity=".45"/>`;
  if (p.g)
    over += `<text x="50" y="${p.s === "jazz" ? 72 : 76}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-weight="700" font-size="${p.s === "jazz" ? 8 : 10}" fill="${m === "delrin" ? "#2f5fd0" : lo}" opacity=".9">${esc(p.g)}${m === "delrin" ? " mm" : ""}</text>`;
  const matte = /^matte/.test(m) || m === "nylonGrey" || m === "nylonGrip" || m === "wood" || m === "felt";
  const clear =
    m === "glass" || m === "amber" || m === "horn" || m === "thumbShell" || m === "lexan" || m === "redNylonClear";
  return (
    `<svg class="pkart" viewBox="0 0 100 110" aria-hidden="true"><defs>` +
    `<clipPath id="${k}"><path d="${d}"/></clipPath>` +
    `<linearGradient id="${k}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${lo}"/></linearGradient>` +
    `</defs>` +
    ring(`url(#${k}g)`, lo) +
    `<path d="${d}" fill="url(#${k}g)"${clear ? ` fill-opacity="${m === "glass" || m === "lexan" ? 0.55 : 0.92}"` : ""}/>` +
    `<g clip-path="url(#${k})">${face}${over}` +
    (matte
      ? ""
      : `<path d="M18 20C30 10 48 8 64 10" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity="${clear ? 0.6 : 0.32}"/>`) +
    `</g><path d="${d}" fill="none" stroke="${lo}" stroke-width="1.6" stroke-opacity=".9"/>` +
    `</svg>`
  );
}

/* ---------- getting picks ----------
   Picks are earned only by playing, never from boxes (earnPick). Picks found in boxes by older versions stay. */
const rollTier = r => {
  let x = r() * 100,
    t = 0;
  while (t < 4 && x >= PICK_ODDS[t]) x -= PICK_ODDS[t++];
  return t;
};
// one pick of a rarity: a pick you don't have yet 60% of the time while there are any, otherwise any of that rarity
function pickOfTier(r, t) {
  const pool = PICKS.filter(p => p.t === t);
  const miss = pool.filter(p => !S.picks[p.id]);
  const from = miss.length && r() < 0.6 ? miss : pool;
  return from[Math.floor(r() * from.length)];
}
// add a pick to the case. A copy pays parts; the 24th pick pays the set boxes. Returns { id, dup, parts, done }.
function addPick(p) {
  const had = S.picks[p.id];
  let out;
  if (had) {
    had.n++;
    S.parts += PICK_DUP_PARTS[p.t];
    out = { id: p.id, dup: true, parts: PICK_DUP_PARTS[p.t] };
  } else {
    S.picks[p.id] = { n: 1, at: Date.now(), nw: 1 };
    if (!S.carry) S.carry = p.id; // your first pick goes in your pocket straight away
    out = { id: p.id, dup: false };
  }
  if (!S.pickDone && pickFound() === PICKS.length) {
    S.pickDone = true;
    S.packs += PICK_SET_BONUS;
    out.done = true;
  }
  return out;
}
/* a pick earned by playing (src is a key of PICK_EARN). o.up rolls that many rarities higher; o.era gives a pick
   from that era, one you don't have if any are left there, else one you don't have from any era. These have their
   own dice too, counted by S.pkN, so they never change the box picks or the pedal draws. */
export function earnPick(src, o = {}) {
  if (!S.pkSeed) S.pkSeed = Date.now();
  S.pkN = (S.pkN || 0) + 1;
  const r = rng(seedOf("pick:" + S.pkSeed + ":" + src + ":" + S.pkN));
  let p;
  if (o.era != null) {
    const era = PICKS.filter(q => q.e === o.era),
      miss = era.filter(q => !S.picks[q.id]),
      any = PICKS.filter(q => !S.picks[q.id]),
      from = miss.length ? miss : any.length ? any : era;
    p = from[Math.floor(r() * from.length)];
  } else p = pickOfTier(r, Math.min(4, rollTier(r) + (o.up || 0)));
  const out = addPick(p);
  out.src = src;
  return out;
}
/* a small tappable line for a pick just earned, used in the Battle, Gig Night, quiz and family results */
export function pickGot(x) {
  if (!x) return "";
  const p = pickById[x.id];
  return (
    `<button type="button" class="rpk pkgot t${p.t}" data-pkid="${p.id}" aria-label="You earned a pick: ${esc(p.n)}. Read its story.">` +
    `<span class="rpka">${pickArt(p)}</span><span class="rpkt"><small>${/^[aeiou]/i.test(TIERS[p.t]) ? "An" : "A"} ${TIERS[p.t].toLowerCase()} pick ${esc(PICK_EARN[x.src] || "")}` +
    `</small><b>${esc(p.n)}</b><span>` +
    (x.dup
      ? `You have this one, so +${x.parts} parts.`
      : x.done
        ? `Pick case complete! +${PICK_SET_BONUS} boxes.`
        : "New for your Pick case.") +
    `</span></span></button>`
  );
}
// a pick earned as one line of text, for a toast
export const pickSay = x =>
  x ? `${x.dup ? "Another" : "A new pick:"} ${pickById[x.id].n}${x.dup ? `, +${x.parts} parts` : ""}.` : "";

/* ---------- the pick you carry ---------- */
export const carried = () => (S.carry && S.picks[S.carry] ? pickById[S.carry] : null);
// for Battle: which row it helps and by how much, or null with no pick
export function battlePick() {
  const p = carried();
  return p ? { id: p.id, row: PICK_ROW[p.f], b: pickBoost(p), used: false } : null;
}
// for Gig Night: does the pick you carry have this feel; and do you own any pick with it (for the star lines)
export const carryFeel = f => carried()?.f === f;
export const ownFeel = f => PICKS.some(p => p.f === f && S.picks[p.id]);
const ROW_NAMES = ["Drive", "Fuzz", "Effects"];
export const pickUse = p =>
  `Battle: +${pickBoost(p)} to the first ${ROW_NAMES[PICK_ROW[p.f]]} card you play. ` +
  (p.f === "medium"
    ? "Gig Night: no band asks for a medium pick."
    : `Gig Night: +${PICK_CROWD} Crowd when a band asks for a ${p.f === "light" ? "light touch" : "heavy attack"}.`);

/* ---------- the Pick case page ---------- */
export function renderPicks() {
  const V = $("#pickCase");
  if (!V) return;
  const n = pickFound(),
    c = carried();
  $("#pickSum").textContent = `${n} of ${PICKS.length} picks found`;
  $("#pickBar").style.width = (n / PICKS.length) * 100 + "%";
  $("#pickCarry").dataset.pick = c ? c.id : "";
  $("#pickCarry").disabled = !c;
  $("#pickCarry").innerHTML = c
    ? `<span class="pcart">${pickArt(c)}</span><span><small>In your pocket</small><b>${esc(c.n)}</b>` +
      `<span class="small muted">${esc(pickUse(c))}</span></span>`
    : `<span><small>In your pocket</small><b>No pick yet</b><span class="small muted">Carry one for a boost in ` +
      `Battle and Gig Night.</span></span>`;
  $("#pickHow").textContent =
    "Earn picks by playing: your first Battle win and first three-star gig each day, three-star crates and mysteries, a perfect quiz, today's challenge and finished families.";
  V.innerHTML = PICK_ERAS.map((era, e) => {
    const list = PICKS.filter(p => p.e === e);
    const have = list.filter(p => S.picks[p.id]).length;
    return (
      `<section class="pkera"><div class="pkeh"><b>${esc(era.n)}</b><span class="small muted">${have} of ${list.length}` +
      `</span></div><div class="pkrow">` +
      list
        .map(p => {
          const o = S.picks[p.id];
          return (
            `<button class="pkt t${p.t}${o ? "" : " miss"}${S.carry === p.id ? " on" : ""}" data-pick="${p.id}" ` +
            `aria-label="${o ? esc(p.n) + (o.nw ? ", new" : "") + (S.carry === p.id ? ", in your pocket" : "") : "Not found yet"}">` +
            (o && o.nw ? `<i class="ndot" aria-hidden="true"></i>` : "") +
            pickArt(p, !o) +
            `<span>${o ? esc(p.n) : "?"}</span></button>`
          );
        })
        .join("") +
      `</div></section>`
    );
  }).join("");
}
/* the sheet for one pick: big drawing, its story and sources, and Carry this pick */
export function openPick(id) {
  const p = pickById[id],
    o = S.picks[id],
    d = $("#pickSheet");
  if (!p || !d) return;
  if (o && o.nw) {
    delete o.nw;
    save();
    document.querySelectorAll(`[data-pick="${id}"] .ndot`).forEach(x => x.remove());
  }
  $("#psTitle").textContent = o ? p.n : "A pick still to find";
  $("#psBody").innerHTML = o
    ? `<div class="psart t${p.t}">${pickArt(p)}</div>` +
      `<p class="psmeta"><span class="tier">${TIERS[p.t]}</span> ${esc(PICK_ERAS[p.e].n)} · ${esc(p.yr)} · ` +
      `${FEEL[p.f]} feel${o.n > 1 ? ` · x${o.n}` : ""}</p>` +
      `<p>${esc(p.story)}</p>` +
      (p.fl ? p.fl.map(f => `<p class="small muted">Note: ${esc(f)}</p>`).join("") : "") +
      `<p class="small"><b>In your pocket:</b> ${esc(pickUse(p))}</p>` +
      `<div class="row"><button class="btn${S.carry === id ? " ghost" : ""}" id="psCarry" data-pick="${id}" ` +
      `${S.carry === id ? "disabled" : ""}>${S.carry === id ? "In your pocket" : "Carry this pick"}</button></div>` +
      `<p class="small muted pssrc">Sources: ` +
      p.src.map((u, i) => `<a href="${u}" target="_blank" rel="noopener">${i + 1}</a>`).join(", ") +
      (p.ph ? `. Drawing follows <a href="${p.ph}" target="_blank" rel="noopener">this photo</a>` : "") +
      `.</p>`
    : `<div class="psart">${pickArt(p, true)}</div><p>${esc(PICK_ERAS[p.e].n)} · ${TIERS[p.t]}</p>` +
      `<p class="muted">Earn picks by playing: your first Battle win and first three-star gig each day, three-star crates and mysteries, a perfect quiz, today's challenge and finished families.</p>`;
  d.classList.remove("leaving");
  try {
    if (!d.open) d.showModal();
  } catch (e) {
    d.setAttribute("open", "");
  }
}
document.addEventListener("click", e => {
  const cb = e.target.closest("#psCarry");
  if (cb) {
    S.carry = cb.dataset.pick;
    save();
    SFX.ui("on");
    toast(`${pickById[S.carry].n} is in your pocket.`);
    openPick(S.carry);
    renderPicks();
    return;
  }
  // a pick just earned in Battle, Gig Night, the quiz or a family result (data-pkid, since Battle uses data-pick)
  const g = e.target.closest(".pkgot[data-pkid]");
  if (g) {
    SFX.ui("open");
    openPick(g.dataset.pkid);
    return;
  }
  const b = e.target.closest("[data-pick]");
  if (!b?.dataset.pick || !(b.closest("#pickCase") || b.closest("#pickCarry"))) return;
  SFX.ui("open");
  openPick(b.dataset.pick);
});

/* ---------- quiz questions from the picks you own (challenges.js asks them) ---------- */
const sureYear = p => p.y && !p.fl;
export const pickQuizOk = () => PICKS.some(p => S.picks[p.id]);
export function pickQuestion(pick, shuffle) {
  const own = PICKS.filter(p => S.picks[p.id]);
  const kinds = [];
  const dated = own.filter(sureYear);
  if (dated.length >= 2 && dated.some(a => dated.some(b => Math.abs(a.y - b.y) >= 2))) kinds.push("pfirst");
  if (own.length) kinds.push("pera");
  if (!kinds.length) return null;
  const k = pick(kinds);
  if (k === "pfirst") {
    const a = pick(dated),
      b = pick(dated.filter(x => Math.abs(x.y - a.y) >= 2));
    if (!b) return null;
    return { k, id: a.id, id2: b.id, ans: a.y < b.y ? a.id : b.id, opts: shuffle([a.id, b.id]) };
  }
  const p = pick(own),
    others = shuffle(PICK_ERAS.map((_, i) => i).filter(i => i !== p.e)).slice(0, 2);
  return { k, id: p.id, ans: String(p.e), opts: shuffle([p.e, ...others].map(String)) };
}
export const pickOpt = (q, o) => (q.k === "pfirst" ? pickById[o].n : PICK_ERAS[+o].n);
export const pickAsk = q =>
  q.k === "pfirst"
    ? "Which pick came first?"
    : `Which part of your Pick case holds the <b>${esc(pickById[q.id].n)}</b>?`;
export function pickWhy(q) {
  if (q.k === "pfirst") {
    const a = pickById[q.ans],
      b = pickById[q.ans === q.id ? q.id2 : q.id];
    return `The ${esc(a.n)} dates from ${a.y}, and the ${esc(b.n)} from ${b.y}.`;
  }
  const era = PICK_ERAS[+q.ans];
  return `The ${esc(pickById[q.id].n)} is in the ${esc(era.n)} part of the case. ${esc(era.b)}`;
}
