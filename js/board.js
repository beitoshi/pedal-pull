/* Pedal Pull: the Board, a pedalboard builder.
   Put up to five of your pedals in a chain and read what each order does. The notes cite their sources. */
import { keyHTML } from "./family-plates.js";
import { $, byId, esc, famById, keepFocus, P, QUIET, S, save, toast, shortName } from "./core.js";
import { buzz, SFX } from "./sound.js";
import { art, layers } from "./pedal-art.js";
import { PLUG_IN, runCables } from "./patch-cables.js";
import { famOrder } from "./collection.js";
import { openEntry } from "./pedal-page.js";

/* ---------- Pedalboard builder ----------
   Put up to five of your own pedals in a signal chain, guitar to amp, and read what each order does. The Board is drawn
   the way players lay theirs out, guitar in on the right and amp on the left, so spot 1 is the one on the right. In the
   page the spots stay in signal order, which is the order the keyboard and a screen reader follow.
   Notes are written at the family level first (what a wah, a fuzz or a delay does where it sits), because most
   players know what a wah is before they know which wah. Every cable between two pedals can be tapped for its note.
   One board is kept in the save (S.board). Nothing here scores or pays; it's for learning and trying orders.

   Where the words come from:
   - link(a, b): the note on the cable from pedal a into pedal b, chosen by the two families. Each note has a
     verdict v ("good" Usual, "choice" A choice, "odd" Unusual), a heading h, the text t and its sources s (keys of
     PB_SRC). The order of the checks in link matters: the first one that matches wins.
   - extras(ps): notes about the chain as a whole, such as what sits first or a buffer in front of a Fuzz Face.
   - board-notes.js (window.PP_BOARD): one or two notes per pedal, and its bypass type where a source states it.
   - summary(): the line over the board, from how many cable notes are Unusual or A choice.
   House rule: every note says only what its sources say, and every note cites them (see CONTRIBUTING.md). */
