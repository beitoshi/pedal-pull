/* TRIAL ONLY, not part of the game. Blind Test: a riff plays through a hidden pedal and you name the pedal.
   The riffs are beitoshi's own dry takes. The Tube Screamer, Klon, RAT and Big Muff are captures of real pedals and
   the other eight are circuits modelled in code. All of them go into a capture of one real amp and its
   speakers and a little room, with no compressor. Every clip of a riff starts at the same instant and is equally loud, so the
   pedal can be stepped on and off while it plays. Who played what, and the licences: sfx/blind/CREDITS.txt. */
import { $, byId, keepFocus, redraw, S } from "./core.js";
import { buzz, SFX } from "./sound.js";
import { art } from "./pedal-art.js";
import { burst, RM } from "./box.js";

// name, the drawing it wears, what to listen for
const K = {
  ts: ["Tube Screamer", "ts808", "The lows thin out and the middle steps forward, with a soft, even breakup."],
  kl: ["Klon", "klon-gold", "The clean string stays underneath, with a harder edge on top."],
  bb: ["Bluesbreaker", "bb-original", "The gentlest drive here. The guitar opens up but still sounds like itself."],
  rat: ["RAT", "rat-white", "Hard, gritty clipping, tight lows and a rough middle."],
  bm: ["Big Muff", "bm-ram", "A thick wall of sustain with the middle scooped out."],
  ff: ["Fuzz Face", "ff-dallas", "Round and woolly, with the pick attack squashed flat."],
  oct: ["Octavia", "oct-tycobrahe", "A fuzz with a second voice an octave up. Single high notes show it best."],
  wah: ["Wah", "wah-gcb95", "A narrow band of sound that rocks from dark to bright and back."],
  ph: ["Phaser", "ph-p90script", "A slow swirl that moves through the sound."],
  ch: ["Chorus", "ch-ce2", "Like two guitars at once, very slightly out of tune with each other."],
  dl: ["Analog delay", "dly-dm2", "Repeats behind the notes, each one darker than the last."],
  rv: ["Spring reverb", "rv-63ri", "A wet, splashy tail with a metallic drip."]
};
const RIFFS = ["fuzz", "slow", "sixths", "offbeat", "punk", "surf", "shuffle", "arp", "loud", "funk", "stop", "long", "high"];
/* how far apart two pedals sound on each riff, in dB (measured). Far apart is easy, and two that measure under FAIR on
   the riff being played are never offered together, because nobody could tell them apart. */
