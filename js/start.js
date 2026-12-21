/* Pedal Pull: starting the game.
   Loads the save and draws the first screen, then sets up Gig Night, Battle of the Bands and the Board, in that
   order. */
import { fresh, S, setState } from "./core.js";
import { connect, maybeWelcome, renderView } from "./shell.js";
import { gigUI } from "./gig-night.js";
import { battleUI } from "./battle.js";
import { boardUI } from "./board.js";

function start(data) {
  if (data && data.v === 1) setState(Object.assign(fresh(), data));
  try {
    window.claude?.hot?.snapshot?.(() => S);
  } catch (e) {}
  renderView();
  Promise.race([connect(), new Promise(r => setTimeout(r, 1500))]).finally(() => setTimeout(maybeWelcome, 250));
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start);
else start(hot && hot.data);

gigUI();

battleUI();

boardUI();
