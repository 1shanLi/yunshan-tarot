# Yunshan Tarot 云山塔罗

[中文](README.md) · English

**Draw a card inside a Song dynasty landscape.** All 78 card faces come from Chinese paintings of the Tang to Ming dynasties.

**[Play it online →](https://1shanli.github.io/yunshan-tarot/)**

![Three cards turned over](docs/read.jpg)

Write down a question, shuffle, pull one, three or five cards from the fan, and turn them over one at a time. The background is Mi Youren's *Cloudy Mountains* (1130). As a card turns, ink floods the paper and day becomes night.

- **Old paintings as cards.** Enlarge a card to see what the painting shows, who made it and which museum holds it.
- **Cards you can handle.** They have thickness and tilt. Tap to turn one, or hold and drag it over yourself.
- **Sound.** A guqin recording of *Qiu Feng Ci*, and a low drum as each card passes its edge.
- **Works on phones**, in portrait and landscape.
- **No backend.** No accounts, ads or analytics. Questions and past readings stay in your browser.

The interface and the readings are in Chinese only.

## Run

There is nothing to install or build. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

The 3D cards and the landscape need WebGL 2. Without it, a flat version is shown.

The readings are fixed texts in [`cards.js`](cards.js). The code also contains an "ask Claude" option that appears only when the page runs inside claude.ai.

## Credits and license

Code: [MIT](LICENSE). The paintings are CC0 works from the Cleveland Museum of Art and The Metropolitan Museum of Art, and the music recording is in the public domain. Every source is listed in [CREDITS.md](CREDITS.md).

Cards are drawn at random. They offer another way to look at a question, not a prediction.