const KS = ["ts", "kl", "bb", "rat", "bm", "ff", "oct", "wah", "ph", "ch", "dl", "rv"];
const FAR = {"fuzz":[[0.0,3.9,3.8,3.8,4.9,6.4,8.7,6.5,8.2,6.9,7.0,6.1],[3.9,0.0,4.3,4.0,6.3,8.4,10.0,5.4,7.5,6.0,6.3,5.3],[3.8,4.3,0.0,3.7,4.3,7.2,9.8,6.6,6.6,5.5,5.7,5.1],[3.8,4.0,3.7,0.0,6.4,7.6,9.1,6.5,7.5,6.3,6.9,5.5],[4.9,6.3,4.3,6.4,0.0,5.4,8.8,7.8,7.9,7.1,6.9,6.9],[6.4,8.4,7.2,7.6,5.4,0.0,6.2,9.2,10.5,9.7,9.7,9.0],[8.7,10.0,9.8,9.1,8.8,6.2,0.0,10.1,12.7,11.6,11.7,10.8],[6.5,5.4,6.6,6.5,7.8,9.2,10.1,0.0,7.7,6.1,7.0,6.3],[8.2,7.5,6.6,7.5,7.9,10.5,12.7,7.7,0.0,4.9,6.4,6.5],[6.9,6.0,5.5,6.3,7.1,9.7,11.6,6.1,4.9,0.0,5.4,5.2],[7.0,6.3,5.7,6.9,6.9,9.7,11.7,7.0,6.4,5.4,0.0,5.2],[6.1,5.3,5.1,5.5,6.9,9.0,10.8,6.3,6.5,5.2,5.2,0.0]],"slow":[[0.0,3.8,3.0,3.8,4.0,4.8,7.1,7.9,7.9,6.5,6.3,6.1],[3.8,0.0,4.3,5.5,5.4,6.9,8.5,6.5,7.4,5.8,5.8,5.7],[3.0,4.3,0.0,4.3,3.0,4.8,7.9,8.1,6.8,5.5,5.3,5.2],[3.8,5.5,4.3,0.0,6.0,5.3,6.4,8.4,8.3,7.1,7.6,6.7],[4.0,5.4,3.0,6.0,0.0,4.4,8.2,8.4,7.4,6.4,5.8,6.1],[4.8,6.9,4.8,5.3,4.4,0.0,6.1,9.3,9.2,8.4,8.0,7.7],[7.1,8.5,7.9,6.4,8.2,6.1,0.0,9.9,11.4,10.5,10.4,9.8],[7.9,6.5,8.1,8.4,8.4,9.3,9.9,0.0,8.4,7.6,7.9,7.4],[7.9,7.4,6.8,8.3,7.4,9.2,11.4,8.4,0.0,5.7,6.2,6.2],[6.5,5.8,5.5,7.1,6.4,8.4,10.5,7.6,5.7,0.0,5.3,5.1],[6.3,5.8,5.3,7.6,5.8,8.0,10.4,7.9,6.2,5.3,0.0,4.9],[6.1,5.7,5.2,6.7,6.1,7.7,9.8,7.4,6.2,5.1,4.9,0.0]],"sixths":[[0.0,4.3,3.2,4.8,4.5,5.1,7.3,8.0,8.0,6.7,6.4,6.5],[4.3,0.0,4.8,6.3,6.1,7.6,9.1,7.1,8.0,6.7,7.1,7.0],[3.2,4.8,0.0,4.4,4.6,4.8,7.4,8.0,7.2,6.0,6.5,6.3],[4.8,6.3,4.4,0.0,7.5,6.4,7.0,7.6,6.9,5.7,7.2,6.1],[4.5,6.1,4.6,7.5,0.0,4.9,7.9,9.3,9.4,8.3,7.5,8.3],[5.1,7.6,4.8,6.4,4.9,0.0,5.9,9.7,9.4,8.3,7.6,7.9],[7.3,9.1,7.4,7.0,7.9,5.9,0.0,10.3,10.7,9.5,9.2,9.0],[8.0,7.1,8.0,7.6,9.3,9.7,10.3,0.0,7.8,6.3,7.7,7.4],[8.0,8.0,7.2,6.9,9.4,9.4,10.7,7.8,0.0,5.4,7.6,6.6],[6.7,6.7,6.0,5.7,8.3,8.3,9.5,6.3,5.4,0.0,6.3,5.5],[6.4,7.1,6.5,7.2,7.5,7.6,9.2,7.7,7.6,6.3,0.0,5.4],[6.5,7.0,6.3,6.1,8.3,7.9,9.0,7.4,6.6,5.5,5.4,0.0]],"offbeat":[[0.0,3.5,3.0,5.0,5.9,4.3,7.0,7.1,7.4,6.0,8.2,7.3],[3.5,0.0,3.7,5.4,7.2,6.2,8.0,6.7,7.2,5.6,8.9,7.6],[3.0,3.7,0.0,3.7,6.8,5.1,7.3,6.6,5.6,4.5,8.4,7.0],[5.0,5.4,3.7,0.0,8.9,6.7,7.0,6.0,5.2,4.2,8.8,6.6],[5.9,7.2,6.8,8.9,0.0,5.0,8.6,8.5,9.8,8.7,9.1,9.2],[4.3,6.2,5.1,6.7,5.0,0.0,5.9,7.8,8.7,7.5,8.6,7.9],[7.0,8.0,7.3,7.0,8.6,5.9,0.0,7.8,9.6,8.3,9.2,7.8],[7.1,6.7,6.6,6.0,8.5,7.8,7.8,0.0,6.9,5.3,8.0,7.0],[7.4,7.2,5.6,5.2,9.8,8.7,9.6,6.9,0.0,4.0,9.0,7.5],[6.0,5.6,4.5,4.2,8.7,7.5,8.3,5.3,4.0,0.0,8.1,6.5],[8.2,8.9,8.4,8.8,9.1,8.6,9.2,8.0,9.0,8.1,0.0,8.3],[7.3,7.6,7.0,6.6,9.2,7.9,7.8,7.0,7.5,6.5,8.3,0.0]],"punk":[[0.0,3.5,2.9,3.7,4.4,5.4,7.5,6.9,7.5,6.1,6.0,5.1],[3.5,0.0,4.0,4.8,5.9,7.5,8.6,6.4,7.2,5.8,6.1,5.4],[2.9,4.0,0.0,4.1,3.9,5.9,8.5,7.3,6.4,5.2,5.5,4.9],[3.7,4.8,4.1,0.0,6.5,6.5,7.4,7.0,7.4,6.2,7.1,5.7],[4.4,5.9,3.9,6.5,0.0,4.6,8.4,7.9,7.5,6.5,5.9,6.3],[5.4,7.5,5.9,6.5,4.6,0.0,6.1,8.4,9.6,8.3,7.9,7.5],[7.5,8.6,8.5,7.4,8.4,6.1,0.0,8.7,11.5,10.1,9.9,9.1],[6.9,6.4,7.3,7.0,7.9,8.4,8.7,0.0,8.3,6.5,7.6,7.5],[7.5,7.2,6.4,7.4,7.5,9.6,11.5,8.3,0.0,5.3,6.8,7.0],[6.1,5.8,5.2,6.2,6.5,8.3,10.1,6.5,5.3,0.0,5.9,6.0],[6.0,6.1,5.5,7.1,5.9,7.9,9.9,7.6,6.8,5.9,0.0,5.7],[5.1,5.4,4.9,5.7,6.3,7.5,9.1,7.5,7.0,6.0,5.7,0.0]],"surf":[[0.0,3.7,3.8,3.5,4.8,6.3,8.5,6.5,8.2,6.6,7.0,5.6],[3.7,0.0,4.3,4.3,6.0,8.4,10.0,5.1,7.5,5.8,6.5,5.1],[3.8,4.3,0.0,4.1,3.5,6.7,9.5,6.3,6.5,5.2,5.5,4.8],[3.5,4.3,4.1,0.0,5.8,6.6,8.2,6.6,7.9,6.3,7.3,5.5],[4.8,6.0,3.5,5.8,0.0,5.7,9.0,7.1,7.4,6.4,6.0,5.9],[6.3,8.4,6.7,6.6,5.7,0.0,6.3,9.4,10.5,9.2,9.4,8.6],[8.5,10.0,9.5,8.2,9.0,6.3,0.0,10.6,12.8,11.4,11.6,10.6],[6.5,5.1,6.3,6.6,7.1,9.4,10.6,0.0,7.8,6.0,7.0,5.9],[8.2,7.5,6.5,7.9,7.4,10.5,12.8,7.8,0.0,5.4,6.2,6.4],[6.6,5.8,5.2,6.3,6.4,9.2,11.4,6.0,5.4,0.0,5.5,5.1],[7.0,6.5,5.5,7.3,6.0,9.4,11.6,7.0,6.2,5.5,0.0,5.3],[5.6,5.1,4.8,5.5,5.9,8.6,10.6,5.9,6.4,5.1,5.3,0.0]],"shuffle":[[0.0,3.9,3.2,3.9,4.5,5.0,6.9,7.9,7.9,6.0,6.1,5.7],[3.9,0.0,4.5,5.7,5.8,7.0,8.4,6.2,7.4,5.3,5.7,5.5],[3.2,4.5,0.0,4.3,3.3,4.5,7.3,8.1,6.9,5.2,5.3,4.9],[3.9,5.7,4.3,0.0,6.3,5.6,6.5,8.8,8.2,6.7,7.4,6.4],[4.5,5.8,3.3,6.3,0.0,4.4,7.6,8.9,7.6,6.3,5.7,6.0],[5.0,7.0,4.5,5.6,4.4,0.0,5.5,10.3,9.2,7.9,7.7,7.4],[6.9,8.4,7.3,6.5,7.6,5.5,0.0,11.0,11.0,9.7,9.7,9.1],[7.9,6.2,8.1,8.8,8.9,10.3,11.0,0.0,8.3,6.7,7.5,7.8],[7.9,7.4,6.9,8.2,7.6,9.2,11.0,8.3,0.0,5.5,6.1,6.2],[6.0,5.3,5.2,6.7,6.3,7.9,9.7,6.7,5.5,0.0,4.7,4.7],[6.1,5.7,5.3,7.4,5.7,7.7,9.7,7.5,6.1,4.7,0.0,4.5],[5.7,5.5,4.9,6.4,6.0,7.4,9.1,7.8,6.2,4.7,4.5,0.0]],"arp":[[0.0,3.9,3.1,4.0,4.1,5.2,7.0,7.9,7.2,6.0,5.8,5.5],[3.9,0.0,4.5,5.5,5.7,7.6,8.9,6.5,6.9,5.5,5.5,5.3],[3.1,4.5,0.0,4.3,3.5,5.1,7.5,8.3,6.4,5.3,5.2,4.9],[4.0,5.5,4.3,0.0,6.4,6.2,6.8,8.1,7.5,6.5,6.9,6.1],[4.1,5.7,3.5,6.4,0.0,4.4,7.8,9.0,7.2,6.5,5.9,6.2],[5.2,7.6,5.1,6.2,4.4,0.0,5.7,10.1,8.8,8.1,7.7,7.8],[7.0,8.9,7.5,6.8,7.8,5.7,0.0,10.6,10.5,9.8,9.6,9.2],[7.9,6.5,8.3,8.1,9.0,10.1,10.6,0.0,8.3,7.4,7.5,8.0],[7.2,6.9,6.4,7.5,7.2,8.8,10.5,8.3,0.0,5.5,5.9,6.1],[6.0,5.5,5.3,6.5,6.5,8.1,9.8,7.4,5.5,0.0,5.1,4.9],[5.8,5.5,5.2,6.9,5.9,7.7,9.6,7.5,5.9,5.1,0.0,5.0],[5.5,5.3,4.9,6.1,6.2,7.8,9.2,8.0,6.1,4.9,5.0,0.0]],"loud":[[0.0,3.5,3.3,3.9,4.2,5.3,7.6,7.2,8.2,7.1,6.6,6.2],[3.5,0.0,3.7,4.4,5.6,7.5,9.1,5.2,7.2,5.9,5.8,5.0],[3.3,3.7,0.0,4.0,4.0,6.6,9.4,6.9,6.6,5.5,5.0,4.7],[3.9,4.4,4.0,0.0,6.3,6.7,8.0,7.1,7.6,6.5,6.6,5.5],[4.2,5.6,4.0,6.3,0.0,4.9,8.7,8.0,7.7,7.1,6.1,6.6],[5.3,7.5,6.6,6.7,4.9,0.0,5.9,9.8,10.2,9.6,9.0,8.9],[7.6,9.1,9.4,8.0,8.7,5.9,0.0,10.5,12.4,11.6,11.3,10.9],[7.2,5.2,6.9,7.1,8.0,9.8,10.5,0.0,7.6,6.5,6.9,6.3],[8.2,7.2,6.6,7.6,7.7,10.2,12.4,7.6,0.0,5.1,5.7,5.7],[7.1,5.9,5.5,6.5,7.1,9.6,11.6,6.5,5.1,0.0,4.8,4.7],[6.6,5.8,5.0,6.6,6.1,9.0,11.3,6.9,5.7,4.8,0.0,4.5],[6.2,5.0,4.7,5.5,6.6,8.9,10.9,6.3,5.7,4.7,4.5,0.0]],"funk":[[0.0,3.9,3.2,5.1,4.8,5.0,7.1,7.6,7.9,6.9,5.9,6.0],[3.9,0.0,4.3,5.9,6.4,7.1,8.3,7.1,7.7,6.3,5.9,6.3],[3.2,4.3,0.0,4.9,4.5,5.3,7.9,7.7,6.6,5.6,5.1,5.5],[5.1,5.9,4.9,0.0,7.6,6.9,6.6,7.2,7.4,6.4,7.2,6.5],[4.8,6.4,4.5,7.6,0.0,4.4,8.2,8.2,8.3,7.9,6.2,7.0],[5.0,7.1,5.3,6.9,4.4,0.0,6.2,8.6,9.3,8.8,7.4,7.4],[7.1,8.3,7.9,6.6,8.2,6.2,0.0,8.7,10.7,9.9,9.4,8.8],[7.6,7.1,7.7,7.2,8.2,8.6,8.7,0.0,8.4,7.3,7.8,7.5],[7.9,7.7,6.6,7.4,8.3,9.3,10.7,8.4,0.0,5.3,6.5,6.9],[6.9,6.3,5.6,6.4,7.9,8.8,9.9,7.3,5.3,0.0,5.8,6.0],[5.9,5.9,5.1,7.2,6.2,7.4,9.4,7.8,6.5,5.8,0.0,6.0],[6.0,6.3,5.5,6.5,7.0,7.4,8.8,7.5,6.9,6.0,6.0,0.0]],"stop":[[0.0,3.4,3.0,4.0,4.5,6.7,8.9,8.1,7.7,6.5,6.5,6.4],[3.4,0.0,3.9,4.3,6.0,8.5,10.0,7.6,7.3,6.0,6.4,6.6],[3.0,3.9,0.0,3.7,4.0,7.4,9.9,8.1,6.3,5.4,5.7,5.8],[4.0,4.3,3.7,0.0,6.4,8.0,9.4,8.0,7.3,6.3,7.1,6.6],[4.5,6.0,4.0,6.4,0.0,5.6,9.2,8.1,7.1,6.4,6.0,6.3],[6.7,8.5,7.4,8.0,5.6,0.0,6.2,8.7,10.3,9.4,8.9,8.1],[8.9,10.0,9.9,9.4,9.2,6.2,0.0,9.4,12.4,11.5,11.3,10.3],[8.1,7.6,8.1,8.0,8.1,8.7,9.4,0.0,8.3,7.1,8.2,7.7],[7.7,7.3,6.3,7.3,7.1,10.3,12.4,8.3,0.0,4.8,6.1,6.7],[6.5,6.0,5.4,6.3,6.4,9.4,11.5,7.1,4.8,0.0,5.4,5.6],[6.5,6.4,5.7,7.1,6.0,8.9,11.3,8.2,6.1,5.4,0.0,5.4],[6.4,6.6,5.8,6.6,6.3,8.1,10.3,7.7,6.7,5.6,5.4,0.0]],"long":[[0.0,3.2,3.1,4.3,4.7,6.3,7.7,7.5,6.0,5.4,5.4,5.2],[3.2,0.0,3.6,4.5,5.6,7.5,8.2,6.7,5.6,4.8,5.2,5.0],[3.1,3.6,0.0,4.2,4.6,6.7,8.3,7.7,5.7,5.0,5.5,5.1],[4.3,4.5,4.2,0.0,6.3,7.1,6.7,6.2,4.4,4.0,5.4,4.0],[4.7,5.6,4.6,6.3,0.0,5.4,8.4,7.8,6.5,6.4,6.4,6.2],[6.3,7.5,6.7,7.1,5.4,0.0,6.6,9.1,8.1,8.2,8.1,7.6],[7.7,8.2,8.3,6.7,8.4,6.6,0.0,7.8,7.9,8.1,8.4,7.6],[7.5,6.7,7.7,6.2,7.8,9.1,7.8,0.0,5.1,5.3,6.7,5.5],[6.0,5.6,5.7,4.4,6.5,8.1,7.9,5.1,0.0,3.5,5.2,3.9],[5.4,4.8,5.0,4.0,6.4,8.2,8.1,5.3,3.5,0.0,5.2,4.0],[5.4,5.2,5.5,5.4,6.4,8.1,8.4,6.7,5.2,5.2,0.0,4.7],[5.2,5.0,5.1,4.0,6.2,7.6,7.6,5.5,3.9,4.0,4.7,0.0]],"high":[[0.0,3.4,2.7,3.5,3.7,6.0,8.6,8.0,6.5,6.3,5.6,6.8],[3.4,0.0,3.7,4.0,5.2,7.6,8.8,6.7,5.6,5.3,5.0,6.0],[2.7,3.7,0.0,3.1,4.2,6.1,8.6,7.9,6.1,5.9,5.4,6.5],[3.5,4.0,3.1,0.0,5.1,6.6,7.4,7.0,5.2,4.9,4.8,5.4],[3.7,5.2,4.2,5.1,0.0,5.8,8.7,7.9,6.6,6.5,6.1,6.8],[6.0,7.6,6.1,6.6,5.8,0.0,7.5,10.3,9.0,8.9,8.5,9.1],[8.6,8.8,8.6,7.4,8.7,7.5,0.0,8.6,7.8,7.8,8.4,7.7],[8.0,6.7,7.9,7.0,7.9,10.3,8.6,0.0,4.7,3.9,5.5,3.9],[6.5,5.6,6.1,5.2,6.6,9.0,7.8,4.7,0.0,3.1,4.5,3.8],[6.3,5.3,5.9,4.9,6.5,8.9,7.8,3.9,3.1,0.0,4.1,3.1],[5.6,5.0,5.4,4.8,6.1,8.5,8.4,5.5,4.5,4.1,0.0,4.3],[6.8,6.0,6.5,5.4,6.8,9.1,7.7,3.9,3.8,3.1,4.3,0.0]]};
const FAIR = 3.2;
/* and a pedal is never the answer on a riff where it measures that close to the bare amp */
const QUIET = {"offbeat": ["ch"], "long": ["ph", "ch", "rv"], "high": ["ch"]};
const ROUNDS = 5;
const pickN = (a, n) => {
  const b = a.slice(),
    o = [];
  while (o.length < n && b.length) o.push(b.splice(Math.floor(Math.random() * b.length), 1)[0]);
  return o;
};
/* a set: five pedals, five riffs, each round's wrong answers closer to the right one than the last */
let heard = []; // the last ten riffs rest, so a second set plays others
function deal(last = []) {
  const riffs = pickN(RIFFS.filter(r => !heard.includes(r)), ROUNDS);
  let ans;
  do ans = pickN(KS.filter(k => !last.includes(k)), ROUNDS);
  while (ans.some((k, i) => (QUIET[riffs[i]] || []).includes(k)));
  heard = [...riffs, ...heard].slice(0, RIFFS.length - ROUNDS);
  return ans.map((k, i) => {
    const d = (a, b) => FAR[riffs[i]][KS.indexOf(a)][KS.indexOf(b)];
    const near = KS.filter(x => x !== k && d(k, x) >= FAIR).sort((a, b) => d(k, a) - d(k, b));
    const pool = pickN([near.slice(5), near.slice(3), near.slice(1, 7), near.slice(0, 6), near.slice(0, 5)][i], 99);
    const wrong = [];
    for (const x of [...pool, ...near]) if (wrong.length < 3 && wrong.every(w => w !== x && d(w, x) >= FAIR)) wrong.push(x);
    return { k, riff: riffs[i], opts: pickN([k, ...wrong], 4) };
  });
}

