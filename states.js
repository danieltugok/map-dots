(() => {
  /* "Find the state": a state name is shown, the player clicks it on a dot map.
     Each page sets window.QUIZ before loading this script:
       { game: scoreboard id, states: [{ name, path, cx, cy }], width, height: the shapes' coordinate space,
         small: names that get an offshore click target, targetShift: nudge for that column (map units) } */
  const Q = window.QUIZ, SRC = Q.states, MW = Q.width, MH = Q.height;
  const COL = { open: '#DDD7FF', hover: '#C9C0FF', first: '#5B3AD0', later: '#7660FF', revealed: '#E3A3EC', wrong: '#C23BD0' };
  const MAX_TRIES = 3, WAVE = 420; /* ms for a state to fill from the click point */
  const PILL_FONT = '600 12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* states too small to click comfortably get an extra target in a column right of the map, tied to them by a dotted line */
  const SMALL = Q.small || [];
  const TGT_R = 12; /* target radius, px */

  const cv = document.getElementById('map'), ctx = cv.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const bar = document.querySelector('.bar');

  /* status: 0 open, 1 found first try, 2 found after misses, 3 revealed */
  const states = SRC.map((s) => {
    const nums = s.path.match(/-?\d+(\.\d+)?/g).map(Number);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < nums.length; i += 2) { x0 = Math.min(x0, nums[i]); x1 = Math.max(x1, nums[i]); y0 = Math.min(y0, nums[i + 1]); y1 = Math.max(y1, nums[i + 1]); }
    return { name: s.name, path: new Path2D(s.path), cx: s.cx, cy: s.cy, bb: [x0, y0, x1, y1], dots: [], status: 0, t0: 0, ox: 0, oy: 0, blink: 0 };
  });

  let W = 0, H = 0, dpr = 1, sc = 1, ox = 0, oy = 0, gap = 6, R = 2, leaders = [];
  let queue = [], tries = 0, hover = -1, pill = null, started = 0, ended = 0, done = false;
  const toScreen = (x, y) => [ox + x * sc, oy + y * sc];

  /* state index under a screen point: offshore target, exact shape test, else the nearest centroid within 14px (coasts) */
  const hit = document.createElement('canvas').getContext('2d');
  const stateAt = (x, y) => {
    for (let i = 0; i < states.length; i++) {
      const t = states[i].target;
      if (t && (t.x - x) ** 2 + (t.y - y) ** 2 <= (TGT_R + 4) ** 2) return i;
    }
    const mx = (x - ox) / sc, my = (y - oy) / sc;
    for (let i = 0; i < states.length; i++) {
      const b = states[i].bb;
      if (mx >= b[0] && mx <= b[2] && my >= b[1] && my <= b[3] && hit.isPointInPath(states[i].path, mx, my)) return i;
    }
    let best = -1, bd = 14 * 14;
    states.forEach((s, i) => { const [cx, cy] = toScreen(s.cx, s.cy), d = (cx - x) ** 2 + (cy - y) ** 2; if (d < bd) { bd = d; best = i; } });
    return best;
  };

  const build = () => {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const top = bar.getBoundingClientRect().bottom + 16;
    const lane = 2 * TGT_R + 12; /* strip right of the map for the small-state targets */
    sc = Math.min((W - 32 - lane) / MW, (H - top - 16) / MH);
    ox = (W - MW * sc - lane) / 2; oy = top + (H - top - 16 - MH * sc) / 2;
    gap = Math.min(6, Math.max(2.4, MW * sc / 170)); R = 2.5 * gap / 7;
    /* which state each grid dot falls in */
    const grid = new Map();
    for (const s of states) s.dots = [];
    for (let j = 0, y = oy + gap / 2; y < oy + MH * sc; j++, y += gap) {
      for (let i = 0, x = ox + gap / 2; x < ox + MW * sc; i++, x += gap) {
        const mx = (x - ox) / sc, my = (y - oy) / sc;
        const k = states.findIndex((s) => mx >= s.bb[0] && mx <= s.bb[2] && my >= s.bb[1] && my <= s.bb[3] && hit.isPointInPath(s.path, mx, my));
        if (k < 0) continue;
        const d = { x, y, i, j, k, edge: false };
        grid.set(i + ',' + j, d); states[k].dots.push(d);
      }
    }
    /* borders between states: one row of smaller dots (only the dot on the left/top side of a border shrinks),
       so outlines show without drawing lines; coasts stay full */
    for (const d of grid.values()) {
      d.edge = [[1, 0], [0, 1]].some(([a, b]) => { const n = grid.get((d.i + a) + ',' + (d.j + b)); return n && n.k !== d.k; });
    }
    /* a state too small for the grid still gets one dot, so it is visible and clickable */
    for (const s of states) if (!s.dots.length) { const [x, y] = toScreen(s.cx, s.cy); s.dots.push({ x, y, edge: false }); }
    /* offshore targets: a disc of dots per small state, stacked top-to-bottom in the same order as the states,
       with a clear gap between discs however small the map is. Their dots join the state's own, so colours, blinks and waves match. */
    const small = SMALL.map((n) => states.find((s) => s.name === n)).filter(Boolean).sort((a, b) => a.cy - b.cy);
    const step = Math.max(2 * TGT_R + 14, 24 * sc), tx = ox + MW * sc + TGT_R + 4;
    const mid = oy + small.reduce((t, s) => t + s.cy, 0) / small.length * sc + (Q.targetShift || 0) * sc;
    const m = Math.floor(TGT_R / gap);
    leaders = [];
    small.forEach((s, n) => {
      const ty = mid + (n - (small.length - 1) / 2) * step;
      s.target = { x: tx, y: ty };
      for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) {
        if ((a * a + b * b) * gap * gap <= TGT_R * TGT_R) s.dots.push({ x: tx + a * gap, y: ty + b * gap, edge: false });
      }
      const [cx, cy] = toScreen(s.cx, s.cy);
      leaders.push({ k: states.indexOf(s), x0: tx - TGT_R - 3, y0: ty, x1: cx, y1: cy });
    });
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
    $('end').hidden = true; updateBar();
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

  const settle = (k, status, x, y, now) => { const s = states[k]; s.status = status; s.t0 = now; s.ox = x; s.oy = y; };
  const next = () => { queue.shift(); tries = 0; if (!queue.length) finish(); updateBar(); };
  const say = (text, x, y, color, now) => { pill = { text, x, y, color, until: now + 1600 }; };

  const onClick = (x, y) => {
    if (done || !queue.length) return;
    const k = stateAt(x, y), now = performance.now();
    if (k < 0) return;
    const target = queue[0], s = states[k];
    if (k === target) {
      settle(k, tries ? 2 : 1, x, y, now); say(s.name + ' ✓', x, y, COL.first, now); next();
    } else if (s.status) {
      say(s.name + ' (already done)', x, y, COL.later, now);
    } else {
      tries++; s.blink = now; say("That's " + s.name, x, y, COL.wrong, now);
      if (tries >= MAX_TRIES) {
        const t = states[target], [cx, cy] = toScreen(t.cx, t.cy);
        settle(target, 3, cx, cy, now); t.blink = now; say(t.name + ' is here', cx, cy, COL.wrong, now); next();
      } else updateBar();
    }
  };

  const draw = (now) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const paths = {};
    const add = (col, d, r = d.edge ? R * 0.5 : R) => { (paths[col] = paths[col] || new Path2D()); paths[col].moveTo(d.x + r, d.y); paths[col].arc(d.x, d.y, r, 0, Math.PI * 2); };
    /* dotted leader lines from offshore targets to their small states; darker while that state is hovered */
    for (const l of leaders) {
      const len = Math.hypot(l.x1 - l.x0, l.y1 - l.y0), n = Math.max(2, Math.floor(len / 4));
      for (let i = 0; i <= n; i++) add(l.k === hover ? '#B9ADFF' : '#E4DEFF', { x: l.x0 + (l.x1 - l.x0) * i / n, y: l.y0 + (l.y1 - l.y0) * i / n }, 0.9);
    }
    for (let k = 0; k < states.length; k++) {
      const s = states[k];
      const fill = s.status === 1 ? COL.first : s.status === 2 ? COL.later : s.status === 3 ? COL.revealed : null;
      const base = k === hover && !s.status ? COL.hover : COL.open;
      /* wrong-click / reveal blink: 65ms on/off for ~0.5s */
      const blinking = !still && s.blink && now - s.blink < 520 && Math.floor((now - s.blink) / 65) % 2 === 0;
      const maxD = 1 + Math.max(...s.dots.map((d) => Math.hypot(d.x - s.ox, d.y - s.oy)));
      for (const d of s.dots) {
        let col = fill && (still || now - s.t0 >= Math.hypot(d.x - s.ox, d.y - s.oy) / maxD * WAVE) ? fill : base; /* fill as a wave from the click */
        if (blinking) col = COL.wrong;
        add(col, d);
      }
    }
    for (const col in paths) { ctx.fillStyle = col; ctx.fill(paths[col]); }
    if (pill && now < pill.until) { /* short message near the click, same pill as the world map pins */
      ctx.font = PILL_FONT;
      const w = ctx.measureText(pill.text).width + 16, px = Math.min(W - w - 6, Math.max(6, pill.x - w / 2)), py = Math.max(6, pill.y - 34);
      ctx.globalAlpha = Math.min(1, (pill.until - now) / 250);
      ctx.fillStyle = pill.color; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(px, py, w, 20, 10); else ctx.rect(px, py, w, 20);
      ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.fillText(pill.text, px + 8, py + 14); ctx.globalAlpha = 1;
    }
  };

  let lastDraw = 0;
  const step = (now) => {
    if (now - lastDraw >= 33) { draw(now); lastDraw = now; $('timer').textContent = fmtTime((ended || now) - started); }
    requestAnimationFrame(step);
  };

  cv.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (!$('scores').hidden) { closeScores(); return; } /* first click just closes the scores card, never a wrong answer */
    onClick(e.clientX, e.clientY);
  });
  cv.addEventListener('pointermove', (e) => {
    const k = e.pointerType === 'mouse' ? stateAt(e.clientX, e.clientY) : -1;
    hover = k; cv.style.cursor = k >= 0 && !done ? 'pointer' : '';
  });
  cv.addEventListener('pointerleave', () => { hover = -1; });
  $('skip').addEventListener('click', () => { if (queue.length > 1) { queue.push(queue.shift()); tries = 0; updateBar(); } });
  $('restart').addEventListener('click', start);
  $('again').addEventListener('click', start);
  addEventListener('resize', build, { passive: true });

  build(); start(); requestAnimationFrame(step);
})();
