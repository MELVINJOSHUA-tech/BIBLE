// Verse selection + contextual toolbar. Highlights, bookmarks and notes are keyed by verse id "book.chapter.verse".
import { user, setHighlight, toggleBookmark, setNote } from './userdata.js';
import { verseText, rangeLabel, state } from './data.js';
export const COLORS = ['yellow', 'green', 'blue', 'pink', 'purple'];
export const selected = new Set();
let onChange = () => {}, toast = () => {};
export const setHooks = (change, t) => { onChange = change; toast = t; };
const $ = s => document.querySelector(s);
export function paint(el) {
  const id = el.dataset.vid;
  COLORS.forEach(c => el.classList.remove('hl-' + c));
  if (user.highlights[id]) el.classList.add('hl-' + user.highlights[id]);
  el.classList.toggle('sel', selected.has(id));
  el.classList.toggle('bm', !!user.bookmarks[id]);
  el.classList.toggle('has-note', !!user.notes[id]);
}
export const repaint = () => document.querySelectorAll('.v').forEach(paint);
export function toggleSelect(id) { selected.has(id) ? selected.delete(id) : selected.add(id); repaint(); renderBar(); }
export function clearSelection() { selected.clear(); repaint(); renderBar(); }
export async function textOf(ids) {
  const s = [...ids].sort((a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
  const texts = await Promise.all(s.map(verseText));
  return `\u201C${texts.join(' ')}\u201D \u2014 ${rangeLabel(s)} (KJV)`;
}
async function share() {
  const t = await textOf(selected);
  if (navigator.share) { try { await navigator.share({ text: t }); } catch {} } else copy(t);
}
async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Copy failed. Select the text manually.'); } }
export function renderBar() {
  const bar = $('#vbar'); const ids = [...selected];
  bar.hidden = !ids.length; if (!ids.length) return;
  const bm = ids.every(i => user.bookmarks[i]);
  bar.innerHTML = `<span class="vcount">${ids.length === 1 ? rangeLabel(ids) : ids.length + ' verses'}</span>
    <span class="swatches">${COLORS.map(c => `<button class="sw sw-${c}" data-c="${c}" aria-label="Highlight ${c}"></button>`).join('')}<button class="tb" data-a="unhl" aria-label="Remove highlight" title="Remove highlight">\u2715</button></span>
    <button class="tb" data-a="note" title="Note">Note</button><button class="tb ${bm ? 'on' : ''}" data-a="bm">${bm ? 'Bookmarked' : 'Bookmark'}</button>
    <button class="tb" data-a="copy">Copy</button><button class="tb" data-a="share">Share</button><button class="tb" data-a="clear" aria-label="Clear selection">Done</button>`;
}
export function initBar() {
  $('#vbar').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const ids = [...selected];
    if (b.dataset.c) { setHighlight(ids, b.dataset.c); repaint(); onChange(); }
    else switch (b.dataset.a) {
      case 'unhl': setHighlight(ids, null); repaint(); onChange(); break;
      case 'bm': toast(toggleBookmark(ids) ? 'Bookmarked' : 'Bookmark removed'); repaint(); renderBar(); onChange(); break;
      case 'copy': copy(await textOf(ids)); break;
      case 'share': share(); break;
      case 'clear': clearSelection(); break;
      case 'note': openNote(ids[0]); break;
    }
  });
}
export function openNote(id) {
  const d = $('#notedlg'); $('#notefor').textContent = rangeLabel([id]); $('#notetext').value = (user.notes[id] || {}).text || '';
  d.dataset.vid = id; d.showModal(); $('#notetext').focus();
}
export function initNoteDialog() {
  const d = $('#notedlg');
  d.addEventListener('close', () => {
    if (d.returnValue === 'save') { setNote(d.dataset.vid, $('#notetext').value); repaint(); onChange(); toast('Note saved'); }
    d.returnValue = '';
  });
}