/* ---------- the player: the clean guitar and one pedal run side by side, and stepping on the pedal crosses over ---------- */
let AC = null;
const files = {};
const load = n =>
  (files[n] =
    files[n] ||
    fetch(`sfx/blind/${n}.mp3`)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then(b => new Promise((ok, no) => ctx().decodeAudioData(b, ok, no)))
      .catch(e => {
        delete files[n];
        throw e;
      }));
function ctx() {
  if (!AC) {
    // a listening game should be heard with the phone's silent switch on
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
    } catch {}
    AC = new (window.AudioContext || window.webkitAudioContext)();
  }
  return AC;
}
const V = { on: true, playing: false, t0: 0, at: 0, len: 1, src: [], g: null };
const pos = () => (V.playing ? Math.max(0, AC.currentTime - V.t0) % V.len : V.at);
function halt(soft = 0.012) {
  V.at = pos();
  V.playing = false;
  V.src.forEach(s => {
    s.g.gain.setTargetAtTime(0, AC.currentTime, soft);
    s.n.stop(AC.currentTime + soft * 6);
  });
  V.src = [];
}
function start(bufs, at) {
  halt();
  const t = AC.currentTime + 0.03;
  V.len = Math.min(bufs[0].duration, bufs[1].duration);
  V.at = at % V.len;
  V.t0 = t - V.at;
  V.src = bufs.map((b, i) => {
    const n = AC.createBufferSource(),
      g = AC.createGain();
    n.buffer = b;
    n.loop = true;
    n.loopEnd = V.len;
    g.gain.value = 0;
    g.gain.setTargetAtTime((i === 1) === V.on ? 1 : 0, t, 0.006);
    n.connect(g).connect(AC.destination);
    n.start(t, V.at);
    return { n, g };
  });
  V.playing = true;
}
const cross = () => V.src.forEach((s, i) => s.g.gain.setTargetAtTime((i === 1) === V.on ? 1 : 0, AC.currentTime, 0.008));

