/* Pedal Pull: a backup of the save, from the settings sheet.
   The collection lives only in this browser, so clearing its data or changing phones would lose it. Export hands the
   player the whole save as a file, or as a code to paste. Import reads either one, says what is in it and what it would
   replace, and changes nothing until the player presses Replace. docs/save-format.md describes the save itself. */
import { $, byId, fresh, KEY, S, setState, toast, today, ymd } from "./core.js";
import { SFX } from "./sound.js";
import { PICKS } from "./picks.js";

const WHEN_KEY = "pedalpull.backup"; // when this device last made a backup, in ms. Not part of the save
const MAX_CHARS = 2e6; // a full collection is about 25,000 characters, so anything near this isn't one of ours

/* ---------- reading a backup ----------
   A backup can come from anyone, so nothing in it is trusted: only fields a save has are kept, each has to be the kind
   of value the game writes there, and no text may hold characters that could be read as part of the page. The game
   saves ids, days and country names, never a pedal's own name, so a name with quotes or an "&" in it is never lost */
const SAFE_KEY = /^[\w:.\- ]{1,80}$/,
  SAFE_TEXT = /^[^<>"&`\\]{0,200}$/;
function clean(v, depth = 0) {
  if (v === null || typeof v === "boolean") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v === "string") return SAFE_TEXT.test(v) ? v : undefined;
  if (typeof v !== "object" || depth > 7) return undefined;
  if (Array.isArray(v)) {
    if (v.length > 2000) return undefined;
    const out = v.map(x => clean(x, depth + 1));
    return out.includes(undefined) ? undefined : out;
  }
  const out = {};
  for (const k of Object.keys(v)) {
    const x = SAFE_KEY.test(k) && k !== "__proto__" ? clean(v[k], depth + 1) : undefined;
    if (x === undefined) return undefined;
    out[k] = x;
  }
  return out;
}
const kind = v => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);
// fields an older or newer save may have that fresh() doesn't list
const EXTRA = { tiltOk: "string", lastCur: "string" };
const count = n => Math.max(0, Math.min(1e9, Math.floor(n) || 0)),
  time = n => Math.max(0, Math.min(1e14, Math.floor(n) || 0));

// the save inside a backup's text (the file's JSON, or the code), or null when it isn't one
export function readBackup(text) {
  text = String(text || "").trim();
  if (!text || text.length > MAX_CHARS) return null;
  let j;
  try {
    j = JSON.parse(text[0] === "{" ? text : new TextDecoder().decode(fromBase64(text)));
  } catch (e) {
    return null;
  }
  if (kind(j) !== "object" || j.v !== 1 || kind(j.owned) !== "object") return null;
  const base = fresh(),
    out = fresh();
  for (const k of Object.keys(base)) {
    // a field that is missing or isn't the kind the game writes there starts from its default, as for an older save
    const v = clean(j[k]);
    if (v === undefined) continue;
    const want = kind(base[k]);
    if (want === "null" ? /^(object|null)$/.test(kind(v)) : kind(v) === want) out[k] = v;
  }
  for (const k of Object.keys(EXTRA)) if (kind(j[k]) === EXTRA[k] && SAFE_KEY.test(j[k])) out[k] = j[k];
  // only pedals and picks this version knows, each with a real count
  const known = (all, ok, make) =>
    Object.fromEntries(
      Object.entries(all)
        .filter(([id, o]) => ok(id) && kind(o) === "object" && o.n >= 1)
        .map(([id, o]) => [
          id,
          { n: count(o.n), ...make(o), at: time(o.at), ...(o.nw ? { nw: o.nw === 2 ? 2 : 1 } : {}) }
        ])
    );
  const isPedal = id => Object.hasOwn(byId, id);
  out.owned = known(out.owned, isPedal, o => ({ foil: !!o.foil }));
  out.picks = known(
    out.picks,
    id => PICKS.some(p => p.id === id),
    () => ({})
  );
  if (Object.keys(j.owned).length && !Object.keys(out.owned).length) return null;
  out.board = out.board.filter(id => out.owned[id]).slice(0, 5);
  out.show = out.show.filter(id => out.owned[id]);
  out.tips = Object.fromEntries(["hold", "cable"].filter(k => out.tips[k]).map(k => [k, 1]));
  if (!isPedal(out.wish)) out.wish = "";
  if (!out.picks[out.carry]) out.carry = "";
  for (const k of ["packs", "parts", "opened", "streak", "quiz", "dry", "pkN"]) out[k] = count(out[k]);
  for (const k of ["savedAt", "pkSeed"]) out[k] = time(out[k]);
  if (![0, 1, 2, 3].includes(out.season)) out.season = 0;
  if (out.dq) out.dq.q = null; // the question on screen is drawn afresh
  return out;
}

