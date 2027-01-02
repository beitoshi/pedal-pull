/* A tick you feel, for the knob on a pedal page (js/shop-page.js).

   Android can simply be asked. iPhone Safari has no vibration to ask for, but it plays its own small tick for a native
   switch: when a finger drags the switch's thumb over the middle, and when the finger's own tap flips it. So on an
   iPhone an invisible switch lies over the plate. While a finger turns the knob the switch is far wider than the
   screen, and each tick asked for moves its middle to the finger's other side, so the finger's next move crosses it.
   The phone decides how strong the tick is, and starts following a finger about a fifth of a second after it lands.

   The method was learnt from vibration by Ilyasse (github.com/ilyassesalama/vibration, MIT); the code here is our own. */
import { buzz } from "./sound.js";

const IPHONE = "ontouchstart" in window && "switch" in HTMLInputElement.prototype;
const WIDE = 4000, // px, so that no turn reaches an end
  HELD = 250, // ms after the finger lands before the phone surely follows it
  LATE = 120; // ms a tick may come late; after that it is left out
// it is never read aloud and never takes the focus
const SWITCH = '<input type="checkbox" switch tabindex="-1" aria-hidden="true">';
export const cover = IPHONE ? `<span class="pptick" aria-hidden="true">${SWITCH}</span>` : "";

let hold = null; // the finger on the cover
function place() {
  const { sw, x, side } = hold,
    box = sw.parentElement,
    r = box.getBoundingClientRect(),
    zoom = r.width / box.offsetWidth || 1;
  sw.style.cssText = `left:${(x - r.left) / zoom - WIDE * (side ? 0.75 : 0.25)}px;width:${WIDE}px;height:8px;pointer-events:none`;
  void sw.offsetWidth; // the phone reads where the switch is as soon as this touch has been handled
}

/* one tick, now: in a turn it plays with the finger's next move */
export function tick() {
  if (!IPHONE) buzz(8);
  else if (hold) hold.ask = performance.now();
}

/* A tap ticks with its own click. Once the finger has lifted, a label lies on what was tapped; the click lands on it, and
   only then does it get a switch to flip. With a switch in it from the start, the phone would take it for another
   control than the one touched and drop the tap. */
export function tapTick(el) {
  if (!IPHONE) return;
  const l = document.createElement("label");
  l.className = "pptap";
  l.setAttribute("aria-hidden", "true");
  (el.querySelector(".pptick") || el).append(l); // under the names, when it was the knob
  setTimeout(() => l.remove(), 500);
}

export function runTicks(dlg) {
  if (!IPHONE) return;
  dlg.addEventListener(
    "click",
    e => {
      if (e.target.matches(".pptap input")) return e.stopPropagation(); // the switch's own click is nobody's business
      if (!e.target.matches(".pptap")) return;
      const l = e.target;
      l.innerHTML = SWITCH;
      setTimeout(() => l.remove());
    },
    true
  );
  dlg.addEventListener(
    "touchstart",
    e => {
      const sw = e.target;
      if (hold || e.touches.length > 1 || !sw.matches?.(".pptick input")) return;
      const t0 = performance.now(),
        f = e.changedTouches[0];
      hold = { sw, x: f.clientX, side: 0, ask: 0 };
      place();
      const mine = ev => [...ev.changedTouches].find(t => t.identifier === f.identifier);
      const move = ev => {
        const t = mine(ev),
          now = performance.now();
        if (!t) return;
        hold.x = t.clientX;
        if (!hold.ask || now - t0 < HELD) return;
        if (now - hold.ask < LATE) {
          hold.side ^= 1;
          place();
        }
        hold.ask = 0;
      };
      const end = ev => {
        if (!mine(ev)) return;
        hold = null;
        sw.removeEventListener("touchmove", move);
        sw.removeEventListener("touchend", end);
        sw.removeEventListener("touchcancel", end);
        // gone before the phone sees the finger lift, so letting go neither ticks nor flips it. It is back once the phone
        // no longer waits to follow this finger
        sw.style.display = "none";
        void sw.offsetWidth;
        setTimeout(() => (sw.style.cssText = ""), Math.max(0, t0 + HELD + 50 - performance.now()));
      };
      // on the switch itself, so that they still come when the page under it has changed
      sw.addEventListener("touchmove", move, { passive: true });
      sw.addEventListener("touchend", end);
      sw.addEventListener("touchcancel", end);
    },
    { capture: true, passive: false }
  );
}
