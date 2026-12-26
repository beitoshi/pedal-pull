/* Pedal Pull: the open card follows the phone's tilt. Off until the player turns it on in Settings, and only the big
   card view uses it: the phone is listened to while a card is open and at no other time. The shelf keeps its own slow
   sweep, because moving every foil card on screen with the phone made the game stutter and crash on an iPhone (seen on
   a real iPhone, 2026-12-26). */
import { $, toast } from "./core.js";
import { SFX } from "./sound.js";

const KEY = "pedalpull.tilt", // kept on this phone, apart from the save, like the light and dark choice
  DRIFT = 12000, // ms for the resting place to move most of the way to where the phone is now
  MAX = 32, // degrees from rest; beyond this the resting place comes along
  CALM = matchMedia("(min-width:0px),(prefers-reduced-motion:reduce)");
// the turn from rest in degrees: y is the right edge away from you, x is the top edge toward you. `live` is true once
// the phone has sent a reading for the card that is open now
export const tiltNow = { x: 0, y: 0, live: false };
let on = false,
  open = false,
  rest = null,
  at = 0;
try {
  on = localStorage.getItem(KEY) === "1";
} catch (e) {}
const can = () =>
  matchMedia("(pointer:coarse)").matches && typeof DeviceOrientationEvent !== "undefined" && !CALM.matches;

// the phone's three angles as one rotation (a quaternion), so nothing jumps when it is held upright
function quat(a, b, g) {
  const r = Math.PI / 360,
    [cz, sz] = [Math.cos(a * r), Math.sin(a * r)],
    [cx, sx] = [Math.cos(b * r), Math.sin(b * r)],
    [cy, sy] = [Math.cos(g * r), Math.sin(g * r)];
  return [
    cx * cy * cz - sx * sy * sz,
    sx * cy * cz - cx * sy * sz,
    cx * sy * cz + sx * cy * sz,
    cx * cy * sz + sx * sy * cz
  ];
}
// which way the screen faces, seen from the resting place, as the two turns that take it there
function turn([a, b, c, d], [w, x, y, z]) {
  const rw = a * w + b * x + c * y + d * z,
    rx = a * x - b * w - c * z + d * y,
    ry = a * y + b * z - c * w - d * x,
    rz = a * z - b * y + c * x - d * w,
    n = 1 - 2 * (rx * rx + ry * ry),
    deg = 180 / Math.PI;
  return { x: Math.atan2(2 * (rw * rx - ry * rz), n) * deg, y: Math.atan2(2 * (rx * rz + rw * ry), n) * deg };
}
// a reading only updates the numbers above; the card view draws them once a frame (js/collection.js)
function read(e) {
  if (e.gamma == null || e.beta == null) return;
  const q = quat(e.alpha || 0, e.beta, e.gamma),
    now = performance.now(),
    gap = now - at;
  at = now;
  if (!rest) rest = q;
  const far = turn(rest, q),
    over = Math.max(Math.abs(far.x), Math.abs(far.y)),
    k = Math.max(1 - Math.exp(-gap / DRIFT), over > MAX ? 1 - MAX / over : 0),
    way = rest.reduce((t, v, i) => t + v * q[i], 0) < 0 ? -1 : 1,
    next = rest.map((v, i) => v * way * (1 - k) + q[i] * k),
    len = Math.hypot(...next);
  rest = next.map(v => v / len);
  const to = turn(rest, q);
  tiltNow.x += (to.x - tiltNow.x) * 0.4;
  tiltNow.y += (to.y - tiltNow.y) * 0.4;
  tiltNow.live = true;
}
function deaf() {
  removeEventListener("deviceorientation", read);
  rest = null;
  tiltNow.x = tiltNow.y = 0;
  tiltNow.live = false;
}
function listen() {
  deaf();
  if (!on || !open || document.hidden || !can()) return;
  at = performance.now();
  addEventListener("deviceorientation", read);
}
/* An iPhone asks the player before it shares its tilt, only from a tap, and forgets the answer when the game is closed.
   So a player who turned this on is asked again by the phone at the first card they open. */
let asked = "";
async function ask() {
  if (typeof DeviceOrientationEvent.requestPermission !== "function") return "granted";
  if (!asked)
    try {
      asked = await DeviceOrientationEvent.requestPermission();
    } catch (e) {} // not from a tap: ask again at the next one
  return asked;
}
export function tiltStart() {
  open = true;
  if (on && can()) ask().then(r => r === "granted" && listen());
}
export function tiltStop() {
  open = false;
  deaf();
}
document.addEventListener("visibilitychange", listen);

function row() {
  $("#tiltSet").hidden = !can();
  $("#tiltVal").textContent = on ? "On" : "Off";
}
function set(v) {
  on = v;
  try {
    v ? localStorage.setItem(KEY, "1") : localStorage.removeItem(KEY);
  } catch (e) {}
  row();
}
$("#tiltSet").addEventListener("click", async () => {
  SFX.click();
  if (on) return set(false);
  if ((await ask()) === "granted") {
    set(true);
    toast("On. Open any card and tilt your phone.");
  } else toast("Your phone turned motion access down, so cards keep their slow sway.");
});
CALM.addEventListener("change", row);
row();
