import { chapters, points, essays, themes } from './data.js';
import { mountain, defs, riverPath, riverShape, boat, icons } from './art.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), fx = $('#fx');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const byId = Object.fromEntries(points.map(p => [p.id, p]));
const shuffle = a => { a = [...a]; for (let i = a.length; i--;) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const HOUR = 36e5, EXAM = new Date(2026, 11, 29);

/* ---------- progression, gardée dans le navigateur ---------- */
const KEY = 'overview-of-china';
let S = { xp: 0, p: {}, essays: {} };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const st = id => S.p[id] || { r: 0, b: 0, d: 0 };
const level = p => { const s = st(p.id); return (s.r + Math.min(s.b, 2)) / 3; };
const avg = ps => ps.reduce((n, p) => n + level(p), 0) / ps.length;
const due = () => points.filter(p => { const s = st(p.id); return (s.r || s.b || s.d) && s.b < 3 && s.d <= Date.now(); });
function answer(p, ok) {
  const s = st(p.id), b = ok ? Math.min(3, s.b + 1) : Math.max(0, s.b - 1);
  S.p[p.id] = { ...s, b, d: Date.now() + (ok ? [0, 4, 20, 40][b] * HOUR : 1) }; save();
}
// Les rangs suivent les grades de l'examen impérial (chapitre 10).
const RANKS = [[0, 'Apprenti', 'avant le premier examen'], [150, 'Tongsheng', 'candidat'], [400, 'Xiucai', 'lettré du comté'], [900, 'Juren', 'lettré de la province'], [1600, 'Gongshi', 'reçu à la capitale'], [2500, 'Jinshi', "reçu devant l'empereur"], [3600, 'Zhuangyuan', "premier de l'empire"]];
const rankAt = xp => RANKS.findLastIndex(r => xp >= r[0]);

/* ---------- mouvement ---------- */
// Un vrai ressort amorti, converti en courbe CSS linear().
function springCurve(k, c) {
  let x = 0, v = 0, out = [0]; const dt = 1 / 240, T = 240;
  for (let i = 1; i <= T; i++) { v += (k * (1 - x) - c * v) * dt; x += v * dt; if (i % 8 === 0) out.push(+x.toFixed(3)); }
  out[out.length - 1] = 1; return `linear(${out.join(',')})`;
}
const SPRING = CSS.supports('transition-timing-function', 'linear(0,1)') ? springCurve(190, 17) : 'cubic-bezier(.3,1.4,.5,1)';
document.documentElement.style.setProperty('--spring', SPRING);

function splash(x, y, color = '--mala', n = 11) {
  if (calm.matches) return;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'), s = 7 + Math.random() * 20, a = Math.random() * 6.28, r = 40 + Math.random() * 90;
    d.style.cssText = `left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s * (.8 + Math.random() * .4)}px;background:var(${color})`;
    fx.append(d);
    d.animate([{ transform: 'scale(.2)', opacity: .95 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(${a * 60}deg) scale(1)`, opacity: .85, offset: .55 },
    { transform: `translate(${Math.cos(a) * r * 1.08}px,${Math.sin(a) * r + 46}px) scale(0)`, opacity: 0 }], { duration: 750 + Math.random() * 350, easing: 'cubic-bezier(.15,.8,.35,1)' }).onfinish = () => d.remove();
  }
}
function gain(n, at) {
  const before = rankAt(S.xp); S.xp += n; save(); drawTop();
  if (at) {
    const x = Math.min(innerWidth - 90, Math.max(10, at[0] - 30)), b = document.createElement('b');
    b.textContent = `+${n}`; b.style.cssText = `left:${x}px;top:${at[1] - 30}px`; fx.append(b);
    b.animate([{ transform: 'translateY(10px) scale(.5)', opacity: 0 }, { transform: 'translateY(-26px) scale(1.1)', opacity: 1, offset: .3 }, { transform: 'translateY(-74px)', opacity: 0 }], { duration: 1100, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => b.remove();
    splash(at[0], at[1]);
  }
  const now = rankAt(S.xp);
  if (now > before) toast(`<b>${RANKS[now][1]}</b>Nouveau rang : ${RANKS[now][2]}`);
}
function toast(html) {
  $('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.innerHTML = html; document.body.append(t);
  splash(innerWidth / 2, 110, '--ocre', 16);
  setTimeout(() => t.animate([{}, { opacity: 0, transform: 'translateY(-20px)' }], { duration: 300 }).onfinish = () => t.remove(), 2800);
}
const centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/* ---------- cadre ---------- */
function drawTop() {
  const i = rankAt(S.xp), next = RANKS[i + 1], v = next ? (S.xp - RANKS[i][0]) / (next[0] - RANKS[i][0]) : 1;
  const days = Math.ceil((EXAM - new Date().setHours(0, 0, 0, 0)) / 864e5);
  if (!$('.rank')) $('#top').innerHTML = `<a class="brand" href="#/">Overview of China</a><div class="stats"><span class="days"></span><a class="rank" href="#/reviser"><span><b></b><em class="sr">points :</em><i style="font-style:normal"></i></span><div class="bar"><i></i></div></a></div>`;
  $('.days').textContent = days > 0 ? `J-${days}` : days === 0 ? "C'est aujourd'hui" : '';
  $('.rank b').textContent = RANKS[i][1]; $('.rank span i').textContent = S.xp; $('.rank .bar i').style.setProperty('--v', v);
}
const TABS = [['', 'Rivière', 'river'], ['idees', 'Idées', 'idea'], ['reviser', 'Réviser', 'review'], ['essay', 'Essay', 'essay']];
$('#tabs').innerHTML = TABS.map(([h, t, i]) => `<a href="#/${h}" data-t="${h}">${icons[i]}${t}</a>`).join('');
document.body.insertAdjacentHTML('afterbegin', defs);

/* ---------- navigation ---------- */
let leave = null, mapY = null;
const routes = { '': home, c: chapter, idees: ideas, reviser: review, essay: essay, quiz: quizPage };
function go() {
  const [, name = '', arg] = location.hash.split('/');
  const from = document.body.dataset.route, view = routes[name] || home;
  if (from === '' && name) mapY = scrollY;
  if (from === '' && name === 'c') $(`.node[data-n="${arg}"] .mount`)?.style.setProperty('view-transition-name', 'mount');
  const swap = () => {
    leave?.(); leave = null; document.body.dataset.route = name;
    document.body.classList.toggle('quiz', name === 'quiz');
    const tab = name === 'c' ? '' : name;
    $$('#tabs a').forEach(a => a.dataset.t === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    view(arg);
    scrollTo({ top: name === '' && mapY != null ? mapY : 0, behavior: 'instant' });
  };
  if (document.startViewTransition && !calm.matches && from != null) {
    const t = document.startViewTransition(swap);
    t.ready.catch(() => { }); t.finished.finally(() => $$('.node .mount').forEach(m => m.style.viewTransitionName = ''));
  } else swap();
  if (from != null) app.focus({ preventScroll: true });
}
addEventListener('hashchange', go);

/* ---------- la rivière ---------- */
function home() {
  const total = avg(points), next = chapters.find(c => avg(c.points) < .6) || chapters.at(-1);
  app.innerHTML = `<div class="intro"><h1>Descends la rivière</h1><p>13 chapitres, ${points.length} idées simples. Chaque montagne prend ses couleurs quand tu la connais.</p>
    <a class="btn" href="#/c/${next.n}">${total ? 'Continuer' : 'Commencer'} : ${next.en}</a></div><div class="map"></div>`;
  const map = $('.map'); let raf = 0, io;
  const build = () => {
    cancelAnimationFrame(raf); io?.disconnect();
    const W = map.clientWidth, big = W > 640, mw = big ? 270 : Math.min(190, W * .5), step = big ? 236 : 218, rw = big ? 62 : 40, H = step * chapters.length + 90;
    const side = i => i % 2 ? 1 : -1, nx = i => W * (.5 + side(i) * (big ? .22 : .235)), rx = i => W * (.5 - side(i) * (big ? .2 : .3));
    const pts = [[W * .8, -40], ...chapters.map((_, i) => [rx(i), i * step + step * .5]), [W * .5, H]];
    map.style.height = H + 'px';
    const mid = document.createElementNS('http://www.w3.org/2000/svg', 'path'); mid.setAttribute('d', riverPath(pts));
    const R = riverShape(mid, rw), segs = R.ripples[0].map((_, i) => `<g>${R.ripples.map(r => r[i] ? `<path class="r-line" d="${r[i]}"/>` : '').join('')}</g>`).join('');
    map.innerHTML = `<svg class="river" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="r-bank" d="${R.bank}"/><path class="r-water" d="${R.water}"/>${segs}</svg>` +
      chapters.map((c, i) => { const v = avg(c.points); return `<a class="node ${side(i) < 0 ? 'l' : 'r'}" data-n="${c.n}" href="#/c/${c.n}" style="--w:${mw}px;left:${nx(i)}px;top:${i * step + 8}px">${mountain(c.n, v)}<span class="zh" lang="zh" aria-hidden="true">${c.zh}</span><h2>${c.en}</h2><p>${v ? Math.round(v * 100) + ' % acquis' : c.points.length + ' idées'}</p></a>`; }).join('') + boat;
    // L'eau ne bouge que dans la partie visible.
    io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('flow', e.isIntersecting)));
    $$('.river g').forEach(g => io.observe(g));
    // Le bateau rejoint le chapitre en cours avec un ressort.
    const path = mid, b = $('.boat'), len = path.getTotalLength();
    const at = y => { let a = 0, z = len; for (let i = 0; i < 18; i++) { const m = (a + z) / 2; path.getPointAtLength(m).y < y ? a = m : z = m; } return a; };
    const goal = at((next.n - 1) * step + step * .5), start = S.boat != null ? at((S.boat - 1) * step + step * .5) : at(10);
    S.boat = next.n; save();
    let x = calm.matches ? goal : start, v = 0, t0 = performance.now(), tick = t0;
    const move = now => {
      const dt = Math.min(.03, (now - tick) / 1000); tick = now;
      v += (goal - x) * 9 * dt - v * 5.200 * dt; x += v * dt;
      const p = path.getPointAtLength(Math.max(0, x)), t = (now - t0) / 1000;
      b.style.transform = `translate(${p.x}px,${p.y + Math.sin(t * 1.9) * 2.500}px) rotate(${Math.sin(t * 1.300) * 4 + Math.max(-9, Math.min(9, v * .03))}deg)`;
      if (!calm.matches) raf = requestAnimationFrame(move);
    };
    // Boucle active seulement quand le bateau est à l'écran ou en route.
    const eye = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting || Math.abs(goal - x) > 1) { tick = performance.now(); raf = requestAnimationFrame(move); } });
    move(tick); eye.observe(b); const old = io; io = { disconnect() { old.disconnect(); eye.disconnect(); } };
  };
  build();
  let w = innerWidth, tm; const rs = () => { if (innerWidth !== w) { w = innerWidth; clearTimeout(tm); tm = setTimeout(build, 150); } };
  addEventListener('resize', rs);
  leave = () => { cancelAnimationFrame(raf); clearTimeout(tm); io.disconnect(); removeEventListener('resize', rs); };
}

/* ---------- cartes d'idées ---------- */
const drop = v => `<svg class="drop" viewBox="0 0 24 28" aria-hidden="true" style="--lv:${v}"><defs><clipPath id="dc"><path d="M12 1C17 8 22 12 22 18a10 9.500 0 0 1-20 0C2 12 7 8 12 1Z"/></clipPath></defs><g clip-path="url(#dc)"><rect class="bg" width="24" height="28"/><path class="fg" d="M-2 2C4-1 8 5 13 2s9-1 13 0v30H-2Z"/></g></svg>`;
const li = (e, i) => `<li class="${e.extra ? 'extra' : ''}" style="--i:${i}">${e.extra ? '<em>En plus du cours. </em>' : ''}${e.t}</li>`;
const card = (p, i = 0) => `<li class="card" data-id="${p.id}" style="--i:${Math.min(i, 9)}"><h3><button class="head" aria-expanded="false" aria-controls="b${p.id}"><span lang="en"><b>${p.title}</b><span>${p.short}</span></span>${drop(level(p))}</button></h3>
  <div class="fold-box" id="b${p.id}"><div><div class="body stag"></div></div></div></li>`;
function fill(el) {
  const p = byId[el.dataset.id], body = $('.body', el), more = p.ex.slice(2);
  if (body.childElementCount) return;
  body.innerHTML = `<p class="say" lang="en" style="--i:0">${p.say}</p><p class="fr" style="--i:1">${p.fr}</p>
    <ul class="ex" lang="en" style="--i:2">${p.ex.slice(0, 2).map(li).join('')}</ul>
    ${more.length ? `<div class="fold-box more" id="m${p.id}"><div><ul class="ex" lang="en"></ul></div></div>` : ''}
    <div class="row" style="--i:3">${more.length ? `<button class="btn soft" data-a="more">${more.length > 1 ? `Voir ${more.length} autres exemples` : 'Voir un autre exemple'}</button>` : ''}
    <button class="btn ok" data-a="got">${st(p.id).r ? 'Suivant' : "J'ai compris"}</button></div>`;
}
const toggle = (el, on = !el.classList.contains('open')) => { if (on) { fill(el); el.offsetHeight; } el.classList.toggle('open', on); $('.head', el).setAttribute('aria-expanded', on); };
app.addEventListener('click', e => {
  const el = e.target.closest('.card'); if (!el) return;
  const a = e.target.closest('[data-a]')?.dataset.a, p = byId[el.dataset.id];
  if (e.target.closest('.head')) return toggle(el);
  if (a === 'more') {
    const m = $('.more', el); $('ul', m).innerHTML = p.ex.slice(2).map(li).join(''); $('ul', m).classList.add('stag', 'in'); m.classList.add('open');
    const got = $('[data-a=got]', el); got.focus({ preventScroll: true }); e.target.closest('button').remove();
  }
  if (a === 'got') {
    const s = st(p.id), pos = centre(e.target);
    if (!s.r) { S.p[p.id] = { ...s, r: 1, d: Date.now() }; gain(5, pos); }
    $('.drop', el).style.setProperty('--lv', level(p));
    const c = chapters[p.ch - 1], bar = $('.hero .bar i');
    if (bar) { bar.style.setProperty('--v', avg(c.points)); $('.hero .rise').style.setProperty('--lv', avg(c.points)); $('.hero .pc').textContent = pc(c); }
    const all = $$('.card'), nx = all[all.indexOf(el) + 1];
    toggle(el, false);
    if (nx) { toggle(nx, true); $('.head', nx).focus({ preventScroll: true }); setTimeout(() => nx.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }), 420); }
    else { $('.head', el).focus({ preventScroll: true }); $('.cta .btn')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 700, easing: SPRING }); }
  }
});
const pc = c => `${c.points.filter(p => st(p.id).r).length} idées lues sur ${c.points.length}`;

function chapter(n) {
  const c = chapters[n - 1]; if (!c) return home();
  app.innerHTML = `<section class="hero"><a class="icon" href="#/" aria-label="Retour à la rivière">${icons.back}</a>${mountain(c.n, avg(c.points))}
    <h1 lang="en">${c.en}</h1><p><span class="zh" lang="zh">${c.zh}</span> ${c.fr}</p><div class="bar"><i style="--v:${avg(c.points)}"></i></div><p class="pc">${pc(c)}</p></section>
    <ul class="list stag in">${c.points.map(card).join('')}</ul>
    <div class="cta"><a class="btn wide" href="#/quiz/c${c.n}">Quiz du chapitre</a></div>
    <section class="book"><h2>Questions du livre</h2><ol lang="en">${c.book.map(q => `<li>${q}</li>`).join('')}</ol></section>`;
  $('.hero .mount').style.viewTransitionName = 'mount';
}

function ideas() {
  const f = ideas.f ||= { t: 'daily', q: '' };
  app.innerHTML = `<section class="page"><h1>Les grandes idées</h1><p>Le même thème revient dans plusieurs chapitres. C'est ce qu'il te faut pour l'essay : une idée, puis des exemples partout.</p>
    <div class="chips" role="group" aria-label="Thèmes">${themes.map(([k, t]) => `<button class="chip" data-k="${k}">${t}</button>`).join('')}</div>
    <input class="search" type="search" placeholder="Chercher un mot : tea, Confucius, moon…" aria-label="Chercher dans toutes les idées"><div class="res"></div></section>`;
  const draw = () => {
    const q = f.q.trim().toLowerCase();
    const ps = points.filter(p => q ? [p.title, p.short, p.say, p.fr, ...p.ex.map(e => e.t)].join(' ').toLowerCase().includes(q) : p.tags.includes(f.t));
    $$('.chip').forEach(b => b.setAttribute('aria-pressed', !q && b.dataset.k === f.t));
    let i = 0;
    $('.res').innerHTML = ps.length ? chapters.map(c => { const l = ps.filter(p => p.ch === c.n); return l.length ? `<h2 class="from" lang="en">${c.en}</h2><ul class="list stag in">${l.map(p => card(p, i++)).join('')}</ul>` : ''; }).join('') : `<p>Rien pour « ${q.replace(/[<&]/g, '')} ». Essaie un mot anglais plus court.</p>`;
  };
  $('.search').value = f.q;
  $('.search').oninput = e => { f.q = e.target.value; draw(); };
  $('.chips').onclick = e => { const b = e.target.closest('.chip'); if (b) { f.t = b.dataset.k; f.q = $('.search').value = ''; draw(); } };
  draw();
}

/* ---------- réviser ---------- */
function review() {
  const d = due().length, seen = points.filter(p => st(p.id).r || st(p.id).b).length, r = rankAt(S.xp);
  app.innerHTML = `<section class="page"><h1>Réviser</h1><p>${seen} idées vues sur ${points.length}. Les questions ratées reviennent plus souvent.</p><div class="stack two">
    <div class="panel"><h2>Session rapide</h2><p>${d ? `${d} ${d > 1 ? 'idées à revoir' : 'idée à revoir'} maintenant. 10 questions, environ 3 minutes.` : '10 questions mélangées, avec des idées nouvelles.'}</p><a class="btn" href="#/quiz/mix">Lancer</a></div>
    <div class="panel"><h2>Examen blanc</h2><p>Comme la partie I : 20 questions, 20 minutes, les réponses à la fin.${S.best != null ? ` Ton record : ${S.best}/20.` : ''}</p><a class="btn" href="#/quiz/exam">Lancer</a></div></div>
    <div class="panel" style="margin-top:14px"><h2>Ton rang</h2><p>Les grades de l'ancien examen impérial (chapitre 10).</p><ol class="ranks">${RANKS.map(([x, n, t], i) => `<li class="${i === r ? 'now' : i < r ? 'got' : ''}"><b>${n}</b><span>${t}</span><i>${x}</i></li>`).join('')}</ol></div>
    <p style="margin-top:18px"><button class="quiet">Effacer ma progression</button></p></section>`;
  $('.quiet').onclick = e => {
    if (e.target.dataset.sure) { S = { xp: 0, p: {}, essays: {} }; save(); mapY = null; drawTop(); review(); }
    else { e.target.dataset.sure = 1; e.target.textContent = 'Appuie encore pour tout effacer, essays compris'; }
  };
}

/* ---------- quiz ---------- */
function pickSet(arg) {
  const weak = ps => shuffle(ps).sort((a, b) => st(a.id).b - st(b.id).b);
  if (arg?.[0] === 'c' && chapters[arg.slice(1) - 1]) return weak(chapters[arg.slice(1) - 1].points).slice(0, 8);
  if (arg === 'exam') return shuffle(points).slice(0, 20);
  const d = weak(due()), rest = shuffle(points.filter(p => !d.includes(p))).sort((a, b) => (st(b.id).r - st(a.id).r) || (st(a.id).b - st(b.id).b));
  return shuffle([...d, ...rest].slice(0, 10));
}
function quizPage(arg) {
  const exam = arg === 'exam', set = pickSet(arg), home = arg?.[0] === 'c' ? '#/c/' + arg.slice(1) : '#/reviser';
  let queue = set.map((p, i) => ({ p, kind: exam ? 'mcq' : i % 5 === 2 ? 'pick' : i % 5 === 4 ? 'recall' : 'mcq' }));
  if (!exam) queue.splice(3, 0, { kind: 'match', ps: shuffle(arg?.[0] === 'c' ? chapters[arg.slice(1) - 1].points : set).slice(0, 4) });
  const total = queue.length, missed = new Set(); let done = 0, combo = 0, right = 0, earned = 0, alive = true, timer;
  app.innerHTML = `<div class="qtop"><a class="icon" href="${home}" aria-label="Quitter le quiz">${icons.close}</a><div class="bar" role="progressbar" aria-label="Progression" aria-valuemin="0" aria-valuemax="${total}"><i></i></div><span class="${exam ? 'clock' : 'combo'}"></span></div><div class="stage"></div>`;
  const stage = $('.stage');
  if (exam) { const end = Date.now() + 20 * 60e3, c = $('.clock'); const t = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); c.textContent = clock(s); c.classList.toggle('late', s < 120); if (!s) finish(); }; t(); timer = setInterval(t, 500); }
  const key = e => { if (/^[1-4]$/.test(e.key) && !e.metaKey && !e.ctrlKey) $$('.opts>.opt:not([disabled])', stage)[e.key - 1]?.click(); };
  addEventListener('keydown', key);
  leave = () => { alive = false; clearInterval(timer); removeEventListener('keydown', key); };
  const reward = (n, pos) => { earned += n; gain(n, pos); };
  const bar = () => { $('.qtop .bar i').style.setProperty('--v', done / total); $('.qtop .bar').setAttribute('aria-valuenow', done); if (!exam) $('.combo').textContent = combo > 1 ? `×${combo}` : ''; };
  const slide = async html => {
    const old = $('.q', stage);
    if (old && !calm.matches) await old.animate([{}, { transform: 'translateX(-60px) rotate(-1deg)', opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished;
    if (!alive) return false;
    stage.innerHTML = html; scrollTo({ top: 0, behavior: 'instant' });
    $('.q', stage).animate([{ transform: 'translateX(70px) rotate(1deg)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: calm.matches ? 1 : 620, easing: SPRING });
    return true;
  };
  const foot = (label, fn) => { $('.foot', stage).innerHTML = `<button class="btn">${label}</button>`; const b = $('.foot .btn', stage); b.onclick = () => { b.disabled = true; fn(); }; b.focus({ preventScroll: true }); };
  const verdict = (item, ok, pos) => {
    if (item.p) { answer(item.p, ok); ok ? item.retry || right++ : missed.add(item.p); }
    if (ok) { combo++; done++; reward(item.retry ? 5 : combo >= 3 ? 15 : 10, pos); } else { combo = 0; if (item.retry) done++; else queue.push({ ...item, kind: 'mcq', retry: true }); }
    bar();
  };
  const explain = (p, ok) => { $('.q', stage).insertAdjacentHTML('beforeend', `<div class="why ${ok ? '' : 'no'}"><b>${ok ? ['Exact !', 'Bien vu !', 'Parfait !'][Math.random() * 3 | 0] : 'Pas encore. À retenir :'}</b><span lang="en">${p.say}</span></div>`); $('#say').textContent = ok ? 'Bonne réponse' : `Mauvaise réponse. Bonne réponse : ${p.q.right}`; $('.why', stage).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };

  async function next() {
    bar(); const it = queue.shift(); if (!it) return finish();
    if (it.kind === 'match') return match(it);
    if (it.kind === 'recall') return recall(it);
    const p = it.p, pick = it.kind === 'pick', good = pick ? p.title : p.q.right;
    const opts = shuffle(pick ? [p.title, ...shuffle(chapters[p.ch - 1].points.filter(x => x !== p)).slice(0, 3).map(x => x.title)] : p.q.opts);
    if (!await slide(`<div class="q"><p class="hint">${it.retry ? 'On réessaie' : pick ? 'Quelle idée correspond ?' : chapters[p.ch - 1].en}</p><h1 ${pick ? 'style="font-size:1.45rem;line-height:1.3"' : 'lang="en"'}>${pick ? p.fr : p.q.q}</h1><div class="opts" lang="en">${opts.map(o => `<button class="opt">${o}</button>`).join('')}</div></div><div class="foot"></div>`)) return;
    $$('.opt', stage).forEach((b, i) => b.onclick = e => {
      const r = b.getBoundingClientRect(), hit = e.clientX ? [e.clientX, e.clientY] : centre(b), ok = opts[i] === good;
      b.style.setProperty('--x', hit[0] - r.left + 'px'); b.style.setProperty('--y', hit[1] - r.top + 'px');
      $$('.opt', stage).forEach((o, j) => { o.disabled = true; if (!exam && opts[j] === good) o.classList.add('good'); else if (o !== b) o.classList.add('dim'); });
      if (exam) { b.classList.add('sel'); answer(p, ok); ok ? right++ : missed.add(p); done++; bar(); return setTimeout(() => alive && next(), 340); }
      if (!ok) b.classList.add('bad');
      verdict(it, ok, hit); explain(p, ok); foot('Continuer', next);
    });
  }
  async function recall(it) {
    const p = it.p;
    if (!await slide(`<div class="q"><p class="hint">Comme à l'essay : explique à voix haute, en anglais</p><h1 lang="en">${p.title}</h1><p lang="en">${p.short}</p></div><div class="foot"></div>`)) return;
    foot('Voir la réponse', () => {
      $('.q', stage).insertAdjacentHTML('beforeend', `<div class="stag in" style="display:grid;gap:14px"><p class="say" lang="en">${p.say}</p><ul class="ex" lang="en" style="--i:1">${p.ex.slice(0, 3).map(li).join('')}</ul></div>`);
      $('.foot', stage).innerHTML = `<button class="btn soft">Pas encore</button><button class="btn ok">Je l'avais</button>`;
      const [no, yes] = $$('.foot .btn', stage), end = ok => e => { no.disabled = yes.disabled = true; verdict(it, ok, centre(e.currentTarget)); setTimeout(() => alive && next(), ok ? 380 : 0); };
      no.onclick = end(false); yes.onclick = end(true); yes.focus({ preventScroll: true });
    });
  }
  async function match(it) {
    const L = shuffle(it.ps), R = shuffle(it.ps); let sel = null, left = L.length, bad = 0;
    const col = (a, k) => `<div>${a.map(p => `<button class="opt" data-s="${k}" data-id="${p.id}">${p[k]}</button>`).join('')}</div>`;
    if (!await slide(`<div class="q"><p class="hint">Quatre paires</p><h1>Relie les idées</h1><div class="pairs" lang="en">${col(L, 'title')}${col(R, 'short')}</div></div><div class="foot"></div>`)) return;
    $('.pairs', stage).onclick = e => {
      const b = e.target.closest('.opt'); if (!b || b.disabled) return;
      b.classList.remove('bad');
      if (!sel || sel.dataset.s === b.dataset.s) { sel?.classList.remove('sel'); sel = sel === b ? null : b; sel?.classList.add('sel'); return; }
      const a = sel; sel = null; a.classList.remove('sel');
      if (a.dataset.id !== b.dataset.id) { bad++; for (const x of [a, b]) { x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 650); } return; }
      for (const x of [a, b]) { x.classList.add('good', 'gone'); x.disabled = true; splash(...centre(x), '--mala', 5); }
      if (!--left) { done++; if (bad < 2) { combo++; reward(20, centre(b)); } else { combo = 0; reward(8, centre(b)); } bar(); foot('Continuer', next); }
    };
  }
  async function finish() {
    if (!alive) return; clearInterval(timer);
    const n = set.length, c = arg?.[0] === 'c' ? chapters[arg.slice(1) - 1] : null, rec = exam && right > (S.best ?? -1);
    if (exam) { if (rec) S.best = right; if (right) reward(right * 8); save(); }
    const ratio = right / n, title = ratio === 1 ? 'Sans faute' : ratio >= .7 ? 'Beau parcours' : 'Tu avances';
    if (!await slide(`<div class="q end">${mountain(c ? c.n : 3, 0)}<h1>${title}</h1><p>${right} sur ${n}${exam ? '' : ' du premier coup'}, +${earned} points.${rec ? ' Nouveau record.' : ''}</p>
      ${missed.size ? `<div class="stack" style="width:100%"><h2>À revoir</h2><ul class="miss" lang="en">${[...missed].map(p => `<li><b>${p.q.q}</b><br>${p.q.right}</li>`).join('')}</ul></div>` : ''}</div>
      <div class="foot"><a class="btn soft" href="${home}">Terminer</a><button class="btn">Rejouer</button></div>`)) return;
    $('button', $('.foot', stage)).onclick = () => { leave(); quizPage(arg); };
    setTimeout(() => { if (!alive) return; $('.rise', stage).style.setProperty('--lv', c ? avg(c.points) : ratio); if (ratio >= .7) splash(...centre($('.mount', stage)), '--ocre', 22); }, 350);
  }
  next();
}
const clock = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;

/* ---------- essay ---------- */
function essay(id) {
  const e = essays[id - 1];
  if (!e) {
    app.innerHTML = `<section class="page"><h1>S'entraîner à l'essay</h1><p>Le vrai sujet n'est pas connu. Ces ${essays.length} sujets viennent des questions du livre et des idées qui reviennent le plus. Fais-en au moins deux à la main avant l'examen.</p>
      <p><a class="btn" href="#/essay/${1 + (Math.random() * essays.length | 0)}">Sujet surprise</a></p>
      <div class="stack stag in">${essays.map((x, i) => `<a class="subject" href="#/essay/${x.id}" style="--i:${Math.min(i, 9)}"><span><b>${x.short}</b><span lang="en">${x.q}</span></span>${S.essays[x.id]?.done ? '<i class="done">Fait</i>' : S.essays[x.id]?.t ? '<i class="done" style="color:var(--ocre)">Brouillon</i>' : ''}</a>`).join('')}</div></section>`;
    return;
  }
  const d = S.essays[e.id] ||= { t: '' };
  app.innerHTML = `<section class="essay"><a class="icon" href="#/essay" aria-label="Retour aux sujets" style="margin-left:-10px">${icons.back}</a><h1 lang="en">${e.q}</h1>
    <div class="row"><button class="btn" data-a="time">Lancer 40 min</button><button class="btn soft" data-a="plan" aria-expanded="false">Voir le plan</button><span class="clock" hidden></span></div>
    <div class="fold-box" id="plan"><div><div class="plan" lang="en" style="padding-top:16px"><h3 lang="fr">Introduction (5 min de plan, puis on écrit)</h3><p>${e.intro}</p><h3 lang="fr">Trois paragraphes</h3><ul class="ex">${e.args.map(a => `<li>${a}</li>`).join('')}</ul><h3 lang="fr">Conclusion</h3><p>${e.end}</p></div></div></div>
    <p style="margin:18px 0 8px"><b>Des faits à placer.</b> Ils s'allument quand tu les écris.</p><ul class="facts" lang="en">${e.facts.map(f => `<li>${f.t}</li>`).join('')}</ul>
    <label class="sr" for="tx">Ton essay</label><textarea id="tx" lang="en" spellcheck="false" autocorrect="off" autocapitalize="sentences" style="margin-top:14px" placeholder="In my opinion…"></textarea>
    <div class="row" style="margin-top:12px"><span class="count"></span><button class="btn ok" data-a="done" style="margin-left:auto">J'ai fini</button></div><div class="out" aria-live="polite" style="margin-top:14px"></div></section>`;
  const tx = $('#tx'), items = $$('.facts li'); tx.value = d.t;
  const words = () => (tx.value.match(/[\p{L}\p{N}'’-]+/gu) || []).length;
  const upd = first => {
    const text = tx.value.replace(/’/g, "'");
    items.forEach((el, i) => { const h = e.facts[i].re.test(text); if (h && !el.classList.contains('hit') && !first) splash(...centre(el), '--mala', 6); el.classList.toggle('hit', h); });
    const n = words(); $('.count').textContent = `${n} mot${n > 1 ? 's' : ''}`;
  };
  tx.oninput = () => { d.t = tx.value; save(); upd(); }; upd(true);
  let timer; leave = () => clearInterval(timer);
  $('.essay').onclick = ev => {
    const b = ev.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'plan') { const on = $('#plan').classList.toggle('open'); b.textContent = on ? 'Cacher le plan' : 'Voir le plan'; b.setAttribute('aria-expanded', on); }
    if (b.dataset.a === 'time') {
      const end = Date.now() + 40 * 60e3, c = $('.clock'); clearInterval(timer); c.hidden = false; b.textContent = 'Relancer'; tx.focus();
      const t = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); c.textContent = clock(s); c.classList.toggle('late', s < 300); if (!s) { clearInterval(timer); toast('<b>Temps écoulé</b>Pose le stylo et relis-toi.'); } }; t(); timer = setInterval(t, 500);
    }
    if (b.dataset.a === 'done') {
      const n = words(), miss = items.filter(x => !x.classList.contains('hit')).map(x => x.textContent), ok = n >= 120;
      if (ok && !d.done) { d.done = true; gain(60, centre(b)); } save(); if (ok) clearInterval(timer);
      $('.out').innerHTML = `<div class="panel"><h2>${ok ? 'Bien joué' : 'Encore un peu'}</h2><p>${n} mots. ${ok ? `Vise 200 à 300 mots : c'est un repère, le prof n'a pas donné de longueur.` : 'Écris au moins 120 mots pour valider ce sujet.'}</p>
        <p>${miss.length ? `Faits que tu n'as pas utilisés : <span lang="en">${miss.join(' ; ')}</span>.` : 'Tu as placé tous les faits.'}</p><p>Relis avec trois questions : ai-je répondu au sujet ? un exemple par paragraphe ? des phrases courtes ?</p></div>`;
      $('.out').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  };
}

drawTop(); go();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
