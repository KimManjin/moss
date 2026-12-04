/* MOSS project page */
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasIO = 'IntersectionObserver' in window;
const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent, text) => {
  const n = tag.startsWith('svg:') ? document.createElementNS(SVGNS, tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  if (parent) parent.appendChild(n);
  return n;
};
const f1 = (v) => v.toFixed(1);
const sgn = (v) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(1);

/* ---------- nav: mark the section in view ---------- */
if (hasIO) {
  const links = new Map($$('.nav a').map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a, id) => a.setAttribute('aria-current', String(id === e.target.id)));
  }), { rootMargin: '-35% 0px -60% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  // back at the title: no section is current
  new IntersectionObserver(([e]) => { if (e.isIntersecting) links.forEach((x) => x.setAttribute('aria-current', 'false')); }, { rootMargin: '-35% 0px -60% 0px' }).observe($('.hero'));
}

/* ---------- high-order STSS: steps reveal one order at a time ---------- */
{
  const sc = $('#scrolly');
  const rows = $$('.row', sc), steps = $$('.step', sc), pips = $$('.pips button', sc);
  const mq = matchMedia('(max-width: 900px)');
  const bandAt = () => (mq.matches ? 0.7 : 0.5);   // on narrow screens the sticky figure covers the top half
  let cur = -1;
  const set = (k) => {
    if (k === cur) return;
    cur = k; sc.dataset.step = k;
    rows.forEach((r) => { const i = +r.dataset.k; r.classList.toggle('off', i > k); r.classList.toggle('cur', i === k); });
    steps.forEach((s) => s.classList.toggle('cur', +s.dataset.step === k));
    pips.forEach((p) => { const i = +p.dataset.go; p.classList.toggle('on', i <= k); p.classList.toggle('cur', i === k); p.setAttribute('aria-pressed', String(i === k)); });
  };
  if (hasIO) {
    set(0);
    let io;
    const observe = () => {
      if (io) io.disconnect();
      const b = bandAt() * 100;
      io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) set(+e.target.dataset.step); }),
        { rootMargin: `-${b}% 0px -${100 - b - 2}% 0px` });
      steps.forEach((s) => io.observe(s));
    };
    observe();
    mq.addEventListener('change', observe);
  }
  pips.forEach((p) => p.addEventListener('click', () => {
    const s = steps[+p.dataset.go];
    const top = s.getBoundingClientRect().top + scrollY - innerHeight * bandAt() + s.offsetHeight / 2;
    scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    set(+p.dataset.go);
  }));
  const src = $$('#sv-src button');
  src.forEach((b) => b.addEventListener('click', () => {
    sc.dataset.src = b.dataset.src;
    src.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
}

/* ---------- Fig. 2a: reveal the 1st, 2nd and n-th order panels in turn ---------- */
{
  const fig = $('#fig-transform'), st = $('.stage', fig), btns = $$('.stage-bar button[data-s]', fig);
  let timers = [];
  const set = (s) => {
    st.dataset.s = s;
    btns.forEach((b) => { b.classList.toggle('on', +b.dataset.s <= s); b.setAttribute('aria-pressed', String(+b.dataset.s === s)); });
  };
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const run = () => {
    clear(); set(0);
    if (reduce) { set(3); return; }
    [1, 2, 3].forEach((s, i) => timers.push(setTimeout(() => set(s), 200 + i * 1300)));
  };
  btns.forEach((b) => b.addEventListener('click', () => { clear(); set(+b.dataset.s); }));
  $('#stage-replay').addEventListener('click', run);
  set(3);
  if (!reduce && hasIO) {
    set(0);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } }, { threshold: 0.45 });
    io.observe(st);
  }
}

