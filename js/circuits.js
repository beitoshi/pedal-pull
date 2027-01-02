/* Pedal Pull: internal wiring & EE data for all 195 pedals across 15 canonical archetypes.
   Generated from the verified Pedal Pull Circuit View handoff pack (07-circuits-seed.json).
   Every fact links back to sourced references; proprietary/gooped units are marked seal: 1. */
export const CIRCUITS = {
  archetypes: {
    "ts-soft-clip": {
      id: "ts-soft-clip",
      name: "TS-Style Soft Clip",
      kind: "analog",
      defaultScope: "soft-clip",
      scopeParam: "DRIVE",
      stages: [
        {
          id: "in",
          label: "Input\nBuffer",
          role: "Buffer",
          edgeIn: "Hi-Z",
          plain: "High-impedance emitter follower prevents guitar pickups from losing treble.",
          ee: "Common-collector NPN buffer (2SC1815 / 2N5088 class).",
          parts: ["Q1: NPN emitter follower"],
          refs: ["opamp"]
        },
        {
          id: "clip",
          label: "Soft Clip\nOp-Amp",
          role: "Core Stage",
          edgeIn: "~720 Hz HPF",
          plain:
            "Op-amp feedback diodes gently round waveform peaks while letting lows stay cleaner, creating the signature mid-hump.",
          ee: "Non-inverting dual op-amp (JRC4558D / TA75558) with anti-parallel Si diodes + 51 pF stability cap.",
          parts: ["IC1A: JRC4558D", "D1/D2: 2× Si", "C3: 47 nF"],
          refs: ["opamp", "diodes", "hpcap"]
        },
        {
          id: "tone",
          label: "Active\nTone",
          role: "Tone",
          edgeIn: "Tilt LPF",
          plain: "Single knob tilts highs up or down smoothly after clipping.",
          ee: "Active RC tone network on second half of dual op-amp.",
          parts: ["IC1B: Active tilt", "20kW pot"],
          refs: ["tone"]
        },
        {
          id: "out",
          label: "Output\nBuffer",
          role: "Buffer",
          edgeIn: "Lo-Z",
          plain: "Drives long cable runs and pedals downstream without treble loss.",
          ee: "Second NPN emitter follower + output divider (TS808 100 Ω/10 kΩ vs. TS9 470 Ω/100 kΩ).",
          parts: ["Q2: NPN buffer", "R_out divider"],
          refs: ["tone"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 18, y: 80, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [18, 80],
              [42, 80]
            ]
          },
          { t: "c", x: 52, y: 80 },
          {
            t: "w",
            pts: [
              [62, 80],
              [108, 80]
            ]
          },
          { t: "op", x: 124, y: 73 },
          {
            t: "w",
            pts: [
              [94, 66],
              [108, 66]
            ]
          },
          { t: "dot", x: 94, y: 66 },
          {
            t: "w",
            pts: [
              [94, 66],
              [94, 34],
              [110, 34]
            ]
          },
          { t: "d2", x: 123, y: 34 },
          {
            t: "w",
            pts: [
              [136, 34],
              [156, 34],
              [156, 73]
            ]
          },
          { t: "dot", x: 156, y: 73 },
          {
            t: "w",
            pts: [
              [94, 66],
              [94, 96]
            ]
          },
          { t: "r", x: 94, y: 110, v: true },
          { t: "c", x: 94, y: 128, v: true },
          { t: "gnd", x: 94, y: 138 },
          {
            t: "w",
            pts: [
              [140, 73],
              [176, 73]
            ]
          },
          { t: "pot", x: 190, y: 73 },
          {
            t: "w",
            pts: [
              [204, 73],
              [238, 73]
            ]
          },
          { t: "c", x: 190, y: 108, v: true },
          {
            t: "w",
            pts: [
              [190, 80],
              [190, 98]
            ]
          },
          { t: "gnd", x: 190, y: 118 },
          { t: "port", x: 238, y: 73, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 123, y: 12, l: "D1 / D2 · Soft Clip", sm: true },
          { t: "txt", x: 124, y: 103, l: "IC1A", sm: true },
          { t: "txt", x: 64, y: 114, l: "4.7k", sm: true },
          { t: "txt", x: 64, y: 131, l: "47nF", sm: true },
          { t: "txt", x: 190, y: 55, l: "TONE", sm: true }
        ],
        hotspots: [
          {
            id: "diodes",
            title: "D1 / D2 · Clipping Diodes",
            plain:
              "Placed in the op-amp feedback loop, these diodes round off peaks gently instead of slamming into a flat wall.",
            ee: "Anti-parallel 1S1588/1N4148 Si diodes (Vf ≈ 0.65V) give symmetrical soft clipping.",
            parts: ["D1/D2: 2× Si (sym)", "C: 51 pF stability"],
            x: 100,
            y: 19,
            w: 46,
            h: 32
          },
          {
            id: "opamp",
            title: "IC1A · Gain Op-Amp",
            plain: "Boosts guitar signal up to ~100× across upper mids; its slight slew limit keeps high notes smooth.",
            ee: "Non-inverting dual op-amp (JRC4558D / TA75558 family).",
            parts: ["IC1: JRC4558D / TA75558"],
            x: 102,
            y: 54,
            w: 46,
            h: 38
          },
          {
            id: "hpcap",
            title: "RC Leg · ~720 Hz High-Pass",
            plain: "Rolls off deep bass inside the gain loop so low strings stay tight instead of turning muddy.",
            ee: "4.7 kΩ series with 47 nF to ground sets fc ≈ 720 Hz.",
            parts: ["R: 4.7 kΩ", "C: 47 nF"],
            x: 74,
            y: 94,
            w: 40,
            h: 46
          },
          {
            id: "tone",
            title: "Tone · Active RC Tilt",
            plain: "Smoothly blends between warm rounded highs and biting upper-mid cut.",
            ee: "20kW tone network driving the second half of the dual op-amp.",
            parts: ["20kW pot", "LPF / HPF cap"],
            x: 170,
            y: 56,
            w: 42,
            h: 52
          }
        ]
      }
    },
    "klon-blend": {
      id: "klon-blend",
      name: "Klon Clean-Blend Overdrive",
      kind: "analog",
      defaultScope: "blend-clip",
      scopeParam: "GAIN / MIX",
      stages: [
        {
          id: "power",
          label: "Charge\nPump",
          role: "Power",
          edgeIn: "9V → +18/-9V",
          plain: "Doubles and inverts a 9V supply internally for huge clean headroom.",
          ee: "MAX1044 / ICL7660 / TC1044SCPA generating +18V and -9V split rails.",
          parts: ["MAX1044 / TC1044SCPA"],
          refs: ["pump"]
        },
        {
          id: "buf",
          label: "Input\nBuffer",
          role: "Buffer",
          edgeIn: "1 MΩ Hi-Z",
          plain: "Always-on buffer keeps guitar chime intact even when bypassed.",
          ee: "TL072 JFET op-amp unity-gain buffer.",
          parts: ["IC1A: TL072"],
          refs: ["sum"]
        },
        {
          id: "split",
          label: "Dual-Gang\nBlend",
          role: "Core Stage",
          edgeIn: "Clean + Dirt",
          plain: "One Gain knob simultaneously turns down clean dry signal and turns up the clipped branch.",
          ee: "Dual-gang potentiometer cross-fading dry treble path and gain branch.",
          parts: ["Dual-gang Gain pot"],
          refs: ["dualpot"]
        },
        {
          id: "clip",
          label: "Ge Clip\n+ Sum",
          role: "Clipping",
          edgeIn: "Vf ≈ 0.35V",
          plain: "Germanium diodes clip the dirt branch warmly before mixing back with pristine dry guitar.",
          ee: "Anti-parallel 1N34A/D9E Ge diodes feeding TL072 summing amp.",
          parts: ["2× Ge diodes", "TL072 sum"],
          refs: ["diodes", "sum"]
        },
        {
          id: "tone",
          label: "Active\nTreble",
          role: "Tone",
          edgeIn: "± Shelf",
          plain: "Active high-frequency shelf balances bite cleanly.",
          ee: "Active shelving treble control + low-Z output.",
          parts: ["Active treble EQ"],
          refs: ["sum"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "ic", x: 128, y: 24, w: 72, h: 24, l: "CHARGE PUMP" },
          { t: "vcc", x: 80, y: 24, l: "9V" },
          {
            t: "w",
            pts: [
              [80, 24],
              [92, 24]
            ]
          },
          {
            t: "w",
            pts: [
              [164, 24],
              [188, 24]
            ]
          },
          { t: "txt", x: 204, y: 27, l: "+18/-9V", sm: true },
          { t: "port", x: 18, y: 92, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [18, 92],
              [50, 92]
            ]
          },
          { t: "dot", x: 50, y: 92 },
          {
            t: "w",
            pts: [
              [50, 92],
              [50, 68],
              [80, 68]
            ]
          },
          { t: "pot", x: 94, y: 68 },
          {
            t: "w",
            pts: [
              [108, 68],
              [166, 68],
              [166, 86]
            ]
          },
          {
            t: "w",
            pts: [
              [50, 92],
              [50, 112],
              [72, 112]
            ]
          },
          { t: "op", x: 88, y: 112 },
          {
            t: "w",
            pts: [
              [104, 112],
              [128, 112]
            ]
          },
          { t: "d2", x: 128, y: 126, v: true },
          { t: "gnd", x: 128, y: 139 },
          {
            t: "w",
            pts: [
              [128, 112],
              [150, 112],
              [150, 98],
              [166, 98]
            ]
          },
          { t: "op", x: 182, y: 92 },
          {
            t: "w",
            pts: [
              [198, 92],
              [238, 92]
            ]
          },
          { t: "port", x: 238, y: 92, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 94, y: 54, l: "DRY BLEND", sm: true },
          { t: "txt", x: 128, y: 103, l: "Ge", sm: true },
          { t: "txt", x: 182, y: 122, l: "SUM + EQ", sm: true }
        ],
        hotspots: [
          {
            id: "pump",
            title: "Charge Pump · +18V / -9V",
            plain: "Steps a single 9V supply into doubled split rails for huge clean headroom before clipping.",
            ee: "MAX1044 / ICL7660 / TC1044SCPA voltage doubler & inverter.",
            parts: ["MAX1044 / TC1044SCPA"],
            x: 86,
            y: 10,
            w: 84,
            h: 32
          },
          {
            id: "dualpot",
            title: "Dual-Gang Gain Blend",
            plain:
              "One knob cross-fades: turning Gain up fades pristine dry signal down while boosting the clipped branch.",
            ee: "Dual-gang potentiometer simultaneously balancing clean & dirt paths.",
            parts: ["Dual-gang 100k Gain"],
            x: 74,
            y: 52,
            w: 42,
            h: 34
          },
          {
            id: "diodes",
            title: "Ge Clipping Diodes",
            plain:
              "Low-voltage germanium diodes round off the dirt branch smoothly while dry guitar preserves pick attack.",
            ee: "Anti-parallel 1N34A / D9E (Vf ≈ 0.35V) shunt clipping.",
            parts: ["2× Ge diodes"],
            x: 108,
            y: 106,
            w: 40,
            h: 42
          },
          {
            id: "sum",
            title: "TL072 Summing & Treble",
            plain: "Recombines the clean and clipped signals and applies an active treble shelf.",
            ee: "TL072 JFET summing amplifier + active high-shelf EQ.",
            parts: ["TL072 op-amp"],
            x: 162,
            y: 72,
            w: 44,
            h: 44
          }
        ]
      }
    },
    "rat-hard-clip": {
      id: "rat-hard-clip",
      name: "RAT Hard-Clip Distortion",
      kind: "analog",
      defaultScope: "hard-clip",
      scopeParam: "DISTORTION",
      stages: [
        {
          id: "in",
          label: "Input\nFilter",
          role: "Input",
          edgeIn: "Hi-Z",
          plain: "Blocks DC and stray radio interference before high gain.",
          ee: "22 nF / 1 MΩ RC input conditioning.",
          parts: ["22 nF / 1 MΩ"],
          refs: ["opamp"]
        },
        {
          id: "gain",
          label: "Op-Amp\nGain",
          role: "Core Stage",
          edgeIn: "LM308 / OP07",
          plain: "Huge gain from a slow-slew op-amp gives thick sustain without brittle fizz.",
          ee: "Single non-inverting op-amp (LM308N 0.3 V/µs or OP07DP) with 30 pF comp cap.",
          parts: ["LM308N / OP07DP", "30 pF comp"],
          refs: ["opamp"]
        },
        {
          id: "clip",
          label: "Hard\nClip",
          role: "Clipping",
          edgeIn: "To GND",
          plain: "Shunt diodes slice peaks sharply — Si (crunch), LED (loud/open), or Ge (compressed fuzz).",
          ee: "Anti-parallel shunt diodes to ground (1N914 / LED / 1N34A).",
          parts: ["D1/D2 shunt clip"],
          refs: ["diodes"]
        },
        {
          id: "filter",
          label: "Filter\nLPF",
          role: "Tone",
          edgeIn: "Passive Cut",
          plain: "Clockwise turns highs DOWN to tame bite into bright amps.",
          ee: "Reverse-wired passive RC low-pass filter (100k pot + 3.3 nF).",
          parts: ["100k reverse pot", "3.3 nF"],
          refs: ["filter"]
        },
        {
          id: "out",
          label: "JFET\nBuffer",
          role: "Buffer",
          edgeIn: "Lo-Z",
          plain: "Isolates the passive Filter control from your output cable.",
          ee: "2N5458 JFET source follower + Volume divider.",
          parts: ["2N5458 JFET"],
          refs: ["jfet"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 18, y: 70, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [18, 70],
              [36, 70]
            ]
          },
          { t: "c", x: 46, y: 70 },
          {
            t: "w",
            pts: [
              [56, 70],
              [74, 70]
            ]
          },
          { t: "op", x: 90, y: 70 },
          {
            t: "w",
            pts: [
              [106, 70],
              [134, 70]
            ]
          },
          { t: "dot", x: 134, y: 70 },
          { t: "d2", x: 134, y: 98, v: true },
          { t: "gnd", x: 134, y: 112 },
          {
            t: "w",
            pts: [
              [134, 70],
              [160, 70]
            ]
          },
          { t: "pot", x: 174, y: 70 },
          { t: "dot", x: 188, y: 70 },
          { t: "c", x: 188, y: 98, v: true },
          { t: "gnd", x: 188, y: 112 },
          {
            t: "w",
            pts: [
              [188, 70],
              [202, 70]
            ]
          },
          { t: "jfet", x: 214, y: 70 },
          {
            t: "w",
            pts: [
              [223, 86],
              [223, 98],
              [238, 98]
            ]
          },
          { t: "port", x: 238, y: 98, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 90, y: 44, l: "LM308 / OP07", sm: true },
          { t: "txt", x: 134, y: 54, l: "HARD CLIP", sm: true },
          { t: "txt", x: 174, y: 54, l: "FILTER", sm: true },
          { t: "txt", x: 214, y: 44, l: "2N5458", sm: true }
        ],
        hotspots: [
          {
            id: "opamp",
            title: "IC1 · LM308N / OP07DP",
            plain: "Huge voltage gain with a famously slow slew rate that rounds brittle treble fizz into thick roar.",
            ee: "Non-inverting single op-amp with 30 pF Miller compensation cap.",
            parts: ["LM308N (0.3 V/µs) / OP07DP"],
            x: 70,
            y: 48,
            w: 42,
            h: 42
          },
          {
            id: "diodes",
            title: "Shunt Hard Clippers",
            plain:
              "Back-to-back diodes clamp peaks straight to ground: Si (classic), LED (Turbo, louder), or Ge (Dirty, fuzzy).",
            ee: "Anti-parallel 1N914 / LED / 1N34A shunt clipping to ground.",
            parts: ["D1/D2 to GND"],
            x: 114,
            y: 76,
            w: 40,
            h: 46
          },
          {
            id: "filter",
            title: "Passive Filter LPF",
            plain: "Wired backward from most pedals: turning clockwise rolls highs down smoothly.",
            ee: "100 kΩ pot + 3.3 nF passive RC low-pass filter.",
            parts: ["100k Filter pot", "3.3 nF cap"],
            x: 156,
            y: 54,
            w: 42,
            h: 56
          },
          {
            id: "jfet",
            title: "Q1 · 2N5458 Buffer",
            plain: "Protects the passive Filter control from losing treble into long cables.",
            ee: "JFET source-follower output buffer.",
            parts: ["2N5458 N-ch JFET"],
            x: 196,
            y: 52,
            w: 40,
            h: 44
          }
        ]
      }
    },
    "bb-soft-clip": {
      id: "bb-soft-clip",
      name: "Blues Breaker Soft Clip",
      kind: "analog",
      defaultScope: "soft-clip",
      scopeParam: "GAIN",
      stages: [
        {
          id: "in",
          label: "Input\nNetwork",
          role: "Input",
          edgeIn: "Hi-Z",
          plain: "Feeds pickups directly into the op-amp with minimal EQ coloration.",
          ee: "1 MΩ pulldown + coupling cap into non-inverting op-amp.",
          parts: ["1 MΩ input"],
          refs: ["opamp"]
        },
        {
          id: "clip",
          label: "Soft-Clip\nGain",
          role: "Core Stage",
          edgeIn: "Non-Inv",
          plain: "Gentle clipping preserves natural pick dynamics and chime.",
          ee: "TL072 / JRC4580D with feedback diodes (1N4148, MA856, 1S1588, or LED).",
          parts: ["TL072 / JRC4580D", "Feedback diodes"],
          refs: ["opamp", "diodes"]
        },
        {
          id: "tone",
          label: "Passive\nTone",
          role: "Tone",
          edgeIn: "Treble Cut",
          plain: "Simple passive roll-off trims harsh upper sparkle.",
          ee: "RC treble-cut passive tone pot.",
          parts: ["Passive RC tone"],
          refs: ["tone"]
        },
        {
          id: "out",
          label: "Recovery\nAmp",
          role: "Output",
          edgeIn: "Lo-Z",
          plain: "Boosts level back up and drives output cables cleanly.",
          ee: "Second op-amp stage (or added JFET stage in Morning Glory / 1962).",
          parts: ["IC1B recovery"],
          refs: ["rec"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 18, y: 80, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [18, 80],
              [64, 80]
            ]
          },
          { t: "op", x: 82, y: 74 },
          { t: "dot", x: 52, y: 66 },
          {
            t: "w",
            pts: [
              [52, 66],
              [66, 66]
            ]
          },
          {
            t: "w",
            pts: [
              [52, 66],
              [52, 34],
              [69, 34]
            ]
          },
          { t: "d2", x: 82, y: 34 },
          {
            t: "w",
            pts: [
              [95, 34],
              [116, 34],
              [116, 74]
            ]
          },
          { t: "dot", x: 116, y: 74 },
          {
            t: "w",
            pts: [
              [98, 74],
              [134, 74]
            ]
          },
          { t: "pot", x: 148, y: 74 },
          { t: "c", x: 148, y: 104, v: true },
          { t: "gnd", x: 148, y: 118 },
          {
            t: "w",
            pts: [
              [162, 74],
              [186, 74]
            ]
          },
          { t: "op", x: 202, y: 74 },
          {
            t: "w",
            pts: [
              [218, 74],
              [238, 74]
            ]
          },
          { t: "port", x: 238, y: 74, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 82, y: 18, l: "Soft Clip Diodes", sm: true },
          { t: "txt", x: 82, y: 104, l: "IC1A", sm: true },
          { t: "txt", x: 148, y: 56, l: "TONE", sm: true },
          { t: "txt", x: 202, y: 104, l: "IC1B", sm: true }
        ],
        hotspots: [
          {
            id: "opamp",
            title: "IC1A · Non-Inv Op-Amp",
            plain: "Gently adds grit with far less mid-hump than a Tube Screamer, letting guitar chime shine through.",
            ee: "TL072 / JRC4580D / LM833 dual JFET/audio op-amp.",
            parts: ["TL072 / JRC4580D"],
            x: 60,
            y: 54,
            w: 44,
            h: 42
          },
          {
            id: "diodes",
            title: "Feedback Clipping Diodes",
            plain: "Silicon, NOS MA856 (~0.82V), or LED pairs set how cleanly the drive breaks up.",
            ee: "Anti-parallel feedback diodes (1N4148 / MA856 / 1S1588 / LED).",
            parts: ["Feedback diodes"],
            x: 60,
            y: 16,
            w: 46,
            h: 36
          },
          {
            id: "tone",
            title: "Passive Treble Cut",
            plain: "Rolls off upper sparkle smoothly without altering midrange character.",
            ee: "Passive RC low-pass treble control.",
            parts: ["RC tone pot"],
            x: 128,
            y: 56,
            w: 42,
            h: 52
          },
          {
            id: "rec",
            title: "IC1B · Recovery Stage",
            plain: "Restores output volume and buffers cables cleanly.",
            ee: "Second op-amp stage (or added JFET boost in MG/1962).",
            parts: ["IC1B recovery"],
            x: 182,
            y: 54,
            w: 42,
            h: 42
          }
        ]
      }
    },
    "muff-4stage": {
      id: "muff-4stage",
      name: "Big Muff 4-Stage Fuzz",
      kind: "analog",
      defaultScope: "muff-scoop",
      scopeParam: "TONE",
      stages: [
        {
          id: "boost",
          label: "Input\nBooster",
          role: "Gain 1",
          edgeIn: "Q1",
          plain: "Clean pre-boost drives the following fuzz stages hard.",
          ee: "Common-emitter NPN silicon input stage.",
          parts: ["Q1: NPN Si"],
          refs: ["q1"]
        },
        {
          id: "clip1",
          label: "Clipping\nStage 1",
          role: "Core Stage",
          edgeIn: "Q2 + D1/D2",
          plain: "First feedback diode stage rounds peaks into rich harmonic sustain.",
          ee: "Common-emitter NPN + anti-parallel Si feedback clipping diodes.",
          parts: ["Q2 + D1/D2"],
          refs: ["clip1"]
        },
        {
          id: "clip2",
          label: "Clipping\nStage 2",
          role: "Sustain",
          edgeIn: "Q3 + D3/D4",
          plain: "Second identical clipper squares the wave into violin-like fuzz.",
          ee: "Second NPN clipping stage with diode feedback pair.",
          parts: ["Q3 + D3/D4"],
          refs: ["clip2"]
        },
        {
          id: "tone",
          label: "Mid-Scoop\nStack",
          role: "Tone",
          edgeIn: "~1 kHz Notch",
          plain: "Blends between booming bass and sizzling treble, scooping midrange at noon.",
          ee: "Passive dual-RC LPF/HPF crossover network.",
          parts: ["Passive BMP RC stack"],
          refs: ["tonestack"]
        },
        {
          id: "rec",
          label: "Recovery\nAmp",
          role: "Output",
          edgeIn: "Q4",
          plain: "Restores ~15–20 dB lost inside the passive tone stack.",
          ee: "Common-emitter recovery amplifier + Volume pot.",
          parts: ["Q4: NPN recovery"],
          refs: ["q4"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 14, y: 84, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [14, 84],
              [28, 84]
            ]
          },
          { t: "bjt", x: 40, y: 84 },
          {
            t: "w",
            pts: [
              [47, 73],
              [74, 84]
            ]
          },
          { t: "bjt", x: 86, y: 84 },
          { t: "d2", x: 86, y: 48 },
          {
            t: "w",
            pts: [
              [74, 84],
              [74, 48]
            ]
          },
          {
            t: "w",
            pts: [
              [98, 48],
              [98, 73]
            ]
          },
          {
            t: "w",
            pts: [
              [93, 73],
              [122, 84]
            ]
          },
          { t: "bjt", x: 134, y: 84 },
          { t: "d2", x: 134, y: 48 },
          {
            t: "w",
            pts: [
              [122, 84],
              [122, 48]
            ]
          },
          {
            t: "w",
            pts: [
              [146, 48],
              [146, 73]
            ]
          },
          {
            t: "w",
            pts: [
              [141, 73],
              [164, 73]
            ]
          },
          { t: "ic", x: 182, y: 73, w: 36, h: 32, l: "TONE\nSCOOP" },
          {
            t: "w",
            pts: [
              [200, 73],
              [210, 84]
            ]
          },
          { t: "bjt", x: 222, y: 84 },
          {
            t: "w",
            pts: [
              [229, 73],
              [244, 73]
            ]
          },
          { t: "port", x: 244, y: 73, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 40, y: 118, l: "Q1", sm: true },
          { t: "txt", x: 86, y: 118, l: "Q2", sm: true },
          { t: "txt", x: 134, y: 118, l: "Q3", sm: true },
          { t: "txt", x: 222, y: 118, l: "Q4", sm: true }
        ],
        hotspots: [
          {
            id: "q1",
            title: "Q1 · Input Booster",
            plain: "Pumps up raw guitar pickups to hammer the two clipping stages ahead.",
            ee: "Common-emitter NPN transistor boost stage.",
            parts: ["Q1: NPN Si"],
            x: 22,
            y: 62,
            w: 36,
            h: 48
          },
          {
            id: "clip1",
            title: "Q2 · Clipping Stage 1",
            plain: "First diode-feedback transistor stage thickens sustain and compresses dynamics.",
            ee: "Common-emitter NPN + anti-parallel Si/LED feedback diodes.",
            parts: ["Q2 + D1/D2"],
            x: 66,
            y: 34,
            w: 40,
            h: 74
          },
          {
            id: "clip2",
            title: "Q3 · Clipping Stage 2",
            plain: "Second identical stage squares off peaks into violin-like endless sustain.",
            ee: "Cascaded NPN feedback clipper (Q3 + D3/D4).",
            parts: ["Q3 + D3/D4"],
            x: 114,
            y: 34,
            w: 40,
            h: 74
          },
          {
            id: "tonestack",
            title: "Passive Mid-Scoop Stack",
            plain: "Cross-fades bass LPF and treble HPF, carving a deep ~1 kHz notch at noon.",
            ee: "Dual-RC passive crossover network (~15–20 dB insertion loss).",
            parts: ["Passive BMP RC stack"],
            x: 162,
            y: 52,
            w: 40,
            h: 42
          },
          {
            id: "q4",
            title: "Q4 · Output Recovery",
            plain: "Restores all the volume lost across the passive tone stack.",
            ee: "Common-emitter NPN recovery stage + Volume pot.",
            parts: ["Q4: NPN recovery"],
            x: 204,
            y: 62,
            w: 38,
            h: 48
          }
        ]
      }
    },
    "muff-opamp": {
      id: "muff-opamp",
      name: "Op-Amp Big Muff",
      kind: "analog",
      defaultScope: "muff-scoop",
      scopeParam: "TONE",
      stages: [
        {
          id: "in",
          label: "Op-Amp\nInput",
          role: "Input",
          edgeIn: "Hi-Z",
          plain: "Replaces the discrete transistor front end with an integrated op-amp.",
          ee: "First dual op-amp stage (RC4558 or dual op-amp pair in BM2).",
          parts: ["IC1A: Op-amp"],
          refs: ["q1"]
        },
        {
          id: "clip",
          label: "IC Gain +\nHard Clip",
          role: "Core Stage",
          edgeIn: "UA741 / Dual",
          plain: "High-gain op-amp drives hard-clipping diodes for massive wall-of-sound sustain.",
          ee: "UA741 clipper + shunt diodes (or Bob Myer 2× dual op-amp in BM2).",
          parts: ["IC clipper + diodes"],
          refs: ["clip1", "clip2"]
        },
        {
          id: "tone",
          label: "Mid-Scoop\nStack",
          role: "Tone",
          edgeIn: "Bypassable",
          plain: "Classic passive bass/treble tilt with Tone Bypass option on later units.",
          ee: "Passive RC mid-scoop crossover.",
          parts: ["Tone stack + bypass"],
          refs: ["tonestack"]
        },
        {
          id: "rec",
          label: "Recovery\nOp-Amp",
          role: "Output",
          edgeIn: "Lo-Z",
          plain: "Recovers volume lost across the passive tone stack.",
          ee: "Op-amp recovery stage + Volume pot.",
          parts: ["Output op-amp"],
          refs: ["q4"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 16, y: 76, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [16, 76],
              [38, 76]
            ]
          },
          { t: "op", x: 54, y: 76 },
          {
            t: "w",
            pts: [
              [70, 76],
              [88, 76]
            ]
          },
          { t: "op", x: 104, y: 76 },
          {
            t: "w",
            pts: [
              [120, 76],
              [134, 76]
            ]
          },
          { t: "d2", x: 134, y: 102, v: true },
          { t: "gnd", x: 134, y: 116 },
          {
            t: "w",
            pts: [
              [134, 76],
              [150, 76]
            ]
          },
          { t: "ic", x: 170, y: 76, w: 38, h: 32, l: "TONE\nSCOOP" },
          {
            t: "w",
            pts: [
              [189, 76],
              [202, 76]
            ]
          },
          { t: "op", x: 218, y: 76 },
          {
            t: "w",
            pts: [
              [234, 76],
              [244, 76]
            ]
          },
          { t: "port", x: 244, y: 76, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 54, y: 48, l: "IC1A", sm: true },
          { t: "txt", x: 104, y: 48, l: "UA741 / IC", sm: true },
          { t: "txt", x: 218, y: 48, l: "REC", sm: true }
        ],
        hotspots: [
          {
            id: "q1",
            title: "Input Op-Amp",
            plain: "Replaces the discrete Q1 transistor with an integrated op-amp stage.",
            ee: "RC4558 half (V4/V5) or first dual op-amp (Big Muff 2).",
            parts: ["IC1A op-amp"],
            x: 36,
            y: 54,
            w: 38,
            h: 44
          },
          {
            id: "clip1",
            title: "High-Gain IC Clipper",
            plain: "Drives massive wall-of-sound sustain into hard clipping diodes.",
            ee: "UA741 (V4/V5) or Bob Myer's 2× dual op-amp stage (BM2).",
            parts: ["UA741 / Dual op-amp"],
            x: 86,
            y: 52,
            w: 42,
            h: 48
          },
          {
            id: "clip2",
            title: "Shunt Clipping Diodes",
            plain: "Slices high-gain peaks hard to ground for aggressive texture.",
            ee: "Si diodes clipping to ground.",
            parts: ["D1/D2 Si"],
            x: 118,
            y: 78,
            w: 34,
            h: 44
          },
          {
            id: "tonestack",
            title: "Bypassable Tone Stack",
            plain: "Passive mid-scoop crossover, often with a Tone Bypass toggle.",
            ee: "BMP passive RC network.",
            parts: ["Tone + Bypass"],
            x: 150,
            y: 54,
            w: 40,
            h: 44
          },
          {
            id: "q4",
            title: "Recovery Op-Amp",
            plain: "Brings output volume back up after the tone stack.",
            ee: "Op-amp recovery booster.",
            parts: ["Output IC"],
            x: 200,
            y: 54,
            w: 38,
            h: 44
          }
        ]
      }
    },
    "ff-2transistor": {
      id: "ff-2transistor",
      name: "Fuzz Face 2-Transistor",
      kind: "analog",
      defaultScope: "asym-clip",
      scopeParam: "FUZZ",
      stages: [
        {
          id: "q1",
          label: "Input\nQ1",
          role: "Input",
          edgeIn: "Lo-Z ~10 kΩ",
          plain: "Low input impedance interacts with guitar volume knob for glassy clean-to-fuzz cleanup.",
          ee: "Common-emitter Ge PNP (pos ground!) or Si NPN (neg ground).",
          parts: ["Q1: Ge/Si"],
          refs: ["q1"]
        },
        {
          id: "q2",
          label: "Gain\nQ2",
          role: "Core Stage",
          edgeIn: "Direct-Coupled",
          plain: "Heavy asymmetrical saturation produces warm, woolly fuzz.",
          ee: "Direct-coupled Q2 biased from Q1 collector.",
          parts: ["Q2: Ge/Si"],
          refs: ["q2"]
        },
        {
          id: "fb",
          label: "Fuzz\nFeedback",
          role: "Feedback",
          edgeIn: "1 kΩ Pot",
          plain: "Adjusts how strongly output feeds back to Q1 and boosts AC emitter gain.",
          ee: "Emitter bypass cap + shunt negative feedback resistor.",
          parts: ["1 kΩ Fuzz pot", "20 µF cap"],
          refs: ["fb"]
        },
        {
          id: "out",
          label: "Volume\nDivider",
          role: "Output",
          edgeIn: "500 kΩ",
          plain: "Simple passive output level control with no extra buffer.",
          ee: "DC-blocking cap + 500 kΩ Volume pot.",
          parts: ["500 kΩ Vol pot"],
          refs: ["out"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 18, y: 76, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [18, 76],
              [42, 76]
            ]
          },
          { t: "c", x: 52, y: 76 },
          {
            t: "w",
            pts: [
              [62, 76],
              [76, 76]
            ]
          },
          { t: "bjt", x: 88, y: 76 },
          {
            t: "w",
            pts: [
              [95, 65],
              [142, 76]
            ]
          },
          { t: "bjt", x: 154, y: 76 },
          {
            t: "w",
            pts: [
              [161, 87],
              [161, 114],
              [74, 114],
              [74, 76]
            ]
          },
          { t: "dot", x: 74, y: 76 },
          { t: "r", x: 118, y: 114 },
          { t: "c", x: 180, y: 110, v: true },
          {
            t: "w",
            pts: [
              [161, 98],
              [180, 98],
              [180, 100]
            ]
          },
          { t: "gnd", x: 180, y: 120 },
          {
            t: "w",
            pts: [
              [161, 65],
              [198, 65]
            ]
          },
          { t: "pot", x: 214, y: 65 },
          {
            t: "w",
            pts: [
              [228, 65],
              [240, 65]
            ]
          },
          { t: "port", x: 240, y: 65, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 88, y: 48, l: "Q1 (Ge/Si)", sm: true },
          { t: "txt", x: 154, y: 48, l: "Q2 (Ge/Si)", sm: true },
          { t: "txt", x: 118, y: 132, l: "100k FB", sm: true },
          { t: "txt", x: 180, y: 88, l: "FUZZ", sm: true },
          { t: "txt", x: 214, y: 49, l: "VOL", sm: true }
        ],
        hotspots: [
          {
            id: "q1",
            title: "Q1 · Low-Z Input Stage",
            plain:
              "Intentionally loads guitar pickups — rolling down your guitar volume cleans fuzz right up to glassy chime.",
            ee: "Direct-coupled common-emitter Ge PNP (pos ground!) or Si NPN (neg ground).",
            parts: ["Q1: Ge / Si", "~10 kΩ Zin"],
            x: 68,
            y: 54,
            w: 40,
            h: 46
          },
          {
            id: "q2",
            title: "Q2 · Saturation Stage",
            plain: "Drives hard asymmetrical clipping for woolly, dynamic sustain.",
            ee: "Direct-coupled Q2 biased straight from Q1 collector.",
            parts: ["Q2: Ge / Si"],
            x: 134,
            y: 54,
            w: 40,
            h: 46
          },
          {
            id: "fb",
            title: "Fuzz Pot & Feedback",
            plain: "Varies feedback from Q2's emitter back to Q1 and controls AC gain via a 20 µF cap.",
            ee: "1 kΩ Fuzz emitter pot + 100 kΩ shunt feedback resistor.",
            parts: ["1 kΩ Fuzz", "20 µF cap"],
            x: 96,
            y: 98,
            w: 72,
            h: 40
          },
          {
            id: "out",
            title: "Passive Volume Divider",
            plain: "Simple 500 kΩ output divider with zero extra buffer.",
            ee: "10 nF output cap into 500k Volume pot.",
            parts: ["500k Vol pot"],
            x: 196,
            y: 48,
            w: 40,
            h: 38
          }
        ]
      }
    },
    "oct-rectifier": {
      id: "oct-rectifier",
      name: "Full-Wave Rectifier Octave Fuzz",
      kind: "analog",
      defaultScope: "rectifier",
      scopeParam: "DRIVE / OCTAVE",
      stages: [
        {
          id: "pre",
          label: "Fuzz\nPreamp",
          role: "Gain",
          edgeIn: "Square Wave",
          plain: "Overdrives the guitar hard into harmonic-rich fuzz before doubling frequency.",
          ee: "High-gain discrete transistor preamp.",
          parts: ["Transistor fuzz pre"],
          refs: ["pre"]
        },
        {
          id: "split",
          label: "Phase\nSplitter",
          role: "Core Stage",
          edgeIn: "0° / 180°",
          plain: "Creates two mirror-image copies of the signal — via transformer or transistor pair.",
          ee: "Center-tapped audio transformer (Octavia) or differential transistor splitter (Super-Fuzz).",
          parts: ["Xfmr / Q-splitter"],
          refs: ["split"]
        },
        {
          id: "rect",
          label: "Diode\nRectifier",
          role: "Octave",
          edgeIn: "|x| Doubler",
          plain: "Flips negative half-waves positive, mathematically doubling fundamental pitch one octave up.",
          ee: "Matched diode full-wave rectifier pair/bridge.",
          parts: ["2× matched diodes"],
          refs: ["rect"]
        },
        {
          id: "out",
          label: "Filter &\nOutput",
          role: "Output",
          edgeIn: "Tone/Vol",
          plain: "Tames shrill harmonics and blends fuzz/octave level.",
          ee: "Passive tone/shaping + output volume.",
          parts: ["Output RC + Vol"],
          refs: ["out"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 16, y: 76, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [16, 76],
              [30, 76]
            ]
          },
          { t: "ic", x: 52, y: 76, w: 42, h: 30, l: "FUZZ\nPREAMP" },
          {
            t: "w",
            pts: [
              [73, 76],
              [96, 76]
            ]
          },
          { t: "xfmr", x: 110, y: 76 },
          {
            t: "w",
            pts: [
              [122, 60],
              [142, 60]
            ]
          },
          {
            t: "w",
            pts: [
              [122, 92],
              [142, 92]
            ]
          },
          { t: "d", x: 152, y: 60 },
          { t: "d", x: 152, y: 92 },
          {
            t: "w",
            pts: [
              [162, 60],
              [176, 60],
              [176, 92],
              [162, 92]
            ]
          },
          { t: "dot", x: 176, y: 76 },
          {
            t: "w",
            pts: [
              [176, 76],
              [194, 76]
            ]
          },
          { t: "c", x: 204, y: 76 },
          {
            t: "w",
            pts: [
              [214, 76],
              [240, 76]
            ]
          },
          { t: "gnd", x: 128, y: 76 },
          { t: "port", x: 240, y: 76, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 110, y: 42, l: "PHASE SPLIT", sm: true },
          { t: "txt", x: 152, y: 42, l: "RECTIFIER |x|", sm: true },
          { t: "txt", x: 204, y: 56, l: "OUT", sm: true }
        ],
        hotspots: [
          {
            id: "pre",
            title: "Fuzz Preamp",
            plain: "Clips guitar into a rich square-like fuzz before frequency doubling.",
            ee: "High-gain discrete transistor preamp.",
            parts: ["Si/Ge fuzz stage"],
            x: 30,
            y: 54,
            w: 46,
            h: 44
          },
          {
            id: "split",
            title: "Phase Splitter (0° / 180°)",
            plain:
              "Produces opposite-phase mirror copies using a center-tapped transformer or differential transistors.",
            ee: "Audio transformer (Octavia) or Q-pair splitter (Super-Fuzz).",
            parts: ["Xfmr / Q-splitter"],
            x: 90,
            y: 46,
            w: 44,
            h: 62
          },
          {
            id: "rect",
            title: "Full-Wave Diode Rectifier",
            plain: "Flips negative half-waves positive, mathematically doubling fundamental frequency one octave up!",
            ee: "Matched diode pair/bridge (Ge or Si).",
            parts: ["2× matched diodes"],
            x: 138,
            y: 46,
            w: 44,
            h: 62
          },
          {
            id: "out",
            title: "AC Coupling & Output",
            plain: "Removes DC offset and smooths shrill upper harmonics.",
            ee: "Coupling capacitor + passive output divider.",
            parts: ["Output RC + Vol"],
            x: 186,
            y: 54,
            w: 42,
            h: 44
          }
        ]
      }
    },
    "wah-inductor": {
      id: "wah-inductor",
      name: "Resonant LC / Optical Wah",
      kind: "analog",
      defaultScope: "wah-bandpass",
      scopeParam: "SWEEP",
      stages: [
        {
          id: "buf",
          label: "Input /\nSwitch",
          role: "Buffer",
          edgeIn: "Opt. Q1",
          plain: "Vintage Vox wahs are unbuffered; modern Cry Baby wahs add an input buffer.",
          ee: "Emitter-follower Q1 (GCB-95+) or direct unbuffered input (Clyde/V846).",
          parts: ["Opt. Q1 buffer"],
          refs: ["buf"]
        },
        {
          id: "tank",
          label: "Inductor\nLC Tank",
          role: "Core Stage",
          edgeIn: "L ≈ 500–660 mH",
          plain: "Rocking the treadle sweeps a vocal bandpass peak across guitar midrange.",
          ee: "Halo/Fasel/TDK inductor + 10 nF cap + 100k pot (or Morley LED+LDR optical shutter).",
          parts: ["Inductor / LDR", "10 nF cap"],
          refs: ["tank"]
        },
        {
          id: "gain",
          label: "Feedback\nAmp",
          role: "Gain",
          edgeIn: "BC109 / MPSA18",
          plain: "Regenerates the resonant peak for expressive 'quack'.",
          ee: "2-transistor shunt-feedback resonant amplifier.",
          parts: ["BC109 / MPSA18"],
          refs: ["gain"]
        },
        {
          id: "out",
          label: "Output\nStage",
          role: "Output",
          edgeIn: "Lo-Z / Divider",
          plain: "Sends filtered signal out (or auto-returns on spring-loaded wahs).",
          ee: "Output coupling cap / buffer / boost stage.",
          parts: ["Output stage"],
          refs: ["out"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 16, y: 72, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [16, 72],
              [32, 72]
            ]
          },
          { t: "bjt", x: 46, y: 72 },
          {
            t: "w",
            pts: [
              [53, 83],
              [74, 83]
            ]
          },
          { t: "c", x: 84, y: 83 },
          {
            t: "w",
            pts: [
              [94, 83],
              [116, 83]
            ]
          },
          { t: "dot", x: 116, y: 83 },
          { t: "ind", x: 116, y: 50, v: true },
          {
            t: "w",
            pts: [
              [116, 66],
              [116, 83]
            ]
          },
          { t: "gnd", x: 116, y: 34 },
          {
            t: "w",
            pts: [
              [116, 83],
              [140, 83]
            ]
          },
          { t: "pot", x: 154, y: 83 },
          {
            t: "w",
            pts: [
              [168, 83],
              [186, 83]
            ]
          },
          { t: "bjt", x: 198, y: 83 },
          {
            t: "w",
            pts: [
              [205, 72],
              [240, 72]
            ]
          },
          { t: "port", x: 240, y: 72, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 46, y: 44, l: "OPT BUF", sm: true },
          { t: "txt", x: 116, y: 112, l: "LC TANK", sm: true },
          { t: "txt", x: 154, y: 66, l: "SWEEP", sm: true },
          { t: "txt", x: 198, y: 54, l: "Q2", sm: true }
        ],
        hotspots: [
          {
            id: "buf",
            title: "Input Buffer (Opt. Q1)",
            plain: "Vintage Vox wahs omit this buffer; Dunlop Cry Baby adds Q1 to preserve treble.",
            ee: "Emitter-follower Q1 (GCB-95+) or direct unbuffered input.",
            parts: ["Opt. Q1 buffer"],
            x: 28,
            y: 50,
            w: 38,
            h: 48
          },
          {
            id: "tank",
            title: "Inductor LC Tank / Optical",
            plain: "Inductor + capacitor create a vocal peak swept by the rocker pot (or Morley LED+LDR shutter).",
            ee: "500–660 mH Halo/Fasel inductor + 10 nF cap.",
            parts: ["Halo / Fasel L"],
            x: 96,
            y: 26,
            w: 42,
            h: 74
          },
          {
            id: "gain",
            title: "Q2 · Shunt-Feedback Amp",
            plain: "Regenerates the resonant peak for expressive vocal 'quack'.",
            ee: "BC109 / MPSA18 resonant feedback stage.",
            parts: ["BC109 / MPSA18"],
            x: 178,
            y: 56,
            w: 40,
            h: 52
          },
          {
            id: "out",
            title: "Output Stage",
            plain: "Passes swept signal to amp (with optional boost on Q-series).",
            ee: "Output cap / divider.",
            parts: ["Output stage"],
            x: 214,
            y: 52,
            w: 36,
            h: 42
          }
        ]
      }
    },
    "bbd-delay": {
      id: "bbd-delay",
      name: "Analog Bucket-Brigade Delay",
      kind: "bbd",
      defaultScope: "delay-taps",
      scopeParam: "FEEDBACK",
      stages: [
        {
          id: "comp",
          label: "Compander\nIn",
          role: "Noise",
          edgeIn: "NE570/571",
          plain: "Boosts quiet notes before entering the analog delay chip to mask hiss.",
          ee: "Compander compressor section raising dynamic SNR.",
          parts: ["NE570 / NE571"],
          refs: ["comp"]
        },
        {
          id: "lpf1",
          label: "Anti-Alias\nLPF",
          role: "Filter",
          edgeIn: "Low-Pass",
          plain: "Cuts extreme highs before sampling so clock whine stays out.",
          ee: "Active multi-pole anti-aliasing low-pass filter.",
          parts: ["Active LPF"],
          refs: ["lpf1"]
        },
        {
          id: "bbd",
          label: "BBD Delay\n+ Clock",
          role: "Core Stage",
          edgeIn: "MN3005 / 3205",
          plain: "Passes analog audio voltage down thousands of tiny clocked capacitor buckets.",
          ee: "MN3005/MN3205/SAD1024/BL3208/MN3011 BBD + clock IC.",
          parts: ["BBD IC + Clock IC"],
          refs: ["bbd"]
        },
        {
          id: "lpf2",
          label: "Reconst.\nLPF",
          role: "Tone",
          edgeIn: "Warm Roll-off",
          plain: "Smooths stepped bucket output into signature dark, warm analog repeats.",
          ee: "Reconstruction LPF + compander expander.",
          parts: ["Reconst. LPF"],
          refs: ["lpf2"]
        },
        {
          id: "mix",
          label: "Feedback\n& Mix",
          role: "Output",
          edgeIn: "Dry + Wet",
          plain: "Feeds delayed signal back for echoes and sums with untouched dry guitar.",
          ee: "Op-amp summing mixer + Repeat feedback pot.",
          parts: ["Dry/Wet mixer"],
          refs: ["mix"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 14, y: 64, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [14, 64],
              [30, 64]
            ]
          },
          { t: "dot", x: 30, y: 64 },
          {
            t: "w",
            pts: [
              [30, 64],
              [30, 34],
              [218, 34],
              [218, 64]
            ]
          },
          { t: "ic", x: 58, y: 64, w: 42, h: 28, l: "COMP" },
          {
            t: "w",
            pts: [
              [79, 64],
              [92, 64]
            ]
          },
          { t: "ic", x: 124, y: 64, w: 62, h: 32, l: "BBD LINE\nMN3005" },
          {
            t: "w",
            pts: [
              [155, 64],
              [168, 64]
            ]
          },
          { t: "ic", x: 188, y: 64, w: 38, h: 28, l: "LPF" },
          {
            t: "w",
            pts: [
              [207, 64],
              [218, 64]
            ]
          },
          { t: "ic", x: 124, y: 118, w: 54, h: 24, l: "CLOCK IC" },
          {
            t: "w",
            pts: [
              [124, 80],
              [124, 106]
            ]
          },
          {
            t: "w",
            pts: [
              [188, 78],
              [188, 96],
              [58, 96],
              [58, 78]
            ]
          },
          {
            t: "w",
            pts: [
              [218, 64],
              [244, 64]
            ]
          },
          { t: "port", x: 244, y: 64, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 124, y: 24, l: "DRY PATH", sm: true },
          { t: "txt", x: 124, y: 92, l: "FEEDBACK", sm: true }
        ],
        hotspots: [
          {
            id: "comp",
            title: "Compander Input",
            plain: "Boosts quiet notes ahead of the BBD chip so analog delay noise stays low.",
            ee: "NE570 / NE571 compressor + anti-aliasing LPF.",
            parts: ["NE570 / NE571"],
            x: 36,
            y: 48,
            w: 46,
            h: 34
          },
          {
            id: "bbd",
            title: "BBD Charge-Transfer Line",
            plain: "Passes analog audio voltage bucket-by-bucket down thousands of tiny capacitors.",
            ee: "MN3005 / MN3205 / SAD1024 / BL3208 / MN3011 chip.",
            parts: ["BBD + Clock IC"],
            x: 92,
            y: 46,
            w: 66,
            h: 40
          },
          {
            id: "lpf2",
            title: "Reconstruction LPF",
            plain: "Smooths stepped bucket output into signature dark, warm analog repeats.",
            ee: "Multi-pole LPF + compander expander.",
            parts: ["Reconst. LPF"],
            x: 168,
            y: 48,
            w: 42,
            h: 34
          },
          {
            id: "lpf1",
            title: "Clock Driver",
            plain: "Sets delay time — slower clock means longer, darker repeats.",
            ee: "MN3101 / MN3102 clock generator.",
            parts: ["Clock IC"],
            x: 96,
            y: 104,
            w: 58,
            h: 32
          },
          {
            id: "mix",
            title: "Dry / Wet Mix",
            plain: "Blends clean untouched guitar with repeating delayed echoes.",
            ee: "Summing amp + Feedback pot.",
            parts: ["Mix + Feedback"],
            x: 206,
            y: 44,
            w: 40,
            h: 42
          }
        ]
      }
    },
    "bbd-chorus": {
      id: "bbd-chorus",
      name: "Analog BBD Chorus",
      kind: "bbd",
      defaultScope: "chorus-mod",
      scopeParam: "DEPTH",
      stages: [
        {
          id: "pre",
          label: "Buffer &\nPre-Emph",
          role: "Input",
          edgeIn: "Hi-Z",
          plain: "Splits guitar into clean dry and modulated wet paths while reducing hiss.",
          ee: "Input buffer + treble pre-emphasis.",
          parts: ["Pre-emphasis filter"],
          refs: ["pre"]
        },
        {
          id: "lfo",
          label: "LFO &\nClock",
          role: "Modulation",
          edgeIn: "MN3101 / 4047",
          plain: "Slow moving wave gently speeds up and slows down the delay clock.",
          ee: "Triangle/sine LFO modulating BBD clock driver.",
          parts: ["MN3101/3102/CD4047"],
          refs: ["lfo"]
        },
        {
          id: "bbd",
          label: "Short BBD\nLine",
          role: "Core Stage",
          edgeIn: "5–35 ms",
          plain: "Creates a slightly pitch-bent doubled copy of your guitar.",
          ee: "MN3002 / MN3007 / MN3207 charge-transfer IC.",
          parts: ["MN3007 / MN3207"],
          refs: ["bbd"]
        },
        {
          id: "lpf",
          label: "De-Emph\nLPF",
          role: "Filter",
          edgeIn: "Warm LPF",
          plain: "Removes clock artifacts and restores natural warmth.",
          ee: "Anti-alias LPF + treble de-emphasis.",
          parts: ["LPF + de-emphasis"],
          refs: ["lpf"]
        },
        {
          id: "mix",
          label: "Dry/Wet\nSum",
          role: "Output",
          edgeIn: "Mono/Stereo",
          plain: "Combining dry + pitch-drifting copy yields shimmering chorus width.",
          ee: "Mono or phase-inverted stereo summing stage.",
          parts: ["Output mixer"],
          refs: ["mix"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 14, y: 64, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [14, 64],
              [30, 64]
            ]
          },
          { t: "dot", x: 30, y: 64 },
          {
            t: "w",
            pts: [
              [30, 64],
              [30, 34],
              [218, 34],
              [218, 64]
            ]
          },
          { t: "ic", x: 58, y: 64, w: 42, h: 28, l: "PRE" },
          {
            t: "w",
            pts: [
              [79, 64],
              [92, 64]
            ]
          },
          { t: "ic", x: 124, y: 64, w: 62, h: 32, l: "SHORT BBD\nMN3007" },
          {
            t: "w",
            pts: [
              [155, 64],
              [168, 64]
            ]
          },
          { t: "ic", x: 188, y: 64, w: 38, h: 28, l: "LPF" },
          {
            t: "w",
            pts: [
              [207, 64],
              [218, 64]
            ]
          },
          { t: "ic", x: 124, y: 118, w: 62, h: 24, l: "LFO + CLOCK" },
          {
            t: "w",
            pts: [
              [124, 80],
              [124, 106]
            ]
          },
          {
            t: "w",
            pts: [
              [218, 64],
              [244, 64]
            ]
          },
          { t: "port", x: 244, y: 64, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 124, y: 24, l: "DRY PATH", sm: true }
        ],
        hotspots: [
          {
            id: "pre",
            title: "Input Buffer & Pre-Emphasis",
            plain: "Splits guitar cleanly and boosts highs temporarily to fight BBD hiss.",
            ee: "Buffer + pre-emphasis EQ.",
            parts: ["Pre-emph"],
            x: 36,
            y: 48,
            w: 46,
            h: 34
          },
          {
            id: "bbd",
            title: "Short BBD Delay Line",
            plain: "Delays guitar just 5–35 ms so pitch drift becomes shimmering doubling.",
            ee: "MN3002 / MN3007 / MN3207 (or post-2001 DSP on CE-5/CH-1).",
            parts: ["MN3007 / 3207"],
            x: 92,
            y: 46,
            w: 66,
            h: 40
          },
          {
            id: "lfo",
            title: "Modulating LFO & Clock",
            plain: "Slowly speeds up and slows down the delay clock to bend pitch gently.",
            ee: "LFO driving MN3101/3102 or CD4047.",
            parts: ["MN3101 / CD4047"],
            x: 92,
            y: 102,
            w: 66,
            h: 32
          },
          {
            id: "lpf",
            title: "Anti-Alias & De-Emphasis",
            plain: "Filters clock whine out and restores natural guitar warmth.",
            ee: "Reconstruction LPF + de-emphasis.",
            parts: ["LPF"],
            x: 168,
            y: 48,
            w: 42,
            h: 34
          },
          {
            id: "mix",
            title: "Mono / Stereo Sum",
            plain: "Dry + pitch-drifting copy yields lush chorus width.",
            ee: "Dry/wet op-amp mixer.",
            parts: ["Output sum"],
            x: 206,
            y: 44,
            w: 40,
            h: 42
          }
        ]
      }
    },
    "phaser-allpass": {
      id: "phaser-allpass",
      name: "All-Pass Filter Phaser",
      kind: "analog",
      defaultScope: "phaser-comb",
      scopeParam: "LFO SWEEP",
      stages: [
        {
          id: "buf",
          label: "Buffer &\nSplit",
          role: "Input",
          edgeIn: "Hi-Z",
          plain: "Splits guitar cleanly into dry and phase-shifted paths.",
          ee: "High-Z op-amp buffer feeding dry + wet chain.",
          parts: ["Input buffer"],
          refs: ["buf"]
        },
        {
          id: "apf",
          label: "All-Pass\nChain",
          role: "Core Stage",
          edgeIn: "2 / 4 / 6 Stage",
          plain: "Shifts phase without changing volume; 2 stages = 1 notch, 4 = 2 notches, 6 = 3 notches.",
          ee: "Cascaded 1st-order all-pass stages using matched JFETs, OTAs, or optical cells.",
          parts: ["JFET / OTA / Vactrol"],
          refs: ["apf"]
        },
        {
          id: "lfo",
          label: "LFO\nSweep",
          role: "Modulation",
          edgeIn: "Rate/Depth",
          plain: "Sweeps all phase stages smoothly back and forth.",
          ee: "Triangle/sine LFO driving gate voltage, bias current, or LED.",
          parts: ["LFO generator"],
          refs: ["lfo"]
        },
        {
          id: "fb",
          label: "Feedback\nLoop",
          role: "Resonance",
          edgeIn: "Opt. R28/Color",
          plain: "Feeds phased output back in to sharpen notches into vocal swooshes.",
          ee: "Feedback resistor (e.g., Phase 90 Block R28, Small Stone Color).",
          parts: ["Feedback R / pot"],
          refs: ["fb"]
        },
        {
          id: "mix",
          label: "Dry + Wet\nSum",
          role: "Output",
          edgeIn: "Comb Notches",
          plain: "Adding shifted wave back to dry cancels sweeping frequencies.",
          ee: "Active summing amp creating moving comb-filter notches.",
          parts: ["Summing op-amp"],
          refs: ["mix"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 14, y: 66, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [14, 66],
              [30, 66]
            ]
          },
          { t: "dot", x: 30, y: 66 },
          {
            t: "w",
            pts: [
              [30, 66],
              [30, 32],
              [214, 32],
              [214, 66]
            ]
          },
          { t: "ic", x: 64, y: 66, w: 34, h: 28, l: "APF 1" },
          {
            t: "w",
            pts: [
              [81, 66],
              [90, 66]
            ]
          },
          { t: "ic", x: 107, y: 66, w: 34, h: 28, l: "APF 2" },
          {
            t: "w",
            pts: [
              [124, 66],
              [133, 66]
            ]
          },
          { t: "ic", x: 150, y: 66, w: 34, h: 28, l: "APF 3" },
          {
            t: "w",
            pts: [
              [167, 66],
              [176, 66]
            ]
          },
          { t: "ic", x: 193, y: 66, w: 34, h: 28, l: "APF 4" },
          { t: "ic", x: 128, y: 118, w: 94, h: 24, l: "LFO → JFET / OTA" },
          {
            t: "w",
            pts: [
              [64, 80],
              [64, 106]
            ]
          },
          {
            t: "w",
            pts: [
              [107, 80],
              [107, 106]
            ]
          },
          {
            t: "w",
            pts: [
              [150, 80],
              [150, 106]
            ]
          },
          {
            t: "w",
            pts: [
              [193, 80],
              [193, 106]
            ]
          },
          {
            t: "w",
            pts: [
              [210, 66],
              [244, 66]
            ]
          },
          { t: "port", x: 244, y: 66, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 122, y: 22, l: "DRY PATH (comb sum)", sm: true }
        ],
        hotspots: [
          {
            id: "buf",
            title: "Input Buffer & Split",
            plain: "Splits dry guitar cleanly against the phase-shifted chain.",
            ee: "High-Z op-amp buffer.",
            parts: ["Input buffer"],
            x: 16,
            y: 48,
            w: 32,
            h: 38
          },
          {
            id: "apf",
            title: "All-Pass Filter Stages",
            plain: "Shifts phase without changing volume; 2 stages = 1 notch, 4 = 2 notches, 6 = 3 notches.",
            ee: "Matched JFETs, OTAs (CA3094), or optical vactrols.",
            parts: ["2 / 4 / 6 APF"],
            x: 46,
            y: 48,
            w: 164,
            h: 36
          },
          {
            id: "lfo",
            title: "LFO Sweep Driver",
            plain: "Sweeps every phase stage in unison across the midrange.",
            ee: "Triangle/sine LFO voltage or current driver.",
            parts: ["LFO"],
            x: 80,
            y: 102,
            w: 96,
            h: 32
          },
          {
            id: "fb",
            title: "Feedback (R28 / Color)",
            plain: "Feeds shifted signal back to sharpen notches into resonant swoosh.",
            ee: "Global feedback resistor/switch.",
            parts: ["R28 / Color"],
            x: 176,
            y: 20,
            w: 48,
            h: 32
          },
          {
            id: "mix",
            title: "Summing Mixer",
            plain: "Recombining shifted wave with dry cancels frequencies into sweeping notches.",
            ee: "Active summing amplifier.",
            parts: ["Comb sum"],
            x: 208,
            y: 48,
            w: 38,
            h: 38
          }
        ]
      }
    },
    "tape-echo": {
      id: "tape-echo",
      name: "Magnetic Tape / Drum Echo",
      kind: "tape",
      defaultScope: "delay-taps",
      scopeParam: "REPEATS",
      stages: [
        {
          id: "pre",
          label: "Tube/JFET\nPreamp",
          role: "Preamp",
          edgeIn: "Warm Color",
          plain: "Iconic preamp sweetens guitar tone even before reaching the tape.",
          ee: "ECC83/12AX7 valve (Echoplex/Copicat/Echorec) or TIS58 JFET (EP-3).",
          parts: ["12AX7 / TIS58"],
          refs: ["pre"]
        },
        {
          id: "rec",
          label: "Record Head\n+ Bias",
          role: "Record",
          edgeIn: "Ultrasonic Bias",
          plain: "Magnetizes moving tape or drum with gentle natural compression.",
          ee: "Record head + erase/bias oscillator.",
          parts: ["Rec head + bias osc"],
          refs: ["rec"]
        },
        {
          id: "media",
          label: "Tape Loop /\nDrum",
          role: "Core Stage",
          edgeIn: "Wow/Flutter",
          plain: "Physical movement delays audio naturally with organic warble and HF loss.",
          ee: '¼" magnetic tape loop or spinning steel magnetic drum (Echorec).',
          parts: ["Tape loop / Drum"],
          refs: ["media"]
        },
        {
          id: "pb",
          label: "Playback\nHead(s)",
          role: "Feedback",
          edgeIn: "Multi-Tap",
          plain: "Reads delayed signal back; distance sets echo time.",
          ee: "1 to 4 playback heads + repeat feedback loop.",
          parts: ["Playback head(s)"],
          refs: ["pb"]
        },
        {
          id: "mix",
          label: "Echo\nMixer",
          role: "Output",
          edgeIn: "Dry + Tape",
          plain: "Blends saturated echoes smoothly under dry guitar.",
          ee: "Echo Level + EQ output mixer.",
          parts: ["Output mixer"],
          refs: ["mix"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 14, y: 66, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [14, 66],
              [30, 66]
            ]
          },
          { t: "tube", x: 44, y: 66 },
          {
            t: "w",
            pts: [
              [58, 66],
              [76, 66]
            ]
          },
          { t: "ic", x: 96, y: 66, w: 38, h: 28, l: "REC\nHEAD" },
          {
            t: "w",
            pts: [
              [115, 66],
              [128, 66]
            ]
          },
          { t: "ic", x: 150, y: 66, w: 44, h: 34, l: "TAPE /\nDRUM" },
          {
            t: "w",
            pts: [
              [172, 66],
              [184, 66]
            ]
          },
          { t: "ic", x: 202, y: 66, w: 38, h: 28, l: "PB\nHEAD" },
          {
            t: "w",
            pts: [
              [221, 66],
              [244, 66]
            ]
          },
          {
            t: "w",
            pts: [
              [202, 80],
              [202, 114],
              [96, 114],
              [96, 80]
            ]
          },
          { t: "port", x: 244, y: 66, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 44, y: 98, l: "PREAMP", sm: true },
          { t: "txt", x: 150, y: 128, l: "REPEATS FEEDBACK", sm: true }
        ],
        hotspots: [
          {
            id: "pre",
            title: "Valve / JFET Preamp",
            plain: "Sweetens guitar tone with warm saturation even before hitting magnetic media.",
            ee: "ECC83/12AX7 tube or TIS58 JFET (EP-3).",
            parts: ["12AX7 / TIS58"],
            x: 26,
            y: 46,
            w: 38,
            h: 44
          },
          {
            id: "rec",
            title: "Record Head & Bias Osc.",
            plain: "Magnetizes moving tape or steel drum with gentle soft saturation.",
            ee: "Record head + ultrasonic erase/bias oscillator.",
            parts: ["Rec head"],
            x: 76,
            y: 48,
            w: 42,
            h: 36
          },
          {
            id: "media",
            title: "Tape Loop / Magnetic Drum",
            plain: "Physical motion creates natural echo delay, wow/flutter, and warm HF rolloff.",
            ee: '¼" tape loop (or spinning steel drum on Binson Echorec).',
            parts: ["Tape / Drum"],
            x: 126,
            y: 46,
            w: 48,
            h: 42
          },
          {
            id: "pb",
            title: "Playback Head(s)",
            plain: "Reads delayed signal back; spacing sets echo time and rhythm.",
            ee: "1 to 4 playback heads + feedback loop.",
            parts: ["PB head(s)"],
            x: 182,
            y: 48,
            w: 42,
            h: 36
          },
          {
            id: "mix",
            title: "Output Mixer",
            plain: "Blends warm repeating echoes under dry guitar.",
            ee: "Echo Level + EQ stage.",
            parts: ["Echo mix"],
            x: 214,
            y: 50,
            w: 36,
            h: 36
          }
        ]
      }
    },
    "spring-tank": {
      id: "spring-tank",
      name: "Spring Reverb Tank",
      kind: "spring",
      defaultScope: "delay-taps",
      scopeParam: "DWELL / MIX",
      stages: [
        {
          id: "drv",
          label: "Driver Amp\n+ Dwell",
          role: "Drive",
          edgeIn: "6K6 / Ge",
          plain: "Pushes audio energy hard into the springs (Dwell controls splash).",
          ee: "Tube power driver (6K6GT / 6AQ5) or solid-state Ge (Grampian).",
          parts: ["6K6GT / 6AQ5 / Ge"],
          refs: ["drv"]
        },
        {
          id: "xfmr",
          label: "Drive Coil\n/ Xfmr",
          role: "Transducer",
          edgeIn: "Elec → Mech",
          plain: "Converts electrical audio into physical vibration twisting the springs.",
          ee: "Step-down driver transformer + magnetic coil.",
          parts: ["Drive transformer"],
          refs: ["xfmr"]
        },
        {
          id: "tank",
          label: "Coiled\nSprings",
          role: "Core Stage",
          edgeIn: "Acoustic Delay",
          plain: "Bouncing sound waves create classic surf-rock 'drip' and metallic wash.",
          ee: "Accutronics Type 4 pan or compact hybrid mini tank.",
          parts: ["Spring pan"],
          refs: ["tank"]
        },
        {
          id: "rec",
          label: "Recovery\nAmp",
          role: "Recovery",
          edgeIn: "12AT7 / IC",
          plain: "Amplifies the tiny pickup voltage leaving the springs.",
          ee: "12AT7 / 6EU7 tube or op-amp recovery stage.",
          parts: ["12AT7 / Recovery"],
          refs: ["rec"]
        },
        {
          id: "mix",
          label: "Tone &\nMixer",
          role: "Output",
          edgeIn: "Dry + Drip",
          plain: "Blends wet spring splash and trims harsh treble.",
          ee: "Passive Tone + Mix blend.",
          parts: ["Mix / Tone"],
          refs: ["mix"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 14, y: 74, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [14, 74],
              [30, 74]
            ]
          },
          { t: "tube", x: 44, y: 74 },
          {
            t: "w",
            pts: [
              [58, 74],
              [74, 74]
            ]
          },
          { t: "xfmr", x: 88, y: 74 },
          {
            t: "w",
            pts: [
              [100, 74],
              [112, 74]
            ]
          },
          { t: "ic", x: 140, y: 74, w: 56, h: 32, l: "SPRING\nTANK" },
          {
            t: "w",
            pts: [
              [168, 74],
              [182, 74]
            ]
          },
          { t: "tube", x: 196, y: 74 },
          {
            t: "w",
            pts: [
              [210, 74],
              [244, 74]
            ]
          },
          {
            t: "w",
            pts: [
              [24, 74],
              [24, 34],
              [224, 34],
              [224, 74]
            ]
          },
          { t: "port", x: 244, y: 74, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 44, y: 108, l: "DRIVER", sm: true },
          { t: "txt", x: 196, y: 108, l: "RECOVERY", sm: true },
          { t: "txt", x: 124, y: 24, l: "DRY + MIX", sm: true }
        ],
        hotspots: [
          {
            id: "drv",
            title: "Driver Amp & Dwell",
            plain: "Pushes current hard into the springs; Dwell controls splash intensity.",
            ee: "6K6GT / 6AQ5 tube or solid-state Ge (Grampian).",
            parts: ["6K6GT / Ge"],
            x: 26,
            y: 54,
            w: 38,
            h: 44
          },
          {
            id: "xfmr",
            title: "Driver Transformer",
            plain: "Steps impedance down to twist the physical spring coils.",
            ee: "Audio output transformer + magnetic coil.",
            parts: ["Drive xfmr"],
            x: 70,
            y: 50,
            w: 38,
            h: 48
          },
          {
            id: "tank",
            title: "Coiled Spring Tank",
            plain: "Mechanical vibrations bounce back and forth for unmistakable surf-rock drip.",
            ee: "Accutronics Type 4 pan (or mini tank + PT2399).",
            parts: ["Spring pan"],
            x: 112,
            y: 54,
            w: 58,
            h: 40
          },
          {
            id: "rec",
            title: "Recovery Amp",
            plain: "Amplifies the tiny pickup voltage leaving the springs.",
            ee: "12AT7 / 6EU7 tube or op-amp stage.",
            parts: ["12AT7 / IC"],
            x: 178,
            y: 54,
            w: 38,
            h: 44
          },
          {
            id: "mix",
            title: "Mix & Tone",
            plain: "Blends wet splash with untouched dry guitar.",
            ee: "Passive Mix + Tone control.",
            parts: ["Mix / Tone"],
            x: 212,
            y: 52,
            w: 36,
            h: 44
          }
        ]
      }
    },
    "digital-dsp": {
      id: "digital-dsp",
      name: "Digital Signal Processing (DSP)",
      kind: "digital",
      defaultScope: "none",
      scopeParam: "LEVEL / MIX",
      stages: [
        {
          id: "in",
          label: "Analog In\n& Filter",
          role: "Input",
          edgeIn: "Anti-Alias",
          plain: "Prepares guitar signal cleanly before converting to numbers.",
          ee: "Input buffer + anti-aliasing low-pass filter.",
          parts: ["Analog front-end"],
          refs: ["in"]
        },
        {
          id: "adc",
          label: "ADC\nConvert",
          role: "Convert",
          edgeIn: "12–32 bit",
          plain: "Turns analog voltage into a stream of digital samples.",
          ee: "12-bit (vintage DD-2/RV-2) to 24/32-bit 96 kHz ADC.",
          parts: ["ADC"],
          refs: ["adc"]
        },
        {
          id: "dsp",
          label: "DSP / ASIC\nEngine",
          role: "Core Stage",
          edgeIn: "Closed IP",
          plain: "Custom processor calculates delays, reverbs, or multi-stage phasing mathematically.",
          ee: "Proprietary ASIC / SHARC / multi-core DSP firmware (sealed).",
          parts: ["DSP / Custom ASIC"],
          refs: ["dsp"]
        },
        {
          id: "dac",
          label: "DAC &\nFilter",
          role: "Convert",
          edgeIn: "Reconst.",
          plain: "Converts processed numbers back into smooth analog audio.",
          ee: "DAC + reconstruction low-pass filter.",
          parts: ["DAC"],
          refs: ["dac"]
        },
        {
          id: "mix",
          label: "Wet/Dry\nOutput",
          role: "Output",
          edgeIn: "Analog Dry?",
          plain: "Some DSP pedals digitize everything; others keep dry guitar pure analog.",
          ee: "Digital mix or zero-latency analog dry-through.",
          parts: ["Output mixer"],
          refs: ["mix"]
        }
      ],
      schematic: {
        viewBox: [256, 152],
        primitives: [
          { t: "port", x: 14, y: 74, l: "IN", dx: 0, dy: -9 },
          {
            t: "w",
            pts: [
              [14, 74],
              [30, 74]
            ]
          },
          { t: "ic", x: 54, y: 74, w: 36, h: 28, l: "ADC" },
          {
            t: "w",
            pts: [
              [72, 74],
              [90, 74]
            ]
          },
          { t: "dash", x: 90, y: 48, w: 76, h: 52 },
          { t: "ic", x: 128, y: 74, w: 62, h: 36, l: "DSP / ASIC\n(CLOSED)" },
          {
            t: "w",
            pts: [
              [166, 74],
              [184, 74]
            ]
          },
          { t: "ic", x: 202, y: 74, w: 36, h: 28, l: "DAC" },
          {
            t: "w",
            pts: [
              [220, 74],
              [244, 74]
            ]
          },
          {
            t: "w",
            pts: [
              [24, 74],
              [24, 30],
              [230, 30],
              [230, 74]
            ]
          },
          { t: "port", x: 244, y: 74, l: "OUT", dx: 0, dy: -9 },
          { t: "txt", x: 128, y: 20, l: "OPT. ANALOG DRY-THROUGH", sm: true },
          { t: "txt", x: 128, y: 118, l: "PROPRIETARY FIRMWARE", sm: true }
        ],
        hotspots: [
          {
            id: "in",
            title: "Analog Front-End",
            plain: "Buffers guitar and cuts ultra-high frequencies before digital conversion.",
            ee: "Buffer + anti-aliasing low-pass filter.",
            parts: ["Anti-alias LPF"],
            x: 14,
            y: 54,
            w: 34,
            h: 42
          },
          {
            id: "adc",
            title: "ADC Converter",
            plain: "Turns analog guitar voltage into a stream of numbers.",
            ee: "12-bit (DD-2/RV-2) to 24/32-bit 96 kHz.",
            parts: ["ADC"],
            x: 36,
            y: 56,
            w: 38,
            h: 36
          },
          {
            id: "dsp",
            title: "DSP / Custom ASIC",
            plain: "Calculates echoes, reverbs, or multi-stage phasing mathematically inside closed firmware.",
            ee: "Custom Roland ASIC, CS4811, or SHARC DSP.",
            parts: ["DSP / ASIC"],
            x: 92,
            y: 48,
            w: 72,
            h: 52
          },
          {
            id: "dac",
            title: "DAC Converter",
            plain: "Rebuilds smooth analog audio from the processor output.",
            ee: "DAC + reconstruction filter.",
            parts: ["DAC"],
            x: 184,
            y: 56,
            w: 38,
            h: 36
          },
          {
            id: "mix",
            title: "Dry / Wet Mix",
            plain: "Some DSP pedals digitize everything; others keep dry guitar pure analog.",
            ee: "Digital mix or zero-latency analog dry-through.",
            parts: ["Mix / Dry"],
            x: 214,
            y: 46,
            w: 36,
            h: 48
          }
        ]
      }
    }
  },
  pedals: {
    "ts-od855": {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), mA not confirmed",
      gnd: "neg",
      parts: [
        "Early Overdrive II: Big Muff-like fuzzier topology",
        "Later OD-855: Nisshin op-amp OD predecessor to TS-808"
      ],
      sum: "Pre-TS-808 Nisshin build; early Overdrive II runs used a fuzzier Big Muff-like topology while later lighter-green OD-855 units moved toward the Tube Screamer voicing.",
      sd: {
        clip: {
          plain:
            "Earlier Overdrive II units ran a fuzzier, heavier-bass circuit; later lighter-green OD-855 units sit closer to the TS-808 soft-clip line.",
          parts: ["Discrete/IC details vary by revision (Not confirmed)"]
        }
      },
      cmp: {
        with: "ts808",
        label: "vs. TS-808",
        note: "Direct predecessor in the Nisshin/Ibanez green line with heavier low end than the refined TS-808."
      },
      s: [{ n: "Analog Man: Tube Screamer history", u: "https://analogman.com/tshist.htm" }]
    },
    ts808: {
      a: "ts-soft-clip",
      pwr: "9V DC (or 9V battery), ~7–8 mA",
      gnd: "neg",
      parts: [
        "IC1: JRC4558D (some RC4558P)",
        "D1/D2: 2× 1S1588 Si (symmetrical)",
        "Output R: 100 Ω / 10 kΩ",
        "Q1/Q2: 2SC1815 NPN buffers"
      ],
      sum: "Canonical root of the TS soft-clip archetype: dual NPN emitter-follower buffers flanking a JRC4558D feedback soft-clipper (~720 Hz HPF) and active RC tilt tone control.",
      cmp: {
        with: "boss-sd1",
        label: "vs. SD-1",
        note: "TS-808 clips symmetrically (2 Si diodes); Boss SD-1 clips asymmetrically (3 Si diodes, 2:1)."
      },
      s: [
        { n: "ElectroSmash: Tube Screamer analysis", u: "https://www.electrosmash.com/posts/tube-screamer-analysis/" },
        {
          n: "Reverb: Tube Screamer tones of five famous players",
          u: "https://reverb.com/news/how-to-use-your-tube-screamer-to-dial-in-the-tones-of-five-famous-players"
        }
      ]
    },
    "maxon-od808": {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~7–8 mA",
      gnd: "neg",
      parts: [
        "IC1: JRC4558D",
        "Reissue (~2000): TS10-family / TS9–TS10 output section",
        "2× Si feedback clipping diodes"
      ],
      sum: "Maxon's circa-2000 OD808 reissue (distinct from the late-70s original) uses the TS10-era circuit and TS9/TS10 output section with JRC4558D op-amp.",
      sd: {
        out: {
          plain:
            "The circa-2000 Maxon OD808 reissue pairs the TS10-era circuit topology and TS9/TS10 output section rather than the late-70s TS-808 narrow-box spec.",
          parts: ["TS9/TS10 output divider", "JRC4558D"]
        }
      },
      cmp: {
        with: "ts808",
        label: "vs. TS-808",
        note: "Circa-2000 reissue shares core TS DNA under the maker's own badge but uses the TS10 circuit/output revision."
      },
      s: [
        {
          n: "Guitar.com: Maxon OD808 and OD-9 review",
          u: "https://guitar.com/reviews/effects-pedal/maxon-od808-od-9/"
        },
        { n: "Analog Man: Tube Screamer history", u: "https://analogman.com/tshist.htm" }
      ]
    },
    ts9: {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~7–8 mA",
      gnd: "neg",
      parts: [
        "IC1: Toshiba TA75558P / JRC4558D (varied by run)",
        "D1/D2: 2× Si (symmetrical)",
        "Output R: 470 Ω / 100 kΩ"
      ],
      sum: "Electrically almost identical to the TS-808 save for two output-section resistors (470 Ω series, 100 kΩ shunt) and TA75558/JRC4558D chip variation.",
      sd: {
        out: {
          plain:
            "Output divider resistors changed from TS-808's 100 Ω / 10 kΩ to 470 Ω / 100 kΩ — slightly altering output impedance and brightness.",
          parts: ["R_out: 470 Ω", "R_shunt: 100 kΩ"]
        }
      },
      cmp: {
        with: "ts808",
        label: "vs. TS-808",
        note: "Audio circuit differs by only two output resistors (470 Ω/100 kΩ vs. 100 Ω/10 kΩ) plus varied op-amp vendors."
      },
      s: [
        {
          n: "Guitar.com: Maxon OD808 and OD-9 review",
          u: "https://guitar.com/reviews/effects-pedal/maxon-od808-od-9/"
        },
        { n: "Analog Man: Tube Screamer history", u: "https://analogman.com/tshist.htm" },
        {
          n: "Guitar World: Stevie Ray Vaughan's Tube Screamer",
          u: "https://guitarworld.com/features/stevie-ray-vaughan-tube-screamer"
        }
      ]
    },
    st9: {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~7–10 mA",
      gnd: "neg",
      parts: [
        "Multiple dual op-amps (JRC4558D)",
        "Active pre-clipping Mid-Boost stage",
        "2× Si feedback clipping diodes"
      ],
      sum: "1984 expanded 9-series variant adding a dedicated active Mid Boost stage using extra JRC4558D op-amp stages alongside the classic soft clipper.",
      sd: {
        clip: {
          label: "Mid-Boost +\nSoft Clip",
          plain:
            "Adds an active mid-range boost circuit with its own Mid Boost knob ahead of/around the core TS clipping stage.",
          parts: ["Multi-op-amp JRC4558D layout", "Mid Boost active EQ"]
        }
      },
      cmp: {
        with: "ts9",
        label: "vs. TS9",
        note: "Expands the TS9 with extra op-amp stages powering a dedicated Mid Boost control."
      },
      s: [{ n: "Analog Man: Tube Screamer history", u: "https://analogman.com/tshist.htm" }]
    },
    ts10: {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~7–8 mA",
      gnd: "neg",
      parts: [
        "IC1: JRC4558D or Toshiba TA75558",
        "2× Si feedback clipping diodes",
        "Minor buffer/filtering capacitor updates"
      ],
      sum: "1986 Power Series revision shipping with either JRC4558D or Toshiba TA75558 op-amp and minor input/output buffer layout revisions.",
      sd: {
        in: {
          plain:
            "Slightly revised input/output buffering layout compared to the 9-series while keeping the core feedback soft-clipping architecture.",
          parts: ["JRC4558D / TA75558", "Power Series PCB layout"]
        }
      },
      cmp: {
        with: "ts9",
        label: "vs. TS9",
        note: "Ships with JRC4558D or Toshiba TA75558 op-amp inside the 1986 Power Series PCB layout."
      },
      s: [
        {
          n: "Premier Guitar: The ultimate Tube Screamer mod guide",
          u: "https://www.premierguitar.com/the-ultimate-tube-screamer-mod-guide"
        },
        {
          n: "Guitar World: Stevie Ray Vaughan's Tube Screamer",
          u: "https://guitarworld.com/features/stevie-ray-vaughan-tube-screamer"
        },
        {
          n: "Reverb: Tube Screamer tones of five famous players",
          u: "https://reverb.com/news/how-to-use-your-tube-screamer-to-dial-in-the-tones-of-five-famous-players"
        }
      ]
    },
    ts5: {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~7–8 mA",
      gnd: "neg",
      parts: ["Dual op-amp (4558-family / TA75558)", "2× Si feedback diodes", "Cost-reduced Soundtank plastic housing"],
      sum: "Budget Soundtank housing carrying the core TS10-era analog soft-clip circuit with minimal power draw (~7–8 mA).",
      cmp: {
        with: "ts10",
        label: "vs. TS10",
        note: "Core analog soft-clip circuit descends from the TS10 in a lightweight Soundtank plastic shell."
      },
      s: [
        { n: "Analog Man: Tube Screamer history", u: "https://analogman.com/tshist.htm" },
        {
          n: "Premier Guitar: The ultimate Tube Screamer mod guide",
          u: "https://www.premierguitar.com/the-ultimate-tube-screamer-mod-guide"
        }
      ]
    },
    "ts9-ri": {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~7–8 mA",
      gnd: "neg",
      parts: ["IC1: TA75558P / NJM4558D (varied by era)", "2× Si feedback diodes", "Output R: 470 Ω / 100 kΩ"],
      sum: "1992 reissue restoring the classic TS9 topology and 470 Ω / 100 kΩ output divider.",
      cmp: {
        with: "ts9",
        label: "vs. Vintage TS9",
        note: "1992 Maxon/Ibanez reissue replicating the vintage TS9 resistor values and FET switching."
      }
    },
    ts9dx: {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~8 mA",
      gnd: "neg",
      parts: [
        "4-position rotary mode switch",
        "Selectable extra clipping diodes & low-end cap networks",
        "Dual op-amp soft clipper"
      ],
      sum: "Expands the TS9 RI with a 4-way rotary switch modifying low-end frequency response, gain, and clipping headroom.",
      sd: {
        clip: {
          label: "4-Mode\nSoft Clip",
          plain:
            "Rotary switch selects TS9 stock plus +, Hot, and Turbo modes by adding extra clipping/gain/low-end capacitor networks.",
          parts: ["4-way Mode switch", "Extra diode/RC gain banks"]
        }
      },
      cmp: {
        with: "ts9-ri",
        label: "vs. TS9 RI",
        note: "Adds 3 extra voicing modes (+, Hot, Turbo) via switched RC/clipping networks around the TS9 core."
      },
      s: [
        { n: "Analog Man: Ibanez TS9DX Turbo Tube Screamer", u: "https://analogman.com/ts9dx.htm" },
        { n: "Analog Man: Tube Screamer history", u: "https://analogman.com/tshist.htm" },
        { n: "Ibanez: TS9DX", u: "https://www.ibanez.com/na/products/detail/ts9dx_99.html" }
      ]
    },
    ts7: {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~8–9 mA",
      gnd: "neg",
      parts: ["TS9 / HOT toggle switch", "Dual op-amp soft clipper", "2× Si feedback diodes + Hot gain boost network"],
      sum: "Tone-Lok enclosure variant retaining the TS9 soft-clip core while adding a switchable Hot boost mode.",
      sd: {
        clip: {
          plain:
            "Adds a Hot toggle modifying the feedback gain/clipping voicing for higher saturation than standard TS9 mode.",
          parts: ["TS9/HOT mode switch"]
        }
      },
      cmp: {
        with: "ts9-ri",
        label: "vs. TS9 RI",
        note: "Same core analog circuit with Tone-Lok recessed knobs and an added Hot gain mode."
      },
      s: [
        { n: "Analog Man: Tube Screamer history", u: "https://analogman.com/tshist.htm" },
        {
          n: "Reverb: Why the Ibanez Tone-Lok pedals were gone too soon",
          u: "https://reverb.com/news/wild-things-why-the-ibanez-tone-lok-pedals-were-gone-too-soon"
        }
      ]
    },
    "ts808-ri": {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~7–8 mA",
      gnd: "neg",
      parts: ["IC1: JRC4558D (NJM4558D)", "D1/D2: 2× Si (symmetrical)", "Output R: 100 Ω / 10 kΩ"],
      sum: "2004 reissue matching the original TS-808 component topology, JRC4558D op-amp, and 100 Ω / 10 kΩ output section.",
      cmp: {
        with: "ts808",
        label: "vs. Vintage TS-808",
        note: "Modern reissue honoring the 1979 JRC4558D chip and 100 Ω / 10 kΩ output section."
      },
      s: [
        { n: "Analog Man: Tube Screamer history", u: "https://analogman.com/tshist.htm" },
        { n: "Sweetwater: Ibanez TS808", u: "https://www.sweetwater.com/store/detail/ts808" }
      ]
    },
    ts808hw: {
      a: "ts-soft-clip",
      pwr: "9V DC (~7 mA) or 18V DC (~11 mA), center-neg",
      gnd: "neg",
      parts: [
        "Hand-wired turret board",
        "IC1: JRC4558D",
        "18V-capable filtering caps",
        "Heavy-gauge MOGAMI OFC hookup wire"
      ],
      sum: "Hand-wired boutique reissue using JRC4558D on a turret board with 18V DC support (~7 mA @ 9V / ~11 mA @ 18V).",
      sd: {
        out: {
          plain:
            "Upgraded cap voltage ratings allow safe 18V DC operation for higher headroom alongside hand-wired true bypass switching.",
          parts: ["JRC4558D", "18V cap rating", "Turret board"]
        }
      },
      cmp: {
        with: "ts808-ri",
        label: "vs. TS808 RI",
        note: "Replaces PCB & FET switching with hand-wired turret construction, true bypass, and 18V headroom support."
      },
      s: [{ n: "Analog Man: Tube Screamer history", u: "https://analogman.com/tshist.htm" }]
    },
    ts9b: {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), 10 mA",
      gnd: "neg",
      parts: ["Dual op-amp TS overdrive core", "Active Bass & Treble EQ stage", "Clean/Drive Mix blend stage"],
      sum: "Bass-tuned TS9 variant featuring active Bass/Treble EQ and a clean Mix blend to preserve low frequencies; official draw 10 mA.",
      sd: {
        tone: {
          label: "2-Band EQ +\nClean Mix",
          plain:
            "Replaces the single Tone knob with dedicated active Bass/Treble controls and a Mix control blending clean low end.",
          parts: ["Active Bass/Treble", "Parallel Mix blend"]
        }
      },
      cmp: {
        with: "ts9-ri",
        label: "vs. TS9 RI",
        note: "Adds parallel clean Mix and active 2-band EQ so bass fundamentals stay intact."
      },
      s: [
        {
          n: "Premier Guitar: Ibanez TS9B Bass Tube Screamer review",
          u: "https://www.premierguitar.com/articles/Ibanez_TS9B_Bass_Tube_Screamer_Pedal_Review"
        }
      ]
    },
    tsmini: {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg, ~7–8 mA",
      gnd: "neg",
      parts: ["IC1: JRC4558D (surface-mount SMD)", "SMD resistor/cap array", "2× Si feedback clipping diodes"],
      sum: "Surface-mount miniature rebuild of the classic JRC4558D TS-808 circuit with mechanical true bypass.",
      cmp: {
        with: "ts808-ri",
        label: "vs. TS808 RI",
        note: "Miniaturized SMD layout of the TS-808 core using mechanical true bypass instead of FET switching."
      },
      s: [
        { n: "Ibanez: TSMINI", u: "https://www.ibanez.com/usa/products/detail/ts_mini_02.html" },
        {
          n: "Guitar.com: Maxon OD808 and OD-9 review",
          u: "https://guitar.com/reviews/effects-pedal/maxon-od808-od-9/"
        }
      ]
    },
    nts: {
      a: "ts-soft-clip",
      pwr: "9V DC (~50 mA) or 18V DC (~60 mA), center-neg",
      gnd: "neg",
      parts: [
        "Korg Nutube 6P1 (dual-triode VFD vacuum tube)",
        "DC-DC converter (TPS62175-type) for filament/plate rails",
        "Supporting op-amps + Clean Mix blend"
      ],
      sum: "Co-developed with Korg: embeds a Nutube 6P1 vacuum fluorescent dual-triode tube stage and onboard DC-DC converter inside the Tube Screamer lineage (50 mA @ 9V).",
      sd: {
        clip: {
          label: "Nutube 6P1\nTriode Clip",
          plain:
            "Replaces traditional diode feedback clipping with a real Korg Nutube 6P1 vacuum fluorescent triode tube stage and clean Mix blend.",
          parts: ["Korg Nutube 6P1", "Internal DC-DC supply", "Mix pot"]
        }
      },
      cmp: {
        with: "ts808-ri",
        label: "vs. TS808 RI",
        note: "Major structural departure: real dual-triode Nutube 6P1 clipping + DC-DC rail converter pushes current draw to 50 mA."
      },
      s: [
        {
          n: "MusicRadar: Ibanez unveils Nutube NTS Tube Screamer",
          u: "https://www.musicradar.com/news/namm-2018-ibanez-unveils-korg-nutube-equipped-nts-tube-screamer-overdrive-pedal"
        },
        { n: "Sweetwater: Ibanez Nu Tubescreamer", u: "https://www.sweetwater.com/store/detail/NuTubeScreamer" }
      ]
    },
    "keeley-ts9": {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~7–8 mA",
      gnd: "neg",
      parts: [
        "Upgraded TI RC4558P (or JRC4558)",
        "Metal-film coupling caps",
        "Expanded gain/bass feedback mod (Mod Plus: 20k/2.4k)"
      ],
      sum: "Classic Keeley Mod Plus component upgrade swapping the op-amp to RC4558P, upgrading film caps, and opening up low end and gain range.",
      sd: {
        clip: {
          plain:
            "Replaces stock feedback resistors and coupling capacitors for wider bass response, lower noise, and extra gain ceiling.",
          parts: ["RC4558P", "Upgraded film caps", "Adjusted feedback R values"]
        }
      },
      cmp: {
        with: "ts9-ri",
        label: "vs. Stock TS9",
        note: "Retains the TS9 PCB topology while upgrading the op-amp, coupling caps, and feedback gain values."
      },
      s: [
        { n: "Sound Pure: Keeley TS-9 Mod Plus", u: "https://www.soundpure.com/p/keeley-ts-9-mod-plus/4374" },
        {
          n: "Effects Bay: Keeley modded TS9 Baked Mod",
          u: "https://www.effectsbay.com/2010/01/keeley-modded-ibanez-ts9-baked-mod-tube-screamer"
        }
      ]
    },
    "boss-sd1": {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg (Boss PSA), ~4 mA",
      gnd: "neg",
      parts: [
        "IC1: NEC uPC4558C / JRC4558D",
        "D4–D6: 3× Si (asymmetrical 2:1 ratio)",
        "Derived from Boss OD-1 + Tone control"
      ],
      sum: "Derived from Boss's 1977 OD-1 with added tone control; uses 3 silicon diodes (2:1 asymmetric) inside a uPC4558C/JRC4558D feedback loop (~4 mA).",
      sc: "asym-clip",
      sd: {
        clip: {
          label: "Asym Soft\nClip (3× Si)",
          plain:
            "Places two silicon diodes in one direction and one in the other inside the feedback loop, clipping peaks unevenly for extra even-order harmonics.",
          parts: ["uPC4558C / JRC4558D", "3× Si diodes (2:1)", "47 nF HPF cap"]
        }
      },
      cmp: {
        with: "ts808",
        label: "vs. TS-808",
        note: "Boss's 1981 rival derived from its 1977 OD-1: asymmetric 3-diode clipping vs. TS-808's symmetric 2-diode pair."
      },
      s: [
        { n: "Boss: SD-1 Super OverDrive", u: "https://www.boss.info/US/products/sd-1/" },
        {
          n: "Guitar Player: In praise of the Boss SD-1",
          u: "https://guitarplayer.com/gear/in-praise-of-the-boss-sd1-super-overdrive-pedal"
        }
      ]
    },
    "muff-fuzz": {
      a: "muff-4stage",
      pwr: "9V battery (early plug-in box), ~1–2 mA (est.)",
      gnd: "pos",
      parts: [
        "Early 1969: 2× Si NPN transistors + 2× clipping diodes (NOT 4-stage Muff!)",
        "Later mid-70s rev: JRC4558 dual op-amp"
      ],
      sum: "Early 1969 plug-in precursor using only 2 transistors + clipping diodes (later op-amp rev); vintage wiring requires isolated power.",
      sd: {
        clip1: {
          label: "2-Transistor\nPre-Muff",
          plain:
            "NOT a 4-stage Big Muff! Early 1969 Muff Fuzz uses just 2 transistors with symmetrical clipping diodes; mid-70s versions switched to a 4558 op-amp.",
          parts: ["2× NPN transistors + D1/D2", "Positive-ground vintage wiring"]
        }
      },
      cmp: {
        with: "bm-tri",
        label: "vs. Triangle BMP",
        note: "Simpler 2-transistor ancestor that evolved into the 4-stage Triangle Big Muff Pi."
      },
      s: [
        {
          n: "EHX: Muff Overdrive (Muff Fuzz reissue) manual",
          u: "https://www.ehx.com/wp-content/uploads/2021/03/muff-overdrive.pdf"
        },
        {
          n: "Guitar Player: Electro-Harmonix Big Muff history",
          u: "https://www.guitarplayer.com/gear/electro-harmonix-big-muff-history"
        }
      ]
    },
    "bm-tri": {
      a: "muff-4stage",
      pwr: "9V battery (or 3.5mm +tip DC on later runs), ~2–5 mA",
      gnd: "neg",
      parts: [
        "4× Si NPN transistors (often 2N5133 / FS36999)",
        "4× Si clipping diodes (2 feedback pairs)",
        "Passive mid-scoop RC tone stack"
      ],
      sum: "Original V1 4-transistor Big Muff Pi (1969–73) establishing the cascaded input boost → 2 diode-feedback clippers → mid-scoop stack → recovery amp.",
      cmp: {
        with: "bm-ram",
        label: "vs. Ram's Head",
        note: "V1 Triangle shares the 4-stage topology with slightly wider frequency balance and varied early transistor specs."
      },
      s: [
        {
          n: "Guitar Player: Electro-Harmonix Big Muff history",
          u: "https://www.guitarplayer.com/gear/electro-harmonix-big-muff-history"
        }
      ]
    },
    "bm-tri-ri": {
      a: "muff-4stage",
      pwr: "9V DC center-neg (or 9V battery), ~2–5 mA (exact mA Not confirmed)",
      gnd: "neg",
      parts: ["4× modern NPN Si transistors (SMD/compact)", "4× Si clipping diodes", "V1 Triangle component values"],
      sum: "2018 faithful reissue of the V1 Triangle circuit in a compact chassis with LED and standard 9V DC.",
      cmp: {
        with: "bm-tri",
        label: "vs. 1969 Triangle",
        note: "2018 Nano-chassis reissue faithfully voicing the V1 Triangle circuit with standard 9V DC and true bypass."
      },
      s: [
        {
          n: "Guitar World: Big Muff review round-up",
          u: "https://www.guitarworld.com/features/electro-harmonix-big-muff-review-round-up"
        }
      ]
    },
    "bm-ram": {
      a: "muff-4stage",
      pwr: "9V battery (early 3.5mm DC on later), ~2–5 mA",
      gnd: "neg",
      parts: [
        "4× Si NPN (FS36999 / BC239C / 2N5088 depending on batch)",
        "4× Si clipping diodes",
        "Slightly tighter/airier RC values vs. V1"
      ],
      sum: "V2 Ram's Head era (1973–77) featuring classic 4-stage silicon architecture with slightly brighter, tighter coupling/filter caps.",
      cmp: {
        with: "bm-tri",
        label: "vs. Triangle",
        note: "V2 revision (1973–77) prized for a slightly more scooped, articulate high end and note separation."
      },
      s: [
        {
          n: "Premier Guitar: EHX Big Muff 2 review",
          u: "https://www.premierguitar.com/reviews/pedals/ehx-big-muff-2-review"
        }
      ]
    },
    "bm-ram-ri": {
      a: "muff-4stage",
      pwr: "9V DC center-neg (or 9V battery), ~2–5 mA (exact mA Not confirmed)",
      gnd: "neg",
      parts: [
        "4× Si NPN (modern equivalents of 1973 Violet Ram's Head)",
        "4× Si clipping diodes",
        "Compact reissue PCB"
      ],
      sum: "2019 compact reissue accurately voicing the sought-after 1973 Violet Ram's Head Big Muff.",
      cmp: {
        with: "bm-ram",
        label: "vs. 1973 Ram's Head",
        note: "2019 Nano reissue reproducing the revered 1973 Violet Ram's Head circuit values."
      },
      s: [
        {
          n: "Reverb News: EHX reissues the Ram's Head Big Muff Pi",
          u: "https://reverb.com/news/ehx-reissues-the-rams-head-big-muff-pi"
        },
        {
          n: "Guitar World: Big Muff review round-up",
          u: "https://www.guitarworld.com/features/electro-harmonix-big-muff-review-round-up"
        }
      ]
    },
    "bm-v3": {
      a: "muff-4stage",
      pwr: "9V battery / 3.5mm +tip DC, ~2–5 mA",
      gnd: "neg",
      parts: ["4× Si NPN (standardized 3003 PCB era)", "4× Si clipping diodes", "On/Off switch transition"],
      sum: "Transitional V3 black-and-red era standardizing the 4-transistor PCB layout before EHX moved briefly to op-amps.",
      cmp: {
        with: "bm-ram",
        label: "vs. Ram's Head",
        note: "1976 V3 standardized the Big Muff board layout prior to the 1978 Op-Amp redesign."
      },
      s: [{ n: "ElectroSmash: Big Muff Pi analysis", u: "https://electrosmash.com/big-muff-pi-analysis" }]
    },
    "bm-opamp": {
      a: "muff-opamp",
      pwr: "9V battery / 3.5mm +tip DC, ~5–8 mA (est.)",
      gnd: "neg",
      parts: [
        "IC1: RC4558 dual op-amp (input/recovery)",
        "IC2: UA741 single op-amp (high-gain fuzz clipper)",
        "Shunt Si diodes to ground"
      ],
      sum: "V4/V5 IC Big Muff swapping discrete transistors for RC4558 + UA741 op-amps, creating a denser, more aggressive wall-of-sound fuzz.",
      sd: {
        clip: {
          label: "UA741 IC\nClipper",
          plain:
            "Replaces the 4 discrete transistors with an RC4558 + UA741 op-amp pair driving hard clipping diodes for a huge, gritty wall of sound.",
          parts: ["RC4558", "UA741", "Hard-clipping diodes"]
        }
      },
      cmp: {
        with: "bm-v3",
        label: "vs. V3 Transistor",
        note: "Complete topology swap: op-amp gain stages (RC4558 + UA741) instead of 4 cascaded NPN transistors."
      },
      s: [
        {
          n: "Guitar Center Riffs: Big Muff guide and history",
          u: "https://guitarcenter.com/riffs/buying-guides/amplifiers--effects/electro-harmonix-big-muff-guide-history"
        }
      ]
    },
    "bm-opamp-ri": {
      a: "muff-opamp",
      pwr: "9V DC center-neg (or 9V battery), ~5–10 mA (exact mA Not confirmed)",
      gnd: "neg",
      parts: ["Dual op-amp + single op-amp V4/V5 topology", "Hard-clipping Si diodes", "Tone Bypass switch"],
      sum: "2017 compact reissue recreating the late-70s IC Big Muff with an external Tone Bypass toggle.",
      cmp: {
        with: "bm-opamp",
        label: "vs. 1978 Op-Amp",
        note: "2017 compact reissue faithful to the late-70s op-amp circuit with added external Tone Bypass switch."
      },
      s: [
        { n: "EHX: Op-Amp Big Muff Pi", u: "https://www.ehx.com/products/op-amp-big-muff-pi/" },
        {
          n: "EHX: Op-Amp Big Muff Pi manual",
          u: "https://www.ehx.com/wp-content/uploads/2021/01/op-amp-big-muff-pi-manual.pdf"
        },
        {
          n: "Guitar World: Big Muff review round-up",
          u: "https://www.guitarworld.com/features/electro-harmonix-big-muff-review-round-up"
        }
      ]
    },
    "sov-cw": {
      a: "muff-4stage",
      pwr: "9V battery, ~3–6 mA",
      gnd: "neg",
      parts: [
        "4× Russian NPN Si (KT3102E-family)",
        "Larger 47 nF coupling/clipping caps",
        "Thicker mid/low-end tone stack"
      ],
      sum: "First Russian Sovtek Big Muff (~1991 'Civil War') built with local KT3102E-family transistors and heavier low-end/mid-friendly capacitor values.",
      cmp: {
        with: "bm-v3",
        label: "vs. USA V3",
        note: "Russian Sovtek redesign using KT3102E transistors and tweaked tone-stack caps for flatter mids and thicker bass."
      },
      s: [
        { n: "EHX: Sovtek Deluxe Big Muff Pi", u: "https://www.ehx.com/products/sovtek-deluxe-big-muff-pi/" },
        {
          n: "Premier Guitar: EHX Big Muff 2 review",
          u: "https://www.premierguitar.com/reviews/pedals/ehx-big-muff-2-review"
        }
      ]
    },
    "sov-tall": {
      a: "muff-4stage",
      pwr: "9V battery, ~3–6 mA",
      gnd: "neg",
      parts: ["4× Russian Si NPN (KT3102E-class)", "47 nF coupling/clipping caps", "Tall-font olive-green chassis"],
      sum: "Circa-1994 Tall Font Green Russian carrying forward the thick, booming Russian transistor Muff topology.",
      cmp: {
        with: "sov-cw",
        label: "vs. Civil War",
        note: "Direct continuation of the Civil War circuit in the olive-green Tall Font steel enclosure."
      },
      s: [
        {
          n: "Reverb News: A glance at Russian Muff clones",
          u: "https://reverb.com/news/mean-green-rock-machine-a-glance-at-russian-muff-clones"
        },
        { n: "EHX: Sovtek Deluxe Big Muff Pi", u: "https://www.ehx.com/products/sovtek-deluxe-big-muff-pi/" }
      ]
    },
    "sov-green": {
      a: "muff-4stage",
      pwr: "9V battery, ~3–6 mA",
      gnd: "neg",
      parts: ["4× Russian Si NPN (KT3102E)", "Larger 47 nF low-end caps", "Bubble-font olive-green housing"],
      sum: "Iconic olive-green Sovtek Russian Muff (~1994+) famed for thick low end and smoother midrange via larger capacitor values.",
      cmp: {
        with: "sov-tall",
        label: "vs. Tall Font",
        note: "Later Bubble Font Green Russian refinement keeping the celebrated deep sub-bass and smooth sustain."
      },
      s: [
        {
          n: "Coda Effects: Sovtek Bubble Font Russian Big Muff",
          u: "https://www.coda-effects.com/2018/02/sovtek-bubble-font-russian-big-muff-1995.html"
        }
      ]
    },
    "sov-black": {
      a: "muff-4stage",
      pwr: "9V battery, ~3–6 mA",
      gnd: "neg",
      parts: ["4× Russian Si NPN (KT3102E / BC547 equivalents)", "Slightly darker/less gainy Russian RC values"],
      sum: "Late-90s/2000s black-chassis Sovtek Big Muff continuing the heavy Russian 4-transistor topology.",
      cmp: {
        with: "sov-green",
        label: "vs. Green Russian",
        note: "Final Russian Sovtek era retaining thick bass with minor value tweaks inside the black chassis."
      },
      s: [
        {
          n: "Premier Guitar: Russian Big Muff Pi mods",
          u: "https://www.premierguitar.com/articles/Electro_Harmonix_Russian_Big_Muff_Pi_Pedal_Mods"
        }
      ]
    },
    "green-ri": {
      a: "muff-4stage",
      pwr: "9V DC center-neg (or 9V battery), ~5 mA (est.)",
      gnd: "neg",
      parts: [
        "4× modern Si NPN transistors (Green Russian voicing)",
        "47 nF low-end coupling/clipping caps",
        "Standard 9V DC jack"
      ],
      sum: "2017 compact reissue bringing the booming Green Russian topology to modern pedalboards.",
      cmp: {
        with: "sov-green",
        label: "vs. Vintage Green Russian",
        note: "2017 Nano reissue capturing the Tall Font / Bubble Font Green Russian voicing with modern true bypass."
      },
      s: [
        { n: "EHX: Green Russian Big Muff Pi", u: "https://www.ehx.com/products/green-russian-big-muff-pi/" },
        {
          n: "Guitar World: Big Muff review round-up",
          u: "https://www.guitarworld.com/features/electro-harmonix-big-muff-review-round-up"
        }
      ]
    },
    "bm-nyc": {
      a: "muff-4stage",
      pwr: "9V DC (3.5mm +tip early, 2.1mm later), ~3–6 mA",
      gnd: "neg",
      parts: ["4× Si NPN (2N5088)", "4× 1N914 / 1N4148 Si diodes", "Classic USA V9 scooped tone stack"],
      sum: "2000 NYC reissue anchoring modern Big Muff production with 4× 2N5088 transistors and deep mid-scoop voicing.",
      cmp: {
        with: "bm-v3",
        label: "vs. V3",
        note: "Year-2000 return to US production establishing the modern 2N5088 scooped Big Muff standard."
      },
      s: [{ n: "EHX: Big Muff Pi (NYC)", u: "https://www.ehx.com/products/big-muff-pi/" }]
    },
    "little-bm": {
      a: "muff-4stage",
      pwr: "9V DC center-neg (or 9V battery), ~3–6 mA",
      gnd: "neg",
      parts: ["4× Si NPN (SMD / compact PCB)", "4× Si clipping diodes", "XO die-cast housing"],
      sum: "2006 compact XO version of the modern 4-transistor NYC Big Muff Pi.",
      cmp: {
        with: "bm-nyc",
        label: "vs. NYC Big Box",
        note: "Shrinks the NYC Big Muff circuit into a compact XO housing with standard 2.1mm DC jack."
      },
      s: [{ n: "EHX: Little Big Muff Pi", u: "https://shop.ehx.com/item/little%20big%20muff" }]
    },
    "nano-bm": {
      a: "muff-4stage",
      pwr: "9V DC center-neg (or 9V battery), ~3–6 mA",
      gnd: "neg",
      parts: ["4× Si NPN (SMD)", "4× Si clipping diodes", "Nano enclosure"],
      sum: "2013 Nano-sized SMD realization of the classic 4-transistor NYC Big Muff Pi.",
      cmp: {
        with: "bm-nyc",
        label: "vs. NYC Big Box",
        note: "Full NYC Big Muff circuit squeezed onto a compact surface-mount Nano PCB."
      },
      s: [
        { n: "EHX: Nano Big Muff Pi", u: "https://www.ehx.com/products/nano-big-muff-pi/" },
        {
          n: "MusicRadar: Nano Big Muff Pi review",
          u: "https://www.musicradar.com/reviews/guitars/electro-harmonix-nano-big-muff-pi-597135"
        }
      ]
    },
    "deluxe-bm": {
      a: "muff-4stage",
      pwr: "9V DC center-neg (or 9V battery), ~22 mA (exact mA Not confirmed)",
      gnd: "neg",
      parts: [
        "4× Si NPN Muff core",
        "Active Mids Boost/Cut section + Freq knob",
        "Noise Gate, Attack, Bass Boost & Expression jack"
      ],
      sum: "Expanded NYC Muff adding active parametric Mids EQ, noise gate, Attack/Bass Boost switches, and expression control.",
      sd: {
        tone: {
          label: "Muff Stack +\nActive Mids",
          plain:
            "Adds a foot-switchable active Mids boost/cut parametric section, Attack control, Bass Boost, and noise gate around the NYC Muff core.",
          parts: ["Active Mids EQ", "Noise Gate", "Exp jack"]
        }
      },
      cmp: {
        with: "bm-nyc",
        label: "vs. NYC Big Muff",
        note: "Adds foot-switchable active Mids EQ, noise gate, Attack, and Bass Boost to solve the classic Muff mid-scoop live."
      },
      s: [{ n: "EHX: Deluxe Big Muff Pi", u: "https://www.ehx.com/products/deluxe-big-muff-pi/" }]
    },
    "bass-bm": {
      a: "muff-4stage",
      pwr: "9V DC center-neg (or 9V battery), ~5–10 mA (est.)",
      gnd: "neg",
      parts: ["4× Si NPN (Russian Green-derived voicing)", "3-way Bass Boost / Dry / Normal toggle"],
      sum: "Bass-optimized Russian Green Muff derivative adding selectable Dry blend and Bass Boost modes.",
      sd: {
        tone: {
          plain:
            "Adds a 3-way switch selecting Normal, Bass Boost (sub-heavy), or Dry blend to keep bass fundamentals anchored.",
          parts: ["Dry/Bass Boost switch"]
        }
      },
      cmp: {
        with: "sov-green",
        label: "vs. Green Russian",
        note: "Directly descended from the Green Russian's heavy low-end circuit with a clean Dry blend switch."
      },
      s: [
        {
          n: "EHX: Bass Big Muff Pi manual",
          u: "https://www.ehx.com/wp-content/uploads/2021/01/bass-big-muff-pi-manual.pdf"
        }
      ]
    },
    bm2: {
      a: "muff-opamp",
      pwr: "9V DC center-neg (or 9V battery per EHX nano spec), mA not confirmed",
      gnd: "neg",
      parts: [
        "2× dual op-amps (Bob Myer's lost 1970s schematic)",
        "Higher-headroom dual-op-amp clipping stages",
        "Nano EHX edition vs. limited JHS big-box edition"
      ],
      sum: "2025 revival of Bob Myer's long-lost two-dual-op-amp Big Muff schematic (JHS released a limited big-box edition; EHX released this compact nano version with latching/momentary footswitch).",
      sd: {
        clip: {
          label: "2× Dual\nOp-Amp Core",
          plain:
            "Revives Bob Myer's rediscovered schematic labeled 'BIG MUFF USING (2 DUAL OP AMPS)' — distinct from the RC4558+UA741 retail V4/V5!",
          parts: ["2× dual op-amps", "Unique Myer clipping network"]
        }
      },
      cmp: {
        with: "bm-opamp",
        label: "vs. V4 Op-Amp",
        note: "Uses Bob Myer's lost 2× dual-op-amp architecture rather than Howard Davis's RC4558 + UA741 retail V4 circuit."
      },
      s: [
        {
          n: "Premier Guitar: EHX Big Muff 2 review",
          u: "https://www.premierguitar.com/reviews/pedals/ehx-big-muff-2-review"
        }
      ]
    },
    hoof: {
      a: "muff-4stage",
      pwr: "9V DC center-neg, ~15 mA (exact mA Not confirmed)",
      gnd: "neg",
      parts: [
        "Hybrid Ge/Si transistor set (NOS Ge in Q2/Q3)",
        "LED clipping diodes",
        "4 knobs: Level, Tone, Fuzz, Shift",
        "V2 (2017): updated art + silent relay bypass"
      ],
      sum: "Green Russian-inspired hybrid germanium/silicon Muff using LED clipping and four knobs (Level, Tone, Fuzz, Shift); the 2017 V2 updated enclosure art and added silent relay true bypass (Shift was already present).",
      sd: {
        clip1: {
          label: "Hybrid Ge/Si\n+ LED Clip",
          plain:
            "Mixes germanium and silicon transistors with LED clipping for less extreme compression and smoother, amp-like sustain.",
          parts: ["Hybrid Ge/Si transistors", "LED clipping"]
        },
        tone: {
          label: "Tone +\nShift Mid EQ",
          plain: "Adds a Shift knob sweeping the passive tone stack's midrange scoop from scooped to pushed.",
          parts: ["Shift mid control"]
        }
      },
      cmp: {
        with: "sov-green",
        label: "vs. Green Russian",
        note: "Russian-inspired base upgraded with hybrid Ge/Si transistors, LED clipping, and the Shift mid control."
      }
    },
    musket: {
      a: "muff-4stage",
      pwr: "9V DC center-neg, ~10–15 mA (est.)",
      gnd: "neg",
      parts: ["Black Russian 4-stage Muff core", "LPB-1 style Pre boost stage", "Focus (input low-cut) + Mids control"],
      sum: "Hot-rodded Black Russian Muff adding an LPB-1 pre-boost, Focus input bass tightener, and Mids control.",
      sd: {
        boost: {
          label: "LPB-1 Pre +\nFocus Cut",
          plain:
            "Adds a clean LPB-1 pre-boost ('Pre') and adjustable input bass-cut ('Focus') ahead of the Black Russian fuzz core.",
          parts: ["LPB-1 pre-boost", "Focus bass cap pot"]
        },
        tone: {
          plain: "Adds a dedicated Mids knob to dial back the signature Big Muff scoop in loud band mixes.",
          parts: ["Mids control"]
        }
      },
      cmp: {
        with: "sov-black",
        label: "vs. Black Russian",
        note: "Expands the Black Russian core with an LPB-1 pre-boost, Focus bass tightener, and active Mids control."
      },
      s: [
        {
          n: "Blackout Effectors: Musket Fuzz manual",
          u: "https://analoguehaven.com/blackout-effectors/musket/manual.pdf"
        }
      ]
    },
    "behringer-vd": {
      a: "muff-4stage",
      pwr: "9V DC center-neg (or 9V battery), mA not confirmed",
      gnd: "neg",
      parts: ["4× Si NPN transistors (Black Russian Muff clone)", "4× Si clipping diodes"],
      sum: "Budget 2005 clone of the Sovtek Black Russian 4-transistor Big Muff topology.",
      cmp: {
        with: "sov-black",
        label: "vs. Black Russian",
        note: "Budget metal-box clone directly following the Sovtek Black Russian circuit history."
      },
      s: [
        {
          n: "Behringer: VD1 Vintage Distortion manual",
          u: "https://www.fullcompass.com/common/files/22495-BehringerVintageDistortionVD1UserManual.pdf"
        }
      ]
    },
    "supa-tb": {
      a: "muff-4stage",
      pwr: "9V battery, ~2–4 mA",
      gnd: "neg",
      parts: [
        "4× Si NPN (Big Muff/Ram's Head derivative)",
        "First clipping stage diodes OMITTED (louder, rawer attack!)"
      ],
      sum: "1973 Colorsound variant that is actually a Big Muff clone omitting the first clipping diode stage for a louder, meaner attack.",
      sd: {
        clip1: {
          plain:
            "Omits the first pair of feedback clipping diodes found in a standard Big Muff, leaving extra raw volume and bark.",
          parts: ["First diode pair omitted", "Empty PCB pads on early units"]
        }
      },
      cmp: {
        with: "bm-ram",
        label: "vs. Ram's Head",
        note: "Despite the Tonebender name, it is a Silicon Big Muff clone missing the first diode clipping stage."
      },
      s: [
        {
          n: "Coda Effects: Vintage Colorsound Supa Tonebender",
          u: "https://www.coda-effects.com/2015/10/vintage-colorsound-supa-tonebender-1973.html"
        },
        {
          n: "CRAVE Guitars: 1975 Colorsound Supa Tone Bender",
          u: "https://www.craveguitars.co.uk/home/features/effects/feature-1975-colorsound-supa-tone-bender/"
        }
      ]
    },
    fm3: {
      a: "muff-4stage",
      pwr: "9V battery, ~2–5 mA (est.)",
      gnd: "neg",
      parts: [
        "4-stage Muff-derived Si circuit",
        "Tighter treble-leaning filter caps",
        "Switchable rhythm/lead tone/volume path"
      ],
      sum: "Early-70s Japanese Big Muff-derived fuzz with smaller filter caps and switchable rhythm/lead voicing.",
      cmp: {
        with: "bm-tri",
        label: "vs. Triangle BMP",
        note: "Early Japanese Big Muff clone tweaking filter caps tighter and adding a second switchable voicing."
      },
      s: [
        {
          n: "Tagboard Effects: Ace Tone FM-3 Fuzz Master",
          u: "https://tagboardeffects.blogspot.com/2016/01/ace-tone-fm-3-fuzz-master.html"
        }
      ]
    },
    "ff-arb": {
      a: "ff-2transistor",
      pwr: "9V battery ONLY (NO standard daisy chain!), ~0.5–1.5 mA",
      gnd: "pos",
      parts: [
        "2× PNP Germanium (NKT275 / AC128)",
        "11 core components total",
        "POSITIVE GROUND (+9V tied to chassis!)"
      ],
      sum: "Canonical 1966 Arbiter Fuzz Face: 2× PNP Germanium transistors (NKT275/AC128), positive ground (+9V to chassis), ~1 mA draw.",
      cmp: {
        with: "ff-dallas",
        label: "vs. Silicon FF",
        note: "Warm, temperature-sensitive PNP Germanium (positive ground) vs. brighter, stable NPN Silicon (negative ground)."
      },
      s: [{ n: "ElectroSmash: Fuzz Face analysis", u: "https://electrosmash.com/fuzz-face" }]
    },
    "ff-dallas": {
      a: "ff-2transistor",
      pwr: "9V battery (or isolated 9V DC), ~0.5–1.5 mA",
      gnd: "neg",
      parts: ["2× NPN Silicon (BC108C / BC183L / BC209C)", "Higher hFE gain than Ge", "NEGATIVE GROUND"],
      sum: "Late-60s transition to NPN silicon transistors (BC108C/BC183L) with negative ground, higher gain, and improved thermal stability.",
      cmp: {
        with: "ff-arb",
        label: "vs. Ge Fuzz Face",
        note: "Switched to temperature-stable NPN silicon transistors (negative ground) for brighter, higher-gain fuzz."
      },
      s: [
        {
          n: "MusicRadar: The history of the Fuzz Face",
          u: "https://www.musicradar.com/news/the-history-of-the-fuzz-face"
        },
        {
          n: "Crave Guitars: 1969 Dallas Arbiter Fuzz Face",
          u: "https://www.craveguitars.co.uk/home/features/effects/feature-1969-dallas-arbiter-fuzz-face/"
        }
      ]
    },
    "ff-crest": {
      a: "ff-2transistor",
      pwr: "9V battery, ~1 mA",
      gnd: "neg",
      parts: ["2× NPN Silicon transistors", "Crest Audio reissue chassis"],
      sum: "Crest Audio era silicon Fuzz Face reissue maintaining the classic 2-transistor negative-ground layout.",
      cmp: {
        with: "ff-dallas",
        label: "vs. Dallas Si",
        note: "Late-70s/80s Crest Audio reissue preserving the silicon two-transistor Fuzz Face circuit."
      },
      s: [{ n: "Analogman: Fuzz Face story by Dave Fox", u: "https://analogman.com/fuzzstor.htm" }]
    },
    "ff-arb90": {
      a: "ff-2transistor",
      pwr: "9V battery, ~1–2 mA",
      gnd: "pos",
      parts: ["2× PNP Germanium (NKT275 reissue batch)", "Positive ground (battery-only vintage wiring)"],
      sum: "1990s Arbiter reissue attempting to recreate the 1966 PNP germanium positive-ground Fuzz Face.",
      cmp: {
        with: "ff-arb",
        label: "vs. 1966 Arbiter",
        note: "1990s reissue reviving the NKT275-badged Germanium positive-ground circuit."
      },
      s: [
        {
          n: "Vintage Guitar: Arbiter Fuzz Face reissue",
          u: "https://vintageguitar.com/3050/arbiter-fuzz-face-reissue"
        }
      ]
    },
    jdf2: {
      a: "ff-2transistor",
      pwr: "9V battery (no DC jack on classic run), ~1–2 mA",
      gnd: "pos",
      parts: ["2× PNP Germanium (NKT275 / AC128 era variation)", "Positive ground"],
      sum: "Post-1993 Dunlop full-size germanium Fuzz Face reissue (PNP positive ground, battery-powered).",
      cmp: {
        with: "ff-arb",
        label: "vs. 1966 Arbiter",
        note: "Dunlop's full-size red germanium Fuzz Face reissue running on a 9V battery."
      },
      s: [{ n: "Dunlop: Fuzz Face Distortion", u: "https://www.jimdunlop.com/fuzz-face-distortion" }]
    },
    jhf1: {
      a: "ff-2transistor",
      pwr: "9V battery, ~1–2 mA",
      gnd: "neg",
      parts: ["2× NPN Silicon (matched BC108)", "Hand-wired turquoise circular chassis"],
      sum: "Full-size Jimi Hendrix signature silicon Fuzz Face built with matched BC108 NPN transistors (negative ground).",
      cmp: {
        with: "ff-dallas",
        label: "vs. Dallas Si",
        note: "Matched BC108 silicon pair targeting Jimi Hendrix's late-60s bright aggressive fuzz tone."
      },
      s: [
        {
          n: "Dunlop: Jimi Hendrix Fuzz Face Distortion",
          u: "https://www.jimdunlop.com/jimi-hendrix-fuzz-face-distortion"
        },
        {
          n: "Guitar Center: Best Dunlop Fuzz Face pedals",
          u: "https://guitarcenter.com/riffs/buying-guides/amplifiers--effects/best-dunlop-fuzz-face-pedals-buying-guide"
        }
      ]
    },
    jbf3b: {
      a: "ff-2transistor",
      pwr: "9V battery, ~1–2 mA",
      gnd: "pos",
      parts: ["2× NOS Russian military PNP Germanium", "Positive ground", "Voiced for humbuckers"],
      sum: "Joe Bonamassa signature Fuzz Face built with NOS Russian PNP germanium transistors voiced for humbuckers.",
      cmp: {
        with: "ff-arb",
        label: "vs. 1966 Arbiter",
        note: "Uses NOS Russian military germanium transistors tuned darker/tighter for humbucker guitars."
      },
      s: [
        {
          n: "Premier Guitar: Dunlop JBF3 review",
          u: "https://www.premierguitar.com/gear/dunlop-jbf3-joe-bonamassa-signature-fuzz-face-pedal-review"
        }
      ]
    },
    ejf1: {
      a: "ff-2transistor",
      pwr: "9V battery, ~1–2 mA",
      gnd: "neg",
      parts: ["2× matched BC183 silicon NPN transistors (Eric Johnson spec)", "Negative ground"],
      sum: "Eric Johnson signature silicon Fuzz Face utilizing selected BC183 NPN transistors (negative ground).",
      cmp: {
        with: "ff-dallas",
        label: "vs. Dallas Si",
        note: "Tuned with selected BC183 silicon transistors for higher output and violin-like sustain."
      }
    },
    ffm1: {
      a: "ff-2transistor",
      pwr: "9V DC center-neg (or 9V battery), ~2–4 mA",
      gnd: "neg",
      parts: ["2× matched BC108 NPN Silicon", "Mini chassis + LED + 9V DC jack"],
      sum: "Mini Silicon Fuzz Face loaded with BC108 NPN transistors, negative ground, LED, and standard 9V DC jack (~2–4 mA).",
      cmp: {
        with: "ff-dallas",
        label: "vs. Full-size Si",
        note: "Adds status LED, 9V DC jack, and true bypass inside Dunlop's pedalboard-friendly mini shell."
      },
      s: [
        {
          n: "MusicRadar: Fuzz Face Mini FFM1 Silicon review",
          u: "https://www.musicradar.com/reviews/guitars/dunlop-fuzz-face-mini-ffm1-silicon-579585"
        }
      ]
    },
    ffm2: {
      a: "ff-2transistor",
      pwr: "9V DC (ISOLATED ONLY if positive ground — verify rev!) / battery, ~2–4 mA",
      gnd: "pos",
      parts: ["2× mismatched/matched PNP Germanium transistors", "Mini chassis + LED + DC jack"],
      sum: "Mini Germanium Fuzz Face bringing warm PNP Ge fuzz to a small enclosure with LED (~2–4 mA).",
      cmp: {
        with: "ff-arb",
        label: "vs. 1966 Arbiter",
        note: "Modern mini germanium Fuzz Face adding LED and DC jack (note: positive-ground PNP requires isolated supply if daisy-chaining)."
      }
    },
    ffm3: {
      a: "ff-2transistor",
      pwr: "9V DC center-neg (or 9V battery), ~2–4 mA",
      gnd: "neg",
      parts: ["2× matched BC108 NPN Silicon", "Mini version of JHF1"],
      sum: "Mini BC108 silicon Jimi Hendrix Fuzz Face (negative ground, LED, standard 9V DC).",
      cmp: {
        with: "jhf1",
        label: "vs. JHF1",
        note: "Identical BC108 silicon Jimi Hendrix circuit shrunk into the Fuzz Face Mini housing."
      }
    },
    ffm4: {
      a: "ff-2transistor",
      pwr: "9V DC (isolated) or 9V battery, ~2–4 mA",
      gnd: "pos",
      parts: ["2× NOS Russian military PNP Germanium", "Mini version of JBF3B"],
      sum: "Mini Joe Bonamassa Fuzz Face utilizing NOS Russian PNP germanium transistors voiced for humbuckers.",
      cmp: {
        with: "jbf3b",
        label: "vs. JBF3B",
        note: "Mini-chassis version of Joe Bonamassa's Russian NOS germanium Fuzz Face."
      },
      s: [
        {
          n: "Andertons: Joe Bonamassa Fuzz Face Mini",
          u: "https://www.andertons.co.uk/dunlop-joe-bonamassa-fuzz-face-mini-pedal"
        }
      ]
    },
    ffm6: {
      a: "ff-2transistor",
      pwr: "9V DC center-neg (or 9V battery), ~3–5 mA",
      gnd: "neg",
      parts: [
        "Octavio-derived silicon fuzz circuit (octave-up removed!)",
        "NEGATIVE GROUND",
        "Distinct from 2-transistor Fuzz Face!"
      ],
      sum: "CRITICAL EE CALLOUT: Fuzz Face Mini in shell only — internally houses an Octavio-derived silicon fuzz circuit with the octave-up removed (negative ground).",
      sd: {
        q2: {
          label: "Octavio Core\n(No Octave)",
          plain:
            "NAME ONLY! Inside the white-knob Mini shell sits a modified Octavio silicon circuit with the octave-doubling transformer/rectifier removed.",
          parts: ["Modified Octavio Si circuit", "No octave rectifier"]
        }
      },
      cmp: {
        with: "oct-mxr",
        label: "vs. M267 Octavio",
        note: "Shares its biting silicon fuzz core with the Octavio rather than the 2-transistor Fuzz Face!"
      }
    },
    m173: {
      a: "ff-2transistor",
      pwr: "9V DC center-neg (or 9V battery), ~2–5 mA",
      gnd: "neg",
      parts: ["2× BC108C NPN Silicon", "Front-panel Buffer switch (for Wah compatibility!)"],
      sum: "MXR BC108C silicon Fuzz Face adding a switchable input buffer so wah pedals play cleanly ahead of it.",
      sd: {
        q1: {
          label: "Opt. Buffer +\nQ1 Input",
          plain:
            "Adds a switchable input buffer solving classic Fuzz Face + Wah oscillation/impedance loading problems.",
          parts: ["BC108C pair", "Switchable buffer"]
        }
      },
      cmp: {
        with: "ff-dallas",
        label: "vs. Dallas Si",
        note: "BC108 silicon Fuzz Face modernized in an MXR box with a switchable anti-oscillation input buffer."
      }
    },
    sunface: {
      a: "ff-2transistor",
      pwr: "9V battery (or isolated 9V DC; optional charge-pump inverter), ~1–3 mA",
      gnd: "pos",
      parts: [
        "Hand-selected Ge (NKT275 / CV7005 / AC128) or Si (BC108/BC183) options",
        "External/internal Bias (Sundial) trimmer"
      ],
      sum: "Boutique Fuzz Face offered with curated Ge (positive ground) or Si (negative ground) transistor sets plus temperature-bias adjustment.",
      sd: {
        fb: {
          plain: "Adds a bias trimmer ('Sundial') compensating for germanium leakage drift across hot/cold stages.",
          parts: ["Matched Ge or Si pair", "Bias trimmer"]
        }
      },
      cmp: {
        with: "ff-arb",
        label: "vs. 1966 Arbiter",
        note: "Boutique gold-standard build adding matched transistor selection, bias control, and optional power inverter."
      }
    },
    fulltone69: {
      a: "ff-2transistor",
      pwr: "9V DC center-pos/isolated (positive ground!) or 9V battery, ~2 mA",
      gnd: "pos",
      parts: ["2× matched PNP Germanium", "External Input (impedance) & Contour (mid/thickness) knobs + Bias trim"],
      sum: "Classic boutique PNP germanium Fuzz Face expanding the 2-knob original with Input impedance, Contour, and Bias controls.",
      sd: {
        q1: {
          plain: "External Input knob adjusts input impedance/loading just like rolling down your guitar volume knob.",
          parts: ["Input impedance pot", "Contour control"]
        }
      },
      cmp: {
        with: "ff-arb",
        label: "vs. 1966 Arbiter",
        note: "Adds external Input impedance, Contour midrange shaping, and internal bias trim to the PNP Ge circuit."
      },
      s: [
        {
          n: "Fulltone: '69 mkII manual",
          u: "https://cdn.shopify.com/s/files/1/0845/8652/9070/files/69-mkII_Manual.pdf"
        }
      ]
    },
    tonebender: {
      a: "ff-2transistor",
      pwr: "9V battery ONLY, ~1–2 mA",
      gnd: "pos",
      parts: [
        "2× PNP Germanium (e.g., OC75 / similar Mullard-era Ge)",
        "Positive ground",
        "Predecessor/cousin to Fuzz Face!"
      ],
      sum: "Sola Sound's 2-transistor PNP germanium predecessor/cousin to the Arbiter Fuzz Face (positive ground, slightly more gated attack).",
      cmp: {
        with: "ff-arb",
        label: "vs. 1966 Arbiter",
        note: "Predated the Fuzz Face: uses the same 2-transistor feedback topology with slightly tighter, more gated RC voicing."
      },
      s: [
        {
          n: "Premier Guitar: The story of the Tone Bender",
          u: "https://www.premierguitar.com/gear/fifty-years-of-filth-the-story-of-the-mighty-tone-bender-fuzz"
        },
        { n: "Fuzzboxes.org: Transitional Tone Bender", u: "https://fuzzboxes.org/transitionaltonebender" }
      ]
    },
    "klon-gold": {
      a: "klon-blend",
      pwr: "9V DC center-neg (or 9V battery), ~20–50 mA",
      gnd: "neg",
      parts: [
        "TL072 dual JFET op-amps",
        "MAX1044 / ICL7660 / TC1044SCPA charge pump (+18V/-9V)",
        "2× Ge clipping diodes (1N34A / D9E)",
        "Dual-gang Gain blend pot"
      ],
      sum: "Original epoxy-gooped Centaur: TL072 op-amps powered by bipolar charge-pump rails (+18V/-9V), dual-gang clean-blend pot, and Ge clipping diodes.",
      seal: 1,
      sealNote:
        "Vintage Centaurs were famously encased in black epoxy goop; the circuit was later traced and confirmed publicly (ElectroSmash / community traces).",
      cmp: {
        with: "klon-silver",
        label: "vs. Silver",
        note: "Shares the same gooped core topology; minor component/housing variations exist across hand-built runs."
      },
      s: [
        { n: "ElectroSmash: Klon Centaur analysis", u: "https://electrosmash.com/klon-centaur-analysis" },
        { n: "Premier Guitar: Bill Finnegan and the Klon", u: "https://www.premierguitar.com/gear/bill-finnegan-klon" }
      ]
    },
    "klon-silver": {
      a: "klon-blend",
      pwr: "9V DC center-neg (or 9V battery), ~20–50 mA",
      gnd: "neg",
      parts: [
        "TL072 dual JFET op-amps",
        "Charge pump (+18V/-9V)",
        "2× Ge clipping diodes (1N34A / D9E)",
        "Dual-gang Gain blend pot"
      ],
      sum: "Later silver-chassis Centaur sharing the identical TL072 + charge-pump + Ge diode dual-gang blend circuit.",
      seal: 1,
      sealNote: "Gooped PCB like the gold version; publicly traced topology confirmed identical core architecture.",
      cmp: {
        with: "klon-gold",
        label: "vs. Gold",
        note: "Same core gooped charge-pump clean-blend circuit in the later silver enclosure."
      },
      s: [{ n: "ElectroSmash: Klon Centaur analysis", u: "https://electrosmash.com/klon-centaur-analysis" }]
    },
    ktr: {
      a: "klon-blend",
      pwr: "9V DC center-neg, ~20–50 mA",
      gnd: "neg",
      parts: [
        "SMD un-gooped PCB",
        "TL072 op-amps",
        "Charge pump (+18V/-9V)",
        "2× NOS Ge diodes",
        "External Buffer/True-Bypass switch"
      ],
      sum: "Official un-gooped SMD successor retaining NOS germanium diodes, charge pump headroom, and adding a Buffer/True-Bypass toggle.",
      sd: {
        buf: {
          plain:
            "Adds an external switch letting players toggle between the original always-on Klon buffer and true bypass.",
          parts: ["Buffer / True Bypass switch", "SMD layout"]
        }
      },
      cmp: {
        with: "klon-silver",
        label: "vs. Silver Centaur",
        note: "Bill Finnegan's SMD, un-gooped production successor adding switchable buffered vs. true bypass."
      },
      s: [
        {
          n: "MusicRadar: KTR, gold and silver Centaur comparison",
          u: "https://www.musicradar.com/news/guitars/video-klon-ktr-gold-and-silver-centaur-comparison-536735"
        }
      ]
    },
    soulfood: {
      a: "klon-blend",
      pwr: "9V DC center-neg, ~22 mA (exact draw Not confirmed across runs)",
      gnd: "neg",
      parts: [
        "SMD Klone PCB",
        "Charge pump voltage rails",
        "Silicon/Schottky clipping diodes (instead of NOS Ge)",
        "Dual-gang Gain blend"
      ],
      sum: "Budget SMD Klon-inspired circuit substituting silicon diodes for NOS germanium and adding an internal Buffered/True-Bypass switch.",
      sd: {
        clip: {
          plain:
            "Substitutes silicon diodes (e.g., 1N914/Schottky era variation) instead of vintage germanium diodes for a slightly crisper, brighter attack.",
          parts: ["Si clipping diodes (non-Ge)", "Charge pump"]
        }
      },
      cmp: {
        with: "klon-gold",
        label: "vs. Centaur",
        note: "Drops rare germanium diodes for modern silicon clipping and adds internal True/Buffered bypass switch."
      },
      s: [
        {
          n: "Electro-Harmonix: Soul Food manual",
          u: "https://www.ehx.com/wp-content/uploads/2021/01/soul-food-manual.pdf"
        }
      ]
    },
    archer: {
      a: "klon-blend",
      pwr: "9V DC center-neg, ~20–30 mA (exact mA Not confirmed)",
      gnd: "neg",
      parts: [
        "Charge pump (+18V internal headroom)",
        "Dual-gang Gain blend",
        "Silicon diodes (Archer) / Ge (Archer Ikon)"
      ],
      sum: "Compact Klone retaining the internal charge-pump headroom and dual-gang clean blend (standard Archer uses non-Ge diodes vs. Ge in Ikon).",
      cmp: {
        with: "klon-gold",
        label: "vs. Centaur",
        note: "Compact metal enclosure faithful to the Klon clean-blend and internal charge pump layout."
      },
      s: [{ n: "zZounds: J. Rockett Archer specs", u: "https://www.zzounds.com/item--JRAARCHER" }]
    },
    tumnus: {
      a: "klon-blend",
      pwr: "9V DC center-neg, ~20 mA (exact mA Not confirmed)",
      gnd: "neg",
      parts: ["Mini SMD Klone PCB", "Internal charge pump", "TL072-family op-amps", "Slightly thicker low-mid voicing"],
      sum: "Mini-enclosure Klone preserving buffered bypass, charge-pump rail doubling, and clean-blend gain with slightly beefed-up low-mids.",
      cmp: {
        with: "klon-gold",
        label: "vs. Centaur",
        note: "Mini-footprint Klone tuned with slightly fuller low-mids while retaining buffered bypass."
      },
      s: [
        {
          n: "Guitar World: Wampler Tumnus review",
          u: "https://guitarworld.com/gear/review-wampler-pedals-tumnus-overdrive"
        }
      ]
    },
    conspiracy: {
      a: "klon-blend",
      pwr: "9V DC center-neg, ~20–50 mA (exact mA Not confirmed)",
      gnd: "neg",
      parts: [
        "Internal charge pump (+18V headroom)",
        "Dual-gang Gain blend",
        "Ge/analog clipping stage (exact diode P/N Not confirmed)"
      ],
      sum: "Jeorge Tripps / Way Huge compact Klone preserving internal voltage doubling and the parallel clean/clipped Gain control.",
      cmp: {
        with: "klon-gold",
        label: "vs. Centaur",
        note: "Way Huge Smalls enclosure reproducing the charge-pump clean-blend architecture."
      },
      s: [{ n: "Way Huge: WM20 user guide", u: "https://www.fullcompass.com/common/files/88617-WM20UserGuide.pdf" }]
    },
    horseman: {
      a: "klon-blend",
      pwr: "9V DC center-neg, mA not confirmed",
      gnd: "neg",
      parts: ["Gold / Silver voicing switch", "Charge pump voltage doubler", "Op-amp clean-blend stage"],
      sum: "Mini Klone featuring selectable Gold and Silver gain/voicing modes and internal voltage-doubled headroom.",
      sd: {
        clip: {
          plain:
            "Mode switch toggles between Gold (classic lower-gain warm voicing) and Silver (higher headroom/gain voicing) modes.",
          parts: ["Gold/Silver mode switch"]
        }
      },
      cmp: {
        with: "klon-gold",
        label: "vs. Centaur",
        note: "Adds selectable Gold/Silver voicing modes inside a mini chassis."
      },
      s: [{ n: "NUX: Horseman product page", u: "https://nuxaudio.com/product/horseman/" }]
    },
    zentara: {
      a: "klon-blend",
      pwr: "9V DC center-neg, mA not confirmed",
      gnd: "neg",
      parts: [
        "Internal 18V voltage doubler / charge pump",
        "Dual-concentric Gain pot",
        "Germanium clipping diodes (per Behringer spec)"
      ],
      sum: "Full-size Behringer Klone (renamed Zentara) featuring germanium clipping diodes, dual-concentric clean-blend Gain, and internal charge-pump doubling.",
      cmp: {
        with: "klon-gold",
        label: "vs. Centaur",
        note: "Budget full-size replica mirroring the dual-concentric Gain pot, 18V charge pump, and Ge diodes."
      },
      s: [{ n: "Behringer: Zentara Overdrive", u: "https://www.behringer.com/en/products/0709-akp" }]
    },
    badmonkey: {
      a: "ts-soft-clip",
      pwr: "9V DC center-neg, 17 mA (official DigiTech manual)",
      gnd: "neg",
      parts: [
        "Dual op-amps (NJM4580 / NJM4558-class)",
        "Active Low & High EQ stack",
        "Dual outputs (Amp + Cabinet-Emulated Mixer Out)"
      ],
      sum: "IMPORTANT CROSS-FAMILY ARCHETYPE: Not a Klone — it is a TS-derived soft-clipping overdrive with active Low/High EQ and a cab-emulated Mixer output (17 mA).",
      sd: {
        tone: {
          label: "Active Low/\nHigh EQ",
          plain:
            "NOT a Klon circuit! Descends from the Tube Screamer (via DOD Juice Box), replacing the single Tone knob with active Low & High EQ plus a Mixer output.",
          parts: ["Dual op-amp EQ", "Speaker-sim Mixer out"]
        }
      },
      cmp: {
        with: "ts808",
        label: "vs. TS-808",
        note: "Cross-family callout: grouped with budget Klones in lore, but electrically a TS-derived soft clipper with active 2-band EQ."
      },
      s: [
        {
          n: "Guitar World: DOD Badder Monkey review",
          u: "https://www.guitarworld.com/gear/effects-pedals/dod-badder-monkey-review"
        },
        {
          n: "ManualMachine: DigiTech Bad Monkey manual",
          u: "https://manualmachine.com/digitech/badmonkey/1982614-owners-manual/"
        }
      ]
    },
    "wah-clyde-pic": {
      a: "wah-inductor",
      pwr: "9V battery, ~0.5–1 mA",
      gnd: "neg",
      parts: [
        "Halo ~500 mH inductor",
        "2× Si NPN transistors (BC109-era)",
        "Unbuffered (classic fuzz-friendly vocal sweep)"
      ],
      sum: "1967 root wah circuit: unbuffered 2-transistor shunt-feedback LC filter anchored by the iconic ~500 mH Halo inductor (<1 mA).",
      cmp: {
        with: "wah-gcb95",
        label: "vs. Dunlop GCB-95",
        note: "No input buffer and legendary Halo inductor give a warmer, vocal sweep vs. modern buffered Cry Baby."
      },
      s: [
        {
          n: "Gearnews: The Vox Clyde McCoy wah",
          u: "https://www.gearnews.com/the-vox-clyde-mccoy-wah-a-quick-look-at-the-classic-effect"
        },
        {
          n: "TC Gakki: Vox Clyde McCoy Wah-Wah",
          u: "https://tcgakki.com/en/blogs/status-report/legendary-wah-wah-pedal-vox-clyde-mccoy-wah-wah-pedal"
        }
      ]
    },
    "wah-clyde-script": {
      a: "wah-inductor",
      pwr: "9V battery, ~0.5–1 mA",
      gnd: "neg",
      parts: ["Halo ~500 mH inductor", "2× Si NPN transistors", "Script bottom plate"],
      sum: "1967–68 script-logo Vox Clyde McCoy retaining the unbuffered Halo-inductor LC filter.",
      cmp: {
        with: "wah-clyde-pic",
        label: "vs. Picture Clyde",
        note: "Shares the identical 1967 unbuffered Halo-inductor circuit under the later script baseplate."
      },
      s: [
        {
          n: "Gearnews: The Vox Clyde McCoy wah",
          u: "https://www.gearnews.com/the-vox-clyde-mccoy-wah-a-quick-look-at-the-classic-effect"
        }
      ]
    },
    "wah-to-cb": {
      a: "wah-inductor",
      pwr: "9V battery, ~0.5–1 mA",
      gnd: "neg",
      parts: ["TDK / stack-of-dimes inductor (~500 mH)", "2× Si NPN transistors", "Unbuffered"],
      sum: "American Thomas Organ Cry Baby keeping the classic 2-transistor LC wah topology (stack-of-dimes/TDK inductor era).",
      cmp: {
        with: "wah-clyde-pic",
        label: "vs. Clyde McCoy",
        note: "US Thomas Organ distribution shifting over time from Halo to stack-of-dimes/TDK inductors."
      },
      s: [
        { n: "Vox Showroom: Thomas Crybaby", u: "https://voxshowroom.com/us/misc/crybaby.html" },
        { n: "Vox Showroom: V846 Wah-Wah", u: "https://www.voxshowroom.com/us/misc/v846.html" }
      ]
    },
    "wah-v846": {
      a: "wah-inductor",
      pwr: "9V battery, ~0.5–1 mA",
      gnd: "neg",
      parts: ["Halo / early replacement inductor (~500 mH)", "2× Si NPN transistors", "Unbuffered"],
      sum: "Classic Vox V846 continuation of the unbuffered 2-transistor inductor wah architecture.",
      cmp: {
        with: "wah-clyde-pic",
        label: "vs. Clyde McCoy",
        note: "Renamed successor keeping the vocal unbuffered LC bandpass filter."
      },
      s: [
        { n: "Vox Showroom: V846 Wah-Wah", u: "https://www.voxshowroom.com/us/misc/v846.html" },
        { n: "MusicRadar: Vox V846-HW review", u: "https://musicradar.com/reviews/guitars/vox-v846-hw-532298" }
      ]
    },
    "wah-jen-cb": {
      a: "wah-inductor",
      pwr: "9V battery, ~0.5–1 mA",
      gnd: "neg",
      parts: ["Italian Fasel (Red/White/Yellow) inductor", "2× Si NPN transistors (BC109B/C)", "Unbuffered"],
      sum: "1969–78 Italian Jen build famed for pairing classic unbuffered LC filtering with Fasel inductors.",
      cmp: {
        with: "wah-to-cb",
        label: "vs. Thomas Organ",
        note: "Italian Jen-built Cry Baby introducing the famed Fasel inductor."
      },
      s: [{ n: "Guitar World: Wah pedal history", u: "https://guitarworld.com/features/wah-pedal-history-evolution" }]
    },
    "wah-gcb95": {
      a: "wah-inductor",
      pwr: "9V DC center-neg (or 9V battery), ~0.9 mA (official Dunlop spec)",
      gnd: "neg",
      parts: [
        "Dunlop 660 mH / modern inductor",
        "Input NPN buffer transistor (Q1) added!",
        "MPSA18-class wah gain transistors"
      ],
      sum: "Modern Cry Baby benchmark adding an input buffer transistor ahead of the resonant LC tank (0.9 mA).",
      sd: {
        buf: {
          label: "Added Q1\nInput Buffer",
          plain:
            "Dunlop added an input emitter-follower buffer transistor ahead of the LC tank to preserve high end in modern rigs.",
          parts: ["Q1 input buffer", "0.9 mA draw"]
        }
      },
      cmp: {
        with: "wah-jen-cb",
        label: "vs. Jen Cry Baby",
        note: "Modern 1982+ Dunlop flagship adding an input buffer stage and standard 9V DC jack (0.9 mA)."
      },
      s: [
        { n: "ElectroSmash: Cry Baby GCB-95 analysis", u: "https://electrosmash.com/crybaby-gcb-95" },
        { n: "Dunlop: GCB95 manual", u: "https://media.rockboard.de/Artikell_PDF/Manual_PDF/Dunlop/CGB95_man_WEB.pdf" }
      ]
    },
    "wah-535q": {
      a: "wah-inductor",
      pwr: "9V DC center-neg (or 9V battery), ~2.5 mA (official Dunlop spec)",
      gnd: "neg",
      parts: ["6-way sweep capacitor selector", "Variable Q control + switchable boost", "Red Fasel (later revisions)"],
      sum: "Multi-range Cry Baby adding selectable sweep-frequency capacitors, variable Q width, and boost (2.5 mA).",
      cmp: {
        with: "wah-gcb95",
        label: "vs. GCB-95",
        note: "Switches multiple sweep capacitors, adjusts resonant Q width, and adds an output boost (2.5 mA)."
      },
      s: [
        { n: "Dunlop: 535Q manual", u: "https://www.jimdunlop.com/content/manuals/535Q.pdf" },
        { n: "Dunlop: Find your Cry Baby wah", u: "https://lifestyle.jimdunlop.com/find-your-cry-baby-wah/" },
        { n: "Thomann: Dunlop Cry Baby CB535Q", u: "https://www.thomann.co.uk/dunlop_cry_baby_cb535q.htm" }
      ]
    },
    "wah-105q": {
      a: "wah-inductor",
      pwr: "9V DC center-neg (or 9V battery), ~3.5 mA (official Dunlop spec)",
      gnd: "neg",
      parts: ["Bass-tuned LC filter caps (retains low end)", "Q & Volume controls + auto-off spring rocker"],
      sum: "Bass Cry Baby shifting LC resonance downward while keeping dry/low fundamentals clear, with auto-return switching (3.5 mA).",
      cmp: {
        with: "wah-gcb95",
        label: "vs. GCB-95",
        note: "Shifts bandpass center down for bass guitar and adds spring auto-return switching (3.5 mA)."
      },
      s: [
        { n: "Dunlop: 105Q manual", u: "https://www.jimdunlop.com/content/manuals/105Q.pdf" },
        { n: "Dunlop: Cry Baby Bass Wah", u: "https://jimdunlop.com/cry-baby-bass-wah" },
        { n: "Dunlop: Find your Cry Baby wah", u: "https://lifestyle.jimdunlop.com/find-your-cry-baby-wah/" }
      ]
    },
    "wah-95q": {
      a: "wah-inductor",
      pwr: "9V DC center-neg (or 9V battery), ~2 mA",
      gnd: "neg",
      parts: ["Variable Q control + switchable boost", "Spring auto-return switchless rocker"],
      sum: "Switchless auto-return Cry Baby adding variable Q and boost controls (~2 mA).",
      cmp: {
        with: "wah-gcb95",
        label: "vs. GCB-95",
        note: "Adds switchless auto-return engagement, adjustable Q, and boost (~2 mA)."
      },
      s: [
        { n: "Dunlop: 95Q manual", u: "https://www.jimdunlop.com/content/manuals/95Q.pdf" },
        { n: "Dunlop: Cry Baby 95Q Wah", u: "https://jimdunlop.com/cry-baby-95q-wah" }
      ]
    },
    "wah-gcb95f": {
      a: "wah-inductor",
      pwr: "9V DC center-neg (or 9V battery), ~2.5 mA (official Dunlop spec)",
      gnd: "neg",
      parts: ["Red Fasel inductor", "Classic Cry Baby LC filter", "True bypass upgrade"],
      sum: "Cry Baby Classic upgrading the standard GCB-95 with a Red Fasel inductor and true bypass (2.5 mA).",
      cmp: {
        with: "wah-gcb95",
        label: "vs. GCB-95",
        note: "Upgrades the standard GCB-95 with a Red Fasel inductor and true bypass (2.5 mA)."
      },
      s: [
        { n: "Dunlop: GCB95F manual", u: "https://www.jimdunlop.com/content/manuals/GCB95F.pdf" },
        { n: "Dunlop: Cry Baby Classic Wah", u: "https://www.jimdunlop.com/cry-baby-classic-wah/" }
      ]
    },
    "wah-zw45": {
      a: "wah-inductor",
      pwr: "9V DC center-neg (or 9V battery), ~0.9 mA (official Dunlop spec)",
      gnd: "neg",
      parts: ["Fasel inductor (custom tuned sweep)", "Thicker lower-frequency voicing for heavy distortion"],
      sum: "Zakk Wylde signature Cry Baby tuned for a thicker, lower-register sweep under heavy gain (0.9 mA).",
      cmp: {
        with: "wah-gcb95",
        label: "vs. GCB-95",
        note: "Tuned with a thicker, lower-pitched resonant sweep suited to high-gain metal riffs (0.9 mA)."
      },
      s: [
        { n: "Thomann: Dunlop Zakk Wylde Cry Baby", u: "https://thomannmusic.com/dunlop_zakk_wylde_cry_baby_wah.htm" }
      ]
    },
    "wah-sw95": {
      a: "wah-inductor",
      pwr: "18V DC (or 2× 9V batteries), ~5–7 mA (est.)",
      gnd: "neg",
      parts: ["Custom-wound inductor", "Built-in switchable high-gain Distortion circuit", "18V high-headroom power"],
      sum: "Slash signature wah combining a custom-tuned inductor wah with onboard switchable distortion at 18V.",
      sd: {
        out: {
          label: "Integrated\nDistortion",
          plain:
            "Adds a separately footswitchable high-gain distortion circuit running on 18V headroom alongside the custom inductor wah.",
          parts: ["Custom inductor", "Built-in distortion", "18V power"]
        }
      },
      cmp: {
        with: "wah-gcb95",
        label: "vs. GCB-95",
        note: "Adds an onboard switchable distortion engine and 18V dual-battery headroom."
      },
      s: [
        { n: "Dunlop: SW95 manual", u: "https://www.jimdunlop.com/content/manuals/SW95.pdf" },
        { n: "Dunlop: Find your Cry Baby wah", u: "https://lifestyle.jimdunlop.com/find-your-cry-baby-wah/" }
      ]
    },
    "wah-cm95": {
      a: "wah-inductor",
      pwr: "9V DC center-neg (or 9V battery), <1 mA",
      gnd: "neg",
      parts: ["Custom Halo inductor replica", "Classic Clyde McCoy component values"],
      sum: "2014 Dunlop Clyde McCoy reissue recreating the Halo-inductor resonant sweep (<1 mA).",
      cmp: {
        with: "wah-clyde-pic",
        label: "vs. 1967 Clyde",
        note: "Dunlop's modern recreation using a custom Halo inductor (<1 mA)."
      },
      s: [
        { n: "Dunlop: Find your Cry Baby wah", u: "https://lifestyle.jimdunlop.com/find-your-cry-baby-wah/" },
        { n: "Dunlop: CM95 manual", u: "https://www.jimdunlop.com/content/manuals/CM95.pdf" },
        { n: "ElectroSmash: Cry Baby GCB-95 analysis", u: "https://electrosmash.com/crybaby-gcb-95" },
        {
          n: "Gearnews: The Vox Clyde McCoy wah",
          u: "https://www.gearnews.com/the-vox-clyde-mccoy-wah-a-quick-look-at-the-classic-effect"
        }
      ]
    },
    "wah-cbm95": {
      a: "wah-inductor",
      pwr: "9V DC center-neg, <1 mA",
      gnd: "neg",
      parts: [
        "Red Fasel inductor",
        "Internal 3-way sweep voicing switch (Low / Vintage / GCB95)",
        "Half-size enclosure"
      ],
      sum: "2015 Cry Baby Mini packing a Fasel inductor and 3-way internal frequency voicing switch (<1 mA).",
      cmp: {
        with: "wah-gcb95",
        label: "vs. GCB-95",
        note: "Mini chassis adding a Fasel inductor and 3 selectable sweep ranges (<1 mA)."
      },
      s: [{ n: "Dunlop: CBM95 manual", u: "https://www.jimdunlop.com/content/manuals/CBM95.pdf" }]
    },
    "wah-v846hw": {
      a: "wah-inductor",
      pwr: "9V battery, ~0.5–1 mA",
      gnd: "neg",
      parts: ["Hand-wired turret board", "Vintage-spec Halo-style inductor", "Carbon-comp resistors + true bypass"],
      sum: "2011 hand-wired V846 reissue on turret board with custom vintage-spec inductor and true bypass (<1 mA).",
      cmp: {
        with: "wah-v846",
        label: "vs. Vintage V846",
        note: "Hand-wired turret reissue upgrading to modern true bypass while honoring the unbuffered vintage sweep."
      },
      s: [
        { n: "Vox: V846-HW Wah Pedal", u: "https://voxamps.com/product/v846-hw-wah-pedal/" },
        { n: "MusicRadar: Vox V846-HW review", u: "https://musicradar.com/reviews/guitars/vox-v846-hw-532298" }
      ]
    },
    "wah-morley-pw": {
      a: "wah-inductor",
      pwr: "AC mains (vintage) / 9V DC (reissues), ~5–6 mA",
      gnd: "neg",
      parts: ["Electro-optical LED + LDR shutter (NO gear/pot!)", "Wide-range op-amp / active filter sweep"],
      sum: "1970s optical rival eliminating mechanical pot wear using an LED + LDR shutter and active buffered sweep.",
      sd: {
        tank: {
          label: "LED + LDR\nOptical Sweep",
          plain:
            "NO mechanical gear or pot! A shutter attached to the treadle varies light hitting an LDR (light-dependent resistor) to sweep the filter smoothly with zero pot scratch.",
          parts: ["LED + LDR optocoupler", "True-Tone buffer"]
        }
      },
      cmp: {
        with: "wah-clyde-pic",
        label: "vs. Vox Clyde",
        note: "Replaced the wear-prone rack-and-pinion pot with an electro-optical LED/LDR shutter."
      },
      s: [
        { n: "Wikipedia: Ray Lubow (Morley)", u: "https://en.wikipedia.org/wiki/Ray_Lubow" },
        {
          n: "Guitar Player: Morley PWF Power Wah Fuzz",
          u: "https://www.guitarplayer.com/gear/morley-pwf-power-wah-fuzz"
        }
      ]
    },
    "wah-badhorsie": {
      a: "wah-inductor",
      pwr: "9V DC center-neg (or 9V battery), ~12–16 mA actual (300 mA label headroom)",
      gnd: "neg",
      parts: ["Electro-optical LED + LDR sweep", "Switchless spring-return engagement", "True-Tone buffer (~12–16 mA)"],
      sum: "Steve Vai switchless electro-optical wah with spring return and True-Tone buffer (~12–16 mA actual draw).",
      sd: {
        tank: {
          label: "Switchless\nLED + LDR",
          plain:
            "Spring-loaded electro-optical wah automatically engages as soon as your foot moves the treadle — no toe switch or mechanical pot.",
          parts: ["LED + LDR shutter", "Switchless buffer", "~12–16 mA actual"]
        }
      },
      cmp: {
        with: "wah-morley-pw",
        label: "vs. Power Wah",
        note: "Steve Vai signature adding instant spring-return switchless optical switching."
      },
      s: [{ n: "Thomann: Morley Bad Horsie 2", u: "https://www.thomann.co.uk/morley_bh_2_bad_horsie_wah.htm" }]
    },
    "dly-echoplex": {
      a: "tape-echo",
      pwr: "AC mains (tube high-voltage internal PSU)",
      gnd: "ac",
      parts: [
        "Vacuum tube preamp & record/playback (12AX7/ECC83 class)",
        '¼" magnetic tape cartridge loop',
        "Sliding playback head + bias osc."
      ],
      sum: 'Original tube-driven Maestro Echoplex (EP-1/EP-2) combining vacuum-tube preamp saturation with a sliding-head ¼" tape cartridge.',
      cmp: {
        with: "dly-ep3",
        label: "vs. EP-3",
        note: "Original valve preamp/echo design replaced by JFET solid-state electronics in the 1970 EP-3."
      },
      s: [{ n: "Vintage Guitar: Echoplex EP-2", u: "https://vintageguitar.com/18229/echoplex-ep-2" }]
    },
    "dly-copicat": {
      a: "tape-echo",
      pwr: "AC mains (tube high-voltage internal PSU)",
      gnd: "ac",
      parts: ["ECC83 (12AX7) valve preamp/echo stages", "Open continuous tape loop", "Fixed multi-head playback taps"],
      sum: "British ECC83 valve tape echo using an open continuous loop and multiple fixed playback heads for rhythmic echoes.",
      cmp: {
        with: "dly-echoplex",
        label: "vs. Echoplex",
        note: "Contemporary British valve rival using an open tape loop and fixed multi-heads instead of a sliding cartridge head."
      },
      s: [
        {
          n: "Guitar Player: How the Watkins Copicat helped define an era",
          u: "https://www.guitarplayer.com/gear/heres-how-the-watkins-copicat-tape-delay-helped-define-the-sound-of-an-era"
        },
        { n: "Vintage Hofner: Watkins Copicat", u: "https://vintagehofner.co.uk/britamps/watkins/copicat.html" }
      ]
    },
    "dly-echorec": {
      a: "tape-echo",
      pwr: "AC mains (tube high-voltage internal PSU)",
      gnd: "ac",
      parts: [
        "Spinning MAGNETIC STEEL DRUM (not tape!)",
        "ECC83 (12AX7) + ECC82 tubes + EM81 magic eye",
        "4× fixed playback heads"
      ],
      sum: "Iconic Italian multi-head tube echo replacing tape with a spinning magnetic steel drum, ECC83/ECC82 tubes, and EM81 magic-eye level tube.",
      sd: {
        media: {
          label: "Magnetic\nSteel Drum",
          plain:
            "NOT magnetic tape! Uses a heavy spinning steel drum coated with magnetic track surrounded by 4 fixed playback heads for ultra-lush multi-tap echoes.",
          parts: ["Spinning magnetic drum", "ECC83/ECC82/EM81 tubes", "4× playback heads"]
        }
      },
      cmp: {
        with: "dly-echoplex",
        label: "vs. Echoplex",
        note: "Replaces fragile plastic tape with a spinning magnetic steel drum and full ECC83 valve audio path."
      },
      s: [
        {
          n: "Guitar World: Binson Echorec explainer",
          u: "https://www.guitarworld.com/gear/effects-pedals/binson-echorec-explainer"
        },
        { n: "Reverb: Echo Units of the Greats", u: "https://reverb.com/news/echo-units-of-the-greats" }
      ]
    },
    "dly-ep3": {
      a: "tape-echo",
      pwr: "AC mains (internal solid-state PSU)",
      gnd: "ac",
      parts: ["TIS58 (early) / TIS98 N-channel JFET preamp", '¼" tape cartridge loop', "Sliding playback head"],
      sum: '1970 solid-state Echoplex introducing the iconic TIS58 JFET preamp driving the classic ¼" sliding-head tape cartridge.',
      sd: {
        pre: {
          label: "TIS58 JFET\nPreamp",
          plain:
            "Replaces vacuum tubes with the legendary TIS58 JFET discrete preamp — famous on its own for sweetening guitar tone even with echo off.",
          parts: ["TIS58 / TIS98 JFET", "Solid-state record/pb"]
        }
      },
      cmp: {
        with: "dly-echoplex",
        label: "vs. Tube Echoplex",
        note: "Solid-state successor swapping vacuum tubes for the famous TIS58 JFET preamp."
      },
      s: [
        {
          n: "Guitar World: Why the Echoplex EP-3 remains iconic",
          u: "https://www.guitarworld.com/features/maestro-echoplex-ep3"
        },
        {
          n: "MusicRadar: Dunlop Echoplex Preamp review",
          u: "https://www.musicradar.com/reviews/dunlop-echoplex-preamp"
        }
      ]
    },
    "dly-re201": {
      a: "tape-echo",
      pwr: "AC mains (internal solid-state PSU)",
      gnd: "ac",
      parts: [
        "Solid-state discrete/op-amp preamp & EQ",
        'Free-floating tensionless ¼" tape chamber',
        "3× playback heads + internal spring reverb tank"
      ],
      sum: "Roland's 1974 Space Echo uniting a tension-free 3-head tape loop chamber with an integrated spring reverb tank and solid-state preamp/EQ.",
      sd: {
        media: {
          label: "Floating Tape\n+ Spring",
          plain:
            "Combines a tension-free floating tape chamber (3 playback heads) with a real built-in spring reverb tank.",
          parts: ["Floating tape loop", "3× tape heads", "Spring reverb tank"]
        }
      },
      cmp: {
        with: "dly-ep3",
        label: "vs. EP-3",
        note: "Adds free-floating tape reliability, 3 fixed playback heads, EQ controls, and a real spring reverb tank."
      },
      s: [
        {
          n: "Perfect Circuit: A History of the Roland Space Echo",
          u: "https://www.perfectcircuit.com/signal/roland-space-echo-history"
        },
        { n: "Wikipedia: Roland Space Echo", u: "https://en.wikipedia.org/wiki/Space_echo" }
      ]
    },
    "dly-dm1": {
      a: "bbd-delay",
      pwr: "AC mains (~3W internal PSU)",
      gnd: "ac",
      parts: ["Reticon R5101 CCD analog delay IC (NOT MN3005!)", "Compander + anti-alias/reconstruction LPFs"],
      sum: "Boss's 1978 first chip-based delay running on AC mains (~3W) around the rare Reticon R5101 CCD delay IC.",
      sd: {
        bbd: {
          label: "Reticon R5101\nCCD Line",
          plain:
            "Uses the rare early Reticon R5101 CCD charge-transfer chip rather than the Panasonic MN3005 BBDs found in the later DM-2.",
          parts: ["Reticon R5101 CCD", "~3W AC mains"]
        }
      },
      cmp: {
        with: "dly-dm2",
        label: "vs. Boss DM-2",
        note: "AC-powered tabletop/floor predecessor running a Reticon R5101 CCD chip instead of Panasonic MN3005/MN3205."
      }
    },
    "dly-dm2": {
      a: "bbd-delay",
      pwr: "12V DC unregulated Boss ACA (or 9V battery), ~11 mA",
      gnd: "neg",
      parts: ["Early: Panasonic MN3005 BBD (~300ms)", "Late: Panasonic MN3205 BBD", "NE570/MN3101 compander + clock"],
      sum: "Classic compact BBD analog delay (early MN3005, late MN3205, 300 ms max); vintage Boss ACA adapter (~11 mA).",
      cmp: {
        with: "dly-dm3",
        label: "vs. Boss DM-3",
        note: "Earlier runs used the higher-headroom MN3005 BBD before switching to MN3205 late in production."
      },
      s: [
        {
          n: "Roland Support: DM-2 Specifications",
          u: "https://support.roland.com/hc/en-us/articles/201932419-DM-2-Specifications"
        }
      ]
    },
    "dly-dd2": {
      a: "digital-dsp",
      pwr: "9V DC center-neg (PSA), ~57 mA",
      gnd: "neg",
      parts: [
        "Roland/Boss custom 12-bit 'long-chip' digital delay IC",
        "DRAM delay memory",
        "Analog anti-alias/compander stages",
        "57 mA draw"
      ],
      sum: "Historic 1983 first compact digital delay pedal powered by Roland's custom 12-bit digital delay ASIC (~57 mA).",
      seal: 1,
      sealNote:
        "Built around Boss/Roland's custom 12-bit digital delay ASIC; internal firmware/gate layout is proprietary.",
      cmp: {
        with: "dly-dm2",
        label: "vs. Boss DM-2",
        note: "First compact digital delay pedal: replaced BBD charge-transfer chips with Roland's custom 12-bit digital IC (57 mA)."
      },
      s: [
        {
          n: "Guitar World: Boss DD-2 and DD-3 Digital Delay",
          u: "https://www.guitarworld.com/gear/guitar-pedals/boss-dd-2-dd-3-digital-delay"
        }
      ]
    },
    "dly-dm3": {
      a: "bbd-delay",
      pwr: "12V DC unregulated Boss ACA (or 9V battery), ~11 mA",
      gnd: "neg",
      parts: ["Panasonic MN3205 BBD", "MN3102 clock driver", "Compander + Direct/Out stereo jacks"],
      sum: "1984 follow-up built around MN3205 BBD + MN3102 clock with dedicated dry/wet jacks (~11 mA ACA).",
      cmp: {
        with: "dly-dm2",
        label: "vs. Boss DM-2",
        note: "Standardized on MN3205 + MN3102 with lower noise floor and separate Direct/Effect outputs."
      },
      s: [
        {
          n: "Roland Support: DM-3 Specifications",
          u: "https://support.roland.com/hc/en-us/articles/201932399-DM-3-Specifications"
        }
      ]
    },
    "dly-dd3": {
      a: "digital-dsp",
      pwr: "9V DC center-neg (PSA), ~35–58 mA (era-dependent)",
      gnd: "neg",
      parts: [
        "Early MIJ: 'long-chip' custom 12-bit digital delay IC",
        "Later runs: lower-cost square ASIC / SMD",
        "800 ms max delay"
      ],
      sum: "Long-running digital delay evolution (early MIJ identical to DD-2, later square/SMD custom chips); draws 35–58 mA.",
      seal: 1,
      sealNote:
        "Uses proprietary Roland/Boss custom digital delay ASIC (early 'long-chip' MIJ same family as DD-2; later SMD revisions).",
      cmp: {
        with: "dly-dd2",
        label: "vs. Boss DD-2",
        note: "Lower-cost successor; very early MIJ 'long-chip' DD-3s share the exact DD-2 circuit before moving to square chips."
      },
      s: [
        {
          n: "Guitar World: Boss DD-2 and DD-3 Digital Delay",
          u: "https://www.guitarworld.com/gear/guitar-pedals/boss-dd-2-dd-3-digital-delay"
        }
      ]
    },
    "dly-dm2w": {
      a: "bbd-delay",
      pwr: "9V DC center-neg (PSA), 35 mA (official Boss spec)",
      gnd: "neg",
      parts: ["Modern analog BBD delay line", "Standard (300 ms) & Custom (up to 800 ms) modes", "35 mA draw"],
      sum: "2014 Waza Craft all-analog BBD revival with Standard/Custom modes, Expression input, and 9V PSA power (35 mA).",
      cmp: {
        with: "dly-dm2",
        label: "vs. Vintage DM-2",
        note: "Modern Waza Craft BBD revival adding Custom 800 ms mode and standard 9V PSA power (35 mA)."
      },
      s: [
        {
          n: "Roland Support: DM-2 Specifications",
          u: "https://support.roland.com/hc/en-us/articles/201932419-DM-2-Specifications"
        },
        {
          n: "Premier Guitar: Quick Hit, Boss DM-2W review",
          u: "https://www.premierguitar.com/articles/23295-quick-hit-boss-dm-2w-waza-craft-delay-review"
        }
      ]
    },
    "dly-re20": {
      a: "digital-dsp",
      pwr: "9V DC center-neg (PSA), 75 mA (official Boss spec)",
      gnd: "neg",
      parts: ["Boss COSM digital modeling DSP", "12-mode virtual multi-head selector", "75 mA draw"],
      sum: "2007 twin-pedal digital COSM modeling recreation of the Roland RE-201 Space Echo (75 mA).",
      seal: 1,
      sealNote: "Tape head saturation, wow/flutter, and spring reverb run on proprietary Boss COSM DSP firmware.",
      cmp: {
        with: "dly-re201",
        label: "vs. RE-201",
        note: "Replaces physical tape transport & spring tank with proprietary COSM digital modeling (75 mA)."
      },
      s: [
        {
          n: "MusicRadar: Boss RE-20 Space Echo review",
          u: "https://musicradar.com/reviews/guitars/boss-re-20-space-echo-35212"
        }
      ]
    },
    "dly-re2": {
      a: "digital-dsp",
      pwr: "9V DC center-neg (PSA), 75 mA (official Boss spec)",
      gnd: "neg",
      parts: ["Compact modern Boss DSP engine", "11-mode virtual tape head selector + Wow & Flutter", "75 mA draw"],
      sum: "2022 compact DSP Space Echo modeling the 3-head tape loop and spring reverb in a standard Boss box (75 mA).",
      seal: 1,
      sealNote: "Multi-head tape echo and spring reverb algorithms run on proprietary Boss DSP firmware.",
      cmp: {
        with: "dly-re20",
        label: "vs. RE-20",
        note: "Shrinks Space Echo modeling into a single compact Boss housing with Wow & Flutter control (75 mA)."
      },
      s: [
        { n: "BOSS: RE-2 Space Echo product page", u: "https://www.boss.info/us/products/re-2" },
        {
          n: "Premier Guitar: Boss RE-2 Space Echo review",
          u: "https://www.premierguitar.com/gear/reviews/boss-re-2-space-echo"
        }
      ]
    },
    "dly-mm": {
      a: "bbd-delay",
      pwr: "Vintage AC / internal battery depending on rev (~15–30 mA est.)",
      gnd: "ac",
      parts: ["Reticon SAD1024 BBD chip", "Compander + dark reconstruction LPF"],
      sum: "1976 pedal-sized analog delay built around the rare Reticon SAD1024 BBD chip.",
      cmp: {
        with: "dly-dmm",
        label: "vs. Deluxe MM",
        note: "Simpler early SAD1024 analog delay before chorus/vibrato modulation was added in the Deluxe Memory Man."
      }
    },
    "dly-dmm": {
      a: "bbd-delay",
      pwr: "24V DC center-pos (modern XO) or vintage AC cord; <100 mA (~40–50 mA typ.)",
      gnd: "pos",
      parts: ["Panasonic MN3005 or MN3008 BBDs", "NE570 compander", "Onboard chorus/vibrato LFO modulation"],
      sum: "Legendary modulated analog delay pairing MN3005/MN3008 BBDs with high-headroom power (24V DC center-positive on XO; watch polarity!).",
      sd: {
        bbd: {
          label: "MN3005/3008\n+ Mod LFO",
          plain:
            "Adds an LFO modulating the BBD clock for lush chorus/vibrato repeats, running at higher internal headroom (24V on XO!).",
          parts: ["MN3005 / MN3008 BBDs", "Chorus/Vibrato LFO", "24V DC center-pos (XO)"]
        }
      },
      cmp: {
        with: "dly-dm2",
        label: "vs. Boss DM-2",
        note: "Runs at higher voltage headroom (24V center-pos XO!) with MN3005/3008 BBDs and built-in modulation."
      },
      s: [
        {
          n: "Perfect Circuit: EHX Memory Man series",
          u: "https://www.perfectcircuit.com/signal/ehx-memory-man-series"
        },
        {
          n: "MusicRadar: The FX files, EHX Deluxe Memory Man",
          u: "https://www.musicradar.com/news/the-fx-files-electro-harmonix-deluxe-memory-man"
        },
        {
          n: "Guitar Player (via EHX): Classic Gear, Deluxe Memory Man",
          u: "https://archive.ehx.com/assets/reviews/Guitar-Player-March-2018-Classic-Gear-Deluxe-Memory-Man.pdf"
        }
      ]
    },
    "dly-dmm1100": {
      a: "bbd-delay",
      pwr: "9V DC center-neg, 200 mA (official EHX adapter spec)",
      gnd: "neg",
      parts: [
        "Early: NOS Panasonic MN3005 BBDs",
        "Late 2015+: Xvive MN3005 reissues",
        "Digital tap-tempo clock microcontroller + FX loop"
      ],
      sum: "Hybrid analog-audio / digital-control DMM: NOS Panasonic MN3005 originally, Xvive MN3005 reissues from late 2015; 550-TT ran alongside when Panasonic grew scarce (both discontinued; 9V DC, 200 mA).",
      sd: {
        bbd: {
          label: "MN3005 BBD +\nDigital Tap",
          plain:
            "Pairs real analog MN3005 BBD delay chips (NOS Panasonic originally, Xvive reissues from late 2015) with digital tap-tempo clock control.",
          parts: ["MN3005 (NOS / Xvive)", "Digital tap MCU", "FX loop"]
        }
      },
      cmp: {
        with: "dly-dmm",
        label: "vs. Vintage DMM",
        note: "550-TT ran alongside when Panasonic chips grew scarce; both discontinued. Adds digital tap tempo on 9V DC (200 mA)."
      },
      s: [
        {
          n: "Electro-Harmonix: Deluxe Memory Man 1100-TT manual",
          u: "https://archive.ehx.com/assets/instructions/deluxe-memory-man-tap-tempo.pdf"
        }
      ]
    },
    "dly-cc": {
      a: "bbd-delay",
      pwr: "9V DC center-neg (or 9V battery), 26 mA (official Dunlop spec)",
      gnd: "neg",
      parts: [
        "2× 2048-stage BBD ICs (BL3208 / Coolaudio V3208 / MN3208 class)",
        "Internal modulation trimpots",
        "600 ms max delay"
      ],
      sum: "Modern BBD benchmark using 2× 3208-class (2048-stage) BBDs for 600 ms dark analog repeats and switchable modulation (26 mA).",
      cmp: {
        with: "dly-dm2",
        label: "vs. Boss DM-2",
        note: "Uses dual 2048-stage 3208-class BBDs for double the delay time (600 ms) plus switchable modulation (26 mA)."
      },
      s: [
        { n: "Dunlop: MXR Carbon Copy M169 manual", u: "https://www.jimdunlop.com/content/manuals/M169A.pdf" },
        {
          n: "Premier Guitar: MXR Carbon Copy review",
          u: "https://www.premierguitar.com/gear/mxr-carbon-copy-delay-review"
        }
      ]
    },
    "rv-6g15": {
      a: "spring-tank",
      pwr: "AC mains (high-voltage tube PSU)",
      gnd: "ac",
      parts: [
        "12AX7 (input/mixer), 12AT7 (recovery), 6K6GT (power driver tube)",
        "Drive transformer + Accutronics Type 4 spring pan",
        "Dwell / Mix / Tone"
      ],
      sum: "Canonical 1961 standalone tube spring reverb: 12AX7 → Dwell → 6K6GT driver tube → transformer → Type 4 spring tank → 12AT7 recovery.",
      cmp: {
        with: "rv-63ri",
        label: "vs. '63 RI",
        note: "1961–66 benchmark defining the surf-rock tube spring tank architecture."
      }
    },
    "rv-voxer": {
      a: "spring-tank",
      pwr: "AC mains (tube PSU)",
      gnd: "ac",
      parts: ["JMI British tube-driven spring reverb (1963)", "Internal spring tank + transformer driver"],
      sum: "1963 British Jennings/Vox standalone tube spring reverb unit competing with Fender's 6G15.",
      cmp: {
        with: "rv-6g15",
        label: "vs. Fender 6G15",
        note: "British JMI answer to the Fender standalone outboard spring reverb unit."
      },
      s: [
        { n: "Premier Guitar: Lords of the Springs", u: "https://www.premierguitar.com/gear/lords-of-the-springs" },
        { n: "Vox Showroom: JMI Vox Echo-Reverberation Unit", u: "https://voxshowroom.com/uk/misc/reverb_hood.html" },
        {
          n: "voxac30.org.uk: Vox reverb introduction",
          u: "https://www.voxac30.org.uk/vox_ac30_reverb_introduction.html"
        }
      ]
    },
    "rv-gramp": {
      a: "spring-tank",
      pwr: "Battery / external DC (solid-state)",
      gnd: "pos",
      parts: ["Germanium transistor / solid-state preamp (no tubes!)", "Transformer-coupled spring reverb tank"],
      sum: "Legendary British solid-state germanium spring reverb unit renowned for overdriven dub/reggae splash.",
      sd: {
        drv: {
          label: "Ge Solid-State\nDriver",
          plain:
            "Unlike Fender's 6K6GT tube tank, the Grampian 636 uses Germanium transistors + transformer — famous for crunchy, dub-style overdriven spring splash!",
          parts: ["Germanium transistors", "Spring tank", "Transformer-coupled"]
        }
      },
      cmp: {
        with: "rv-6g15",
        label: "vs. Fender 6G15",
        note: "Solid-state Germanium studio spring reverb prized in reggae/dub for overdriven spring crunch."
      },
      s: [
        { n: "Premier Guitar: Lords of the Springs", u: "https://www.premierguitar.com/gear/lords-of-the-springs" },
        { n: "thewho.net: Grampian reverb", u: "https://thewho.net/whotabs/gear/guitar/grampianreverb.html" }
      ]
    },
    "rv-prem90": {
      a: "spring-tank",
      pwr: "AC mains (tube PSU)",
      gnd: "ac",
      parts: ["Twin-triode 6EU7 preamp/recovery tubes", "6AQ5 miniature power driver tube", "Spring reverb tank"],
      sum: "Vintage American Multivox/Premier tube spring unit driven by 6EU7 twin-triodes and a 6AQ5 power tube.",
      cmp: {
        with: "rv-6g15",
        label: "vs. Fender 6G15",
        note: "American tube rival substituting 6EU7 + 6AQ5 tubes for Fender's 12AX7/12AT7/6K6GT complement."
      }
    },
    "rv-tube76": {
      a: "spring-tank",
      pwr: "AC mains (tube PSU)",
      gnd: "ac",
      parts: ["Silver-panel Fender revival of 6G15 tube spring topology", "6K6GT/6V6-class driver + spring tank"],
      sum: "Late-70s silver-panel Fender revival carrying forward the standalone tube-driven spring reverb tank.",
      cmp: {
        with: "rv-6g15",
        label: "vs. 1961 6G15",
        note: "Short-run 1976–78 silver-panel revival of Fender's classic outboard tube tank."
      }
    },
    "rv-fx45": {
      a: "bbd-delay",
      pwr: "9V DC (3.5mm +tip DOD standard) or battery, ~30–60 mA (est.)",
      gnd: "neg",
      parts: ["Multi-tap MN3011 BBD IC(s) (NOT digital DSP, NOT springs!)", "Clock driver + compander + stereo output"],
      sum: "Rare 1985 analog pseudo-reverb pedal using multi-tap MN3011 BBD chips instead of a spring tank or digital DSP.",
      sd: {
        bbd: {
          label: "MN3011\nMulti-Tap BBD",
          plain:
            "Uses analog multi-tap MN3011 Bucket-Brigade chips to cluster short echoes into a dark, metallic pseudo-reverb wash before digital reverbs existed.",
          parts: ["MN3011 multi-tap BBD", "Analog clock + LPFs"]
        }
      },
      cmp: {
        with: "rv-rv2",
        label: "vs. Boss RV-2",
        note: "1985 analog multi-tap BBD reverb (MN3011) built just two years before Boss launched digital reverb (RV-2)."
      },
      s: [
        {
          n: "Muzines: Things That Go Boing In The Night (FX45 review)",
          u: "https://www.muzines.co.uk/articles/things-that-go-boing-in-the-night/8416"
        }
      ]
    },
    "rv-srv1": {
      a: "bbd-delay",
      pwr: "9V DC center-neg (or 9V battery), ~30–60 mA (est.)",
      gnd: "neg",
      parts: ["Multi-tap MN3011 BBD architecture", "Analog stereo smeared-echo reverb"],
      sum: "Mid-80s analog stereo pseudo-reverb powered by multi-tap MN3011 BBD chips.",
      sd: {
        bbd: {
          label: "MN3011\nMulti-Tap BBD",
          plain:
            "Like the DOD FX45, achieves lo-fi metallic room ambience entirely with analog multi-tap MN3011 BBD delay lines.",
          parts: ["MN3011 multi-tap BBD", "Stereo output"]
        }
      },
      cmp: {
        with: "rv-fx45",
        label: "vs. DOD FX45",
        note: "Japanese plastic-chassis BBD reverb rival sharing the multi-tap MN3011 approach."
      }
    },
    "rv-rv2": {
      a: "digital-dsp",
      pwr: "9V DC center-neg (PSA), ~130 mA (official Roland/Boss spec)",
      gnd: "neg",
      parts: [
        "Custom Boss/Roland 12-bit / 31.25 kHz digital reverb ASIC",
        "No analog dry-through",
        "~130 mA (no battery option!)"
      ],
      sum: "First compact digital reverb pedal (1987): 12-bit / 31.25 kHz custom Roland IC drawing ~130 mA (adapter-only, digitized dry path).",
      seal: 1,
      sealNote:
        "Proprietary Roland/Boss 12-bit linear / 31.25 kHz custom digital reverb chip; algorithms are closed IP.",
      cmp: {
        with: "rv-fx45",
        label: "vs. DOD FX45",
        note: "Historic 1987 first compact digital reverb pedal; high 130 mA draw meant AC-adapter-only operation."
      },
      s: [
        {
          n: "Roland: RV-2 Specifications",
          u: "https://support.roland.com/hc/en-us/articles/201967749-RV-2-Specifications"
        },
        {
          n: "Crave Guitars: 1987 BOSS RV-2 Digital Reverb",
          u: "https://craveguitars.co.uk/home/features/effects/feature-1987-boss-rv-2-digital-reverb"
        }
      ]
    },
    "rv-spking": {
      a: "spring-tank",
      pwr: "9V DC center-neg, ~35–44 mA measured (manuals advise 300 mA margin)",
      gnd: "neg",
      parts: ["Real miniature physical spring reverb tank (kickable!)", "PT2399 CMOS digital echo IC augmenting decay"],
      sum: "Hybrid stompbox combining a real mini spring reverb tank (with kick pad!) and a PT2399 delay IC (~35–44 mA actual draw).",
      sd: {
        tank: {
          label: "Mini Springs\n+ PT2399",
          plain:
            "Hybrid design: houses a real miniature mechanical spring tank augmented by a PT2399 digital delay chip to lengthen tail decay.",
          parts: ["Mini spring tank", "PT2399 echo IC", "~35–44 mA"]
        }
      },
      cmp: {
        with: "rv-6g15",
        label: "vs. Fender 6G15",
        note: "Puts real coiled springs inside a stompbox, paired with a PT2399 chip to extend decay time."
      },
      s: [
        {
          n: "MusicRadar: Spring King Junior vs the 1999 original",
          u: "https://musicradar.com/guitars/the-spring-is-the-thing-even-better-than-the-1999-original-the-danelectro-spring-king-reverb-is-dead-long-live-the-spring-king-junior-smaller-just-as-splashy"
        },
        {
          n: "Reverb.com: 4 Reverb Pedals with Real Springs",
          u: "https://reverb.com/news/video-4-reverb-pedals-with-real-springs"
        },
        { n: "Sweetwater: Danelectro Spring King", u: "https://www.sweetwater.com/store/detail/SpringKing" }
      ]
    },
    "rv-rv3": {
      a: "digital-dsp",
      pwr: "9V DC center-neg (PSA), ~65–70 mA",
      gnd: "neg",
      parts: ["Custom Boss reverb+delay DSP", "Combined Reverb/Delay modes", "65–70 mA draw"],
      sum: "1994 digital Reverb/Delay combo cutting power draw nearly in half vs. RV-2 (~65–70 mA, digitized dry path).",
      seal: 1,
      sealNote: "Proprietary Boss custom DSP handles combined digital reverb and delay; no analog dry-through.",
      cmp: {
        with: "rv-rv2",
        label: "vs. Boss RV-2",
        note: "Halved current draw (~65–70 mA vs. 130 mA) and added simultaneous digital delay + reverb."
      },
      s: [{ n: "Boss: RV-3", u: "https://www.boss.info/us/products/rv-3/" }]
    },
    "rv-63ri": {
      a: "spring-tank",
      pwr: "AC mains (tube PSU)",
      gnd: "ac",
      parts: ["6K6GT / 12AX7 / 12AT7 tube lineup", "Accutronics Type 4 spring tank"],
      sum: "Long-running Fender reissue preserving the 6K6GT + 12AX7 + 12AT7 tube circuit and Accutronics spring tank.",
      cmp: {
        with: "rv-6g15",
        label: "vs. 1961 6G15",
        note: "1994–2016 reissue faithfully reproducing the 1963 brown/blonde tube spring unit."
      },
      s: [
        {
          n: "MusicRadar: Fender '63 Tube Reverb review",
          u: "https://www.musicradar.com/reviews/guitars/fender-63-tube-reverb-621986"
        }
      ]
    },
    "rv-rv5": {
      a: "digital-dsp",
      pwr: "9V DC center-neg (PSA), 50 mA (official Boss spec)",
      gnd: "neg",
      parts: ["Custom Boss DSP", "Stereo I/O + Modulate mode", "50 mA draw"],
      sum: "2002 stereo digital reverb famed for its Modulate algorithm; official current draw 50 mA.",
      seal: 1,
      sealNote: "Proprietary Boss custom DSP (including famed Modulate reverb algorithm); digitized dry path.",
      cmp: {
        with: "rv-rv3",
        label: "vs. Boss RV-3",
        note: "Pure dedicated reverb replacing RV-3 delay combos with lush Modulate & stereo algorithms (50 mA)."
      },
      s: [
        {
          n: "ManualsLib: Boss RV-5 Owner's Manual",
          u: "https://www.manualslib.com/manual/19660/Boss-Digital-Reverb-Rv-5.html"
        }
      ]
    },
    "rv-hg": {
      a: "digital-dsp",
      pwr: "9V DC, ~200–250 mA (adapter required on big-box V1)",
      gnd: "neg",
      parts: ["Crystal Semiconductor CS4811 DSP (documented on V1)", "Analog dry-through mix path", "~200 mA draw"],
      sum: "Big-box V1 Holy Grail pairing a Crystal Semiconductor CS4811 DSP wet engine with analog dry-through (~200 mA).",
      seal: 1,
      sealNote: "Spring/Hall/Flerb algorithms run inside closed DSP firmware; dry path remains pure analog.",
      sd: {
        mix: {
          label: "Analog Dry-\nThrough Mix",
          plain: "Blends the digital reverb wet signal with an untouched analog dry guitar path.",
          parts: ["CS4811 DSP", "Analog dry-through"]
        }
      },
      cmp: {
        with: "rv-rv5",
        label: "vs. Boss RV-5",
        note: "One-knob simplicity keeping the dry guitar signal analog alongside the CS4811 DSP wet engine."
      },
      s: [
        {
          n: "Electro-Harmonix: Holy Grail instructions",
          u: "https://archive.ehx.com/assets/instructions/holy-grail.pdf"
        }
      ]
    },
    "rv-bluesky": {
      a: "digital-dsp",
      pwr: "9V DC center-neg, 250 mA (V1 official Strymon spec)",
      gnd: "neg",
      parts: [
        "High-speed SIMD DSP engine",
        "24-bit / 96 kHz ADC/DAC",
        "Zero-latency Analog Dry-Through",
        "250 mA draw"
      ],
      sum: "2010 studio-grade compact reverb pairing high-speed DSP with zero-latency analog dry-through (250 mA).",
      seal: 1,
      sealNote:
        "Plate, Room, Spring, and Shimmer algorithms run on proprietary DSP firmware; analog dry-through is officially documented.",
      cmp: {
        with: "rv-bigsky",
        label: "vs. BigSky",
        note: "Compact V1 sibling (250 mA) sharing Strymon's zero-latency analog dry-through architecture."
      },
      s: [{ n: "Strymon: blueSky User Manual", u: "https://www.strymon.net/manuals/blueSky_UserManual.pdf" }]
    },
    "rv-bigsky": {
      a: "digital-dsp",
      pwr: "9V DC center-neg, 300 mA (official Strymon spec)",
      gnd: "neg",
      parts: [
        "Analog Devices SHARC DSP (366 MHz SIMD)",
        "24-bit / 96 kHz converters",
        "Zero-latency Analog Dry-Through",
        "300 mA draw"
      ],
      sum: "Flagship 12-machine stereo reverb powered by a 366 MHz Analog Devices SHARC DSP with analog dry-through (300 mA).",
      seal: 1,
      sealNote:
        "Analog dry-through path and SHARC DSP platform are publicly documented; 12 reverb machine algorithms are proprietary firmware.",
      sd: {
        dsp: {
          label: "SHARC\nDSP",
          plain:
            "Heavyweight 366 MHz Analog Devices SHARC DSP running 12 proprietary studio reverb machines in parallel with an untouched analog dry path.",
          parts: ["Analog Devices SHARC", "24-bit / 96 kHz", "Analog dry-through"]
        }
      },
      cmp: {
        with: "rv-bluesky",
        label: "vs. blueSky",
        note: "Flagship multi-machine platform stepping up to SHARC DSP and 300 mA draw."
      },
      s: [
        {
          n: "ManualsLib: Strymon BigSky manual (specs page)",
          u: "https://www.manualslib.com/manual/963033/Strymon-Bigsky.html"
        },
        {
          n: "Strymon: BigSky User Manual (Rev D, dealer copy)",
          u: "https://www.tubesoundbcn.com/img/manual/BigSky_UserManual_RevD.pdf"
        }
      ]
    },
    "rv-rv6": {
      a: "digital-dsp",
      pwr: "9V DC center-neg (PSA), 95 mA (official Boss spec)",
      gnd: "neg",
      parts: ["Updated modern Boss DSP engine", "8 reverb modes (Shimmer, Dynamic, Spring, etc.)", "95 mA draw"],
      sum: "2015 stereo Boss reverb upgrading to higher-fidelity modern DSP algorithms including Shimmer (95 mA).",
      seal: 1,
      sealNote: "Proprietary Boss DSP firmware (8 modes including Shimmer & Dynamic); digitized dry path.",
      cmp: {
        with: "rv-rv5",
        label: "vs. Boss RV-5",
        note: "Modernized DSP adding Shimmer, Dynamic, and Delay+Reverb modes (95 mA vs. 50 mA)."
      },
      s: [{ n: "Boss: RV-6 Owner's Manual", u: "https://static.roland.com/assets/media/pdf/RV-6_eng01_W.pdf" }]
    },
    "rv-rv500": {
      a: "digital-dsp",
      pwr: "9V DC center-neg (PSA), 225 mA (official Boss spec)",
      gnd: "neg",
      parts: ["32-bit floating-point / 96 kHz multi-core DSP", "Selectable Analog Dry-Through", "225 mA draw"],
      sum: "2017 flagship workstation running 32-bit float / 96 kHz DSP with selectable analog dry-through and MIDI/patch memory (225 mA).",
      seal: 1,
      sealNote:
        "32-bit/96 kHz floating-point DSP platform and selectable analog dry-through are documented; algorithms are proprietary firmware.",
      cmp: {
        with: "rv-bigsky",
        label: "vs. Strymon BigSky",
        note: "Boss's 32-bit float / 96 kHz flagship competitor offering selectable analog dry-through (225 mA)."
      },
      s: [{ n: "Boss: RV-500", u: "https://www.boss.info/products/rv-500/" }]
    },
    "rat-bud": {
      a: "rat-hard-clip",
      pwr: "9V battery / early 3.5mm positive-tip DC, ~1–2 mA",
      gnd: "neg",
      parts: ["Early hand-built op-amp distortion prototype", "Shunt hard-clipping diodes", "Passive Filter LPF"],
      sum: "Original hand-built Bud Box prototype establishing Scott Burnham's op-amp hard-clip distortion topology.",
      cmp: {
        with: "rat-fringe",
        label: "vs. Fringe Big Box",
        note: "1977/78 Bud Box prototype that established the core RAT high-gain op-amp + hard-clip + LPF formula."
      },
      s: [
        {
          n: "Guitar Player: the flexible ProCo Rat",
          u: "https://guitarplayer.com/gear/from-jeff-beck-and-joe-perry-to-kurt-cobain-and-thurston-moore-the-flexible-proco-rat-has-star-appeal-and-staying-power"
        }
      ]
    },
    "rat-fringe": {
      a: "rat-hard-clip",
      pwr: "9V battery (or 3.5mm +tip DC), ~1–2 mA",
      gnd: "neg",
      parts: [
        "IC1: Motorola LM308N (0.3 V/µs slew)",
        "D1/D2: 2× 1N914 / 1N4148 Si",
        "Q1: 2N5458 JFET buffer",
        "Tone knob (later renamed Filter)"
      ],
      sum: "First production Big Box RAT built around the slow-slew LM308N op-amp, 1N914 hard clippers, and 2N5458 JFET output buffer.",
      cmp: {
        with: "rat-filter",
        label: "vs. Filter Big Box",
        note: "First production Big Box RAT with Tone knob operating opposite to the later Filter control."
      },
      s: [
        {
          n: "Guitar Player: the flexible ProCo Rat",
          u: "https://guitarplayer.com/gear/from-jeff-beck-and-joe-perry-to-kurt-cobain-and-thurston-moore-the-flexible-proco-rat-has-star-appeal-and-staying-power"
        },
        { n: "MusicRadar: The FX files, Pro Co Rat", u: "https://musicradar.com/news/the-fx-files-pro-co-rat" }
      ]
    },
    "rat-metal": {
      a: "rat-hard-clip",
      pwr: "9V battery (or 3.5mm +tip DC), ~1–2 mA",
      gnd: "neg",
      parts: ["IC1: LM308N", "2× 1N914 Si", "2N5458 JFET buffer", "Metal knobs short run"],
      sum: "Short 1979 production run with metal knobs retaining the early Big Box LM308N + 1N914 + 2N5458 circuit.",
      cmp: {
        with: "rat-fringe",
        label: "vs. Fringe",
        note: "Cosmetic/hardware knob revision sharing the identical early Big Box LM308N circuit."
      },
      s: [
        {
          n: "Guitar Player: the flexible ProCo Rat",
          u: "https://guitarplayer.com/gear/from-jeff-beck-and-joe-perry-to-kurt-cobain-and-thurston-moore-the-flexible-proco-rat-has-star-appeal-and-staying-power"
        },
        { n: "MusicRadar: The FX files, Pro Co Rat", u: "https://musicradar.com/news/the-fx-files-pro-co-rat" }
      ]
    },
    "rat-jug": {
      a: "rat-hard-clip",
      pwr: "9V DC / battery, mA not confirmed",
      gnd: "neg",
      parts: ["Bass-tuned RAT distortion core", "Clean/Wet Mix blend", "Built-in FX loop + Master Volume"],
      sum: "1979–83 rare bass RAT variant adding clean blend, effects loop, and master volume around the high-gain distortion core.",
      sd: {
        out: {
          label: "Mix Blend +\nFX Loop",
          plain:
            "Adds a clean blend control, integrated effects loop, and master volume so bass guitar keeps punchy low-end weight.",
          parts: ["FX loop jacks", "Parallel Mix blend"]
        }
      },
      cmp: {
        with: "rat-fringe",
        label: "vs. Big Box RAT",
        note: "Rare bass-focused RAT expanding the core circuit with clean blend and effects loop."
      }
    },
    "rat-filter": {
      a: "rat-hard-clip",
      pwr: "9V battery (or 3.5mm +tip DC), ~1–2 mA",
      gnd: "neg",
      parts: ["IC1: LM308N", "2× 1N914 Si", "2N5458 JFET buffer", "Reverse-wired Filter LPF knob"],
      sum: "1981 Big Box update standardizing the reversed passive low-pass Filter knob.",
      sd: {
        filter: {
          plain:
            "Renamed and reversed the Tone pot into the iconic Filter control: clockwise now rolls off high frequencies.",
          parts: ["100k reverse Filter pot", "3.3 nF LPF cap"]
        }
      },
      cmp: {
        with: "rat-fringe",
        label: "vs. Fringe RAT",
        note: "Introduced the clockwise-darker Filter knob convention used on every RAT since."
      },
      s: [{ n: "ElectroSmash: ProCo RAT analysis", u: "https://electrosmash.com/proco-rat" }]
    },
    "rat-white": {
      a: "rat-hard-clip",
      pwr: "9V battery (or 3.5mm +tip DC), ~1–2 mA",
      gnd: "neg",
      parts: ["IC1: LM308N", "2× 1N914 / 1N4148 Si", "2N5458 JFET buffer", "Compact folded-steel chassis"],
      sum: "1984 shrink to the classic small-box White Face chassis while preserving the LM308N + 1N914 + Filter LPF circuit.",
      cmp: {
        with: "rat-filter",
        label: "vs. Big Box",
        note: "Same LM308N core rehoused into Pro Co's now-standard smaller folded-steel box."
      },
      s: [{ n: "ElectroSmash: ProCo RAT analysis", u: "https://electrosmash.com/proco-rat" }]
    },
    "rat-black": {
      a: "rat-hard-clip",
      pwr: "9V battery (or 3.5mm +tip DC), ~1–2 mA",
      gnd: "neg",
      parts: ["IC1: LM308N", "2× 1N914 / 1N4148 Si", "2N5458 JFET buffer"],
      sum: "1986 inverted-logo Black Face retaining the exact LM308N small-box RAT schematic.",
      cmp: {
        with: "rat-white",
        label: "vs. White Face",
        note: "Cosmetic graphic transition retaining the identical LM308N hard-clip circuit."
      },
      s: [{ n: "ElectroSmash: ProCo RAT analysis", u: "https://electrosmash.com/proco-rat" }]
    },
    "rat-rat2": {
      a: "rat-hard-clip",
      pwr: "9V battery (or 3.5mm +tip DC), ~2–5 mA (w/ LED)",
      gnd: "neg",
      parts: [
        "IC1: LM308N (early) → TI OP07DP (later)",
        "2× 1N914 / 1N4148 Si",
        "2N5458 JFET buffer",
        "Added status LED"
      ],
      sum: "Flagship 1988 flat-top RAT2 adding the status LED; early units used LM308N before transitioning to OP07DP when LM308 grew scarce.",
      cmp: {
        with: "rat-black",
        label: "vs. Black Face",
        note: "Added the red LED status indicator (sits inside the 'A' of RAT) and later migrated from LM308N to OP07DP."
      }
    },
    "rat-turbo": {
      a: "rat-hard-clip",
      pwr: "9V DC (3.5mm +tip) / battery, ~2–5 mA",
      gnd: "neg",
      parts: ["IC1: LM308N / OP07DP", "D1/D2: 2× Red LEDs (Vf ≈ 1.7 V!)", "2N5458 JFET buffer"],
      sum: "1989 variant replacing 1N914 silicon diodes with red LEDs (~1.7 V Vf) for open, louder, less compressed distortion.",
      sd: {
        clip: {
          label: "LED Hard\nClip (~1.7V)",
          plain:
            "Swaps silicon diodes (~0.7 V) for red LEDs (~1.7 V forward drop), yielding far higher headroom, less compression, and much louder output.",
          parts: ["2× Red LEDs (symmetrical)", "LM308N / OP07DP"]
        }
      },
      cmp: {
        with: "rat-rat2",
        label: "vs. RAT2",
        note: "Replaces 1N914 silicon clipping diodes with red LEDs for ~2× clipping threshold and extra volume."
      },
      s: [
        { n: "zZounds: Pro Co TurboRat", u: "https://www.zzounds.com/item--PRCTURBORAT" },
        {
          n: "Sweetwater: Pro Co TurboRAT",
          u: "https://www.sweetwater.com/store/detail/TurboRat--pro-co-turborat-distortion-fuzz-overdrive-pedal"
        }
      ]
    },
    "rat-vri": {
      a: "rat-hard-clip",
      pwr: "9V battery / 3.5mm +tip DC, ~1–2 mA",
      gnd: "neg",
      parts: ["IC1: LM308N", "2× 1N914 / 1N4148 Si", "2N5458 JFET buffer"],
      sum: "Big-box vintage reissue replicating the 1981 Filter-era LM308N circuit.",
      cmp: {
        with: "rat-filter",
        label: "vs. 1981 Big Box",
        note: "1991–2005 big-box reissue reviving the classic LM308N Filter-era RAT."
      },
      s: [{ n: "zZounds: Proco Vintage Rat", u: "https://www.zzounds.com/item--PRCVINTRAT" }]
    },
    "rat-roadkill": {
      a: "rat-hard-clip",
      pwr: "9V DC / battery, ~2–5 mA",
      gnd: "neg",
      parts: ["RAT2-derived op-amp + silicon clipping", "Budget enclosure / store-model variant"],
      sum: "Budget 1996/97 retail-exclusive RAT housing core RAT op-amp hard-clipping circuitry prior to the BRAT rename.",
      cmp: { with: "rat-brat", label: "vs. BRAT", note: "Short-run store model directly preceding the renamed BRAT." }
    },
    "rat-brat": {
      a: "rat-hard-clip",
      pwr: "9V DC / battery, ~2–5 mA",
      gnd: "neg",
      parts: ["RAT-derived op-amp + Si clipping", "Updated switching & buffer layout"],
      sum: "Renamed purple-chassis budget RAT built around silicon hard clipping and updated switching.",
      cmp: {
        with: "rat-rat2",
        label: "vs. RAT2",
        note: "Renamed budget Roadkill delivering classic silicon hard-clip RAT topology in a lower-cost chassis."
      }
    },
    "rat-deuce": {
      a: "rat-hard-clip",
      pwr: "9V DC (dual 3.5mm +tip or battery), ~5–10 mA",
      gnd: "neg",
      parts: [
        "2 independent RAT engines (Channel A & B)",
        "Mode toggles: Vintage (Si), Turbo (LED), Clean (no diodes), Dirty (Ge)"
      ],
      sum: "Dual-channel flagship packing two independent RAT circuits with Vintage (Si), Turbo (LED), Dirty (Ge), and Clean (no-diode) clipping switches.",
      sd: {
        clip: {
          label: "4-Mode\nDual Clip",
          plain:
            "Two selectable RAT circuits in one box; diode toggles switch between Silicon (Vintage), LED (Turbo), Germanium (Dirty), and diode-less Clean Boost.",
          parts: ["Dual RAT PCBs", "Si / LED / Ge / Lift switches"]
        }
      },
      cmp: {
        with: "rat-rat2",
        label: "vs. RAT2",
        note: "Packs two independent RAT2-class engines with four selectable clipping diode banks."
      },
      s: [
        { n: "zZounds: Pro Co Deucetone Dual Rat", u: "https://www.zzounds.com/item--PRCDTRAT" },
        {
          n: "Sweetwater: Pro Co Deucetone RAT",
          u: "https://www.sweetwater.com/store/detail/DeucetoneRAT--pro-co-deucetone-rat-dual-distortion-fuzz-overdrive-pedal/reviews"
        }
      ]
    },
    "rat-ydr": {
      a: "rat-hard-clip",
      pwr: "9V DC / battery, ~2–5 mA",
      gnd: "neg",
      parts: ["IC1: OP07DP", "D1/D2: Germanium diodes (1N34A orig; Schottky variants later)", "2N5458 JFET buffer"],
      sum: "Standalone 'Dirty' channel from the Deucetone using germanium clipping diodes (~0.35 V Vf) for heavily compressed, fuzz-leaning RAT tone.",
      sd: {
        clip: {
          label: "Ge Hard\nClip (~0.35V)",
          plain:
            "Swaps silicon diodes for germanium (lower forward drop ≈ 0.35 V), giving earlier breakup, thicker compression, and fuzzier sustain.",
          parts: ["2× Ge diodes (1N34A-type)", "OP07DP"]
        }
      },
      cmp: {
        with: "rat-turbo",
        label: "vs. TurboRAT",
        note: "Opposite end of the diode spectrum: low-Vf germanium (~0.35 V) vs. high-Vf LEDs (~1.7 V)."
      },
      s: [
        {
          n: "Sweetwater: Pro Co You Dirty RAT",
          u: "https://www.sweetwater.com/store/detail/YouDirtyRat--pro-co-you-dirty-rat-fuzz-pedal/reviews"
        },
        {
          n: "MusicRadar: Pro Co You Dirty Rat review",
          u: "https://musicradar.com/reviews/guitars/pro-co-you-dirty-rat-24515"
        }
      ]
    },
    "rat-rat2s": {
      a: "rat-hard-clip",
      pwr: "9V DC (3.5mm +tip) / battery, ~2–5 mA",
      gnd: "neg",
      parts: ["IC1: TI OP07DP", "2× 1N914 / 1N4148 Si", "2N5458 JFET buffer"],
      sum: "2008+ sloped-chassis RAT2 built overseas around the TI OP07DP op-amp and classic silicon hard clipping.",
      cmp: {
        with: "rat-rat2",
        label: "vs. USA Flat-Top",
        note: "Overseas sloped-enclosure production standardized on the OP07DP op-amp."
      },
      s: [
        { n: "zZounds: Pro Co RAT2", u: "https://zzounds.com/item--PRCRAT2" },
        { n: "Reverb: Vintage vs modern ProCo Rat", u: "https://reverb.com/c/buying-guide-the-proco-rat" }
      ]
    },
    "rat-wfri": {
      a: "rat-hard-clip",
      pwr: "9V DC / battery, ~1–2 mA",
      gnd: "neg",
      parts: ["IC1: NOS LM308N", "2× 1N914 Si", "2N5458 JFET buffer"],
      sum: "2010 limited reissue reviving the 1984 White Face cosmetics and NOS LM308N circuit.",
      cmp: {
        with: "rat-white",
        label: "vs. 1984 White Face",
        note: "Limited 2010 reissue faithfully reviving the 1984 White Face LM308N circuit."
      },
      s: [
        {
          n: "Premier Guitar: '85 Whiteface RAT review",
          u: "https://www.premierguitar.com/gear/proco-limited-edition-85-whiteface-rat-pedal-review"
        },
        {
          n: "MusicRadar: Reissue '85 Whiteface RAT review",
          u: "https://www.musicradar.com/reviews/guitars/pro-co-reissue-85-whiteface-rat-267601"
        }
      ]
    },
    "rat-lil": {
      a: "rat-hard-clip",
      pwr: "9V DC center-neg (2.1mm standard), ~2–5 mA",
      gnd: "neg",
      parts: ["SMD RAT2 PCB", "IC1: OP07-family", "2× Si clipping diodes", "Standard 2.1mm center-neg jack"],
      sum: "2021 mini SMD rebuild of the RAT2 circuit adding a standard 2.1mm center-negative DC power jack.",
      cmp: {
        with: "rat-rat2s",
        label: "vs. RAT2 Sloped",
        note: "Miniaturized surface-mount RAT2 keeping the identical schematic while modernizing the DC jack to 2.1mm."
      },
      s: [
        { n: "Guitar World: Pro Co Lil' RAT review", u: "https://www.guitarworld.com/reviews/pro-co-lil-rat-review" },
        {
          n: "Guitar Center: ProCo RAT history guide",
          u: "https://www.guitarcenter.com/riffs/buying-guides/amplifiers--effects/proco-rat-history-guide"
        }
      ]
    },
    "rat-fat": {
      a: "rat-hard-clip",
      pwr: "9V–18V DC center-neg (or 9V battery), ~5 mA (est.)",
      gnd: "neg",
      parts: [
        "Socketed IC (OP07DP standard)",
        "Stock/Fat bass toggle (feedback cap shift)",
        "Stock Si / MOSFET+Ge clipping toggle"
      ],
      sum: "Expanded RAT2 adding a Fat bass switch, Stock vs. MOSFET/Ge clipping toggle, socketed op-amp, and 9–18V operation.",
      sd: {
        clip: {
          label: "Si / MOSFET\n+ Fat Mode",
          plain:
            "Two external toggles reshape the feedback loop low-end ('Fat') and switch clipping between stock silicon and MOSFET/Ge asymmetrical diodes.",
          parts: ["Fat bass RC switch", "MOSFET/Ge diode switch", "9–18V capable"]
        }
      },
      cmp: {
        with: "rat-rat2s",
        label: "vs. RAT2",
        note: "Adds selectable Fat bass response, MOSFET/Ge clipping toggle, and 9–18V headroom support."
      },
      s: [
        {
          n: "Guitar Center: ProCo RAT history guide",
          u: "https://www.guitarcenter.com/riffs/buying-guides/amplifiers--effects/proco-rat-history-guide"
        },
        {
          n: "Sweetwater: Pro Co FAT RAT",
          u: "https://www.sweetwater.com/store/detail/FATRAT--pro-co-fat-rat-selectable-mosfet-clipping-and-boost-distortion-pedal/reviews"
        },
        {
          n: "Andertons: ProCo FAT RAT",
          u: "https://www.andertons.co.uk/proco/proco-fat-rat-switchable-distortion-pedal"
        }
      ]
    },
    "bb-original": {
      a: "bb-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~5–10 mA (est.)",
      gnd: "neg",
      parts: ["IC1: TL072 dual JFET op-amp", "2× Si diodes (1N4148 / 1N914)", "Passive treble-cut tone network"],
      sum: "1991 root of the Blues Breaker family: non-inverting TL072 op-amp soft clipping with 1N4148 silicon diodes and transparent low-gain response.",
      cmp: {
        with: "ts808",
        label: "vs. TS-808",
        note: "Drops the Tube Screamer's NPN buffers and steep mid-hump for a flatter, non-inverting TL072 soft clipper."
      }
    },
    "bb-bb2": {
      a: "bb-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~5–10 mA (est.)",
      gnd: "neg",
      parts: ["Mode switch: Blues (drive) / Boost (clean)", "Dual op-amp overdrive stage"],
      sum: "1998 successor revising the BB-1 circuit and adding a selectable clean Boost mode.",
      sd: {
        clip: {
          plain:
            "Adds a dedicated Mode rotary switch selecting between transparent clean Boost and revised Blues overdrive.",
          parts: ["Blues/Boost switch"]
        }
      },
      cmp: {
        with: "bb-original",
        label: "vs. BB-1",
        note: "Mark II successor revising the BB-1 layout and adding a dedicated Boost mode."
      }
    },
    "bb-reissue": {
      a: "bb-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~5–10 mA (est.)",
      gnd: "neg",
      parts: ["IC1: TL072 (faithfully voiced)", "Si soft-clipping diodes", "Passive Tone + output recovery"],
      sum: "2023 faithful reissue reproducing the original 1991 Marshall Bluesbreaker topology.",
      cmp: {
        with: "bb-original",
        label: "vs. 1991 BB-1",
        note: "Official 2023 Marshall reissue faithfully reproducing the 1991 circuit and steel chassis."
      }
    },
    "bb-kot-early": {
      a: "bb-soft-clip",
      pwr: "9V DC center-neg (or 9V battery), ~5–15 mA",
      gnd: "neg",
      parts: [
        "IC1: JRC4580D (or TL072)",
        "NOS Panasonic MA856 silicon diodes (~0.82 V Vf)",
        "Higher-headroom BB redesign"
      ],
      sum: "Early four-knob prototype reworking the Bluesbreaker with cleaner op-amp response and higher-headroom clipping diodes.",
      cmp: {
        with: "bb-original",
        label: "vs. BB-1",
        note: "Reworked by Mike Piera with lower-distortion JRC4580D op-amp and higher-Vf NOS MA856 diodes."
      }
    },
    "bb-kot": {
      a: "bb-soft-clip",
      pwr: "9V–18V DC center-neg (or 9V battery), ~5–15 mA",
      gnd: "neg",
      parts: [
        "2× independent BB-derived channels",
        "IC: JRC4580D dual op-amps",
        "NOS MA856 + 1S1588 diodes",
        "Internal DIP switches: Clean / OD / Dist"
      ],
      sum: "Two independent stackable Bluesbreaker-derived sides utilizing JRC4580D op-amps, rare NOS Panasonic MA856 diodes (~0.82 V Vf), and DIP clipping switches.",
      sd: {
        clip: {
          label: "Dual-Channel\nMA856 Clip",
          plain:
            "Two stackable Bluesbreaker channels; internal DIP switches reconfigure NOS MA856 (~0.82 V) and 1S1588 diodes between Boost, OD, and Distortion.",
          parts: ["2× JRC4580D", "NOS MA856 & 1S1588 diodes", "Internal DIP switches"]
        }
      },
      cmp: {
        with: "bb-original",
        label: "vs. BB-1",
        note: "Dual-channel evolution with cleaner JRC4580D op-amps, NOS MA856 headroom diodes, and DIP-selectable clipping."
      }
    },
    "bb-pot": {
      a: "bb-soft-clip",
      pwr: "9V–18V DC center-neg, ~6–10 mA",
      gnd: "neg",
      parts: [
        "Single channel of KoT V4",
        "IC: JRC4580D",
        "External 3-way Boost / OD / Dist toggle",
        "NOS MA856 / 1S1588 diodes"
      ],
      sum: "Single-side King of Tone V4 featuring external Boost/OD/Dist toggle and identical JRC4580D + MA856 clipping DNA.",
      cmp: {
        with: "bb-kot",
        label: "vs. King of Tone",
        note: "One half of the KoT V4 with the internal DIP modes moved to an external 3-way toggle."
      }
    },
    "bb-dot": {
      a: "bb-soft-clip",
      pwr: "9V–18V DC center-neg, ~6 mA (est.)",
      gnd: "neg",
      parts: [
        "MXR-built mini Prince of Tone",
        "External Boost / OD / Dist toggle",
        "Matched high-headroom silicon clipping diodes (SMD)"
      ],
      sum: "Mini MXR/Analog Man collaboration shrinking one Prince of Tone / KoT side with external Boost/OD/Dist switch.",
      cmp: {
        with: "bb-pot",
        label: "vs. Prince of Tone",
        note: "Official MXR mini collaboration mirroring the Prince of Tone circuit in mass production."
      }
    },
    "bb-brothers": {
      a: "bb-soft-clip",
      pwr: "9V DC center-neg, ~200 mA (official Chase Bliss manual)",
      gnd: "neg",
      parts: [
        "Dual analog KoT-derived overdrive channels",
        "Rangemaster-style treble booster mode",
        "Digital microcontroller for presets/MIDI/ramping (~200 mA)"
      ],
      sum: "2025 Chase Bliss × Analog Man collaboration pairing an analog King of Tone-derived dual path (plus Beano-style boost) with digital preset/MIDI control (~200 mA).",
      seal: 1,
      sealNote:
        "Analog KoT-derived dual-channel audio path is public; microcontroller preset/MIDI/DIP automation firmware is proprietary.",
      sd: {
        in: {
          label: "Analog Path +\nDigital Ctrl",
          plain:
            "Pure analog dual-engine overdrive path inspired by the King of Tone (plus Beano treble boost), controlled digitally for presets, MIDI, and ramping.",
          parts: ["Analog dual-gain path", "Digital preset/MIDI MCU", "200 mA draw"]
        }
      },
      cmp: {
        with: "bb-kot",
        label: "vs. King of Tone",
        note: "Digitally controlled Chase Bliss analog collaboration adding presets, MIDI, parallel/series routing, and treble boost (~200 mA)."
      }
    },
    "bb-mg": {
      a: "bb-soft-clip",
      pwr: "9V DC center-neg, <100 mA (~15–20 mA typical)",
      gnd: "neg",
      parts: [
        "IC: LM833 / NE5532 dual op-amp",
        "Si soft-clipping diodes",
        "Discrete JFET output boost stage",
        "V4 Gain toggle + Hi-Cut"
      ],
      sum: "Modified Bluesbreaker adding a discrete JFET output recovery/boost stage, Hi-Cut switch, and soft-touch relay bypass.",
      sd: {
        out: {
          label: "JFET Output\nBoost",
          plain:
            "Adds a discrete JFET output stage to solve the original BB-1's low volume ceiling, plus selectable Gain toggle and Hi-Cut.",
          parts: ["LM833/NE5532", "JFET boost stage", "Relay bypass"]
        }
      },
      cmp: {
        with: "bb-original",
        label: "vs. BB-1",
        note: "Retains the transparent BB core while adding a JFET output stage for far more volume and headroom."
      }
    },
    "bb-pantheon": {
      a: "bb-soft-clip",
      pwr: "9V DC (~17.3 mA) or 18V DC (~18.8 mA), center-neg",
      gnd: "neg",
      parts: [
        "Dual op-amp (NE5532/JRC class)",
        "Active Baxandall Bass & Treble EQ + Presence",
        "3-way Gain & 3-way Voicing (Si/LED clipping) switches"
      ],
      sum: "Wampler's expanded Bluesbreaker adding active Baxandall Bass/Treble EQ, Presence, and selectable Si/LED clipping modes (17.3 mA @ 9V / 18.8 mA @ 18V).",
      sd: {
        tone: {
          label: "Active EQ +\nVoice/Gain",
          plain:
            "Replaces the simple BB passive tone knob with active Baxandall Bass/Treble EQ, Presence, and switchable silicon/LED clipping voicings.",
          parts: ["Baxandall EQ", "Si/LED voicing switch", "17.3 mA @ 9V"]
        }
      },
      cmp: {
        with: "bb-original",
        label: "vs. BB-1",
        note: "Expands the BB architecture with active Baxandall EQ and selectable gain/clipping modes."
      }
    },
    "bb-1962": {
      a: "bb-soft-clip",
      pwr: "9V DC center-neg, ~10 mA",
      gnd: "neg",
      parts: ["Bluesbreaker core + Keeley Katana JFET boost stage", "Low-noise dual op-amp", "Si soft-clipping diodes"],
      sum: "Keeley's punchier Bluesbreaker-based amp-in-a-box integrating Katana-style JFET boost headroom (~10 mA).",
      cmp: {
        with: "bb-original",
        label: "vs. BB-1",
        note: "Wraps a Bluesbreaker-derived overdrive core with Keeley's Katana JFET boost staging."
      }
    },
    "bb-1962x": {
      a: "bb-soft-clip",
      pwr: "9V DC center-neg, ~10 mA",
      gnd: "neg",
      parts: ["BB + Katana JFET core", "2-mode clipping switch (Silicon / MOSFET)"],
      sum: "Limited two-mode Keeley 1962 adding a MOSFET clipping option alongside the stock silicon mode (~10 mA).",
      sd: {
        clip: {
          plain: "Adds a toggle switching between classic silicon clipping and smoother MOSFET clipping diodes.",
          parts: ["Si / MOSFET toggle"]
        }
      },
      cmp: {
        with: "bb-1962",
        label: "vs. Keeley 1962",
        note: "Limited edition adding selectable MOSFET clipping mode to the 1962 circuit."
      }
    },
    "bb-snouse": {
      a: "bb-soft-clip",
      pwr: "9V–18V DC center-neg, ~10–14 mA",
      gnd: "neg",
      parts: [
        "IC1: TL082CP / NE5532-class dual op-amp",
        "Vintage V1-spec silicon clipping diodes",
        "Upgraded hand-wired true bypass"
      ],
      sum: "Boutique V1 Bluesbreaker trace upgraded with true bypass and lower-noise op-amp/component tolerances (~10–14 mA).",
      cmp: {
        with: "bb-original",
        label: "vs. BB-1",
        note: "Component-accurate V1 Bluesbreaker clone upgraded with proper true bypass and modern headroom."
      }
    },
    "oct-octavia": {
      a: "oct-rectifier",
      pwr: "9V battery (vintage), ~1–3 mA",
      gnd: "pos",
      parts: [
        "Center-tapped audio phase-splitting transformer",
        "Matched Ge rectifier diodes (full-wave |x|)",
        "Discrete fuzz preamp"
      ],
      sum: "Original 1967 Roger Mayer transformer-coupled full-wave diode rectifier creating the iconic bell-like upper-octave fuzz.",
      cmp: {
        with: "oct-tycobrahe",
        label: "vs. Tycobrahe",
        note: "Roger Mayer's 1967 original using a center-tapped transformer + diode pair to double fundamental frequency."
      }
    },
    "oct-tycobrahe": {
      a: "oct-rectifier",
      pwr: "9V battery, ~1–3 mA",
      gnd: "neg",
      parts: [
        "Center-tapped audio transformer",
        "2× matched silicon/germanium rectifier diodes",
        "High-gain transistor preamp"
      ],
      sum: "Famous unofficial 1970s US reproduction of the transformer + full-wave diode rectifier octave fuzz.",
      cmp: {
        with: "oct-octavia",
        label: "vs. Roger Mayer orig",
        note: "Classic early-70s US unofficial copy popularizing the transformer-coupled Octavia sound."
      }
    },
    "oct-of2": {
      a: "oct-rectifier",
      pwr: "9V DC center-neg (or 9V battery), ~5 mA (est.)",
      gnd: "neg",
      parts: ["Custom transformer-coupled rectifier", "Exact Tycobrahe core + switchable Octave defeat"],
      sum: "Fulltone's exact Tycobrahe transformer-rectifier copy adding a switchable pure-fuzz (no-octave) mode.",
      cmp: {
        with: "oct-tycobrahe",
        label: "vs. Tycobrahe",
        note: "Faithful Tycobrahe recreation adding a toggle to disable the octave rectifier for pure silicon fuzz."
      }
    },
    "oct-rocket": {
      a: "oct-rectifier",
      pwr: "9V DC / battery, ~3–5 mA (est.)",
      gnd: "neg",
      parts: [
        "Updated all-transistor/transformerless Roger Mayer phase splitter",
        "Diode full-wave rectifier",
        "Rocket housing"
      ],
      sum: "Roger Mayer's own ongoing production refining the 1967 Octavia inside the cast Rocket chassis.",
      cmp: {
        with: "oct-octavia",
        label: "vs. 1967 Original",
        note: "Roger Mayer's modern production replacing the bulky vintage transformer with refined solid-state circuitry."
      }
    },
    "oct-octavix": {
      a: "oct-rectifier",
      pwr: "9V DC center-neg (internal 9V / 24V rail switch!), ~5–15 mA (est.)",
      gnd: "neg",
      parts: [
        "Classic 1960s-style octave-up rectifier fuzz",
        "Internal 9V / 24V rail selector (sag vs. tight headroom)"
      ],
      sum: "EHX Nano 1960s octave-fuzz recreation featuring a switchable 9V/24V rail for vintage sag vs. crisp modern tracking.",
      sd: {
        pre: {
          plain:
            "Adds a top-panel 9V/24V switch: 9V gives saggy vintage fuzz; 24V increases headroom and tightens upper-octave tracking.",
          parts: ["9V / 24V rail boost"]
        }
      },
      cmp: {
        with: "oct-octavia",
        label: "vs. 1967 Octavia",
        note: "Nano recreation adding selectable 9V vs. 24V internal rail voltage."
      }
    },
    "oct-mxr": {
      a: "oct-rectifier",
      pwr: "9V DC center-neg (or 9V battery), 5 mA (official Dunlop spec)",
      gnd: "neg",
      parts: ["Silicon octave-fuzz circuit", "Official current draw: 5 mA"],
      sum: "Dunlop/MXR standard-line silicon Octavio fuzz with true hardwire bypass and verified 5 mA draw.",
      cmp: {
        with: "ffm6",
        label: "vs. FFM6 Band of Gypsys",
        note: "Includes the upper-octave rectifier stage that the FFM6 omits; official Dunlop draw is 5 mA."
      }
    },
    "oct-honey": {
      a: "oct-rectifier",
      pwr: "9V battery, ~2–4 mA",
      gnd: "neg",
      parts: [
        "Shin-ei FY-6 derived 6-transistor transformerless circuit",
        "Differential transistor phase splitter + diode bridge"
      ],
      sum: "Late-60s Japanese transformerless octave fuzz built around a transistor differential phase splitter and rectifier diodes.",
      cmp: {
        with: "oct-octavia",
        label: "vs. Octavia",
        note: "Parallel Japanese design dropping the audio transformer in favor of an active transistor phase splitter."
      }
    },
    "oct-superfuzz": {
      a: "oct-rectifier",
      pwr: "9V battery, ~2–4 mA",
      gnd: "neg",
      parts: [
        "6× Si transistors (Shin-ei FY-6)",
        "Transformerless differential phase splitter + diode rectifier",
        "Switchable scooped 'Expander' mid-cut"
      ],
      sum: "Shin-ei FY-6 standalone circuit: 6 transistors implementing transformerless phase splitting, diode rectification, and scooped Expander voicing.",
      sd: {
        split: {
          label: "Transistor\nPhase Split",
          plain:
            "Uses a pair of transistors (no bulky transformer!) to create opposite-phase signals feeding the full-wave diode rectifier.",
          parts: ["6× NPN Si transistors", "Mid-scoop Tone switch"]
        }
      },
      cmp: {
        with: "oct-octavia",
        label: "vs. Octavia",
        note: "Iconic transformerless 6-transistor Japanese octave fuzz with aggressive scooped Expander EQ."
      }
    },
    "oct-foxx": {
      a: "oct-rectifier",
      pwr: "9V battery, ~2–4 mA",
      gnd: "neg",
      parts: ["All-transistor Si fuzz (2N3565-class)", "Diode full-wave rectifier", "Dedicated Octave On/Off switch"],
      sum: "Steve Ridinger's 1971 transformerless all-transistor octave fuzz with switchable diode octave-doubler.",
      cmp: {
        with: "oct-superfuzz",
        label: "vs. Super-Fuzz",
        note: "1971 LA transformerless octave fuzz featuring a dedicated Octave switch and wide-sweeping fuzz/tone controls."
      }
    },
    "oct-3699": {
      a: "oct-rectifier",
      pwr: "9V DC center-neg (or 9V battery), ~5–10 mA (est.)",
      gnd: "neg",
      parts: [
        "Designer Steve Ridinger's updated Foxx Tone Machine circuit",
        "Foot-switchable Octave + Mid-Boost toggle"
      ],
      sum: "Steve Ridinger's 2020 revival of the Foxx Tone Machine with footswitchable octave rectifier and mid-boost.",
      cmp: {
        with: "oct-foxx",
        label: "vs. Foxx Tone Machine",
        note: "Modern revival by the original designer adding a footswitchable octave and mid-boost option."
      }
    },
    "oct-blender": {
      a: "oct-rectifier",
      pwr: "9V battery, ~2–5 mA",
      gnd: "neg",
      parts: ["Cross-coupled transistor octave-fuzz", "Full-wave rectifier", "Blend (clean/wet) + Tone Boost switch"],
      sum: "Aggressive 1968–77 transistor octave fuzz famed for metallic tracking, Blend control, and Tone Boost switch.",
      cmp: {
        with: "oct-foxx",
        label: "vs. Foxx Tone Machine",
        note: "Wilder metallic octave fuzz adding a clean/fuzz Blend knob and extreme Tone Boost."
      }
    },
    "oct-shields": {
      a: "oct-rectifier",
      pwr: "9V DC center-neg (or 9V battery), mA not confirmed",
      gnd: "neg",
      parts: ["Traced from Kevin Shields' vintage Blender", "Dual fuzz/sub-octave/sag controls + Sag footswitch"],
      sum: "2023 collaboration traced from Kevin Shields' vintage Fender Blender, adding sag dynamics and expanded octave blending.",
      sd: {
        pre: {
          plain:
            "Adds power-starve 'Sag' footswitch and sub-octave voicing alongside the classic traced Blender octave-up rectifier.",
          parts: ["Sag control", "Dual octave channels"]
        }
      },
      cmp: {
        with: "oct-blender",
        label: "vs. Vintage Blender",
        note: "Direct trace of a vintage Fender Blender expanded with voltage-sag dynamics and extra octave mixing."
      }
    },
    "oct-scrambler": {
      a: "oct-rectifier",
      pwr: "9V DC / battery, mA not confirmed",
      gnd: "neg",
      parts: [
        "Transistor phase-splitter + dynamic diode rectifier",
        "Pick-sensitive ring-mod-like upper-octave overtones",
        "Blend + Texture controls"
      ],
      sum: "Reissue of the quirky 1969 Ampeg Scrambler using transistor phase-splitting and dynamic diode balance for ring-mod-style octave texture.",
      cmp: {
        with: "oct-octavia",
        label: "vs. Octavia",
        note: "Unique 1969 Ampeg topology yielding aggressive ring-modulator-like upper harmonics responsive to pick attack."
      }
    },
    "ch-ce1": {
      a: "bbd-chorus",
      pwr: "AC mains (~3W internal PSU)",
      gnd: "ac",
      parts: ["Panasonic MN3002 BBD chip", "Dual-mode Chorus / Vibrato LFO", "Iconic analog preamp stage"],
      sum: "1976 origin of stompbox chorus (from Roland JC-120): AC-powered MN3002 BBD with Chorus/Vibrato modes and prized analog preamp.",
      cmp: {
        with: "ch-ce2",
        label: "vs. Boss CE-2",
        note: "AC-powered stereo granddaddy using the early MN3002 BBD plus Vibrato mode and warm input preamp."
      }
    },
    "ch-ce2": {
      a: "bbd-chorus",
      pwr: "12V DC unregulated Boss ACA (or 9V battery), ~8–9 mA",
      gnd: "neg",
      parts: ["Panasonic MN3007 (1024-stage BBD)", "MN3101 clock driver", "Classic mono lush doubling"],
      sum: "Canonical compact analog chorus pairing Panasonic MN3007 BBD + MN3101 clock (~8–9 mA, vintage ACA power).",
      cmp: {
        with: "ch-ce1",
        label: "vs. Boss CE-1",
        note: "Compacted the CE-1 into a battery-powered mono Boss stompbox built around the MN3007 + MN3101 pair (~8–9 mA ACA)."
      }
    },
    "ch-ce3": {
      a: "bbd-chorus",
      pwr: "12V DC unregulated Boss ACA (or 9V battery), ~13 mA",
      gnd: "neg",
      parts: ["Panasonic MN3207 (low-voltage BBD)", "MN3102 clock driver", "Stereo Output Mode I / II"],
      sum: "1982 stereo follow-up switching to MN3207 BBD + MN3102 clock with dual stereo modes (~13 mA ACA).",
      cmp: {
        with: "ch-ce2",
        label: "vs. Boss CE-2",
        note: "Added stereo outputs and moved to the lower-voltage MN3207/MN3102 chip pair (~13 mA ACA)."
      }
    },
    "ch-ce5": {
      a: "bbd-chorus",
      pwr: "9V DC center-neg (PSA), ~20 mA",
      gnd: "neg",
      parts: [
        "Pre-Oct 2001: Analog BBD circuit",
        "Post-Oct 2001: Digital DSP (quiet silent revision!)",
        "High & Low cut filter knobs"
      ],
      sum: "Added High/Low EQ filters; famously built analog BBD (1991–Oct 2001) before quietly transitioning to digital DSP (2001+).",
      sd: {
        bbd: {
          label: "BBD (<2001) /\nDSP (>2001)",
          plain:
            "Watershed revision! Units built 1991–Oct 2001 are analog BBD; units built from Oct 2001 onward quietly transitioned to digital DSP while keeping identical controls.",
          parts: ["Pre-2001: Analog BBD", "Post-2001: Digital DSP", "High/Low filters"]
        }
      },
      cmp: {
        with: "ch-ce3",
        label: "vs. Boss CE-3",
        note: "Added High/Low filter EQ knobs; transitioned silently from analog BBD to digital DSP in October 2001 (~20 mA PSA)."
      }
    },
    "ch-ch1": {
      a: "bbd-chorus",
      pwr: "9V DC center-neg (PSA), ~15 mA",
      gnd: "neg",
      parts: [
        "Pre-Oct 2001: MN3007 BBD + MN3101 clock + M5218L",
        "Post-Oct 2001: Digital DSP",
        "Crisp bright EQ voicing"
      ],
      sum: "Brighter stereo Super Chorus: early analog MN3007 + MN3101 units transitioned silently to digital DSP around October 2001 (~15 mA).",
      sd: {
        bbd: {
          label: "BBD (<2001) /\nDSP (>2001)",
          plain:
            "Like the CE-5, early CH-1 units used analog MN3007/MN3101 BBD chips; post-October 2001 production switched silently to digital DSP.",
          parts: ["Early: MN3007 + MN3101", "2001+: Digital DSP"]
        }
      },
      cmp: {
        with: "ch-ce5",
        label: "vs. Boss CE-5",
        note: "Brighter, crisper stereo chorus with single EQ knob; also crossed from analog MN3007 to digital DSP in Oct 2001 (~15 mA)."
      }
    },
    "ch-ce2w": {
      a: "bbd-chorus",
      pwr: "9V DC center-neg (PSA), 25 mA (official Boss spec)",
      gnd: "neg",
      parts: [
        "All-analog modern BBD delay line",
        "Selectable CE-2, CE-1 Chorus, and CE-1 Vibrato modes",
        "Stereo outputs"
      ],
      sum: "2016 all-analog Waza Craft revival uniting CE-2 and CE-1 Chorus/Vibrato circuits with stereo output (25 mA PSA).",
      cmp: {
        with: "ch-ce2",
        label: "vs. Vintage CE-2",
        note: "Waza Craft all-analog revival combining CE-2 and CE-1 Chorus/Vibrato modes on 9V PSA power (25 mA)."
      }
    },
    "ch-dc2": {
      a: "bbd-chorus",
      pwr: "9V DC center-neg (PSA), 30 mA (official Boss spec)",
      gnd: "neg",
      parts: [
        "Dual-BBD stereo spatial modulation architecture",
        "4 fixed preset buttons (no LFO sweep wobble!)",
        "30 mA PSA"
      ],
      sum: "Iconic 1985 4-button Dimension C using dual-BBD stereo phase widening instead of traditional single-channel chorus wobble (30 mA PSA).",
      sd: {
        lfo: {
          plain:
            "Dual inverted/offset BBD modulation paths cancel traditional pitch wobble to create wide, motionless 3D stereo shimmer.",
          parts: ["Dual BBD paths", "4× preset switches", "30 mA PSA"]
        }
      },
      cmp: {
        with: "ch-ce2",
        label: "vs. Boss CE-2",
        note: "Dual-BBD stereo engine using 4 preset buttons to deliver wobble-free dimensional widening (30 mA PSA)."
      }
    },
    "ch-smallclone": {
      a: "bbd-chorus",
      pwr: "9V DC (3.5mm +tip on classic) / battery, ~12 mA",
      gnd: "neg",
      parts: [
        "Panasonic MN3007 (1024-stage BBD)",
        "CD4047 CMOS clock driver (unique vs. MN3101!)",
        "2-position Depth toggle"
      ],
      sum: "Classic 1979 EHX analog chorus driving an MN3007 BBD with a CD4047 CMOS clock (~12 mA).",
      sd: {
        lfo: {
          plain: "Uses a CD4047 CMOS multivibrator chip (rather than Panasonic's MN3101) to clock the MN3007 BBD.",
          parts: ["MN3007 BBD", "CD4047 clock", "Depth switch"]
        }
      },
      cmp: {
        with: "ch-ce2",
        label: "vs. Boss CE-2",
        note: "1979 US rival pairing the same MN3007 BBD with a CD4047 clock and fixed 2-way Depth switch (~12 mA)."
      }
    },
    "ch-analogman": {
      a: "bbd-chorus",
      pwr: "9V DC center-neg, ~7–10 mA",
      gnd: "neg",
      parts: ["Small Clone-based BBD core (MN3007/equivalent)", "External Depth knob + optional Mix/Stereo mods"],
      sum: "Boutique Small Clone-derived analog chorus adding variable Depth, true bypass, and lower noise (~7 mA mono / ~10 mA stereo).",
      cmp: {
        with: "ch-smallclone",
        label: "vs. Small Clone",
        note: "Refines the Small Clone BBD architecture with true bypass, lower noise, and continuous Depth knob (~7 mA mono)."
      }
    },
    "ch-cs505": {
      a: "bbd-chorus",
      pwr: "18V DC (2× 9V batteries or AC-118 adapter), ~15–20 mA",
      gnd: "neg",
      parts: ["MN3007 BBD + MN3101 clock (classic 18V Maxon build)", "High-headroom 18V rails"],
      sum: "1979 Maxon-built rival running an MN3007 BBD chorus on 18V DC for crisp, high-headroom modulation.",
      cmp: {
        with: "ch-ce2",
        label: "vs. Boss CE-2",
        note: "Runs on 18V DC for massive clean headroom compared to Boss's 9V/12V compact chorus."
      }
    },
    "ch-cs9": {
      a: "bbd-chorus",
      pwr: "9V DC center-neg, ~11 mA",
      gnd: "neg",
      parts: ["Low-voltage MN3207 BBD + MN3102 clock", "Stereo Dry/Wet outputs"],
      sum: "1982 Ibanez 9-series stereo chorus built around MN3207 + MN3102 on standard 9V DC (~11 mA).",
      cmp: {
        with: "ch-cs505",
        label: "vs. CS-505",
        note: "9-series successor stepping down from 18V to standard 9V DC using the MN3207 BBD (~11 mA)."
      }
    },
    "ch-tc10": {
      a: "bbd-chorus",
      pwr: "9V DC center-neg, ~20 mA",
      gnd: "neg",
      parts: [
        "Dual CS9-derived BBD chorus engines (two MN3207 lines!)",
        "Twin independent modulation depth/speed sweeps"
      ],
      sum: "1986 Twin Cam Chorus packing two independent CS9-derived analog BBD circuits (~20 mA).",
      cmp: {
        with: "ch-cs9",
        label: "vs. CS9",
        note: "Literally stacks two CS9-style analog chorus circuits in one chassis for ultra-thick detuned sweep (~20 mA)."
      }
    },
    "ch-sch1": {
      a: "bbd-chorus",
      pwr: "9V DC center-neg, ~12–16 mA",
      gnd: "neg",
      parts: ["CE-2-inspired MN3207/BBD circuit", "Added Tone control + Stereo/Direct switch"],
      sum: "Mid-80s cult classic expanding the CE-2-style analog BBD chorus with Tone control and Leslie-fast rates (~12–16 mA).",
      cmp: {
        with: "ch-ce2",
        label: "vs. Boss CE-2",
        note: "Japanese budget legend offering wider speed range (up to faux-Leslie), Tone knob, and stereo outputs."
      }
    },
    "ch-fx65": {
      a: "bbd-chorus",
      pwr: "9V DC (3.5mm +tip), ~7–10 mA",
      gnd: "neg",
      parts: ["Analog BBD delay line (MN3007/MN3207-class)", "Added Delay Time knob + stereo outs"],
      sum: "Utah-built analog stereo BBD chorus adding a variable Delay Time knob for wide textural range (~7–10 mA).",
      cmp: {
        with: "ch-ce2",
        label: "vs. Boss CE-2",
        note: "Adds a Delay Time knob to sweep from crisp flanger-tight doubling to deep lush chorus (~7–10 mA)."
      }
    },
    "ch-scf": {
      a: "bbd-chorus",
      pwr: "AC mains (DIRECT INTERNAL LINEAR PSU — Caution when servicing!)",
      gnd: "ac",
      parts: [
        "Analog BBD (MN3007/SAD1024/TDA1022 era variants)",
        "NE570 compandor + LM339/CD4011 clock logic",
        "Direct AC mains transformer PSU"
      ],
      sum: "1976 Danish studio benchmark using NE570 companding, analog BBD modulation (Chorus/Pitch Mod/Flanger), and internal AC-mains power.",
      cmp: {
        with: "ch-ce1",
        label: "vs. Boss CE-1",
        note: "1976 Danish studio-quiet rival featuring NE570 companding and internal AC-mains regulated ±15V-class rails."
      }
    },
    "ch-scfgold": {
      a: "bbd-chorus",
      pwr: "9V DC center-neg, 150 mA (official TC spec)",
      gnd: "neg",
      parts: ["All-analog BBD circuit", "Modern regulated internal power supply replacing AC cord (150 mA @ 9V DC)"],
      sum: "2021 reissue preserving the all-analog BBD Chorus/Flanger/Pitch Mod circuit while converting AC mains to 9V DC (150 mA).",
      cmp: {
        with: "ch-scf",
        label: "vs. 1976 SCF",
        note: "Replaces the hardwired AC mains cord with a standard 9V DC 150 mA regulated supply powering the analog BBD circuit."
      }
    },
    "ph-ps1": {
      a: "phaser-allpass",
      pwr: "AC mains (dual ±15V DC internal PSU)",
      gnd: "ac",
      parts: [
        "6-stage cascaded all-pass filter (Tom Oberheim design)",
        "6× closely matched 2N4303 JFETs (NO optocouplers!)",
        "MC1458C op-amps + Leslie-style speed ramping"
      ],
      sum: "Tom Oberheim's early-70s 6-stage JFET phaser (6× matched 2N4303s, MC1458C op-amps, ±15V mains supply) with ramping speeds.",
      cmp: {
        with: "ph-p90script",
        label: "vs. MXR Phase 90",
        note: "Grandfather 6-stage ±15V AC-powered phaser with 3-notch sweep and Leslie acceleration ramping."
      }
    },
    "ph-minip": {
      a: "phaser-allpass",
      pwr: "9V battery / internal PSU (per version), mA not confirmed",
      gnd: "neg",
      parts: ["Compact PS-1A-derived JFET all-pass phase shifter", "Matched JFET array + ramping speed control"],
      sum: "1974 compact stompbox adaptation of the Maestro PS-1A JFET all-pass phase shifter.",
      cmp: {
        with: "ph-ps1",
        label: "vs. Maestro PS-1",
        note: "1974 pedal-sized condensation of the bulky PS-1A tabletop/floor phaser."
      }
    },
    "ph-p90script": {
      a: "phaser-allpass",
      pwr: "9V battery (no DC jack/LED), ~2–3 mA",
      gnd: "neg",
      parts: [
        "4-stage all-pass filter (2 notches)",
        "4× matched 2N5952 N-ch JFETs",
        "6× single op-amps (UA741-class)",
        "NO R28 feedback resistor!"
      ],
      sum: "1974 iconic 4-stage JFET phaser: 4× matched 2N5952s, no global feedback (no R28), battery-only (~2–3 mA).",
      cmp: {
        with: "ph-p90block",
        label: "vs. Block Logo",
        note: "Lacks the Block Logo's R28 feedback resistor, giving a smoother, subtler, less mid-forward sweep."
      },
      s: [
        {
          n: "Guitar World",
          u: "https://www.guitarworld.com/gear/eddie-van-halen-how-he-created-his-signature-sound-using-mxrs-phase-90-and-flanger-pedals"
        }
      ]
    },
    "ph-p90block": {
      a: "phaser-allpass",
      pwr: "9V battery (or early DC), ~3–5 mA",
      gnd: "neg",
      parts: [
        "4-stage all-pass filter",
        "4× matched 2N5952 JFETs",
        "ADDED R28 feedback resistor (sharper resonant sweep!)"
      ],
      sum: "1977+ block-logo redesign adding feedback resistor R28 for deeper, more pronounced resonant phasing.",
      sd: {
        fb: {
          label: "Added R28\nFeedback",
          plain:
            "MXR added feedback resistor R28 around the 4-stage all-pass chain, sharpening the phase notches into a more pronounced, mid-boosted swoosh.",
          parts: ["R28 feedback resistor", "4× 2N5952 JFETs"]
        }
      },
      cmp: {
        with: "ph-p90script",
        label: "vs. Script Logo",
        note: "Added the famous R28 feedback resistor for a stronger, grittier, more vocal sweep (~3–5 mA)."
      }
    },
    "ph-p90": {
      a: "phaser-allpass",
      pwr: "9V DC center-neg (or 9V battery), ~5 mA",
      gnd: "neg",
      parts: [
        "4-stage all-pass filter",
        "Matched JFET quad (2N5952/modern equiv.)",
        "Includes R28 feedback + LED + 9V DC jack"
      ],
      sum: "Standard modern Dunlop Phase 90 (M101) retaining R28 feedback, status LED, and 9V DC power (~5 mA).",
      cmp: {
        with: "ph-p90block",
        label: "vs. Vintage Block",
        note: "Dunlop's modern M101 continuation keeping the R28 feedback swoosh with LED and DC jack (~5 mA)."
      },
      s: [{ n: "zZounds blog", u: "https://blog.zzounds.com/2017/03/21/guitar-workbench-go-with-the-signal-flow/" }]
    },
    "ph-p90sri": {
      a: "phaser-allpass",
      pwr: "9V DC center-neg (or 9V battery), ~8.2–9 mA",
      gnd: "neg",
      parts: ["4-stage all-pass filter", "Matched JFET quad", "Script voicing (R28 removed) + LED + DC jack"],
      sum: "Custom Shop CSP101SL bringing back the R28-free Script voicing with modern LED and 9V DC (~8.2 mA).",
      cmp: {
        with: "ph-p90script",
        label: "vs. 1974 Script",
        note: "Revives the smooth feedback-less Script sweep with modern LED and 9V DC jack (~8.2 mA)."
      }
    },
    "ph-p45": {
      a: "phaser-allpass",
      pwr: "9V battery, <1 mA",
      gnd: "neg",
      parts: ["2-stage all-pass filter (1 single notch!)", "2× matched 2N5952 JFETs", "No feedback loop"],
      sum: "Minimalist 2-stage JFET phaser (1 single moving notch) drawing under 1 mA.",
      sd: {
        apf: {
          label: "2-Stage\nAll-Pass",
          plain:
            "Uses half the stages of a Phase 90 (just 2 matched JFETs = 1 subtle notch), creating a gentle, Uni-Vibe-leaning shimmer.",
          parts: ["2× 2N5952 JFETs", "<1 mA draw"]
        }
      },
      cmp: {
        with: "ph-p90script",
        label: "vs. Phase 90",
        note: "Half the stages (2 vs. 4 JFETs) for one subtle moving notch rather than two deep notches (<1 mA)."
      }
    },
    "ph-smallstone": {
      a: "phaser-allpass",
      pwr: "9V battery / 3.5mm +tip (modern 2.1mm RI), ~2–5 mA",
      gnd: "neg",
      parts: [
        "4-stage OTA all-pass (CA3094 / EH1048 vintage; LM13700 modern equiv.)",
        "Color switch adds positive feedback resonance"
      ],
      sum: "1974 OTA-driven 4-stage phaser (CA3094/EH1048) famed for liquid sweeps and switchable Color feedback (~2–5 mA).",
      sd: {
        apf: {
          label: "4-Stage OTA\nAll-Pass",
          plain:
            "Replaces JFETs with OTAs (Operational Transconductance Amplifiers: CA3094/EH1048) controlled by LFO current — giving liquid, vocal sweeps.",
          parts: ["CA3094 / EH1048 OTAs", "Color feedback toggle"]
        }
      },
      cmp: {
        with: "ph-p90script",
        label: "vs. Phase 90",
        note: "OTA-powered 4-stage rival (CA3094/EH1048) with switchable Color feedback vs. MXR's JFET stages."
      }
    },
    "ph-badstone": {
      a: "phaser-allpass",
      pwr: "9V battery (modern Nano 9V DC, 18 mA)",
      gnd: "neg",
      parts: ["6-stage OTA all-pass filter (3 notches!)", "Manual Shift control (freezes phase comb!)"],
      sum: "6-stage OTA phaser adding a deeper 3-notch sweep and Manual Shift freeze control (reissue draws 18 mA).",
      cmp: {
        with: "ph-smallstone",
        label: "vs. Small Stone",
        note: "Expands Small Stone's 4 stages to 6 stages (3 notches) and adds Manual Shift static filter freeze."
      }
    },
    "ph-ap7": {
      a: "phaser-allpass",
      pwr: "Battery / AC depending on region, ~10–20 mA (est.)",
      gnd: "neg",
      parts: [
        "6-stage phaser (uPC324/LM2902 + JFETs)",
        "Integrated switchable Fuzz stage ahead of phaser",
        "Dual Slow/Fast Leslie ramping"
      ],
      sum: "1975 Roland Jet Phaser combining a fuzz engine with a dual-speed ramping 6-stage JFET phaser.",
      sd: {
        buf: {
          label: "Built-In Fuzz\n+ Split",
          plain:
            "Places a switchable aggressive fuzz circuit directly in front of the 6-stage phaser with dual Slow/Fast speed ramping.",
          parts: ["uPC324 / LM2902 + JFETs", "Built-in fuzz", "Slow/Fast ramp"]
        }
      },
      cmp: {
        with: "ph-ph1",
        label: "vs. Boss PH-1",
        note: "Pre-Boss Roland floor unit adding built-in fuzz and dual-speed Leslie ramping ahead of 6-stage phasing."
      }
    },
    "ph-ph1": {
      a: "phaser-allpass",
      pwr: "12V DC unregulated Boss ACA (or 9V battery), ~7 mA",
      gnd: "neg",
      parts: [
        "4-stage JFET all-pass (uPC4558/TL022 + matched JFETs)",
        "Classic smooth compact Boss phaser (~7 mA ACA)"
      ],
      sum: "1977 compact 4-stage JFET phaser (uPC4558/TL022 + dual JFET stages) drawing ~7 mA on vintage ACA power.",
      cmp: {
        with: "ph-p90script",
        label: "vs. Phase 90",
        note: "Roland's compact 1977 answer adding Depth control and FET buffered switching (~7 mA ACA)."
      }
    },
    "ph-ph3": {
      a: "digital-dsp",
      pwr: "9V DC center-neg (PSA), ~35–45 mA",
      gnd: "neg",
      parts: [
        "Boss custom DSP engine",
        "4/8/10/12-stage + Rise/Fall/Step barber-pole modes",
        "Expression pedal jack",
        "~35–45 mA"
      ],
      sum: "2000 digital DSP phaser replacing analog JFETs with selectable 4/8/10/12-stage, Rise/Fall, and Step modes (~35–45 mA).",
      seal: 1,
      sealNote:
        "Multi-stage (4/8/10/12), Rise, Fall, and Step phasing algorithms run on proprietary Boss DSP firmware.",
      cmp: {
        with: "ph-ph1",
        label: "vs. Boss PH-1",
        note: "Moves from 4 analog JFET stages to multi-mode digital DSP adding 8/10/12-stage and Step phasing (~35–45 mA)."
      },
      s: [{ n: "BOSS Articles", u: "https://articles.boss.info/pedal-partners-combining-phaser-with-other-effects/" }]
    },
    "ph-mutron": {
      a: "phaser-allpass",
      pwr: "AC mains (dual-rail PSU), ~10–15 mA internal draw (est.)",
      gnd: "ac",
      parts: ["6-stage OPTICAL all-pass (LED/LDR vactrols!)", "Dual-rail op-amps + Feedback control"],
      sum: "Iconic 6-stage optical phaser using LED/LDR vactrol cells on a dual-rail AC-powered supply.",
      sd: {
        apf: {
          label: "6-Stage\nOptical Cell",
          plain:
            "Replaces JFETs and OTAs with 6 optical LED/LDR vactrol cells for uniquely warm, thick, liquid 3-notch phasing.",
          parts: ["6× optical vactrols", "Dual-rail PSU"]
        }
      },
      cmp: {
        with: "ph-ps1",
        label: "vs. Maestro PS-1",
        note: "Uses optical LED/LDR vactrols instead of JFETs to sweep its 6 cascaded all-pass stages."
      }
    },
    "ph-pt909": {
      a: "phaser-allpass",
      pwr: "9V DC center-neg (or 9V battery), ~5–8 mA",
      gnd: "neg",
      parts: ["4-stage analog all-pass phase shifter (OTA/op-amp layout)", "Speed / Depth / Feedback knobs"],
      sum: "1977 Japanese 4-stage analog phaser expanding single-knob Phase 90 ergonomics with Speed, Depth, and Feedback.",
      cmp: {
        with: "ph-p90script",
        label: "vs. Phase 90",
        note: "Adds dedicated Depth and Feedback knobs around a smooth Japanese 4-stage phaser (~5–8 mA)."
      }
    },
    "ph-ph44": {
      a: "phaser-allpass",
      pwr: "9V DC center-neg (or 9V battery), ~10–15 mA (est.)",
      gnd: "neg",
      parts: ["All-analog multi-stage phaser", "Dual-speed Leslie-style slow/fast footswitching + Feedback"],
      sum: "Early-80s dual-speed all-analog phaser delivering Leslie-inspired slow/fast switching.",
      cmp: {
        with: "ph-ps1",
        label: "vs. Maestro PS-1",
        note: "Compact early-80s Japanese nod to dual-speed organ/Leslie ramping inside a pedal."
      }
    },
    "ph-ph7": {
      a: "phaser-allpass",
      pwr: "9V DC center-neg, 27 mA max (official Ibanez manual)",
      gnd: "neg",
      parts: ["Analog op-amp all-pass stages (NOT digital!)", "Switchable 4-stage / 8-stage mode", "27 mA max draw"],
      sum: "1999 Tone-Lok all-analog phaser offering switchable 4-stage or 8-stage sweeps (27 mA max).",
      cmp: {
        with: "ph-pt909",
        label: "vs. PT-909",
        note: "Tone-Lok evolution adding switchable 4-stage vs. 8-stage analog phasing (27 mA max)."
      }
    }
  }
};
if (typeof window !== "undefined") window.PP_CIRCUITS = CIRCUITS;
