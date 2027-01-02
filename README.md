<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/banner-light.png">
  <img alt="Pedal Pull: Open the box. Learn the pedal." src="assets/banner-light.png" width="100%">
</picture>

# Pedal Pull

**Play it at https://beitoshi.github.io/pedal-pull/**. On a phone, add it to your home screen and it opens full screen like an app.

Pedal Pull is a web game where you open guitar cases full of pedal cards and learn each pedal's history and lineage, with a link to see what it sells for on Reverb today.

There are 195 pedals in three seasons. Season 1 has the Tube Screamer, Fuzz Face, Wah and Delay families, Season 2 has Klon, RAT, Big Muff and Reverb, and Season 3 has Blues Breaker, Octave Fuzz, Chorus and Phaser, so each season has drives, fuzzes and effects for Battle of the Bands and the Board.

<p align="center">
  <img src="docs/screenshots/box.jpg" alt="The Boxes screen: the blonde guitar case for all seasons, the Open a box button, three knob dials and tonight's set list" width="30%">
  &nbsp;
  <img src="docs/screenshots/legendary.jpg" alt="A legendary card: the TS-808 Tube Screamer, black card with its name, frame and a sunburst in gold foil, and the pedal in a gold ring" width="30%">
  &nbsp;
  <img src="docs/screenshots/foil.jpg" alt="A foil card: the Electro-Harmonix Deluxe Memory Man, on smoked steel, with the Foil sticker, a pearl edge and a rainbow sheen" width="30%">
</p>

<p align="center">
  <img src="docs/screenshots/collection.jpg" alt="The collection: printed cards on wooden shelves: sunburst commons, tweed uncommons, flame maple rares with a slim painted edge, smoked steel epics and black and gold legendaries, each with its rarity, year and stamped set number" width="30%">
  &nbsp;
  <img src="docs/screenshots/board.jpg" alt="The Board, guitar on the right and amp on the left: patch cables run from a wah to a TS9 Tube Screamer, a Fuzz Face and a Deluxe Memory Man, with notes on what's unusual about the order" width="30%">
  &nbsp;
  <img src="docs/screenshots/battle.jpg" alt="Battle of the Bands: a round under way, with the picked card's row lit and the hand at the bottom" width="30%">
</p>

<p align="center">
  <img src="docs/screenshots/gig.jpg" alt="Gig Night: three pedals on the board for a band that wants a chorus and a fuzz" width="30%">
  &nbsp;
  <img src="docs/screenshots/crate.jpg" alt="Crate Dig: six pedals shelved in order of the year they first came out, and the next one to place" width="30%">
  &nbsp;
  <img src="docs/screenshots/mystery.jpg" alt="Mystery Pedal: a pedal's silhouette with its rarity, country and family clues, and four names to pick from" width="30%">
</p>

Push the guitar case's lid up with your thumb, or tap it, to open a box of five cards. The arrows either side of the case slide to the next season, and each season has its own guitar case: tweed for Season 1, oxblood for Season 2 and black for Season 3, with stickers of the pedal families inside. The blonde case opens every season. Swipe each card to flip it, then flick it away for the next (a tap or a click does both too, and with a mouse or a keyboard there are Flip card and Reveal all buttons), and the best pull always comes last. An epic or a legendary gives itself away a little before you turn it: light in its colour glows behind the card, and the card shivers. You can tell a card's rarity by the banner behind its name, made like a guitar or an amp: a sunburst for a common, amp tweed for an uncommon and flame maple for a rare, all in the family's colour, then brushed steel for an epic. Legendary cards come in black and gold, with the pedal in a gold ring. Under the case, one big button opens a box or claims the daily one, and three dials show the legendary guarantee, the daily quiz and today's challenge. The gear in the top bar holds the look, sound, the odds, a backup of your collection (a file or a code, to keep safe or to move to a new phone) and the credits.

Every pedal is drawn in the game's own style, with its product name, knob names and colours. Makers' names, logos and web addresses are left off the drawings.

The app has five tabs: Boxes, Collection (your cards and the family trees), Board, Play (Battle of the Bands, Gig Night, Crate Dig and Mystery Pedal) and Challenges. Tonight's set list on Challenges links to one small thing to do in each part of the game, and any four of its five pay 25 parts. Beside it on the backstage wall hang today's pass, this week's ticket, the daily quiz, five enamel pins that fill with colour as you go, and five records that turn gold as your collection grows. Each pedal's page has an In play strip with its Battle row, power and ability, the kind of pedal it counts as in Gig Night, and its bypass type where a source confirms it.

## Pick case