/* ---------- integration tabs ---------- */
{
  const tabs = $$('#arch-tabs [role="tab"]');
  const pick = (t, focus) => {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
}

/* ---------- tooltip (shared) ---------- */
const tip = $('#tip');
function showTip(anchor, lines) {
  tip.replaceChildren();
  lines.forEach(([cls, text]) => el(cls === 'b' ? 'b' : 'span', cls === 'b' ? {} : { class: cls }, tip, text));
  tip.hidden = false;
  const r = anchor.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), document.documentElement.clientWidth - w - 8);
  let top = r.top - h - 10;
  if (top < 60) top = r.bottom + 10;
  tip.style.left = `${left + scrollX}px`;
  tip.style.top = `${top + scrollY}px`;
}
const hideTip = () => { tip.hidden = true; };
function hoverable(node, anchor, lines) {
  const on = () => { node.classList.add('hover'); showTip(anchor(), lines()); };
  const off = () => { node.classList.remove('hover'); hideTip(); };
  node.addEventListener('pointerenter', on);
  node.addEventListener('pointerleave', off);
  node.addEventListener('focus', on);
  node.addEventListener('blur', off);
}
addEventListener('scroll', hideTip, { passive: true });

/* ---------- results data (paper numbers) ---------- */
const AR = {
  roles: ['Prior best', 'Side4Video (baseline)', 'MOSS (ours)'],
  span: true,
  pill: 'left',
  panels: [
    { title: 'Something-Something V1', dom: [60, 66], ticks: [60, 62, 64, 66], bars: [
      { n: 'ATM', d: 'full FT', full: 'ATM, ViT-L/14 (full fine-tuning)', v: 64.0 },
      { n: 'Side4Video', d: 'ViT-L', full: 'Side4Video, ViT-L/14', v: 62.4 },
      { n: 'MOSS', d: 'ViT-L', full: 'MOSS-L (ours), ViT-L/14', v: 64.8 }] },
    { title: 'Something-Something V2', dom: [70, 76], ticks: [70, 72, 74, 76], bars: [
      { n: 'MoTED', d: 'ViT-L', full: 'MoTED, ViT-L/14 (text supervision)', v: 73.8 },
      { n: 'Side4Video', d: 'ViT-L', full: 'Side4Video, ViT-L/14', v: 73.2 },
      { n: 'MOSS', d: 'ViT-L', full: 'MOSS-L (ours), ViT-L/14', v: 74.4 }] },
    { title: 'Diving48', dom: [84, 94], ticks: [84, 86, 88, 90, 92, 94], bars: [
      { n: 'FocalNet', d: 'Video-B', full: 'Video-FocalNet-B', v: 90.8 },
      { n: 'Side4Video', d: 'ViT-B', full: 'Side4Video, ViT-B/16 (reproduced)', v: 88.6 },
      { n: 'MOSS', d: 'ViT-L', full: 'MOSS-L (ours), ViT-L/14', v: 92.7, extra: 'MOSS-B: 91.2' }] },
    { title: 'FineGym99', dom: [86, 96], ticks: [86, 88, 90, 92, 94, 96], bars: [
      { n: 'VT-CE', d: '', full: 'VT-CE', v: 91.4 },
      { n: 'Side4Video', d: 'ViT-B', full: 'Side4Video, ViT-B/16 (reproduced)', v: 92.3 },
      { n: 'MOSS', d: 'ViT-L', full: 'MOSS-L (ours), ViT-L/14', v: 94.7, extra: 'MOSS-B: 93.9' }] },
  ],
};
const VQA_BARS = (a, b, c) => [
  { n: 'VideoLLaMA3', d: '2B', full: 'VideoLLaMA3-2B', v: a },
  { n: '+ FAVOR', d: 'Train', full: '+ FAVOR-Train', v: b },
  { n: '+ MOSS', d: 'ours', full: '+ FAVOR-Train + MOSS (ours)', v: c }];
