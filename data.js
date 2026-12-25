// Transforme les fiches texte (data-1, 2, 3) en objets.
import a from './data-1.js';
import b from './data-2.js';
import c from './data-3.js';
const cut = s => s.split('|').map(x => x.trim());

export const chapters = [];
export const points = [];
for (const line of (a + b).split('\n')) {
  const k = line[0], v = line.slice(1).trim(), ch = chapters.at(-1), p = points.at(-1);
  if (k === '#') { const [n, en, zh, fr] = cut(v); chapters.push({ n: +n, en, zh, fr, points: [], book: [] }); }
  else if (k === '*') {
    const [title, short, tags] = cut(v);
    const o = { id: `${ch.n}.${ch.points.length + 1}`, ch: ch.n, title, short, tags: tags.split(' '), ex: [] };
    ch.points.push(o); points.push(o);
  }
  else if (k === 'E') p.say = v;
  else if (k === 'F') p.fr = v;
  else if (k === '-') p.ex.push({ t: v });
  else if (k === '+') p.ex.push({ t: v, extra: true });
  else if (k === 'Q') { const [q, ...o] = cut(v); p.q = { q, right: o[0], opts: o }; }
  else if (k === '?') ch.book.push(v);
}
export const essays = [];
for (const line of c.split('\n')) {
  const k = line[0], v = line.slice(1).trim(), e = essays.at(-1);
  if (k === '=') { const [q, ch, short] = cut(v); essays.push({ id: essays.length + 1, q, ch: +ch, short, args: [], facts: [] }); }
  else if (k === 'I') e.intro = v;
  else if (k === 'A') e.args.push(v);
  else if (k === 'K') { const [t, w] = cut(v); e.facts.push({ t, re: new RegExp('\\b(' + w.split(',').map(x => x.trim()).join('|') + ')', 'i') }); }
  else if (k === 'C') e.end = v;
}
export const themes = [
  ['daily', 'Vie quotidienne'], ['nature', "L'homme et la nature"], ['values', 'Valeurs et pensée'],
  ['world', 'Ouverture au monde'], ['money', 'Argent et travail'], ['power', 'Pouvoir et État'],
];
