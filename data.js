/* Pedal Pull, season 1 data.
   Every pedal: id, f family, n name, m maker, yr years shown, y first year (for sorting, null if unknown),
   c country, t tier (0 Common .. 4 Legendary, fixed for the season), p parent id, r relation to parent,
   lore (reveal line), h history, v versions, tip collector tip, u notable users,
   fl facts not yet confirmed, s source ids, a art {s shape, c colour, k knobs, kc knob colour}.
   Facts were written in our own words from the sources listed in SOURCES, checked 2026-12-12.
   Anything not found in those sources is listed in fl. */
window.PP = {
season: "Season 1",
tiers: ["Common", "Uncommon", "Rare", "Epic", "Legendary"],
tierInfo: [
  "In production and easy to buy",
  "Discontinued but easy to find used",
  "Short runs, small builders or regional releases",
  "Sought-after vintage and cult pedals",
  "The holy grails collectors talk about"
],
sources: {
  wts: ["Wikipedia: Ibanez Tube Screamer", "https://en.wikipedia.org/wiki/Ibanez_Tube_Screamer"],
  wbm: ["Wikipedia: Big Muff", "https://en.wikipedia.org/wiki/Big_Muff"],
  wff: ["Wikipedia: Fuzz Face", "https://en.wikipedia.org/wiki/Fuzz_Face"],
  wkl: ["Wikipedia: Klon Centaur", "https://en.wikipedia.org/wiki/Klon_Centaur"],
  kr1: ["Kit Rae, The Big Muff Page: versions part 1", "https://www.bigmuffpage.com/Big_Muff_Pi_versions_schematics_part1.html"],
  kr2: ["Kit Rae, The Big Muff Page: versions part 2", "https://www.bigmuffpage.com/Big_Muff_Pi_versions_schematics_part2.html"],
  kr4: ["Kit Rae, The Big Muff Page: versions part 4", "https://www.bigmuffpage.com/Big_Muff_Pi_versions_schematics_part4.html"],
  gwbm: ["Guitar World: the enduring legacy of the Big Muff Pi", "https://www.guitarworld.com/features/classic-gear-the-enduring-legacy-of-the-electro-harmonix-big-muff-pi"],
  edb: ["Effects Database: Electro-Harmonix Big Muff Pi", "https://www.effectsdatabase.com/model/eh/bigmuffpi"],
  rvff: ["Reverb: a guide to modern Fuzz Faces", "https://reverb.com/news/face-the-music-a-guide-to-modern-fuzz-faces"],
  edb69: ["Effects Database: Fulltone '69", "https://www.effectsdatabase.com/model/fulltone/69"],
  edbcrest: ["Effects Database: Crest Audio Fuzz Face", "https://www.effectsdatabase.com/model/crestaudio/fuzzface"],
  tharc: ["Thomann: J. Rockett Archer", "https://thomann.co.uk/j_rockett_audio_designs_archer.htm"],
  thtum: ["Thomann: Wampler Tumnus", "https://www.thomann.co.uk/wampler_tumnus_overdrive_v2.htm"],
  thct: ["Thomann: Way Huge Conspiracy Theory", "https://thomann.co.uk/way_huge_conspiracy_theory_overdrive.htm"],
  thhor: ["Thomann: NUX Horseman", "https://www.thomann.co.uk/nux_horseman_od.htm"],
  thzen: ["Thomann: Behringer Zentara", "https://www.thomann.fr/behringer_centaur_overdrive.htm"],
  thv846hw: ["Thomann: Vox V846-HW", "https://www.thomann.co.uk/vox_v846hw_wah_wah.htm"],
  thsw95: ["Thomann: Dunlop SW95", "https://www.thomann.co.uk/dunlop_slash_signature_wah_wah.htm"],
  thzw45: ["Thomann: Dunlop ZW45", "https://www.thomann.co.uk/dunlop_zakk_wylde_cry_baby_wah.htm"],
  thcm95: ["Thomann: Dunlop CM95", "https://www.thomannmusic.com/dunlop_clyde_mccoy_cry_baby_wah.htm"],
  thgcb95: ["Thomann: Dunlop GCB95", "https://www.thomannmusic.com/dunlop_cry_baby_gcb95.htm"],
  thcbm95: ["Thomann: Dunlop CBM95", "https://www.thomann.de/be/dunlop_cbm95_crybaby_mini_wah.htm"],
  mrff: ["MusicRadar: stompbox icons, the Fuzz Face", "https://www.musicradar.com/how-to/the-fx-files-fuzz-face"],
  pgkl: ["Premier Guitar: Klon vs klone", "https://www.premierguitar.com/gear/klon-vs-klone-5-affordable-stomps-go-head-to-head-with-a-gold-original"],
  ehxsf: ["Electro-Harmonix: Soul Food product page", "https://shop.ehx.com/item/soulfood"],
  pgsfn: ["Premier Guitar: Electro-Harmonix releases the Soul Food", "https://www.premierguitar.com/electro-harmonix-releases-the-soul-food-overdrive"],
  pgsfr: ["Premier Guitar: Soul Food review", "https://www.premierguitar.com/articles/20753-electro-harmonix-soul-food-review"],
  mrarc: ["MusicRadar: J. Rockett Archer review", "https://musicradar.com/reviews/guitars/j-rockett-archer-619614"],
  gwtum: ["Guitar World: Wampler Tumnus review", "https://www.guitarworld.com/gear/review-wampler-pedals-tumnus-overdrive"],
  gctum: ["Guitar Center: Wampler Tumnus product page", "https://www.guitarcenter.com/Wampler/Tumnus-Overdrive-Pedal-1500000032704.gc"],
  pgct: ["Premier Guitar: Way Huge unveils the Conspiracy Theory", "https://www.premierguitar.com/way-huge-unveils-the-conspiracy-theory-professional-overdrive"],
  dlct: ["Dunlop: Way Huge Smalls Conspiracy Theory product page", "https://jimdunlop.com/way-huge-smalls-conspiracy-theory-professional-overdrive"],
  mrhor: ["MusicRadar: the NUX Horseman", "https://musicradar.com/news/the-nux-horsemen-strides-in-with-two-klon-clones-in-one-mini-pedal"],
  zzhor: ["zZounds: NUX Horseman product page", "https://www.zzounds.com/item--NUXHORSEMAN"],
  gwbeh: ["Guitar World: Behringer changes its Klon copy after the lawsuit", "https://www.guitarworld.com/gear/guitar-pedals/behringer-makes-changes-to-its-klon-copy-in-the-wake-of-bill-finnegans-lawsuit"],
  gwzen: ["Guitar World: Behringer Zentara and Zentara Mini", "https://www.guitarworld.com/gear/guitar-pedals/behringer-zentara-and-zentara-mini-overdrives"],
  yhbm: ["Yahoo Tech: how the Bad Monkey broke the internet", "https://tech.yahoo.com/general/articles/digitech-bad-monkey-broke-internet-124928969.html"],
  zzbm: ["zZounds: DigiTech Bad Monkey product page", "https://zzounds.com/item--DGTDBM"],
  vgts: ["Vintage Guitar: Ibanez Tube Screamer", "https://vintageguitar.com/17590/ibanez-tube-screamer"],
  pgtsm: ["Premier Guitar: Ibanez Tube Screamer Mini review", "https://www.premierguitar.com/articles/22947-ibanez-tube-screamer-mini-review"],
  mrnts: ["MusicRadar: Ibanez unveils the NTS at NAMM 2018", "https://musicradar.com/news/namm-2018-ibanez-unveils-korg-nutube-equipped-nts-tube-screamer-overdrive-pedal"],
  gwnts: ["Guitar World: Ibanez Nu Tube Screamer", "https://guitarworld.com/gear/new-and-cool-ibanez-nu-tube-screamer"],
  zzmax: ["zZounds: Maxon OD808 product page", "https://www.zzounds.com/item--MAXOD808"],
  pgkee: ["Premier Guitar: builder profile, Robert Keeley", "https://www.premierguitar.com/articles/Builder_Profile_Keeley_Electronics_Robert_Keeley"],
  wsd1: ["Wikipedia: Boss SD-1", "https://en.wikipedia.org/wiki/Boss_SD-1"],
  bsd1: ["Boss: 40 years of the SD-1 Super Overdrive", "https://articles.boss.info/40-years-of-the-boss-sd-1-super-overdrive/"],
  ehxver: ["Kit Rae, Big Muff versions and tone differences (EHX forum)", "https://www.ehx.com/topic/big-muff-versions-and-tone-differences/"],
  ehxtri: ["Electro-Harmonix: Triangle Big Muff Pi", "https://shop.ehx.com/item/tribm"],
  ehxnano: ["Electro-Harmonix: Nano Big Muff Pi", "https://shop.ehx.com/item/nanobm/"],
  ehxgr: ["Electro-Harmonix: Green Russian Big Muff", "https://shop.ehx.com/item/rus%20bm/"],
  ehxop: ["Electro-Harmonix: Op-Amp Big Muff Pi", "https://shop.ehx.com/item/opampbm/"],
  ehxbm2: ["Electro-Harmonix: Big Muff Pi 2", "https://www.ehx.com/products/big-muff-pi-2/"],
  mrdlx: ["MusicRadar: Deluxe Big Muff Pi review", "https://www.musicradar.com/reviews/guitars/electro-harmonix-deluxe-big-muff-pi-609921"],
  mrffh: ["MusicRadar: the history of the Fuzz Face", "https://www.musicradar.com/news/the-history-of-the-fuzz-face"],
  gwffm: ["Guitar World: review of the Dunlop Fuzz Face Mini pedals", "https://www.guitarworld.com/magazine/review-dunlop-fuzz-face-mini-pedals"],
  pgjbf3: ["Premier Guitar: Dunlop JBF3 Joe Bonamassa Fuzz Face review", "https://www.premierguitar.com/articles/Dunlop_JBF3_Joe_Bonamassa_Signature_Fuzz_Face_Pedal_Review"],
  pgejf1: ["Premier Guitar: Dunlop releases Eric Johnson Fuzz Face", "https://www.premierguitar.com/articles/Dunlop_Releases_Eric_Johnson_Signature_Fuzz_Face"],
  amff: ["Analogman: Sun Face and Fuzz Face pedals", "https://analogman.com/fuzzface.htm"],
  dl108: ["Dunlop: MXR Classic 108 Fuzz", "https://www.jimdunlop.com/mxr-classic-108-fuzz/"]
},
families: [
  { id: "ts", n: "Tube Screamer", place: "Japan, 1979", c: "#4fae55",
    blurb: "A mid-focused overdrive from a small Japanese maker that became one of the most copied circuits in guitar.",
    story: "Ibanez's effects were built for it by Nisshin, the company behind the Maxon brand. By the mid-1970s Nisshin had made Ibanez a plain Overdrive and then the green Overdrive II. In 1979 Nisshin engineer Susumu Tamura designed a new circuit to take on the Boss OD-1 and the MXR Distortion+. Maxon sold it in Japan as the OD808, and Ibanez sold it abroad as the TS-808 Tube Screamer, a name coined at Sam Ash in Manhattan. The 9 series TS9 brightened the output in 1981, the TS10 came with the Power Series in 1986, and the Soundtank TS5 moved production to Taiwan in the 1990s. The 1992 TS9 reissue brought the classic back, and modifiers such as Robert Keeley and Mike Piera made careers out of reworking it.",
    root: "ts-od855" },
  { id: "bm", n: "Big Muff", place: "New York, 1969", c: "#d8463b",
    blurb: "Four transistors and a wall of sustain, made in New York, then Russia, then New York again.",
    story: "Mike Matthews founded Electro-Harmonix in New York in late 1968. Early in 1969 came the two-transistor Muff Fuzz, and later that year the four-transistor Big Muff Pi he co-designed with Bob Myer. The Triangle gave way to the Ram's Head in 1973, then to black-and-red graphics in 1976 and an op-amp circuit around 1978. Electro-Harmonix stopped US production in 1984, and Matthews took the design to a military factory in St Petersburg, which built the Sovtek Russian Muffs of the 1990s. Production returned to New York in 2000 with the NYC reissue, and the old versions have since been reissued one by one. Kit Rae's Big Muff Page counts dozens of sub-versions along the way.",
    root: "muff-fuzz" },
  { id: "ff", n: "Fuzz Face", place: "London, 1966", c: "#e09a2c",
    blurb: "Two transistors in a round box from London, and the fuzz behind a generation of rock guitar.",
    story: "Maestro's Fuzz-Tone opened the fuzz era in 1962. Four years later Arbiter in London released the Fuzz Face, a two-transistor circuit in a round case said to be based on a microphone stand's base. Early units used AC128 and then NKT275 germanium transistors, and in the late 1960s Arbiter switched to more consistent silicon. Jimi Hendrix tried several before settling on an early silicon unit. Arbiter stopped making it in 1975, Crest Audio in New Jersey made about 2,000 reissues up to 1990, and Dunlop bought the rights in 1993. Since 2013 Dunlop has made a line of minis alongside full-size and signature models.",
    root: "ff-arb" },
  { id: "kl", n: "Klon", place: "Boston, 1994", c: "#d9b24a",
    blurb: "One man's transparent overdrive, built at home, and the market of 'klones' it started.",
    story: "In the late 1980s Bill Finnegan wanted an overdrive that added gain without changing his amp's own tone, and the Tube Screamer was not it. He spent over four and a half years prototyping with engineer friends, chiefly MIT graduate Fred Fenning, and began selling the Klon Centaur in late 1994, building, testing and shipping each one himself. He stopped in 2008 after about 8,000 units. Demand pushed used prices far beyond the original price, and the circuit was copied widely. Finnegan's own redesign, the KTR, followed in 2014, and in 2025 he sued Behringer over a pedal sold with his name and imagery.",
    root: "klon-gold" }
],
pedals: [
/* ---------- Tube Screamer ---------- */
{ id: "ts-od855", f: "ts", n: "Ibanez Overdrive II (OD-855)", m: "Ibanez, built by Nisshin", yr: "Mid-1970s", y: 1976, c: "Japan", t: 2, p: null, r: "",
  lore: "The green Overdrive II, with its square footswitch, came just before the Tube Screamer.",
  h: "Ibanez's first effects pedal was a plain Overdrive, built for it by Nisshin by the middle of the 1970s. The Overdrive II followed: green, with a square footswitch and a strong low end. Wikipedia places it in the line that led to the Tube Screamer.",
  v: ["Green case with a square footswitch, like the later TS-808", "Distortion, Tone and Level knobs", "Strong low end", "Came after Ibanez's first, orange Overdrive (Level, Balance, Distortion)"],
  fl: ["Exact release year not confirmed; sources say only mid-1970s."], s: ["wts"], a: { s: "tsbox", v: "od855", c: "#86b23c" } },
{ id: "ts808", f: "ts", n: "Ibanez TS-808 Tube Screamer", m: "Ibanez, built by Nisshin", yr: "1979 to 1981", y: 1979, c: "Japan", t: 4, p: "ts-od855", r: "successor",
  lore: "Susumu Tamura designed it in 1979. The Tube Screamer name was coined at Sam Ash in Manhattan.",
  h: "Nisshin engineer Susumu Tamura designed the circuit in 1979 to compete with the Boss OD-1 and the MXR Distortion+. Maxon sold it in Japan as the OD808, since Maxon could not export, and Ibanez sold it abroad as the TS-808, a name that came from Sam Ash Music. It was made until about 1981. Tamura chose the JRC4558D op-amp after rejecting pricier chips, though early units also turn up with Texas Instruments RC4558P chips, and the clipping diodes shape the sound more than the chip does.",
  v: ["Three controls: Overdrive, Level and Tone", "Small green box with a square footswitch", "JRC4558D or RC4558P op-amp; a rare few use a TL4558P"],
  tip: "Many originals have been modded or repaired. Compare the board and chip with photos of known untouched units.",
  u: "Stevie Ray Vaughan and Lee Ritenour are among the players tied to the Tube Screamer.",
  fl: [], s: ["wts","vgts","g1","g2","g3"], a: { s: "tsbox", v: "808", c: "#3e9b4b" } },
{ id: "maxon-od808", f: "ts", n: "Maxon OD808 Overdrive", m: "Maxon (Nisshin)", yr: "Reissue on sale by 2000", y: 2000, c: "Japan", t: 0, p: "ts808", r: "same design, maker's own name",
  lore: "The Tube Screamer under its true maker's name: Maxon sold the OD808 in Japan first.",
  h: "Because Maxon could not export at first, Ibanez handled the design outside Japan while Maxon sold it at home as the OD808. Maxon later reissued it with circuitry it describes as identical to the original, hand-assembled in an aluminium case. Maxon's parent, Nisshin Onpa, started in 1966 as a guitar pickup maker.",
  v: ["Three controls: Overdrive, Balance and Tone", "JRC4558 chip", "61 by 112 by 35 mm, 260 g", "Runs on a 9V battery"],
  fl: ["Exact year the reissue went on sale not found; the earliest review is from May 2000."], s: ["wts","zzmax","g4","g5","g6"], a: { s: "tsbox", v: "od808", c: "#2f6b3f" } },
{ id: "ts9", f: "ts", n: "Ibanez TS9 Tube Screamer", m: "Ibanez", yr: "1981 to 1985", y: 1981, c: "Japan", t: 3, p: "ts808", r: "revision",
  lore: "Nearly the TS-808's circuit, but a new output stage makes it brighter and less smooth.",
  h: "The 9 series TS9 kept almost the same circuit as the TS-808 but changed the output section, which gives it a brighter and less smooth voice. Later batches varied in their parts, and most original TS9s used the Toshiba TA75558 op-amp.",
  tip: "Easy to confuse with the 1992 reissue. Check the labels, the board and the op-amp before paying a vintage price.",
  u: "Gary Moore used a TS9 for about 30 years. Adrian Smith of Iron Maiden and Trey Anastasio of Phish used them too.",
  v: ["Three controls: Drive, Tone and Level", "Revised output section, brighter than the TS-808", "Larger on-off footswitch than the TS-808", "Most used the Toshiba TA75558 op-amp"],
  fl: ["Vintage Guitar dates it 1982 to 1984 or 1985; Wikipedia says 1981 to 1985."], s: ["wts", "vgts"], a: { s: "tsbox", v: "ts9", c: "#43a650" } },
{ id: "st9", f: "ts", n: "Ibanez ST9 Super Tube Screamer", m: "Ibanez", yr: "1984", y: 1984, c: "Japan", t: 2, p: "ts9", r: "variant",
  lore: "Sold only in Europe, with a fourth knob for Mid Boost.",
  h: "A rare, Europe-only member of the 9 series from 1984 that adds a Mid Boost knob to the usual three, for a harder attack.",
  fl: [], s: ["wts","vgts","g2","g7"], a: { s: "tsbox", v: "st9", c: "#86c9b6" } },
{ id: "ts10", f: "ts", n: "Ibanez TS10 Tube Screamer Classic", m: "Ibanez", yr: "1986 to 1993", y: 1986, c: "Japan, later Taiwan", t: 1, p: "ts9", r: "revision",
  lore: "Part of the 1986 Power Series, with the Toshiba TA75558 op-amp as standard.",
  h: "The TS10 arrived with the Power Series in 1986, during a Japanese economic downturn. Its cheap jacks, pots and switches often broke and were hard to replace. Later units, from about 1988, were made in Taiwan. Stevie Ray Vaughan had one on his board from about 1988.",
  tip: "Check that the jacks and switch work before buying, since original parts are hard to find.",
  v: ["Part of the Power Series", "Used TA75558 and 4558 chips"],
  fl: [], s: ["wts","vgts","g3","g2","g8","g9","g10"], a: { s: "ts10", c: "#7dbb4a" } },
{ id: "ts5", f: "ts", n: "Ibanez TS5 Soundtank", m: "Ibanez, built by Daphon", yr: "1991 to 1998", y: 1991, c: "Taiwan", t: 1, p: "ts10", r: "budget version",
  lore: "A Maxon design built by Daphon in Taiwan, mostly in a plastic case.",
  h: "The Soundtank series put the Tube Screamer in a plastic body made in Taiwan by Daphon, from a design by Maxon. The first year's units had a metal case.",
  fl: [], s: ["wts", "vgts"], a: { s: "ts5", c: "#1d1d1f" } },
{ id: "ts9-ri", f: "ts", n: "Ibanez TS9 Reissue", m: "Ibanez", yr: "1992", y: 1992, c: "Japan", t: 0, p: "ts9", r: "reissue",
  lore: "Brought the TS9 back in 1992 with the Toshiba TA75558, the chip most originals used.",
  h: "Ibanez reissued the TS9 in 1992 with the TA75558 op-amp found in most original TS9s. Its manual still carried a 1981 date. It remains in the catalogue.",
  fl: [], s: ["wts","vgts","g11","g12","g3"], a: { s: "tsbox", v: "ts9", c: "#46a852" } },
{ id: "ts9dx", f: "ts", n: "Ibanez TS9DX Turbo Tube Screamer", m: "Ibanez", yr: "1998", y: 1998, c: "Japan", t: 0, p: "ts9-ri", r: "variant",
  lore: "A fourth knob switches between TS9, +, Hot and Turbo modes.",
  h: "The TS9DX added a fourth knob to the TS9 with four modes: the stock TS9 sound, then +, Hot and Turbo, each adding low end and volume. The rest of the circuit matches the TS9.",
  u: "Joan Jett used a TS9DX.",
  fl: [], s: ["wts","vgts","g13","g12","g14"], a: { s: "tsbox", v: "dx", c: "#2f7f45" } },
{ id: "ts7", f: "ts", n: "Ibanez TS7 Tone-Lok", m: "Ibanez", yr: "1999 or 2000 to 2010", y: 1999, c: "Taiwan", t: 1, p: "ts9-ri", r: "variant",
  lore: "Recessed knobs, a Hot mode and an aluminium case, made in Taiwan.",
  h: "A Tone-Lok series Tube Screamer with recessed knobs in an aluminium case, plus a Hot mode. Most use the JRC4558D op-amp.",
  fl: ["Start year: Wikipedia says 1999, Vintage Guitar 2000."], s: ["wts", "vgts"], a: { s: "ts7", c: "#c3c6ca" } },
{ id: "ts808-ri", f: "ts", n: "Ibanez TS808 Reissue", m: "Ibanez", yr: "2004 on", y: 2004, c: "Japan", t: 0, p: "ts808", r: "reissue",
  lore: "The original TS-808 layout back in the catalogue.",
  h: "Ibanez reissued the TS808 in 2004, twelve years after the TS9 reissue, so the first Tube Screamer can be bought new again. Ibanez says the reissues share the originals' circuitry and design.",
  fl: [], s: ["wts", "vgts"], a: { s: "tsbox", v: "808ri", c: "#3d9850" } },
{ id: "ts808hw", f: "ts", n: "Ibanez TS808HW Hand Wired", m: "Ibanez", yr: "2008", y: 2008, c: "Japan", t: 2, p: "ts808-ri", r: "special edition",
  lore: "The first Tube Screamer with true bypass, hand-wired in a dark green box.",
  h: "A limited, hand-wired edition of the TS808 in a dark green case, and the first Tube Screamer to switch with true bypass.",
  fl: [], s: ["wts", "vgts"], a: { s: "tsbox", v: "hw", c: "#24643a" } },
{ id: "ts9b", f: "ts", n: "Ibanez TS9B Bass Tube Screamer", m: "Ibanez", yr: "2011", y: 2011, c: "Japan", t: 0, p: "ts9-ri", r: "bass version",
  lore: "The first Tube Screamer for bass, with five knobs including a Mix control.",
  h: "Made for bass in 2011, with Drive, Mix, Bass, Treble and Level controls so the low end can be blended back in.",
  fl: [], s: ["wts","vgts","g15","g16"], a: { s: "tsbox", v: "b", c: "#2f8f8a" } },
{ id: "tsmini", f: "ts", n: "Ibanez TS Mini", m: "Ibanez", yr: "2015 on", y: 2015, c: "Japan", t: 0, p: "ts808-ri", r: "mini version",
  lore: "The whole Tube Screamer in a box about three and a half inches long.",
  h: "Ibanez's Tube Screamer Mini keeps the JRC4558 chip of the original TS9s in a green box with TS-808-style graphics, made in Japan. Premier Guitar reviewed it in August 2015 at a street price of $79. There is no room for a battery, so it needs an adapter. Ibanez first showed it at the NAMM show in January 2015.",
  v: ["One large Overdrive knob plus small Tone and Level knobs", "Button-style footswitch", "About 3.5 by 1.5 inches", "Adapter only, no battery"],
  fl: [], s: ["pgtsm","g21","g22","g23"], a: { s: "tsmini", c: "#49a64f" } },
{ id: "nts", f: "ts", n: "Ibanez Nu Tube Screamer (NTS)", m: "Ibanez", yr: "2018", y: 2018, c: "Japan", t: 0, p: "ts808-ri", r: "variant",
  lore: "Pairs the Tube Screamer circuit with Korg's Nutube, a modern vacuum tube.",
  h: "Shown at NAMM in January 2018, the NTS was the first pedal to use Korg's Nutube, a tiny modern vacuum tube with a rated life of 30,000 hours, so the name finally has a real tube inside. It adds a Mix knob to blend clean signal back in, switches with a relay for true bypass, and runs on 9V or 18V for more headroom.",
  v: ["Four controls: Drive, Tone, Level and Mix", "Korg Nutube inside", "9V battery or a 9V to 18V supply", "Relay true bypass"],
  fl: [], s: ["mrnts","gwnts","g17","g18","g19","g20"], a: { s: "tsbox", v: "nts", c: "#ece5d0", kc: "#2aa58f" } },
{ id: "keeley-ts9", f: "ts", n: "Keeley-modified TS9", m: "Robert Keeley (Keeley Electronics)", yr: "2000s", y: null, c: "USA", t: 2, p: "ts9-ri", r: "mod",
  lore: "Robert Keeley made his name reworking Tube Screamers before building pedals of his own.",
  h: "Robert Keeley started Keeley Electronics after his electrical-engineering degree around 2001, and his TS9 mod became one of his best-known products. It swaps the op-amp for a Texas Instruments RC4558P and changes the output resistors from carbon-composition to metal-film to cut noise. Keeley says it gives fuller bass, a wider range of drive and a cleaner sound at low settings.",
  fl: ["Mod names and the years each was offered not confirmed."], s: ["wts", "pgkee"], a: { s: "tsbox", v: "ts9", c: "#4aa35b" } },
{ id: "boss-sd1", f: "ts", n: "Boss SD-1 Super OverDrive", m: "Boss", yr: "1981", y: 1981, c: "Japan", t: 0, p: "ts808", r: "cousin",
  lore: "The yellow rival: built in 1981 to take on the Tube Screamer, and never out of production since.",
  h: "Boss released the SD-1 in 1981 as its second overdrive, after the 1977 OD-1, and as a direct rival to the Tube Screamer. It keeps the OD-1's asymmetric clipping, with two diodes on one side of the wave and one on the other, and adds the Tone knob the OD-1 lacked. It leans on the midrange, around 800 Hz, with less bass cut than a Tube Screamer.",
  v: ["Three controls: Level, Tone and Drive", "Yellow compact case, inherited from the OD-1", "SD-1W Waza Craft version (2014) with a Custom mode", "40th anniversary edition (2021) with inverted colours"],
  u: "Eddie Van Halen, Steve Vai, Zakk Wylde, Kirk Hammett, Jonny Greenwood and the Edge, who has used one since 1981.",
  fl: [], s: ["wsd1", "bsd1", "wts"], a: { s: "bossc", v: "sd1", c: "#e8c53a" } },

/* ---------- Big Muff ---------- */
{ id: "muff-fuzz", f: "bm", n: "Electro-Harmonix Muff Fuzz", m: "Electro-Harmonix", yr: "Early 1969", y: 1969, c: "USA", t: 2, p: null, r: "",
  lore: "A two-transistor fuzz from early 1969, the Big Muff's smaller ancestor.",
  h: "Mike Matthews founded Electro-Harmonix in New York in late 1968. The two-transistor Muff Fuzz came early in 1969, months before the four-transistor Big Muff Pi.",
  fl: [], s: ["wbm", "gwbm"], a: { s:"bm", v:"mf", c:"#b9b9b4", k:1 } },
{ id: "bm-tri", f: "bm", n: "Big Muff Pi “Triangle”", m: "Electro-Harmonix", yr: "1969 to early 1970s", y: 1969, c: "USA", t: 4, p: "muff-fuzz", r: "successor",
  lore: "Named for its three knobs set in a triangle. Mike Matthews says Hendrix bought one at Manny's in 1969.",
  h: "Mike Matthews co-designed the four-transistor Big Muff Pi with Bob Myer in 1969. The first version, called the Triangle for its knob layout, came in a metal case with black lettering. Kit Rae counts about 18 variants, from perf-board units of late 1969 to versions of around 1972.",
  v: ["Perf-board units, late 1969 to early 1970", "“Green Cap”, around 1971", "Versions with changed capacitors, around 1972"],
  tip: "There are many sub-versions. Kit Rae's Big Muff Page is the reference for telling them apart.",
  u: "Mike Matthews says Jimi Hendrix used a Big Muff in 1969. Carlos Santana bought one by mail order in 1971.",
  fl: ["Hendrix's use rests on Mike Matthews' account."], s: ["wbm", "gwbm", "kr1", "ehxver"], a: { s:"bm", v:"tri", c:"#c9c9c4", k:3 } },
{ id: "bm-tri-ri", f: "bm", n: "Triangle Big Muff Pi Reissue", m: "Electro-Harmonix", yr: "2018", y: 2018, c: "USA", t: 0, p: "bm-tri", r: "reissue",
  lore: "The first Big Muff's sound and knob layout, made new.",
  h: "Electro-Harmonix released this reissue on 5 September 2018. It calls it a faithful re-creation of the original circuit of around 1969, the Version 1 Big Muff. It has true bypass and runs on a 9V battery or a 9.6V adaptor.",
  fl: ["Country of manufacture not confirmed."], s: ["ehxtri", "edb"], a: { s:"bm", v:"triri", c:"#c4c4be", k:3 } },
{ id: "bm-ram", f: "bm", n: "Big Muff Pi “Ram's Head”", m: "Electro-Harmonix", yr: "1973 to about 1977", y: 1973, c: "USA", t: 3, p: "bm-tri", r: "revision",
  lore: "Named for the ram's-head drawing on its face. David Gilmour's favourite Muff.",
  h: "The 1973 redesign put the knobs in a line, added colour graphics and moved to a larger case. Kit Rae counts about 20 Ram's Head variants, including the prized “violet” circuits of around 1973 to 1974.",
  tip: "Kit Rae dates the first Ram's Head to late 1972 or early 1973. The “violet” name comes from the violet, blue or purple ink on some faces, so check which circuit a unit has, not just the graphics.",
  u: "David Gilmour preferred the Ram's Head. J Mascis used a 1970s Ram's Head.",
  fl: [], s: ["wbm","gwbm","kr1","ehxver","g24","g25","g26","kr2"], a: { s:"bm", v:"ram", c:"#d4d4ce", k:3, kc:"#1a1a1a" } },
{ id: "bm-ram-ri", f: "bm", n: "Ram's Head Big Muff Pi Reissue", m: "Electro-Harmonix", yr: "2019", y: 2019, c: "USA", t: 0, p: "bm-ram", r: "reissue",
  lore: "Reverse-engineered from a 45-year-old Ram's Head with the violet circuit.",
  h: "Kit Rae describes the reissue as reverse-engineered from a 45-year-old Ram's Head that had the violet circuit.",
  fl: ["Country of manufacture not confirmed."], s: ["kr1"], a: { s:"bm", v:"ramri", c:"#cfcfc9", k:3, kc:"#1a1a1a" } },
{ id: "bm-v3", f: "bm", n: "Big Muff Pi V3 (black and red)", m: "Electro-Harmonix", yr: "About 1976", y: 1976, c: "USA", t: 2, p: "bm-ram", r: "revision",
  lore: "The first Big Muff with a 9V adaptor jack, under new black-and-red graphics.",
  h: "The third version reused the Ram's Head board and case with new graphics and added a 9V adaptor jack with power filtering. A rare variant from around 1979 added a tone bypass switch.",
  fl: ["The 1976 date comes from the graphics change and a schematic file name."], s: ["kr2", "gwbm", "ehxver"], a: { s:"bm", v:"v3", c:"#d6d6d0", k:3, kc:"#b22" } },
{ id: "bm-opamp", f: "bm", n: "Op-Amp Big Muff Pi", m: "Electro-Harmonix", yr: "About 1978", y: 1978, c: "USA", t: 3, p: "bm-v3", r: "redesign",
  lore: "Op-amps replaced the transistors. Billy Corgan used one on Siamese Dream.",
  h: "Around 1978 Electro-Harmonix rebuilt the Big Muff around op-amps instead of discrete transistors. Kit Rae counts two versions that year, the second (V5) adding a tone bypass switch. It is heavier in the mids than the transistor versions. It swapped the transistors for op-amp chips and used three gain stages instead of four.",
  u: "Billy Corgan used it on The Smashing Pumpkins' Siamese Dream (1993).",
  fl: [], s: ["wbm","gwbm","kr2","ehxver","g27","g28","g29"], a: { s:"bm", v:"v3", c:"#d6d6d0", k:3, kc:"#161616" } },
{ id: "bm-opamp-ri", f: "bm", n: "Op-Amp Big Muff Pi Reissue", m: "Electro-Harmonix", yr: "2017", y: 2017, c: "USA", t: 0, p: "bm-opamp", r: "reissue",
  lore: "The Siamese Dream-era circuit, back in production.",
  h: "Electro-Harmonix released this reissue on 11 December 2017, recreating the Version 4 op-amp Big Muff of around 1978. It keeps Volume, Tone and Sustain, adds a tone bypass switch, has true bypass and comes in a 4.5 by 2.75 inch box.",
  fl: ["Country of manufacture not confirmed."], s: ["ehxop", "edb"], a: { s:"bm", v:"oari", c:"#c9c9c4", k:3, kc:"#161616" } },
{ id: "sov-cw", f: "bm", n: "Sovtek Big Muff Pi “Civil War”", m: "Sovtek, for Electro-Harmonix", yr: "About 1991", y: 1991, c: "Russia", t: 3, p: "bm-v3", r: "Russian redesign",
  lore: "Built in St Petersburg after Mike Matthews took the design to a Russian military factory.",
  h: "Electro-Harmonix stopped US production in 1984. Mike Matthews then gave the Big Muff design to a factory in St Petersburg, which re-engineered the case, switch and board. The Civil War version has more bass and midrange than the American ones. Collectors call it the Civil War Muff for its blue and grey colours and old-style lettering.",
  u: "Lee Ranaldo and Thurston Moore of Sonic Youth preferred it.",
  tip: "Kit Rae hears it as smoother than the American versions, with a fatter low end and less gain, which made it popular with bassists.",
  fl: [], s: ["wbm","gwbm","ehxver","g30","g31","g32","g33"], a: { s:"bm", v:"cw", c:"#8c949a", k:3, kc:"#161616" } },
{ id: "sov-tall", f: "bm", n: "Sovtek “Tall Font” Green Russian", m: "Sovtek", yr: "About 1994", y: 1994, c: "Russia", t: 2, p: "sov-cw", r: "revision",
  lore: "A green Russian Muff known by its tall lettering. Portishead's Adrian Utley used one.",
  h: "One of the green Russian-made Big Muffs of around 1994, named by collectors for the tall lettering on its face. Kit Rae says the tall-font units sound like the Civil War version.",
  u: "Adrian Utley of Portishead.",
  fl: ["Exact years not confirmed."], s: ["gwbm", "ehxver"], a: { s:"bm", v:"sovt", c:"#4f7d4a", k:3, kc:"#111" } },
{ id: "sov-green", f: "bm", n: "Sovtek Green Russian Big Muff", m: "Sovtek", yr: "From about 1994", y: 1994, c: "Russia", t: 1, p: "sov-tall", r: "revision",
  lore: "Its big low end made it a favourite with bass players and grunge and punk guitarists.",
  h: "The best-known Russian Muff, with a strong low end that suited bass as well as guitar.",
  tip: "Kit Rae says the “bubble font” green units have more grit and less bass than the tall-font ones.",
  fl: ["Exact years not confirmed."], s: ["wbm","ehxver","g45","g25"], a: { s:"bm", v:"sovg", c:"#5a8a50", k:3, kc:"#111" } },
{ id: "sov-black", f: "bm", n: "Sovtek Black Russian Big Muff", m: "Sovtek", yr: "About 1998 to 2000s", y: 1998, c: "Russia", t: 1, p: "sov-green", r: "revision",
  lore: "A later Russian Muff that boutique fuzzes like the Musket are built on.",
  h: "A black-cased Russian Big Muff of around 1998, with the same circuit as the green ones; a smaller-box version followed around 2000. Boutique builders later based pedals such as the Musket on its circuit.",
  fl: ["End year not confirmed."], s: ["wbm", "kr4", "ehxver"], a: { s:"bm", v:"sovb", c:"#232323", k:3, kc:"#111" } },
{ id: "green-ri", f: "bm", n: "Green Russian Big Muff Reissue", m: "Electro-Harmonix", yr: "2017", y: 2017, c: "", t: 0, p: "sov-green", r: "reissue",
  lore: "Electro-Harmonix brought the Russian-era green Muff back.",
  h: "Electro-Harmonix released this reissue on 9 August 2017, in a green box with Tone, Sustain and Volume and true bypass. Its own page dates the original to both 1990 and the mid-1990s.",
  fl: ["Country of manufacture not confirmed."], s: ["ehxgr", "wbm"], a: { s:"bm", v:"grri", c:"#628f56", k:3, kc:"#111" } },
{ id: "bm-nyc", f: "bm", n: "NYC Big Muff Pi", m: "Electro-Harmonix", yr: "2000", y: 2000, c: "USA", t: 0, p: "bm-v3", r: "reissue",
  lore: "The Big Muff that brought production back to New York in 2000.",
  h: "When Electro-Harmonix resumed US production in 2000, the NYC Big Muff revived a late-1970s circuit. Kit Rae says Fran Blanche designed it, and notes circuit changes in 2001, 2007 and 2008, including a move from 1N6263 diodes back to 1N4148 by 2008.",
  fl: [], s: ["wbm", "kr4", "gwbm", "ehxver"], a: { s:"bm", v:"nyc", c:"#d6d6d0", k:3, kc:"#161616" } },
{ id: "little-bm", f: "bm", n: "Little Big Muff Pi", m: "Electro-Harmonix", yr: "About 2006", y: 2006, c: "USA", t: 0, p: "bm-nyc", r: "smaller version",
  lore: "The Big Muff sound in a small die-cast box.",
  h: "A smaller-format Big Muff of around 2006. Kit Rae hears it as brighter than the full-size versions. This is the XO version; Electro-Harmonix also sold a different Little Big Muff in the 1970s.",
  fl: [], s: ["wbm","ehxver","g34","g35","g25","kr2"], a: { s:"bm", v:"little", c:"#b4b7ba", k:3, kc:"#161616" } },
{ id: "nano-bm", f: "bm", n: "Nano Big Muff Pi", m: "Electro-Harmonix", yr: "2013", y: 2013, c: "USA", t: 0, p: "bm-nyc", r: "smaller version",
  lore: "An even smaller Muff for crowded boards.",
  h: "Released on 21 November 2013, it puts the NYC Big Muff's circuit, which Electro-Harmonix calls identical in every way, in a 4.5 by 2.75 inch box with true bypass. List price was $115.80.",
  fl: [], s: ["ehxnano", "wbm"], a: { s:"bm", v:"nano", c:"#e2dfd8", k:3, kc:"#161616" } },
{ id: "deluxe-bm", f: "bm", n: "Deluxe Big Muff Pi", m: "Electro-Harmonix", yr: "2014", y: 2014, c: "", t: 0, p: "bm-nyc", r: "expanded version",
  lore: "A Big Muff with extra controls for shaping the mids.",
  h: "A Big Muff with Attack and noise gate controls, a bass boost switch and a footswitched midrange control that an expression pedal can sweep. MusicRadar reviewed it in November 2014 and called it the most flexible Big Muff ever. Electro-Harmonix announced it in May 2014. It has seven knobs: Volume, Tone, Sustain, Attack, Gate, and Mids Level and Frequency.",
  fl: [], s: ["mrdlx","wbm","g36","g37","g38","g39"], a: { s:"bm", v:"dlx", c:"#c9cbce", k:7, kc:"#161616" } },
{ id: "bass-bm", f: "bm", n: "Bass Big Muff Pi", m: "Electro-Harmonix", yr: "2008", y: 2008, c: "", t: 0, p: "bm-nyc", r: "bass version",
  lore: "A Big Muff built to keep the low end that fuzz usually swallows.",
  h: "Kit Rae dates it to 2008 and says it is based on the Russian circuit, with a three-way switch for bass boost, normal and a dry blend.",
  fl: ["Country not confirmed."], s: ["gwbm", "ehxver"], a: { s:"bm", v:"bass", c:"#b4b7ba", k:3, kc:"#161616" } },
{ id: "bm2", f: "bm", n: "Big Muff 2", m: "Electro-Harmonix with JHS", yr: "2025", y: 2025, c: "", t: 0, p: "bm-tri", r: "revived design",
  lore: "Bob Myer's dual op-amp design that never reached production, revived in 2025.",
  h: "Bob Myer, co-designer of the original Big Muff, drew up a dual op-amp version in the late 1970s that never went into production. Josh Scott of JHS and artist Daniel Danger found it, and Electro-Harmonix released it in 2025 in a small box with Volume, Tone and Sustain and a footswitch that latches or works only while held.",
  fl: ["Country of manufacture not confirmed."], s: ["ehxbm2","wbm","g40","g41","g42"], a: { s:"bm", v:"bm2", c:"#b3262a", k:3, kc:"#161616" } },
{ id: "hoof", f: "bm", n: "EarthQuaker Devices Hoof", m: "EarthQuaker Devices", yr: "2005", y: 2005, c: "USA", t: 0, p: "sov-green", r: "based on",
  lore: "Kit Rae describes it as a modded Green Russian circuit.",
  h: "One of the best-known boutique Muff-style fuzzes. EarthQuaker says it is loosely based on the green Russian Big Muff, though Kit Rae hears his own unit as closer to a violet Ram's Head. It uses germanium transistors in the clipping stages with LED clipping, and has Level, Tone and Fuzz knobs; a second version from 2017 adds a Shift knob.",
  fl: [], s: ["kr4","g43","g44"], a: { s:"bm", v:"hoof", c:"#c9a23a", k:3, kc:"#161616" } },
{ id: "musket", f: "bm", n: "Blackout Effectors Musket Fuzz", m: "Blackout Effectors", yr: "2008", y: 2008, c: "USA", t: 2, p: "sov-black", r: "based on",
  lore: "A boutique fuzz built on the Black Russian circuit.",
  h: "Kit Rae lists the Musket among pedals based on the Black Russian Big Muff, with 0.1µF clipping capacitors and a booster in the style of the LPB-1. It has six knobs: Pre, Mids and Focus, then Fuzz, Tone and Volume.",
  fl: ["Country not confirmed."], s: ["kr4"], a: { s:"bm", v:"musket", c:"#1c1c1e", k:6, kc:"#ecebe6" } },
{ id: "behringer-vd", f: "bm", n: "Behringer Vintage Distortion", m: "Behringer", yr: "2005", y: 2005, c: "China", t: 0, p: "bm-v3", r: "clone",
  lore: "An inexpensive Big Muff-style clone made in China.",
  h: "Kit Rae lists it among Big Muff clones, made in China from 2005 and based on the Black Russian circuit with a changed tone section.",
  fl: [], s: ["kr4"], a: { s:"bm", v:"vd1", c:"#b8b8b8", k:3, kc:"#161616" } },
{ id: "supa-tb", f: "bm", n: "Colorsound Supa Tonebender", m: "Colorsound (Sola Sound)", yr: "About 1973", y: 1973, c: "UK", t: 3, p: "bm-ram", r: "clone",
  lore: "A British fuzz that copied a violet-era Big Muff.",
  h: "Kit Rae identifies the Supa Tonebender, made by Sola Sound in London from around 1973, as a clone of a violet-era Big Muff circuit.",
  fl: [], s: ["kr1"], a: { s:"bm", v:"supa", c:"#b8bbbe", k:3 } },
{ id: "fm3", f: "bm", n: "Ace Tone Fuzz Master FM-3", m: "Ace Tone", yr: "About 1971 to 1973", y: 1971, c: "Japan", t: 2, p: "bm-tri", r: "clone",
  lore: "A Japanese clone of the Triangle Big Muff.",
  h: "Kit Rae lists the FM-3, made by Ace Electronic Industries from around 1971 to 1973, among early clones of the Triangle circuit. It adds a switchable boost stage, with separate volume and tone controls for each mode.",
  fl: [], s: ["kr1"], a: { s:"bm", v:"fm3", c:"#1d1d1f", k:5 } },

/* ---------- Fuzz Face ---------- */
{ id: "ff-arb", f: "ff", n: "Arbiter Fuzz Face (germanium)", m: "Arbiter Electronics", yr: "1966", y: 1966, c: "UK", t: 4, p: null, r: "",
  lore: "Its round shape is said to come from the base of a microphone stand.",
  h: "Arbiter Electronics, led by Ivor Arbiter, released the Fuzz Face in London in 1966 at six pounds, four years after Maestro's Fuzz-Tone. A 1966 sales blurb offered it in red, black or “hammered silver”. Its circuit has just two transistors, three capacitors and four resistors. The first units used AC128 germanium transistors and most later germanium units used NKT275s, which varied a lot from one to the next. It is often said to be the first pedal with a DPDT footswitch.",
  v: ["Early units badged “Arbiter England”, later “Dallas-Arbiter England”", "AC128 transistors first, then mostly NKT275"],
  tip: "Germanium units vary widely. Collectors check the transistors, their readings and whether they are original.",
  u: "Jimi Hendrix, David Gilmour, Duane Allman, Pete Townshend, George Harrison and Eric Johnson all used Fuzz Faces.",
  fl: ["The microphone-stand story and the DPDT first are reported, not documented.", "Sources differ on whether the earliest units used AC128 or NKT275 transistors."], s: ["wff", "mrff", "mrffh", "amff"], a: { s: "ff", v: "arb", c: "#c8402f" } },
{ id: "ff-dallas", f: "ff", n: "Dallas-Arbiter Fuzz Face (silicon)", m: "Dallas-Arbiter", yr: "Late 1960s to 1975", y: 1969, c: "UK", t: 3, p: "ff-arb", r: "revision",
  lore: "Steadier silicon transistors, and the kind of Fuzz Face Hendrix settled on.",
  h: "When silicon transistors became cheap, around 1969, Arbiter switched to them, mostly BC108s and BC183s. Units became more consistent, though many players prefer the germanium sound. Roger Mayer recalls Hendrix buying several Fuzz Faces to audition and adopting an early silicon one. Arbiter discontinued the Fuzz Face in 1975.",
  u: "Jimi Hendrix.",
  fl: [], s: ["wff", "mrff", "rvff", "amff"], a: { s: "ff", v: "dallas", c: "#5b93cf" } },
{ id: "ff-crest", f: "ff", n: "Dallas Fuzz Face (Crest Audio era)", m: "Crest Audio", yr: "Late 1970s to 1990", y: 1978, c: "USA", t: 2, p: "ff-dallas", r: "reissue",
  lore: "About 2,000 reissues were made in New Jersey up to 1990.",
  h: "Crest Audio of New Jersey produced about 2,000 Fuzz Face reissues up to 1990, after the company had moved to the US. Effects Database dates them 1986 to 1990, with BC109C silicon transistors (sometimes BC107), battery power only, and cases mostly in red or grey, with about 250 in blue.",
  fl: ["Start year not confirmed."], s: ["wff", "mrff", "edbcrest"], a: { s: "ff", v: "crest", c: "#8a8d90" } },
{ id: "ff-arb90", f: "ff", n: "Arbiter Fuzz Face Reissue (1990s)", m: "Arbiter", yr: "Late 1990s", y: null, c: "UK", t: 2, p: "ff-arb", r: "reissue",
  lore: "Arbiter itself brought the Fuzz Face back in the late 1990s.",
  h: "Arbiter made a reissue in England in the late 1990s, in a grey case.",
  fl: ["Exact year (one source says 1997) and which transistors it used not confirmed."], s: ["wff","g46","amff","g47"], a: { s: "ff", v: "arb90", c: "#8a8d90" } },
{ id: "jdf2", f: "ff", n: "Dunlop JDF2 Fuzz Face", m: "Dunlop", yr: "After 1993", y: 1993, c: "USA", t: 0, p: "ff-arb", r: "reissue",
  lore: "Dunlop's full-size recreation of the original, with germanium NTE158 transistors.",
  h: "Dunlop bought the Fuzz Face rights in 1993. The JDF2 recreates the original Dallas-Arbiter design with two germanium NTE158 transistors.",
  fl: ["Exact introduction year not confirmed."], s: ["wff","rvff","g48","g49"], a: { s: "ff", v: "jdf2", c: "#c4432f" } },
{ id: "jhf1", f: "ff", n: "Dunlop JHF1 Jimi Hendrix Fuzz Face", m: "Dunlop", yr: "Dunlop era", y: null, c: "USA", t: 0, p: "ff-dallas", r: "signature reissue",
  lore: "BC108 silicon, built to 1969 to 1970 specs.",
  h: "Dunlop's Hendrix model uses BC108 silicon transistors and follows the specs of 1969 to 1970 units. Current units come in turquoise hammertone; older ones were blue.",
  fl: ["Year not confirmed."], s: ["rvff","amff","g50","g51","g52","g53","g54"], a: { s: "ff", v: "jhf1", c: "#2fb3b3" } },
{ id: "jbf3b", f: "ff", n: "Dunlop JBF3B Joe Bonamassa Fuzz Face", m: "Dunlop", yr: "2013", y: 2013, c: "USA", t: 1, p: "ff-arb", r: "signature",
  lore: "Joe Bonamassa's version uses new-old-stock Russian military germanium.",
  h: "A signature Fuzz Face for Joe Bonamassa with new-old-stock Russian military germanium transistors. The first version, the JBF3, was hand-wired with its parts laid out like an Arbiter original, had British-made pots and a copper shell, and sold for $199 when Premier Guitar reviewed it in December 2010. The black JBF3B came in 2013 as a limited run of 2,000, after the copper JBF3 of 2011.",
  fl: [], s: ["rvff","pgjbf3","g55","g56","g57"], a: { s: "ff", v: "jbf3b", c: "#2a2a2a", kc: "#d9b24a" } },
{ id: "ejf1", f: "ff", n: "Dunlop EJF1 Eric Johnson Fuzz Face", m: "Dunlop", yr: "2012", y: 2012, c: "USA", t: 1, p: "ff-dallas", r: "signature",
  lore: "Eric Johnson's take uses BC183 silicon transistors.",
  h: "Dunlop announced Eric Johnson's signature Fuzz Face on 4 April 2012. It uses hand-selected BC183 silicon transistors for higher gain, custom knobs copied from 1968 to 1969 units and a vintage-style hammertone finish. It comes in gold hammertone with black knobs.",
  fl: [], s: ["rvff","pgejf1","g58"], a: { s: "ff", v: "ejf1", c: "#c9a94a" } },
{ id: "ffm1", f: "ff", n: "Fuzz Face Mini Silicon (FFM1)", m: "Dunlop", yr: "2013", y: 2013, c: "USA", t: 0, p: "ff-dallas", r: "mini reissue",
  lore: "The first of the minis, with matched BC108s, modelled on a 1970 unit.",
  h: "In 2013 Dunlop shrank the Fuzz Face into a round case less than a third the size of the original, with an LED, an AC power jack and an easy battery door. The blue FFM1 came first, with a matched pair of BC108 silicon transistors built to 1970 specs. Guitar World listed each mini at $170.61 in April 2014.",
  fl: [], s: ["wff","rvff","mrff","gwffm","g59"], a: { s: "ff", v: "ffm1", c: "#2f6fb5" } },
{ id: "ffm2", f: "ff", n: "Fuzz Face Mini Germanium (FFM2)", m: "Dunlop", yr: "2013 on", y: 2013, c: "USA", t: 0, p: "ff-arb", r: "mini reissue",
  lore: "Mismatched germanium NTE158s, modelled on 1966 to 1968 circuits.",
  h: "The red germanium mini followed the FFM1, with centre-negative power, true bypass and deliberately mismatched germanium transistors, modelled on 1966 to 1968 circuits.",
  fl: [], s: ["rvff","mrff","gwffm","g60","g61","g62","g63"], a: { s: "ff", v: "ffm2", c: "#c8402f" } },
{ id: "ffm3", f: "ff", n: "Jimi Hendrix Fuzz Face Mini (FFM3)", m: "Dunlop", yr: "2013 on", y: 2013, c: "USA", t: 0, p: "jhf1", r: "mini version",
  lore: "The Hendrix JHF1 in a mini box, with BC108 silicon.",
  h: "A mini version of the JHF1 Hendrix Fuzz Face in a turquoise case, with BC108 silicon transistors and a circuit Guitar World describes as identical to the JHF1.",
  fl: [], s: ["rvff","gwffm","g60","g64","g65"], a: { s: "ff", v: "ffm3", c: "#2fa3a0" } },
{ id: "ffm4", f: "ff", n: "Joe Bonamassa Fuzz Face Mini (FFM4)", m: "Dunlop", yr: "2010s", y: null, c: "USA", t: 0, p: "jbf3b", r: "mini version",
  lore: "Bonamassa's Russian germanium sound in a mini box.",
  h: "A mini version of the JBF3B, with new-old-stock Russian military germanium.",
  fl: ["Year not confirmed."], s: ["rvff","g66","g67"], a: { s: "ff", v: "ffm4", c: "#1a1a1a" } },
{ id: "ffm6", f: "ff", n: "Band of Gypsys Fuzz Face Mini (FFM6)", m: "Dunlop", yr: "2014 on", y: 2014, c: "USA", t: 0, p: "ff-dallas", r: "name only",
  lore: "It wears the Fuzz Face shape, but inside is Roger Mayer's Octavio circuit.",
  h: "A Hendrix-themed mini named for the Band of Gypsys. Its circuit is based on Roger Mayer's Octavio, not the Fuzz Face.",
  fl: [], s: ["rvff","g68","g69","g70","g71","g72"], a: { s: "ff", v: "ffm6", c: "#c8302a" } },
{ id: "m173", f: "ff", n: "MXR Classic 108 Fuzz (M173)", m: "MXR (Dunlop)", yr: "2008", y: 2008, c: "USA", t: 0, p: "ff-dallas", r: "based on",
  lore: "Two BC108s in a larger MXR box, after the silicon Fuzz Face.",
  h: "The circuit of a BC108 silicon Fuzz Face moved into a larger, board-friendly box with a hammertone turquoise finish, true bypass and an LED. A Buffer switch stops the squeal some wahs cause in front of a Fuzz Face. It is no longer made.",
  fl: [], s: ["rvff","dl108","g73","g74","g75"], a: { s: "ff", v: "m173", c: "#4fc0b8" } },
{ id: "sunface", f: "ff", n: "Analogman Sun Face", m: "Analogman (Mike Piera)", yr: "About 2000 on", y: null, c: "USA", t: 2, p: "ff-arb", r: "boutique build",
  lore: "Mike Piera's hand-built take on the Fuzz Face.",
  h: "Mike Piera's Analogman shop builds the Sun Face, a Fuzz Face-style fuzz in a gold powder-coated box, with a long list of vintage transistor options: NKT275, other germanium types and BC108, BC109 and BC183 silicon. A version with NOS NKT275s launched in July 2002, the box shrank to an MXR-style size in 2007, and a third “Sun Dial” bias knob became a common option in 2018.",
  fl: ["Start year not confirmed; the shop's earliest dated mention is around 2000."], s: ["amff","g76"], a: { s: "ff", v: "sun", c: "#c9a640" } },
{ id: "fulltone69", f: "ff", n: "Fulltone '69", m: "Fulltone (Mike Fuller)", yr: "Boutique era", y: null, c: "USA", t: 2, p: "ff-arb", r: "boutique build",
  lore: "Mike Fuller's Fuzz Face-style fuzz from Fulltone.",
  h: "A Fuzz Face-inspired fuzz from Fulltone, Mike Fuller's pedal company, with two hand-picked NKT275 germanium transistors. Besides Volume and Fuzz it has a Contour knob for mids, harmonics and sustain and an input Bias knob, and a trimmer inside sets the clipping symmetry.",
  fl: ["Years not confirmed. Early units were plain metal or yellow boxes with three knobs; the drawing follows the later red four-knob box."], s: ["edb69"], a: { s: "ff", v: "f69", c: "#c4282c" } },
{ id: "tonebender", f: "ff", n: "Sola Sound Tone Bender Mk 1.5", m: "Sola Sound", yr: "1960s", y: 1966, c: "UK", t: 3, p: "ff-arb", r: "cousin",
  lore: "A London cousin. The Fuzz Face circuit closely resembles it.",
  h: "MusicRadar notes that the Fuzz Face circuit resembles the Sola Sound Tone Bender Mk 1.5, another two-transistor London fuzz.",
  fl: ["Exact year not confirmed.", "The drawing's case shape and LEVEL and ATTACK knobs follow a photo of an early Tone Bender; the Mk 1.5's cast case may differ a little."], s: ["mrff"], a: { s: "coffin", c: "#a39d8b", k: 2, d: { logo: ["Tone", "Bender"], font: "light", lc: "#1b1b1b", labels: ["LEVEL", "ATTACK"], below: [0, 1], ink: "#2a2a2a", worn: true } } },

/* ---------- Klon ---------- */
{ id: "klon-gold", f: "kl", n: "Klon Centaur (gold)", m: "Klon (Bill Finnegan)", yr: "1994 on", y: 1994, c: "USA", t: 4, p: null, r: "",
  lore: "Bill Finnegan built, tested and shipped every original Centaur himself, from his home.",
  h: "Bill Finnegan of Boston wanted an overdrive that added gain while keeping his amp's own tone. He spent over four and a half years prototyping with engineer friends, chiefly MIT graduate Fred Fenning, and began selling the Centaur in late 1994 with lead times of 12 to 14 weeks. He stopped in 2008 after about 8,000 units over 15 years.",
  v: ["Custom-cast case in bronze and oxblood, with a sword-wielding centaur nicknamed \"the horsie\"", "Three controls: Gain, Treble and Output", "Gold (bronze-coloured) cases on earlier units", "Silver cases on later units"],
  tip: "Fakes exist, and Finnegan has warned buyers about them. Buy with proof of where the pedal came from.",
  u: "Jeff Beck, John Mayer, Joe Perry, Nels Cline, Matt Schofield and Ed O'Brien.",
  fl: ["Which years were gold and which silver not confirmed."], s: ["wkl", "pgkl"], a: { s: "kl", v: "centaur", c: "#c9a24a", ink: "#4a1612" } },
{ id: "klon-silver", f: "kl", n: "Klon Centaur (silver)", m: "Klon (Bill Finnegan)", yr: "Later units, to 2008", y: null, c: "USA", t: 3, p: "klon-gold", r: "later finish",
  lore: "Later Centaurs came in silver, and some describe them as a bit gainier.",
  h: "Later Centaurs were made in silver cases. Some say silver ones have a little more gain, but Bill Finnegan says gold and silver units are the same inside.",
  fl: ["Years of the silver run not confirmed."], s: ["pgkl","wkl","g81","g104"], a: { s: "kl", v: "centaur", c: "#bfc3c7", ink: "#2b2b2b" } },
{ id: "ktr", f: "kl", n: "Klon KTR", m: "Klon", yr: "2012 on", y: 2012, c: "USA", t: 1, p: "klon-silver", r: "redesign",
  lore: "Printed on the case: \u201cKindly remember: the ridiculous hype that offends so many is not of my making.\u201d",
  h: "Finnegan started the redesign in 2008, and a small first batch of KTRs shipped in October 2012, with wider sales from 2014 at a list price of $269. Production was handed to contract manufacturers. Its only new feature is a switch for buffered or true bypass, designed by Paul Cochrane. J. Rockett worked with Finnegan on early versions, according to MusicRadar.",
  v: ["Three controls: Gain, Treble and Output", "Switch for buffered or true bypass"],
  fl: ["Whether the KTR is still being made is not confirmed; dealer sales seem to have ended.","Case colour taken from earlier notes, not a cited source."], s: ["wkl","mrarc","g77","g78","g79","g80","g81","g82","g83","g84"], a: { s: "kl", v: "ktr", c: "#c0232f" } },
{ id: "soulfood", f: "kl", n: "Electro-Harmonix Soul Food", m: "Electro-Harmonix", yr: "2013–present", y: 2013, c: "USA", t: 0, p: "klon-gold", r: "klone",
  lore: "Electro-Harmonix's small, cheap answer to the Centaur, in a cream box with a red script logo.",
  h: "Electro-Harmonix announced the Soul Food in December 2013 as a transparent overdrive and an affordable alternative to the Klon Centaur, at a US list price of $83.74. Its three controls mirror the Centaur's, it uses the same TL072 op-amp, and EHX boosted its internal power rails for more headroom. Premier Guitar's 2014 review set it beside a real Centaur and found it a little brighter with a very similar gain range. The reviewer noted the gain knob is dual-ganged, so turning it up works almost like a blend of clean and driven signal.",
  v: ["Three knobs: Volume, Drive and Treble", "Internal switch for buffered or true bypass", "Runs on a 9V battery or the 9.6V adapter it ships with", "Compact die-cast box, about 4.5 by 2.75 inches", "A Bass Soul Food version followed"],
  tip: "Cheap and plentiful used. The bypass mode is set by a switch inside, so check which way it is set.",
  fl: [], s: ["ehxsf","pgsfn","pgsfr","wkl","pgkl","g85","g86","g87"],
  a: { s: "kl", v: "sf", c: "#b6b9bd" } },
{ id: "archer", f: "kl", n: "J. Rockett Archer", m: "J. Rockett Audio Designs", yr: "2014 on", y: 2014, c: "USA", t: 0, p: "klon-gold", r: "klone",
  lore: "J. Rockett helped Finnegan with early KTRs, then made its own Centaur-style pedal.",
  h: "J. Rockett Audio Designs worked with Bill Finnegan on early versions of the KTR. Since Finnegan no longer built Centaurs, the Archer became Rockett's own take, with the same Output, Treble and Gain controls running from clean boost to mid-gain overdrive. MusicRadar reviewed it in April 2015 at $179. Premier Guitar later compared it head to head with a gold Centaur.",
  v: ["Three controls: Output, Treble and Gain", "Solid steel box, a little smaller than a Boss compact pedal", "All jacks on the front edge", "Battery reached by removing four screws on the front edge", "Brushed steel case with oxblood knobs", "Later versions include the Archer Ikon and Archer Select"],
  tip: "Several Archer versions exist. Check which one you are looking at before comparing prices.",
  fl: [], s: ["mrarc","pgkl","g88","g89","tharc"], a: { s: "kl", v: "archer", c: "#c3c6ca", ink: "#151515" } },
{ id: "tumnus", f: "kl", n: "Wampler Tumnus", m: "Wampler", yr: "2015 on", y: 2015, c: "USA", t: 0, p: "klon-gold", r: "klone",
  lore: "A Centaur voicing squeezed into a micro box with a worn gold finish.",
  h: "Wampler's Tumnus puts the famous Centaur-style overdrive and boost voicing into a micro pedal, built in the USA. Guitar World gave it a Platinum Award in November 2016 at a street price of $179.97. It is buffered rather than true bypass and runs only on a 9V supply, with no room for a battery. A larger Tumnus Deluxe came later. It first went on sale in October 2015.",
  v: ["Three controls: Volume, Gain and Treble", "Micro box, about 1.5 by 3.5 inches", "Buffered bypass", "9V supply only, 20 mA", "Worn gold finish"],
  tip: "No battery inside, so plan for a power supply.",
  fl: [], s: ["gwtum","gctum","wkl","pgkl","g90","g91","g92","thtum"], a: { s: "kl", v: "tumnus", c: "#c69e52", ink: "#2a1c0c" } },
{ id: "conspiracy", f: "kl", n: "Way Huge Conspiracy Theory", m: "Way Huge (Dunlop)", yr: "2019", y: 2019, c: "USA", t: 0, p: "klon-gold", r: "klone",
  lore: "Announced as the work of a \u201cshadowy organization\u201d, a joke about the Klon legend.",
  h: "Way Huge announced the Conspiracy Theory Professional Overdrive on May 1, 2019, at an MSRP of $185.70. Its launch copy played on secret societies and alien technology. Underneath it is a simple three-knob Centaur-style overdrive, in Way Huge's small Smalls box (WM20).",
  v: ["Three controls: Output, Treble and Gain", "Runs on a 9V battery or adapter", "Smalls-size case; a mini version followed"],
  fl: ["Country of manufacture not confirmed.","Sources call the case gold, yellow or copper; the exact shade is not confirmed."], s: ["pgct","dlct","wkl","pgkl","g101","g79","g102","g103","thct"], a: { s: "kl", v: "ct", c: "#d8922f" } },
{ id: "horseman", f: "kl", n: "NUX Horseman", m: "NUX", yr: "2019", y: 2019, c: "China", t: 0, p: "klon-gold", r: "klone",
  lore: "Two klones in one mini pedal: hold the switch to swap between gold and silver.",
  h: "NUX launched the Horseman in August 2019 at $69. Gold mode aims at the original gold Centaur. Silver mode runs the circuit at 18V through a built-in converter for more gain, headroom and harmonics, after the slightly gainier silver units. Holding the footswitch for two seconds swaps modes.",
  v: ["Three controls: Gain, Treble and Output", "Gold and Silver modes, swapped by holding the footswitch", "18V inside in Silver mode", "True or buffered bypass, chosen at power-up", "Two Schottky diodes for clipping"],
  fl: [], s: ["mrhor","zzhor","pgkl","g93","thhor"], a: { s: "kl", v: "horse", c: "#b3863f", ink: "#1e1408" } },
{ id: "zentara", f: "kl", n: "Behringer Zentara", m: "Behringer", yr: "2024 on", y: 2024, c: "", t: 0, p: "klon-gold", r: "klone",
  lore: "Launched as the Centaur Overdrive, renamed after Finnegan sued, now sold as the Zentara.",
  h: "Behringer launched its $69 Centaur Overdrive in November 2024 in the Centaur's gold colours with a centaur figure. Bill Finnegan sued in mid-2025, calling it a blatant counterfeit. Behringer renamed it, first the Centara and then the Zentara, with new artwork and a Behringer logo, and the case was dismissed in autumn 2025. In October 2026 a Zentara Mini joined it, and both came in gold or silver at about $75.90.",
  v: ["Centaur Overdrive (2024), pulled during the lawsuit", "Centara Overdrive, with new artwork", "Zentara and Zentara Mini (2026), each in gold or silver"],
  tip: "Original Centaur-named units were sold on at inflated prices during the lawsuit. The circuit is the same in every version.",
  fl: ["Sources differ on whether the suit was filed in May or June 2025."], s: ["gwbeh","gwzen","wkl","g94","g95","g96","g97","thzen"], a: { s: "kl", v: "zen", c: "#c9a24e", ink: "#3a1c10" } },
{ id: "badmonkey", f: "kl", n: "DigiTech Bad Monkey", m: "DigiTech", yr: "2004 to 2016", y: 2004, c: "", t: 1, p: "klon-gold", r: "sound-alike",
  lore: "A cheap green Tube Screamer-style pedal that matched a Centaur in a 2023 blind test.",
  h: "DigiTech released the Bad Monkey in 2004 as an inexpensive Tube Screamer-style overdrive and later discontinued it. In early 2023 Josh Scott of JHS compared it blind with a Centaur and found them nearly identical. Used prices jumped from around $50 to $650 and beyond, with some listings far higher. In 2025 it returned as the Badder Monkey, which keeps the original circuit and adds two more.",
  v: ["Four knobs: Level, Gain, Low and High", "Amp Out plus a Mixer Out with cabinet emulation", "About 18 hours on a 9V battery", "Green case"],
  tip: "Prices are still shaped by the 2023 hype. The Badder Monkey reissue includes the original sound.",
  fl: ["It sits in this family because of the 2023 comparison, not its circuit."], s: ["yhbm","zzbm","wkl","g98","g99","g100"], a: { s: "kl", v: "bm", c: "#52b02c" } }
]
};

