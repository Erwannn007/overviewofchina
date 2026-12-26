import { chapters, points, essays, themes } from './data.js';
import { mountain, defs, riverPath, riverShape, boat, icons } from './art.js';
import { topics, qs, models, parts, order, split, plain, keys, grade, hit } from './fiche.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), fx = $('#fx');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const byId = Object.fromEntries(points.map(p => [p.id, p]));
const shuffle = a => { a = [...a]; for (let i = a.length; i--;) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const HOUR = 36e5, EXAM = new Date(2026, 11, 29);

/* ---------- progression, gardée dans le navigateur ---------- */
const KEY = 'overview-of-china';
const fresh = () => ({ p: {}, essays: {}, k: {}, q: {} });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const st = id => S.p[id] || { r: 0, b: 0, d: 0 };
const level = p => { const s = st(p.id); return (s.r + Math.min(s.b, 2)) / 3; };
const avg = ps => ps.reduce((n, p) => n + level(p), 0) / ps.length;
function answer(p, ok) { const s = st(p.id); S.p[p.id] = { ...s, b: ok ? Math.min(3, s.b + 1) : Math.max(0, s.b - 1) }; save(); }
// Une phrase : b0 jamais vue, b1 trous remplis, b2 et plus = écrite de mémoire. Elle revient à la date d.
const all = topics.flatMap(t => t.s), sk = id => S.k[id] || { b: 0, d: 0 };
const known = () => all.filter(s => sk(s.id).b >= 2).length;
const lv = t => t.s.reduce((n, s) => n + Math.min(3, sk(s.id).b), 0) / 15;
const learnt = t => t.s.every(s => sk(s.id).b >= 2);
const toReview = () => all.filter(s => { const x = sk(s.id); return x.seen && x.d <= Date.now(); });
function mark(s, ok, b) {
  const before = rankAt(known()), x = sk(s.id);
  const nb = ok ? Math.min(5, Math.max(x.b, b)) : Math.min(x.b, 1);
  S.k[s.id] = { b: nb, seen: x.seen || b >= 2, d: ok ? Date.now() + [0, 0, 3, 10, 20, 30][nb] * HOUR : 0 }; save(); drawTop();
  const now = rankAt(known()); if (now > before) toast(`<b>${RANKS[now][1]}</b>${RANKS[now][0]} phrases sues : ${RANKS[now][2]}`);
}
// Les rangs suivent les grades de l'examen impérial : seules les phrases écrites de mémoire comptent.
const RANKS = [[0, 'Apprenti', 'avant le premier examen'], [5, 'Tongsheng', 'candidat'], [15, 'Xiucai', 'lettré du comté'], [30, 'Juren', 'lettré de la province'], [50, 'Gongshi', 'reçu à la capitale'], [75, 'Jinshi', "reçu devant l'empereur"], [100, 'Zhuangyuan', "premier de l'empire"]];
const rankAt = n => RANKS.findLastIndex(r => n >= r[0]);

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
function toast(html) {
  $('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.innerHTML = html; document.body.append(t);
  splash(innerWidth / 2, 110, '--ocre', 16);
  setTimeout(() => t.animate([{}, { opacity: 0, transform: 'translateY(-20px)' }], { duration: 300 }).onfinish = () => t.remove(), 2800);
}
const centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/* ---------- cadre ---------- */
const daysLeft = () => Math.round((EXAM - new Date().setHours(0, 0, 0, 0)) / 864e5);
function drawTop() {
  const n = known(), d = daysLeft();
  if (!$('.rank')) $('#top').innerHTML = `<a class="brand" href="#/">Overview of China</a><div class="stats"><span class="days"></span><div class="rank"><span><b></b><em></em></span><div class="bar"><i></i></div></div></div>`;
  $('.days').textContent = d > 0 ? `J-${d}` : d === 0 ? "C'est aujourd'hui" : '';
  $('.rank b').textContent = RANKS[rankAt(n)][1]; $('.rank em').textContent = `${n}/${all.length}`; $('.rank .bar i').style.setProperty('--v', n / all.length);
}
const TABS = [['', "Aujourd'hui", 'river'], ['sujets', 'Sujets', 'idea'], ['essay', 'Essay', 'essay'], ['qcm', 'QCM', 'review']];
const TAB = { t: 'sujets', cours: 'sujets', c: 'sujets', idees: 'sujets' };
$('#tabs').innerHTML = TABS.map(([h, t, i]) => `<a href="#/${h}" data-t="${h}">${icons[i]}${t}</a>`).join('');
document.body.insertAdjacentHTML('afterbegin', defs);

/* ---------- navigation ---------- */
let leave = null, mapY = null;
const FULL = ['lecon', 'reciter', 'rappel', 'quiz'];
const routes = { '': today, sujets: subjects, t: topic, lecon: lesson, reciter: a => run([{ k: 'para', t: topics[a - 1] }], '#/t/' + a), rappel: recallPage, cours: course, c: chapter, idees: ideas, qcm: qcm, quiz: quizPage, essay: essay };
function go() {
  let [, name = '', arg] = location.hash.split('/');
  if (!(name in routes) || ((name === 't' || name === 'lecon' || name === 'reciter') && !topics[arg - 1])) name = '';
  const from = document.body.dataset.route;
  if (from === 'cours') mapY = scrollY;
  const swap = () => {
    leave?.(); leave = null; document.body.dataset.route = name;
    document.body.classList.toggle('quiz', FULL.includes(name));
    const tab = TAB[name] ?? name;
    $$('#tabs a').forEach(a => a.dataset.t === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    routes[name](arg);
    scrollTo({ top: name === 'cours' && mapY != null ? mapY : 0, behavior: 'instant' });
  };
  if (document.startViewTransition && !calm.matches && from != null) document.startViewTransition(swap).ready.catch(() => { });
  else swap();
  if (from != null) app.focus({ preventScroll: true });
}
addEventListener('hashchange', go);

/* ---------- aujourd'hui ---------- */
// L'objectif est fixé une fois par jour, pour que la liste ne bouge pas pendant qu'on travaille.
function plan() {
  const key = new Date().toDateString();
  if (S.day?.key !== key) { const left = order.filter(n => !learnt(topics[n - 1])); S.day = { key, t: left.slice(0, Math.ceil(left.length / Math.max(1, daysLeft()))) }; save(); }
  return S.day.t.map(n => topics[n - 1]);
}
const row = t => `<a class="subject" href="#/t/${t.n}"><span><b lang="en">${t.en}</b><span>${t.fr}</span></span>${learnt(t) ? '<i class="done">Su</i>' : ''}${drop(lv(t))}</a>`;
function today() {
  const list = plan(), next = list.find(t => !learnt(t)) || order.map(n => topics[n - 1]).find(t => !learnt(t)), d = daysLeft(), due = toReview().length;
  const okN = list.filter(learnt).length, m = models.find(x => !S.essays[x.id]?.done && x.t.every(n => learnt(topics[n - 1]))) || models.find(x => !S.essays[x.id]?.done) || models[0];
  const first = !known() && !due;
  app.innerHTML = `<section class="page today">
    ${next ? `<div class="now">${mountain(next.n, lv(next))}<div><p class="hint">${first ? 'Commence ici' : 'Ton prochain sujet'}</p><h1 lang="en">${next.en}</h1><p>5 phrases à savoir écrire sans aide.</p><a class="btn" href="#/lecon/${next.n}">${lv(next) ? 'Continuer' : 'Apprendre'}</a></div></div>`
      : `<div class="now">${mountain(3, 1)}<div><h1>Les 20 sujets sont vus</h1><p>Il reste à écrire des essays complets, sans regarder.</p><a class="btn" href="#/essay/${m.id}">Écrire un essay</a></div></div>`}
    ${first ? `<p class="how"><b>Comment ça marche.</b> Mardi, tu écriras en anglais sans aucune aide. Ici, tu lis une phrase, tu la complètes, puis tu la réécris de mémoire. Seules les phrases écrites de mémoire comptent.</p>` : ''}
    ${due ? `<div class="panel line"><div><h2>${due} phrase${due > 1 ? 's' : ''} à revoir</h2><p>Tu commences à les oublier : c'est le bon moment.</p></div><a class="btn ok" href="#/rappel">Revoir</a></div>` : ''}
    <h2 class="sec">${d > 0 ? `Aujourd'hui : ${okN} sujet${okN > 1 ? 's' : ''} sur ${list.length}` : 'À relire'}</h2>
    ${d > 0 ? `<p>À ce rythme, les 20 sujets sont vus avant l'examen.</p>` : ''}
    <div class="stack rows">${list.map(row).join('')}</div>
    <h2 class="sec">Puis, pour finir la journée</h2>
    <div class="stack two"><div class="panel"><h2>Un essay</h2><p lang="en">${m.q}</p><a class="btn soft" href="#/essay/${m.id}">Ouvrir</a></div>
    <div class="panel"><h2>Le QCM, fiche en main</h2><p>Entraîne-toi à trouver vite la bonne page.</p><a class="btn soft" href="#/qcm">Ouvrir</a></div></div></section>`;
}

/* ---------- les 20 sujets ---------- */
function subjects() {
  app.innerHTML = `<section class="page"><h1>Les 20 sujets de la fiche</h1><p>La goutte se remplit quand tu écris les phrases de mémoire.</p>
    ${parts.map(([p, a, b]) => `<h2 class="from">${p}</h2><div class="stack rows">${topics.slice(a - 1, b).map(row).join('')}</div>`).join('')}
    <div class="panel" style="margin-top:28px"><h2>Tout le cours</h2><p>Les 13 chapitres des slides : religion, langue, médecine, sport… Utile s'il te reste du temps.</p><a class="btn soft" href="#/cours">Voir les chapitres</a></div>
    <p style="margin-top:18px"><button class="quiet">Effacer ma progression</button></p></section>`;
  $('.quiet').onclick = e => {
    if (e.target.dataset.sure) { S = fresh(); save(); mapY = null; drawTop(); subjects(); }
    else { e.target.dataset.sure = 1; e.target.textContent = 'Appuie encore pour tout effacer, essays compris'; }
  };
}
/** Phrase avec ses mots-clés marqués ; `res` = résultat de chaque mot-clé. */
const rich = (raw, res) => { let i = 0; return split(raw).map(x => x.alts ? `<mark class="${res ? res[i++] ? 'y' : 'n' : ''}">${x.alts[0]}</mark>` : x.t).join(''); };
function topic(n) {
  const t = topics[n - 1], m = models.filter(x => x.t.includes(t.n)), started = lv(t) > 0;
  app.innerHTML = `<section class="hero"><a class="icon" href="#/sujets" aria-label="Retour aux sujets">${icons.back}</a>${mountain(t.n, lv(t))}<h1 lang="en">${t.en}</h1><p>${t.fr}. Fiche du prof, page ${t.page}, sujet ${t.n}</p></section>
    <div class="row mid"><a class="btn" href="#/lecon/${t.n}">${learnt(t) ? 'Refaire la leçon' : started ? 'Continuer la leçon' : 'Apprendre'}</a><a class="btn soft" href="#/reciter/${t.n}">Tout écrire de mémoire</a></div>
    <ol class="five">${t.s.map(s => `<li><div><b>${s.cue}</b>${drop(Math.min(3, sk(s.id).b) / 3)}</div><p class="en" lang="en">${rich(s.raw)}</p><p>${s.fr}</p></li>`).join('')}</ol>
    ${m.length ? `<h2 class="sec">Pour quel essay ?</h2><div class="stack rows">${m.map(x => `<a class="subject" href="#/essay/${x.id}"><span><b>${x.short}</b><span lang="en">${x.q}</span></span></a>`).join('')}</div>` : ''}
    <p style="margin-top:22px"><a href="#/c/${t.ch}">Plus de détails : chapitre ${t.ch}, <span lang="en">${chapters[t.ch - 1].en}</span></a></p>`;
}

/* ---------- la leçon : lire, compléter, réécrire ---------- */
function lesson(n) {
  const t = topics[n - 1], redo = learnt(t), q = [];
  // Chaque phrase est réécrite un peu plus tard, jamais juste après l'avoir lue.
  t.s.forEach((s, i) => {
    if (redo || sk(s.id).b < 1) q.push({ k: 'read', s }, { k: 'gaps', s });
    if (i && (redo || sk(t.s[i - 1].id).b < 2)) q.push({ k: 'write', s: t.s[i - 1] });
  });
  if (redo || sk(t.s[4].id).b < 2) q.push({ k: 'write', s: t.s[4] });
  run([...q, { k: 'para', t }], '#/t/' + n);
}
function recallPage() {
  const due = shuffle(toReview()).sort((a, b) => sk(a.id).b - sk(b.id).b).slice(0, 10);
  if (!due.length) { location.replace('#/'); return; }
  run(shuffle(due).map(s => ({ k: 'write', s, late: true })), '#/');
}
/** Écran plein avec barre de progression, partagé par les leçons et les QCM. */
function stageFor(home, right = '') {
  app.innerHTML = `<div class="qtop"><a class="icon" href="${home}" aria-label="Quitter">${icons.close}</a><div class="bar" role="progressbar" aria-label="Progression" aria-valuemin="0" aria-valuemax="100"><i></i></div>${right}</div><div class="stage"></div>`;
  const stage = $('.stage'), me = { stage, alive: true };
  me.bar = v => { $('.qtop .bar i').style.setProperty('--v', v); $('.qtop .bar').setAttribute('aria-valuenow', Math.round(v * 100)); };
  me.slide = async html => {
    const old = $('.q', stage);
    if (old && !calm.matches) await old.animate([{}, { transform: 'translateX(-60px) rotate(-1deg)', opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished;
    if (!me.alive) return false;
    stage.innerHTML = html; scrollTo({ top: 0, behavior: 'instant' });
    $('.q', stage).animate([{ transform: 'translateX(70px) rotate(1deg)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: calm.matches ? 1 : 620, easing: SPRING });
    return true;
  };
  me.foot = (...bs) => { const f = $('.foot', stage); f.innerHTML = bs.map(([l, , c = '']) => `<button class="btn ${c}">${l}</button>`).join(''); $$('.btn', f).forEach((b, i) => b.onclick = () => { $$('.btn', f).forEach(x => x.disabled = true); bs[i][1](b); }); return $$('.btn', f); };
  return me;
}
function run(queue, home) {
  const g = stageFor(home), { stage } = g, weak = new Set(), first = new Set(); let done = 0, wrote = 0;
  leave = () => { g.alive = false; };
  const page = (hint, title, body, cls = '') => g.slide(`<form class="q ${cls}"><p class="hint">${hint}</p>${title}${body}<div class="res" aria-live="polite"></div><button hidden></button></form><div class="foot"></div>`);
  const step = () => { done++; next(); };
  const again = it => queue.splice(Math.min(2, queue.length), 0, it);
  const show = html => { $('.res', stage).innerHTML = html; $('.res', stage).scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); };
  async function next() {
    g.bar(done / (done + queue.length || 1)); const it = queue.shift(); if (!it) return end();
    await { read, gaps, write, para }[it.k](it);
  }
  async function read(it) {
    const { s } = it;
    if (!await page(`${s.cue}. Lis la phrase deux fois, à voix haute`, `<h1 class="big" lang="en">${rich(s.raw)}</h1>`, `<p class="fr">${s.fr}</p>`)) return;
    $('.q', stage).onsubmit = e => e.preventDefault();
    g.foot(['Je cache des mots', step])[0].focus({ preventScroll: true });
  }
  async function gaps(it) {
    const { s } = it, ks = keys(s.raw); let i = 0;
    const text = split(s.raw).map(x => x.alts ? `<input lang="en" aria-label="Mot manquant ${++i}" style="width:${Math.max(3, x.alts[0].length) + 2}ch" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="${i < ks.length ? 'next' : 'done'}">` : x.t).join('');
    if (!await page(it.retry ? 'On réessaie : complète' : 'Complète la phrase', `<div class="big gaps" lang="en">${text}</div>`, `<p class="fr">${s.fr}</p>`, 'top')) return;
    const f = $('.q', stage), ins = $$('input', f); ins[0].focus({ preventScroll: true });
    const check = () => {
      if (f.dataset.d) return; f.dataset.d = 1;
      const res = ks.map((k, j) => ins[j].value.trim() && hit(k.alts, ins[j].value)), ok = res.every(Boolean);
      ins.forEach((el, j) => { el.readOnly = true; el.classList.add(res[j] ? 'y' : 'n'); });
      mark(s, ok, 1); if (ok) splash(...centre(ins.at(-1)), '--mala', 7);
      show(ok ? '<p class="why"><b>Exact</b></p>' : `<div class="why no"><b>Regarde bien</b><span lang="en">${rich(s.raw, res)}</span></div>`);
      if (!ok) { weak.add(s); queue.unshift({ ...it, retry: true }); }
      g.foot([ok ? 'Continuer' : 'Réessayer', step])[0].focus({ preventScroll: true });
    };
    f.onsubmit = e => { e.preventDefault(); const j = ins.findIndex(x => !x.value.trim()); j >= 0 && document.activeElement !== ins.at(-1) ? ins[j].focus() : check(); };
    g.foot(['Vérifier', check]);
  }
  async function write(it) {
    const { s } = it, t = topics[s.n - 1];
    if (!await page(`${it.late ? t.fr + '. ' : ''}${it.retry ? 'On réessaie de mémoire' : 'Écris cette idée en anglais, de mémoire'}`, `<h1 class="mid">${s.fr}</h1>`, `<textarea class="one" lang="en" aria-label="Ta phrase en anglais" rows="3" spellcheck="false" autocorrect="off" enterkeyhint="done" placeholder="Écris en anglais…"></textarea>`, 'top')) return;
    const f = $('.q', stage), tx = $('textarea', f); tx.focus({ preventScroll: true });
    const check = () => {
      const r = grade(s.raw, tx.value); tx.readOnly = true;
      const fin = ok => {
        if (!first.has(s)) { first.add(s); if (ok) wrote++; }
        mark(s, ok, it.late ? sk(s.id).b + 1 : 2); if (!ok) { weak.add(s); again({ ...it, retry: true }); }
      };
      const kept = { b: sk(s.id), first: first.has(s), weak: weak.has(s) }; fin(r.ok);
      if (r.ok) splash(...centre(tx), '--mala', 9);
      show(`<div class="why ${r.ok ? '' : 'no'}"><b>${r.ok ? r.k.every(Boolean) ? 'Tout y est' : 'Bien, il manque un détail' : tx.value.trim() ? 'Il manque des éléments importants' : 'À retenir'}</b><span class="en" lang="en">${rich(s.raw, r.k)}</span></div>`);
      const bs = g.foot(...(!r.ok && tx.value.trim() ? [["J'avais juste", () => { S.k[s.id] = kept.b; if (!kept.first) first.delete(s); if (!kept.weak) weak.delete(s); queue.splice(queue.findIndex(x => x.s === s && x.retry), 1); fin(true); step(); }, 'soft']] : []), ['Continuer', step]);
      bs.at(-1).focus({ preventScroll: true });
    };
    f.onsubmit = e => e.preventDefault();
    tx.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!tx.readOnly && tx.value.trim()) check(); } };
    g.foot(['Je ne sais plus', check, 'soft'], ['Vérifier', check]);
  }
  async function para(it) {
    const { t } = it;
    if (!await page('Comme mardi : tout le paragraphe, sans aide', `<h1 lang="en">${t.en}</h1>`, `<ul class="facts">${t.s.map(s => `<li>${s.cue}</li>`).join('')}</ul><textarea lang="en" aria-label="Ton paragraphe" spellcheck="false" autocorrect="off" placeholder="Écris 4 ou 5 phrases en anglais…"></textarea>`, 'top')) return;
    const f = $('.q', stage), tx = $('textarea', f); f.onsubmit = e => e.preventDefault();
    const close = res => { t.s.forEach((s, i) => { mark(s, res[i], 3); if (!res[i]) weak.add(s); }); if (res.filter(Boolean).length > 2) splash(...centre($('h1', f)), '--ocre', 18); step(); };
    const list = body => `<ol class="five check">${t.s.map(body).join('')}</ol>`;
    const paper = () => {
      tx.hidden = true; show(`<p><b>Compare avec ta feuille.</b> Coche les phrases que tu avais vraiment écrites.</p>${list((s, i) => `<li><label><input type="checkbox" data-i="${i}"><span class="en" lang="en">${rich(s.raw)}</span></label></li>`)}`);
      g.foot(['Terminer', () => close($$('.check input', f).map(x => x.checked))]);
    };
    const check = () => {
      if (!tx.value.trim()) { tx.focus(); return ready(); }
      tx.readOnly = true; const rs = t.s.map(s => grade(s.raw, tx.value)), n = rs.filter(r => r.ok).length;
      show(`<h2>${n} idée${n > 1 ? 's' : ''} sur 5</h2>${list((s, i) => `<li class="${rs[i].ok ? 'y' : 'n'}"><b>${rs[i].ok ? 'Bon' : 'À revoir'} : ${s.cue}</b><span class="en" lang="en">${rich(s.raw, rs[i].k)}</span></li>`)}<p class="small">L'appli vérifie les mots-clés et les chiffres, pas la grammaire. Compare tes phrases avec le modèle.</p>`);
      g.foot(['Terminer', () => close(rs.map(r => r.ok))]);
    };
    const ready = () => g.foot(["J'ai écrit sur papier", paper, 'soft'], ['Vérifier', check]); ready();
  }
  async function end() {
    g.bar(1); const n = first.size, w = [...weak], nx = plan().find(t => !learnt(t)), rest = toReview().length;
    if (!await g.slide(`<div class="q end">${mountain(home.split('/')[2] | 0 || 3, 1)}<h1>${w.length ? 'Presque tout est là' : 'Tout est su'}</h1>
      <p>${n ? `${wrote} phrase${wrote > 1 ? 's' : ''} sur ${n} écrite${wrote > 1 ? 's' : ''} de mémoire au premier essai.` : 'Paragraphe terminé.'}</p>
      ${w.length ? `<div class="stack" style="width:100%"><h2>À relire maintenant</h2><ul class="miss" lang="en">${w.map(s => `<li>${rich(s.raw)}</li>`).join('')}</ul></div>` : ''}</div>
      <div class="foot"><a class="btn soft" href="${home}">Terminer</a>${home === '#/' ? rest ? '<button class="btn">Encore</button>' : '' : nx ? `<a class="btn" href="#/lecon/${nx.n}">Sujet suivant</a>` : ''}</div>`)) return;
    const b = $('.foot button', stage); if (b) b.onclick = () => { leave(); recallPage(); };
  }
  next();
}

/* ---------- la rivière ---------- */
function course() {
  const next = chapters.find(c => avg(c.points) < .6) || chapters.at(-1);
  app.innerHTML = `<div class="intro"><a class="icon" href="#/sujets" aria-label="Retour aux sujets" style="margin-left:-10px">${icons.back}</a><h1>Tout le cours</h1><p>Les 13 chapitres des slides, pour aller plus loin. Commence par la fiche du prof : c'est elle qui compte pour mardi.</p>
    <a class="btn soft" href="#/idees">Chercher un mot dans le cours</a></div><div class="map"></div>`;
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
      chapters.map((c, i) => { const v = avg(c.points); return `<a class="node ${side(i) < 0 ? 'l' : 'r'}" data-n="${c.n}" href="#/c/${c.n}" style="--w:${mw}px;left:${nx(i)}px;top:${i * step + 8}px">${mountain(c.n, v)}<span class="zh" lang="zh" aria-hidden="true">${c.zh}</span><h2>${c.en}</h2><p>${v ? Math.round(v * 100) + ' % vu' : c.points.length + ' idées'}</p></a>`; }).join('') + boat;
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
    <button class="btn ok" data-a="got">Suivant</button></div>`;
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
    if (!s.r) { S.p[p.id] = { ...s, r: 1 }; save(); splash(...pos, '--mala', 5); }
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
  const c = chapters[n - 1]; if (!c) return course();
  app.innerHTML = `<section class="hero"><a class="icon" href="#/cours" aria-label="Retour aux chapitres">${icons.back}</a>${mountain(c.n, avg(c.points))}
    <h1 lang="en">${c.en}</h1><p><span class="zh" lang="zh">${c.zh}</span> ${c.fr}</p><div class="bar"><i style="--v:${avg(c.points)}"></i></div><p class="pc">${pc(c)}</p></section>
    <ul class="list stag in">${c.points.map(card).join('')}</ul>
    <div class="cta"><a class="btn wide" href="#/quiz/c${c.n}">Quiz du chapitre</a></div>
    <section class="book"><h2>Questions du livre</h2><ol lang="en">${c.book.map(q => `<li>${q}</li>`).join('')}</ol></section>`;
  $('.hero .mount').style.viewTransitionName = 'mount';
}

function ideas() {
  const f = ideas.f ||= { t: 'daily', q: '' };
  app.innerHTML = `<section class="page"><a class="icon" href="#/cours" aria-label="Retour aux chapitres" style="margin-left:-10px">${icons.back}</a><h1>Chercher dans le cours</h1><p>Par thème ou par mot, dans les 13 chapitres.</p>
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

/* ---------- QCM : fiche en main ---------- */
function qcm() {
  app.innerHTML = `<section class="page"><h1>QCM, fiche en main</h1><p>Mardi, tu auras droit à tes papiers pour ces 20 questions. Imprime la fiche et garde-la à côté de toi. Le but est de trouver la bonne page en moins d'une minute.</p><div class="stack two">
    <div class="panel"><h2>Entraînement</h2><p>10 questions, avec la réponse et la page tout de suite. Celles que tu rates reviennent.</p><a class="btn" href="#/quiz/mix">Lancer</a></div>
    <div class="panel"><h2>Examen blanc</h2><p>20 questions, une par sujet, en 20 minutes.${S.best20 != null ? ` Ton record : ${S.best20}/20.` : ''}</p><a class="btn" href="#/quiz/exam">Lancer</a></div></div>
    <h2 class="sec">Où chercher ?</h2><p>Apprends ce sommaire : il te fait gagner du temps.</p>
    <table class="toc"><thead><tr><th>Page</th><th>Sujets</th></tr></thead><tbody>${[...new Set(topics.map(t => t.page))].map(p => `<tr><td>${p}</td><td lang="en">${topics.filter(t => t.page === p).map(t => `${t.n}. ${t.en}`).join('<br>')}</td></tr>`).join('')}</tbody></table></section>`;
}
function quizPage(arg) {
  const exam = arg === 'exam', c = arg?.[0] === 'c' ? chapters[arg.slice(1) - 1] : null, home = c ? '#/c/' + c.n : '#/qcm';
  const set = c ? shuffle(c.points).sort((a, b) => st(a.id).b - st(b.id).b).slice(0, 8).map(p => ({ ...p.q, p, why: p.say, tag: c.en }))
    : (exam ? shuffle(topics).map(t => shuffle(t.q)[0]) : shuffle(qs).sort((a, b) => (S.q[a.id] ?? 0) - (S.q[b.id] ?? 0)).slice(0, 10)).map(q => ({ ...q, tag: '', where: `Fiche page ${topics[q.n - 1].page}, sujet ${q.n} : ${topics[q.n - 1].en}` }));
  const queue = [...set], total = set.length, missed = []; let right = 0, done = 0, timer, over = false;
  const g = stageFor(home, `<span class="${exam ? 'clock' : 'combo'}"></span>`), { stage } = g;
  const count = () => { g.bar(done / total); if (!exam) $('.combo').textContent = `${Math.min(done + 1, total)}/${total}`; };
  if (exam) { const end = Date.now() + 20 * 60e3, el = $('.clock'); const t = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); el.textContent = clock(s); el.classList.toggle('late', s < 120); if (!s) finish(); }; t(); timer = setInterval(t, 500); }
  const key = e => { if (/^[1-4]$/.test(e.key) && !e.metaKey && !e.ctrlKey) $$('.opts>.opt:not([disabled])', stage)[e.key - 1]?.click(); };
  addEventListener('keydown', key);
  leave = () => { g.alive = false; clearInterval(timer); removeEventListener('keydown', key); };
  const log = (it, ok) => { if (it.p) answer(it.p, ok); else { S.q[it.id] = ok ? (S.q[it.id] ?? 0) + 1 : -1; save(); } };
  async function next() {
    if (over) return; count(); const it = queue.shift(); if (!it) return finish();
    const opts = shuffle(it.opts);
    if (!await g.slide(`<div class="q"><p class="hint">${it.retry ? 'On réessaie' : it.tag || `Question ${done + 1}`}</p><h1 lang="en">${it.q}</h1><div class="opts" lang="en">${opts.map(o => `<button class="opt">${o}</button>`).join('')}</div></div><div class="foot"></div>`)) return;
    $$('.opt', stage).forEach((b, i) => b.onclick = e => {
      const r = b.getBoundingClientRect(), at = e.clientX ? [e.clientX, e.clientY] : centre(b), ok = opts[i] === it.right;
      b.style.setProperty('--x', at[0] - r.left + 'px'); b.style.setProperty('--y', at[1] - r.top + 'px');
      $$('.opt', stage).forEach((o, j) => { o.disabled = true; if (!exam && opts[j] === it.right) o.classList.add('good'); else if (o !== b) o.classList.add('dim'); });
      if (!it.retry) { log(it, ok); ok ? right++ : missed.push(it); done++; }
      if (exam) { b.classList.add('sel'); g.bar(done / total); return setTimeout(() => g.alive && next(), 340); }
      if (ok) splash(...at); else { b.classList.add('bad'); queue.push({ ...it, retry: true }); }
      $('.q', stage).insertAdjacentHTML('beforeend', `<div class="why ${ok ? '' : 'no'}"><b>${ok ? 'Exact' : 'Pas encore'}</b><span lang="en">${it.why || it.right}</span>${it.where ? `<span>${it.where}</span>` : ''}</div>`);
      $('#say').textContent = ok ? 'Bonne réponse' : `Mauvaise réponse. Bonne réponse : ${it.right}`;
      $('.why', stage).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); g.foot(['Continuer', next])[0].focus({ preventScroll: true });
    });
  }
  async function finish() {
    if (!g.alive || over) return; over = true; clearInterval(timer); g.bar(1);
    const rec = exam && right > (S.best20 ?? -1), blank = total - done; if (rec) { S.best20 = right; save(); }
    if (!await g.slide(`<div class="q end">${mountain(c ? c.n : 3, right / total)}<h1>${right} sur ${total}</h1><p>${exam ? rec ? 'Nouveau record.' : `Ton record : ${S.best20}/20.` : 'du premier coup.'}${blank > 0 ? ` ${blank} sans réponse.` : ''}</p>
      ${missed.length ? `<div class="stack" style="width:100%"><h2>À retrouver dans ${c ? 'le cours' : 'la fiche'}</h2><ul class="miss">${missed.map(q => `<li><b lang="en">${q.q}</b><br><span lang="en">${q.right}</span>${q.where ? `<br><small>${q.where}</small>` : ''}</li>`).join('')}</ul></div>` : ''}</div>
      <div class="foot"><a class="btn soft" href="${home}">Terminer</a><button class="btn">Rejouer</button></div>`)) return;
    $('.foot button', stage).onclick = () => { leave(); quizPage(arg); };
    if (right / total >= .7) splash(...centre($('.mount', stage)), '--ocre', 22);
  }
  next();
}
const clock = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;

