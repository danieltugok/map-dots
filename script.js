(() => {
  /* World land mask: 180x90 bitmap, 2-degree cells (Natural Earth 110m) */
  const MASK = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAfAP8HAAAAAAAAAAAAAAAAAAAAAADo//z//wcAAAAAAAACAAAAAAAAAAAAhvvw//8PAPABAAAAwAMAAAAAAAAAwADkw////wEABAAAAABgAAAAAAAAAADAUT8A/v8PAAAAAAwA/j8AuAEAAAAAcBHtDcD/fwAAAAAwAPz/fwMAABCAAQD5w/wD8P8FAAAcAIL7//9//xOAAP/ff0668QD/HwAA+A8At///////v3/w/////x8++B8AAOD/1//7////////jP////+/+AE/gAcAn9f//////////w/w/////wEs4AEAAHz+////////////gL////8HeAAcAADg5///////////9ADgAf7/f4AnAAAAAH78////////H0QAAAiA//8f8AcAAIBB4////////38ADwAQAOD//5//AQAAHAT/////////A3AAAAAA/v//+T8AAGDz//////////8DAQAAAMD/////AwAAsP//////////LwAAAAAA6P///2IAAAD+//////////8CAAAAAAD///8/CAAA4P//////////JwAAAAAA8P///wYAAAD+/unz/////z8AAAAAAAD///8HAAAA/pgPPP//////MQAAAAAA8P//PwAAAMBD9v7n/////wcBAAAAAAD///8AAAAAPkD7f/7///8hEAAAAAAA4P//DwAAAIDhAv/n////f8YAAAAAAAD8//8AAAAA+AdE//////8jDwAAAAAAgP//AwAAAMD/APD/////PxgAAAAAAADw/x8AAAAA/n/v//////8HAAAAAAAAAPwDAgAAAOD////7////fwAAAAAAAACgHyAAAACA//9/f/7///8DAAAAAAAAAPQBAAAAAPj//+cv+P//PwAAAAAAAAAAHjAAAADA/////g/+//8EAAAAAAAAAOBhCAAAAP7//99/4D//AAAAAAAAAAAAPAMEAADA////+Qf84BcAAAAAAAAAAAA/AAAAAPz//58fgAf+QAAAAAAAAAAAAA8AAADg////ewA4gA8EAAAAAAAAAADAAAAAAPz//38BgAP4QQAAAAAAAAAAAAgPAADA////zwAwgAwQAAAAAAAAAAAA9Q8AAPj///8HAAVIAAAAAAAAAAAAAID/AQAA////fwBAAAAQAAAAAAAAAAAA+P8AAGDh//8DAAA0GAAAAAAAAAAAAID/HwAAAPj/HwAAgMIBAAAAAAAAAAAA/P8BAACA//8AAAAYXgAAAAAAAAAAAMD/fwAAAPz/BwAAAOOBAQAAAAAAAAAA/P8/AACA/z8AAABgbtQBAAAAAAAAAOD//w8AAPD/AwAAAAQIeAAAAAAAAAAA/P//AQAA/z8AAACAA4APAQAAAAAAAID//w8AAPD/AwAAAAARsEAAAAAAAAAA+P9/AAAA/j8AAAAAAAAAAAAAAAAAAAD//wcAAPD/QwAAAACAIwAAAAAAAAAA8P9/AAAA/z8EAAAAAD8GIAAAAAAAAAD8/wMAAPD/cQAAAAD4ZwAAAAAAAAAAgP8/AAAA/w8HAAAAgP8HAAAAAAAAAAD4/wMAAOD/MAAAAAD//wEBAAAAAAAAgP8PAAAA/g8DAAAA+P8fAAAAAAAAAAD4PwAAAOB/EAAAAID//wMAAAAAAAAAgP8DAAAA/AMAAAAA+P9/AAAAAAAAAAD8HwAAAMA/AAAAAID//wcAAAAAAAAAwP8BAAAA+AEAAAAA8P9/AAAAAAAAAAD8DwAAAIAPAAAAAAAP/gMAAAAAAAAAwB8AAAAAAAAAAAAAEIAfAAEAAAAAAAD+AwAAAAAAAAAAAAAA8AEgAAAAAAAA4AcAAAAAAAAAAAAAAAAAAAYAAAAAAABeAAAAAAAAAAAAAAAAwAAwAAAAAAAAwAMAAAAAAAAAAAAAAAAIgAEAAAAAAAAeAAAAAAAAAAAAAAAAAAAMAAAAAAAA4AEAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAAAAAAAAAAABAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAB4AEDwn/8HAAAAAAAAAAAwAAAAAACA/P/h/////w8AAAAAAAAAwAcAAAD4////z///////PwAAAAAAHALwAACA//////////////8HAADw/y///wMAAP7/////////////HwAA+P///38AAID///////////////8AAPL/////BwAO////////////////DwAA8P////8HEPD//////////////z8AAOD/////////////////////////H/AfwP//////////////////////////////////////////////////////////////////////////////////////';
  const mb = Uint8Array.from(atob(MASK), c => c.charCodeAt(0));
  const isLand = (lat, lon) => {
    const i = ((Math.floor((lon + 180) / 2) % 180) + 180) % 180;
    const j = Math.min(89, Math.max(0, Math.floor((90 - lat) / 2)));
    const k = j * 180 + i; return (mb[k >> 3] >> (k & 7)) & 1;
  };

  /* Major cities with their real coordinates (lat, lon) */
  const CITIES = {
      NA: [[40.71, -74.01], [34.05, -118.24], [41.88, -87.63], [43.65, -79.38], [19.43, -99.13], [37.77, -122.42], [49.28, -123.12], [25.76, -80.19], [45.50, -73.57], [29.76, -95.37], [47.61, -122.33], [33.75, -84.39], [39.74, -104.99], [33.45, -112.07], [32.78, -96.80], [42.36, -71.06], [39.95, -75.17], [38.91, -77.04], [42.33, -83.05], [44.98, -93.27], [36.17, -115.14], [51.05, -114.07], [20.66, -103.35], [25.69, -100.32], [23.11, -82.37], [8.98, -79.52]],
      SA: [[-23.55, -46.63], [-34.60, -58.38], [-12.05, -77.04], [4.71, -74.07], [-33.45, -70.67], [-22.91, -43.17], [10.48, -66.90], [-0.18, -78.47], [-34.90, -56.16], [-8.05, -34.88], [-15.79, -47.88], [-12.97, -38.50], [-3.73, -38.53], [6.24, -75.58], [-2.19, -79.89], [-16.49, -68.12], [-25.26, -57.58], [-19.92, -43.94]],
      EU: [[51.51, -0.13], [48.86, 2.35], [52.52, 13.40], [40.42, -3.70], [41.90, 12.50], [54.69, 25.28], [52.23, 21.01], [52.37, 4.90], [59.33, 18.07], [50.45, 30.52], [41.01, 28.98],
           [38.72, -9.14], [53.35, -6.26], [59.91, 10.75], [55.68, 12.57], [50.08, 14.44], [48.21, 16.37], [47.50, 19.04], [41.39, 2.17], [45.46, 9.19], [37.98, 23.73], [60.17, 24.94], [56.95, 24.11], [48.14, 11.58], [50.85, 4.35], [47.38, 8.54], [44.43, 26.10], [53.55, 9.99], [50.11, 8.68], [45.76, 4.84], [43.30, 5.37], [53.48, -2.24], [55.95, -3.19], [41.15, -8.61], [37.39, -5.98], [40.85, 14.27], [50.06, 19.94], [42.70, 23.32], [44.79, 20.45], [59.44, 24.75], [57.71, 11.97]],
      AF: [[30.04, 31.24], [6.52, 3.38], [-1.29, 36.82], [-26.20, 28.05], [33.57, -7.59], [9.03, 38.74], [-4.32, 15.31], [14.72, -17.47], [5.60, -0.19], [36.75, 3.06], [-6.79, 39.21], [-33.92, 18.42], [5.36, -4.01], [0.35, 32.58], [-8.84, 13.23], [15.50, 32.56], [36.81, 10.18], [-29.86, 31.03], [12.00, 8.52], [-15.39, 28.32], [-17.83, 31.05], [31.63, -7.98]],
      AS: [[35.68, 139.69], [39.90, 116.41], [31.23, 121.47], [19.08, 72.88], [28.61, 77.21], [1.35, 103.82], [37.57, 126.98], [25.20, 55.27], [-6.21, 106.85], [13.76, 100.50],
           /* India */ [12.97, 77.59], [13.08, 80.27], [22.57, 88.36], [17.39, 78.49], [23.02, 72.57], [18.52, 73.86], [26.91, 75.79], [26.85, 80.95], [22.32, 114.17], [24.71, 46.68], [24.86, 67.01], [23.81, 90.41], [14.60, 120.98], [34.69, 135.50], [25.29, 51.53], [24.45, 54.38], [23.59, 58.41], [21.49, 39.19], [32.09, 34.78], [31.95, 35.93], [39.93, 32.86], [31.55, 74.34], [27.72, 85.32], [6.93, 79.86], [21.17, 72.83], [21.15, 79.09], [9.93, 76.27], [41.30, 69.24]],
      OC: [[-33.87, 151.21], [-37.81, 144.96], [-36.85, 174.76], [-31.95, 115.86], [-27.47, 153.03], [-34.93, 138.60], [-41.29, 174.78]]
    };
  const D_EXTRA = [
      [47.61, -122.33], [33.45, -112.07], [39.74, -104.99], [42.33, -83.05], [44.98, -93.27], [32.72, -117.16], [27.95, -82.46], [38.63, -90.20],
      [35.23, -80.84], [28.54, -81.38], [36.17, -115.14], [49.28, -123.12], [51.05, -114.07], [45.42, -75.70], [19.04, -98.21], [32.51, -117.04],
      [23.11, -82.37], [14.63, -90.51], [18.49, -69.93], [8.98, -79.52], [18.47, -66.11], [30.27, -97.74], [29.42, -98.49], [45.52, -122.68],
      [-8.05, -34.88], [-12.97, -38.50], [-3.73, -38.53], [-30.03, -51.23], [-25.43, -49.27], [-3.12, -60.02], [-1.46, -48.50], [-2.19, -79.89],
      [-0.18, -78.47], [3.45, -76.53], [-34.90, -56.16], [-25.26, -57.58], [-16.49, -68.12], [-17.78, -63.18], [-31.42, -64.18], [10.65, -71.64], [10.96, -74.80],
      [53.48, -2.24], [52.49, -1.89], [55.86, -4.25], [53.35, -6.26], [45.76, 4.84], [43.30, 5.37], [50.11, 8.68], [50.94, 6.96], [48.78, 9.18],
      [40.85, 14.27], [45.07, 7.69], [39.47, -0.38], [37.39, -5.98], [41.15, -8.61], [55.68, 12.57], [59.91, 10.75], [60.17, 24.94], [47.38, 8.54],
      [42.70, 23.32], [44.79, 20.45], [50.06, 19.94], [49.99, 36.23], [51.92, 4.48], [40.64, 22.94], [38.42, 27.14],
      [31.20, 29.92], [7.38, 3.95], [9.08, 7.40], [14.72, -17.47], [0.35, 32.58], [36.81, 10.18], [-29.86, 31.03], [-25.75, 28.19], [-15.39, 28.32],
      [-17.83, 31.05], [-4.04, 39.67], [4.05, 9.77], [3.85, 11.50], [6.69, -1.62], [12.64, -8.00], [12.37, -1.52], [-18.88, 47.51], [2.05, 45.32],
      [-25.97, 32.57], [-11.66, 27.48], [34.02, -6.84], [9.64, -13.58],
      [29.56, 106.55], [23.13, 113.26], [22.54, 114.06], [30.57, 104.07], [39.34, 117.36], [30.59, 114.31], [34.34, 108.94], [30.27, 120.16], [32.06, 118.80],
      [25.03, 121.57], [10.82, 106.63], [21.03, 105.85], [3.14, 101.69], [16.84, 96.17], [35.18, 129.08], [35.18, 136.91], [22.36, 91.78], [27.72, 85.32],
      [6.93, 79.86], [31.42, 73.08], [33.68, 73.05], [29.38, 47.99], [25.29, 51.53], [24.45, 54.38], [23.59, 58.41], [32.09, 34.78], [31.95, 35.93],
      [40.41, 49.87], [41.72, 44.79], [40.18, 44.51], [43.24, 76.89], [41.30, 69.24], [47.89, 106.91], [43.06, 141.35], [33.59, 130.40], [3.60, 98.67],
      [-7.25, 112.75], [-6.92, 107.62], [10.32, 123.89], [11.56, 104.92], [22.72, 75.86], [21.15, 79.09], [25.59, 85.14], [23.26, 77.41], [9.93, 76.27],
      [17.69, 83.22], [11.02, 76.96], [26.45, 80.33],
      [-31.95, 115.86], [-27.47, 153.03], [-36.85, 174.76], [-34.93, 138.60]
    ];
  const POOL = [...new Map([...Object.values(CITIES).flat(), ...D_EXTRA].map(c => [c.join(), c])).values()];

  /* never put coordinate labels over these regions (approximate outlines) */
  const noLabel = (lat, lon) =>
      (lat >= 55 && lon >= 28) || (lat >= 50 && lon >= 37) || (lat >= 45 && lon >= 36.5 && lon <= 50) ||         /* Russia (incl. the south) */
      (lat >= 43.3 && lat < 45 && lon >= 37.5 && lon <= 41.5 && !(lat < 43.6 && lon > 40)) ||                     /* Russia: Sochi coast */
      (lat >= 54.3 && lat <= 55.3 && lon >= 19.6 && lon <= 22.9) ||                                              /* Russia: Kaliningrad */
      (lat >= 42.5 && lon >= 130.6 && lon <= 135.5) || (lat >= 45.6 && lon >= 135.5) ||                         /* Russia: Far East (not Japan) */
      (lat >= 51.3 && lat <= 55.8 && lon >= 23.5 && lon <= 32.8 && !(lat > 53.9 && lon < 26.6)) ||                /* Belarus (keeps Vilnius) */
      (lat >= 25.3 && lat <= 39.8 && lon >= 44 && lon <= 63.3 && !(lat < 26.6 && lon > 51 && lon < 57) && !(lat < 31 && lon < 48.5)) ||        /* Iran (keeps UAE) */
      (lat >= 29 && lat <= 37.4 && lon >= 38.8 && lon <= 48.6 && !(lat < 30.1 && lon > 46.5)) ||                 /* Iraq (keeps Kuwait) */
      (lat >= 29.4 && lat <= 38.5 && lon >= 60.5 && lon <= 71.3) || (lat >= 36.5 && lat <= 38.5 && lon > 71.3 && lon <= 74.9) || /* Afghanistan (not Pakistan) */
      (lat >= 37.7 && lat <= 43.1 && lon >= 124.2 && lon <= 130.8);                                               /* North Korea */

  /* always-on pins, most famous first: when two would overlap, the later one is skipped.
     [lat, lon, name, country, metro population in millions (approx., UN urban agglomeration estimates), IANA time zone] */
  const FAMOUS = [
    [40.71, -74.01, 'New York', 'USA', 18.9, 'America/New_York'], [32.78, -96.80, 'Dallas', 'USA', 8.1, 'America/Chicago'],
[51.51, -0.13, 'London', 'UK', 9.6, 'Europe/London'],
    [48.86, 2.35, 'Paris', 'France', 11.2, 'Europe/Paris'], [35.68, 139.69, 'Tokyo', 'Japan', 37.1, 'Asia/Tokyo'],
    [-22.91, -43.17, 'Rio de Janeiro', 'Brazil', 13.7, 'America/Sao_Paulo'], [-33.87, 151.21, 'Sydney', 'Australia', 5.1, 'Australia/Sydney'],
    [30.04, 31.24, 'Cairo', 'Egypt', 22.6, 'Africa/Cairo'], [25.20, 55.27, 'Dubai', 'UAE', 3.0, 'Asia/Dubai'],
    [19.08, 72.88, 'Mumbai', 'India', 21.7, 'Asia/Kolkata'], [39.90, 116.41, 'Beijing', 'China', 21.8, 'Asia/Shanghai'],
    [34.05, -118.24, 'Los Angeles', 'USA', 12.5, 'America/Los_Angeles'], [19.43, -99.13, 'Mexico City', 'Mexico', 22.5, 'America/Mexico_City'],
    [-34.60, -58.38, 'Buenos Aires', 'Argentina', 15.5, 'America/Argentina/Buenos_Aires'], [-33.92, 18.42, 'Cape Town', 'South Africa', 4.9, 'Africa/Johannesburg'],
    [41.01, 28.98, 'Istanbul', 'Turkey', 15.8, 'Europe/Istanbul'], [1.35, 103.82, 'Singapore', 'Singapore', 6.0, 'Asia/Singapore'],
    [6.52, 3.38, 'Lagos', 'Nigeria', 15.9, 'Africa/Lagos'], [43.65, -79.38, 'Toronto', 'Canada', 6.4, 'America/Toronto']
  ];
  const PIN_FONT = '600 12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

  const cv = document.getElementById('map'), ctx = cv.getContext('2d');
  const MAP_COLOR = '#DDD7FF';
  const LAT0 = 80, LAT1 = -58;
  const TOP_SCATTER = 9; /* degrees of scattered dots above the map's top line */
  const ORIGIN = [40.71, -74.01]; /* opening animation spreads out from New York */
  const W_DELAY = 500, W_SPREAD = 2100, W_JIT = 380, REVEAL = W_SPREAD + W_JIT;
  const MONO = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const MAX_LABELS = 60, LW = 168; /* label box width incl. dot */
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, dpr = 1, k = 1, gap = 7, R = 2.5, pts = [], proj = null, cities = [], pins = [], lock = null;
  let t0 = 0, plan = [], nextSpawn = 0, dirty = false, last = 0, lastDraw = 0, cache = null, cacheOK = false;
  const ANN = [];
  const mouse = { x: -9999, y: -9999 };

  const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  const nearest = (lat, lon) => {
    if (lat > LAT0 || lat < LAT1) return null;
    const x = proj.mx + (lon + 180) / 360 * proj.Wm, y = proj.my + (LAT0 - lat) / (LAT0 - LAT1) * proj.Hm;
    let best = null, bd = (gap * 2.5) ** 2;
    for (const q of pts) { const d = (q.hx - x) ** 2 + (q.hy - y) ** 2; if (d < bd) { bd = d; best = q; } }
    return best;
  };

  const build = () => {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return false;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    /* the whole world always fits: limited by width or height, whichever is tighter, centered */
    const SPAN = LAT0 - LAT1 + TOP_SCATTER;
    const Wm = Math.min(W - 16, (H - 16) * 360 / SPAN), Hm = Wm * (LAT0 - LAT1) / 360;
    proj = { mx: (W - Wm) / 2, my: (H - Wm * SPAN / 360) / 2 + Wm * TOP_SCATTER / 360, Wm, Hm };
    /* original density (7px grid) on big screens; smaller maps get a proportionally finer grid, down to 2.4px */
    gap = Math.min(7, Math.max(2.4, Wm / 150)); k = gap / 7; R = 2.5 * k;
    pts = [];
    for (let j = 0; j * gap <= H; j++) {
      const y = gap / 2 + j * gap, lat = LAT0 - (y - proj.my) / Hm * (LAT0 - LAT1);
      if (lat > Math.min(89.9, LAT0 + TOP_SCATTER) || lat < LAT1) continue;
      for (let i = 0; i * gap < Wm; i++) {
        const x = proj.mx + gap / 2 + i * gap, lon = -180 + (x - proj.mx) / Wm * 360;
        /* g: clustered noise, so neighbouring dots reveal together as groups */
        const g = 0.65 * hash(Math.floor(i / 6), Math.floor(j / 6)) + 0.35 * hash(Math.floor(i / 3) + 101, Math.floor(j / 3) + 37);
        const top = Math.min(1, Math.max(0, (lat - LAT0) / TOP_SCATTER));
        if (top > 0 && 0.5 * Math.random() + 0.5 * g < top * 0.95) continue;
        if (isLand(lat, lon)) pts.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, g, t: 0 });
      }
    }
    if (!pts.length) return false;
    const o = nearest(...ORIGIN) || pts[0];
    let maxD = 1; for (const p of pts) maxD = Math.max(maxD, Math.hypot(p.hx - o.hx, p.hy - o.hy));
    for (const p of pts) p.t = Math.hypot(p.hx - o.hx, p.hy - o.hy) / maxD * W_SPREAD + p.g * W_JIT; /* scattered front */
    placePins();
    ANN.length = 0; cacheOK = false;
    return true;
  };

  /* pins: pill beside the pin head, right side preferred; if no pill fits, marker only (side 0);
     skip any that would still overlap or leave the screen. The visitor's pin goes first so it always wins. */
  const placePins = () => {
    const born = new Map(pins.map(f => [f.c, f.born])); /* re-placing keeps already-shown pins from blinking again */
    pins = []; lock = null; ctx.font = PIN_FONT;
    for (const c of visitor ? [visitor, ...FAMOUS] : FAMOUS) {
      const [lat, lon, name, country] = c, me = c === visitor;
      if (!me && noLabel(lat, lon)) continue;
      let p = nearest(lat, lon);
      if (!p && me) { /* off the dot grid (small island): a fixed point at the true spot */
        if (lat > LAT0 || lat < LAT1) continue;
        const x = proj.mx + (lon + 180) / 360 * proj.Wm, y = proj.my + (LAT0 - lat) / (LAT0 - LAT1) * proj.Hm;
        p = { hx: x, hy: y, x, y, t: REVEAL };
      }
      if (!p || (!me && pins.some(f => f.me && f.p === p))) continue; /* visitor in a famous city: one pin, theirs */
      const place = !country || name === country ? name : name + ', ' + country;
      const text = me ? 'You are here · ' + place : place, w = ctx.measureText(text).width + 16;
      for (const side of [1, -1, 0]) {
        const bx = side ? { x: side > 0 ? p.hx - 7 : p.hx - 16 - w, y: p.hy - 24, w: w + 23, h: 28 } : { x: p.hx - 7, y: p.hy - 24, w: 14, h: 28 };
        if (bx.x < 6 || bx.y < 6 || bx.x + bx.w > W - 6 || bx.y + bx.h > H - 6 || pins.some(f => hit(bx, f.box))) continue;
        pins.push({ p, c, me, text, w, side, box: bx, born: born.get(c) || 0 }); break;
      }
    }
    cities = POOL.map(([lat, lon]) => ({ lat, lon, p: nearest(lat, lon) }))
      .filter(c => c.p && !noLabel(c.lat, c.lon) && !pins.some(f => f.p === c.p));
    ANN.splice(0, ANN.length, ...ANN.filter(a => !pins.some(f => hit(box(a.c.p, a.side), f.box)))); /* drop labels under new pins */
  };

  /* visitor location: IP lookup (ipwho.is), else a guess from the device time zone. Same shape as FAMOUS rows. */
  /* time zone -> [lat, lon] for big zones not covered by FAMOUS (FAMOUS zones are matched below) */
  const ZONES = {
    'America/Chicago': [41.88, -87.63], 'America/Denver': [39.74, -104.99], 'America/Phoenix': [33.45, -112.07],
    'America/Vancouver': [49.28, -123.12], 'America/Sao_Paulo': [-23.55, -46.63], 'America/Bogota': [4.71, -74.07],
    'America/Lima': [-12.05, -77.04], 'America/Santiago': [-33.45, -70.67], 'America/Caracas': [10.48, -66.90],
    'Europe/Berlin': [52.52, 13.40], 'Europe/Madrid': [40.42, -3.70], 'Europe/Rome': [41.90, 12.50],
    'Europe/Amsterdam': [52.37, 4.90], 'Europe/Lisbon': [38.72, -9.14], 'Europe/Warsaw': [52.23, 21.01],
    'Europe/Stockholm': [59.33, 18.07], 'Europe/Kyiv': [50.45, 30.52], 'Europe/Kiev': [50.45, 30.52], 'Europe/Athens': [37.98, 23.73],
    'Europe/Moscow': [55.76, 37.62], 'Africa/Nairobi': [-1.29, 36.82], 'Asia/Seoul': [37.57, 126.98],
    'Asia/Jakarta': [-6.21, 106.85], 'Asia/Bangkok': [13.76, 100.50], 'Asia/Manila': [14.60, 120.98],
    'Asia/Karachi': [24.86, 67.01], 'Asia/Hong_Kong': [22.32, 114.17], 'Asia/Riyadh': [24.71, 46.68], 'Asia/Calcutta': [22.57, 88.36],
    'Australia/Melbourne': [-37.81, 144.96], 'Pacific/Auckland': [-36.85, 174.76]
  };
  let visitor = null;
  const zoneGuess = () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (ZONES[tz]) return [...ZONES[tz], tz.split('/').pop().replace(/_/g, ' ') + ' area', '', null, tz];
    const f = FAMOUS.find(c => c[5] === tz);
    return f ? [f[0], f[1], f[2] + ' area', f[3], null, tz] : null;
  };
  const locate = async () => {
    try {
      const r = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(5000) });
      const d = await r.json();
      if (d.success && Number.isFinite(d.latitude) && Number.isFinite(d.longitude))
        return Object.assign([d.latitude, d.longitude, d.city || d.region || 'Your area', d.country || '', null,
          (d.timezone && d.timezone.id) || Intl.DateTimeFormat().resolvedOptions().timeZone], { source: 'ip (ipwho.is)' });
    } catch (e) { /* blocked, offline or rate limited: fall back */ }
    const g = zoneGuess();
    return g && Object.assign(g, { source: 'time zone guess' });
  };

  /* during the opening, labels light up as the wave reaches each city (only ones not reached yet) */
  const makePlan = (now) => cities.map(c => ({ c, at: t0 + c.p.t + 100 + Math.random() * 200 }))
    .filter(x => x.at > now).sort((a, b) => a.at - b.at);

  const fmt = (lat, lon) => Math.abs(lat).toFixed(2) + '°' + (lat >= 0 ? 'N' : 'S') + ' ' + Math.abs(lon).toFixed(2) + '°' + (lon >= 0 ? 'E' : 'W');
  const box = (p, side) => ({ x: side > 0 ? p.hx - 4 : p.hx - LW + 4, y: p.hy - 12, w: LW, h: 24 });
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const placeLabel = (c, now) => {
    const p = c.p;
    if (ANN.length >= MAX_LABELS || ANN.some(a => a.c === c)) return;
    { const ex = (p.hx - W / 2) / (W * 0.40), ey = (p.hy - H / 2) / (H * (p.hy > H / 2 ? 0.24 : 0.38)); if (ex * ex + ey * ey > 1) return; } /* no labels far out in the corners */
    const free = (lb) => lb.x >= 6 && lb.y >= 24 && lb.x + lb.w <= W - 6 && lb.y + lb.h <= H - 6 &&
      !ANN.some(a => hit(lb, box(a.c.p, a.side))) && !pins.some(f => hit(lb, f.box));
    const side = free(box(p, 1)) ? 1 : free(box(p, -1)) ? -1 : 0;
    if (!side) return;
    /* no vertical lines of labels - keep labels in nearby rows clearly offset sideways */
    if (ANN.some(a => (Math.abs(a.c.p.hx - p.hx) < 34 && Math.abs(a.c.p.hy - p.hy) < 170) || (Math.abs(a.c.p.hy - p.hy) < 6 && Math.abs(a.c.p.hx - p.hx) < 120))) return;
    ANN.push({ c, side, born: now, life: 4000 + Math.random() * 6000 });
  };

  const tag = (x, y, text) => {
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = '#EFEBFF'; ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, tw + 10, 17, 8.5); else ctx.rect(x, y, tw + 10, 17);
    ctx.fill();
    ctx.fillStyle = '#5B3AD0'; ctx.fillText(text, x + 5, y + 12);
  };

  const draw = (now) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const t = now - t0, done = still || t >= REVEAL;
    if (done && !dirty && cacheOK) {
      /* perf: map fully shown and nothing moving, so copy a bitmap instead of redrawing every dot */
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(cache, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    } else {
      /* one path on the context itself, not a new Path2D per frame: those piled up in Chrome's native memory until the tab crashed */
      ctx.beginPath();
      for (const p of pts) if (done || t >= p.t) { ctx.moveTo(p.x + R, p.y); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); }
      ctx.fillStyle = MAP_COLOR; ctx.fill();
      if (done && !dirty) {
        cache = cache || document.createElement('canvas');
        cache.width = cv.width; cache.height = cv.height;
        cache.getContext('2d').drawImage(cv, 0, 0); cacheOK = true;
      }
    }
    /* pins appear (with a blink) when the opening wave reaches them, then stay; they follow their dot when pushed */
    ctx.font = PIN_FONT;
    for (const f of pins) {
      const p = f.p;
      if (!f.born) { if (!done && t < p.t) continue; f.born = now; }
      const age = now - f.born;
      ctx.globalAlpha = Math.min(1, age / 220) * (age < 260 && Math.floor(age / 65) % 2 ? 0.35 : 1);
      const x = Math.round(p.x), y = Math.round(p.y), hy = y - 12;
      const col = f.me ? (f === lock ? '#D865E3' : '#C23BD0') : (f === lock ? '#7660FF' : '#5B3AD0');
      if (f.me) { /* visitor pin: magenta, with a ring pulsing out from its spot */
        const ph = (now % 1600) / 1600, a = ctx.globalAlpha;
        ctx.globalAlpha = a * (1 - ph) * 0.6; ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, 4 + ph * 18, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = a;
      }
      ctx.fillStyle = col; ctx.beginPath(); /* teardrop pin, tip on the city dot */
      ctx.moveTo(x, y); ctx.arc(x, hy, 6, Math.PI / 2 + 1.1, Math.PI / 2 - 1.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x, hy, 2.2, 0, Math.PI * 2); ctx.fill();
      if (!f.side) continue; /* marker-only pin */
      const px = f.side > 0 ? x + 10 : x - 10 - f.w;
      ctx.fillStyle = col; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(px, hy - 10, f.w, 20, 10); else ctx.rect(px, hy - 10, f.w, 20);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.fillText(f.text, px + 8, hy + 4);
    }
    ctx.globalAlpha = 1;
    ctx.font = MONO;
    for (let i = ANN.length - 1; i >= 0; i--) {
      const a = ANN[i], age = now - a.born, p = a.c.p;
      if (age > a.life) { ANN.splice(i, 1); continue; }
      /* now and then a short blink, like the entrance */
      let idle = 1;
      if (age > 400 && a.life - age > 400) {
        if (!a.nb) a.nb = a.born + 900 + Math.random() * 2600;
        if (now > a.nb + 260) a.nb = now + 1400 + Math.random() * 3200;
        else if (now >= a.nb) idle = Math.floor((now - a.nb) / 65) % 2 ? 0.35 : 1;
      }
      const flick = idle * (age < 260 ? (Math.floor(age / 65) % 2 ? 0.35 : 1) : 1) *
                    (a.life - age < 260 ? (Math.floor((a.life - age) / 65) % 2 ? 1 : 0.35) : 1); /* blink out = blink in */
      ctx.globalAlpha = Math.min(1, age / 220) * flick;
      ctx.fillStyle = '#7660FF'; ctx.beginPath(); ctx.arc(p.x, p.y, R + 1, 0, Math.PI * 2); ctx.fill();
      const txt = fmt(a.c.lat, a.c.lon), tw = ctx.measureText(txt).width + 10;
      tag(a.side > 0 ? Math.round(p.x) + 9 : Math.round(p.x) - 9 - Math.round(tw), Math.round(p.y) - 8, txt); /* follows its dot when pushed */
      ctx.globalAlpha = 1;
    }
  };

  /* dots flee the cursor and spring back home */
  const physics = (n) => {
    const reach = 60 * k; let moving = false;
    for (let s = 0; s < n; s++) {
      moving = false;
      for (const p of pts) {
        /* the locked pin's dot springs to the cursor (pin head under the arrow); every other dot is pulled toward it */
        const locked = lock && lock.p === p, tx = locked ? mouse.x : p.hx, ty = locked ? mouse.y + 12 : p.hy;
        const dx = mouse.x - p.x, dy = mouse.y - p.y;
        if (!locked && Math.abs(dx) < reach && Math.abs(dy) < reach) {
          const d = Math.hypot(dx, dy);
          if (d < reach && d > 0.01) { const f = (1 - d / reach) * 0.7 * k; p.vx += dx / d * f; p.vy += dy / d * f; }
        }
        if (p.vx !== 0 || p.vy !== 0 || p.x !== tx || p.y !== ty) {
          const s = locked ? 0.2 : 0.045;
          p.vx += (tx - p.x) * s; p.vy += (ty - p.y) * s;
          p.vx *= 0.84; p.vy *= 0.84; p.x += p.vx; p.y += p.vy;
          if (Math.abs(p.vx) + Math.abs(p.vy) < 0.004 && Math.abs(tx - p.x) + Math.abs(ty - p.y) < 0.02) { p.x = tx; p.y = ty; p.vx = p.vy = 0; }
          else moving = true;
        }
      }
    }
    return moving;
  };

  const step = (now) => {
    const dt = last ? Math.min(100, now - last) : 16.7; last = now;
    if (dirty) dirty = physics(Math.max(1, Math.min(8, Math.round(dt / 16.7 * 2))));
    while (plan.length && plan[0].at <= now) placeLabel(plan.shift().c, now);
    /* after the opening, labels keep coming and going at random cities */
    if (now - t0 >= REVEAL && now >= nextSpawn && cities.length) {
      placeLabel(cities[Math.floor(Math.random() * cities.length)], now);
      nextSpawn = now + 150 + Math.random() * 250;
    }
    if (dirty || now - lastDraw >= 33) { draw(now); lastDraw = now; } /* labels at ~30fps */
    requestAnimationFrame(step);
  };

  /* pin under the cursor: the visible pin whose head (at rest) is closest, within 34px */
  const pinAt = (x, y) => {
    let best = null, bd = 34 * 34;
    for (const f of pins) { const d = (f.p.hx - x) ** 2 + (f.p.hy - 12 - y) ** 2; if (f.born && d < bd) { bd = d; best = f; } }
    return best;
  };

  /* info card for a famous city; local time ticks every second while it is open */
  const card = document.getElementById('card');
  let cardTimer = 0;
  const closeCard = () => { card.hidden = true; clearInterval(cardTimer); };
  const openCard = (f) => {
    const [lat, lon, name, country, pop, tz] = f.c;
    const zone = (o) => new Intl.DateTimeFormat('en-US', { timeZone: tz, ...o }).format(new Date());
    card.querySelector('.c-name').textContent = name;
    card.querySelector('.c-country').textContent = f.me ? (country ? country + ' · you are here' : 'you are here') : country;
    card.querySelector('.c-coord').textContent = fmt(lat, lon);
    card.querySelector('.c-pop').textContent = pop ? '~' + pop.toFixed(1) + ' million (metro)' : '—';
    card.querySelector('.c-tz').textContent = tz.replace(/_/g, ' ') + ' (' + zone({ timeZoneName: 'shortOffset' }).split(', ').pop().replace('GMT', 'UTC').replace('-', '−') + ')'; /* true minus: no line break */
    const tick = () => { card.querySelector('.c-time').textContent = zone({ weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
    tick(); clearInterval(cardTimer); cardTimer = setInterval(tick, 1000);
    card.hidden = false;
    /* beside the pin, flipped left / clamped so it stays on screen */
    const cw = card.offsetWidth, ch = card.offsetHeight, hx = f.p.hx, hy = f.p.hy - 12;
    const left = hx + 20 + cw <= W - 8 ? hx + 20 : Math.max(8, hx - 20 - cw);
    card.style.left = left + 'px';
    card.style.top = Math.min(H - ch - 8, Math.max(8, hy - ch / 2)) + 'px';
  };
  card.querySelector('.c-close').addEventListener('click', closeCard);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCard(); });

  const now0 = performance.now();
  t0 = still ? -Infinity : now0 + W_DELAY;
  if (!build()) return;
  locate().then((v) => {
    if (!v) { console.log('[map] visitor location: unknown (IP lookup failed and time zone not recognised)'); return; }
    console.log('[map] visitor location:', { city: v[2], country: v[3] || '(unknown)', lat: v[0], lon: v[1], timeZone: v[5], source: v.source });
    visitor = v; placePins(); dirty = true; if (still) draw(performance.now());
  });
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; dirty = true;
    lock = e.target.closest('#card') ? null : pinAt(mouse.x, mouse.y);
    document.body.style.cursor = lock ? 'pointer' : '';
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; lock = null; dirty = true; });
  addEventListener('pointerdown', (e) => {
    if (e.button > 0 || e.target.closest('#card, a')) return;
    const f = pinAt(e.clientX, e.clientY);
    if (f) { openCard(f); return; }
    closeCard();
    if (still) return;
    const qx = e.clientX, qy = e.clientY, rad = 240 * 0.9 * k; /* click elsewhere: shockwave */
    for (const p of pts) {
      const dx = p.x - qx, dy = p.y - qy; if (Math.abs(dx) > rad || Math.abs(dy) > rad) continue;
      const d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / rad) * 22 * k; p.vx += dx / d * f; p.vy += dy / d * f;
    }
    dirty = true;
  });
  if (still) { draw(now0); addEventListener('resize', () => { closeCard(); if (build()) draw(performance.now()); }, { passive: true }); return; }
  plan = makePlan(now0);
  addEventListener('resize', () => { closeCard(); lock = null; if (build()) { plan = makePlan(performance.now()); dirty = true; } }, { passive: true });
  requestAnimationFrame(step);
})();
