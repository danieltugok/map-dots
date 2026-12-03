/* One-time converter: world-atlas countries-50m.json (Natural Earth 1:50m, public domain; world-atlas is ISC)
   -> data/world-<mode>.js, one file per mode, loaded by world.html.
   Continents use a Lambert azimuthal equal-area projection centred on the continent; "world" uses Equal Earth.
   Countries outside the mode (and territories like Greenland) are written as `context`: drawn, not asked.

   Usage:
     curl -sSfL https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json -o countries-50m.json
     node tools/build-world.mjs countries-50m.json data
*/
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [src, outDir] = process.argv.slice(2);
if (!src || !outDir) { console.error('usage: node build-world.mjs <countries-50m.json> <output dir>'); process.exit(1); }
const topo = JSON.parse(readFileSync(src, 'utf8'));

/* playable countries per continent, by world-atlas name (UN members + Vatican, Palestine, Kosovo, Taiwan) */
const CONT = {
  africa: 'Algeria|Angola|Benin|Botswana|Burkina Faso|Burundi|Cabo Verde|Cameroon|Central African Rep.|Chad|Comoros|Congo|Dem. Rep. Congo|Côte d\'Ivoire|Djibouti|Egypt|Eq. Guinea|Eritrea|eSwatini|Ethiopia|Gabon|Gambia|Ghana|Guinea|Guinea-Bissau|Kenya|Lesotho|Liberia|Libya|Madagascar|Malawi|Mali|Mauritania|Mauritius|Morocco|Mozambique|Namibia|Niger|Nigeria|Rwanda|São Tomé and Principe|Senegal|Seychelles|Sierra Leone|Somalia|South Africa|S. Sudan|Sudan|Tanzania|Togo|Tunisia|Uganda|Zambia|Zimbabwe',
  asia: 'Afghanistan|Armenia|Azerbaijan|Bahrain|Bangladesh|Bhutan|Brunei|Cambodia|China|Cyprus|Georgia|India|Indonesia|Iran|Iraq|Israel|Japan|Jordan|Kazakhstan|Kuwait|Kyrgyzstan|Laos|Lebanon|Malaysia|Maldives|Mongolia|Myanmar|Nepal|North Korea|Oman|Pakistan|Palestine|Philippines|Qatar|Saudi Arabia|Singapore|South Korea|Sri Lanka|Syria|Taiwan|Tajikistan|Thailand|Timor-Leste|Turkey|Turkmenistan|United Arab Emirates|Uzbekistan|Vietnam|Yemen',
  europe: 'Albania|Andorra|Austria|Belarus|Belgium|Bosnia and Herz.|Bulgaria|Croatia|Czechia|Denmark|Estonia|Finland|France|Germany|Greece|Hungary|Iceland|Ireland|Italy|Kosovo|Latvia|Liechtenstein|Lithuania|Luxembourg|Malta|Moldova|Monaco|Montenegro|Netherlands|Macedonia|Norway|Poland|Portugal|Romania|Russia|San Marino|Serbia|Slovakia|Slovenia|Spain|Sweden|Switzerland|Ukraine|United Kingdom|Vatican',
  'north-america': 'Canada|United States of America|Mexico|Guatemala|Belize|Honduras|El Salvador|Nicaragua|Costa Rica|Panama|Cuba|Jamaica|Haiti|Dominican Rep.|Bahamas|Antigua and Barb.|Barbados|Dominica|Grenada|St. Kitts and Nevis|Saint Lucia|St. Vin. and Gren.|Trinidad and Tobago',
  'south-america': 'Argentina|Bolivia|Brazil|Chile|Colombia|Ecuador|Guyana|Paraguay|Peru|Suriname|Uruguay|Venezuela',
  oceania: 'Australia|Fiji|Kiribati|Marshall Is.|Micronesia|Nauru|New Zealand|Palau|Papua New Guinea|Samoa|Solomon Is.|Tonga|Tuvalu|Vanuatu',
};
const RENAME = {
  'Central African Rep.': 'Central African Republic', 'Congo': 'Republic of the Congo', 'Dem. Rep. Congo': 'DR Congo',
  'Eq. Guinea': 'Equatorial Guinea', 'eSwatini': 'Eswatini', 'São Tomé and Principe': 'São Tomé and Príncipe', 'S. Sudan': 'South Sudan',
  'Bosnia and Herz.': 'Bosnia and Herzegovina', 'Macedonia': 'North Macedonia', 'Vatican': 'Vatican City',
  'United States of America': 'United States', 'Dominican Rep.': 'Dominican Republic', 'Antigua and Barb.': 'Antigua and Barbuda',
  'St. Kitts and Nevis': 'Saint Kitts and Nevis', 'St. Vin. and Gren.': 'Saint Vincent and the Grenadines',
  'Marshall Is.': 'Marshall Islands', 'Solomon Is.': 'Solomon Islands',
};
const MERGE = { 'Somaliland': 'Somalia', 'N. Cyprus': 'Cyprus' }; /* shown as part of the UN member state */

