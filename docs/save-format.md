# The save

Pedal Pull keeps each player's progress in their own browser, in `localStorage`. There is no server copy on GitHub Pages, so a save that gets wiped is gone for good. Read this before you add, rename or remove anything that is saved.

## Where it lives

| Key | What it holds | Written by |
| --- | --- | --- |
| `pedalpull.v1` | The whole game save, as JSON (below) | `save()` in `js/core.js` |
| `pedalpull.theme` | `system`, `light` or `dark`, from the Look row in the settings sheet | the theme script in `index.html` |
| `pedalpull.backup` | When this device last exported the save, in milliseconds, for the Export row in the settings sheet | `js/backup.js` |
| `pedalpull.tilt` | `1` when the open card should follow the phone's tilt, otherwise missing | `js/tilt.js` |
| `pedalpull.sales.v1` | A list of sale prices a player typed in, from when price history was on | `js/pedal-page.js` |

## Backups

Export save and Import save, in the settings sheet, are in `js/backup.js`. A backup is the whole save as JSON, in a file named `pedal-pull-save-YYYY-MM-DD.json`, or the same JSON in base64 as a code to paste.

`readBackup()` decides what an import may bring in, since a backup can come from anyone: it has to have `v: 1` and an `owned` object, only the fields `fresh()` lists are kept, each has to be the kind of value the game writes there, text can't hold characters that could be read as part of the page (`< > " & \` \`), and pedals and picks this version doesn't know are dropped. A new field in `fresh()` is carried over without any change there. The player is shown what the backup holds and asked before it replaces anything, and the page then starts again from the new save.

## How it loads and saves

- `js/core.js` reads `pedalpull.v1` once, when the game starts. If the JSON has `v: 1`, it is laid over `fresh()`, the empty save, so any field the save lacks gets its default.
- Anything else, including a save with a different `v`, is ignored, and the player starts over. The next `save()` then overwrites the old one. **Changing `v` without a migration wipes every player's collection.**
- Every change goes through `save()`, which stamps `savedAt`, writes the whole save and refreshes the counters in the header.
- Each game screen tidies its own part when it opens. For example, Battle drops deck cards the player no longer owns, and Gig Night and the challenges start a fresh entry when the day or week has moved on.

## The fields of `pedalpull.v1`

Pedal ids and family ids are the ones in `data.js`. Days are local dates written as `YYYY-MM-DD`. Times are milliseconds since 1970 (`Date.now()`).

### Collection and boxes

| Field | Type | What it holds |
| --- | --- | --- |
| `v` | number | Save format version, always `1` so far |
| `packs` | number | Boxes waiting to be opened (a new player starts with 3) |
| `parts` | number | Parts, the currency for making pedals and foils |
| `owned` | object | One entry per pedal id the player owns: `{ n, foil, at, nw }` |
| `owned[id].n` | number | Copies pulled. Extra copies unlock the file, the lineage trail and road-worn art (`UNLOCKS` in `js/core.js`) |
| `owned[id].foil` | boolean | Whether the player has it in foil |
| `owned[id].at` | number | When the first copy arrived |
| `owned[id].nw` | 1, 2 or missing | Not looked at yet: shows the red dot on the card. While it is 1 the Collection tab's lamp is lit too; a visit to Collection turns 1 into 2 |
| `opened` | number | Boxes opened, for challenges |
| `dry` | number | Boxes in a row without a legendary. At `PITY` (19) the next box's last card is legendary |
| `season` | number | Which case is chosen: `0` all seasons, `1` or `2` |
| `wish` | string | The pinned wishlist pedal id, or `""` |
| `lastDaily` | string | The day the daily box was last claimed |
| `streak` | number | Daily boxes claimed in all. Every third brings a bonus box |
| `famDone` | object | `{ familyId: 1 }` for each family finished |
| `foilDone` | object | `{ familyId: 1 }` for each family finished in foil |

### Collection screens