/* ---------- Season 2: Wah and Delay (added 2026-12-14) ----------
   Same fields as above. Families carry season: 2; Season 1 families have no season field.
   Facts written in our own words from the sources listed below, checked 2026-12-14.
   Anything not found in those sources is listed in fl. */
(function () {
const P = window.PP;
P.season = "Season 2";
for (const f of P.families) if (!f.season) f.season = 1;
Object.assign(P.sources, {
  wwah: ["Wikipedia: Wah-wah pedal", "https://en.wikipedia.org/wiki/Wah-wah_pedal"],
  gwwah: ["Guitar World: the history and evolution of the wah pedal", "https://www.guitarworld.com/features/wah-pedal-history-evolution"],
  vgcb: ["Vintage Guitar: Cry Baby", "https://vintageguitar.com/18699/cry-baby"],
  vsclyde: ["Vox Showroom: Clyde McCoy wah", "https://voxshowroom.com/us/misc/clyde.html"],
  vshw: ["Vox Showroom: V846-HW", "https://www.voxshowroom.com/us/misc/v846hw.html"],
  dlcb: ["Dunlop: the evolution of the Cry Baby wah at Dunlop", "https://lifestyle.jimdunlop.com/the-evolution-of-the-cry-baby-wah-at-dunlop/"],
  wdcb: ["Wikipedia: Dunlop Cry Baby", "https://en.wikipedia.org/wiki/Dunlop_Cry_Baby"],
  morley: ["Morley: history of Morley pedals", "https://morleyproducts.com/?p=3014"],
  vg25: ["Vintage Guitar: 25 most valuable effects (2011 price guide values)", "https://vintageguitar.com/24456/25-most-valuable-effects"],
  zzsw95: ["zZounds: Dunlop SW95 Cry Baby Slash Wah product page", "https://www.zzounds.com/item--DNPSW95"],
  wecho: ["Wikipedia: Echoplex", "https://en.wikipedia.org/wiki/Echoplex"],
  wre: ["Wikipedia: Roland RE-201", "https://en.wikipedia.org/wiki/Roland_RE-201"],
  wbin: ["Wikipedia: Binson Echorec", "https://en.wikipedia.org/wiki/Binson_Echorec"],
  wcat: ["Wikipedia: Watkins Copicat", "https://en.wikipedia.org/wiki/Watkins_Copicat"],
  bossdl: ["BOSS: Echoes in time, the history of BOSS delay pedals", "https://articles.boss.info/echoes-in-time-the-history-of-boss-delay-pedals/"],
  gwdm2: ["Guitar World: classic gear, Boss DM-2", "https://www.guitarworld.com/features/classic-gear-boss-dm-2"],
  rvmm: ["Reverb: the evolution of the Memory Man", "https://reverb.com/news/thanks-for-the-memories-man-evolution-of-the-legendary-analog-delay"],
  crmm: ["Crave Guitars: 1977 Electro-Harmonix Deluxe Memory Man", "https://craveguitars.co.uk/home/features/effects/feature-1977-electro-harmonix-deluxe-memory-man"],
  gwcc: ["Guitar World: MXR Carbon Copy Deluxe review", "https://www.guitarworld.com/mxr-carbon-copy-analog-delay"]
});
P.families.push(
  { id: "wah", n: "Wah", place: "California, 1967", c: "#9b6bd6", season: 2,
    blurb: "A trumpet mute for the guitar, found by accident in an amp redesign and sold first to horn players.",
    story: "In late 1966 Brad Plunkett, a junior engineer at Thomas Organ, the American distributor of Vox, was reworking the Vox Super Beatle amp. He swapped a costly switch for a potentiometer, heard the sweep, and put the circuit inside an organ volume pedal. The company first aimed it at wind players and licensed the name of trumpeter Clyde McCoy, whose muted 'Sugar Blues' was the sound it copied. Clapton and Hendrix showed what it did for guitar within months, so it became the V846 at Vox and the Cry Baby in America. Production moved to Italy, where Jen built it from 1969. When Thomas Organ folded, Dunlop bought the original tooling in 1982 and has made the Cry Baby ever since. Morley took a different route in the 1970s, with an electro-optical wah that has no potentiometer to wear out.",
    root: "wah-clyde-pic" },
  { id: "dly", n: "Delay", place: "Chicago, 1959", c: "#3fb5c4", season: 2,
    blurb: "From tape loops and spinning drums to bucket-brigade chips and digital memory: how guitarists learned to repeat themselves.",
    story: "Mike Battle designed the first Echoplex in 1959, a tube tape echo whose moving playback head set the delay time. Britain had the Watkins Copicat and Italy the Binson Echorec, which recorded onto a spinning magnetic drum instead of tape. Roland's 1974 Space Echo let a loop of tape spool freely in a chamber, which cut wear and wobble. In the late 1970s bucket-brigade chips passed the signal down a chain of capacitors, losing a little treble at each step, and tape's warmth fit into a stompbox: Electro-Harmonix's Memory Man, then Boss's DM-2 in 1981. In 1983 Boss's DD-2 became the first digital delay in a stompbox. Most modern delays still copy one of these machines.",
    root: "dly-echoplex" }
);
P.pedals.push(
  /* ---------- Wah ---------- */
  { id: "wah-clyde-pic", f: "wah", n: "Vox Clyde McCoy Wah-Wah (picture)", m: "Vox (Thomas Organ)", yr: "1967", y: 1967, c: "USA and Italy", t: 4, p: null, r: "",
    lore: "The very first wah sold, with a drawing of the trumpeter Clyde McCoy on its base plate.",
    h: "Brad Plunkett built the first wah at Thomas Organ in late 1966, and it went on sale in early 1967. Thomas expected horn players to buy it, so it carried the name and likeness of Clyde McCoy, who was paid $500 for the endorsement. A small number were built in California before production moved to Italy, first at EME and then at Jen.",
    v: ["Line drawing of McCoy on the base plate", "Chrome-plated rocker on Thomas units", "Round brown 'halo' inductor"],
    tip: "Check the base plate for the drawing, and look for the halo inductor and period potentiometers inside. In the 2011 Vintage Guitar price guide a 1966 to 1967 Clyde McCoy was worth $700 to $1,100.",
    u: "Eric Clapton and Jimi Hendrix made the wah famous in 1967.",
    fl: ["Which picture units were built in the US and which in Italy is not confirmed.", "People's names are kept off the drawing; it shows the model instead."], s: ["wwah", "vsclyde", "gwwah", "vg25"], a: { s: "wh", v: "cm", c: "#6b6e72", name: "Wah-Wah" } },
  { id: "wah-clyde-script", f: "wah", n: "Vox Clyde McCoy Wah-Wah (script)", m: "Vox (Thomas Organ)", yr: "1967 to 1968", y: 1967, c: "Italy", t: 3, p: "wah-clyde-pic", r: "later version",
    lore: "The drawing gave way to McCoy's name in bold cursive, shortly before his name was dropped altogether.",
    h: "On later units the drawing on the base plate was replaced by 'Clyde McCoy' in script. Thomas soon dropped McCoy's name once guitarists, not horn players, turned out to be the buyers, so few pedals carry it.",
    tip: "The base plate script is the tell. Few were made, which is why they sell well above later Vox wahs.",
    fl: ["People's names are kept off the drawing; it shows the model instead."], s: ["vsclyde","vgcb","g105","g106","g107","g108"], a: { s: "wh", v: "cm", c: "#6b6e72", name: "Wah-Wah" } },
  { id: "wah-to-cb", f: "wah", n: "Thomas Organ Cry Baby (US-made)", m: "Thomas Organ", yr: "1967", y: 1967, c: "USA", t: 3, p: "wah-clyde-pic", r: "American name",
    lore: "A Thomas staffer thought the sweep sounded like a crying baby, and the name stuck.",
    h: "Thomas Organ sold the pedal in America as the Cry Baby, alongside the Vox models. A relatively small number of wahs were built in Sepulveda, California in early 1967 before production went to Italy. Thomas never trademarked the Cry Baby name, so copies followed.",
    tip: "US-built Thomas units from 1967 are the scarce ones; most Cry Babys of the era were made in Italy.",
    fl: ["How to tell US-built Cry Babys from Italian ones not confirmed in these sources."], s: ["wwah", "vgcb", "vsclyde"], a: { s: "wh", v: "cbc", c: "#2a2a2d" } },
  { id: "wah-v846", f: "wah", n: "Vox V846 Wah-Wah", m: "Vox (built by Jen)", yr: "1967 to late 1970s", y: 1967, c: "Italy", t: 2, p: "wah-clyde-pic", r: "renamed",
    lore: "Once Clapton and Hendrix had it, Vox renamed the pedal and sold it to guitarists.",
    h: "After the wah caught on with guitarists, Vox renamed it the V846. It stayed in the Thomas price list until at least February 1970. The Italian factories, first EME and then Jen in Pescara, built it, and the inductor changed over the years from the halo to film-canister, Fasel, TDK and 'stack of dimes' types. Vox made the change in April 1967.",
    tip: "Early halo-inductor units are often called the best-sounding.",
    fl: ["End of production not confirmed."], s: ["gwwah","vsclyde","vgcb","g108","g105"], a: { s: "wh", v: "vx", c: "#6b6e72", sub: "V846" } },
  { id: "wah-jen-cb", f: "wah", n: "Jen Cry Baby", m: "Jen Elettronica", yr: "1969 to 1978", y: 1969, c: "Italy", t: 2, p: "wah-to-cb", r: "Italian build",
    lore: "When Eko would not keep building the pedal, Thomas's Italian foreman helped start a company to do it.",
    h: "Production moved from California to Eko in Italy. When Eko declined to continue, Joe Benaron of Thomas and foreman Ennio Uncini founded Jen to make the pedal, and Jen began building Cry Babys in 1969. Jen also built rebranded wahs for other makers and sold its own. Jen kept building wahs until it closed in 1978.",
    tip: "Italian-made wahs of this era are among the more collectible.",
    fl: [], s: ["vgcb","gwwah","wwah","g109","g110"], a: { s: "wh", v: "cbc", c: "#2f2f33" } },
  { id: "wah-gcb95", f: "wah", n: "Dunlop GCB-95 Cry Baby", m: "Dunlop", yr: "1982 on", y: 1982, c: "USA", t: 0, p: "wah-jen-cb", r: "revived by a new maker",
    lore: "Dunlop bought the original tooling and machinery, and the Cry Baby has been a Dunlop ever since.",
    h: "Thomas Organ went under in 1982, and Dunlop bought the tooling and machinery that Thomas and Jen had used. The GCB-95 was Dunlop's first Cry Baby, with a higher frequency range for a more aggressive sound. It may be the best-selling effects pedal ever made.",
    v: ["Black inductor until about 2003", "Red Fasel inductor from 2003"], u: "Too many to list; Dunlop has made signature versions for Hendrix, Slash, Zakk Wylde, Kirk Hammett and others.",
    fl: [], s: ["dlcb", "vgcb", "wdcb", "thgcb95"], a: { s: "wh", v: "cb", c: "#151515", sub: "GCB-95" } },
  { id: "wah-535q", f: "wah", n: "Dunlop 535Q Multi-Wah", m: "Dunlop", yr: "1994 on", y: 1994, c: "USA", t: 0, p: "wah-gcb95", r: "expanded version",
    lore: "Six frequency ranges, a Q knob and a boost: the Cry Baby with every option.",
    h: "The 535Q added a six-way range selector, a variable Q knob, and a volume knob that sets a switchable boost of up to 18dB. Dunlop calls it the flagship Cry Baby.",
    fl: ["The order of the three side knobs from toe to heel is not confirmed."], s: ["dlcb","g111","g112","g113","g114"], a: { s: "wh", v: "cb", c: "#151515", sub: "535Q", side: ["RANGE SELECTOR", "VOLUME", "Q"] } },
  { id: "wah-105q", f: "wah", n: "Dunlop 105Q Bass Wah", m: "Dunlop", yr: "1999 on", y: 1999, c: "USA", t: 0, p: "wah-gcb95", r: "bass version",
    lore: "The first wah built for bass, sweeping the mids and highs and leaving the low end alone.",
    h: "The 105Q applies the wah only to the high and mid frequencies so the bass's low end stays intact. Some guitarists use it too. Its two knobs, Variable Q and Volume (which sets the boost), sit on the left side.",
    fl: ["Which of the two side knobs is nearer the toe is not confirmed."], s: ["dlcb","wdcb","g115","g116","g117"], a: { s: "wh", v: "cb", c: "#151515", sub: "105Q Bass", side: ["VARIABLE Q", "VOLUME"] } },
  { id: "wah-95q", f: "wah", n: "Dunlop 95Q Wah", m: "Dunlop", yr: "2000 on", y: 2000, c: "USA", t: 0, p: "wah-gcb95", r: "variant",
    lore: "The GCB-95's circuit with the bass wah's Q and boost controls.",
    h: "The 95Q combines the GCB-95 circuit with the Q and boost controls of the 105Q, with up to 15dB of boost. Its two black knobs, Variable Q and Volume (which sets the boost), sit on the left side, with a red boost switch on the right.",
    fl: ["Which of the two side knobs is nearer the toe is not confirmed."], s: ["dlcb","g118"], a: { s: "wh", v: "cb", c: "#151515", sub: "95Q", side: ["VARIABLE Q", "VOLUME"], boost: true } },
  { id: "wah-gcb95f", f: "wah", n: "Dunlop Cry Baby Classic (GCB95F)", m: "Dunlop", yr: "2003 on", y: 2003, c: "USA", t: 0, p: "wah-gcb95", r: "revision",
    lore: "A lower, softer sweep, a red Fasel inductor and true bypass.",
    h: "The Classic uses the GCB-95 circuit with a lower centre frequency, a softer response, the red Fasel inductor and true bypass.",
    fl: [], s: ["dlcb"], a: { s: "wh", v: "cb", c: "#151515", sub: "Classic" } },
  { id: "wah-zw45", f: "wah", n: "Dunlop ZW45 Zakk Wylde Wah", m: "Dunlop", yr: "2005", y: 2005, c: "USA", t: 0, p: "wah-gcb95", r: "signature",
    lore: "Zakk Wylde's signature Cry Baby.",
    h: "One of Dunlop's many signature Cry Babys, released in 2005.",
    fl: ["Circuit details and whether it is still made not confirmed.", "People's names are kept off the drawing; it shows the model instead."], s: ["wdcb", "thzw45"], a: { s: "wh", v: "zw", c: "#3b3d40", sub: "ZW45" } },
  { id: "wah-sw95", f: "wah", n: "Dunlop SW95 Slash Wah", m: "Dunlop", yr: "2007 on", y: 2007, c: "USA", t: 1, p: "wah-gcb95", r: "signature",
    lore: "Slash's first signature Cry Baby, later followed by a second model in 2012.",
    h: "Dunlop released the SW95 Slash signature wah in 2007 and the SC95 Slash model in 2012. The SW95 comes in metallic red and pairs the Cry Baby Classic's wah circuit and Fasel inductor with a high-gain distortion switched from the side, with lights for each. It runs on two 9V batteries or an 18V supply. Dunlop still makes it.",
    fl: ["People's names are kept off the drawing; it shows the model instead."], s: ["wdcb","zzsw95","g119", "thsw95"], a: { s: "wh", v: "sw", c: "#8e1f22", kc: "#d4d6da", sub: "SW95" } },
  { id: "wah-cm95", f: "wah", n: "Dunlop CM95 Clyde McCoy Cry Baby", m: "Dunlop", yr: "2014 on", y: 2014, c: "USA", t: 0, p: "wah-clyde-pic", r: "reissue",
    lore: "Dunlop's recreation of the very first wah, with a new halo-style inductor.",
    h: "The CM95 recreates the original Clyde McCoy wah with a redesigned halo-style inductor (the HI-01), true bypass and a power jack.",
    fl: [], s: ["dlcb", "thcm95"], a: { s: "wh", v: "cb", c: "#1c1c1e", sub: "CM95" } },
  { id: "wah-cbm95", f: "wah", n: "Dunlop Cry Baby Mini (CBM95)", m: "Dunlop", yr: "2015 on", y: 2015, c: "USA", t: 0, p: "wah-gcb95", r: "mini version",
    lore: "Half the size of a full Cry Baby, with three voicings set inside.",
    h: "The Mini is half the size of the standard pedal, with internal High, Mid and Low range settings and the red Fasel inductor.",
    fl: [], s: ["dlcb", "thcbm95"], a: { s: "wh", v: "cb", c: "#151515", small: true, sub: "Mini" } },
  { id: "wah-v846hw", f: "wah", n: "Vox V846-HW Hand Wired", m: "Vox", yr: "2011 on", y: 2011, c: "China", t: 0, p: "wah-v846", r: "reissue",
    lore: "Vox's hand-wired recreation of its 1967 wah, halo-style inductor included.",
    h: "Introduced in 2011, the V846-HW recreates the hand-wired 1967 JMI Vox wah, wired by hand on a terminal strip with a vintage-style halo inductor.",
    fl: [], s: ["vshw", "thv846hw"], a: { s: "wh", v: "vx", c: "#6b6e72", sub: "V846-HW" } },
  { id: "wah-morley-pw", f: "wah", n: "Morley Power Wah", m: "Morley (Tel-Ray)", yr: "1970s", y: 1974, c: "USA", t: 1, p: "wah-clyde-pic", r: "rival design",
    lore: "No potentiometer to wear out: a lamp and a light sensor do the sweeping.",
    h: "Brothers Ray and Marv Lubow ran Tel-Ray Electronics in Los Angeles; the Morley name was a joke at the expense of Leslie. Ray designed an electro-optical wah to solve the scratchy, failing potentiometers of ordinary wahs, and Morley's first electro-optical wahs and volumes came in 1974. A 1970s Power Wah Fuzz version was used by Cliff Burton of Metallica.",
    v: ["Large chrome 1970s housings", "Lamps replaced by LEDs in a 1992 redesign"], u: "Cliff Burton (Power Wah Fuzz).",
    fl: ["Exact year of the first Power Wah not confirmed; 1974 is Morley's year for its first electro-optical wahs."], s: ["morley"], a: { s: "wh", v: "pw", c: "#c9ccd1", name: "Power Wah" } },
  { id: "wah-badhorsie", f: "wah", n: "Morley Bad Horsie (Steve Vai)", m: "Morley", yr: "1996 on", y: 1996, c: "USA", t: 0, p: "wah-morley-pw", r: "signature",
    lore: "A switchless optical wah for Steve Vai that turned into one of Morley's best sellers.",
    h: "The Bad Horsie came from a pitch to Steve Vai at NAMM and took almost two years to develop. It was released in 1996 and became one of Morley's best-selling pedals.",
    u: "Steve Vai.", fl: [], s: ["morley"], a: { s: "wh", v: "bh", c: "#3a3c40", name: "Bad Horsie" } },

  /* ---------- Delay ---------- */
  { id: "dly-echoplex", f: "dly", n: "Maestro Echoplex (tube)", m: "Market Electronics, sold by Maestro", yr: "1959 to 1960s", y: 1959, c: "USA", t: 4, p: null, r: "",
    lore: "Mike Battle's tape echo, with a playback head you slid along the tape to set the delay.",
    h: "Mike Battle designed the first Echoplex in 1959, and he said the first 500 went to Chicago Musical Instruments. Market Electronics bought the patent in 1962 and built the units, with Maestro distributing them. The early EP-1 and EP-2 tube models are known for a warm, round, thick echo. In the 2011 Vintage Guitar price guide a 1960s tube Echoplex was worth $900 to $1,100.",
    v: ["EP-1", "EP-2"], u: "Chet Atkins, Jimmy Page, Brian May, Eddie Van Halen, Duane Allman and Neil Young used Echoplexes.",
    fl: ["Exact years of the EP-1 and EP-2 not confirmed.", "The drawing follows photos of a real EP-2; the EP-1 looked similar."], s: ["wecho", "vg25"], a: { s: "ep2", c: "#2a1d15", k: 2 } },
  { id: "dly-copicat", f: "dly", n: "Watkins Copicat (valve)", m: "Watkins Electric Music (WEM)", yr: "Around 1958 to 1960s", y: 1958, c: "UK", t: 3, p: "dly-echoplex", r: "British rival",
    lore: "The first one went to Johnny Kidd, and you can hear it on 'Shakin' All Over'.",
    h: "Charlie Watkins of the London shop Watkins Electric Music conceived the Copicat with engineer Bill Purkis: a valve tape echo with three replay heads, a selector switch and a feedback loop. The first production run of 100 sold out on the first day. The Mk2 followed in 1961.",
    v: ["Mk2 (1961, turquoise; 1964, black and cream)", "WEM Custom Copicat (1966)"], u: "Johnny Kidd and the Pirates.",
    tip: "In the 2011 Vintage Guitar price guide a 1960s valve Copicat was worth $800 to $1,000.",
    fl: ["Sources disagree on 1958 or 1960 for the first model.", "The drawing follows photos of a real unit; colours changed between models."], s: ["wcat", "vg25"], a: { s: "copicat", c: "#171717", k: 6 } },
  { id: "dly-echorec", f: "dly", n: "Binson Echorec", m: "Binson", yr: "1960s", y: 1960, c: "Italy", t: 3, p: "dly-echoplex", r: "Italian rival",
    lore: "No tape at all: it recorded onto a spinning magnetic drum.",
    h: "Italy's Binson recorded the signal onto a magnetic drum rather than a tape loop, which set the Echorec apart from almost every other echo of its time. Hank Marvin of the Shadows used Binsons through the 1960s, and Pink Floyd used them on 'Interstellar Overdrive', 'Echoes' and 'Time'. A Pink Floyd Echorec Baby went on show at the V&A in 2017.",
    tip: "In the 2011 Vintage Guitar price guide a 1960s tube Echorec was worth $900 to $1,100.",
    u: "Hank Marvin, the Beatles, Syd Barrett, David Gilmour and Richard Wright.",
    fl: ["First year and the list of models not confirmed.", "The drawing follows a photo of a real unit."], s: ["wbin", "vg25"], a: { s: "echorec", c: "#b08b45", k: 6, kc: "#d8d1bd" } },
  { id: "dly-ep3", f: "dly", n: "Maestro Echoplex EP-3", m: "Market Electronics, sold by Maestro", yr: "1970 to 1991", y: 1970, c: "USA", t: 2, p: "dly-echoplex", r: "solid-state successor",
    lore: "The first solid-state Echoplex, and the longest-lived: it stayed in production until 1991.",
    h: "The EP-3 dropped the tubes, added a sound-on-sound mode and had the longest production run of any Echoplex. Its preamp alone became famous enough that Dunlop now sells a pedal modelled on it.",
    v: ["EP-4 (mid-1970s): input meter, output buffer and tone controls"],
    fl: ["The drawing follows a photo of a real unit."], s: ["wecho"], a: { s: "ep3", c: "#161616", k: 2 } },
  { id: "dly-re201", f: "dly", n: "Roland RE-201 Space Echo", m: "Roland", yr: "1974 to 1990", y: 1974, c: "Japan", t: 3, p: "dly-echoplex", r: "Japanese rival",
    lore: "Three playback heads, spring reverb, and tape that spools freely in a chamber.",
    h: "Roland's RE-201 arrived in 1974. Instead of reels, a loop of tape spools freely in a chamber, which reduced wear, noise and wobble, and spring reverb was built in. One record head and three playback heads give it its rhythmic repeats. It was made until 1990.",
    v: ["RE-101 (no reverb)", "RE-301 Chorus Echo (1977)"], u: "Lee 'Scratch' Perry, Bob Marley, Brian Setzer, Radiohead and Portishead.",
    tip: "In the 2011 Vintage Guitar price guide 1970s Space Echos were worth $500 to $1,100.",
    fl: ["The drawing follows a photo of a real unit."], s: ["wre", "vg25"], a: { s: "re201", c: "#1b1b1c", k: 10 } },
  { id: "dly-dm1", f: "dly", n: "Boss DM-1 Delay Machine", m: "Boss", yr: "1978 to 1979", y: 1978, c: "Japan", t: 2, p: "dly-re201", r: "Roland's chip-based answer",
    lore: "Boss's first delay, an analog unit built for less than two years.",
    h: "The DM-1 was Boss's first delay unit, an analog design with up to 500ms of delay. It was made for less than two years.",
    fl: ["The drawing follows a photo of a real unit."], s: ["bossdl","g120","g121"], a: { s: "dm1", c: "#1b1b1c", k: 3 } },
  { id: "dly-dm2", f: "dly", n: "Boss DM-2 Delay", m: "Boss", yr: "1981 to 1984", y: 1981, c: "Japan", t: 2, p: "dly-dm1", r: "compact successor",
    lore: "Warm, dark bucket-brigade repeats in a compact pedal, and it can run away into oscillation like tape.",
    h: "The DM-2 put a bucket-brigade analog delay of up to 300ms into a Boss compact pedal in 1981. Each pass down the chip's chain of capacitors loses a little treble, which gives its repeats their warmth. Players moved to cleaner digital delays and it was discontinued in 1984, after which used prices rose.",
    tip: "Sought after on the used market.", fl: ["The drawing follows a photo of a real unit."], s: ["bossdl", "gwdm2"], a: { s: "bossc", v: "dm2", c: "#df4f73", k: 3 } },
  { id: "dly-dd2", f: "dly", n: "Boss DD-2 Digital Delay", m: "Boss", yr: "1983 to 1986", y: 1983, c: "Japan", t: 1, p: "dly-dm2", r: "digital successor",
    lore: "The first digital delay in a stompbox, and Boss's first digital pedal of any kind.",
    h: "The DD-2 brought digital delay to a stompbox for the first time in 1983, with up to 800ms of delay. Its core came from Roland's SDE-3000 rack delay.",
    fl: ["The drawing follows a photo of a real unit."], s: ["bossdl","g122","g123"], a: { s: "bossc", v: "dd2", c: "#ebeceb", k: 4 } },
  { id: "dly-dm3", f: "dly", n: "Boss DM-3 Delay", m: "Boss", yr: "1984 to 1988", y: 1984, c: "Japan", t: 1, p: "dly-dm2", r: "successor",
    lore: "Cleaner repeats than the DM-2, and Boss's last all-analog delay until 2014.",
    h: "The DM-3 had cleaner repeats than the DM-2 and two amp outputs. It was discontinued in 1988, the last all-analog Boss delay until the DM-2W.",
    fl: ["The drawing follows a photo of a real unit."], s: ["bossdl"], a: { s: "bossc", v: "dm3", c: "#a7232f", k: 3 } },
  { id: "dly-dd3", f: "dly", n: "Boss DD-3 Digital Delay", m: "Boss", yr: "1986 to about 2019", y: 1986, c: "Japan, later Taiwan", t: 0, p: "dly-dd2", r: "lower-cost replacement",
    lore: "Essentially the DD-2's sound at a lower price, and one of the longest-running Boss pedals.",
    h: "The DD-3 replaced the DD-2 in 1986 at a lower cost with essentially the same sound. In 2019 Boss added tap tempo as the DD-3T. Boss now lists the plain DD-3 as discontinued.",
    fl: ["Boss gives no end year; 2019 is when the DD-3T replaced it.", "The drawing follows a photo of a real unit."], s: ["bossdl","g124","g123","g125","g126","g127"], a: { s: "bossc", v: "dd3", c: "#ebeceb", k: 4 } },
  { id: "dly-dm2w", f: "dly", n: "Boss DM-2W Waza Craft", m: "Boss", yr: "2014 on", y: 2014, c: "Japan", t: 0, p: "dly-dm2", r: "reissue",
    lore: "The DM-2 back in production, with a custom mode that stretches it to 800ms.",
    h: "The Waza Craft DM-2W's standard mode recreates the DM-2 at 20 to 300ms, and its custom mode extends the delay to 800ms. It has lower noise and an expression input.",
    fl: ["The drawing follows a photo of a real unit."], s: ["bossdl","gwdm2","g128","g129","g130"], a: { s: "bossc", v: "dm2w", c: "#8e2047", k: 3 } },
  { id: "dly-re20", f: "dly", n: "Boss RE-20 Space Echo", m: "Boss", yr: "2007", y: 2007, c: "Japan", t: 1, p: "dly-re201", r: "digital recreation",
    lore: "The Space Echo modelled in a twin pedal, tape wobble included.",
    h: "Boss recreated the RE-201 digitally in the twin-pedal RE-20 in 2007. The RE-202 and the compact RE-2 replaced it in 2022. It has eight knobs, including treble, bass, repeat rate, intensity, reverb and a mode selector.",
    fl: ["Discontinuation year not confirmed.", "The drawing follows a photo of a real unit."], s: ["bossdl","wre","g134","g135"], a: { s: "re20", c: "#1f1f21", k: 8, kc: "#141414" } },
  { id: "dly-re2", f: "dly", n: "Boss RE-2 Space Echo", m: "Boss", yr: "2022 on", y: 2022, c: "Japan", t: 0, p: "dly-re201", r: "compact recreation",
    lore: "The Space Echo in a standard Boss compact pedal.",
    h: "The RE-2 is a compact version of the RE-202, Boss's detailed recreation of the RE-201.",
    fl: ["The drawing follows a photo of a real unit."], s: ["bossdl","wre","g131","g132","g133"], a: { s: "bossc", v: "re2", c: "#1c1c1d", k: 4 } },
  { id: "dly-mm", f: "dly", n: "Electro-Harmonix Memory Man", m: "Electro-Harmonix", yr: "1976", y: 1976, c: "USA", t: 2, p: "dly-echoplex", r: "pedal-sized answer",
    lore: "Tape echo's job, done by a chip in a pedal: three knobs, a boost switch and just over 300ms.",
    h: "The first Memory Man used a solid-state bucket-brigade delay to replace bulky, high-maintenance tape units. It had Blend, Feedback and Delay knobs, a boost switch, separate direct and echo outputs, and just over 300ms of delay.",
    fl: ["The drawing follows a photo of an early unit; knob order Blend, Feedback, Delay from top to bottom."], s: ["rvmm","crmm","g136","g137","g138"], a: { s: "mmo", c: "#c6cac3", k: 3 } },
  { id: "dly-dmm", f: "dly", n: "Electro-Harmonix Deluxe Memory Man (vintage)", m: "Electro-Harmonix", yr: "1970s", y: 1977, c: "USA", t: 3, p: "dly-mm", r: "expanded version",
    lore: "The steel box with the black panel and red lettering, whose chorus and vibrato defined the early U2 sound.",
    h: "The Deluxe added a level knob, red-and-blue graphics and a squelch switch, and stretched the delay to about 400ms. The later five-knob Echo/Chorus/Vibrato version is the best-loved Memory Man and one of the most sought-after pedals ever made. Players credit its sound to the Panasonic MN3005 bucket-brigade chips of the period.",
    u: "The Edge (U2) on the band's early records, and Ed O'Brien (Radiohead).",
    fl: ["Release year not confirmed; one documented unit was made in New York in 1977.", "The drawing follows a photo of a real five-knob unit."], s: ["rvmm", "crmm"], a: { s: "dmm", c: "#cfcdc6", k: 5, kc: "#1a1a1a" } },
  { id: "dly-dmm1100", f: "dly", n: "Electro-Harmonix Deluxe Memory Man 1100-TT", m: "Electro-Harmonix", yr: "2011 to 2025", y: 2011, c: "USA", t: 1, p: "dly-dmm", r: "tap tempo version",
    lore: "Over a second of analog delay, built on new old stock Panasonic chips.",
    h: "The Tap Tempo 1100 added tap tempo, more than a second of analog delay using new old stock Panasonic bucket-brigade chips, an effects loop and expression control, and ran on 9V instead of 24V. It is discontinued, and the shorter 550-TT replaced it.",
    fl: ["The drawing and knob order follow the maker's product photo."], s: ["rvmm","g139"], a: { s: "dmmtt", c: "#e4e5e1", k: 6, kc: "#111" } },
  { id: "dly-cc", f: "dly", n: "MXR Carbon Copy", m: "MXR (Dunlop)", yr: "2008 on", y: 2008, c: "USA", t: 0, p: "dly-dm2", r: "cousin",
    lore: "Dark, warm bucket-brigade repeats at an easy price, and a best-seller for it.",
    h: "The Carbon Copy is an all-analog bucket-brigade delay with up to 600ms and modulation set by internal trimmers. Guitar World has called it the best-selling delay pedal on the market. The Carbon Copy Deluxe doubled the delay time and put the modulation controls on top.",
    fl: ["The drawing follows a photo of a real unit."], s: ["gwcc","g140","g141"], a: { s: "cc", c: "#1f4a35", k: 3 } }
);
})();