/* ---------- essay ---------- */
// Anciens sujets du livre encore utiles : ceux que la fiche ne couvre pas, ou qui ont déjà un brouillon.
const others = essays.filter(e => [3, 4, 5, 7, 8, 10, 12, 13].includes(e.id) || S.essays[e.id]?.t);
const VIEWS = ['Texte', 'Trous', 'Débuts', 'Plan'];
const peek = (raw, v) => v === 0 ? rich(raw)
  : v === 1 ? split(raw).map(x => x.alts ? `<button class="hole" aria-label="Montrer le mot">${x.alts[0]}</button>` : x.t).join('')
    : plain(raw).split(/(?<=[.:]) (?=[A-Z])/).map(s => `<span class="start">${s.split(' ').slice(0, 3).join(' ')} …</span>`).join('');
function essay(id) {
  const m = models.find(x => x.id === id), o = m ? null : essays.find(x => String(x.id) === id);
  if (!m && !o) {
    const tag = x => S.essays[x.id]?.done ? '<i class="done">Écrit</i>' : S.essays[x.id]?.t ? '<i class="done" style="color:var(--ocre)">Brouillon</i>' : '';
    const item = x => `<a class="subject" href="#/essay/${x.id}"><span><b>${x.short}</b><span lang="en">${x.q}</span></span>${tag(x)}</a>`;
    app.innerHTML = `<section class="page"><h1>Essay</h1><p>Le vrai sujet n'est pas connu. Ces 10 modèles couvrent toute la fiche, avec les phrases que tu apprends dans les leçons. Ils sont dans l'ordre où je les travaillerais.</p>
      <details class="panel skeleton"><summary>Le plan qui marche pour tous les sujets</summary><ol lang="en"><li>… is very important in China. There are three main points.</li><li>First, … For example, …</li><li>Second, … This is important because …</li><li>Third, … However, …</li><li>In conclusion, … In my opinion, …</li></ol><p>Compte 5 minutes de plan, 30 minutes d'écriture et 5 minutes pour relire. Le prof n'a pas donné de longueur.</p></details>
      <div class="stack rows">${models.map(item).join('')}</div>
      <h2 class="sec">Autres sujets du livre</h2><p>Absents de la fiche, donc moins probables. Plan seulement.</p><div class="stack rows">${others.map(item).join('')}</div></section>`;
    return;
  }
  const e = m || o, d = S.essays[e.id] ||= { t: '' }, facts = m ? m.p.flatMap(p => keys(p.raw)).map(k => ({ t: k.alts[0], test: x => hit(k.alts, x) })) : o.facts.map(f => ({ t: f.t, test: x => f.re.test(x.replace(/’/g, "'")) }));
  const paras = m ? m.p : [{ role: 'Introduction', raw: o.intro }, ...o.args.map((a, i) => ({ role: `Paragraphe ${i + 1}`, raw: a })), { role: 'Conclusion', raw: o.end }];
  let view = 0, mode = 'learn', timer, end = 0;
  leave = () => clearInterval(timer);
  app.innerHTML = `<section class="essay"><a class="icon" href="#/essay" aria-label="Retour aux sujets" style="margin-left:-10px">${icons.back}</a><h1 lang="en">${e.q}</h1>
    <div class="chips" role="group" aria-label="Mode"><button class="chip" data-m="learn">1. Apprendre</button><button class="chip" data-m="write">2. Écrire sans aide</button></div><div class="pane"></div></section>`;
  const pane = $('.pane');
  const draw = () => {
    $$('.chip[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode));
    if (mode === 'learn') {
      pane.innerHTML = `${m ? `<p>Dis l'essay à voix haute, puis cache-le un peu plus à chaque passage.</p><div class="seg" role="group" aria-label="Aide affichée">${VIEWS.map((v, i) => `<button data-v="${i}" aria-pressed="${i === view}">${v}</button>`).join('')}</div>` : ''}
        <div class="model v${view}">${paras.map(p => `<section><h2>${p.role}</h2>${view < 3 ? `<p lang="en">${peek(p.raw, view)}</p>` : ''}</section>`).join('')}</div>
        <button class="btn" data-m="write">Écrire sans aide</button>${m ? `<p style="margin-top:18px">Sujets à revoir avant : ${m.t.map(n => `<a href="#/t/${n}" lang="en">${topics[n - 1].en}</a>`).join(', ')}</p>` : ''}`;
      return;
    }
    pane.innerHTML = `<p>Le mieux est d'écrire à la main, comme mardi. L'appli garde le temps et te donne le modèle après.</p>
      <div class="row"><button class="btn soft" data-a="time">${end ? 'Relancer' : 'Lancer 40 min'}</button><span class="clock"></span></div>
      <label class="sr" for="tx">Ton essay</label><textarea id="tx" lang="en" spellcheck="false" autocorrect="off" style="margin-top:14px" placeholder="Ou écris ici, en anglais…"></textarea>
      <div class="row" style="margin-top:12px"><span class="count"></span></div><div class="row" style="margin-top:8px"><button class="btn" data-a="done">Vérifier mon texte</button><button class="btn soft" data-a="paper">J'ai écrit sur papier</button></div><div class="out" aria-live="polite" style="margin-top:16px"></div>`;
    const tx = $('#tx'), c = () => { const n = (tx.value.match(/[\p{L}\p{N}'’-]+/gu) || []).length; $('.count').textContent = `${n} mot${n > 1 ? 's' : ''}`; return n; };
    tx.value = d.t; c(); tx.oninput = () => { d.t = tx.value; save(); c(); };
  };
  const tick = () => { const c = $('.clock'), s = Math.max(0, Math.round((end - Date.now()) / 1000)); if (c) { c.textContent = clock(s); c.classList.toggle('late', s < 300); } if (!s) { clearInterval(timer); end = 0; toast('<b>Temps écoulé</b>Pose le stylo et relis-toi.'); } };
  const model = res => { let i = 0; return `<div class="model">${paras.map(p => { const n = keys(p.raw).length, r = res && m ? res.slice(i, i += n) : null; return `<section><h2>${p.role}</h2><p lang="en">${rich(p.raw, r)}</p></section>`; }).join('')}</div>`; };
  $('.essay').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.classList.contains('hole')) return b.classList.toggle('on');
    if (b.dataset.m) { mode = b.dataset.m; draw(); if (b.classList.contains('btn')) scrollTo({ top: 0, behavior: 'instant' }); if (end) tick(); }
    if (b.dataset.v) { view = +b.dataset.v; draw(); $(`[data-v="${view}"]`).focus({ preventScroll: true }); }
    if (b.dataset.a === 'time') { end = Date.now() + 40 * 60e3; clearInterval(timer); b.textContent = 'Relancer'; tick(); timer = setInterval(tick, 500); }
    if (b.dataset.a === 'paper') { d.done = true; save(); $('.out').innerHTML = `<h2>Compare avec ta feuille</h2><p>Souligne ce qui manque dans ton texte, puis réécris seulement ce paragraphe.</p>${model()}`; }
    if (b.dataset.a === 'done') {
      const tx = $('#tx'); if (!tx.value.trim()) return tx.focus();
      const res = facts.map(f => f.test(tx.value)), n = res.filter(Boolean).length, w = tx.value.trim().split(/\s+/).length;
      if (w >= 80 && !d.done) { d.done = true; splash(...centre(b), '--ocre', 20); } save();
      $('.out').innerHTML = `<h2>${n} éléments sur ${facts.length}</h2><p>${m ? 'En vert, ce que tu as utilisé. En rouge, ce qui manque.' : `Il manque : <span lang="en">${facts.filter((_, i) => !res[i]).map(f => f.t).join(' ; ') || 'rien'}</span>.`} L'appli ne vérifie pas la grammaire. Tu n'as pas besoin de tout placer : vise un ou deux faits précis par paragraphe.</p>${model(res)}`;
    }
    if (b.dataset.a === 'done' || b.dataset.a === 'paper') $('.out').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  };
  draw();
}

drawTop(); go();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
