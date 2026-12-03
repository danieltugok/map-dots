(() => {
  /* "Find the state": a state name is shown, the player clicks it on a dot map.
     Each page sets window.QUIZ before loading this script:
       { game: scoreboard id, states: [{ name, path, cx, cy, bb? }], width, height: the shapes' coordinate space,
         small / smallLeft: names that get an offshore click target right / left of the map, targetShift: nudge for those columns (map units),
         context: [{ path, bb }] land drawn for orientation but never asked (neighbouring countries, territories),
         zoom: true to allow wheel / pinch / drag / buttons zoom and pan; offshore targets then stay fixed on screen } */
  const Q = window.QUIZ, SRC = Q.states, MW = Q.width, MH = Q.height;
  const COL = { land: '#EEEAFF', open: '#DDD7FF', hover: '#C9C0FF', first: '#5B3AD0', later: '#7660FF', revealed: '#E3A3EC', wrong: '#C23BD0' };
  const MAX_TRIES = 3, WAVE = 420; /* ms for a state to fill from the click point */
  const PILL_FONT = '600 12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* states too small to click comfortably get an extra target in a column right of the map, tied to them by a dotted line */
  const SMALL = Q.small || [], SMALL_L = Q.smallLeft || [];
  const TGT_R = 12; /* target radius, px */

  const cv = document.getElementById('map'), ctx = cv.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const bar = document.querySelector('.bar');

  /* status: 0 open, 1 found first try, 2 found after misses, 3 revealed */
  const bbox = (s) => { /* from the data if given (needed for relative path commands), else from absolute M/L coordinates */
    if (s.bb) return s.bb;
    const nums = s.path.match(/-?\d+(\.\d+)?/g).map(Number);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < nums.length; i += 2) { x0 = Math.min(x0, nums[i]); x1 = Math.max(x1, nums[i]); y0 = Math.min(y0, nums[i + 1]); y1 = Math.max(y1, nums[i + 1]); }
    return [x0, y0, x1, y1];
  };
  const states = SRC.map((s) => ({ name: s.name, path: new Path2D(s.path), cx: s.cx, cy: s.cy, bb: bbox(s), dots: [], status: 0, t0: 0, ox: 0, oy: 0, blink: 0 }));
  const land = (Q.context || []).map((s) => ({ path: new Path2D(s.path), bb: bbox(s) }));
  const inside = (s, mx, my) => mx >= s.bb[0] && mx <= s.bb[2] && my >= s.bb[1] && my <= s.bb[3] && hit.isPointInPath(s.path, mx, my);

  /* view: map unit -> screen is (ox + x * sc, oy + y * sc). The dots are laid out for the view at the last build (bsc, box, boy);
     while zooming or panning they are just scaled/moved, and rebuilt for the new view once the gesture pauses. */
  const ZOOM = !!Q.zoom, MAX_ZOOM = 12;
  let W = 0, H = 0, dpr = 1, sc = 1, ox = 0, oy = 0, bsc = 1, box = 0, boy = 0, fitSc = 1, fitted = false;
  let gap = 6, R = 2, leaders = [], landDots = [];
  let queue = [], tries = 0, hover = -1, pill = null, started = 0, ended = 0, done = false;
  const toScreen = (x, y) => [box + x * bsc, boy + y * bsc]; /* in dot (built) space */
  const toBuilt = (x, y) => [box + (x - ox) * bsc / sc, boy + (y - oy) * bsc / sc]; /* screen point -> dot space */

  /* state index under a point in dot space: offshore target, a dot-sized state's own dot, exact shape test,
     else the nearest state within 14px (coasts) */
  const hit = document.createElement('canvas').getContext('2d');
  const nearest = (x, y, r, ok) => {
    let best = -1, bd = r * r;
    states.forEach((s, i) => { const d = (s.lx - x) ** 2 + (s.ly - y) ** 2; if (ok(s) && d < bd) { bd = d; best = i; } });
    return best;
  };
  const stateAt = (x, y) => {
    const sx = ox + (x - box) * sc / bsc, sy = oy + (y - boy) * sc / bsc; /* offshore targets are fixed on screen, not on the map */
    for (let i = 0; i < states.length; i++) {
      const t = states[i].target;
      if (t && (t.x - sx) ** 2 + (t.y - sy) ** 2 <= (TGT_R + 4) ** 2) return i;
    }
    const tiny = nearest(x, y, Math.max(4, gap * 0.6), (s) => s.tiny); /* only on the dot itself: a microstate's dot sits on its big neighbour */
    if (tiny >= 0) return tiny;
    const mx = (x - box) / bsc, my = (y - boy) / bsc;
    for (let i = 0; i < states.length; i++) if (inside(states[i], mx, my)) return i;
    return nearest(x, y, 14, () => true);
  };

  const build = () => {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const top = bar.getBoundingClientRect().bottom + 16;
    const laneR = SMALL.length ? 2 * TGT_R + 12 : 0, laneL = SMALL_L.length ? 2 * TGT_R + 12 : 0; /* strips beside the map for small-state targets */
    fitSc = Math.min((W - 32 - laneL - laneR) / MW, (H - top - 16) / MH);
    if (!ZOOM || !fitted || sc <= fitSc) { /* fit the whole map; a zoomed-in view survives resizes (phone URL bars resize all the time) */
      sc = fitSc; ox = laneL + (W - MW * sc - laneL - laneR) / 2; oy = top + (H - top - 16 - MH * sc) / 2; fitted = true;
    }
    bsc = sc; box = ox; boy = oy;
    gap = Math.min(6, Math.max(2.4, MW * sc / 170)); R = 2.5 * gap / 7;
    /* which state each grid dot falls in; the grid covers the whole screen, so land around the frame (Russia east of Europe) runs to the edges */
    const grid = new Map();
    for (const s of states) { s.dots = []; s.target = null; }
    landDots = [];
    for (let j = -Math.ceil(oy / gap), y = oy + gap / 2 + j * gap; y < H; j++, y += gap) {
      for (let i = -Math.ceil(ox / gap), x = ox + gap / 2 + i * gap; x < W; i++, x += gap) {
        const mx = (x - ox) / sc, my = (y - oy) / sc;
        let k = states.findIndex((s) => inside(s, mx, my));
        if (k < 0) { const c = land.findIndex((s) => inside(s, mx, my)); if (c < 0) continue; k = states.length + c; }
        const d = { x, y, i, j, k, edge: false };
        grid.set(i + ',' + j, d); (k < states.length ? states[k].dots : landDots).push(d);
      }
    }
    /* borders between states: one row of smaller dots (only the dot on the left/top side of a border shrinks),
       so outlines show without drawing lines; coasts stay full */
    for (const d of grid.values()) {
      d.edge = [[1, 0], [0, 1]].some(([a, b]) => { const n = grid.get((d.i + a) + ',' + (d.j + b)); return n && n.k !== d.k; });
    }
    /* a state too small for the grid still gets one dot, so it is visible and clickable */
    for (const s of states) if (!s.dots.length) { const [x, y] = toScreen(s.cx, s.cy); s.dots.push({ x, y, edge: false }); }
    /* label point: the state's dot nearest the middle of its dots on screen (keeps Russia's "is here" in Europe on the Europe map) */
    for (const s of states) {
      const n = s.dots.length, mx = s.dots.reduce((t, d) => t + d.x, 0) / n, my = s.dots.reduce((t, d) => t + d.y, 0) / n;
      const d = s.dots.reduce((b, d) => ((d.x - mx) ** 2 + (d.y - my) ** 2 < (b.x - mx) ** 2 + (b.y - my) ** 2 ? d : b));
      s.lx = d.x; s.ly = d.y; s.tiny = n <= 2;
    }
    /* offshore targets: a disc of dots per small state, stacked top-to-bottom in the same order as the states,
       with a clear gap between discs however small the map is. Their dots join the state's own, so colours, blinks and waves match. */
    const m = Math.floor(TGT_R / gap);
    leaders = [];
    const column = (names, side) => {
      const small = names.map((n) => states.find((s) => s.name === n)).filter(Boolean).sort((a, b) => a.ly - b.ly);
      if (!small.length) return;
      /* beside the map, but never off screen when zoomed in; on the right, clear of the zoom buttons */
      const step = Math.max(2 * TGT_R + 14, Math.min(24 * sc, 60)), tx = side > 0 ? Math.min(ox + MW * sc + TGT_R + 4, W - TGT_R - 10) : Math.max(ox - TGT_R - 4, TGT_R + 10);
      const bottom = H - 8 - (ZOOM && side > 0 ? 150 : 0);
      const mid = Math.min(bottom - TGT_R - (small.length - 1) / 2 * step, Math.max(top + TGT_R + (small.length - 1) / 2 * step,
        small.reduce((t, s) => t + s.ly, 0) / small.length + (Q.targetShift || 0) * sc)); /* keep the column on screen */
      small.forEach((s, n) => {
        const ty = mid + (n - (small.length - 1) / 2) * step;
        s.target = { x: tx, y: ty }; s.tiny = false;
        for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) {
          if ((a * a + b * b) * gap * gap <= TGT_R * TGT_R) s.dots.push({ x: tx + a * gap, y: ty + b * gap, edge: false, disc: true });
        }
        leaders.push({ k: states.indexOf(s), x0: tx - side * (TGT_R + 3), y0: ty, x1: s.lx, y1: s.ly });
      });
    };
    column(SMALL, 1); column(SMALL_L, -1); dirty = true;
    /* clear a halo of land around each disc so it reads as a button, not as more land */
    const discs = states.filter((s) => s.target).map((s) => s.target);
    const clear = (d) => d.disc || !discs.some((t) => (d.x - t.x) ** 2 + (d.y - t.y) ** 2 < (TGT_R + 7) ** 2);
    if (discs.length) { landDots = landDots.filter(clear); for (const s of states) s.dots = s.dots.filter(clear); }
  };

  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmtTime = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const count = (st) => states.filter((s) => s.status === st).length;

  const updateBar = () => {
    const cur = states[queue[0]];
    $('find').textContent = cur ? cur.name : '—';
    $('tries').textContent = cur ? '●'.repeat(MAX_TRIES - tries) + '○'.repeat(tries) : '';
    $('tries').setAttribute('aria-label', (MAX_TRIES - tries) + ' tries left');
    $('progress').textContent = (states.length - queue.length) + ' / ' + states.length;
    $('skip').disabled = queue.length < 2;
  };

  const start = () => {
    for (const s of states) { s.status = 0; s.blink = 0; }
    queue = shuffle(states.map((_, i) => i)); tries = 0; pill = null; done = false;
    started = performance.now(); ended = 0;
    $('end').hidden = true; updateBar(); dirty = true;
  };

  const finish = () => {
    done = true; ended = performance.now();
    const first = count(1);
    $('end-title').textContent = first === states.length ? 'Perfect! All ' + first + ' on the first try' : 'Done!';
    $('r-first').textContent = first;
    $('r-later').textContent = count(2);
    $('r-revealed').textContent = count(3);
    $('r-time').textContent = fmtTime(ended - started);
    result = { first, later: count(2), revealed: count(3), timeMs: Math.round(ended - started) };
    savedId = 0; $('save-btn').disabled = false; $('save-msg').textContent = '';
    try { $('name').value = localStorage.getItem(NAME_KEY) || ''; } catch (e) { /* storage blocked: just start empty */ }
    $('end').hidden = false; $('name').focus();
    loadBoard();
  };

  /* scoreboard: api/scores.php on the same server (PHP + MySQL on Hostinger) */
  const API = 'api/scores.php', GAME = Q.game, NAME_KEY = 'mapdots:name';
  let result = null, savedId = 0;
  const renderRows = (ol, rows) => {
    ol.replaceChildren();
    for (const r of rows) {
      const li = document.createElement('li'), n = document.createElement('span'), v = document.createElement('span');
      n.className = 'b-name'; n.textContent = r.name; /* textContent: names are never parsed as HTML */
      v.className = 'b-score'; v.textContent = r.first + '/' + states.length + ' · ' + fmtTime(r.timeMs);
      v.title = r.first + ' first try, ' + r.later + ' with misses, ' + r.revealed + ' revealed';
      if (r.id === savedId) li.className = 'me';
      li.append(n, v); ol.append(li);
    }
  };
  const showBoard = (rows) => { renderRows($('board'), rows); $('board-wrap').hidden = !rows.length; };
  const fetchTop = async () => {
    const r = await fetch(API + '?game=' + GAME);
    if (!r.ok) throw new Error(r.status);
    return (await r.json()).top;
  };
  const loadBoard = async () => {
    try { showBoard(await fetchTop()); }
    catch (e) { $('board-wrap').hidden = true; $('save-msg').textContent = 'The scoreboard is offline right now.'; }
  };

  /* "Scores" button: the top 10 at any time; the game clock keeps running underneath */
  const closeScores = () => { if (!$('scores').hidden) { $('scores').hidden = true; $('scores-btn').focus(); } };
  const openScores = async () => {
    $('scores').hidden = false; $('scores-list').replaceChildren(); $('scores-msg').textContent = 'Loading…';
    $('scores-close').focus();
    try {
      const rows = await fetchTop();
      renderRows($('scores-list'), rows);
      $('scores-msg').textContent = rows.length ? '' : 'No scores yet. Be the first!';
    } catch (e) { $('scores-msg').textContent = 'The scoreboard is offline right now.'; }
  };
  $('scores-btn').addEventListener('click', () => ($('scores').hidden ? openScores() : closeScores()));
  $('scores-close').addEventListener('click', closeScores);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeScores(); });
  $('save').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('name').value.trim();
    if (!result || savedId || !name) { if (!name) $('save-msg').textContent = 'Type a name first.'; return; }
    $('save-btn').disabled = true; $('save-msg').textContent = 'Saving…';
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game: GAME, name, ...result }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Could not save your score.');
      savedId = d.id;
      try { localStorage.setItem(NAME_KEY, name); } catch (err) { /* not remembered, that's fine */ }
      $('save-msg').textContent = d.rank <= 10 ? 'Saved! You are #' + d.rank + '.' : 'Saved! You are #' + d.rank + ', not in the top 10 yet.';
      showBoard(d.top);
    } catch (err) {
      $('save-btn').disabled = false;
      $('save-msg').textContent = err instanceof TypeError ? 'Could not reach the scoreboard.' : err.message;
    }
  });

  /* the canvas is only redrawn when something changed (dirty) or an animation is running (until busyUntil) */
  let dirty = true, busyUntil = 0;
  const busy = (t) => { busyUntil = Math.max(busyUntil, t); };
  const settle = (k, status, x, y, now) => {
    const s = states[k]; s.status = status; s.t0 = now; s.ox = x; s.oy = y; busy(now + WAVE);
    s.maxD = 1; for (const d of s.dots) s.maxD = Math.max(s.maxD, 1 + Math.hypot(d.x - x, d.y - y));
  };
  const blink = (s, now) => { s.blink = now; busy(now + 520); };
  const next = () => { queue.shift(); tries = 0; if (!queue.length) finish(); updateBar(); };
  /* the pill is anchored in map units, so it stays on its spot when the dots are rebuilt after a zoom */
  const say = (text, x, y, color, now) => { pill = { text, mx: (x - box) / bsc, my: (y - boy) / bsc, color, until: now + 1600 }; busy(pill.until); };

  const onClick = (sx, sy) => {
    if (done || !queue.length) return;
    const [x, y] = toBuilt(sx, sy);
    const k = stateAt(x, y), now = performance.now();
    if (k < 0) return;
    const target = queue[0], s = states[k];
    if (k === target) {
      settle(k, tries ? 2 : 1, x, y, now); say(s.name + ' ✓', x, y, COL.first, now); next();
    } else if (s.status) {
      say(s.name + ' (already done)', x, y, COL.later, now);
    } else {
      tries++; blink(s, now); say("That's " + s.name, x, y, COL.wrong, now);
      if (tries >= MAX_TRIES) {
        const t = states[target];
        if (ZOOM && (t.lx < 0 || t.lx > W || t.ly < 0 || t.ly > H)) { fitted = false; sc = 0; build(); } /* zoomed away from it: show the whole map */
        settle(target, 3, t.lx, t.ly, now); blink(t, now); say(t.name + ' is here', t.lx, t.ly, COL.wrong, now); next();
      } else updateBar();
    }
  };

  const draw = (now) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const z = sc / bsc; ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (ox - box * z), dpr * (oy - boy * z)); /* mid-gesture: move the built dots */
    /* dots grouped by colour, then one path per colour on the context itself: no Path2D objects per frame
       (thousands of those a second filled Chrome's native memory until the tab crashed) */
    /* two layers: map dots (moved by the transform above) and screen-fixed ones (offshore discs, leader lines) */
    const groups = new Map(), fixed = new Map();
    const add = (col, d, r = d.edge ? R * 0.5 : R) => { const m = d.disc ? fixed : groups; let g = m.get(col); if (!g) m.set(col, (g = [])); g.push(d.x, d.y, r); };
    const fill = (m) => {
      for (const [col, g] of m) {
        ctx.beginPath();
        for (let i = 0; i < g.length; i += 3) { ctx.moveTo(g[i] + g[i + 2], g[i + 1]); ctx.arc(g[i], g[i + 1], g[i + 2], 0, Math.PI * 2); }
        ctx.fillStyle = col; ctx.fill();
      }
    };
    const scr = (x, y) => [ox + (x - box) * z, oy + (y - boy) * z]; /* dot space -> screen */
    /* dotted leader lines from offshore targets to their small states (which move with the map); darker while that state is hovered */
    for (const l of leaders) {
      const [x1, y1] = scr(l.x1, l.y1), len = Math.hypot(x1 - l.x0, y1 - l.y0), n = Math.max(2, Math.floor(len / 4));
      for (let i = 0; i <= n; i++) add(l.k === hover ? '#B9ADFF' : '#E4DEFF', { x: l.x0 + (x1 - l.x0) * i / n, y: l.y0 + (y1 - l.y0) * i / n, disc: true }, 0.9);
    }
    for (const d of landDots) add(COL.land, d);
    for (let k = 0; k < states.length; k++) {
      const s = states[k];
      const fill = s.status === 1 ? COL.first : s.status === 2 ? COL.later : s.status === 3 ? COL.revealed : null;
      const base = k === hover && !s.status ? COL.hover : COL.open;
      /* wrong-click / reveal blink: 65ms on/off for ~0.5s */
      const blinking = !still && s.blink && now - s.blink < 520 && Math.floor((now - s.blink) / 65) % 2 === 0;
      const waving = fill && !still && now - s.t0 < WAVE;
      for (const d of s.dots) {
        let col = fill && (!waving || now - s.t0 >= Math.hypot(d.x - s.ox, d.y - s.oy) / s.maxD * WAVE) ? fill : base; /* fill as a wave from the click */
        if (blinking) col = COL.wrong;
        add(col, d);
      }
    }
    fill(groups);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const s of states) if (s.target) { /* disc backing: reads as a button even when the column sits over land */
      ctx.beginPath(); ctx.arc(s.target.x, s.target.y, TGT_R + 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill(); ctx.strokeStyle = '#E4DEFF'; ctx.lineWidth = 1; ctx.stroke();
    }
    fill(fixed);
    if (pill && now < pill.until) { /* short message near the click, same pill as the world map pins */
      ctx.font = PILL_FONT;
      const [x, y] = scr(...toScreen(pill.mx, pill.my));
      const w = ctx.measureText(pill.text).width + 16, px = Math.min(W - w - 6, Math.max(6, x - w / 2)), py = Math.max(6, y - 34);
      ctx.globalAlpha = Math.min(1, (pill.until - now) / 250);
      ctx.fillStyle = pill.color; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(px, py, w, 20, 10); else ctx.rect(px, py, w, 20);
      ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.fillText(pill.text, px + 8, py + 14); ctx.globalAlpha = 1;
    }
  };

  let lastDraw = 0, shown = '';
  const step = (now) => {
    if (now - lastDraw >= 33) {
      if (dirty || now <= busyUntil + 40) { draw(now); dirty = false; } /* +40: one last frame after an animation ends */
      lastDraw = now;
      const t = fmtTime((ended || now) - started); if (t !== shown) $('timer').textContent = shown = t;
    }
    requestAnimationFrame(step);
  };

  /* zoom and pan (only with Q.zoom). The view changes at once; the dots are rebuilt for it when the gesture pauses. */
  let rebuildT = 0;
  const viewChanged = () => {
    const top = bar.getBoundingClientRect().bottom;
    ox = Math.min(W * 0.75, Math.max(W * 0.25 - MW * sc, ox)); oy = Math.min(H * 0.75, Math.max(top + 40 - MH * sc, oy)); /* keep some map on screen */
    dirty = true; clearTimeout(rebuildT); rebuildT = setTimeout(build, 140);
  };
  const zoomAt = (px, py, f) => {
    const ns = Math.min(fitSc * MAX_ZOOM, Math.max(fitSc, sc * f));
    ox = px - (px - ox) * ns / sc; oy = py - (py - oy) * ns / sc; sc = ns; viewChanged();
  };
  const zoomCentre = (f) => { const top = bar.getBoundingClientRect().bottom; zoomAt(W / 2, (top + H) / 2, f); };
  const resetView = () => { fitted = false; sc = 0; clearTimeout(rebuildT); build(); };

  /* a press answers on release, unless it turned into a drag or a pinch */
  const ptrs = new Map();
  let press = null, pinch = 0;
  cv.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (!$('scores').hidden) { closeScores(); return; } /* first click just closes the scores card, never a wrong answer */
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ZOOM) cv.setPointerCapture(e.pointerId);
    if (ptrs.size === 1) press = { x: e.clientX, y: e.clientY, ox, oy, moved: false };
    else if (ZOOM && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); if (press) press.moved = true; }
  });
  cv.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId);
    if (p && ZOOM) {
      const [a0, b0] = [...ptrs.values()], mid0 = b0 && [(a0.x + b0.x) / 2, (a0.y + b0.y) / 2];
      p.x = e.clientX; p.y = e.clientY;
      if (ptrs.size === 2) { /* pinch: zoom by the change in finger distance, pan by the move of their midpoint */
        const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mid = [(a.x + b.x) / 2, (a.y + b.y) / 2];
        ox += mid[0] - mid0[0]; oy += mid[1] - mid0[1];
        if (pinch) zoomAt(mid[0], mid[1], d / pinch); pinch = d;
        return;
      }
      if (press && (press.moved || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6)) {
        press.moved = true; ox = press.ox + e.clientX - press.x; oy = press.oy + e.clientY - press.y; viewChanged();
        cv.style.cursor = 'grabbing'; return;
      }
    }
    const k = e.pointerType === 'mouse' ? stateAt(...toBuilt(e.clientX, e.clientY)) : -1;
    if (k !== hover) { hover = k; dirty = true; }
    cv.style.cursor = k >= 0 && !done ? 'pointer' : ZOOM ? 'grab' : '';
  });
  const release = (e, answer) => {
    if (!ptrs.delete(e.pointerId)) return;
    if (ptrs.size < 2) pinch = 0;
    if (!ptrs.size) { if (answer && press && !press.moved) onClick(e.clientX, e.clientY); press = null; }
  };
  cv.addEventListener('pointerup', (e) => release(e, true));
  cv.addEventListener('pointercancel', (e) => release(e, false));
  if (ZOOM) {
    cv.style.touchAction = 'none'; /* the page must not scroll or zoom under a pinch */
    cv.addEventListener('wheel', (e) => { /* mouse wheel, or a trackpad pinch (sent as wheel + ctrlKey) */
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.002)));
    }, { passive: false });
    const box3 = document.createElement('div'); box3.className = 'zoom';
    for (const [label, title, text, act] of [['Zoom in', 'Zoom in (+)', '+', () => zoomCentre(1.6)], ['Zoom out', 'Zoom out (−)', '−', () => zoomCentre(1 / 1.6)], ['Show the whole map', 'Whole map (0)', '⤢', resetView]]) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.title = title; b.setAttribute('aria-label', label);
      b.addEventListener('click', act); box3.append(b);
    }
    cv.after(box3);
    addEventListener('keydown', (e) => {
      if (e.target.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '+' || e.key === '=') zoomCentre(1.6); else if (e.key === '-') zoomCentre(1 / 1.6); else if (e.key === '0') resetView();
    });
  }
  cv.addEventListener('pointerleave', () => { if (hover >= 0) { hover = -1; dirty = true; } });
  $('skip').addEventListener('click', () => { if (queue.length > 1) { queue.push(queue.shift()); tries = 0; updateBar(); } });
  $('restart').addEventListener('click', start);
  $('again').addEventListener('click', start);
  let resizeT = 0; /* rebuilding costs up to a few hundred ms on big maps: wait until the window stops changing */
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(build, 150); }, { passive: true });

  /* read-only hook for automated tests: what a screen point hits, and where each state's label dot / offshore target is */
  Q.inspect = { at: (x, y) => (states[stateAt(...toBuilt(x, y))] || {}).name, states: () => states.map(({ name, lx, ly, target }) => ({ name, lx, ly, target })) };

  build(); start(); requestAnimationFrame(step);
})();
