/* Throw-away code for the drafts of #72: the model, the controls and the clock that all three share. */
const query = new URLSearchParams(location.search);
const root = document.documentElement;
root.dataset.scheme = query.get('scheme') || 'dark';
const colour = (name) => getComputedStyle(root).getPropertyValue(name).trim();
const whole = (x) => Math.round(x).toLocaleString('de-DE');

/** Random numbers that can be repeated (mulberry32). */
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function start({ letter, intro, thing, numbers, chances, verb, extra = [], rounds, draw, pace = 450 }) {
  const state = { n: +(query.get('n') || numbers[1]), p: +(query.get('p') || chances[0][1]), seed: +(query.get('seed') || 7), t: 0, playing: false, lives: [], rounds };
  document.title = `Entwurf ${letter}: Zufall und Exponentialfunktion`;
  const pick = (name, label, options, value) => `<fieldset><legend>${label}</legend><div class="pick">${options.map(([text, v]) => `<label><input type="radio" name="${name}" value="${v}" ${Math.abs(v - value) < 1e-9 ? 'checked' : ''}><span>${text}</span></label>`).join('')}</div></fieldset>`;
  document.body.innerHTML = `<header><h1>Zufall und Exponentialfunktion</h1>
    <nav aria-label="Entwürfe">${[['A', 'feld'], ['B', 'faeden'], ['C', 'wuerfel']].map(([l, f]) => `<a href="${f}.html?scheme=${root.dataset.scheme}" ${l === letter ? 'aria-current="page"' : ''}>Entwurf ${l}</a>`).join('')}</nav>
    <button id="scheme">Hell / dunkel</button></header>
    <main><canvas role="img" aria-label="${thing}: wie viele nach jeder Runde übrig sind"></canvas></main>
    <aside><p>${intro}</p>${pick('n', `Wie viele ${thing}?`, numbers.map((v) => [whole(v), v]), state.n)}${pick('p', 'Wahrscheinlichkeit je Runde', chances, state.p)}
    <div class="do"><button class="main" id="play">${verb}</button>${extra.map(([id, text]) => `<button id="${id}">${text}</button>`).join('')}<button id="again">Neuer Zufall</button></div>
    <dl><div><dt>Runde</dt><dd id="round"></dd></div><div><dt>Noch übrig</dt><dd id="left"></dd></div><div><dt>Erwartet</dt><dd id="expected"></dd></div><div><dt>Halbwertszeit</dt><dd id="half"></dd></div></dl></aside>`;
  const $ = (id) => document.getElementById(id);
  const canvas = document.querySelector('canvas'), context = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  state.expected = (t) => state.n * (1 - state.p) ** t;
  state.left = (t) => state.lives.reduce((sum, life) => sum + (life > t ? 1 : 0), 0);
  state.half = () => Math.LN2 / -Math.log(1 - state.p);
  function deal() {
    const next = random(state.seed);
    /* In which round each one goes. */
    state.lives = Array.from({ length: state.n }, () => { let t = 1; while (next() >= state.p) t++; return t; });
    state.rounds = Math.max(6, Math.ceil(state.half() * rounds));
  }
  function show() {
    const t = Math.floor(state.t);
    $('round').textContent = `${t} von ${state.rounds}`;
    $('left').textContent = `${whole(state.left(t))} von ${whole(state.n)}`;
    $('expected').textContent = state.expected(t).toLocaleString('de-DE', { maximumFractionDigits: 1 });
    $('half').textContent = `${state.half().toLocaleString('de-DE', { maximumFractionDigits: 1 })} Runden`;
    $('play').textContent = state.playing ? 'Anhalten' : state.t >= state.rounds ? 'Noch einmal' : verb;
    const ratio = devicePixelRatio || 1, { clientWidth: w, clientHeight: h } = canvas;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) [canvas.width, canvas.height] = [Math.round(w * ratio), Math.round(h * ratio)];
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, w, h);
    context.font = `500 14px 'Inter Tight Variable', system-ui, sans-serif`;
    draw(context, w, h, state);
  }
  let before = 0;
  function tick(now) {
    if (!state.playing) return;
    state.t = Math.min(state.rounds, state.t + Math.min(100, now - (before || now)) / (state.n && pace * Math.min(1, 24 / state.rounds)));
    before = now;
    if (state.t >= state.rounds) state.playing = false;
    show();
    requestAnimationFrame(tick);
  }
  function play() {
    if (state.playing) state.playing = false;
    else {
      if (state.t >= state.rounds) state.t = 0;
      if (still) state.t = state.rounds;
      else { state.playing = true; before = 0; requestAnimationFrame(tick); }
    }
    show();
  }
  $('play').onclick = play;
  $('again').onclick = () => { state.seed = (Math.random() * 1e9) | 0; state.t = 0; state.playing = false; deal(); play(); };
  $('scheme').onclick = () => { root.dataset.scheme = root.dataset.scheme === 'dark' ? 'light' : 'dark'; document.querySelectorAll('nav a').forEach((a) => { a.href = a.href.replace(/scheme=\w+/, `scheme=${root.dataset.scheme}`); }); show(); };
  for (const input of document.querySelectorAll('input')) input.onchange = () => { state[input.name] = +input.value; state.t = 0; state.playing = false; deal(); show(); };
  addEventListener('resize', show);
  document.fonts?.ready.then(show);
  deal();
  if (query.has('t')) state.t = Math.min(state.rounds, +query.get('t'));
  addEventListener('load', () => { show(); if (!query.has('t')) play(); });
  return { state, show, $, still };
}

/** Axes for a count over the rounds; returns where a round and a count are. */
function axes(c, box, state, label = 'übrig') {
  const x = (t) => box.x + (t / state.rounds) * box.w, y = (n) => box.y + box.h - (n / state.n) * box.h;
  c.strokeStyle = colour('--color-text-muted'); c.fillStyle = colour('--color-text-muted'); c.lineWidth = 1;
  c.beginPath(); c.moveTo(box.x, box.y); c.lineTo(box.x, box.y + box.h); c.lineTo(box.x + box.w, box.y + box.h); c.stroke();
  c.textAlign = 'right'; c.textBaseline = 'middle';
  for (const share of [1, 0.5, 0.25]) c.fillText(whole(state.n * share), box.x - 8, y(state.n * share));
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(label, box.x, box.y - 12);
  c.textAlign = 'right'; c.fillText('Runden', box.x + box.w, box.y + box.h + 40);
  c.textAlign = 'center';
  /* Each half-life halves what is left. */
  c.setLineDash([2, 4]);
  for (let k = 1; k * state.half() <= state.rounds && k <= 3; k++) {
    const t = k * state.half();
    c.beginPath(); c.moveTo(box.x, y(state.expected(t))); c.lineTo(x(t), y(state.expected(t))); c.lineTo(x(t), box.y + box.h); c.stroke();
  }
  c.setLineDash([]);
  const step = [1, 2, 5, 10, 20, 50, 100].find((s) => (box.w / state.rounds) * s > 34) || 100;
  for (let t = 0; t <= state.rounds; t += step) c.fillText(t, x(t), box.y + box.h + 20);
  return { x, y };
}

function expectedCurve(c, state, x, y, until = state.rounds) {
  c.strokeStyle = colour('--color-text'); c.lineWidth = 2.5; c.beginPath();
  for (let i = 0; i <= 120; i++) { const t = (until * i) / 120; c.lineTo(x(t), y(state.expected(t))); }
  c.stroke();
}
