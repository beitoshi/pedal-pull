# Contributing to Pedal Pull

Thanks for helping. This guide covers how to run the game, how to check a change, and the house rules that keep the cards accurate and safe to publish. The README's "How the code is laid out" section says what each file holds.

## The short version

1. Serve the folder with any static web server and play it.
2. Run `npm test` before and after your change.
3. Bump every `?v=` date in `index.html` when you change a file.
4. Open a pull request with what a player sees before and after.

## Running the game

The game is plain HTML, CSS and JavaScript with no framework and no build step. Serve the repo folder with any static web server:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk won't work, because browsers only load the game's modules from a web address.

To look at a screen that takes a while to reach, change the save instead of playing up to it: export it from the settings sheet (the gear in the top bar), edit the file ([docs/save-format.md](docs/save-format.md) says what each field holds) and import it again.

## Checking a change

The checks need Node.js 22.22 or later. They are only for development; the game itself still needs nothing installed.

```
npm install
npm test
```

`npm test` plays scripted sessions in a browser page without a screen, with a fixed clock and fixed dice, and compares every screen and every save with `tests/expected.json`:

- **main:** a new player opens boxes, visits every tab, reads pedal pages, answers the quiz, plays Gig Night, builds a Board and plays a whole Battle of the Bands, and does it again with every pedal owned.
- **returning:** a player comes back with an older save (`tests/oldsave.json`), to prove old saves still load.
- **art:** every pedal drawn in every look.
- **presses:** every pedal in every family tree is pressed, unowned and owned, and has to open its page.
- **snags:** things that once broke, played again: leaving a screen part way, midnight with a game open, odd saves, a card that stayed open after Close, a story that opened with its card cut in half.
- **loans:** a Battle deck with empty places is lent pedals you don't own first, and ones you took out last.
- **resume:** a battle is still there after the game was closed: after a swap, on either side's turn and between rounds.
- **tilt:** the open card follows the phone, and tilt turns itself off when a phone can't keep up.
- **zoom:** quick taps and two fingers on the reveal, the big card and the games are kept from the phone's page zoom, and a zoom that gets through is undone.
- **backup:** Export and Import save: a backup comes back whole, the player is asked first, and a file that isn't one, or was made to do harm, changes nothing.
- **mouse:** a new player at a computer: the welcome is there before the game's code, a click, Space, Enter, a swipe or the Flip card button turns a card, the page holds no words of a face-down card, the figures at the end of a box are right from the start, only an epic or a legendary shakes the desk, and not with reduced motion on, the season's name and case change together even when the page isn't being drawn, and the words in a popup can be read at every moment.
- **cables:** every plug on the Board starts at its jack, for all 195 pedals, in the drawing sizes that narrow, tall and wide phones give.
- **making:** every pedal is made and turned to foil on its page: each movement can be worked out, the shelf is left as it is drawn, and a page closed or changed halfway loses nothing.

It then checks the offline cache (`tests/offline.cjs`): after a first visit, the page and every file it needs have to open with no connection.

It takes about 20 seconds. The same check runs on every pull request.

- If your change shouldn't change what players see (a refactor, comments, a speed-up), every step must still match.
- If it should, run `npm run test:update` and commit the new `tests/expected.json` with your change. Say in the pull request which screens changed and why.
- To see exactly what changed: stash your change, run `npm run test:base`, put your change back and run `npm test`. It then prints the page before and after at each difference.

The sessions are in `tests/scenario.cjs`. If you add a screen or a game, add steps for it there. `tests/setups.cjs` holds the shortcuts they use to own every pedal or let a day pass; the game itself has none.

## Code style

