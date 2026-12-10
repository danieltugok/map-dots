# Map Dots

An animated world map drawn as a grid of dots, for use as a full-screen web page background. It is plain HTML, CSS and JavaScript, with no build step and no dependencies.

## Features

- **Dot-grid world map.** The map is drawn on a `<canvas>` from a small built-in land mask (2° cells, Natural Earth 110m).
- **Opening animation.** On load, the map spreads out from New York in an uneven wave, then stays on screen.
- **Coordinate labels.** Small labels with real coordinates (e.g. `40.71°N 74.01°W`) keep appearing and disappearing at around 200 major cities.
- **Famous-city pins.** About 20 cities have a permanent pin labeled "City, Country". When pins would overlap, the less famous one is skipped. On small screens, a pin shows as a marker without its name.
- **City info card.** Clicking a pin shows its coordinates, metro population, time zone and a live local clock. Press Esc or click elsewhere to close it.
- **Visitor pin.** A magenta, pulsing "You are here" pin marks where the visitor is. See [Visitor location](#visitor-location).
- **Mouse effects.**
  - Dots are pulled toward the cursor.
  - A pin snaps to the cursor when it comes close.
  - Clicking empty space sends a shockwave through the map.
- **Responsive.** The whole world fits on any screen, from phones to ultrawide monitors.
- **Reduced motion.** Visitors who ask their system for reduced motion get a still map, without the animation.

## Run locally

Use PHP's built-in server. It runs the scoreboard API, and `localhost` keeps it reachable from your own machine only:

```bash
cd map-dots
php -S localhost:8000
```

Then go to <http://localhost:8000>. Press Ctrl+C to stop the server. The scoreboard also needs `api/config.php` (see [Scoreboard setup](#scoreboard-setup-hostinger)).

**Don't use** `python3 -m http.server` or VS Code Live Server for this project. They can't run PHP, so the scoreboard shows as offline. They also serve every file as plain text, including `api/config.php` with the database password, and Python's server is reachable from your whole network by default. Opening `index.html` directly from disk works for the map and the game, without the scoreboard.

## Files

| File | What it holds |
|---|---|
| `index.html` | Page markup: the canvas and the city info card |
| `style.css` | Background, colors and card styles |
| `script.js` | Everything else: the map, animation, labels, pins, mouse effects and location lookup |
| `favicon.svg` | Tab icon |
| `states.html`, `brasil.html` | The US States and Brazil States quizzes (see [Games](#games)). Each page sets `window.QUIZ` (game id, shapes, small-state list) |
| `world.html` | The World Countries quiz: region picker, loads `data/world-<region>.js` |
| `states.js` | The quiz engine shared by all three quiz pages |
| `data/us-states.js`, `data/br-states.js` | State shapes for the quizzes (generated, don't edit by hand) |
| `data/world-*.js` | Country shapes per region (generated) |
| `tools/build-us-states.mjs`, `tools/build-br-states.mjs`, `tools/build-world.mjs` | Scripts that generate the data files |
| `api/scores.php` | Scoreboard API (PHP + MySQL), see [Scoreboard setup](#scoreboard-setup-hostinger) |
| `api/schema.sql`, `api/config.sample.php` | Database table, and the template for the git-ignored `api/config.php` |

## Games

### Zoom and pan

Every quiz can be zoomed and panned: mouse wheel or trackpad pinch, two-finger pinch on phones, drag to move, or the **+ / − / ⤢** buttons in the bottom-right corner (keys `+`, `-`, `0`). Up to 12×.

- Zooming in rebuilds the dots at the new scale, so small states and countries get more dots and clearer borders. While you're still zooming, the existing dots are just scaled; the rebuild happens once you pause.
- A drag never counts as an answer: a click answers on release, only if the pointer didn't move.
- The small-state discs stay at the edge of the screen while you zoom, and their dotted lines follow the states.
- If a state is revealed after 3 misses while it's off screen, the map zooms back out to show it.
- The engine turns this on with `zoom: true` in each page's `window.QUIZ`.

### US States: Find the state

Open it with the **Play: US States** button on the world map, or go to `states.html` directly.

1. The bar at the top names a state ("Find: **Ohio**"). Click that state on the dot map.
2. **Right:** the state fills in violet, spreading out from where you clicked.
3. **Wrong:** the state you clicked blinks magenta and shows its name. You get 3 tries (the ●●● next to the name).
4. After 3 misses, the state is revealed in light magenta and the game moves on.
5. **Skip** sends the current state to the end of the list. **Restart** starts over.
6. The end card shows how many you got on the first try, how many needed more tries, how many were revealed, and your time.

Borders between states show as a single row of smaller dots. Alaska and Hawaii appear as insets in the lower left.

**Small states:** Vermont, New Hampshire, Massachusetts, Rhode Island, Connecticut, New Jersey, Delaware and Maryland each have an extra click target: a small disc of dots in a column to the right of the map, joined to the state by a faint dotted line. Clicking the disc counts as clicking the state. It fills in, blinks and highlights on hover together with the state. The discs are unlabeled, so they don't give away the answer. The list is `small` in the `window.QUIZ` block of `states.html`.

**Scoreboard:** when a game ends, players can type a name and save their score. The end card then shows the top 10, with the player's row highlighted. If they're outside the top 10, it shows their rank. Scores are ranked by most first-try answers, then fewest revealed, then fastest time. The name is remembered in the browser for the next game. The **Scores** button in the top bar shows the current top 10 at any time, even before playing. The game clock keeps running while it's open.

### Brazil States: Find the state

Same game with Brazil's 26 states and the Distrito Federal (27 in total). Open it with the **Play: Brazil States** button, or go to `brasil.html`. State names are in Portuguese, as IBGE spells them.

The small-state discs are for Rio Grande do Norte, Paraíba, Alagoas, Sergipe, Distrito Federal, Espírito Santo and Rio de Janeiro (`small` in the `window.QUIZ` block of `brasil.html`). It has its own scoreboard (game id `br-states`).

### World Countries: Find the country

Open it with **Play: World Countries**, or go to `world.html`. The picker in the top bar switches the region (the URL becomes `world.html?r=asia`, so a region can be linked directly). Each region has its own scoreboard.

| Region | Countries | Small-country discs |
|---|---|---|
| Europe (default) | 45 | Andorra, Monaco, Liechtenstein, San Marino, Vatican City, Malta, Luxembourg |
| Africa | 54 | Cabo Verde, Gambia, São Tomé and Príncipe (left); Seychelles, Comoros, Mauritius (right) |
| Asia | 49 | Lebanon, Israel, Palestine, Bahrain, Qatar, Maldives (left); Brunei, Singapore (right) |
| North America | 23 | the 8 smallest Caribbean island nations |
| South America | 12 | none |
| Oceania | 14 | Palau, Micronesia, Marshall Islands, Nauru, Kiribati, Tuvalu, Solomon Islands, Samoa, Tonga |
| Whole world | 197 | none: the hard mode |

- The countries are the 193 UN members plus Vatican City, Palestine, Kosovo and Taiwan. Russia is in Europe; Turkey, Cyprus and the Caucasus are in Asia.
- Somaliland is shown as part of Somalia and Northern Cyprus as part of Cyprus. Western Sahara, Greenland and other territories are drawn but never asked.
- Countries outside the chosen region show as fainter dots, for orientation. They can't be clicked.
- In **Whole world** there are no discs: zoom in instead (see [Zoom and pan](#zoom-and-pan)). Microstates (Vatican City, San Marino, Monaco…) stay a single dot, but zoomed in they're far enough from their neighbours to click.

#### Scoreboard setup (Hostinger)

Browsers can't talk to MySQL directly, so the page calls a small PHP script, [`api/scores.php`](api/scores.php), on the same site. Hostinger runs PHP out of the box. One-time setup:

1. **Create the database.** In hPanel, go to **Databases → MySQL Databases** and create a database and a user. Note the database name, user name and password.
2. **Create the table.** Open **phpMyAdmin**, select the new database, open the **SQL** tab and run [`api/schema.sql`](api/schema.sql).
3. **Add the credentials on the server.** In **File Manager**, inside the deployed site's `api/` folder, create `config.php` as a copy of [`api/config.sample.php`](api/config.sample.php). Fill in the database name, user and password, and a long random `salt`.
   - `config.php` is listed in `.gitignore`, so it's never committed and never overwritten by a deploy.
   - After the first automatic deploy, check that the file is still there.
4. **Push and test.** Push to GitHub so the auto-deploy runs. Then open `https://<your-site>/api/scores.php?game=us-states`. It should return `{"top":[]}`.

`api/.htaccess` blocks web access to `config.php`, `config.sample.php` and `schema.sql`.

**Running locally against the Hostinger database:**

1. Install PHP with MySQL support (`sudo apt install php-cli php-mysql`).
2. In hPanel's **Remote MySQL**, allow your IP address.
3. Create `api/config.php` pointing to your Hostinger database's remote host name.
4. Run `php -S localhost:8000` in the project folder.

**Limits to know:**
- **Scores can be faked.** The browser reports the score, so anyone can send a fake one to the API. The server rejects impossible scores (counts that don't add up to the number of states, a game faster than 0.2 seconds per state) and allows one save per IP address every 15 seconds. That stops casual abuse, not a determined cheater.
- **Names aren't moderated.** To remove a row, use phpMyAdmin.
- **IP addresses are stored as salted hashes,** only for the rate limit.

**Map data:** state shapes come from [us-atlas](https://github.com/topojson/us-atlas) v3.0.1 (`states-albers-10m.json`, ISC license), which is based on US Census Bureau boundaries. To rebuild `data/us-states.js` (no npm packages needed):

```bash
curl -sSfL https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-albers-10m.json -o /tmp/states-albers-10m.json
node tools/build-us-states.mjs /tmp/states-albers-10m.json data/us-states.js
```

Brazil's shapes come from the [IBGE](https://servicodados.ibge.gov.br/api/docs/malhas?versao=3) mesh API (lowest detail, one shape per state) and the names from the IBGE localidades API. They are Brazilian open government data. To rebuild `data/br-states.js`:

```bash
curl -sSfL "https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo%2Bjson&qualidade=minima&intrarregiao=UF" -o /tmp/br-uf.json
curl -sSfL "https://servicodados.ibge.gov.br/api/v1/localidades/estados" -o /tmp/estados.json
node tools/build-br-states.mjs /tmp/br-uf.json /tmp/estados.json data/br-states.js
```

World country shapes come from [world-atlas](https://github.com/topojson/world-atlas) v2.0.2 (`countries-50m.json`, Natural Earth 1:50m, public domain). Tuvalu is missing at that scale, so its islands (Natural Earth 1:10m) are embedded in the build script. Region lists, map frames and small-country discs are set in `CONT` and `MODES` at the top of `tools/build-world.mjs`. To rebuild every `data/world-*.js`:

```bash
curl -sSfL https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json -o /tmp/countries-50m.json
node tools/build-world.mjs /tmp/countries-50m.json data
```

If a region's country count changes, update the matching number in `GAMES` in `api/scores.php` (the build prints them).

## Versioning

The version is set in one place, [`version.js`](version.js). Every page loads that file, shows the version in the bottom-left corner and logs it to the console (`Map Dots v1.0.0`). Releases are tagged in git as `vX.Y.Z`.

To release, run one of these, then push with the tags:

```bash
node tools/bump-version.mjs patch   # fixes:                       1.2.3 -> 1.2.4
node tools/bump-version.mjs minor   # new features (game, region): 1.2.3 -> 1.3.0
node tools/bump-version.mjs major   # big changes:                 1.2.3 -> 2.0.0
git push --follow-tags
```

Like `npm version`, the script updates `version.js` and tags the commit ("Release vX.Y.Z"). It also updates the `?v=X.Y.Z` on the `style.css`, `version.js`, `script.js` and `states.js` links in every page. Each release then loads those files from new URLs, so no cache (the browser, an installed app, Hostinger's CDN) can serve an old copy. The release commit holds only `version.js` and the HTML pages, so commit other work first. **Release after any change to CSS or JS**, or phones may keep the old files.

## Install as an app (PWA)

The site can be installed on a phone or desktop ("Add to Home Screen", or the install icon in Chrome's address bar). The pieces:

- [`manifest.json`](manifest.json) and [`icons/`](icons/) hold the app's name, colours and icons. The icons were rendered from `favicon.svg`. Every page links the manifest.
- [`sw.js`](sw.js) is the service worker, registered from `version.js`. It always tries the network first, so a deploy shows up on the next visit. It also saves each page and file it loads, and uses those copies when you're offline. Only pages and regions you've opened while online work offline. The scoreboard (`api/`) is never cached.
- [`.htaccess`](.htaccess) tells browsers to re-check HTML, CSS and JS on every visit, so a new page is never paired with an old cached stylesheet.

## Customizing

All of these are at the top of `script.js`:

- **`FAMOUS`**: the pinned cities. Each row is `[lat, lon, name, country, population in millions, IANA time zone]`. The list is in priority order, so cities near the top win when two pins would overlap.
- **`ORIGIN`**: where the opening animation starts.
- **`MAP_COLOR`**: the dot color. Pin and label colors are set in `draw()`.
- **`D_EXTRA`** and **`CITIES`**: the pool of cities used for the coordinate labels.

Population figures are rough estimates and haven't been checked against an official source. Verify them if accuracy matters.

## Visitor location

On load, the page finds the visitor's location like this:

1. It calls **[ipwho.is](https://ipwho.is)**, a free IP-to-location service with no API key. The answer is usually right to the city.
2. If that fails (blocked by an ad blocker, offline, rate-limited, or no answer within 5 seconds), it guesses from the device's **time zone**. For example, `America/Chicago` becomes a "Chicago area" pin. Time zones it doesn't recognize get no pin.

The result is also logged to the browser console. Filter on `[map]` to see it, including which of the two methods was used.

**Privacy:** the IP lookup sends each visitor's IP address to ipwho.is. Before putting the page on a public site:

- check ipwho.is's terms and rate limits, especially for commercial use;
- consider mentioning the lookup in your privacy notice.

## Browser support

Any current Chrome, Edge, Firefox or Safari. Safari versions older than 2023 don't show the SVG favicon.

## Credits

The dot-map effect, land mask and city coordinate lists come from the "coming soon" page on a Hostinger-hosted site. They were rewritten here without the logo, with the map always on, and with pins, info cards and the visitor location added. If you plan to use this commercially, check whether you're allowed to reuse that page's design and data.

Quiz map data: US states from [us-atlas](https://github.com/topojson/us-atlas) (ISC license, based on US Census Bureau boundaries). Brazil states from [IBGE](https://www.ibge.gov.br/) (Brazilian open government data). World countries from [Natural Earth](https://www.naturalearthdata.com/) (public domain) via [world-atlas](https://github.com/topojson/world-atlas) (ISC).