/* Reverb search wording where the pedal's name alone searches poorly (used by the "Search Reverb" link). */
(function () {
  const P = window.PP, by = Object.fromEntries(P.pedals.map(p => [p.id, p]));
  const rq = { "dly-echoplex": "Maestro Echoplex tube", "dly-ep3": "Maestro Echoplex EP-3" };
  P.pedals.forEach(p => { if (/Keeley/.test(p.n)) rq[p.id] = "Keeley TS9 mod"; });
  Object.entries(rq).forEach(([id, q]) => { if (by[id]) by[id].rq = q; });
})();

/* Sources added 2026-12-15 when filling gaps (see each pedal's s list). Facts written in our own words. */
Object.assign(window.PP.sources, {
  g1: ["Guitar World: Classic gear: Maxon Overdrive and Ibanez Tube Screamer","https://www.guitarworld.com/features/classic-gear-maxon-overdrive-and-ibanez-tube-screamer"],
  g2: ["Premier Guitar: Green Giant, history of the Tube Screamer","https://www.premierguitar.com/gear/green-giant-history-of-the-tube-screamer"],
  g3: ["Analog Man: Tube Screamer history","https://analogman.com/tshist.htm"],
  g4: ["Maxon (maxonfx.com): Guitar Player review, May 2000","https://maxonfx.com/pages/maxon-reissue-series-effects-review-guitar-player-magazine-may-2000"],
  g5: ["Maxon (maxonfx.com): Vintage Guitar review, Nov 2000","https://maxonfx.com/pages/maxon-reissue-series-effects-review-vintage-guitar-magazine-november-2000"],
  g6: ["Maxon (maxonfx.com): 20th Century Guitar review, Oct 2000","https://maxonfx.com/pages/maxon-od808-review-20th-century-guitar-magazine-october-2000"],
  g7: ["Guitar-List: Ibanez ST9 Super Tube Screamer","https://www.guitar-list.com/ibanez/overdrive-and-boost-effects/ibanez-st9-super-tube-screamer"],
  g8: ["Effects Database: Ibanez TS10","https://www.effectsdatabase.com/model/ibanez/10/ts10"],
  g9: ["Guitar World: SRV's amps and effects","https://guitarworld.com/magazine/blues-power-depth-guide-amps-and-effect-pedals-stevie-ray-vaughan-s-arsenal"],
  g10: ["Craig Hopkins: SRV Tube Screamers","https://craighopkins.com/stevie-ray-vaughan/srv-collection/srv-tube-screamers/"],
  g11: ["Ibanez: TS9 product page","https://www.ibanez.com/na/products/detail/ts9_99.html"],
  g12: ["Premier Guitar: Tube Screamer history","https://www.premierguitar.com/gear/tube-screamer-history?page=4"],
  g13: ["Ibanez: TS9DX product page","https://www.ibanez.com/usa/products/detail/ts9dx_99.html"],
  g14: ["Danny Chesnut: Ibanez TS9DX manual (PDF)","https://dannychesnut.com/Music/Ibanez/Manual/m_150285.pdf"],
  g15: ["Ibanez: TS9B product page","https://www.ibanez.com/usa/products/detail/ts9b_99.html"],
  g16: ["Adorama: Ibanez TS9B manual (PDF)","https://www.adorama.com/col/productManuals/IBTS9B.pdf"],
  g17: ["NTS manual (Hoshino Gakki PDF)","http://www.hoshinogakki.co.jp/pdf/ibanez/manual/en/electronics/NTS.pdf"],
  g18: ["zZounds: Ibanez Nu Tubescreamer","https://www.zzounds.com/item--IBATSNUTUBE"],
  g19: ["Long & McQuade: Ibanez Nutube Tubescreamer","https://long-mcquade.com/97709/Guitars/Guitar-Effects/Ibanez/Nutube-Tubescreamer.htm"],
  g20: ["Ikebe Gakki: Ibanez NTS feature","https://www.ikebe-gakki.com/web-ikebe/ibanez-nu-tubescreamer"],
  g21: ["Bonedo: NAMM 2015, Ibanez shows new Tube Screamer Mini","https://www.bonedo.de/artikel/namm-2015-ibanez-zeigt-neuen-tube-screamer-mini"],
  g22: ["MusicRadar: NAMM 2015 best new mini pedals","https://musicradar.com/news/guitars/namm-2015-the-best-new-mini-pedals-amps-and-acoustics-615505"],
  g23: ["MusicRadar: Ibanez Tube Screamer Mini review","https://www.musicradar.com/reviews/guitars/ibanez-tube-screamer-mini-631948"],
  g24: ["Reverb News: EHX reissues the Ram's Head Big Muff Pi","https://reverb.com/news/ehx-reissues-the-rams-head-big-muff-pi"],
  g25: ["Guitar Center Riffs: Electro-Harmonix Big Muff guide and history","https://guitarcenter.com/riffs/buying-guides/amplifiers--effects/electro-harmonix-big-muff-guide-history"],
  g26: ["Vintage King blog: Big Muff Pi","https://vintageking.com/blog/big-muff-pi/"],
  g27: ["Electro-Harmonix: Op Amp Big Muff Pi","https://ehx.com/?p=1647"],
  g28: ["MusicRadar: Electro-Harmonix Op Amp Big Muff review","https://musicradar.com/reviews/electro-harmonix-op-amp-big-muff"],
  g29: ["Smashing Pumpkins Equipment blog: the Op-Amp Big Muff, Version 4","https://smashingpumpkinsequipment.blogspot.com/2010/05/op-amp-big-muff.html"],
  g30: ["MusicRadar: Vick Audio's 1861 fuzz revives the Civil War Big Muff","https://musicradar.com/news/guitars/vick-audios-1861-fuzz-pedal-revives-civil-war-big-muff-644441"],
  g31: ["Premier Guitar: Wren and Cuff Box of War review","https://www.premierguitar.com/articles/Wren_and_Cuff_Box_of_War_Pedal_Review"],
  g32: ["Guitar Player: Electro-Harmonix Big Muff history","https://www.guitarplayer.com/gear/electro-harmonix-big-muff-history"],
  g33: ["Found Sound: Sovtek / Electro Harmonix Civil War Big Muff","https://foundsound.com.au/products/38420"],
  g34: ["Effects Database: Electro-Harmonix XO Little Big Muff Pi","https://www.effectsdatabase.com/model/eh/xo/littlebigmuff"],
  g35: ["MusicRadar: Electro-Harmonix Little Big Muff Pi review","https://www.musicradar.com/reviews/guitars/electro-harmonix-little-big-muff-pi-25591"],
  g36: ["Premier Guitar: Electro-Harmonix releases the Deluxe Big Muff Pi","https://www.premierguitar.com/electro-harmonix-releases-the-deluxe-big-muff-pi"],
  g37: ["Sonicstate: The new EHX Deluxe Big Muff Pi","https://sonicstate.com/news/2014/05/19/the-new-ehx-deluxe-big-muff-pi/"],
  g38: ["Electro-Harmonix: Deluxe Big Muff Pi","https://ehx.com/?p=1585"],
  g39: ["ManualMachine: Electro-Harmonix Deluxe Big Muff Pi instruction manual","https://manualmachine.com/electroharmonix/deluxebigmuffpi/6493553-instruction-manual"],
  g40: ["Guitar Center: Big Muff Pi 2 Dual Op-Amp Fuzz Pedal, Red","https://www.guitarcenter.com/Electro-Harmonix/Big-Muff-Pi-2-Dual-Op-Amp-Fuzz-Pedal-Red-1500000475657.gc"],
  g41: ["Found Sound: Electro Harmonix Big Muff Pi 2","https://foundsound.com.au/products/40736"],
  g42: ["Electro-Harmonix: Big Muff Pi 2 manual (PDF)","https://www.ehx.com/wp-content/uploads/2025/12/EHX_Big_Muff_Pi_2_WEB_manual_V1.pdf"],
  g43: ["EarthQuaker Devices: Hoof","https://www.earthquakerdevices.com/hoof"],
  g44: ["EarthQuaker Devices: Hoof manual (PDF)","https://static1.squarespace.com/static/57cebe2c03596e075fca5f24/t/61685e4db5ec180608e18e29/1634229838115/EQD-EU-Hoof-R4.pdf"],
  g45: ["Reverb News: EHX revives the Green Russian Big Muff","https://reverb.com/news/electro-harmonix-revives-cult-classic-green-russian-big-muff"],
  g46: ["fuzzfaced.net: Dallas Fuzz Face","https://www.fuzzfaced.net/dallas-fuzz-face.html"],
  g47: ["Effects Database: Arbiter Fuzz Face","https://www.effectsdatabase.com/model/arbiter/fuzzface"],
  g48: ["Dunlop: Fuzz Face Distortion","https://www.jimdunlop.com/fuzz-face-distortion/"],
  g49: ["Gigs & Guitars: Dunlop Fuzz Face review","https://www.gigsandguitars.com/dunlop-fuzz-face-review/"],
  g50: ["Dunlop: Jimi Hendrix Fuzz Face Distortion","https://www.jimdunlop.com/jimi-hendrix-fuzz-face-distortion/"],
  g51: ["ManualMachine: Dunlop JHF1 user manual","https://manualmachine.com/dunlop/jhf1/6491017-user-manual"],
  g52: ["Sweetwater: Dunlop JHF1","https://www.sweetwater.com/store/detail/FuzzFaceJH--dunlop-jhf1-jimi-hendrix-fuzz-face-pedal"],
  g53: ["mirosol blog: Dunlop JH-F1 Fuzz Face","https://mirosol.kapsi.fi/2013/10/dunlop-jh-f1-fuzz-face/"],
  g54: ["Dunlop: JHF1 manual","https://www.jimdunlop.com/content/manuals/JHF1.pdf"],
  g55: ["Thomann: JBF3B booklet (Dunlop)","https://images.static-thomann.de/pics/atg/atgdata/document/specs/309744_jbf3b_booklet_web.pdf"],
  g56: ["Effects Database: JB-F3B","https://www.effectsdatabase.com/model/dunlop/jbf3/b"],
  g57: ["Effects Database: JB-F3","https://www.effectsdatabase.com/model/dunlop/jbf3"],
  g58: ["Effects Database: EJ-F1","https://www.effectsdatabase.com/model/dunlop/fuzzface/ericjohnson"],
  g59: ["Dunlop: Silicon Fuzz Face Mini","https://www.jimdunlop.com/silicon-fuzz-face-mini-distortion/"],
  g60: ["Premier Guitar: Dunlop unveils Talk Box and Fuzz Face Mini models","https://www.premierguitar.com/articles/Dunlop_Unveils_Talk_Box_and_Fuzz_Face_Mini_Models"],
  g61: ["MusicRadar: NAMM 2013 Dunlop launches Fuzz Face Mini","https://www.musicradar.com/news/guitars/namm-2013-dunlop-launches-fuzz-face-mini-and-mxr-talk-box-570146"],
  g62: ["Premier Guitar: FFM2 review","https://www.premierguitar.com/gear/dunlop-fuzz-face-mini-germanium-ffm2-review"],
  g63: ["Dunlop: Germanium Fuzz Face Mini","https://www.jimdunlop.com/germanium-fuzz-face-mini-distortion/"],
  g64: ["MusicRadar: Dunlop Jimi Hendrix Fuzz Face Mini FFM3 review","https://www.musicradar.com/reviews/dunlop-jimi-hendrix-fuzz-face-mini-ffm3"],
  g65: ["Dunlop: Jimi Hendrix Fuzz Face Mini","https://www.jimdunlop.com/jimi-hendrix-fuzz-face-mini-distortion/"],
  g66: ["Dunlop: FFM4 manual","https://www.jimdunlop.com/content/manuals/FFM4.pdf"],
  g67: ["JHS Pedals: Mini Fuzz Faces","https://jhspedals.info/blogs/news/mini-fuzz-faces"],
  g68: ["Premier Guitar: Dunlop unveils the Band of Gypsys Fuzz Face Mini","https://www.premierguitar.com/articles/21643-dunlop-unveils-the-band-of-gypsys-fuzz-face-mini"],
  g69: ["MusicRadar: Dunlop FFM6 review","https://www.musicradar.com/reviews/guitars/dunlop-jimi-hendrix-band-of-gypsys-ffm6-fuzz-face-mini-612323"],
  g70: ["Dunlop: Band of Gypsys Fuzz Face Mini","https://www.jimdunlop.com/band-of-gypsys-fuzz-face-mini-distortion/"],
  g71: ["ManualMachine: Dunlop FFM6 manual","https://manualmachine.com/dunlop/ffm6bandofgypsysfuzzface/21508871-user-manual"],
  g72: ["Guitar Center: Best Dunlop Fuzz Face pedals guide","https://www.guitarcenter.com/riffs/buying-guides/amplifiers--effects/best-dunlop-fuzz-face-pedals-buying-guide"],
  g73: ["Effects Database: MXR M173 Classic 108 Fuzz","https://www.effectsdatabase.com/model/mxr/dunlop/m173"],
  g74: ["Audiofanzine: MXR M173 Classic 108 Fuzz news","https://en.audiofanzine.com/fuzz-pedal/mxr/m173-classic-108-fuzz/news/a.play,n.405.html"],
  g75: ["Dunlop: M173 manual","https://www.jimdunlop.com/content/manuals/M173.pdf"],
  g76: ["Analogman: Sun Face germanium manual","https://analogman.com/manuals/SunFaceManual-Germanium.pdf"],
  g77: ["Music Store: Klon KTR","https://www.musicstore.com/en_US/USD/Klon-KTR-Centaur/art-GIT0045682-000"],
  g78: ["12fret archive: Klon KTR red 2020","https://archive.12fret.com/electronics/klon-ktr-professional-overdrive-pedal-red-2020/"],
  g79: ["Guitar World: Best Klon clones","https://www.guitarworld.com/features/best-klon-clones"],
  g80: ["Vintage King: Klon KTR","https://vintageking.com/klon-ktr"],
  g81: ["Premier Guitar: Builder Profile, Klon's Bill Finnegan","https://www.premierguitar.com/gear/bill-finnegan-klon"],
  g82: ["Aion FX: Refractor / Klon Centaur & KTR","https://aionfx.com/project/refractor-professional-overdrive/"],
  g83: ["Guitar Player: Classic Gear, Klon Centaur","https://www.guitarplayer.com/gear/classic-gear-klon-centaur-overdrive-pedal"],
  g84: ["Effects Database: Klon KTR user review","https://www.effectsdatabase.com/reviews/klon/ktr"],
  g85: ["Sam Ash: EHX Soul Food","https://www.samash.com/electro-harmonix-soul-food-distortion-fuzz-overdrive-pedal-esoulfood-p"],
  g86: ["Effects Pedals info: EHX Soul Food","https://www.effects-pedals.info/p/electro-harmonix-soul-food/"],
  g87: ["EHX: Soul Food page","https://ehx.com/?p=1567"],
  g88: ["Premier Guitar: J. Rockett Pedals unveils the Archer","https://www.premierguitar.com/j-rockett-pedals-unveils-the-archer"],
  g89: ["Effects Database: J. Rockett Tour Series Archer","https://www.effectsdatabase.com/model/rockett/tour/archer"],
  g90: ["The Ugly Guitar Truth: New gear alert, Wampler Tumnus","http://theuglyguitartruth.blogspot.com/2015/09/new-gear-alert-wampler-tumnus-klone.html?m=1"],
  g91: ["Guitar Pedal X: My Wampler Tumnus klone family","https://www.guitarpedalx.com/news/gpx-blog/my-wampler-tumnus-klone-family-is-finally-complete"],
  g92: ["Wampler: Tumnus Deluxe blog","https://www.wamplerpedals.com/blog/talking-about-gear/2017/11/tumnus-deluxe/"],
  g93: ["Guitar World: NUX Horseman news","https://guitarworld.com/news/nuxs-horseman-combines-both-gold-and-silver-klons-in-one-dollar69-mini-pedal"],
  g94: ["Long & McQuade: Behringer Zentara","https://www.long-mcquade.com/450421/Guitars/Pedals-Effects/Behringer/Zentara-Overdrive-Pedal.htm"],
  g95: ["Effects Database: Behringer Zentara","https://www.effectsdatabase.com/model/behringer/zentara"],
  g96: ["Music Store: Behringer Zentara","https://www.musicstore.com/en_US/USD/Behringer-Zentara-Overdrive/art-GIT0062536-000"],
  g97: ["Guitarbomb: Klon lawsuit dismissed","https://guitarbomb.com/blog/klon-lawsuit-dismissed-bill-finnegan-behringers-zentara-overdrive/"],
  g98: ["DigiTech: Vintage product spotlight, Bad Monkey","https://digitech.com/vintage-product-spotlight-digitech-bad-monkey/"],
  g99: ["Premier Guitar: DOD Badder Monkey review","https://www.premierguitar.com/reviews/pedals/dod-badder-monkey-review"],
  g100: ["MusicRadar: DOD Badder Monkey review","https://www.musicradar.com/guitars/guitar-pedals/dod-badder-monkey-review"],
  g101: ["Guitar World: Smalls Conspiracy Theory review","https://guitarworld.com/gear/review-way-huges-smalls-conspiracy-theory-professional-overdrive-is-a-full-bodied-and-rich-overdrive-pedal"],
  g102: ["Sweetwater: Conspiracy Theory reviews","https://www.sweetwater.com/store/detail/ConspTheory--way-huge-smalls-conspiracy-theory-professional-overdrive-pedal/reviews"],
  g103: ["MusicRadar: Way Huge debuts Conspiracy Theory","https://www.musicradar.com/news/way-huge-debuts-conspiracy-theory-professional-overdrive-pedal"],
  g104: ["Coda Effects: Klon Centaur versions","https://www.coda-effects.com/p/klon-centaur-versions.html"],
  g105: ["Analog Man: Eric Kraft wah pedal article","https://www.analogman.com/kraft.htm"],
  g106: ["TC Gakki: VOX Clyde McCoy Wah-Wah Pedal","https://tcgakki.com/en/blogs/status-report/legendary-wah-wah-pedal-vox-clyde-mccoy-wah-wah-pedal"],
  g107: ["Tonepedia: Clyde McCoy Wah (1968)","https://www.tonepedia.com/?p=11746"],
  g108: ["Vox Showroom: V846 Wah-Wah","https://voxshowroom.com/us/misc/v846.html"],
  g109: ["Vox Showroom: Vox Wah-Wah by JEN","https://www.voxshowroom.com/us/misc/jenwah.html"],
  g110: ["Fuzzfaced: Wah Wah Pedal History","https://www.fuzzfaced.net/wahwah.html"],
  g111: ["Dunlop: CRYBABY 535Q manual (Full Compass PDF)","https://www.fullcompass.com/common/files/14521-UnnamedDocument.pdf"],
  g112: ["Dunlop: GCB535Q manual (zZounds PDF)","https://cf3.zzounds.com/media/Product_Manual-191e9651dc82141fe1f1b3915a480c36.pdf"],
  g113: ["Dunlop: CBM535Q data sheet (Full Compass PDF)","https://www.fullcompass.com/common/files/73335-CBM535QDataSheet.pdf"],
  g114: ["Dunlop: Cry Baby 535Q Multi-Wah","https://www.jimdunlop.com/cry-baby-535q-multi-wah/"],
  g115: ["Dunlop: 105Q Bass Wah set-up instructions (ManualMachine)","https://manualmachine.com/dunlop/105q/6495672-user-manual"],
  g116: ["Dunlop: 105Q Cry Baby Bass Wah manual (PDF)","https://img.audiomania.ru/data/dunlop_105q_cry_baby_bass_wah.pdf"],
  g117: ["StewMac: Dunlop 105Q Cry Baby Bass Wah","https://www.stewmac.com/shop-by-brand/dunlop/dunlop-105q-cry-baby-bass-wah-pedal"],
  g118: ["Dunlop: 95Q manual (zZounds PDF)","https://c3.zzounds.com/media/95q_manual-aaaa02bb84581daee0627b2618756a1f.pdf"],
  g119: ["Dunlop: Slash Cry Baby Wah (SW95)","https://www.jimdunlop.com/slash-cry-baby-wah/"],
  g120: ["Guitar World: how Boss's trailblazing delay pedals changed the world","https://www.guitarworld.com/features/how-bosss-trailblazing-delay-pedals-changed-the-world"],
  g121: ["Roland support: DM-1 Delay Machine specifications","https://support.roland.com/hc/en-us/articles/201948039-DM-1-Specifications"],
  g122: ["Roland support: DD-2 Digital Delay (1983-1986) specifications","https://support.roland.com/hc/en-us/articles/201929349-DD-2-Specifications"],
  g123: ["MusicRadar: the FX files, Boss DD-3","https://www.musicradar.com/news/the-fx-files-boss-dd-3"],
  g124: ["BOSS: DD-3 product page","https://www.boss.info/uk/products/dd-3/"],
  g125: ["Stinkfoot: Boss DD-3 versions","https://stinkfoot.se/archives/516"],
  g126: ["Mixdown: Gear icons, Boss DD-3","https://mixdownmag.com.au/features/gear-icons-boss-dd-3/"],
  g127: ["BOSS DD-3 owner's manual (Roland static PDF)","https://static.roland.com/assets/media/pdf/DD-3_eng01_W.pdf"],
  g128: ["Equipboard-hosted BOSS DM-2W owner's manual","https://images.equipboard.com/uploads/item/manual/12298/boss-dm-2w-delay-waza-craft-manual.pdf"],
  g129: ["BOSS: DM-2W product page","https://www.boss.info/products/dm-2w/"],
  g130: ["Guitar Chalk: DM-2W settings","https://www.guitarchalk.com/boss-dm-2w-waza-craft-settings/"],
  g131: ["Roland US press release: BOSS introduces RE-202 and RE-2","https://www.roland.com/us/company/press_releases/2022/BOSS-Introduces-RE-202-and-RE-2-Space-Echo-Pedals/"],
  g132: ["Sound On Sound: Boss Space Echo RE-202 and RE-2 review","https://www.soundonsound.com/reviews/boss-space-echo-re-202-re-2"],
  g133: ["Manualslib: BOSS RE-2 owner's manual, panel descriptions","https://www.manualslib.com/manual/2594490/Boss-Re-2.html?page=4"],
  g134: ["BOSS: RE-20 product page","https://www.boss.info/uk/products/re-20"],
  g135: ["Manualslib: Roland/BOSS RE-20 owner's manual, panel descriptions","https://www.manualslib.com/manual/141816/Roland-Re-20.html?page=3"],
  g136: ["MusicRadar: the FX files, Electro-Harmonix Deluxe Memory Man","https://www.musicradar.com/news/the-fx-files-electro-harmonix-deluxe-memory-man"],
  g137: ["Guitar World: EHX Deluxe Memory Man","https://www.guitarworld.com/gear/guitar-pedals/ehx-deluxe-memory-man"],
  g138: ["Guitar Player (Mar 2018, on EHX archive): Classic gear, Deluxe Memory Man","https://archive.ehx.com/assets/reviews/Guitar-Player-March-2018-Classic-Gear-Deluxe-Memory-Man.pdf"],
  g139: ["EHX: Deluxe Memory Man 1100-TT product page","https://ehx.com/?p=1489"],
  g140: ["Dunlop Lifestyle blog: comparing the Carbon Copy pedals (May 2019)","https://lifestyle.jimdunlop.com/?p=12357"],
  g141: ["zZounds: MXR Carbon Copy reviews","https://www.zzounds.com/productreview--MXRCC"]
});