/* modes: projection centre, the lon/lat box whose playable land sets the frame, small-state click targets (display names) */
const MODES = {
  europe: { c: [15, 52], box: [-25, 34, 45, 71.5], small: ['Andorra', 'Monaco', 'Liechtenstein', 'San Marino', 'Vatican City', 'Malta', 'Luxembourg'] },
  africa: { c: [17, 2], box: [-26, -36, 60, 38], left: ['Cabo Verde', 'Gambia', 'São Tomé and Príncipe'], small: ['Seychelles', 'Comoros', 'Mauritius'] },
  asia: { c: [88, 28], box: [25, -12, 150, 56], left: ['Lebanon', 'Israel', 'Palestine', 'Bahrain', 'Qatar', 'Maldives'], small: ['Brunei', 'Singapore'] },
  'north-america': { c: [-100, 45], box: [-170, 6, -52, 84], small: ['Saint Kitts and Nevis', 'Antigua and Barbuda', 'Dominica', 'Saint Lucia', 'Barbados', 'Saint Vincent and the Grenadines', 'Grenada', 'Trinidad and Tobago'] },
  'south-america': { c: [-60, -20], box: [-82, -56, -34, 13], small: [] },
  oceania: { c: [160, -15], box: [110, -48, 195, 16], small: ['Palau', 'Micronesia', 'Marshall Islands', 'Nauru', 'Kiribati', 'Tuvalu', 'Solomon Islands', 'Samoa', 'Tonga'] },
  world: { box: [-180, -60, 180, 84], small: [] },
};

/* TopoJSON arcs: delta-encoded integers -> lon/lat */
const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;
const arcs = topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
const ring = (ids) => ids.flatMap((i, n) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; return n ? a.slice(1) : a; });