const VQA = {
  roles: ['VideoLLaMA3-2B', '+ FAVOR-Train (baseline)', '+ FAVOR-Train + MOSS (ours)'],
  span: true,
  panels: [
    { title: 'FAVOR-Bench', dom: [38, 50], ticks: [38, 42, 46, 50], bars: VQA_BARS(42.2, 45.5, 46.6) },
    { title: 'MotionBench', dom: [46, 58], ticks: [46, 50, 54, 58], bars: VQA_BARS(50.2, 51.4, 54.2) },
  ],
};
const ROBOT_BARS = (a, b, c) => [
  { n: 'GR00T', d: 'N1.5', s: 'N1.5', full: 'GR00T-N1.5 (1 frame)', v: a },
  { n: 'Context', d: 'VLA', s: 'CtxVLA', full: 'ContextVLA (8 frames)', v: b },
  { n: '+ MOSS', d: 'ours', s: 'MOSS', full: 'ContextVLA + MOSS (ours)', v: c }];
const ROBOT = {
  roles: ['GR00T-N1.5 (single frame)', 'ContextVLA (multi-frame baseline)', 'ContextVLA + MOSS (ours)'],
  pill: 'left',
  panels: [
    { title: 'RoboCasa-Kitchen', dom: [60, 70], ticks: [60, 62, 64, 66, 68, 70], bars: ROBOT_BARS(62.4, 64.0, 66.9) },
    { title: 'MoveSense L/R', bars: ROBOT_BARS(60.0, 67.5, 95.8) },
    { title: 'MoveSense CW/CCW', bars: ROBOT_BARS(35.4, 42.7, 99.0) },
    { title: 'PongPredict', bars: ROBOT_BARS(40.7, 51.9, 81.5) },
    { title: 'Conveyor PnP', bars: ROBOT_BARS(41.7, 54.2, 87.5) },
  ].map((p) => ({ dom: [0, 115], ticks: [0, 25, 50, 75, 100], ...p })),   // headroom above 100 holds the arrow
};