/* Duplicate unlocks (added 2026-12-15). Copy 2 of a pedal unlocks its sound note, copy 3 where you've heard it.
   Written in our own words for the 20 epic and legendary pedals from the sources listed with each note.
   Pedals without a note unlock facts worked out from the data above instead (see js/pedal-page.js, dupFile). */
window.PP.notes = {
 "ts808": {
  "sound": "A smooth, sweet overdrive with the Tube Screamer's trademark midrange push and trimmed bass, which keeps a guitar clear in a band mix. Fans credit much of its vocal mid character to the JRC4558 chip inside.",
  "heard": "Released in 1979, the TS-808 was later popularized by Stevie Ray Vaughan, whose blues-rock tone made it a byword for Texas-style overdrive. Sources name no specific records made with an original 808.",
  "src": [
   [
    "Wikipedia: Ibanez Tube Screamer",
    "https://en.wikipedia.org/wiki/Ibanez_Tube_Screamer"
   ],
   [
    "Premier Guitar: Tube Screamer history",
    "https://www.premierguitar.com/gear/tube-screamer-history"
   ]
  ]
 },
 "ts9": {
  "sound": "The Tube Screamer's mid-forward voice, a little brighter and less smooth than the TS-808 because of its changed output stage. Originals vary from batch to batch, so two TS9s can sound slightly different.",
  "heard": "Made from about 1981 into the mid 1980s. Wikipedia names Gary Moore, Iron Maiden's Adrian Smith and Phish's Trey Anastasio as long-time TS9 users, though it does not say their units are early originals.",
  "src": [
   [
    "Wikipedia: Ibanez Tube Screamer",
    "https://en.wikipedia.org/wiki/Ibanez_Tube_Screamer"
   ],
   [
    "Premier Guitar: Tube Screamer history",
    "https://www.premierguitar.com/gear/tube-screamer-history"
   ]
  ]
 },
 "bm-tri": {
  "sound": "The first Big Muff circuit gives a thick, warm, smooth fuzz that still keeps notes articulate, and it is less fuzzy than later versions. Some early units lean heavy, bassy and a bit muddy.",
  "heard": "Electro-Harmonix's first Big Muffs, the Triangle-knob units, appeared around 1969. Jimi Hendrix is reported as one of the first buyers that year, though the sources do not say which version he bought.",
  "src": [
   [
    "Wikipedia: Big Muff",
    "https://en.wikipedia.org/wiki/Big_Muff"
   ],
   [
    "Kit Rae's Big Muff Page: versions part 1",
    "https://www.bigmuffpage.com/Big_Muff_Pi_versions_schematics_part1.html"
   ],
   [
    "Guitar Player: Big Muff history",
    "https://www.guitarplayer.com/gear/electro-harmonix-big-muff-history"
   ]
  ]
 },
 "bm-ram": {
  "sound": "A growlier fuzz in the midrange than the Triangle, sitting between it and the later Russian Muffs. Kit Rae rates the violet-ink units among the best 1970s Muffs, with a balanced spread of lows and highs and medium gain.",
  "heard": "The Ram's Head version arrived around 1973. David Gilmour is noted for preferring it in his Pink Floyd and solo live rigs, and J Mascis of Dinosaur Jr has a favourite Ram's Head on his board.",
  "src": [
   [
    "Wikipedia: Big Muff",
    "https://en.wikipedia.org/wiki/Big_Muff"
   ],
   [
    "Kit Rae's Big Muff Page: versions part 1",
    "https://www.bigmuffpage.com/Big_Muff_Pi_versions_schematics_part1.html"
   ],
   [
    "Kit Rae's Big Muff Page: versions part 2",
    "https://www.bigmuffpage.com/Big_Muff_Pi_versions_schematics_part2.html"
   ]
  ]
 },
 "bm-opamp": {
  "sound": "The late-1970s redesign swapped the transistor gain stages for op-amps and gives a midrange-heavy Muff with a stronger, more saturated fuzz character than the earlier transistor versions.",
  "heard": "Made around the late 1970s. Billy Corgan of the Smashing Pumpkins helped make this version famous by using it on the 1993 album Siamese Dream.",
  "src": [
   [
    "Wikipedia: Big Muff",
    "https://en.wikipedia.org/wiki/Big_Muff"
   ],
   [
    "Kit Rae's Big Muff Page: versions part 2",
    "https://www.bigmuffpage.com/Big_Muff_Pi_versions_schematics_part2.html"
   ]
  ]
 },
 "sov-cw": {
  "sound": "The Russian-made Sovtek redesign puts more weight on bass and midrange than the American Muffs, giving a heavier, darker fuzz. Kit Rae describes one boosted Civil War variant as heavy on saturation and low end.",
  "heard": "From the early 1990s Russian Sovtek run, in its blue and grey Civil War graphics. Sonic Youth's Lee Ranaldo and Thurston Moore both preferred this Sovtek version.",
  "src": [
   [
    "Wikipedia: Big Muff",
    "https://en.wikipedia.org/wiki/Big_Muff"
   ],
   [
    "Guitar Player: Big Muff history",
    "https://www.guitarplayer.com/gear/electro-harmonix-big-muff-history"
   ],
   [
    "Kit Rae's Big Muff Page: versions part 4",
    "https://www.bigmuffpage.com/Big_Muff_Pi_versions_schematics_part4.html"
   ]
  ]
 },
 "supa-tb": {
  "sound": "Essentially a lightly modified Big Muff with four silicon transistors and diode clipping, it gives a big, woolly, fat fuzz with thundering low end and a scooped midrange, unlike the germanium Tone Benders before it.",
  "heard": "Released in 1973 under the Colorsound brand and renamed the Jumbo Tone Bender around late 1975. Steve Hackett used one during his years in Genesis.",
  "src": [
   [
    "Premier Guitar: The story of the Tone Bender",
    "https://www.premierguitar.com/gear/fifty-years-of-filth-the-story-of-the-mighty-tone-bender-fuzz"
   ],
   [
    "Wikipedia: Tone Bender",
    "https://en.wikipedia.org/wiki/Tone_Bender"
   ]
  ]
 },
 "ff-arb": {
  "sound": "The early germanium Fuzz Face has a warm, fat, full fuzz with less gain and noise than later silicon units, and it cleans up nicely when the guitar volume is rolled back. Heat makes it drift and sound worse.",
  "heard": "Launched in 1966, it became Jimi Hendrix's fuzz in London, and Vintage Guitar ties it to Purple Haze. Roger Mayer has said units were still germanium only in early 1967, though no source names the transistor on that record.",
  "src": [
   [
    "Wikipedia: Fuzz Face",
    "https://en.wikipedia.org/wiki/Fuzz_Face"
   ],
   [
    "Vintage Guitar: Arbiter Fuzz Face",
    "https://vintageguitar.com/16117/arbiter-fuzz-face"
   ],
   [
    "MusicRadar: Fuzz Faces explained",
    "https://www.musicradar.com/news/guitars/fuzz-faces-explained-567750"
   ]
  ]
 },
 "ff-dallas": {
  "sound": "Silicon transistors made the Fuzz Face brighter, more cutting and more aggressive, with a harder attack. Some players hear it as harsh, and it turns brittle when the guitar is turned down, but it is more consistent and reliable than germanium.",
  "heard": "Roger Mayer has said Hendrix's Fuzz Faces were silicon by Axis: Bold As Love. Gilmourish records David Gilmour moving to a BC108 silicon Dallas-Arbiter unit live in 1971, seen in the Pompeii footage.",
  "src": [
   [
    "MusicRadar: Fuzz Faces explained",
    "https://www.musicradar.com/news/guitars/fuzz-faces-explained-567750"
   ],
   [
    "Guitar World: Classic gear, Fuzz Faces",
    "https://guitarworld.com/features/classic-gear-fuzz-faces"
   ],
   [
    "Gilmourish: Meddle 1971",
    "https://www.gilmourish.com/"
   ]
  ]
 },
 "tonebender": {
  "sound": "A two-transistor germanium fuzz related to the Fuzz Face circuit but biased differently. It is less saturated with more low end than the MkI, and many units sound choppy and gated, with little sustain.",
  "heard": "Made around 1965 and 1966. Fuzzboxes.org, citing original owners, links it to mid-1960s British beat singles such as the Downliners Sect's Glendora; Jimmy Page and Syd Barrett were pictured with grey Tone Benders that may be this model.",
  "src": [
   [
    "Guitar World: History of the Tone Bender",
    "https://www.guitarworld.com/features/the-history-of-the-sola-sound-tone-bender"
   ],
   [
    "Premier Guitar: The story of the Tone Bender",
    "https://www.premierguitar.com/gear/fifty-years-of-filth-the-story-of-the-mighty-tone-bender-fuzz"
   ],
   [
    "Fuzzboxes.org: The transitional Tone Bender",
    "https://fuzzboxes.org/transitionaltonebender"
   ]
  ]
 },
 "klon-gold": {
  "sound": "The overdrive that made transparent drive popular: it adds gain and thickness while keeping the guitar's own tone, with a slight mid boost. In one side-by-side test, a gold unit had a slightly softer midrange than a silver.",
  "heard": "Gold Centaurs come from Bill Finnegan's original run, which began in 1994. Joe Bonamassa took to a gold Klon's thick gain tone, and Centaur users include Jeff Beck, John Mayer, Joe Perry and Nels Cline.",
  "src": [
   [
    "Wikipedia: Klon Centaur",
    "https://en.wikipedia.org/wiki/Klon_Centaur"
   ],
   [
    "MusicRadar: The FX files, Klon Centaur",
    "https://www.musicradar.com/how-to/the-fx-files-klon-centaur"
   ],
   [
    "MusicRadar: KTR, Gold and Silver comparison",
    "https://www.musicradar.com/news/guitars/video-klon-ktr-gold-and-silver-centaur-comparison-536735"
   ]
  ]
 },
 "klon-silver": {
  "sound": "The same circuit and parts values as the gold Centaur in a bare polished aluminium case, so it gives the same clean, mid-focused, low-colour boost and drive. Any difference between units comes from component tolerances.",
  "heard": "Silver Centaurs were introduced in the early 2000s and made alongside gold ones until production ended. Joe Bonamassa owns a silver unit as well as a gold one.",
  "src": [
   [
    "Coda Effects: Klon Centaur versions",
    "https://www.coda-effects.com/p/klon-centaur-versions.html"
   ],
   [
    "MusicRadar: The FX files, Klon Centaur",
    "https://www.musicradar.com/how-to/the-fx-files-klon-centaur"
   ]
  ]
 },
 "wah-clyde-pic": {
  "sound": "Built to mimic a trumpet player's muted wah, it sweeps a band-pass filter as you rock the pedal. Its halo inductor is credited with a distinctive growl, and one tester praised its wide sweep and snarl.",
  "heard": "The first Vox wahs, with McCoy's picture on the base plate, appeared in 1967. Vox aimed the pedal at guitarists after Clapton and Hendrix took up wah, though sources don't say they used this version.",
  "src": [
   [
    "Guitar World: Wah pedal history",
    "https://www.guitarworld.com/features/wah-pedal-history-evolution"
   ],
   [
    "Vox Showroom: Clyde McCoy wah",
    "https://voxshowroom.com/us/misc/clyde.html"
   ],
   [
    "Gearnews: The Vox Clyde McCoy wah",
    "https://www.gearnews.com/the-vox-clyde-mccoy-wah-a-quick-look-at-the-classic-effect"
   ]
  ]
 },
 "wah-clyde-script": {
  "sound": "The same circuit and 500mH halo inductor as the picture version, so it shares that early growling, vocal sweep. Only the base plate changed, from McCoy's portrait to his name in cursive script.",
  "heard": "A late-1960s pedal: the script plate followed the picture plate soon after 1967, and the McCoy name was dropped not long after, so few were made. Sources read here tie no artist to a script unit.",
  "src": [
   [
    "Vox Showroom: Clyde McCoy wah",
    "https://voxshowroom.com/us/misc/clyde.html"
   ],
   [
    "Wikipedia: Wah-wah pedal",
    "https://en.wikipedia.org/wiki/Wah-wah_pedal"
   ]
  ]
 },
 "wah-to-cb": {
  "sound": "A classic sweep from bass to treble as you rock the pedal. Its voice depends a lot on the inductor: early halo units are often called the best sounding, and later Fasel and other inductors saturate and colour the tone differently.",
  "heard": "Thomas Organ's US-market name for the wah from 1967. Mick Ronson used a Cry Baby on Ziggy Stardust, and Miles Davis played trumpet through one on Bitches Brew.",
  "src": [
   [
    "Vintage Guitar: Cry Baby",
    "https://vintageguitar.com/18699/cry-baby"
   ],
   [
    "Wikipedia: Wah-wah pedal",
    "https://en.wikipedia.org/wiki/Wah-wah_pedal"
   ]
  ]
 },
 "dly-echoplex": {
  "sound": "A tube tape echo known for warm, round, thick repeats that grow filtered and dark as they fade. Many players liked the woody colour its tube preamp added even with the echo off, and high repeats feed back into a squall.",
  "heard": "The tube units date from around 1959 through the 1960s. Sources link the Echoplex family, without naming tube models, to Led Zeppelin and Pink Floyd; Andy Summers of the Police used one just to thicken his tone.",
  "src": [
   [
    "Wikipedia: Echoplex",
    "https://en.wikipedia.org/wiki/Echoplex"
   ],
   [
    "Vintage Guitar: Echoplex EP-2",
    "https://vintageguitar.com/18229/echoplex-ep-2"
   ],
   [
    "MusicRadar: Blast from the past, Maestro Echoplex",
    "https://www.musicradar.com/news/tech/blast-from-the-past-maestro-echoplex-613696"
   ]
  ]
 },
 "dly-copicat": {
  "sound": "A valve tape-loop echo made to give British players slapback and short echoes, with a feedback path for multiple repeats. Like other old tape-loop units, its repeats come back warmer and less distinct, thinning and dulling as they die away.",
  "heard": "First sold in 1958, the first unit went to Johnny Kidd, whose 1960 number one Shakin' All Over carries its echo. It went on to grace hits by Hank Marvin and the Shadows.",
  "src": [
   [
    "Guitar Player: Watkins Copicat",
    "https://www.guitarplayer.com/gear/heres-how-the-watkins-copicat-tape-delay-helped-define-the-sound-of-an-era"
   ],
   [
    "Wikipedia: Watkins Copicat",
    "https://en.wikipedia.org/wiki/Watkins_Copicat"
   ],
   [
    "Sound On Sound: Watkins Copicat review",
    "https://www.soundonsound.com/reviews/watkins-copicat"
   ]
  ]
 },
 "dly-echorec": {
  "sound": "Records onto a spinning magnetic drum instead of tape, so its repeats are cleaner than tape echo, coloured by a tube preamp. Players describe a bubbling swell, where echoes build and grow rather than simply fading.",
  "heard": "An Italian unit from the mid 1950s on. Hank Marvin used Binsons through the 1960s, and Pink Floyd's Echorec is heard on Interstellar Overdrive, Echoes, Time and Shine On You Crazy Diamond.",
  "src": [
   [
    "Guitar World: Binson Echorec explainer",
    "https://www.guitarworld.com/gear/effects-pedals/binson-echorec-explainer"
   ],
   [
    "Wikipedia: Binson Echorec",
    "https://en.wikipedia.org/wiki/Binson_Echorec"
   ]
  ]
 },
 "dly-re201": {
  "sound": "A tape echo with spring reverb whose repeats sound warm, rich and saturated, and seem to recede rather than just get quieter. Slight motor speed drift adds wow and flutter, and the sound changes as the tape wears.",
  "heard": "Made from 1974 to 1990 and used in everything from prog to dub. MusicRadar names Sonic Youth, Radiohead and Pink Floyd as RE-201 users; Lee Perry and Bob Marley are tied to Space Echoes more generally.",
  "src": [
   [
    "Wikipedia: Roland RE-201",
    "https://en.wikipedia.org/wiki/Roland_RE-201"
   ],
   [
    "MusicRadar: The FX files, Roland Space Echo",
    "https://www.musicradar.com/news/the-fx-files-roland-space-echo"
   ]
  ]
 },
 "dly-dmm": {
  "sound": "A bucket-brigade analog delay whose repeats lose treble and gain grit as they go, giving a warm, gritty tone. Its chorus and vibrato add a tape-like warble, short settings turn washy, and high feedback self-oscillates.",
  "heard": "The Deluxe arrived around 1980, after the first Memory Man of 1976. U2's The Edge is its most famous player, having used the standard Memory Man on early U2 records; Robert Smith and Ed O'Brien also used the Deluxe.",
  "src": [
   [
    "MusicRadar: The FX files, Deluxe Memory Man",
    "https://www.musicradar.com/news/the-fx-files-electro-harmonix-deluxe-memory-man"
   ]
  ]
 }
};