/* country name -> list of polygons (each a list of rings of [lon, lat]) */
const continentOf = new Map();
for (const [k, v] of Object.entries(CONT)) for (const n of v.split('|')) continentOf.set(n, k);
const countries = new Map();
for (const g of topo.objects.countries.geometries) {
  const atlas = MERGE[g.properties.name] || g.properties.name;
  if (atlas === 'Antarctica' || !g.arcs) continue;
  const polys = (g.type === 'Polygon' ? [g.arcs] : g.arcs).map((p) => p.map(ring));
  if (!countries.has(atlas)) countries.set(atlas, { name: RENAME[atlas] || atlas, cont: continentOf.get(atlas) || '', polys: [] });
  countries.get(atlas).polys.push(...polys);
}
/* Tuvalu is not in the 1:50m data: its islands, from Natural Earth 1:10m admin-0 countries (public domain) */
const TUVALU = [[[[179.1913,-8.5421],[179.2,-8.5296],[179.2041,-8.519],[179.2023,-8.5097],[179.1981,-8.4978],[179.1975,-8.4815],[179.1994,-8.4606],[179.2064,-8.4741],[179.2072,-8.4985],[179.2155,-8.5113],[179.2175,-8.5206],[179.2097,-8.53],[179.1913,-8.5421]]],[[[178.3805,-8.07],[178.3733,-8.069],[178.3755,-8.0561],[178.3831,-8.0392],[178.3906,-8.0265],[178.3805,-8.07]]],[[[177.1526,-7.1974],[177.1524,-7.1951],[177.1504,-7.1904],[177.1501,-7.1882],[177.153,-7.195],[177.1533,-7.1992],[177.1526,-7.2003],[177.1526,-7.1974]]],[[[176.3143,-6.3023],[176.3192,-6.2892],[176.3229,-6.2888],[176.3224,-6.2951],[176.3143,-6.3023]]],[[[177.3441,-6.121],[177.3399,-6.1145],[177.3381,-6.111],[177.3372,-6.1082],[177.3488,-6.1105],[177.3566,-6.1145],[177.3563,-6.1187],[177.3441,-6.121]]],[[[176.1353,-5.6928],[176.1253,-5.6791],[176.1299,-5.6775],[176.1404,-5.6872],[176.1484,-5.7067],[176.1353,-5.6928]]],[[[179.9067,-9.3993],[179.9061,-9.4186],[179.9053,-9.4207],[179.9041,-9.4005],[179.8986,-9.3868],[179.9012,-9.388],[179.9067,-9.3993]]],[[[179.8678,-9.3432],[179.8733,-9.3469],[179.8784,-9.3608],[179.877,-9.363],[179.8718,-9.3502],[179.8674,-9.3443],[179.8678,-9.3432]]],[[[178.6828,-7.4915],[178.668,-7.4636],[178.6652,-7.454],[178.6883,-7.4744],[178.6911,-7.4754],[178.6934,-7.484],[178.6941,-7.4938],[178.6914,-7.4986],[178.6828,-7.4915]]]];
if (!countries.has('Tuvalu')) countries.set('Tuvalu', { name: 'Tuvalu', cont: 'oceania', polys: TUVALU });
const missing = [...continentOf.keys()].filter((n) => !countries.has(n));
if (missing.length) console.warn('not in the data, skipped:', missing.join(', '));

const R = Math.PI / 180;
/* Lambert azimuthal equal-area around (lon0, lat0); null for points too far round the globe */
const laea = ([lon0, lat0]) => ([lon, lat]) => {
  const l = (lon - lon0) * R, p = lat * R, p0 = lat0 * R;
  const cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
  if (cosc < -0.2) return null;
  const k = Math.sqrt(2 / (1 + cosc));
  return [k * Math.cos(p) * Math.sin(l), -k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l))];
};
/* Equal Earth, centred on 11°E so the cut runs at 169°W (keeps Chukotka with Russia, Fiji/Samoa/Tonga together) */
const equalEarth = ([lon, lat]) => {
  let l = lon - 11; if (l < -180) l += 360;
  const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
  const th = Math.asin(M * Math.sin(lat * R)), t2 = th * th, t6 = t2 * t2 * t2;
  return [(2 * Math.sqrt(3) * l * R * Math.cos(th)) / (3 * (9 * A4 * t6 * t2 + 7 * A3 * t6 + 3 * A2 * t2 + A1)),
    -th * (A4 * t6 * t2 + A3 * t6 + A2 * t2 + A1)];
};
const inBox = ([lon, lat], [w, s, e, n]) => { if (lon < w) lon += 360; return lon >= w && lon <= e && lat >= s && lat <= n; };

const ringStats = (pts) => {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [x0, y0] = pts[j], [x1, y1] = pts[i], f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  }
  return a ? { area: Math.abs(a / 2), cx: cx / (3 * a), cy: cy / (3 * a) }
    : { area: 0, cx: pts.reduce((t, p) => t + p[0], 0) / pts.length, cy: pts.reduce((t, p) => t + p[1], 0) / pts.length };
};