/* the end of a set: a soft strum, two chords, or the whole climb for five out of five, after the riff has faded out */
let last = null;
function hushEnd() {
  if (!last) return;
  last.g.gain.setTargetAtTime(0, AC.currentTime, 0.06);
  last.n.stop(AC.currentTime + 0.4);
  last = null;
}
async function finish(right) {
  const mine = (last = { n: { stop() {} }, g: { gain: { setTargetAtTime() {} } } });
  const at = AC.currentTime + 0.3;
  const b = await load(right === ROUNDS ? "end_top" : right > 1 ? "end_mid" : "end_low").catch(() => null);
  if (!b || last !== mine || S.mute) return;
  const n = AC.createBufferSource(),
    g = AC.createGain();
  n.buffer = b;
  n.connect(g).connect(AC.destination);
  n.start(Math.max(at, AC.currentTime));
  last = { n, g };
}

export function blindUI() {
  const A = document.createElement("div");
  A.id = "blArena";
  A.hidden = true;
  A.tabIndex = -1;
  A.setAttribute("role", "region");
  A.setAttribute("aria-label", "Blind Test trial");
  document.body.appendChild(A);
  keepFocus(A);
  let set = deal(),
    i = 0,
    got = [],
    hear = "", // after the answer: which option is playing
    end = false,
    busy = false,
    bad = false,
    best = 0;
  const R = () => set[i],
    guessed = () => got[i];
  const now = () => (guessed() ? hear || R().k : R().k);

  async function sound(from = 0) {
    ctx().resume(); // inside the tap, which is when iPhones allow sound to start
    const r = R(),
      k = now(),
      wait = setTimeout(() => {
        busy = true;
        render();
      }, 250);
    try {
      const b = await Promise.all([load(`${r.riff}_clean`), load(`${r.riff}_${k}`)]);
      if (A.hidden || end || r !== R() || k !== now()) return;
      bad = false;
      start(b, from);
    } catch {
      bad = true;
    } finally {
      clearTimeout(wait);
      busy = false;
      render();
    }
  }
  // the next round loads while this one is being played
  const ahead = () => set.slice(i, i + 2).forEach(r => ["clean", r.k].forEach(k => load(`${r.riff}_${k}`).catch(() => {})));

  const box = (r, open) =>
    `<button class="blbox${V.playing ? " play" : ""}${V.on ? " lit" : ""}${open ? " open" : ""}" id="blPedal" aria-pressed="${V.playing && V.on}" ` +
    `aria-label="${V.playing ? (V.on ? "Pedal on. Tap for the clean guitar" : "Clean guitar. Tap for the pedal") : "Play the riff"}">` +
    (open
      ? `<span class="blart">${art(byId[K[now()][1]])}</span>`
      : `<span class="blcase"><i class="blk"></i><i class="blk"></i><i class="blk"></i><b>?</b><i class="blfs"></i></span>`) +
    `<i class="blled"></i></button>`;
  function render() {
    const on = location.hash === "#gigs";
    A.hidden = !on;
    document.body.classList.toggle("gigon", on);
    if (!on) return;
    if (end) return renderEnd();
    const r = R(),
      g = guessed(),
      ok = g && g === r.k;
    const say = bad
      ? "The sound didn't load. Tap the pedal to try again."
      : busy
        ? "Tuning up…"
        : !V.playing
          ? g
            ? "Tap the pedal to hear it again."
            : "Tap the pedal to hear the riff."
          : V.on
            ? `<b>${g ? K[now()][0] : "Pedal on"}.</b> Tap it for the clean guitar.`
            : `<b>Pedal off.</b> This is the clean guitar.`;
    redraw(
      A,
      `<div class="blmain"><div class="gatop"><a class="btn small ghost" href="#play">Leave</a><span class="gard">Blind test · ${i + 1} of ${ROUNDS}</span>` +
        `<span class="bldots" aria-label="${got.filter((x, j) => x === set[j].k).length} right so far">${set
          .map((s, j) => `<i class="${got[j] ? (got[j] === s.k ? "ok" : "no") : j === i ? "now" : ""}"></i>`)
          .join("")}</span></div>` +
        `<div class="blstage">${box(r, !!g)}<p class="blsay" id="blSay" role="status">${say}</p>` +
        `<div class="blbar"><button class="btn small ghost" id="blStop">${V.playing ? "Pause" : "Play"}</button>` +
        `<span class="bltrack"><i id="blPos"></i></span></div></div>` +
        (g
          ? `<div class="blnote ${ok ? "ok" : "no"}"><b>${ok ? "Yes, it's the " : "It was the "}${K[r.k][0]}.</b> ${K[r.k][2]}</div>`
          : `<p class="blask">Which pedal is it?</p>`) +
        `<div class="blopts">${r.opts
          .map(k => {
            const c = g ? (k === r.k ? " right" : k === g ? " wrong" : " rest") : "";
            return (
              `<button class="blopt${c}${g && now() === k && V.playing ? " hear" : ""}" data-k="${k}" aria-label="${K[k][0]}${
                g ? (k === r.k ? ", the right answer" : k === g ? ", your guess" : "") + ". Tap to hear it" : ""
              }"><span class="gart">${art(byId[K[k][1]])}</span><b>${K[k][0]}</b></button>`
            );
          })
          .join("")}</div>` +
        `<div class="gaact">${
          g
            ? `<button class="btn" id="blNext">${i + 1 < ROUNDS ? "Next sound" : "See how you did"}</button>`
            : `<p class="blfoot">Only the pedal changes. The rest stays the same.</p>`
        }</div></div>`,
      g ? "#blNext" : ""
    );
  }
  function renderEnd() {
    const n = got.filter((x, j) => x === set[j].k).length,
      stars = n >= 5 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0;
    redraw(
      A,
      `<div class="blmain"><div class="gatop"><a class="btn small ghost" href="#play">Leave</a><span class="gard">Blind test</span><span class="bldots"></span></div>` +
        `<div class="blend"><span class="gstars" aria-label="${stars} of 3 stars">${[0, 1, 2].map(j => `<i class="${j < stars ? "on" : ""}"></i>`).join("")}</span>` +
        `<b class="gfinal">${n} of ${ROUNDS}</b><p>${["Tough set. The hints after each sound are the way in.", "Tough set. The hints after each sound are the way in.", "A good start. The last rounds are the close calls.", "Nice ears. The last rounds are the close calls.", "One away from a clean sweep.", "All five. Golden ears."][n]}</p>` +
        `<ul>${set
          .map((s, j) => `<li class="${got[j] === s.k ? "ok" : "no"}"><span class="gart">${art(byId[K[s.k][1]])}</span><b>${K[s.k][0]}</b><small>${got[j] === s.k ? "Right" : "You said " + K[got[j]][0]}</small></li>`)
          .join("")}</ul></div><div class="gaact"><button class="btn" id="blAgain">Another set</button></div></div>`,
      "#blAgain"
    );
    return stars;
  }
  A.addEventListener("click", e => {
    const hit = s => e.target.closest(s);
    if (hit("#blPedal")) {
      buzz(8);
      if (!V.playing) {
        V.on = true;
        SFX.stomp();
        return sound(V.at);
      }
      V.on = !V.on;
      SFX.stomp();
      cross();
      return render();
    }
    if (hit("#blStop")) {
      SFX.ui("press");
      if (V.playing) {
        halt();
        return render();
      }
      return sound(V.at);
    }
    const o = hit(".blopt");
    if (o) {
      const k = o.dataset.k;
      if (!guessed()) {
        got[i] = k;
        hear = R().k;
        V.on = true;
        if (k === R().k) {
          SFX.pop();
          buzz(12);
        } else {
          SFX.wrong();
          buzz(15);
        }
        R().opts.forEach(x => load(`${R().riff}_${x}`).catch(() => {}));
        if (V.playing) cross();
        render();
        return V.playing ? undefined : sound(0);
      }
      hear = k;
      V.on = true;
      return sound(pos());
    }
    if (hit("#blNext")) {
      halt(i + 1 < ROUNDS ? 0.012 : 0.05);
      V.at = 0;
      V.on = true;
      hear = "";
      SFX.ui("press");
      if (i + 1 < ROUNDS) {
        i++;
        ahead();
        if (i + 1 === ROUNDS) ["low", "mid", "top"].forEach(x => load("end_" + x).catch(() => {}));
        sound(0);
        return render();
      }
      end = true;
      const s = renderEnd();
      finish(got.filter((x, j) => x === set[j].k).length);
      if (s === 3 && !RM.matches) burst("var(--t4)");
      return;
    }
    if (hit("#blAgain")) {
      hushEnd();
      set = deal(set.slice(-2).map(x => x.k));
      i = 0;
      got = [];
      end = false;
      SFX.ui("press");
      ahead();
      sound(0);
      render();
    }
  });
  const tick = () => {
    if (A.hidden) return;
    const p = $("#blPos");
    if (p) p.style.transform = `scaleX(${pos() / V.len})`;
    requestAnimationFrame(tick);
  };
  const show = () => {
    render();
    if (!A.hidden) {
      ahead();
      requestAnimationFrame(tick);
    }
  };
  window.renderGigs = show;
  window.gigSummary = () => null;
  window.blindState = () => ({ set, i, got, V }); // for the checks
  const quiet = () => {
    hushEnd();
    if (V.playing) {
      halt();
      if (!A.hidden) render();
    }
  };
  addEventListener("hashchange", () => {
    if (location.hash !== "#gigs") {
      quiet();
      A.hidden = true;
      document.body.classList.remove("gigon");
    }
  });
  document.addEventListener("visibilitychange", () => document.hidden && quiet());
  if (location.hash === "#gigs") show();
}
