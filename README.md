<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/banner-light.png">
  <img alt="Pedal Pull: Open the box. Learn the pedal." src="assets/banner-light.png" width="100%">
</picture>

# Pedal Pull

Pedal Pull is a web game where you open boxes of guitar pedal cards and learn each pedal's history, lineage and price trends.

Season 1 covers the Tube Screamer, Big Muff, Fuzz Face and Klon families.

## How to play

Open `index.html` in a browser, or serve the folder with any static web server, for example:

```
python3 -m http.server 8000
```

then visit http://localhost:8000. Serving the folder is the better choice, because some browsers won't load the sounds from a file opened directly.

## Credits

Box and card sounds are from Kenney's Casino Audio, released under CC0 (https://kenney.nl).

The rarity reveal sounds are from Mixkit (https://mixkit.co), used under the Mixkit Sound Effects Free License. That licence doesn't allow sharing the files on their own or with source code, so they aren't in this repo. To hear them locally, download these four from Mixkit and save them in `sfx/` under these names:

- `uncommon.mp3`: "Unlock game notification"
- `rare.mp3`: "Video game treasure"
- `epic.mp3`: "Magic sweep game trophy"
- `legendary.mp3`: "Choir magic shine"

The game plays fine without them; the reveals are just silent. See `sfx/CREDITS.txt` for where each sound came from and how it was trimmed.
