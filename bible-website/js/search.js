import { state, loadBook } from './data.js';
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export function parseRef(q) {
  const m = q.trim().match(/^((?:[1-3]\s*)?[a-z][a-z .]*?)\.?\s*(\d+)(?:\s*[:.]\s*(\d+)(?:\s*[-\u2013]\s*(\d+))?)?$/i);
  if (!m) return null;
  const key = norm(m[1]); if (!key) return null;
  const book = state.books.find(b => norm(b.name) === key) || state.books.find(b => norm(b.name).startsWith(key));
  if (!book) return null;
  const c = +m[2]; if (c < 1 || c > book.chapters) return null;
  const v = m[3] ? +m[3] : null; if (v && v > book.counts[c - 1]) return { book, c, v: null };
  return { book, c, v, to: m[4] ? Math.min(+m[4], book.counts[c - 1]) : null };
}
let index = null;
export async function buildIndex(progress) {
  if (index) return index;
  index = [];
  let n = 0;
  await Promise.all(state.books.map(async b => {
    const d = await loadBook(b.slug);
    d.chapters.forEach((ch, ci) => ch.forEach((t, vi) => index.push({ b: b.id, c: ci + 1, v: vi + 1, t, l: t.toLowerCase() })));
    progress && progress(++n, state.books.length);
  }));
  index.sort((a, z) => a.b - z.b || a.c - z.c || a.v - z.v);
  return index;
}
export async function searchText(q, progress) {
  const idx = await buildIndex(progress);
  const quoted = /^".+"$/.test(q.trim());
  const words = (quoted ? q.trim().slice(1, -1) : q).toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const phrase = words.join(' ');
  const hit = quoted || words.length === 1 ? e => e.l.includes(phrase) : e => words.every(w => e.l.includes(w));
  return { words: quoted ? [phrase] : words, results: idx.filter(hit) };
}