/* ---------- column panel: context bars, then MOSS, then the arrow and the gain ---------- */
const H = 244, M = { t: 22, r: 4, b: 38, l: 30 };
function drawPanel(plot, p, pi, side) {
  const W = Math.max(140, Math.round(plot.clientWidth));
  if (plot._w === W) return;
  plot._w = W;
  const pw = W - M.l - M.r, ph = H - M.t - M.b;
  const [lo, hi] = p.dom, y = (v) => M.t + ph * (1 - (v - lo) / (hi - lo)), yb = y(lo);
  const [b0, b1, b2] = p.bars, gain = b2.v - b1.v;
  const s = el('svg:svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'group',
    'aria-label': `${p.title}: ${p.bars.map((b) => `${b.full} ${f1(b.v)}`).join(', ')}; ${sgn(gain)} points over the baseline` });
  s.style.setProperty('--d', `${pi * 0.12}s`);

  const g = el('svg:g', { class: 'grid', 'aria-hidden': 'true' }, s);
  p.ticks.forEach((t) => {
    if (t !== lo) el('svg:line', { x1: M.l, x2: W - M.r, y1: y(t), y2: y(t) }, g);
    el('svg:text', { x: M.l - 6, y: y(t) + 3.5, 'text-anchor': 'end' }, g, t);
  });
  el('svg:line', { class: 'base-line', x1: M.l, x2: W - M.r, y1: yb, y2: yb }, s);

  const slot = pw / 3, bw = Math.min(24, slot * 0.46);
  const cx = (i) => M.l + slot * (i + 0.5);
  const narrow = slot < 42;   // two-line labels need room; fall back to the short name
  p.bars.forEach((b, i) => {
    const top = y(b.v), x0 = cx(i) - bw / 2, r = Math.min(4, bw / 2, yb - top);
    const me = i === 2;
    const bar = el('svg:g', { class: `bar r${i}`, tabindex: 0, role: 'img', 'aria-label': `${b.full}: ${f1(b.v)}%` }, s);
    bar.style.setProperty('--i', i);
    el('svg:rect', { class: 'hit', x: M.l + slot * i, y: M.t - 10, width: slot, height: yb - M.t + 10 + M.b }, bar);
    const fill = el('svg:path', { class: `fill r${i}`, d: `M${x0},${yb}V${top + r}Q${x0},${top} ${x0 + r},${top}H${x0 + bw - r}Q${x0 + bw},${top} ${x0 + bw},${top + r}V${yb}Z` }, bar);
    const val = el('svg:text', { class: `val${me ? ' me' : ''}`, x: cx(i), y: top - 7, 'text-anchor': 'middle' }, bar, f1(b.v));
    if (me) plot._me = { node: val, v: b.v, from: lo };
    el('svg:text', { class: `xl${me ? ' me' : ''}`, x: cx(i), y: H - M.b + 16, 'text-anchor': 'middle' }, bar, narrow && b.s ? b.s : b.n);
    if (b.d && !narrow) el('svg:text', { class: 'xl d', x: cx(i), y: H - M.b + 29, 'text-anchor': 'middle' }, bar, b.d);
    hoverable(bar, () => fill, () => {
      const L = [['b', b.full], ['tv', `${f1(b.v)}%`]];
      if (me) L.push(['tn', `${sgn(gain)}%p over ${b1.full.replace(/ \(.*\)$/, '')}`]);
      if (b.extra) L.push(['tn', b.extra]);
      return L;
    });
  });

  // arrow: from above the baseline's value to above MOSS's value, arching over both
  const x1 = cx(1), x2 = cx(2), y1 = y(b1.v) - 22, y2 = y(b2.v) - 22;
  const left = side === 'left', apex = Math.max(left ? 8 : 30, Math.min(y1, y2) - 16);
  const ar = el('svg:g', { class: 'arrow', 'aria-hidden': 'true' }, s);
  const path = el('svg:path', { d: `M${x1},${y1}C${x1},${apex} ${x2},${apex} ${x2},${y2 - 6}` }, ar);
  el('svg:path', { class: 'head', d: `M${x2 - 4.5},${y2 - 7}L${x2 + 4.5},${y2 - 7}L${x2},${y2 + 1}Z` }, ar);
  const pill = el('svg:g', { class: 'pill', 'aria-hidden': 'true' }, s);
  const label = `${sgn(gain)}%p`;
  let pwid = label.length * 6.9 + 14, pc = apex - 13, px;
  if (left) {
    // beside the rising stem, just under the top of the arc and clear of the first bar's value
    if (pwid > x1 - M.l) { pill.classList.add('sm'); pwid = label.length * 6.3 + 10; }
    px = Math.max(M.l - 4 + pwid / 2, x1 - 5 - pwid / 2);
    const arcTop = 0.75 * apex + 0.125 * (y1 + y2 - 6);
    pc = arcTop + Math.min(14, (y1 - arcTop) / 2);
    if (px - pwid / 2 < cx(0) + 16) pc = Math.min(pc, y(b0.v) - 29);
    pc = Math.max(11, pc);
  } else {
    px = Math.min(Math.max((x1 + x2) / 2, M.l + pwid / 2), W - M.r - pwid / 2);
  }
  el('svg:rect', { x: px - pwid / 2, y: pc - 10, width: pwid, height: 20, rx: 10 }, pill);
  el('svg:text', { x: px, y: pc + 4, 'text-anchor': 'middle' }, pill, label);

  plot.replaceChildren(s);
  path.style.setProperty('--len', path.getTotalLength());
}

function legend(host, roles) {
  roles.forEach((r, i) => { const s = el('span', i === 2 ? { class: 'me' } : {}, host); el('i', { class: `sw${i}`, 'aria-hidden': 'true' }, s); s.append(r); });
}
function chartGroup(id, data) {
  const g = document.getElementById(id), host = $('[data-panels]', g);
  legend($('[data-legend]', g), data.roles);
  const plots = data.panels.map((p, i) => {
    const panel = el('div', { class: 'panel' }, host);
    el('h4', {}, panel, p.title);
    return [el('div', { class: 'plot' }, panel), p, i];
  });
  const draw = () => plots.forEach(([plot, p, i]) => drawPanel(plot, p, i, data.pill));
  draw();
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(host);
  document.fonts?.ready.then(() => { plots.forEach(([plot]) => { plot._w = 0; }); draw(); });
  g._plots = plots;
  return g;
}

