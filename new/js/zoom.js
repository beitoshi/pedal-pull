/* Keeps the phone's own page zoom out of the games. On an iPhone, two quick taps or two fingers zoom the page, and in
   the middle of a reveal that left the card half off the screen with no way back (seen on a real iPhone, 2026-12-24).
   Most of it is CSS (touch-action, css/1-tokens.css): two quick taps never zoom anywhere, and two fingers still do on
   the reading screens, but not in the reveal, the big card view or a game. iPhone Safari ignores touch-action on
   things tilted in 3D, like the card you flip and the tin, so this file stops the zoom there by hand. If a zoom gets
   through all the same, it puts the page back, and if the phone won't have that, it lets two fingers pinch it back. */
import { $ } from "./core.js";

const root = document.documentElement,
  meta = document.querySelector('meta[name="viewport"]'),
  open = meta ? meta.content : "",
  held = open + ", minimum-scale=1, maximum-scale=1, user-scalable=no",
  view = window.visualViewport;
const FULL = ["#revealWrap", "#inspect", "#famDone", "#share", "#bbArena", "#gigArena", "#vanArena", "#cdArena", "#mpArena"];
const DOUBLE_MS = 400; // two taps closer than this are a double tap to the phone

// is a full-screen game or card view up, with no sheet or pedal page over it?
const playing = () => !document.querySelector("dialog[open]") && FULL.some(s => $(s) && !$(s).closest("[hidden]"));
const zoomed = () => !!view && view.scale > 1.01;
const stop = e => {
  if (e.cancelable) e.preventDefault();
};

// the page can't be zoomed while something is played, and can be again after. Holding it also undoes a zoom.
// After the big card view the page is let go a moment later: letting go makes an iPhone lay the whole page out again and
// can drop the tap that is on its way, and a player going through their cards opens the next one straight away.
const LET_GO_MS = 1500;
let backT = 0,
  goT = 0,
  cardUp = false;
function hold() {
  clearTimeout(goT);
  const now = playing(),
    want = now ? held : open;
  if (now) cardUp = !$("#inspect").hidden;
  if (meta && meta.content !== want) {
    if (!now && cardUp && !zoomed()) {
      goT = setTimeout(() => {
        cardUp = false;
        hold();
      }, LET_GO_MS);
      return;
    }
    meta.content = want;
  }
  putBack();
}
new MutationObserver(hold).observe(root, { attributes: true, subtree: true, attributeFilter: ["hidden", "open"] });

// a zoom that got through: let go of the page and hold it again, which makes the phone work its size out afresh
// Each try makes the phone lay the whole page out again, and that can report a new size, which leads back here. So after a
// few tries in a row it leaves the page alone: without a limit a phone that stays zoomed would do nothing else.
const TRIES = 3;
let tries = 0;
function putBack() {
  clearTimeout(backT);
  if (!zoomed() || !playing()) {
    tries = 0;
    root.classList.remove("zoomed");
    return;
  }
  if (tries >= TRIES) {
    if (meta && meta.content !== held) meta.content = held;
    root.classList.add("zoomed");
    return;
  }
  backT = setTimeout(() => {
    if (!zoomed() || !playing()) return;
    tries++;
    if (meta) meta.content = open;
    backT = setTimeout(() => {
      if (meta && playing()) meta.content = held;
      // still zoomed: from now on two fingers work everywhere (html.zoomed in css/1-tokens.css), so it can be pinched back
      backT = setTimeout(() => root.classList.toggle("zoomed", zoomed() && playing()), 400);
    }, 60);
  }, 200);
}
if (view) view.addEventListener("resize", putBack);
// and once more each time the last finger leaves a page that is still zoomed
document.addEventListener("touchend", e => !e.touches.length && zoomed() && putBack(), { passive: true });

// two fingers on iPhone (other phones go by touch-action)
document.addEventListener("gesturestart", e => {
  if (playing() && !zoomed()) e.preventDefault();
});
// the card being flipped and the big card take their taps and swipes from pointer events, so no touch on them is the
// phone's
const byHand = (el, on) => el.addEventListener("touchstart", e => on(e) && !zoomed() && stop(e), { passive: false });
byHand($("#revealWrap"), e => {
  const summary = $("#revealWrap").classList.contains("summary");
  return e.touches.length > 1 || (!summary && !!e.target.closest("#reveal .slot"));
});
byHand($("#inspect .istage"), () => true);
// the tin needs its taps, so only a second quick one is dropped: the first has already opened it
let tinTap = -DOUBLE_MS;
$("#boxbtn").addEventListener(
  "touchend",
  e => {
    const t = performance.now();
    if (t - tinTap < DOUBLE_MS) stop(e);
    tinTap = t;
  },
  { passive: false }
);
hold();