Picks are earned only by playing, never from boxes: the day's first Battle win (a 2 to 0 win rolls a rarer pick), the day's first gig to reach 3 stars, a three-star crate or Mystery Pedal set, a perfect daily quiz, today's challenge, and every finished family, which gives a pick from the era its sound comes from. The Pick case, in Collection, holds 32 picks in five eras, from feather quills, tortoiseshell and metal finger picks to celluloid, nylon picks like the Jazz III, Tortex, Delrin and acrylic, and rare materials like stone, glass, felt and an old sixpence. Each pick has its story and sources, and its drawing follows a photo where one was found. Shell picks are drawn, never sold: real ones have been banned from trade since 1973.

The pick in your pocket gives a small boost: in Battle of the Bands it adds 2 (3 for epic and legendary picks) to the first card you play in its row, by its feel (light picks help Effects, medium ones Drive, heavy ones Fuzz), and in Gig Night a few bands ask for a light touch or a heavy attack. Picks you own also add questions to the daily quiz. Finding them all gives 2 boxes. The picks and their drawings are in `js/picks.js`.

## Foil sets

Finishing a family's tree unlocks its story and pays boxes by its size: 2 for a small family like Klon, 3 for most, and 4 for Big Muff.

Each card has a 1 in 12 chance of being foil. Foil only changes the look, but every family also has a foil set to finish. A pedal you already own can be made foil for half what it costs to make, and each family you finish in foil gives 3 more boxes and a gold foil badge. A foil duplicate pays double parts, and once you own every pedal of a rarity in the case, a foil card 5 looks for one you don't have in foil yet.

## The Board

The Board tab is a pedalboard builder. Put up to 5 of your pedals in a chain, guitar first, then tap a pedal or the cable between two pedals to read what that order does. The pedal picker shows a whole family at once, and the Board fits on one screen.

Nearly every pedal has its own notes about where it sits in a chain, such as where it usually goes and, for many, whether it is true bypass or buffered. The cable between two pedals also shows a general note for that pair of pedal types. Every note links to the guides and makers' pages it comes from, and each one was checked against those pages. The pedal notes are in `board-notes.js`.

## Battle of the Bands

Battle of the Bands is a card game against a made-up band, best of three rounds. You build a deck of 15 cards from your pedals and play them into three rows: Drive (Tube Screamer, Klon, RAT, Blues Breaker), Fuzz (Big Muff, Fuzz Face, Octave Fuzz) and Effects (Wah, Delay, Reverb, Chorus, Phaser).

- **Power:** a card's number comes from its rarity, from 2 for a Common to 10 for a Legendary. A deck's power can add up to 100, so strong cards need cheaper ones beside them. The bands' decks fit the same budget.
- **Abilities:** every card also has one ability, like adding 1 to the cards in its row, drawing a card, or knocking out one of the band's cards.
- **Passing:** you take turns until both sides pass, and the bigger total wins the round. You only get 3 new cards for the rest of the battle, so winning a round by a little and keeping cards pays off.
- **Extras:** a pedal and its parent or child on your side both get +2, and each round's venue changes one rule. A rule that takes power away skips legendaries and Clean signal rows, but a boost helps them too. Legendaries can't be knocked out.
- **Your hand:** each card shows its row (D, F or E), its power on a gold stamp and one word for its ability. Tap a card and its row lights up in brass, then tap the row to play it. Pass glows gold when passing wins the round.

Winning battles moves you up the ranks, from Open mic to Headliner. The first 3 wins each day pay full parts, and later wins pay 3. A five-page How to play guide explains the rules.

## Gig Night

Gig Night is a daily puzzle in the Play tab. Each night three made-up bands each ask for a kind of sound, like a fuzz and a wah, a chorus and a reverb, or a phaser and a drive. You put up to four of your pedals on a board, guitar first, and play the set. No years, countries or model names to know.

- **Tone:** each pedal adds points, more if it's the kind of pedal the band wants and more for rarer pedals. The pedals the band wants glow green, and each one shows the points it would add.
- **Crowd:** the order changes a multiplier, with plain rules like a Fuzz Face first or a delay or reverb last, plus three secret combos to find. Having every kind of pedal the band asked for adds to it, and each pedal they didn't ask for takes 1 away. Three or more kinds, with everything the band asked for, make a Full pedalboard: it adds 2, and the extra kinds cost nothing, so a board you would really play earns its stars. Your score is Tone times Crowd. Tone shows as you build, and the crowd's reaction, the score and the stars come when you play the set.
- **Stars:** each gig gives up to 3 stars, measured against the best board you could build from the pedals you own, before the Full pedalboard bonus, so a small collection can still reach 3. Stars pay parts, and all 9 stars in one night earn a box. Each venue changes one rule, like room for five pedals or only three. New gigs come at midnight.

The whole gig fits on one screen, and only your pedals scroll.