const gAR = chartGroup('g-ar', AR);
const gVQA = chartGroup('g-vqa', VQA);
const gRobot = chartGroup('g-robot', ROBOT);

/* ---------- ablation: gain over no STSS, MOSS on top ---------- */
{
  const host = $('#abl-grid');
  const A = [['Something-Something V1', 56.9, [60.0, 59.0, 58.7, 58.3]], ['Diving48', 85.0, [87.7, 86.3, 86.1, 85.7]]];
  const names = ['1st + 2nd (MOSS)', '1st only', '2nd only', '3rd only'];
  A.forEach(([bench, base, vs]) => {
    const col = el('div', {}, host), t = el('p', { class: 'abl-t' }, col, `${bench} `);
    el('span', {}, t, `· without STSS ${f1(base)}`);
    vs.forEach((v, i) => {
      const d = v - base, me = i === 0;
      const row = el('div', { class: `hrow${me ? ' me' : ''}`, tabindex: 0, role: 'img', 'aria-label': `${bench}, ${names[i]}: ${f1(v)} (${sgn(d)})` }, col);
      row.style.setProperty('--i', i - 1);
      el('span', { class: 'lab' }, row, names[i]);
      const trk = el('span', { class: 'trk' }, row);
      el('span', { class: 'fill', style: `width:${d / 3.5 * 100}%` }, trk);
      const val = el('span', { class: 'val' }, row, `${sgn(d)} `);
      el('small', {}, val, `→ ${f1(v)}`);
      hoverable(row, () => trk, () => [['b', `${bench} · ${names[i]}`], ['tv', `${f1(v)}%`], ['tn', `${sgn(d)}%p over no STSS (${f1(base)})`]]);
    });
  });
}

/* ---------- results animate once as they scroll in; the resting state is the finished chart ---------- */
{
  const countUp = (node, from, to, delay, dur = 900, dec = (String(to).split('.')[1] || '').length) => {
    const t0 = performance.now() + delay;
    node.textContent = from.toFixed(dec);
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
      node.textContent = (from + (to - from) * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const play = (g) => {
    clearTimeout(g._t);
    g.classList.remove('pre', 'play');
    void g.offsetWidth;
    g.classList.add('play');
    (g._plots || []).forEach(([plot, , i]) => { const m = plot._me; if (m) countUp(m.node, m.from, m.v, 1000 + i * 120, 900, 1); });
    $$('[data-count]', g).forEach((n) => countUp(n, 0, parseFloat(n.dataset.count), 0, 1100));
    g._t = setTimeout(() => g.classList.remove('play'), 3600);
  };
  const groups = [gAR, gVQA, gRobot, $('#abl'), $('#stats')];
  if (!reduce && hasIO) {
    groups.forEach((g) => g.classList.add('pre'));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      play(e.target);
    }), { threshold: 0.3 });
    groups.forEach((g) => io.observe(g));
  }
  $$('[data-replay]').forEach((b) => b.addEventListener('click', () => { if (!reduce) play(document.getElementById(b.dataset.replay)); }));
}

