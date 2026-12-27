# آخر الماء أول الملح: خريطة العالم

An interactive map of the world of Khaled AlKhamissi's novel, in Arabic and English. It is a static site: no build step, no server code.

## Publish on GitHub Pages

Put only the contents of this folder in the repository. `index.html` asks search engines not to list the page; delete its `robots` line when the map is ready to be found.

1. Create an empty repository on GitHub.
2. From inside this folder: `git init -b main`, `git add .`, `git commit -m "Novel map"`, then add the remote and push.
3. On GitHub: Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`.

The map appears at `https://<user>.github.io/<repository>/`.

## Links

- `#temple`, `#rayy`, `#maze`… opens a place. `#route-marli`, `#route-cow`… opens a journey.
- `?lang=en` or `?lang=ar` sets the language.

## Change something

| File | What it holds |
| --- | --- |
| `js/data.js` | Every place, event, quotation and journey |
| `js/geo.js` | Coastline, rivers, mountains, roads and the plan of al-Rayy |
| `js/landmarks.js`, `js/art.js` | The drawings |
| `js/map.js` | Zooming, panning and painting |
| `js/ui.js`, `css/style.css` | Labels, panels, search, languages |

A place in `data.js`:

| Key | Meaning |
| --- | --- |
| `x`, `y` | Position, from 0,0 at the north-west to 4600,3200 at the south-east. al-Rayy is at 3150,1420 |
| `z` | How far in you must zoom before it is named (0 always, 4 closest) |
| `k` | Position is `s` stated, `i` inferred or `f` imagined |
| `g` | Chapter that reveals the place (0 = always visible) |
| `a`, `e` | Name in Arabic and English. `da`/`de` description, `wa`/`we` why it is placed there |
| `ev` | Events: `a`/`e` text, `c` chapter, `p` page, `s` 0 = harmless. Events stay hidden until the reader reaches the chapter, except harmless ones from chapters 1 to 12 |

Moving a place moves its name, not its drawing. The drawings are placed in `geo.js`.

Fonts load from Google Fonts; without a connection the map falls back to system fonts.