/* ---------- making one ---------- */
const json = () => JSON.stringify(S);
function toBase64(text) {
  let bin = "";
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin);
}
const fromBase64 = code => Uint8Array.from(atob(code.replace(/\s+/g, "")), c => c.charCodeAt(0));

function when() {
  let t = 0;
  try {
    t = +localStorage.getItem(WHEN_KEY) || 0;
  } catch (e) {}
  $("#bkWhen").textContent = !t
    ? "Not backed up yet"
    : "Last backed up " +
      (ymd(new Date(t)) === today()
        ? "today"
        : new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }));
}
function done(msg) {
  try {
    localStorage.setItem(WHEN_KEY, Date.now());
  } catch (e) {}
  when();
  toast(msg);
}

// a phone gets its own share sheet (Save to Files, AirDrop, mail): a plain download is easy to lose there, and a
// home-screen app on an iPhone can't show one. Everything else downloads the file
async function saveFile() {
  SFX.ui("press");
  const name = `pedal-pull-save-${today()}.json`,
    file = new File([json()], name, { type: "application/json" });
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      done("Backup saved. Keep it somewhere safe.");
      return;
    } catch (e) {
      if (e.name === "AbortError") return; // they closed the share sheet
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  done(`Saved as ${name}.`);
}
async function copyCode() {
  const code = toBase64(json());
  try {
    await navigator.clipboard.writeText(code);
    SFX.ui("on");
    done("Backup code copied. Paste it somewhere safe, like a note.");
  } catch (e) {
    // no clipboard: show the code, selected, to copy by hand
    SFX.ui("no");
    const t = $("#bkShow");
    t.value = code;
    t.hidden = false;
    t.focus();
    t.select();
    toast("Copy the code below.");
  }
}

/* ---------- putting one back ---------- */
let found = null; // the save waiting for the player's yes
export const page = { reload: () => location.reload() }; // the tests swap this, as they can't load a page again
const sum = s => {
  const n = Object.keys(s.owned).length;
  return `${n} pedal${n === 1 ? "" : "s"} and ${s.parts.toLocaleString("en-US")} parts`;
};
function ask(text) {
  found = readBackup(text);
  SFX.ui(found ? "on" : "no");
  $("#bkAsk").hidden = !found;
  $("#bkBad").hidden = !!found;
  if (!found) {
    $("#bkBad").textContent = "That isn't a Pedal Pull backup. Nothing was changed.";
    return;
  }
  const day = found.savedAt
    ? ` from ${new Date(found.savedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`
    : "";
  $("#bkSum").textContent = `This backup${day} has ${sum(found)}. It replaces what you have now: ${sum(S)}.`;
  $("#bkAsk").scrollIntoView({ block: "nearest" });
}
function clear() {
  found = null;
  $("#bkAsk").hidden = $("#bkBad").hidden = true;
  $("#bkText").value = $("#bkPick").value = "";
}
function replace() {
  if (!found) return;
  SFX.ui("press");
  try {
    localStorage.setItem(KEY, JSON.stringify(found));
  } catch (e) {
    toast("This browser won't keep the save, so nothing was changed.", { no: true });
    return;
  }
  // from here on anything that saves writes the new save, and the page starts again from it, so no screen or game
  // still holds a piece of the old one
  setState(found);
  clear();
  page.reload();
}

$("#bkFile").addEventListener("click", saveFile);
$("#bkCode").addEventListener("click", copyCode);
$("#bkOpen").addEventListener("click", () => {
  SFX.ui("press");
  $("#bkPick").click();
});
$("#bkPick").addEventListener("change", async e => {
  const f = e.target.files[0];
  if (f) ask(f.size > MAX_CHARS ? "" : await f.text().catch(() => ""));
  e.target.value = ""; // so picking the same file again is still a change
});
$("#bkRead").addEventListener("click", () => ask($("#bkText").value));
$("#bkYes").addEventListener("click", replace);
$("#bkNo").addEventListener("click", () => {
  SFX.ui("press");
  clear();
});
// closing the sheet drops a backup that was read but not used
$("#settings").addEventListener("close", clear);
when();