/* ---------- videos: one task at a time, the two clips play as a pair ---------- */
{
  const CAP = {
    translation: 'MoveSense (left / right). Point left when the circle moves left and right when it moves right. GR00T-N1.5 often fails to tell the two directions apart, while MOSS makes correct decisions on the same examples.',
    rotation: 'MoveSense (clockwise / counter-clockwise). Point right when the circle moves clockwise and left when it moves counter-clockwise. GR00T-N1.5 often confuses the two rotations, while MOSS makes correct decisions on the same examples.',
    pong: 'PongPredict. Point to the cup matching the color of the wall region the ball will reach. GR00T-N1.5 often reacts too late or becomes confused, while MOSS anticipates the target.',
    fast_down: 'Conveyor Pick-and-Place. Pick up the box from the moving conveyor and place it on the shelf in front. GR00T-N1.5 either stays still or mistimes its grasp, while MOSS grasps the box at the right moment.',
  };
  const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.5v11l9-5.5z"/></svg>';
  const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h3v11H4zm5 0h3v11H9z"/></svg>';
  const [va, vb] = $$('#vpair video'), both = (fn) => [va, vb].forEach(fn);
  const btn = $('#v-play'), seek = $('#v-seek'), clock = $('#v-time'), chips = $$('#vid-task button');
  let key = 'fast_down', loaded = false, want = !reduce, inView = false, rate = 1, seeking = false;
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const sync = () => {
    const on = !va.paused;
    btn.innerHTML = on ? PAUSE : PLAY;
    btn.setAttribute('aria-label', on ? 'Pause both clips' : 'Play both clips');
  };
  const start = () => both((v) => { v.playbackRate = rate; v.play().catch(() => {}); });
  const load = (k) => {
    key = k; loaded = true;
    both((v) => { const w = v.dataset.who; v.poster = `static/videos/${w}_${k}.webp`; v.preload = 'auto'; v.src = `static/videos/${w}_${k}.mp4`; });
    $('#vid-cap').textContent = CAP[k];
    seek.value = 0; clock.textContent = '0:00 / 0:00';
    if (want && inView) start();
    sync();
  };
  $('#vid-cap').textContent = CAP[key];
  btn.innerHTML = PLAY;
  chips.forEach((c) => c.addEventListener('click', () => {
    chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
    load(c.dataset.k);
  }));
  btn.addEventListener('click', () => {
    if (!loaded) load(key);
    if (va.paused) { want = true; start(); } else { want = false; both((v) => v.pause()); }
  });
  $('#v-restart').addEventListener('click', () => { if (!loaded) load(key); both((v) => { v.currentTime = 0; }); if (want) start(); });
  $$('#v-rate button').forEach((b) => b.addEventListener('click', () => {
    rate = +b.dataset.r;
    $$('#v-rate button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    both((v) => { v.playbackRate = rate; });
  }));
  seek.addEventListener('input', () => {
    if (!loaded || !va.duration) return;
    seeking = true;
    const t = seek.value / 1000 * va.duration;
    both((v) => { v.currentTime = t; });
  });
  seek.addEventListener('change', () => { seeking = false; });
  // GR00T-N1.5 clip leads: MOSS follows it, and the pair restarts together
  va.addEventListener('timeupdate', () => {
    if (!va.duration) return;
    if (!seeking) seek.value = Math.round(va.currentTime / va.duration * 1000);
    clock.textContent = `${mmss(va.currentTime)} / ${mmss(va.duration)}`;
    if (!vb.seeking && !va.paused && Math.abs(vb.currentTime - va.currentTime) > 0.15) vb.currentTime = va.currentTime;
  });
  va.addEventListener('ended', () => { both((v) => { v.currentTime = 0; }); if (want && inView) start(); });
  va.addEventListener('play', sync); va.addEventListener('pause', sync);
  if (hasIO) {
    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView) { if (!loaded) load(key); else if (want) start(); }
      else both((v) => v.pause());
    }, { threshold: 0.35 }).observe($('#vpair'));
  }
}

/* ---------- citation ---------- */
$('#copy-bib').addEventListener('click', async () => {
  const b = $('#copy-bib');
  try { await navigator.clipboard.writeText($('#bibtex').textContent); b.textContent = 'Copied'; }
  catch { const r = document.createRange(); r.selectNodeContents($('#bibtex')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected'; }
  setTimeout(() => { b.textContent = 'Copy'; }, 1600);
});