/* ---------- Season 3: Reverb and RAT (added 2026-12-19) ----------
   Same fields as above. Families carry season: 3.
   Facts written in our own words from the sources listed below, checked 2026-12-19.
   Anything not found in those sources, or where sources disagree, is listed in fl.
   Drawings redrawn 2026-12-19 from photos of real units (sources ending in "photos"). */
(function () {
const P = window.PP;
P.season = "Season 3";
Object.assign(P.sources, {
  edbrv2: ["Effects Database: Boss RV-2 (photos)", "https://www.effectsdatabase.com/model/boss/compact/rv2"],
  edbrv3: ["Effects Database: Boss RV-3 (photos)", "https://www.effectsdatabase.com/model/boss/compact/rv3"],
  edbrv5: ["Effects Database: Boss RV-5 (photos)", "https://www.effectsdatabase.com/model/boss/compact/rv5"],
  edbrv6: ["Effects Database: Boss RV-6 (photos)", "https://www.effectsdatabase.com/model/boss/compact/rv6"],
  edbbig: ["Effects Database: photo of a Strymon BigSky", "https://files.effectsdatabase.com/gear/pics/strymon_bigsky_001.jpg"],
  edbspk: ["Effects Database: Danelectro Spring King (photos)", "https://www.effectsdatabase.com/model/danelectro/springking"],
  sgvox: ["Soundgas: 1963 Vox Echo Reverberation Unit (photos)", "https://soundgas.com/products/jmi-vox-echo-reverberation-unit-1963"],
  jt30: ["jt30.com: Premier reverb units (photos)", "https://jt30.com/premier/reverb.html"],
  edbrat: ["Effects Database: ProCo RAT pedals (photos)", "https://www.effectsdatabase.com/model/proco/rat"],
  edbjug: ["Effects Database: ProCo Juggernaut (photos)", "https://www.effectsdatabase.com/model/proco/rat/juggernaut"],
  edblil: ["Effects Database: ProCo Lil' RAT (photos)", "https://www.effectsdatabase.com/model/proco/rat/lilrat"],
  wrat: ["Wikipedia: Pro Co RAT", "https://en.wikipedia.org/wiki/Pro_Co_RAT"],
  jhsrat: ["JHS Pedals: ProCo RAT myths, history and timeline", "https://thejhsshow.com/articles/history-and-timeline-of-the-proco-rat-pedal"],
  gwrat: ["Guitar World: ProCo RAT pedal history", "https://www.guitarworld.com/gear/guitar-pedals/proco-rat-pedal-history"],
  wfru: ["Wikipedia: Fender Reverb Unit", "https://en.wikipedia.org/wiki/Fender_Reverb_Unit"],
  pg6g15: ["Premier Guitar: Fender 6G15 Reverb Unit", "https://www.premierguitar.com/pro-advice/on-the-bench/fender-6g15-reverb-unit"],
  pgspr: ["Premier Guitar: Lords of the springs", "https://www.premierguitar.com/gear/lords-of-the-springs?page=1"],
  sgas: ["Soundgas: Grampian Type 636", "https://soundgas.com/blog/grampian-type-636-history-technical-spec/"],
  wmvx: ["Wikipedia: Multivox Premier", "https://en.wikipedia.org/wiki/Multivox_Premier"],
  gcrv: ["Guitar Center: the history of the reverb pedal", "https://guitarcenter.com/riffs/gear-tips/amplifiers--effects/the-history-of-the-reverb-pedal"],
  ottfx: ["One Two Testing, October 1985: DOD FX review", "https://www.muzines.co.uk/articles/dod-fx/11907"],
  edbfx45: ["Effects Database: DOD FX45", "https://www.effectsdatabase.com/model/dod/fx/fx45"],
  edbsrv1: ["Effects Database: Arion SRV-1", "https://www.effectsdatabase.com/model/arion/srv1"],
  crrv2: ["Crave Guitars: 1987 BOSS RV-2 Digital Reverb", "https://www.craveguitars.co.uk/home/features/effects/feature-1987-boss-rv-2-digital-reverb/"],
  mrsk: ["MusicRadar: Danelectro Spring King Junior", "https://www.musicradar.com/guitars/the-spring-is-the-thing-even-better-than-the-1999-original-the-danelectro-spring-king-reverb-is-dead-long-live-the-spring-king-junior-smaller-just-as-splashy"],
  soshg: ["Sound On Sound: Electro-Harmonix Holy Grail review, August 2002", "https://www.soundonsound.com/reviews/electro-harmonix-holy-grail"],
  mrrv6: ["MusicRadar: BOSS RV-6 review, September 2015", "https://musicradar.com/reviews/guitars/boss-rv-6-reverb-628059"],
  bossrv5: ["BOSS: RV-5 product page", "https://www.boss.info/us/products/rv-5/"],
  rolrv6: ["Roland: BOSS now shipping RV-6, July 2015", "https://www.roland.com/us/company/press_releases/30240/"],
  rolrv500: ["Roland: BOSS announces RV-500, June 2017", "https://www.roland.com/us/company/press_releases/2017/BOSS-Announces-RV-500-Reverb-and-MD-500-Modulation/"],
  bossrv500: ["BOSS: RV-500 product page", "https://www.boss.info/uk/products/rv-500/"],
  edbbs: ["Effects Database: Strymon blueSky", "https://www.effectsdatabase.com/model/strymon/bluesky"],
  bossrv3: ["BOSS: RV-3 product page", "https://www.boss.info/global/products/rv-3/"],
  pgbs: ["Premier Guitar: Strymon introduces the BigSky, October 2013", "https://www.premierguitar.com/strymon-introduces-the-bigsky-reverberator"]
});
P.families.push(
  { id: "rv", n: "Reverb", place: "Chicago, 1961", c: "#5b82e0", season: 3,
    blurb: "Springs in a box, then chips in a pedal: how guitarists put a room around every note.",
    story: "Laurens Hammond applied for a patent on spring reverb in 1939, to give his organs a sense of space, and his Type 4 tank of 1959 became the standard. Fender licensed it and in 1961 sold the 6G15 Reverb Unit, a tube box that sat beside the amp; Dick Dale made it the sound of surf guitar. Vox in Britain and Premier in America sold rival boxes. By the mid-1980s DOD and Arion had squeezed an analog imitation of reverb into a pedal, and in 1987 BOSS put real digital reverb in a compact pedal with the RV-2. Since then reverb pedals have copied springs, plates and halls, and added sounds no room could make.",
    root: "rv-6g15" },
  { id: "rat", n: "RAT", place: "Kalamazoo, 1978", c: "#aab2bf", season: 3,
    blurb: "A distortion born in a damp basement, with one circuit that has barely changed in fifty years.",
    story: "ProCo Sound was a sound reinforcement company in Kalamazoo, Michigan. Scott Burnham designed its distortion in 1977 or 1978 and built about a dozen by hand in off-the-shelf boxes; the basement they were built in was full of rats, which gave the pedal its name. A wrong resistor, 47 ohms where 470 was meant, is said to have given it much more gain. Production began in a big wrap-around box in 1979, the Tone knob became Filter in 1981, and in 1984 it moved to the small box it still uses. The RAT2 added a light, and since then ProCo has mostly changed the diodes, the chip and the box around the same circuit.",
    root: "rat-bud" }
);
P.pedals.push(
  /* ---------- Reverb ---------- */
  { id: "rv-6g15", f: "rv", n: "Fender Reverb Unit (6G15)", m: "Fender", yr: "1961 to 1966", y: 1961, c: "USA", t: 4, p: null, r: "",
    lore: "The tube spring reverb box that sat beside the amp and became the sound of surf guitar.",
    h: "Fender sold the 6G15 from 1961 as a separate box, before reverb was built into most amps. It used a spring tank licensed from Hammond's design, a 6K6 tube to drive it and 12AT7 and 12AX7 tubes either side, all wired by hand. Its Dwell, Mixer and Tone controls gave more say over the reverb than the single knob on later amps. Dick Dale was an early user. It was replaced in 1966 by a solid-state unit.",
    v: ["Covered in blonde, brown and then black tolex over its run", "Controls: Dwell, Mixer and Tone"],
    u: "Dick Dale and the surf bands that followed him.",
    fl: ["The source names the tolex eras but not their years.", "The drawing shows the early brown covering and light grille; the photo checked was a later black unit with white knobs, and colours changed over the years."], s: ["wfru", "pg6g15", "gcrv", "pgspr"],
    a: { s: "rvbox", v: "fender", c: "#4a3324", g: "#d4c08e", k: 3 }, rq: "Fender 6G15 reverb unit" },
  { id: "rv-voxer", f: "rv", n: "Vox Echo Reverberation Unit", m: "Vox (Jennings Musical Instruments)", yr: "1963", y: 1963, c: "UK", t: 3, p: "rv-6g15", r: "British rival",
    lore: "Britain's answer to the spring reverb box, picking up its springs with record-player cartridges.",
    h: "Jennings Musical Instruments made the Echo Reverberation Unit in 1963. Instead of the pickups of a Hammond-style tank, it used crystal phono cartridges to hear the springs. Later in 1963 it was renamed the Vox Reverb Unit.",
    fl: ["The drawing follows a photo of a real one."], s: ["pgspr", "sgvox"],
    a: { s: "rvbox", v: "vox", c: "#c4ab86", k: 4 } },
  { id: "rv-gramp", f: "rv", n: "Grampian Type 636 Reverberation Unit", m: "Grampian", yr: "1960s", y: null, c: "UK", t: 3, p: "rv-6g15", r: "British rival",
    lore: "A grey box of springs with a germanium preamp that breaks up into thick overdrive.",
    h: "The Type 636 is a spring reverb with its own germanium preamp, which overdrives when pushed, and an overload lamp. Pete Townshend used one for distortion in the mid to late 1960s, and Lee \"Scratch\" Perry used one at his Black Ark studio in Jamaica. It is said that no two sound quite alike, and good ones now sell for four figures.",
    u: "Pete Townshend, Lee \"Scratch\" Perry.",
    fl: ["The year it was first made was not found; Townshend used one in the mid to late 1960s.", "The drawing follows a photo of a real one."], s: ["sgas", "pgspr"],
    a: { s: "rvbox", v: "grampian", c: "#c5c8b6", k: 3 } },
  { id: "rv-prem90", f: "rv", n: "Premier Reverberation Model 90", m: "Premier (Multivox)", yr: "early to mid 1960s", y: null, c: "USA", t: 3, p: "rv-6g15", r: "American rival",
    lore: "The New York-made box that went head to head with Fender's reverb unit.",
    h: "Multivox sold the Premier Model 90 Reverberation unit as a direct competitor to the Fender Reverb Unit in the early to mid 1960s.",
    fl: ["Exact years not found.", "The drawing follows a photo of a real one."], s: ["wmvx", "jt30"],
    a: { s: "rvbox", v: "premier", c: "#4e3526", k: 1 } },
  { id: "rv-tube76", f: "rv", n: "Fender Tube Reverb (silver panel)", m: "Fender", yr: "1976 to 1978", y: 1976, c: "USA", t: 2, p: "rv-6g15", r: "revival",
    lore: "The tube reverb back for two years, with a silver panel and an extra tube to stop it dulling the guitar.",
    h: "Fender brought back its tube reverb in 1976 with a silver control panel and stopped it in 1978. It used four tubes: a 6V6 driver, two 12AX7s and a 12AX7 buffer that cut the \"tone suck\" of the original.",
    fl: ["The drawing follows descriptions of the silver-panel look; no photo was checked."], s: ["wfru"],
    a: { s: "rvbox", v: "silver", c: "#1d1d1f", g: "#a9b4bb", k: 3 } },
  { id: "rv-fx45", f: "rv", n: "DOD FX45 Stereo Reverb", m: "DOD", yr: "by 1985", y: 1985, c: "USA", t: 2, p: "rv-6g15", r: "first in a pedal",
    lore: "Named as the first reverb stompbox: a wine-red, battery-powered \"room maker\".",
    h: "Guitar Center names the FX45 as the first reverb stompbox. It was analog, so it made its reverb from a short, feeding-back delay rather than springs or chips, and its longest settings sound metallic. A 1985 review priced it at £175.95 and called it a room maker for rehearsals and garages.",
    fl: ["Its first year was not found; it was on sale by October 1985.", "Crave Guitars says reverb couldn't be done in an analog pedal, so some count the BOSS RV-2 as the first.", "The drawing follows a photo of a real one."], s: ["gcrv", "ottfx", "edbfx45"],
    a: { s: "rvx", v: "fx45", c: "#b3262e", k: 3 } },
  { id: "rv-srv1", f: "rv", n: "Arion SRV-1 Stereo Reverb", m: "Arion", yr: "1980s", y: null, c: "Japan", t: 2, p: "rv-fx45", r: "analog rival",
    lore: "An analog \"reverb\" built from bucket-brigade delay chips.",
    h: "The SRV-1 aims at a spring reverb sound using bucket-brigade chips, the same parts used in analog delays, with 132 to 476ms of delay. Guitar Center lists it beside the DOD FX45 as one of the analog reverb pedals that came before digital ones.",
    fl: ["Its year was not found.", "Country not confirmed in the sources.", "The drawing follows a photo of a real one."], s: ["edbsrv1", "gcrv"],
    a: { s: "plastic", v: "srv1", c: "#1c1c1e", k: 4 } },
  { id: "rv-rv2", f: "rv", n: "Boss RV-2 Digital Reverb", m: "Boss", yr: "1987 to 1989", y: 1987, c: "Japan", t: 3, p: "rv-fx45", r: "first digital pedal",
    lore: "The first digital reverb in a compact pedal, made for barely two years.",
    h: "BOSS released the RV-2 in 1987 as the first digital reverb in a compact pedal, using the chips from its RRV-10 rack unit. It had Room, two Hall, Plate, Gate and Delay modes. It was discontinued in 1988 but sold until the end of 1989, and it is turning collectable.",
    fl: ["The drawing follows a photo of a real one."], s: ["crrv2", "gcrv", "edbrv2"],
    a: { s: "bossc", v: "rv2", c: "#3e4044", k: 4 } },
  { id: "rv-spking", f: "rv", n: "Danelectro Spring King", m: "Danelectro", yr: "1999", y: 1999, c: "USA", t: 2, p: "rv-6g15", r: "real springs in a pedal",
    lore: "A real three-spring tank in a pedal, with a pad you kick to crash the springs.",
    h: "The Spring King of 1999 fitted a real three-spring tank inside a pedal. Its arcade-style \"spring pad\" let you hit the springs, for the crash you get from kicking a tube amp. It was replaced by the smaller Spring King Junior at the end of 2024.",
    fl: ["Country not confirmed.", "The drawing follows a photo of a real one."], s: ["mrsk", "edbspk"],
    a: { s: "rvx", v: "spking", c: "#e4df9c", kc: "#4a2316", k: 3 } },
  { id: "rv-rv3", f: "rv", n: "Boss RV-3 Digital Reverb/Delay", m: "Boss", yr: "1994", y: 1994, c: "Japan", t: 1, p: "rv-rv2", r: "successor",
    lore: "Reverb, delay or both at once, from a new chip.",
    h: "The RV-3 followed the RV-2 in 1994 with a new DSP, four reverb modes, three delay modes and four that mix delay and reverb. BOSS now lists it as discontinued.",
    fl: ["The drawing follows a photo of a real one."], s: ["crrv2", "gcrv", "bossrv3", "edbrv3"],
    a: { s: "bossc", v: "rv3", c: "#7d7e78", k: 4 } },
  { id: "rv-63ri", f: "rv", n: "Fender '63 Tube Reverb reissue", m: "Fender", yr: "1994 to 2016", y: 1994, c: "USA", t: 1, p: "rv-6g15", r: "reissue",
    lore: "The 6G15 back in production for over twenty years.",
    h: "Fender reissued the tube reverb unit in 1994 and made it until 2016. The obsolete 6K6 tube became a 6V6, and the hand wiring became two circuit boards. It came in white, black or brown tolex, and later in tweed.",
    fl: ["The drawing shows the black covering with a silver grille; the reissue was also sold in brown with a light grille. No photo was checked."], s: ["wfru"],
    a: { s: "rvbox", v: "fender", c: "#1c1c1c", g: "#b8bcc2", k: 3 } },
  { id: "rv-rv5", f: "rv", n: "Boss RV-5 Digital Reverb", m: "Boss", yr: "about 2002", y: 2002, c: "Japan", t: 1, p: "rv-rv3", r: "successor",
    lore: "Added a spring mode and a detuned modulate mode to the BOSS reverb.",
    h: "The RV-5 came out around 2002 with six modes, among them a new Spring mode, a Gate mode and a Modulate mode that detunes the reverb. It was replaced by the RV-6.",
    fl: ["BOSS gives no launch year; MusicRadar's 2015 review dates it 13 years earlier.", "The drawing follows a photo of a real one."], s: ["mrrv6", "bossrv5", "edbrv5"],
    a: { s: "bossc", v: "rv5", c: "#3b3d42", k: 4 } },
  { id: "rv-hg", f: "rv", n: "Electro-Harmonix Holy Grail (first version)", m: "Electro-Harmonix", yr: "by 2002", y: 2002, c: "USA", t: 1, p: "rv-rv3", r: "rival",
    lore: "Spring, Hall and the flanged \"Flerb\", on one knob and a switch.",
    h: "The Holy Grail was reviewed in August 2002 at £104.76, with a three-way switch for Spring, Hall and Flerb, a flanged reverb. Guitar Center calls it a staple for those sounds, and it has since come in a smaller Nano version.",
    fl: ["Its first year was not confirmed; it was on sale by August 2002.", "The drawing follows a photo of a real one."], s: ["soshg", "gcrv"],
    a: { s: "rvx", v: "hg", c: "#c9ccd1", k: 1 } },
  { id: "rv-bluesky", f: "rv", n: "Strymon blueSky (first version)", m: "Strymon", yr: "2010", y: 2010, c: "USA", t: 1, p: "rv-rv5", r: "rival",
    lore: "Spring, plate and room, each with a Shimmer mode that adds octaves to the tail.",
    h: "The first blueSky, from 2010, had spring, plate and room reverbs, each with Normal, Mod and Shimmer modes, on a SHARC chip. A second version later added a vintage spring, MIDI and USB-C.",
    fl: ["The year comes from the date of its database entry.", "The drawing follows a photo of a real one."], s: ["edbbs"],
    a: { s: "rvx", v: "bluesky", c: "#2b8ea6", k: 5 } },
  { id: "rv-bigsky", f: "rv", n: "Strymon BigSky", m: "Strymon", yr: "2013", y: 2013, c: "USA", t: 0, p: "rv-bluesky", r: "big brother",
    lore: "Twelve studio-style reverb machines on a pedalboard.",
    h: "Strymon announced the BigSky in October 2013 with twelve reverb machines, among them Spring, Cloud, Nonlinear and Magneto, and said it sounded better than many rack reverbs.",
    fl: ["The drawing follows a photo of a real one."], s: ["pgbs", "edbbig"],
    a: { s: "rvx", v: "bigsky", c: "#2a9fb7", k: 9 } },
  { id: "rv-rv6", f: "rv", n: "Boss RV-6 Reverb", m: "Boss", yr: "2015 on", y: 2015, c: "Japan", t: 0, p: "rv-rv5", r: "successor",
    lore: "Eight reverbs in the compact box, shimmer and dynamic among them.",
    h: "BOSS shipped the RV-6 in July 2015 with eight types: Room, Hall, Plate and Spring, and newer Modulate, Dynamic, Shimmer and Reverb+Delay. It replaced the RV-5.",
    fl: ["The drawing follows a photo of a real one."], s: ["rolrv6", "mrrv6", "bossrv5", "edbrv6"],
    a: { s: "bossc", v: "rv6", c: "#1e1f22", k: 4 } },
  { id: "rv-rv500", f: "rv", n: "Boss RV-500 Reverb", m: "Boss", yr: "2017 on", y: 2017, c: "Japan", t: 0, p: "rv-rv6", r: "big brother",
    lore: "Twenty-one reverbs, two at once, with the Space Echo's spring among them.",
    h: "BOSS announced the RV-500 in June 2017, built like its DD-500 delay. It has 12 modes covering 21 reverbs, can run two at once, and recreates the Roland RE-201 Space Echo and SRV-2000 digital reverb.",
    fl: ["The drawing follows a photo of a real one."], s: ["rolrv500", "bossrv500"],
    a: { s: "rvx", v: "rv500", c: "#3a3b3e", k: 6 } },

  /* ---------- RAT ---------- */
  { id: "rat-bud", f: "rat", n: "Pro Co RAT Bud Box prototype", m: "ProCo Sound", yr: "1977 or 1978", y: 1978, c: "USA", t: 4, p: null, r: "",
    lore: "About eleven hand-built RATs in off-the-shelf boxes, made to order before production began.",
    h: "Scott Burnham built the first RATs by hand in 1977 or 1978, in premade Bud boxes. JHS counts twelve circuits and eleven pedals, ten single and one double. One dated 1977 was found recently. They were built in a damp, rat-infested basement, which gave the pedal its name.",
    fl: ["Sources disagree whether the first were 1977 or 1978.", "The drawing follows a photo of a real one, without the cartoon rat."], s: ["wrat", "jhsrat", "gwrat", "edbrat"],
    a: { s: "rat", v: "bud", c: "#141414", k: 3 } },
  { id: "rat-fringe", f: "rat", n: "Pro Co RAT Big Box (Fringe Logo)", m: "ProCo Sound", yr: "early 1979", y: 1979, c: "USA", t: 3, p: "rat-bud", r: "first production model",
    lore: "The first production RAT, in a big wrap-around black box.",
    h: "Production began early in 1979 with a large wrap-around enclosure of 20-gauge black metal and a Tone knob. Its logo and knobs changed several times during 1979.",
    fl: ["The drawing follows a photo of a real one."], s: ["jhsrat", "wrat", "edbrat"],
    a: { s: "rat", v: "fringe", c: "#161616", k: 3 } },
  { id: "rat-metal", f: "rat", n: "Pro Co RAT Big Box (metal knobs)", m: "ProCo Sound", yr: "summer to fall 1979", y: 1979, c: "USA", t: 3, p: "rat-fringe", r: "short run",
    lore: "The new logo with black metal knobs; fewer than about fifty were made.",
    h: "For a few months in 1979 the Big Box RAT had black metal knobs with its new logo. JHS puts the run at fewer than about fifty.",
    fl: ["The run size is an estimate.", "The drawing follows photos of the big box; the all-metal knobs come from the written history."], s: ["jhsrat", "edbrat"],
    a: { s: "rat", v: "metal", c: "#161616", k: 3 } },
  { id: "rat-jug", f: "rat", n: "Pro Co Juggernaut", m: "ProCo Sound", yr: "1979 to 1983", y: 1979, c: "USA", t: 2, p: "rat-fringe", r: "bass version",
    lore: "The RAT for bass, with a clean blend, an effects loop and a master volume.",
    h: "The Juggernaut was a bass RAT made from 1979 to 1983, with a mix control for the clean signal, an effects loop and a master volume, and no battery compartment. It was reissued in 2003.",
    fl: ["The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "edbjug"],
    a: { s: "rat", v: "jug", c: "#161616", k: 5 } },
  { id: "rat-filter", f: "rat", n: "Pro Co RAT Big Box (Filter)", m: "ProCo Sound", yr: "1981", y: 1981, c: "USA", t: 2, p: "rat-fringe", r: "revision",
    lore: "Tone became Filter, and turned the other way: clockwise now darkens the sound.",
    h: "In 1981 ProCo reversed the tone knob's wiring, so turning it clockwise made the sound darker, and renamed it Filter. The circuit values stayed the same.",
    fl: ["The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "edbrat"],
    a: { s: "rat", v: "filter", c: "#161616", k: 3 } },
  { id: "rat-white", f: "rat", n: "Pro Co RAT White Face", m: "ProCo Sound", yr: "1984", y: 1984, c: "USA", t: 2, p: "rat-filter", r: "smaller box",
    lore: "The RAT moves into the small, heavy box it still lives in.",
    h: "In 1984 the RAT moved to a smaller, heavier box with a white block logo. Electrically it was the same as the Filter Big Box.",
    fl: ["The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "gwrat", "edbrat"],
    a: { s: "rat", v: "wf", c: "#161616", k: 3 } },
  { id: "rat-black", f: "rat", n: "Pro Co RAT Black Face", m: "ProCo Sound", yr: "1986", y: 1986, c: "USA", t: 1, p: "rat-white", r: "new logo",
    lore: "A black logo with a thin white border, to fix screen-printing trouble.",
    h: "In 1986 the logo became black with a thin white border around white RAT letters, to fix problems with the screen printing. Nothing else changed.",
    fl: ["The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "edbrat"],
    a: { s: "rat", v: "black", c: "#161616", k: 3 } },
  { id: "rat-rat2", f: "rat", n: "Pro Co RAT2 (flat top)", m: "ProCo Sound", yr: "1988", y: 1988, c: "USA", t: 1, p: "rat-black", r: "added a light",
    lore: "The same circuit with an on/off light and labels that glow in the dark.",
    h: "The RAT2 added a status light and glow-in-the-dark labels to the same circuit, with the LM308 chip. The name stuck, and the RAT2 is still made.",
    u: "Kurt Cobain on Nevermind, Jeff Beck on Guitar Shop, and David Gilmour, Thom Yorke and Vernon Reid among many others.",
    fl: ["Year disputed: Wikipedia and JHS say 1988; Guitar World says the light and the RAT2 name came in 1986.", "The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "gwrat", "edbrat"],
    a: { s: "rat", v: "rat2", c: "#161616", k: 3 } },
  { id: "rat-turbo", f: "rat", n: "Pro Co TurboRAT", m: "ProCo Sound", yr: "1989 on", y: 1989, c: "USA", t: 0, p: "rat-rat2", r: "louder variant",
    lore: "Red LEDs in place of the clipping diodes, for more output and a boost-like feel.",
    h: "Gerry Carpenter's TurboRAT of 1989 swapped the silicon clipping diodes for red LEDs, which gave it more output and a boost-like response. It also brought in the sloped box.",
    fl: ["The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "edbrat"],
    a: { s: "rat", v: "turbo", c: "#161616", k: 3 } },
  { id: "rat-vri", f: "rat", n: "Pro Co Vintage RAT reissue", m: "ProCo Sound", yr: "1991 to 2005", y: 1991, c: "USA", t: 1, p: "rat-filter", r: "reissue",
    lore: "The 1981 circuit back in a big box, now with a battery door.",
    h: "From 1991 ProCo reissued the Big Box RAT with the circuit of the 1981 Filter model and a battery compartment. JHS dates the run to 2005.",
    fl: ["The drawing follows photos of the 1981 big box it copies; no photo of the reissue was checked."], s: ["wrat", "jhsrat"],
    a: { s: "rat", v: "filter", c: "#161616", k: 3 } },
  { id: "rat-roadkill", f: "rat", n: "Pro Co Roadkill", m: "ProCo Sound", yr: "1996 or 1997", y: 1996, c: "USA", t: 1, p: "rat-rat2", r: "store model",
    lore: "Made for Guitar Center, with a buffer in front and soft clipping inside.",
    h: "Gerry Carpenter's Roadkill added an input buffer and soft clipping alongside the hard clipping. It was made for Guitar Center, and JHS says until about 2001.",
    fl: ["Year disputed: Wikipedia says 1996, JHS says 1997.", "The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "edbrat"],
    a: { s: "plastic", v: "roadkill", c: "#1c1c1e", k: 3 } },
  { id: "rat-brat", f: "rat", n: "Pro Co BRAT", m: "ProCo Sound", yr: "1997", y: 1997, c: "USA", t: 2, p: "rat-roadkill", r: "renamed",
    lore: "A pink Roadkill, renamed when the Roadkill didn't sell as hoped.",
    h: "When demand for the Roadkill fell short, ProCo sold the same pedal in pink as the BRAT.",
    fl: ["Year from JHS; Wikipedia gives none.", "The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "edbrat"],
    a: { s: "rat", v: "brat", c: "#e05a9c", k: 3 } },
  { id: "rat-deuce", f: "rat", n: "Pro Co Deucetone RAT", m: "ProCo Sound", yr: "2002", y: 2002, c: "USA", t: 1, p: "rat-rat2", r: "two channels",
    lore: "Two RATs side by side that you can stack, each with three clipping modes.",
    h: "The Deucetone of 2002 put two RAT channels in one box, which can be stacked, each with three clipping modes. It came from the R2DU rack unit of the 1980s; ProCo's staff wanted a pedal rather than a rack reissue.",
    fl: ["Whether it is still made was not confirmed.", "The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "edbrat"],
    a: { s: "rat", v: "deuce", c: "#161616", k: 6 } },
  { id: "rat-ydr", f: "rat", n: "Pro Co You Dirty RAT", m: "ProCo Sound", yr: "2004", y: 2004, c: "USA", t: 0, p: "rat-deuce", r: "one mode alone",
    lore: "The Deucetone's Dirty RAT mode on its own, with germanium diodes.",
    h: "The You Dirty RAT of 2004 took one Deucetone mode as a pedal of its own, with germanium diodes for a more compressed sound.",
    fl: ["Whether it is still made was not confirmed.", "The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "edbrat"],
    a: { s: "rat", v: "ydr", c: "#161616", k: 3 } },
  { id: "rat-rat2s", f: "rat", n: "Pro Co RAT2 (sloped)", m: "ProCo Sound", yr: "2008 on", y: 2008, c: "China", t: 0, p: "rat-rat2", r: "made overseas",
    lore: "The RAT2 built in China, in the sloped box, with a newer chip.",
    h: "From 2008 the RAT2 was built at Neutrik's factory in China in the sloped box, with an OP07-type chip in place of the obsolete LM308. JHS says the two chips respond the same.",
    fl: ["Sources disagree on when the LM308 went: by 1996 (Wikipedia) or around 2005 (Guitar World).", "JHS describes the move to China between 2003 and 2005.", "The drawing follows photos of the RAT2 in the sloped box; no photo of a China-made one was checked."], s: ["wrat", "jhsrat", "gwrat"],
    a: { s: "rat", v: "rat2s", c: "#161616", k: 3 } },
  { id: "rat-wfri", f: "rat", n: "Pro Co White Face RAT reissue", m: "ProCo Sound", yr: "2010", y: 2010, c: "USA", t: 2, p: "rat-white", r: "reissue",
    lore: "A limited White Face reissue with old-stock LM308 chips.",
    h: "In 2010 ProCo reissued the 1984 White Face in a limited run with new old stock LM308 chips.",
    fl: ["Run size not found.", "The drawing follows photos of the 1980s White Face it copies; no photo of the reissue was checked."], s: ["wrat", "jhsrat"],
    a: { s: "rat", v: "wf", c: "#161616", k: 3 } },
  { id: "rat-lil", f: "rat", n: "Pro Co Lil' RAT", m: "ProCo Sound", yr: "2011 or 2021", y: 2011, c: "USA", t: 0, p: "rat-rat2", r: "mini",
    lore: "The RAT2 circuit in a narrow box with no battery.",
    h: "The Lil' RAT puts the RAT2 circuit in a narrow box, about two inches wide, with no battery.",
    fl: ["Year disputed: Wikipedia says 2011, JHS says 2021.", "The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "edblil"],
    a: { s: "rat", v: "lil", c: "#161616", k: 3 } },
  { id: "rat-fat", f: "rat", n: "Pro Co FAT RAT", m: "ProCo Sound", yr: "2014", y: 2014, c: "USA", t: 0, p: "rat-rat2", r: "expanded",
    lore: "A bass switch, a choice of clipping and a MOSFET option.",
    h: "The FAT RAT of 2014 added a \"Fat\" switch that extends the bass, selectable clipping and a MOSFET option. Its prototype was nicknamed the RAT Bastard.",
    fl: ["Whether it is still made was not confirmed.", "The drawing follows a photo of a real one."], s: ["wrat", "jhsrat", "edbrat"],
    a: { s: "rat", v: "fat", c: "#161616", k: 3 } }
);
})();

/* ---------- Mixed seasons (2026-12-19) ----------
   Every season now holds at least one family for each Battle of the Bands row (Drive, Fuzz, Effects),
   so a one-season tin still gives a playable deck and a real pedalboard. This replaces the season numbers above.
   Season 1: Tube Screamer, Fuzz Face, Wah, Delay. Season 2: Klon, RAT, Big Muff, Reverb.
   Rule for every new season: at least one family for each Battle row.
   Collections are saved by pedal, not by season, so moving a family between seasons loses nothing. */
(function () {
const P = window.PP, SEASON_OF = { ts: 1, ff: 1, wah: 1, dly: 1, kl: 2, rat: 2, bm: 2, rv: 2 };
for (const f of P.families) f.season = SEASON_OF[f.id] || f.season || 1;
P.season = "Season 2";
})();