- Vanilla JavaScript modules, CSS and HTML only. No framework, no bundler and no build step, so the repo is the site.
- JavaScript in `js/` is formatted with Prettier using `.prettierrc.json` (`npx prettier --write js`). `.editorconfig` sets the basics for every file.
- The styles in `css/` are seven files, one for each layer, and they load in number order: `1-tokens.css` (colours, type, light and dark), `2-parts.css` (keys, slots, lamps, meters, tape), `3-shell.css` (bars, sheets, Boxes and the cases), `4-cards.css` (cards, the reveal), `5-board.css` (Collection, trees, picks, Pedalboard, Challenges), `6-games.css` (the Play tab) and `7-pedal-page.css` (a pedal's page). Each file is a cascade layer (`@layer`, in the order `1-tokens.css` lists): a rule in a later file wins over any rule in an earlier one, whatever their selectors, so it needs no `!important`. Between two `!important` rules the earlier file wins. Keep every rule inside its file's `@layer` block, because a rule outside one beats them all. Each file is split into sections by screen. To change something, edit its rule where it stands; don't add a second rule further down that overrides it. The one exception is the last section of `7-pedal-page.css`, which centres the words in every small box and button: add a new label to its list, with its height, instead of nudging its padding. Check light and dark mode. Figures (set numbers, counts, scores, clocks) use `--mono`, and words use `--sans` or `--display`. Corners are `--r-key` on whatever you press and on small plates, `--r-tag` on tags, and round only on what is round in life (see `1-tokens.css`). Build new controls from the shared parts in `2-parts.css` (a raised key to press, a lamp for on or done, a slot or groove for a choice or a meter, tape for a count) instead of drawing a new kind of button.
- Each thing done once (`CHALLENGES` in `js/challenges.js`) needs a pin under its id in `js/pins.js`: one bold shape in two or three colours, cut as an outline with the enamel inside it, in a box of 72 by 72. Draw it at 58 pixels wide first, and look at it there bare, half filled, full and ready to claim. If you redraw a pedal so that it names its parent, add it to `TELLS` in `js/challenges.js`, so the quiz keeps its photo dark.
- Picks live in `js/picks.js`, with the same house rules as pedals: every fact sourced in `src`, no makers' names, logos or people's names on the drawings, and `ph` for the photo a drawing follows. Never rename a pick id that has shipped, since saves key `picks` and `carry` by id. Keep each era to 8 picks or fewer, so the Pick case stays one row per era.
- Collection holds up to 195 cards of about a hundred drawn parts each, so only the cards near the screen are in the page (`fillGrid` in `js/collection.js`). Get a card with `gridCard(id)`, not by looking for it in the page, and time a phone's return to Collection and a long scroll after any change to the shelf.
- Comments say what a rule is for and why, in plain words. Name tuning numbers as constants with a comment, like the ones at the top of `js/core.js` and `js/battle.js`.

## Every change: bump the version dates

Each file and link in `index.html` ends in `?v=` and a date, including the import map that lists every file in `js/`. Change that value on all of them (except `sfx/menu.wav`, see Sounds below) whenever you change any file, so phones don't mix new files with old ones they kept. Use the day's date, and add a letter (`2026-12-21b`) for a second change on the same day.

### The offline cache

`sw.js` keeps a copy of the game on players' devices. It needs nothing from you on a normal change, as long as you bump the `?v=` dates above:

- Every file with `?v=` is kept by its full address and never checked again, so a file you change but whose `?v=` you don't bump stays old on phones that have it. A new `?v=` is a new address, so it is fetched fresh, and copies with a `?v=` the new `index.html` no longer uses are deleted.
- `index.html` is always fetched from the network first (the kept copy is used only offline, or after 3 seconds on a slow connection). Files without `?v=` (the other sounds in `sfx/`, `assets/`, the manifest) are served from the copy and refreshed in the background, so they update one launch later.
- A new file in `js/` goes in the import map with a `?v=` like the others. A new file that is only loaded from code, like a sound, is kept the first time it loads.
- Change `CACHE_VERSION` at the top of `sw.js` only when you change the caching rules in that file. That deletes every copy on the next launch. Changing `sw.js` at all makes browsers install the new worker on their next visit.
- To take the cache away from everyone, replace `sw.js` with one that unregisters itself and deletes its caches. One player can turn it off with `?sw=0`.
- On `localhost` the cache stays off unless you open the page once with `?sw=1` (and `?sw=0` to turn it off again), so files you are editing are never served from a copy.

## Adding a pedal

Pedals live in `data.js`. The comment at the top lists every field. The ones you will always set:

| Field | What it holds |
| --- | --- |
| `id` | Permanent id, in lower case with hyphens |
| `f` | Family id, such as `ts` or `bm` |
| `n` / `m` | Product name, and who made it |
| `yr` / `y` | Years as shown, and the first year as a number for sorting (`null` if unknown) |
| `c` | Country |
| `t` | Rarity: 0 Common, 1 Uncommon, 2 Rare, 3 Epic, 4 Legendary |
| `p` / `r` | Parent pedal id and how it relates, or `null` and `""` for a family's root |
| `lore` / `h` / `v` / `tip` / `u` | Reveal line, history, versions (a list, even for one), collector tip, notable users |
| `fl` | Facts the sources didn't confirm |
| `s` | Source ids, defined in `sources` |
| `a` | `s`: the kind of case, a short word shared by pedals of the same outline. Mystery Pedal reads it, so that two look-alike silhouettes are never set against each other |
| `rq` | Optional: what to search for on Reverb, when the name alone isn't enough |

Things to know:

- **An id never changes once it ships.** Players' saves use pedal ids as keys, and Battle of the Bands picks each card's ability from its id. Renaming one removes the pedal from every collection that has it.
- **Rarity is fixed for the season.** Don't change a shipped pedal's `t` within a season.
- **Every fact needs a source.** Write facts in your own words from the sources in `s`. Anything you couldn't confirm goes in `fl`, not in the history.
- **Give it Board notes.** Add an entry for the id in `board-notes.js` (see below).
- **Draw it.** Every pedal has a function under its id in one of four files: `js/draw-drives.js`, `js/draw-fuzzes.js`, `js/draw-echoes.js` or `js/draw-waves.js`. It draws on a sheet from `js/draw-kit.js`, which has the shared parts: cases, paint, knobs, footswitches, lights, jacks and lettering, all in a box of 200 by 200. Work from photos of the real pedal, seen from above, and leave off makers' names, logos and people. Put the input and output where the real ones are, because the Board plugs its cables into them. `k.jack` and `k.sock` draw a socket, and `k.plug` marks one that the drawing doesn't show. The one furthest right counts as the input and the one furthest left as the output, unless they say otherwise with `io`. Letters are outlines, so they look the same in the share picture: after changing any words, run `node scripts/lettering.mjs <folder of fonts>`, which remakes `js/lettering.js`. Then open the pedal's card in light and dark mode, normal, foil and road-worn, and small in Collection.

## Adding a family

A new family touches more than `data.js`. Add its id to each of these:

- `data.js`: the family itself (`id`, `n`, `place`, `c`, `blurb`, `story`, `root`) and its season in `SEASON_OF` at the end of the file.
- `js/battle.js`: its row in `BB_ROW` and its abilities by rarity in `BB_POOL`.
- `js/gig-night.js`: the kind of pedal it counts as for the bands, in `GIG_KIND` (`drive`, `fuzz`, `wah`, `chorus`, `phaser`, `delay` or `reverb`).
- `js/board.js`: its kind (`PB_KIND`), whether it is a dirt pedal (`PB_DIRT`), where it usually sits in a chain (`PB_RANK`), and its general note and source.
- `js/draw-*.js`: a drawing for each of its pedals.
- `js/family-plates.js`: its faceplate (`PLATES`), the colour of the button's side (`PLATE_SIDE`) and its name as lettered on the plate (`NAMES`). Keep the family's `c` in `data.js` close to the plate's colour, so its cards match.
- `README.md`: the family lists and the counts of pedals.

Then run `npm test`, look at every tab, and update `tests/expected.json`.

## House rules

These keep the game accurate and safe to publish. Pull requests that break them can't be merged.

### Card art

- No company names, logos or web addresses on the card art. Product names, knob names and colours are fine.
- No people's names on the art either, including signature models.
- Each drawing roughly matches the real pedal's shape, from photos of it.
- All text on a pedal's face fits inside the face.
- Every pedal is drawn in the game's own illustrated style. No photos.

### Facts and sources

- Every fact on a pedal's page comes from a source listed for it, written in our own words.
- Every Board note in `board-notes.js` cites its sources (`s`: name `n` and link `u`) and says only what those sources say about that exact model. Bypass type (`bp`) goes in only where a source states it, with its source in `bs`.
- Price history stays off (`SHOW_PRICES` in `js/pedal-page.js`) until there is an automated source whose terms allow it. Scraping Reverb is against its terms. Each pedal has a "Search Reverb" button instead.

### Sounds

- Only add sounds whose licence lets anyone publish them, such as CC0.
- Use recorded sounds. The menus, claims, answers, the footswitch and the cable are recordings of real gear, all in `sfx/menu.wav`, and `MENU` in `js/gear.js` says where each one is. Keep them short and quieter than the box and card sounds. When you change that file, change the table with it and raise the number after `sfx/menu.wav?v=` in `index.html`; it stays as it is on every other change, so players don't fetch the file again. Only the muted string is made in code.
- A pedal being made moves in time with its recording: `MAKE` and `FOIL` in `js/make.js` hold the moments of `make` and `foil` in `sfx/menu.wav`, so change them together. Move things there by `transform` and `opacity` only.
- A menu press plays one sound: `SFX.ui()` with a role from `MENU` in `js/gear.js`. Decide whether the press worked before you play it (`no` when it can't be done), and leave it out when a bigger sound answers the press. `tests/menu-sounds.cjs` checks this.
- Credit each one in `sfx/CREDITS.txt` and the README's credits, with where it came from and how it was trimmed.

### Look and feel

- Screens should fit on one phone screen where possible, without scrolling or empty space. When something must scroll, scroll only the list, not the whole page.
- The look is a solid stompbox: glass only on the header, the tab bar and sheets.
- A message at the foot of the screen is a small faceplate: `toast(text, { win, foil, no, off })` in `js/core.js`. Put what was won in `win` ("+25 parts") and leave it out of the text, and pass `no` when something can't be done.
- Every screen must work in light and dark mode.

### No shortcuts for players

The game ships with no tester tools, hidden switches or cheats. A shortcut a check needs goes in `tests/setups.cjs`.

## Changing the save

Players' collections live in their browser. A careless change to the save can wipe them. Read [docs/save-format.md](docs/save-format.md) before you add, rename or remove a saved field.

## Pull requests

- Keep each pull request to one change.
- Describe what a player sees before and after, with screenshots at phone width for anything visual, in light and dark mode.
- Run `npm test`. If `tests/expected.json` changed, say why.
- Bump the `?v=` dates.

By contributing, you agree that your work is released under the project's [MIT License](LICENSE). Sounds and other assets keep the licences listed in their credits.

## Reporting problems

Use the issue templates for bugs, pedal facts and ideas. For security problems, follow [SECURITY.md](SECURITY.md) and don't open a public issue.