## Crate Dig

Crate Dig is a daily game about when each pedal first came out. One pedal is already on the shelf, and you shelve ten more in order of their first year, oldest at the top, by tapping the gap where each one goes.

- **Picks:** a miss costs one of your 3 picks, and the pedal slides to where it belongs with its year stamped on. Two pedals from the same year can go either way round.
- **Stars:** 4 right earns one star, 7 earns two and 9 earns three. The day's first crate pays parts by its stars, and three stars also earn a pick.

Everyone gets the same crate each day, and only pedals whose first year is confirmed go in it. Practice crates are dealt at random and pay nothing.

## Mystery Pedal

Mystery Pedal asks you to name three pedals a day from their clues. You see the family and four names, then ask for clues one at a time: rarity, the decade it was first made, the country, its place in the family tree, its outline and at last the drawing.

- **Points:** a pedal is worth 5 points with no clues and 1 with all of them. A wrong name greys out and shows the next clue.
- **Stars:** 6 points earn one star, 9 earn two and 12 of the 15 earn three, for the same parts and pick as a crate.

Everyone gets the same three each day, and a clue is only given where the pedal's data is sure of it.

## Running it

Play online at https://beitoshi.github.io/pedal-pull/, or run it yourself by serving the folder with any static web server, for example:

```
python3 -m http.server 8000
```

then visit http://localhost:8000. Opening `index.html` straight from disk won't work, because browsers only load the game's code files from a web address.

Once you have played it online, the game also works offline. A small service worker (`sw.js`) keeps a copy of the game, its sounds and its lettering on the device, so a home-screen launch opens at once, with or without a connection. The page itself is always fetched fresh first when you are online (it falls back to the kept copy after 3 seconds), so a new version shows on the next launch. On your own computer's server (`localhost`) the offline copy stays off unless you open the page once with `?sw=1`; `?sw=0` turns it off on any device and deletes the copy.

## Checking a change

The game needs nothing installed, but its checks use Node.js 22.22 or later:

```
npm install
npm test
```

`npm test` plays a new player's session, a returning player's older save and every pedal drawing in a browser page without a screen, checks that every screen and save matches `tests/expected.json`, and checks that a first visit is enough to play offline. It runs on every pull request too. [CONTRIBUTING.md](CONTRIBUTING.md) explains what to do when it finds a difference.

## How the code is laid out

Plain HTML, CSS and JavaScript, with no framework and no build step. `index.html` loads the styles, the pedal data and `js/main.js`, which loads the rest in order.

- `data.js`: every pedal and family. `board-notes.js`: the Board's sourced notes for each pedal.
- `js/core.js`: the game's rules (odds, costs, bonuses) and the player's save.
- `js/sound.js`: sounds and vibration. `js/gear.js`: where each menu, claim, answer, footswitch, cable and pedal-making sound is in `sfx/menu.wav`, and the muted string, which is made in code.
- `js/draw-drives.js`, `draw-fuzzes.js`, `draw-echoes.js` and `draw-waves.js`: a drawing for every pedal, made from the shared parts in `js/draw-kit.js` and the letter outlines in `js/lettering.js`.
- `js/pedal-art.js`: the cards and what is behind each pedal. The banners, plates and edges are drawn in `css/4-cards.css`, with five small pictures in `assets/`: `burst.webp`, `tweed.webp`, `maple.webp`, `brushed.webp` and `engrave.webp`.
- `js/picks.js`: the Pick case: the 32 picks, their drawings, and their boosts in Battle and Gig Night.
- `js/box.js`: the case, the card reveal, daily boxes and goals.
- `js/collection.js`: the card grid, showcase, family buttons, big card view, share picture and family trees.
- `js/family-plates.js`: each family's faceplate, drawn four ways: the Collection's buttons, the small keys on Family trees and the Board, the wide plate over a family tree, and the nameplate on a Battle poster, plus a plate each for Gig Night's Drive, Fuzz, Wanted and All (`css/2-parts.css` styles them).
- `js/challenges.js`: challenges and the daily quiz.
- `js/pins.js`: the five enamel pins on Challenges. `assets/prize-0.webp` to `prize-3.webp` are small pictures of the guitar cases, for this week's ticket.
- `js/pedal-page.js`: opens a pedal's page and runs its buttons, its unlocks and prices (switched off for now).
- `js/shop-page.js`: draws that page as a shop counter: the pedal on its shelf with a hang tag, and the knob that picks which papers lie on the counter (`css/7-pedal-page.css` styles it).
- `js/circuits.js`, `js/circuit-symbols.js`, `js/circuit-scope.js`, `js/circuit-view.js`: the Circuit stop on a pedal's page — 15 canonical archetypes, 195 sourced pedal deltas, procedural IEEE/IEC schematics, and a pure-math oscilloscope.
- `js/tick.js`: the small tick you feel as that knob reaches a name: the phone's own on an iPhone, a short pulse on Android.
- `js/make.js`: a pedal put together from parts, or turned to foil, on that page's shelf. Every movement lands on a moment of its sound.
- `js/shell.js`: tabs, foil shine, light and dark, and the welcome.
- `js/start.js`: starts the game, and fetches the games once the first screen is up. `js/games.js`: the list of what it fetches then.
- `js/battle.js`, `js/gig-night.js`, `js/crate.js`, `js/mystery.js`, `js/board.js`: the four games and the Board.
- `js/tilt.js`: turns the open card with the phone, for players who switch it on in Settings.
- `js/zoom.js`: keeps the phone's own page zoom out of the reveal and the games, and undoes one that gets through.
- `js/backup.js`: Export and Import save, in the settings sheet.
- `scripts/og-card.html`: draws `assets/link-picture-2026-12-30.png`, the picture a shared link shows.
- `css/`: the styles, in seven files that load in number order, each a cascade layer:
  - `1-tokens.css`: colours, type, light and dark, and the plain page.
  - `2-parts.css`: the parts every screen is built from: keys, slots, lamps, meters, tape and the family plates.
  - `3-shell.css`: the top bar, the tab bar, the sheets, and the Boxes screen with its cases.
  - `4-cards.css`: the printed cards, opening a box, the big card view and the share picture.
  - `5-board.css`: Collection, Family trees, the Pick case, the Pedalboard and Challenges.
  - `6-games.css`: the Play posters, Battle of the Bands, Gig Night, Crate Dig and Mystery Pedal.
  - `7-pedal-page.css`: a pedal's page.