| Field | Type | What it holds |
| --- | --- | --- |
| `read` | object | `{ pedalId: 1 }` for each pedal page read, for the Reader challenge |
| `show` | array | Pedal ids on the showcase shelf |
| `clean` | object | `{ pedalId: 1 }` for pedals shown with clean art instead of road-worn |

### Challenges and quiz

| Field | Type | What it holds |
| --- | --- | --- |
| `claimed` | object | `{ challengeId: 1 }` for each lasting challenge paid out. The collection milestones are lasting challenges too: `own50`, `own80`, `own110`, `own150` and `ownall` (every pedal) |
| `quiz` | number | Quiz questions answered right in all |
| `dq` | object or null | Today's quiz: `{ d, n, ok, res, seen, q }`: the day, questions answered, answered right, each answer's result (1 right, 0 wrong), question keys already asked, and the question on screen |
| `dc` | object or null | Today's challenge: `{ d, id, c, seen, got }`: the day, which challenge, counts by kind, what has already counted (so a page counts once), and whether it paid |
| `wc` | object or null | This week's challenges: `{ w, ids, c, seen, got }`: the week's first day, the three challenge ids, then as for `dc` |
| `sl` | object or null | Tonight's set list on Challenges: `{ d, got, seen }`: the day, whether its parts were claimed (4 of its 5 ticks pay 25 parts once a day), and the ticks that have already played their tick animation. The ticks themselves are read from `dc`, `gig`, `cd`, `dq` and `bb`, so nothing else is stored. A save without `sl`, or from another day, starts a new list |

### Games

| Field | Type | What it holds |
| --- | --- | --- |
| `gig` | object or null | Gig Night: `{ d, best, stars, ch, enc, f }`: the day, best score and stars for each of the 3 gigs, the pedal ids on each gig's board, whether the 9-star box was paid, and `f`, the secret combos found (`{ ruleId: 1 }`, kept across days) |
| `cd` | object or null | Crate Dig: `{ d, best, stars, paid, done, run }`: the day, the right placements and stars of the day's first crate, the parts it paid, whether it is finished (only the first crate of the day pays), and `run`, the crate on screen or last played (or `null`): `{ prac, shelf, hand, miss, lives, ok, over, last, stars, res }`, whether it is a practice crate, the pedal ids on the shelf oldest first, the ids still to shelve in order, the ids placed wrong, picks left (3 to start), right placements, whether it ended, the last placement `{ id, ok }`, its stars, and what it paid `{ pay, pick }`. A save without `cd`, or from another day, starts the day's crate afresh; the crate in progress is kept so a reload never deals it again |
| `mp` | object or null | Mystery Pedal: `{ d, pts, stars, paid, done, run, last }`: the day, the points (of 15) and stars of the day's first set, the parts it paid, whether it is finished (only the first set of the day pays), and `run`, the set on screen or last played (or `null`): `{ prac, ids, opts, i, rev, wrong, got, over, pts, stars, res }`, whether it is a practice set, the 3 mystery pedal ids, the 4 names offered for each, which mystery is in play (0 to 2), the clues shown on each beyond its family, the names guessed wrong on each, the points each scored (`null` until named), whether it ended, its points and stars, and what it paid `{ pay, pick }`. `last` is a copy of the day's own finished set, kept so a practice set afterwards doesn't hide it from the intro (missing in older saves). A save without `mp`, or from another day, starts the day's set afresh; the set in progress is kept so a reload never deals it again, and one that names a pedal this version doesn't know is dropped |
| `bb` | object or null | Battle of the Bands: `{ rank, w, won, played, deck, out, rebuilt, pd }`: rank from 0 (Open mic) to 4 (Headliner), wins toward the next rank, battles won and played, the chosen deck of pedal ids (or `null` for the strongest), `out`, the pedals the player took out of the deck, which are the last to be lent back (added the first time one is taken out), whether the deck had to be rebuilt, `pd` `{ d, n }`, today's wins (the first 3 each day pay full parts), and `tour` `{ w, e, ed, n, ld }`, the tour at Headliner: tour wins, full-pay tour wins toward the next encore box (0 to 6; it stays at 6 while the last encore box is under 2 days old), the day of the last encore box, the tour date reached (its city and twist come from `BB_TOUR`), and the day it was last played. A save without `tour` starts at date 1 with nothing lit (`bbState()` fills in every missing part), and `run`, the match in progress (or `null` or missing for none), so closing the game doesn't lose it: `{ band, ink, day, rank, easy, tour, venues, round, turn, phase, swaps, deck, loan, hand, board, passed, wins, last, next, used, res, pick }`. It is written after every move by `bbPack()` in `js/battle.js`, holds only ids and numbers (each card on the board is `{ id, b }`), and is checked part by part by `bbUnpack()`, which drops a match it can't read. It goes when the match ends or is given up |
| `board` | array | The pedal ids on the Board, guitar first, at most 5 |

