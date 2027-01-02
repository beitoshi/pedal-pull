/* Pedal Pull: starting the game.
   Loads the save and draws the first screen, then fetches the games and the Board (js/games.js). */
import { note } from "./core.js";
import { maybeWelcome, renderView } from "./shell.js";

renderView();
window.PP_THEME?.drawn?.();
note("Progress is saved in this browser.");
maybeWelcome();

/* the games come after the first drawing, unless the page was opened straight on one of them. If they can't be fetched
   (a first visit that lost its connection), the next try is when a screen that needs them is opened. */
const NEEDS = ["play", "gigs", "battle", "crate", "mystery", "board"];
const here = () => NEEDS.includes(location.hash.slice(1));
let games = null;
function loadGames() {
  games = games || import("./games.js");
  return games.then(
    () => {
      if (!here()) return; // every other screen draws itself without them
      renderView();
      scrollTo({ top: 0, behavior: "instant" });
    },
    () => {
      games = null;
    }
  );
}
if (here()) loadGames();
else requestAnimationFrame(() => setTimeout(loadGames));
addEventListener("hashchange", () => {
  if (!games && here()) loadGames();
});

/* opening the page straight on a game screen starts at its top: Battle, Board and Gig Night draw after the first
   screen, so the browser would otherwise jump to the element that shares the screen's name */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
addEventListener(
  "load",
  () =>
    requestAnimationFrame(() => {
      if (location.hash && location.hash !== "#collection") scrollTo({ top: 0, behavior: "instant" });
    }),
  { once: true }
);

// test copy only: one tap to a pedal page, as in the game, where a tap always comes before the knob
{
  const go = document.createElement("button");
  go.textContent = "Open the TS9's page";
  go.style.cssText = "position:fixed;inset:0;z-index:9999;border:0;background:#16130f;color:#f2e6cc;font:700 24px system-ui,sans-serif";
  go.onclick = () => (go.remove(), import("./pedal-page.js").then(m => m.openEntry("ts9", null, true)));
  document.body.append(go);
}
