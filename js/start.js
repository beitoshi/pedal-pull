/* Pedal Pull: starting the game.
   Loads the save and draws the first screen, then sets up Gig Night, Battle of the Bands and the Board, in that
   order. */
import { note } from "./core.js";
import { maybeWelcome, renderView } from "./shell.js";
import { gigUI } from "./gig-night.js";
import { battleUI } from "./battle.js";
import { boardUI } from "./board.js";

renderView();
note("Progress is saved in this browser.");
setTimeout(maybeWelcome, 250);

gigUI();

battleUI();

boardUI();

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