### Pick case

| Field | Type | What it holds |
| --- | --- | --- |
| `picks` | object | `{ pickId: { n, at, nw } }` for each pick found: copies, when it was first found, and `nw` while it hasn't been looked at (1 or 2, as for `owned`) |
| `carry` | string | The id of the pick in your pocket, which gives the Battle and Gig Night boosts (`""` for none) |
| `pickDone` | boolean | The Pick case was finished and its boxes paid |
| `pkSeed` | number | Seeds the pick dice (set the first time a pick is rolled), so picks never change the pedal draws |
| `pkN` | number | How many picks have been earned by playing (Battle, Gig Night, quiz, today's challenge, families), which keeps each of those rolls different |

### Settings and housekeeping

| Field | Type | What it holds |
| --- | --- | --- |
| `mute` | boolean | Sound off |
| `welcomed` | boolean | The first-visit welcome was closed |
| `spoilerFree` | boolean | Spoiler-free shelf: pedals not pulled yet show a number, a rarity and a decade instead of a name. Off in a save without it |
| `tips` | object | The first-time hints that have done their job: `hold`, a legendary was switched on, and `cable`, a cable on the Board was tapped (`1` each). A save without it shows each hint once more |
| `tiltOk` | string or missing | From versions before December 26, 2026, which could move the foil shine by tilting the phone. Nothing reads it now |
| `lastCur` | string or missing | The currency last used in the sale form |
| `savedAt` | number | When the save was last written. Import says it as the backup's date |

## Changing the save safely

**Saving text.** Save ids, never names or other text shown to the player. Some names hold quotes or an `&`, and an import drops a whole field when any text in it does. The `backup` session in `npm test` checks this with a save taken in the middle of every game.

**Adding a field.** Add it to `fresh()` in `js/core.js` with a default. Old saves don't have it, and the load lays them over `fresh()`, so they get the default. For a nested object, also fill in missing parts where it's read, the way `bbState()` in `js/battle.js` does.

**Reading a field.** Expect it to be missing, `null` or out of date in an old save, and expect the pedal ids in it to include ones the player no longer owns. Filter them, as Battle, Gig Night and the Board do.

**Renaming or removing a field.** Don't drop the old one silently. Read the old name, move its value to the new one, then delete the old one, in one place that runs at load, next to the load in `js/core.js`. Leave a comment with the date, so the move can be taken out once old saves are gone.

**Changing what a value means.** Prefer a new field to giving an old one a new meaning, because old saves still hold the old meaning.

**Pedal and family ids.** Never rename one that has shipped. Saves key `owned`, `read`, `show`, `clean`, decks and boards by id, and Battle picks each card's ability from its id.

**Changing `v`.** Only with a migration: read the older version, convert it, and keep the check in `js/core.js` accepting both until no one has the old one. Without it, every player starts over.

**Proving it.** `npm test` includes a returning player with an older save (`tests/oldsave.json`). Run it after any change to the save. If you change the format, add a save from before your change as a second test, so the old format keeps loading.
