<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/banner-light.png">
  <img alt="Pedal Pull: Open the box. Learn the pedal." src="assets/banner-light.png" width="100%">
</picture>

# Pedal Pull

**Play it at https://beitoshi.github.io/pedal-pull/**. On a phone, add it to your home screen and it opens full screen like an app.

Pedal Pull is a web game where you open tins of guitar pedal cards and learn each pedal's history and lineage, with a link to see what it sells for on Reverb today.

There are 137 pedals in two seasons. Season 1 has the Tube Screamer, Fuzz Face, Wah and Delay families, and Season 2 has Klon, RAT, Big Muff and Reverb, so each season has drives, fuzzes and effects for Battle of the Bands and the Board.

<p align="center">
  <img src="docs/screenshots/box.jpg" alt="The Pedal Pull box, ready to open by swiping across its seal" width="30%">
  &nbsp;
  <img src="docs/screenshots/legendary.jpg" alt="A legendary pull: the Big Muff Pi Triangle card in gold, with light rays behind it" width="30%">
  &nbsp;
  <img src="docs/screenshots/collection.jpg" alt="The collection screen, with a showcase shelf and progress for each pedal family" width="30%">
</p>

Swipe the seal to open a box, throw each card away with your thumb to see the next, and save the best pull for last. Legendary cards come in full gold art.

Every pedal is drawn in the game's own style, with its product name, knob names and colours. Makers' names, logos and web addresses are left off the drawings.

## How to play

Play online at https://beitoshi.github.io/pedal-pull/, or run it yourself: open `index.html` in a browser, or serve the folder with any static web server, for example:

```
python3 -m http.server 8000
```

then visit http://localhost:8000. Serving the folder is the better choice, because some browsers won't load the sounds from a file opened directly.

## Credits

Box and card sounds are from Kenney's Casino Audio, released under CC0 (https://kenney.nl).

The rarity reveal sounds are from Freesound (https://freesound.org), all released under CC0:

- `uncommon.mp3`: "Gem Drop Treasure - Rare item drop in games" by el_boss (https://freesound.org/s/826644/)
- `rare.mp3`: "Short Success Sound Glockenspiel Treasure Video Game" by FunWithSound (https://freesound.org/s/456965/)
- `epic.mp3`: "Level Up" by qubodup (https://freesound.org/s/442943/)
- `legendary.mp3`: "Angel Reveal" by MarknKris1996 (https://freesound.org/s/608892/)

See `sfx/CREDITS.txt` for where each sound came from and how it was trimmed.