- `tests/`: the checks (`check.cjs` runs them, `scenario.cjs` holds the scripted sessions, `expected.json` the recorded results).
- `docs/save-format.md`: what the save holds and how to change it without wiping players' collections.
- `CONTRIBUTING.md`: how to add a pedal or family, and the house rules for card art, sources and sounds.
- `.github/`: issue and pull request templates, and the check that runs on pull requests.

Each file and link in `index.html` ends in `?v=` and a date. Change that date on all of them whenever you change a file, so phones don't mix new files with old ones they kept.

## Contributing

Pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first: it covers running the checks, adding pedals and the house rules that keep the cards accurate. Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md), and security problems go through [SECURITY.md](SECURITY.md).

## License

The code is released under the [MIT License](LICENSE). The sounds from elsewhere keep their own CC0 licences, listed below and in `sfx/CREDITS.txt`. The fonts load from Google Fonts under their own licences and aren't part of this repo: the app's own lettering (Big Shoulders Display, Libre Franklin) loads first, and the lettering on the cases and pedals loads after the page shows. Pedal and maker names belong to their owners, and Pedal Pull isn't affiliated with or endorsed by any maker.

## Credits

Box and card sounds are from Kenney's Casino Audio, released under CC0 (https://kenney.nl).

The uncommon, rare and epic reveals are strums played for Pedal Pull by beitoshi, who makes it, through captures of a real pedal and amp from TONE3000 (https://www.tone3000.com). Their T3K licence lets anyone publish the sounds made with them, but not pass the capture files on, so those aren't in this repo:

- `uncommon-strum.mp3`, `rare-strum.mp3` and `epic-strum.mp3`: "Ibanez TS9 Tube Screamer" by Mad Hatter Amp Lab into "Fender Super Reverb 1965 - Edge of Breakup" by AmalgamAudio, with a spring reverb made in code

The legendary reveal is from Freesound (https://freesound.org), released under CC0:

- `legendary.mp3`: "slide.wav", "a.wav" and "d.wav" by guitarguy1985 (https://freesound.org/s/52391/, https://freesound.org/s/52384/, https://freesound.org/s/52387/)

The power chord is a real guitar, also from Freesound and released under CC0:

- `chord.mp3`: "g-powerchord.WAV" by stomachache (https://freesound.org/s/49280/)

The menu, claim, answer, footswitch, cable and pedal-making sounds were recorded for Pedal Pull by beitoshi, who makes it, with a guitar, a rotary switch, a pedal case and a few pedals, under the same MIT License as the code:

- `menu.wav`: all seventeen of them in one file

The muted string isn't a recording: the game makes it itself in `js/gear.js`.

How `js/tick.js` gets a tick out of an iPhone was learnt from vibration by Ilyasse (https://github.com/ilyassesalama/vibration, MIT License); the code is the game's own.

See `sfx/CREDITS.txt` for where each sound came from and how it was trimmed.
