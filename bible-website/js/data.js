// Scripture loader. One JSON file per book under /data/<translation>/<slug>.json.
export const state = { translation: 'kjv', books: [], bySlug: {} };
const cache = {};
export async function init() {
  const m = await (await fetch('data/books.json')).json();
  state.books = m.books; state.translations = m.translations;
  m.books.forEach(b => (state.bySlug[b.slug] = b));
}
export async function loadBook(slug, tr = state.translation) {
  const k = tr + '/' + slug;
  if (!cache[k]) cache[k] = fetch(`data/${tr}/${slug}.json`).then(r => { if (!r.ok) throw new Error('Missing ' + k); return r.json(); });
  return cache[k];
}
export const vid = (b, c, v) => `${b}.${c}.${v}`;
export const parseVid = id => id.split('.').map(Number);
export const refLabel = (id) => { const [b, c, v] = parseVid(id); return `${state.books[b].name} ${c}:${v}`; };
export async function verseText(id) { const [b, c, v] = parseVid(id); return (await loadBook(state.books[b].slug)).chapters[c - 1][v - 1]; }
export function rangeLabel(ids) {
  const s = [...ids].sort((a, b) => { const x = parseVid(a), y = parseVid(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
  const [b, c] = parseVid(s[0]); const nums = s.map(i => parseVid(i)); const same = nums.every(n => n[0] === b && n[1] === c);
  if (!same) return s.map(refLabel).join('; ');
  const parts = []; let a = nums[0][2], p = a;
  for (let i = 1; i <= nums.length; i++) { const n = nums[i] && nums[i][2]; if (n === p + 1) { p = n; continue; } parts.push(a === p ? `${a}` : `${a}\u2013${p}`); a = p = n; }
  return `${state.books[b].name} ${c}:${parts.join(', ')}`;
}