const SIZE = 2000; /* longer side of each mode's coordinate space; paths use whole units (relative moves) */
/* a ring as an SVG path at precision 1/q: absolute move, then relative line deltas; null if it collapses to under 3 points */
const encode = (pts, q) => {
  const r = []; for (const [x, y] of pts) { const p = [Math.round(x * q), Math.round(y * q)]; const l = r[r.length - 1]; if (!l || l[0] !== p[0] || l[1] !== p[1]) r.push(p); }
  if (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r.pop();
  if (r.length < 3) return null;
  const f = (v) => String(v / q).replace(/^(-?)0\./, '$1.');
  let s = 'M' + f(r[0][0]) + ' ' + f(r[0][1]) + 'l';
  for (let i = 1; i < r.length; i++) { const dx = f(r[i][0] - r[i - 1][0]), dy = f(r[i][1] - r[i - 1][1]); s += (i > 1 && dx[0] !== '-' ? ' ' : '') + dx + (dy[0] === '-' ? '' : ' ') + dy; }
  return { s: s + 'z', pts: r.map(([x, y]) => [x / q, y / q]) };
};

const counts = {};
for (const [mode, m] of Object.entries(MODES)) {
  const proj = m.c ? laea(m.c) : equalEarth;
  const playable = (c) => (mode === 'world' ? !!c.cont : c.cont === mode);
  /* project everything; drop polygons with a point too far round the globe */
  const items = [...countries.values()].map((c) => ({ ...c, play: playable(c),
    pp: c.polys.map((poly) => { const rs = poly.map((r) => r.map(proj)); return rs.some((r) => r.some((p) => !p)) ? null : { rs, ll: poly[0] }; }).filter(Boolean) }));
  /* frame: bounding box of playable land inside the mode's lon/lat box, plus a margin */
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of items) if (c.play) for (const p of c.pp) p.rs[0].forEach((pt, i) => {
    if (!inBox(p.ll[i], m.box)) return;
    x0 = Math.min(x0, pt[0]); x1 = Math.max(x1, pt[0]); y0 = Math.min(y0, pt[1]); y1 = Math.max(y1, pt[1]);
  });
  const pad = 0.02 * Math.max(x1 - x0, y1 - y0); x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  const k = SIZE / Math.max(x1 - x0, y1 - y0), W = Math.round((x1 - x0) * k), H = Math.round((y1 - y0) * k);
  const toMap = ([x, y]) => [(x - x0) * k, (y - y0) * k];

  const states = [], context = [];
  for (const c of items) {
    /* keep only pieces that reach into the frame */
    const pieces = c.pp.map((p) => p.rs.map((r) => r.map(toMap))).filter((rs) => rs[0].some(([x, y]) => x >= -20 && x <= W + 20 && y >= -20 && y <= H + 20));
    if (!pieces.length) { if (c.play) throw new Error(mode + ': ' + c.name + ' is outside the frame'); continue; }
    const enc = (q) => pieces.map((rs) => rs.map((r) => encode(r, q)).filter(Boolean)).filter((rs) => rs.length);
    let e = enc(1);
    if (!e.length) { if (!c.play) continue; e = enc(20); } /* tiny island state: keep it at finer precision */
    const all = e.flat(), pts = all.flatMap((r) => r.pts);
    const bb = [0, 1].flatMap((i) => [Math.min(...pts.map((p) => p[i])), Math.max(...pts.map((p) => p[i]))]);
    const box = [bb[0], bb[2], bb[1], bb[3]].map((v) => Math.round(v * 10) / 10);
    const path = all.map((r) => r.s).join('');
    if (!c.play) { context.push({ path, bb: box }); continue; }
    const big = e.map((rs) => ringStats(rs[0].pts)).sort((a, b) => b.area - a.area)[0];
    states.push({ name: c.name, path, bb: box, cx: Math.round(big.cx * 10) / 10, cy: Math.round(big.cy * 10) / 10 });
  }
  states.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  for (const n of [...m.small, ...(m.left || [])]) if (!states.some((s) => s.name === n)) throw new Error(mode + ': small state ' + n + ' not found');
  counts[mode] = states.length;
  const js = '/* Generated by tools/build-world.mjs from world-atlas@2.0.2 countries-50m.json (Natural Earth, public domain). Do not edit. */\n' +
    'window.WORLD_QUIZ = ' + JSON.stringify({ mode, width: W, height: H, small: m.small, smallLeft: m.left || [], states, context }) + ';\n';
  writeFileSync(join(outDir, 'world-' + mode + '.js'), js);
  console.log(mode.padEnd(14), String(states.length).padStart(3), 'countries,', String(context.length).padStart(3), 'context,', W + 'x' + H + ',', (js.length / 1024).toFixed(0), 'KB');
}
console.log('counts for api/scores.php:', JSON.stringify(counts));
