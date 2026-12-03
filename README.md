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

You only need a browser. A local server is recommended, because it behaves the way the page will when hosted.

**Python (installed on most systems):**

```bash
cd map-dots
python3 -m http.server 8000
```

Then go to <http://localhost:8000>. Press Ctrl+C to stop the server.

**VS Code:** install the **Live Server** extension, then right-click `index.html` and choose **Open with Live Server**. The page reloads every time you save.

**No server:** opening `index.html` directly in a browser also works. From WSL, run `explorer.exe index.html`.

## Files

| File | What it holds |
|---|---|
| `index.html` | Page markup: the canvas and the city info card |
| `style.css` | Background, colors and card styles |
| `script.js` | Everything else: the map, animation, labels, pins, mouse effects and location lookup |
| `favicon.svg` | Tab icon |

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
