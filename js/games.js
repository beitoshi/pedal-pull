/* Pedal Pull: the games and the Board, fetched together once the first screen is up (js/start.js), so opening the app
   waits only for the boxes. Everything here hangs its drawing on window (renderBattle, gigSummary and so on), and the
   rest of the app checks for it before use. The order matters: Gig Night, Crate Dig, Mystery Pedal, Battle, the Board. */
import "../board-notes.js"; // sets window.PP_BOARD, which the Board reads as it loads
import "./circuits.js"; // sets window.PP_CIRCUITS, which the Circuit stop on a pedal page reads
import { GIG_KIND, GIG_KN, gigUI } from "./gig-night.js";
import "./crate.js";
import "./mystery.js";
import { BB_AB, BB_ABS, BB_POW, BB_ROW, BB_ROWS, battleUI } from "./battle.js";
import { boardUI } from "./board.js";

gigUI();
battleUI();
boardUI();

// what a pedal counts as in the games, for the In play strip on its page
window.ppPlay = p => ({
  row: BB_ROWS[BB_ROW[p.f]],
  power: BB_POW[p.t],
  ability: BB_ABS[BB_AB[p.id]],
  gig: GIG_KN[GIG_KIND[p.f]].toLowerCase()
});