export function boardUI() {
  const BV = $("#board");
  if (!BV) return;
  const PB_MAX = 5;
  const PB_KIND = {
    ts: "overdrive",
    kl: "Klon-style drive",
    rat: "distortion",
    bm: "fuzz",
    ff: "fuzz",
    wah: "wah",
    dly: "delay",
    rv: "reverb",
    bb: "Bluesbreaker-style drive",
    oct: "octave fuzz",
    ch: "chorus",
    ph: "phaser"
  };
  const PB_DIRT = { ts: 1, kl: 1, rat: 1, bm: 1, ff: 1, bb: 1, oct: 1 }; // families that add drive, fuzz or distortion
  const PB_MOD = { ch: 1, ph: 1 }; // modulation: chorus and phaser
  // the usual order: Fuzz Face first, wah, drives, Big Muff, octave fuzz, phaser and chorus, delay, reverb last.
  // Usual order sorts by this, and keeps pedals of the same rank in the order you placed them
  const PB_RANK = { ff: 0, wah: 1, kl: 2, bb: 2.5, ts: 3, rat: 3.5, bm: 4, oct: 4.5, ph: 4.7, ch: 4.8, dly: 5, rv: 6 };
  /* Every note says only what its sources say, checked against each source page in December 2026. Sources open from
     the note. */
  const PB_SRC = {
    gp: [
      "Guitar Player: a guide to guitar pedal order",
      "https://www.guitarplayer.com/gear/guide-to-guitar-pedal-order"
    ],
    rv: ["Reverb: Signal Chain 101", "https://reverb.com/news/signal-chain-101-going-back-to-school-on-pedal-order"],
    mrff: ["MusicRadar: Fuzz Faces explained", "https://www.musicradar.com/news/guitars/fuzz-faces-explained-567750"],
    mrord: [
      "MusicRadar: effects pedal order",
      "https://www.musicradar.com/guitarist/gear-tips-advice-effects-pedal-order-271818"
    ],
    mrgs: [
      "MusicRadar: pedal gain stacking",
      "https://www.musicradar.com/how-to/pedal-gain-stacking-everything-you-need-to-know"
    ],
    mrtwo: ["MusicRadar: owning two of the same pedal", "https://musicradar.com/news/effects-pedal-stacking"],
    boss: [
      "BOSS: the complete guide to delay pedals",
      "https://articles.boss.info/the-complete-guide-to-delay-pedals/"
    ],
    jg: ["JustinGuitar: effect pedal order", "https://justinguitar.com/guitar-lessons/effect-pedal-order-fx-151"],
    fender: [
      "Fender: how to build an effects chain",
      "https://www.fender.com/articles/parts-and-accessories/mass-effects-how-to-compose-an-effective-effects-chain"
    ],
    pgecho: [
      "Premier Guitar: ode to the Echoplex",
      "https://www.premierguitar.com/pro-advice/outside-notes/ode-to-the-echoplex"
    ],
    wkl: ["Wikipedia: Klon Centaur", "https://en.wikipedia.org/wiki/Klon_Centaur"],
    wbm: ["Wikipedia: Big Muff", "https://en.wikipedia.org/wiki/Big_Muff"],
    wwah: ["Wikipedia: Wah-wah pedal", "https://en.wikipedia.org/wiki/Wah-wah_pedal"],
    bossch: [
      "BOSS: pedal partners, combining chorus with other effects",
      "https://articles.boss.info/pedal-partners-combining-chorus-with-other-effects/"
    ],
    bossph: [
      "BOSS: pedal partners, combining phaser with other effects",
      "https://articles.boss.info/pedal-partners-combining-phaser-with-other-effects/"
    ],
    sosoct: [
      "Sound On Sound: Roger Mayer Purple Haze Octavia",
      "https://www.soundonsound.com/reviews/roger-mayer-purple-haze-octavia"
    ],
    gcbb: [
      "Guitar.com: Marshall Bluesbreaker review",
      "https://guitar.com/reviews/effects-pedal/marshall-bluesbreaker-review"
    ],
    gpbb: [
      "Guitar Player: Marshall's Bluesbreaker and Guv'nor reissues",
      "https://guitarplayer.com/news/we-copied-them-exactly-marshalls-steve-smith-introduces-the-new-guvnor-bluesbreaker-drivemaster-and-shredmaster-reissues"
    ]
  };
  const PB_ROLE = {
    bb: {
      t:
        "A low-gain overdrive, inspired by Eric Clapton's sound on the 1966 Blues Breakers album. Guitar Player " +
        "notes that at its lowest gain it is quieter than when it's switched off.",
      s: ["gpbb"]
    },
    oct: {
      t:
        "A fuzz that adds a note an octave up. Sound On Sound says Hendrix put his Octavia after his fuzz and wah, " +
        "and that with a fuzz in front its Octave control needs a lower setting.",
      s: ["sosoct"]
    },
    ch: {
      t:
        "Copies your sound, detunes the copy slightly and mixes it back in. BOSS puts drives and distortions " +
        "before modulation pedals like chorus, and delays and reverbs after them.",
      s: ["bossch"]
    },
    ph: {
      t:
        "Sweeps notches through your sound for a swirling, swooshing effect. BOSS says overdrives and distortions " +
        "should always go ahead of a phaser, and delays and reverbs after it.",
      s: ["bossph"]
    },
    ts: {
      t: "An overdrive known for pushing the middle of the sound, around 1kHz, which helps a guitar stand out.",
      s: ["gp"]
    },
    kl: {
      t: 'A "transparent" overdrive, made to add sustain and volume to an amp\'s own drive with little colouring of its own.',
      s: ["wkl"]
    },
    bm: {
      t: "A heavily saturated fuzz with long sustain. With its tone knob in the middle, it dips the middle of the sound.",
      s: ["wbm", "gp"]
    },
    ff: {
      t: "An early fuzz with a very low input impedance, which is part of why it cleans up when you roll the guitar's volume down.",
      s: ["mrff"]
    },
    wah: { t: 'A rocking foot pedal that sweeps a filter up and down, so the guitar seems to say "wah".', s: ["wwah"] },
    dly: {
      t: "Repeats what you play. It usually sits at the end of the chain, so it repeats everything before it.",
      s: ["boss"]
    },
    rat: {
      t:
        "A distortion. Like overdrives, distortions usually go early in the chain, and Guitar " +
        "Player says they often have better EQ than a fuzz.",
      s: ["gp", "fender"]
    },
    rv: {
      t: "Puts a room or a spring around your sound. It usually goes last, because it copies a natural space.",
      s: ["jg", "gp", "fender"]
    }
  };
  const VERDICT = { good: "Usual", choice: "A choice", odd: "Unusual" }; // the label shown for each verdict
  const kind = p => PB_KIND[p.f];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  /* kl's kind starts with a capital already; everything else is a plain word */
  const nameOf = p => (p.f === "ff" ? "Fuzz Face" : p.f === "bm" ? "Big Muff" : p.f === "rat" ? "RAT" : kind(p));

  /* what one pedal straight into the next does, by family: a is the pedal nearer the guitar, b the one after it.
     Returns { v, h, t, s }. The checks run by family in this order: reverb, wah, delay, Fuzz Face, Big Muff, then
     the drives, so the first of those two pedals' families in that list decides which note the pair gets. */
  function link(a, b) {
    const A = a.f,
      Bf = b.f;
    // chorus and phaser (Season 3). Checked against BOSS's chorus and phaser pairing guides and Guitar Player.
    // A Fuzz Face after one of them falls through to the Fuzz Face notes below.
    if ((PB_MOD[A] || PB_MOD[Bf]) && Bf !== "ff") {
      const ph = p => p.f === "ph",
        modSrc = p => (ph(p) ? "bossph" : "bossch");
      if (PB_MOD[A] && PB_MOD[Bf])
        return {
          v: "choice",
          h: A === Bf ? `Two ${A === "ph" ? "phasers" : "choruses"}` : `${cap(nameOf(a))} into ${nameOf(b)}`,
          t:
            "The guides say little about two modulation pedals in a row. Guitar Player says modulation can " +
            "go at various points in a chain, so judge it by ear.",
          s: ["gp"]
        };
      if (PB_MOD[A] && Bf === "rv")
        return ph(a)
          ? {
              v: "good",
              h: "Phaser before the reverb",
              t: "BOSS says phaser and reverb work in either order, and puts the phaser first for a gentler sound.",
              s: ["bossph"]
            }
          : {
              v: "good",
              h: "Chorus before the reverb",
              t: "BOSS says chorus and reverb work in either order. With the chorus first, the usual way round, the result is subtle.",
              s: ["bossch", "gp"]
            };
      if (A === "rv")
        return ph(b)
          ? {
              v: "choice",
              h: "Reverb into phaser",
              t: "BOSS says a phaser after the reverb gives a more extreme, phaser-focused sound.",
              s: ["bossph"]
            }
          : {
              v: "choice",
              h: "Reverb into chorus",
              t: "BOSS says this works too: with the chorus after the reverb, it moves the reverb tails and the guitar's decay.",
              s: ["bossch"]
            };
      if (PB_MOD[A] && Bf === "dly")
        return {
          v: "good",
          h: `${cap(nameOf(a))} before the delay`,
          t: ph(a)
            ? "BOSS says delays and reverbs should come after the phaser."
            : "BOSS puts delays and reverbs after modulation pedals, and Guitar Player says chorus in front of a delay can lead to interesting results.",
          s: ph(a) ? ["bossph"] : ["bossch", "gp"]
        };
      if (A === "dly")
        return {
          v: "choice",
          h: `Delay into ${nameOf(b)}`,
          t: `BOSS puts delays after modulation pedals. With the ${nameOf(b)} after the delay, it moves every echo as well as your notes, which is the less usual order.`,
          s: [modSrc(b)]
        };
      if (A === "wah")
        return {
          v: "good",
          h: `Wah before the ${nameOf(b)}`,
          t: "Guitar Player says wahs usually go early in the chain and modulation works best near the end.",
          s: ["gp"]
        };
      if (Bf === "wah")
        return {
          v: "choice",
          h: `${cap(nameOf(a))} into wah`,
          t: "Wahs usually go early, but Guitar Player says there's an argument for putting a wah with the modulation block.",
          s: ["gp"]
        };
      if (PB_DIRT[A])
        return ph(b)
          ? {
              v: "good",
              h: `${cap(nameOf(a))} before the phaser`,
              t:
                "BOSS says overdrives and distortions should always go ahead of the phaser, and Guitar Player says " +
                "a phaser benefits from coming after a drive or fuzz, which gives it more harmonics to work on.",
              s: ["bossph", "gp"]
            }
          : {
              v: "good",
              h: `${cap(nameOf(a))} before the chorus`,
              t: "BOSS says drives and distortions come before modulation pedals.",
              s: ["bossch"]
            };
      return {
        v: "odd",
        h: `${cap(nameOf(a))} before the ${nameOf(b)}`,
        t: ph(a)
          ? "BOSS says overdrives and distortions should always go ahead of the phaser, so this is the unusual way round."
          : "BOSS says drives and distortions come before modulation pedals, so this is the unusual way round.",
        s: [modSrc(a)]
      };
    }
    // octave fuzz (Season 3) next to other dirt. Checked against Sound On Sound's Octavia review.
    if (PB_DIRT[A] && PB_DIRT[Bf] && (A === "oct" || Bf === "oct") && Bf !== "ff") {
      if (A === "oct" && Bf === "oct")
        return {
          v: "choice",
          h: "Two octave fuzzes",
          t: "The guides say little about two octave fuzzes in a row. Expect a lot more gain, and judge it by ear.",
          s: ["sosoct"]
        };
      if (Bf === "oct")
        return A === "bm" || A === "ff"
          ? {
              v: "good",
              h: `${cap(nameOf(a))}, then octave fuzz`,
              t:
                "Sound On Sound says Hendrix put his Octavia after his fuzz, and that with a fuzz in front the " +
                "Octave control needs a lower setting.",
              s: ["sosoct"]
            }
          : {
              v: "choice",
              h: `${cap(nameOf(a))} into octave fuzz`,
              t:
                "The guides say little about a drive straight into an octave fuzz. Sound On Sound says a fuzz in " +
                "front calls for a lower Octave setting, so expect to set it by ear.",
              s: ["sosoct"]
            };
      return {
        v: "choice",
        h: `Octave fuzz into ${nameOf(b)}`,
        t:
          "Sound On Sound says Hendrix put his Octavia after his fuzz, so an octave fuzz in front of more dirt " +
          "is the less usual order. Judge it by ear.",
        s: ["sosoct"]
      };
    }
    // reverb. Checked against Guitar Player, JustinGuitar and Fender.
    if (A === "rv" && Bf === "rv")
      return {
        v: "choice",
        h: "Two reverbs",
        t:
          "The guides say little about two reverbs in a row. Guitar Player says effect-style " +
          "reverbs can sit at several points in a chain, so judge it by ear.",
        s: ["gp"]
      };
    if (Bf === "rv")
      return A === "dly"
        ? {
            v: "good",
            h: "Delay, then reverb",
            t: "Fender puts time-based effects like delay before reverb, and reverb last, because it copies a natural space.",
            s: ["fender", "jg"]
          }
        : {
            v: "good",
            h: `${cap(nameOf(a))} before the reverb`,
            t:
              "Guitar Player says reverb usually comes at the end of the chain, and JustinGuitar " +
              "puts it last because it copies a natural space.",
            s: ["gp", "jg"]
          };
    if (A === "rv" && Bf === "dly")
      return {
        v: "choice",
        h: "Reverb into delay",
        t: "Most guides put delay before reverb, but Guitar Player says a reverse reverb can sound great in front of a delay.",
        s: ["fender", "gp"]
      };
    if (A === "rv" && PB_DIRT[Bf])
      return {
        v: "odd",
        h: `Reverb before the ${nameOf(b)}`,
        t:
          `Reverb usually goes last. Guitar Player names Steven Wilson as a player who puts his ` +
          `reverb before his drives and fuzzes, so it can be done on purpose.` +
          (Bf === "ff" ? " A Fuzz Face also doesn't cope well with pedals in front of it." : ""),
        s: Bf === "ff" ? ["gp", "mrff"] : ["gp"]
      };
    if (A === "rv")
      return {
        v: "odd",
        h: `Reverb before the ${nameOf(b)}`,
        t:
          "Fender places reverb last in the chain, after everything else. Guitar Player says " +
          "effect-style reverbs can go earlier, so it's unusual but not wrong.",
        s: ["fender", "gp"]
      };
    if (A === "wah" && Bf === "wah")
      return {
        v: "choice",
        h: "Two wahs",
        t:
          "Two wahs in a row is rare, but it can be done: " +
          "JustinGuitar's example board runs one wah straight into another. Most boards have one.",
        s: ["jg"]
      };
    if (A === "wah" && Bf === "ff")
      return {
        v: "choice",
        h: "Wah into Fuzz Face",
        t:
          "A Fuzz Face doesn't cope well with pedals in front of it, and MusicRadar names a wah as the clearest example. Hendrix " +
          "still put his wah before his fuzz, so it's a choice, not a mistake.",
        s: ["mrff", "fender", "jg"]
      };
    if (A === "wah" && Bf === "bm")
      return {
        v: "good",
        h: "Wah before the fuzz",
        t: "Most guides put the wah before the fuzz. Placed there, Guitar Player says, the wah works like a vocal filter on the fuzz.",
        s: ["gp", "mrord"]
      };
    if (A === "wah" && PB_DIRT[Bf])
      return {
        v: "good",
        h: `Wah before the ${nameOf(b)}`,
        t: `Most guides put the wah first and the ${nameOf(b)} after it, and Hendrix ran his wah before his distortion.`,
        s: ["gp", "mrord", "jg"]
      };
    if (Bf === "wah" && A === "ff")
      return {
        v: "good",
        h: "Fuzz Face, then wah",
        t:
          "The Fuzz Face hears the guitar first, which is where MusicRadar says it belongs. " +
          'A wah after a fuzz is a sound Guitar Player links to psychedelic rock: "tuned white noise".',
        s: ["mrff", "gp"]
      };
    if (Bf === "wah" && PB_DIRT[A])
      return {
        v: "choice",
        h: `Wah after the ${nameOf(a)}`,
        t:
          `With the wah after the ${nameOf(a)}, the sweep stands out more. MusicRadar calls ` +
          `this the wilder wah setup, and JustinGuitar says many modern rock players use it.`,
        s: ["mrord", "jg"]
      };
    if (A === "dly" && Bf === "dly")
      return {
        v: "choice",
        h: "Two delays",
        t:
          "Stacking delays is far from uncommon, says MusicRadar: " +
          "a short delay into a longer one is the classic use. BOSS warns that delays in a row can get washy.",
        s: ["mrtwo", "boss"]
      };
    if (Bf === "dly")
      return A === "wah"
        ? {
            v: "good",
            h: "Wah before the delay",
            t: "Delay usually goes at the end of the chain, so it repeats the wah sweep along with everything else.",
            s: ["boss"]
          }
        : {
            v: "good",
            h: `${cap(nameOf(a))} before the delay`,
            t: `Most guides put delay after the drive, at the end of the chain, so each echo repeats your whole driven sound.`,
            s: ["boss", "gp"]
          };
    if (A === "dly" && Bf === "wah")
      return {
        v: "choice",
        h: "Delay into wah",
        t:
          "Most guides put delay at the end. With the wah after it, the wah sweeps the echoes " +
          "as well as your notes, which is an unusual order.",
        s: ["boss"]
      };
    if (A === "dly")
      return {
        v: "odd",
        h: `Delay before the ${nameOf(b)}`,
        t:
          `BOSS says delay before distortion makes each repeat distorted, and Guitar Player says delay comes after the drive in 99% of cases. Some ` +
          `players do it on purpose for wild, runaway sounds.` +
          (Bf === "ff" ? " A Fuzz Face also doesn't cope well with pedals in front of it." : ""),
        s: Bf === "ff" ? ["boss", "gp", "mrff"] : ["boss", "gp"]
      };
    if (Bf === "ff")
      return A === "ff"
        ? {
            v: "odd",
            h: "Two Fuzz Faces",
            t:
              "Only the first Fuzz Face hears the guitar. MusicRadar says a Fuzz Face doesn't cope " +
              "well with pedals in front of it, and that includes another fuzz.",
            s: ["mrff"]
          }
        : {
            v: "odd",
            h: `${cap(nameOf(a))} before the Fuzz Face`,
            t:
              `MusicRadar says to put a Fuzz Face first. Its low input impedance is part of why it ` +
              `cleans up when you roll the guitar's volume down, and it doesn't cope well with pedals in front of it.`,
            s: ["mrff", "gp"]
          };
    if (A === "ff")
      return Bf === "bm"
        ? {
            v: "choice",
            h: "Two fuzzes stacked",
            t:
              "The Fuzz Face sits first, where MusicRadar says it belongs, and the Big Muff adds its own fuzz on top. The guides " +
              "say little about stacking two fuzzes, so this one is for your ears to judge.",
            s: ["mrff"]
          }
        : {
            v: "good",
            h: `Fuzz Face, then ${nameOf(b)}`,
            t:
              `The Fuzz Face hears the guitar first, where it belongs. Guitar Player calls a fuzz ` +
              `into a drive a common trick, and the drive's tone controls help shape the fuzz.`,
            s: ["mrff", "gp"]
          };
    if (A === "bm" && Bf === "bm")
      return {
        v: "choice",
        h: "Two Big Muffs",
        t: "The guides say little about stacking two Big Muffs. Expect a lot more gain, and judge it by ear.",
        s: ["wbm"]
      };
    if (A === "bm")
      return Bf === "ts"
        ? {
            v: "good",
            h: "Big Muff into Tube Screamer",
            t:
              "A Big Muff dips the middle of the sound and a Tube Screamer pushes it, so Guitar Player calls this pairing a common trick. MusicRadar " +
              "found the Muff got louder and sustained longer.",
            s: ["gp", "mrgs"]
          }
        : {
            v: "choice",
            h: `Big Muff into ${nameOf(b)}`,
            t: "Guitar Player says running a fuzz into an overdrive is a common trick, and an overdrive's tone controls help shape the fuzz.",
            s: ["gp"]
          };
    if (Bf === "bm" && A === "rat")
      return {
        v: "good",
        h: "RAT into Big Muff",
        t:
          "Guitar Player says you often see fuzzes placed after boosts and drives, so the RAT " +
          "goes first and the Big Muff fuzzes up its sound.",
        s: ["gp"]
      };
    if (Bf === "bm")
      return A === "ts"
        ? {
            v: "good",
            h: "Tube Screamer into Big Muff",
            t:
              "Guitar Player says overdrives often go before a fuzz. With a Tube Screamer in front, " +
              "MusicRadar found the Big Muff got much punchier, and its bass stopped sounding woofy.",
            s: ["gp", "mrgs"]
          }
        : {
            v: "good",
            h: `${cap(nameOf(a))} into Big Muff`,
            t:
              "Guitar Player says overdrives often go before a fuzz, and a transparent overdrive in " +
              "front can work as a boost that pushes the fuzz harder.",
            s: ["gp"]
          };
    if (A === "kl" && Bf === "ts")
      return {
        v: "good",
        h: "Klon-style into Tube Screamer",
        t:
          "The Klon-style pedal was made to add sustain and volume with little colouring, so here it pushes the Tube Screamer harder. Which " +
          "drive goes first is a matter of taste, says Reverb.",
        s: ["wkl", "rv"]
      };
    if (A === "ts" && Bf === "kl")
      return {
        v: "good",
        h: "Tube Screamer into Klon-style",
        t:
          "The Tube Screamer goes first and the Klon-style pedal adds sustain and volume on top, which is what the original Klon was made for. Which " +
          "drive goes first is a matter of taste, says Reverb.",
        s: ["wkl", "rv"]
      };
    return {
      v: "good",
      h:
        A !== Bf
          ? `${cap(nameOf(a))} into ${nameOf(b)}`
          : A === "rat"
            ? "Two distortions stacked"
            : `Two ${A === "kl" ? "Klon-style drives" : A === "bb" ? "Bluesbreaker-style drives" : "overdrives"} stacked`,
      t:
        "Guitar Player says stacked drives tend to sound richer than one alone. Some players " +
        "run the lower-gain one first and others the reverse, says Reverb.",
      s: ["gp", "rv"]
    };
  }
  /* Notes on specific pedals. Only where a source covers that pedal or its maker's design; everything else keeps
     its family note. */
  PB_SRC.bossbuf = [
    "BOSS: why buffers are important for great tone",
    "https://articles.boss.info/why-buffers-are-important-for-great-tone/"
  ];
  PB_SRC.pgbuf = [
    "Premier Guitar: buffered bypass vs true bypass",
    "https://www.premierguitar.com/pro-advice/state-of-the-stomp/buffered-bypass-vs-true-bypass"
  ];
  PB_SRC.am = ["Analogman: buffers", "https://analogman.com/buffer.htm"];
  const PB_BUF = {
    boss: {
      t:
        "BOSS says all of its pedals include buffer circuits, and a compact BOSS pedal keeps " +
        "its buffer working even when it's switched off.",
      s: ["bossbuf"]
    },
    klon: {
      t: "Premier Guitar says the Klon Centaur uses buffered bypass, so its buffer keeps working even when the pedal is switched off.",
      s: ["pgbuf"]
    },
    ibz: { t: "Analogman says Ibanez Tube Screamers have buffers.", s: ["am"] }
  };
  /* bypass groups from the first round of research; a model's own researched bypass (board-notes.js) wins over
     these */
  const PB_BUFIDS = {
    boss: [
      "boss-sd1",
      "dly-dm2",
      "dly-dd2",
      "dly-dm3",
      "dly-dd3",
      "dly-dm2w",
      "dly-re20",
      "dly-re2",
      "rv-rv2",
      "rv-rv3",
      "rv-rv5",
      "rv-rv6",
      "ch-ce2",
      "ch-ce3",
      "ch-dc2",
      "ph-ph1",
      "ph-ph3"
    ],
    klon: ["klon-gold", "klon-silver"],
    ibz: ["ts808", "ts9", "st9", "ts10", "ts9-ri", "ts9dx", "ts808-ri"]
  };
  /* notes on each pedal: window.PP_BOARD in board-notes.js, one or two sourced notes per model */
  const PB_N = window.PP_BOARD || {};
  const pedalNotes = p => (PB_N[p.id] && PB_N[p.id].notes) || [];
  // a pedal's bypass type and its source: its own note in board-notes.js first, then the maker groups above
  function bypassOf(p) {
    const n = PB_N[p.id];
    if (n && n.bp) return { bp: n.bp, s: [n.bs] };
    for (const k in PB_BUFIDS) if (PB_BUFIDS[k].includes(p.id)) return { bp: "buffered", s: PB_BUF[k].s };
    return null;
  }
  window.ppBypass = p => {
    const x = bypassOf(p);
    return x ? x.bp : "";
  }; // for the "In play" strip on pedal pages
  const noteHTML = (x, lead) =>
    `<p class="pbsub">${lead ? esc(lead) + ": " : ""}${esc(x.h)}</p><p>${esc(x.t)}</p>${srcLine(x.s)}`;
  /* notes that aren't about one cable: the first pedal, and pedals further down the chain */
  function extras(ps) {
    const out = [];
    const f = ps[0];
    if (f && f.f === "ff")
      out.push({
        at: "start",
        v: "good",
        h: "Fuzz Face first",
        t:
          "MusicRadar says to put a Fuzz Face first. Its very low input impedance is part of " +
          "why it cleans up so well when you roll the guitar's volume down.",
        s: ["mrff"]
      });
    else if (f && f.f === "dly" && /Echoplex \(tube\)|Copicat/.test(f.n))
      out.push({
        at: "start",
        v: "choice",
        h: "Old echo first",
        t: "JustinGuitar puts old valve tape delays like this one first in the chain. Most other delays go last.",
        s: ["jg"]
      });
    const d = ps.findIndex(p => p.f === "dly");
    if (d >= 0) {
      const j = ps.findIndex((p, i) => i > d + 1 && PB_DIRT[p.f]);
      if (j > 0)
        out.push({
          at: "far",
          v: "odd",
          h: `Delay ahead of the ${nameOf(ps[j])}`,
          t:
            `The ${nameOf(ps[j])} sits after your delay, even with a pedal between them. BOSS says ` +
            `delay before distortion makes each repeat distorted.`,
          s: ["boss"]
        });
    }
    const r = ps.findIndex(p => p.f === "rv");
    if (r >= 0) {
      const j = ps.findIndex((p, i) => i > r + 1 && PB_DIRT[p.f]);
      if (j > 0)
        out.push({
          at: "far",
          v: "odd",
          h: `Reverb ahead of the ${nameOf(ps[j])}`,
          t:
            `The ${nameOf(ps[j])} sits after your reverb, even with a pedal between them. Guitar ` +
            `Player says reverb usually comes at the end of the chain.`,
          s: ["gp"]
        });
    }
    const ff = ps.findIndex(p => p.f === "ff");
    // a buffered pedal anywhere before a Fuzz Face, or a pedal whose buffer can be switched
    if (ff > 0) {
      const bi = ps.findIndex(
        (p, i) => i < ff && bypassOf(p) && (bypassOf(p).bp === "buffered" || bypassOf(p).bp === "selectable")
      );
      if (bi >= 0) {
        const b = ps[bi],
          x = bypassOf(b);
        out.push(
          x.bp === "buffered"
            ? {
                at: "pair",
                i: bi,
                j: ff,
                v: "odd",
                h: `${shortName(b)}'s buffer before the Fuzz Face`,
                t:
                  `${shortName(b)}` +
                  ` has buffered bypass, so its buffer stays in your signal even when it's switched off. Analogman ` +
                  `says vintage circuits like the Fuzz Face don't work well with a buffered pedal ` +
                  `before them, and suggests putting buffered pedals after them.`,
                s: x.s.concat("am")
              }
            : {
                at: "pair",
                i: bi,
                j: ff,
                v: "choice",
                h: `${shortName(b)} before the Fuzz Face`,
                t:
                  `${shortName(b)} lets you choose buffered or true bypass. With a Fuzz Face after it, ` +
                  `Analogman's advice points to true bypass, since vintage fuzz circuits don't work well with a buffer before them.`,
                s: x.s.concat("am")
              }
        );
      }
    }
    if (ff > 1)
      out.push({
        at: "far",
        v: "odd",
        h: "Fuzz Face late in the chain",
        t: `${ff} pedals come before the Fuzz Face. MusicRadar says it belongs first and doesn't cope well with pedals in front of it.`,
        s: ["mrff"]
      });
    return out;
  }
  const srcOf = k => (typeof k === "string" ? PB_SRC[k] : [k.n, k.u]);
  const srcLine = s =>
    s && s.length
      ? `<p class="pbsrc">Sources: ${s
          .map(srcOf)
          .filter(Boolean)
          .map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`)
          .join(", ")}</p>`
      : "";

  const UI = { sel: null, fam: "all" }; // sel: { k: "p" | "l" | "x", i }
  const chainNow = () =>
    (S.board = (Array.isArray(S.board) ? S.board : []).filter(id => S.owned[id] && byId[id]).slice(0, PB_MAX));

  // the line over the board: any Unusual note makes it "Worth a second look", any choice "A player's choice"
  function summary(ps, links, ex) {
    if (!ps.length)
      return {
        h: "Build a board",
        t:
          "Tap your pedals below to put them on the board. The guitar plugs in on the right, so the first one goes there. " +
          "Then tap a cable to read what that order does."
      };
    if (ps.length === 1)
      return {
        h: shortName(ps[0]),
        t: `${PB_ROLE[ps[0].f].t} Add another pedal to see what the order does.`,
        s: PB_ROLE[ps[0].f].s,
        one: ps[0]
      };
    const all = links.concat(ex),
      odd = all.filter(x => x.v === "odd").length,
      ch = all.filter(x => x.v === "choice").length;
    if (odd)
      return {
        h: "Worth a second look",
        t:
          `${odd} ${odd === 1 ? "part goes" : "parts go"} against the usual advice. Tap a cable ` +
          `to see why, or tap Usual order to see how most players would set these up.`,
        v: "odd"
      };
    if (ch)
      return {
        h: "A player's choice",
        t:
          `Nothing here fights the usual advice, and ` +
          (ch === 1 ? "one part is a choice" : ch + " parts are choices") +
          ` players make on purpose. Tap a cable to read about it.`,
        v: "choice"
      };
    return {
      h: "The usual order",
      t: "This is how most players would set these pedals up. Tap a cable to read what each part does.",
      v: "good"
    };
  }

  function render() {
    const ids = chainNow(),
      ps = ids.map(id => byId[id]),
      links = ps.slice(1).map((b, i) => link(ps[i], b)),
      ex = extras(ps);
    const own = P.pedals
      .filter(p => S.owned[p.id])
      .sort((a, b) => famOrder[a.f] - famOrder[b.f] || (a.y || 9999) - (b.y || 9999));
    const fams = P.families.filter(f => own.some(p => p.f === f.id));
    // one family at a time, all of its pedals in view at once (no sideways scrolling)
    if (!fams.some(f => f.id === UI.fam)) UI.fam = fams.length ? fams[0].id : "";
    if (
      UI.sel &&
      ((UI.sel.k === "p" && !ps[UI.sel.i]) ||
        (UI.sel.k === "l" && !links[UI.sel.i]) ||
        (UI.sel.k === "x" && !ex[UI.sel.i]))
    )
      UI.sel = null;
    const list = own.filter(p => p.f === UI.fam);
    const startNote = ex.find(x => x.at === "start");
    const slots = Array.from({ length: PB_MAX }, (_, k) => {
      const p = ps[k],
        selP = UI.sel && UI.sel.k === "p" && UI.sel.i === k;
      const slot =
        `<button class="pbslot${p ? " full t" + p.t : ""}${selP ? " sel" : ""}" data-slot="${k}` +
        `" aria-label="` +
        (p ? `Spot ${k + 1}: ${esc(p.n)}` : `Spot ${k + 1}, empty`) +
        `"` +
        (p || (UI.sel && UI.sel.k === "p") ? "" : " disabled") +
        `>` +
        (p
          ? `<span class="gart">${art(p)}</span><span class="gnm">${esc(shortName(p))}</span>`
          : `<span class="gnum">${k + 1}</span>`) +
        `</button>`;
      const l = k < PB_MAX - 1 ? links[k] : null,
        selL = UI.sel && UI.sel.k === "l" && UI.sel.i === k;
      const cable =
        k < PB_MAX - 1
          ? l
            ? `<button class="pbcab ${l.v}${selL ? " sel" : ""}${k || S.tips.cable ? "" : " tip"}" data-link="${k}" aria-label="${esc(l.h)}` +
              `: ${VERDICT[l.v]}"></button>`
            : `<span class="pbcab none" aria-hidden="true"><i></i></span>`
          : "";
      return slot + cable;
    }).join("");
    let info;
    const s = UI.sel;
    if (s && s.k === "p") {
      const p = ps[s.i];
      info =
        `<div class="pbih"><b>${esc(shortName(p))}</b><span class="pbtag">${esc(famById[p.f].n)}` +
        ` family</span><span class="pbia">` +
        `<button class="btn ghost small" data-act="off">Take off</button>` +
        `<button class="btn ghost small" data-act="page">Pedal page</button></span></div>` +
        (ps.length > 1 ? `<p class="pbswap">Tap another spot to swap them.</p>` : "") +
        `<p>${esc(PB_ROLE[p.f].t)}</p>${srcLine(PB_ROLE[p.f].s)}` +
        pedalNotes(p)
          .map(x => noteHTML(x, "This pedal"))
          .join("") +
        "";
    } else if (s && (s.k === "l" || s.k === "x")) {
      const l = s.k === "l" ? links[s.i] : ex[s.i];
      const names =
        s.k === "l"
          ? `${esc(shortName(ps[s.i]))} <span class="pbinto">into</span> ${esc(shortName(ps[s.i + 1]))}`
          : esc(l.h);
      info =
        `<div class="pbih"><b>${names}</b><span class="pbtag ${l.v}">${VERDICT[l.v]}</span>` +
        `<span class="pbia">` +
        `<button class="btn ghost small" data-act="whole">Whole board</button></span></div>` +
        (s.k === "l" ? `<p class="pbsub">${esc(l.h)}</p>` : "") +
        `<p>${esc(l.t)}</p>${srcLine(l.s)}` +
        (s.k === "l"
          ? ex
              .filter(x => x.at === "pair" && x.i === s.i && x.j === s.i + 1)
              .map(x => noteHTML(x))
              .join("") +
            [ps[s.i], ps[s.i + 1]].map(q => (pedalNotes(q)[0] ? noteHTML(pedalNotes(q)[0], shortName(q)) : "")).join("")
          : "") +
        "";
    } else {
      const sm = summary(ps, links, ex),
        notes = ex.map((x, i) => ({ x, i }));
      info =
        `<div class="pbih"><b>${esc(sm.h)}</b>` +
        (sm.v ? `<span class="pbtag ${sm.v}">${VERDICT[sm.v]}</span>` : "") +
        `</div><p>${esc(sm.t)}</p>${srcLine(sm.s)}` +
        (sm.one
          ? pedalNotes(sm.one)
              .map(x => noteHTML(x, "This pedal"))
              .join("")
          : "") +
        (notes.length
          ? `<div class="pbnotes">` +
            notes
              .map(({ x, i }) => `<button class="pbnote ${x.v}" data-x="${i}"><i></i>${esc(x.h)}</button>`)
              .join("") +
            `</div>`
          : "");
    }
    BV.innerHTML =
      `<div class="pb" id="pbFit">` +
      `<div class="pbhead"><div><p class="eyebrow">Signal chain</p><h2>Pedalboard</h2>` +
      `</div><div class="row"><button class="btn ghost small" id="pbSort" ${ps.length > 1 ? "" : "disabled"}` +
      `>Usual order</button><button class="btn ghost small" id="pbClear" ${ps.length ? "" : "disabled"}` +
      `>Clear</button></div></div>` +
      `<div class="pbboard"><span class="pbend">` +
      (startNote
        ? `<button class="pbdot ${startNote.v}" data-x="${ex.indexOf(startNote)}" aria-label="${esc(startNote.h)}` +
          `">${PLUG_IN}</button> `
        : "") +
      `Guitar</span><span class="pbend amp">Amp</span><div class="pbslots">${slots}</div></div>` +
      `<div class="pbinfo" id="pbInfo" aria-live="polite"><div class="pbib">${info}</div>` +
      `<button class="pbmore" id="pbMore" hidden>Read full note</button></div>` +
      `<div class="pbtray">` +
      (own.length
        ? `<div class="pbfams" role="group" aria-label="Pedal family">${fams
            .map(f => {
              const n = own.filter(p => p.f === f.id).length,
                on = ids.some(id => byId[id].f === f.id);
              // the tape turns yellow while a pedal of this family is on the board
              return keyHTML(
                f.id,
                `data-fam="${f.id}" aria-pressed="${UI.fam === f.id}"${on ? ` data-used=""` : ""} aria-label="${esc(f.n)}, ` +
                  `${n} pedal${n === 1 ? "" : "s"}${on ? ", one on the board" : ""}"`
              ).replace("</small>", n + "</small>");
            })
            .join("")}</div>` +
          `<div class="pbgrid" id="pbGrid">` +
          list
            .map(
              p =>
                `<button class="pbtile t${p.t}${ids.includes(p.id) ? " used" : ""}" data-id="${p.id}" aria-label="${esc(p.n)}` +
                `${ids.includes(p.id) ? ", on the board" : ""}"><span class="gart">${art(p)}</span><span class="gnm">${esc(shortName(p))}` +
                `</span></button>`
            )
            .join("") +
          `</div>`
        : `<div class="gempty"><p>You need pedals to build a board. ` +
          `Open a box and come back with your first pulls.</p>` +
          `<a class="btn" href="#packs">Open a box</a></div>`) +
      `</div></div>`;
    fit();
    land(ids);
  }
  /* What is new on the board since it was last drawn shows itself: a pedal that lands drops into its spot and its light flares,
     and a cable that has just been plugged in draws itself from jack to jack (css/5-board.css). It starts after the cables
     have been placed, because they are measured with every pedal at rest. Nothing moves when the Board is opened. */
  let was = null; // the chain as last drawn
  const pairs = ids => ids.slice(1).map((id, i) => ids[i] + ">" + id);
  function land(ids) {
    const old = was,
      before = old && pairs(old);
    was = [...ids];
    if (!old || QUIET.matches) return;
    const slots = BV.querySelectorAll(".pbslot.full"),
      kept = pairs(ids).map(x => before.includes(x));
    ids.forEach((id, i) => {
      // put on the board, or moved to another spot by itself (a pedal that only closes up with its neighbour stays down)
      if (old.includes(id) && (old.length !== ids.length || old[i] === id || kept[i - 1] || kept[i])) return;
      slots[i].classList.add("land");
      flare(slots[i].querySelector(".gart"), byId[id]);
    });
    BV.querySelectorAll(".pbcab[data-link]").forEach((c, i) => {
      if (kept[i]) return;
      c.querySelectorAll("path").forEach(x => x.setAttribute("pathLength", 1));
      c.classList.add("plugged");
    });
  }
  // the glow of each light the pedal's drawing has (none on the old fuzzes and wahs that had no light)
  function flare(box, p) {
    const a = box.querySelector("svg").getBoundingClientRect(),
      b = box.getBoundingClientRect(),
      z = Math.min(a.width, a.height) / 200;
    for (const t of layers(p).tops.filter(t => t.dark)) {
      const x = a.left + a.width / 2 + (t.x - 100) * z - b.left,
        y = a.top + a.height / 2 + (t.y - 100) * z - b.top;
      box.insertAdjacentHTML(
        "beforeend",
        `<i class="pbflare" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--c:${t.c}"></i>`
      );
    }
  }
  /* the builder fills the space between the header and the tab bar, so the board, the note and your pedals are all
     in view */
  const PB_ROW = 100, // px: about one row of pedals in the picker
    PB_TILE = 122, // a whole row, names and all
    PB_NOTE = 62; // the least a note takes: its name, its verdict and Read full note
  /* the height that ends a cut note after its last whole line (or whole button), so no word shows half erased */
  function wholeLines(b) {
    const top = b.getBoundingClientRect().top,
      room = b.clientHeight,
      rows = [];
    const add = r => r.height && rows.push([r.top - top, r.bottom - top]);
    b.querySelectorAll("button, .pbsrc").forEach(x => add(x.getBoundingClientRect()));
    const it = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
    while (it.nextNode()) {
      if (!it.currentNode.data.trim()) continue;
      const r = document.createRange();
      r.selectNodeContents(it.currentNode);
      [...r.getClientRects()].forEach(add);
    }
    // the lowest row that fits, and that no taller row beside it runs past
    let cut = Math.max(0, ...rows.filter(r => r[1] <= room + 0.5).map(r => r[1]));
    for (const r of rows) if (r[0] < cut - 1 && r[1] > room + 0.5) cut = Math.min(cut, Math.max(0, r[0]));
    return cut || room;
  }
  function fit() {
    const el = $("#pbFit");
    if (!el || $("#v-board").hidden) return;
    const nav = document.querySelector(".top nav"),
      bottomNav = nav && getComputedStyle(nav).position === "fixed" ? nav.getBoundingClientRect().height : 0;
    const y = scrollY,
      top = el.getBoundingClientRect().top + y,
      h = innerHeight - top - bottomNav - 10;
    // the Board screen is locked to one screen (no page scrolling, no footer); only the pedal picker scrolls inside
    document.documentElement.classList.add("pbon");
    if (scrollY) scrollTo(0, 0);
    el.style.height = Math.max(360, h) + "px";
    BV.querySelectorAll(".land, .plugged").forEach(x => x.classList.remove("land", "plugged")); // measured at rest
    el.classList.add("fit");
    // a long note on a short screen gives way first: it shows its opening lines, Read full note keeps the rest, and the
    // pedals stay on the screen (.tight in css/5-board.css)
    const ib = $("#pbInfo"),
      grid = $("#pbGrid"),
      roomFor = () => innerHeight - bottomNav - 10 - grid.getBoundingClientRect().top;
    el.classList.remove("tight");
    ib.style.maxHeight = "";
    if (grid && roomFor() < PB_TILE) {
      el.classList.add("tight");
      const left = ib.offsetHeight - (PB_TILE - roomFor());
      ib.style.maxHeight = Math.max(PB_NOTE, left) + "px";
    }
    // a family too big for the space left scrolls up and down inside the picker; the tiles never shrink below a
    // readable size
    const g = $("#pbGrid");
    // a short phone: the picker takes the room that is left above the tab bar, and when that is less than a row of
    // pedals the page scrolls instead, so every pedal can still be reached
    if (g) {
      const room = innerHeight - bottomNav - 10 - g.getBoundingClientRect().top;
      if (room < PB_ROW) {
        el.classList.remove("fit");
        el.style.height = "";
        document.documentElement.classList.remove("pbon");
        scrollTo({ top: y, behavior: "instant" });
      } else if (room < 150) g.style.minHeight = room + "px";
    }
    if (g) {
      g.style.maxHeight = "";
      const more = g.scrollHeight > g.clientHeight + 2,
        tile = g.firstElementChild;
      g.classList.toggle("scrolls", more);
      // the last row in view shows its drawings or its whole names, never names cut in half
      if (more && tile) {
        const th = tile.offsetHeight,
          past = (g.clientHeight - tile.offsetTop + g.offsetTop) % (th + 8);
        if (past > th * 0.55 && past < th + 6) g.style.maxHeight = g.clientHeight - past + th * 0.5 + "px";
      }
    }
    const mb = $("#pbMore");
    if (mb) {
      const b = ib.querySelector(".pbib");
      b.style.maxHeight = "";
      const long = b.scrollHeight > b.clientHeight + 2;
      mb.hidden = !long;
      if (long) b.style.maxHeight = wholeLines(b) + "px";
      ib.classList.toggle("clip", long);
    }
    runCables(
      BV,
      chainNow().map(id => byId[id])
    );
    const on = BV.querySelector(".pbfams [aria-pressed=true]"),
      st = on && on.parentNode;
    if (st && st.scrollWidth > st.clientWidth)
      st.scrollLeft = Math.max(0, on.offsetLeft - st.clientWidth / 2 + on.offsetWidth / 2);
  }
  /* the full note, over the board, for notes longer than the space they get (no scrolling box inside the screen) */
  const SHEET = document.createElement("div");
  SHEET.id = "pbSheet";
  SHEET.hidden = true;
  SHEET.setAttribute("role", "dialog");
  SHEET.setAttribute("aria-modal", "true");
  SHEET.setAttribute("aria-label", "Full note");
  document.body.appendChild(SHEET);
  keepFocus(SHEET);
  function openSheet() {
    const b = BV.querySelector(".pbib");
    if (!b) return;
    SHEET.innerHTML =
      `<div class="pbsh"><div class="pbshb">${b.innerHTML}</div>` +
      `<button class="btn" id="pbShX">Close</button></div>`;
    SHEET.querySelectorAll("[data-act],[data-x]").forEach(x => x.remove());
    SHEET.hidden = false;
    SHEET.querySelector("#pbShX").focus({ preventScroll: true });
    SFX.ui("open");
  }
  SHEET.addEventListener("click", e => {
    if (e.target === SHEET || e.target.closest("#pbShX")) {
      SHEET.hidden = true;
      SFX.ui("close");
    }
  });
  addEventListener("hashchange", () => {
    SHEET.hidden = true;
  });
  addEventListener("keydown", e => {
    if (e.key !== "Escape" || SHEET.hidden) return;
    SHEET.hidden = true;
    SFX.ui("close");
  });
  addEventListener("resize", () => {
    if (location.hash === "#board") fit();
  });
  addEventListener("hashchange", () => {
    if (location.hash !== "#board") document.documentElement.classList.remove("pbon");
  });

  function add(id) {
    const ch = chainNow();
    if (ch.includes(id)) {
      ch.splice(ch.indexOf(id), 1);
      UI.sel = null;
      SFX.jack(true);
      save();
      render();
      return;
    }
    if (ch.length >= PB_MAX) {
      SFX.ui("no");
      toast(`The board holds ${PB_MAX} pedals. Tap one on the board to take it off.`, { no: true });
      return;
    }
    ch.push(id);
    UI.sel = ch.length > 1 ? { k: "l", i: ch.length - 2 } : { k: "p", i: 0 };
    SFX.jack();
    buzz(6);
    save();
    render();
  }
  function move(i, d) {
    const ch = chainNow(),
      j = i + d;
    if (j < 0 || j >= ch.length) return;
    [ch[i], ch[j]] = [ch[j], ch[i]];
    UI.sel = { k: "p", i: j };
    SFX.ui("press");
    save();
    render();
  }
  BV.addEventListener("click", e => {
    const t = e.target;
    const f = t.closest("[data-fam]");
    if (f) {
      UI.fam = f.dataset.fam;
      SFX.stomp();
      render();
      return;
    }
    const tile = t.closest(".pbtile");
    if (tile) {
      add(tile.dataset.id);
      return;
    }
    const sl = t.closest(".pbslot");
    if (sl && !sl.disabled) {
      const k = +sl.dataset.slot,
        ch = chainNow(),
        picked = UI.sel && UI.sel.k === "p" ? UI.sel.i : -1;
      if (picked === k) {
        UI.sel = null;
        SFX.ui("detent");
        render();
        return;
      }
      if (picked >= 0) {
        // tap-to-swap, like Gig Night
        const to = Math.min(k, ch.length - 1);
        if (k >= ch.length) {
          const [x] = ch.splice(picked, 1);
          ch.push(x);
        } else [ch[picked], ch[k]] = [ch[k], ch[picked]];
        UI.sel = { k: "p", i: to };
        SFX.ui("press");
        save();
        render();
        return;
      }
      if (ch[k]) {
        UI.sel = { k: "p", i: k };
        SFX.ui("detent");
        render();
      }
      return;
    }
    if (t.closest("#pbMore")) {
      openSheet();
      return;
    }
    const cb = t.closest("[data-link]");
    if (cb) {
      const k = +cb.dataset.link;
      S.tips.cable = 1; // the pulse on the first cable has done its job
      save();
      UI.sel = UI.sel && UI.sel.k === "l" && UI.sel.i === k ? null : { k: "l", i: k };
      SFX.ui("detent");
      render();
      return;
    }
    const x = t.closest("[data-x]");
    if (x) {
      UI.sel = { k: "x", i: +x.dataset.x };
      SFX.ui("detent");
      render();
      return;
    }
    const a = t.closest("[data-act]");
    if (a) {
      const act = a.dataset.act,
        i = UI.sel && UI.sel.i;
      if (act === "whole") {
        UI.sel = null;
        SFX.ui("detent");
        render();
        return;
      }
      if (act === "left") return move(i, -1);
      if (act === "right") return move(i, 1);
      if (act === "off") {
        chainNow().splice(i, 1);
        UI.sel = null;
        SFX.jack(true);
        save();
        render();
        return;
      }
      if (act === "page") {
        const id = chainNow()[i];
        if (!id) return;
        SFX.ui("open");
        openEntry(id);
        return;
      }
    }
    if (t.closest("#pbSort")) {
      const ch = chainNow(),
        before = ch.join();
      S.board = ch
        .map((id, i) => ({ id, i }))
        .sort((a, b) => PB_RANK[byId[a.id].f] - PB_RANK[byId[b.id].f] || a.i - b.i)
        .map(x => x.id);
      UI.sel = null;
      save();
      SFX.ui(S.board.join() === before ? "no" : "press");
      toast(
        S.board.join() === before ? "These are already in the usual order." : "Moved into the order most players use.",
        { no: S.board.join() === before }
      );
      render();
      return;
    }
    if (t.closest("#pbClear")) {
      S.board = [];
      UI.sel = null;
      SFX.jack(true);
      save();
      render();
      return;
    }
  });
  window.renderBoard = () => {
    was = null;
    render();
  };
  // the app can open straight on this screen (a reload or a saved link) before this file has loaded: draw it now
  if (location.hash === "#board") render();
}
