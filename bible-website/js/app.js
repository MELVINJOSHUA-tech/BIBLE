import { init, state, loadBook, verseText, refLabel, parseVid } from './data.js';
import { user, setting, setHighlight, toggleBookmark, setNote } from './userdata.js';
import { COLORS, setHooks, initBar, initNoteDialog, openNote, repaint, clearSelection } from './highlights.js';
import { renderReader, initAudio, stopAudio, scrollProgress } from './reader.js';
import { parseRef, searchText } from './search.js';
import { icon } from './icons.js';
const $ = s => document.querySelector(s);
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slugOf = b => state.books[b].slug;
const link = (b, c, v) => `#/read/${slugOf(b)}/${c}${v ? '/' + v : ''}`;
const NAV = [['home', 'Home', 'home'], ['read', 'Read Bible', 'book'], ['books', 'Browse Books', 'grid'], ['study', 'Genesis Study', 'study', 1], ['bookmarks', 'Bookmarks', 'bookmark'], ['highlights', 'Highlights', 'hl'], ['notes', 'Personal Notes', 'note'], ['history', 'Reading History', 'clock'], ['plans', 'Reading Plans', 'plan', 1], ['settings', 'Settings', 'gear']];
const DAILY = [['genesis', 1, 1], ['joshua', 1, 9], ['psalms', 23, 1], ['psalms', 46, 1], ['proverbs', 3, 5], ['isaiah', 40, 31], ['jeremiah', 29, 11], ['matthew', 5, 16], ['matthew', 11, 28], ['john', 3, 16], ['john', 14, 6], ['romans', 8, 28], ['romans', 12, 2], ['1-corinthians', 13, 4], ['galatians', 5, 22], ['ephesians', 2, 8], ['philippians', 4, 13], ['philippians', 4, 6], ['colossians', 3, 23], ['2-timothy', 1, 7], ['hebrews', 11, 1], ['james', 1, 5], ['1-peter', 5, 7], ['1-john', 4, 19], ['revelation', 21, 4], ['psalms', 119, 105], ['psalms', 27, 1], ['psalms', 121, 1], ['isaiah', 41, 10], ['micah', 6, 8]];

let toastT, rt = 0;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800); }
function applySettings() {
  const s = user.settings, r = document.documentElement;
  r.dataset.theme = s.theme; r.dataset.family = s.family; r.dataset.nums = s.nums; r.dataset.layout = s.layout;
  r.style.setProperty('--fs', s.size + 'px'); r.style.setProperty('--lh', s.line); r.style.setProperty('--measure', s.width + 'px'); r.style.setProperty('--pgap', s.para + 'em');
}
function renderNav(route) {
  $('#nav').innerHTML = NAV.map(([k, label, ic, soon]) => soon ? `<a class="soon" href="#/${k}" aria-disabled="true">${icon(ic)}<span>${label}</span><em>soon</em></a>` : `<a href="#/${k === 'read' ? 'read' : k}" class="${route === k || (k === 'read' && route === 'read') ? 'active' : ''}">${icon(ic)}<span>${label}</span></a>`).join('');
}
const progress = () => { const n = Object.keys(user.read).length; const ot = Object.keys(user.read).filter(k => +k.split('.')[0] < 39).length; return { n, ot, nt: n - ot }; };
const bookCard = b => { const done = b.counts.filter((_, i) => user.read[`${b.id}.${i + 1}`]).length; return `<a class="book" href="#/book/${b.slug}"><strong>${b.name}</strong><small>${b.chapters} ch${done ? ` \u00b7 ${done} read` : ''}</small></a>`; };

async function home() {
  const last = user.last, p = progress(), d = new Date(), doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), [ds, dc, dv] = DAILY[doy % DAILY.length];
  const t = rt, db = state.bySlug[ds], dt = (await loadBook(ds)).chapters[dc - 1][dv - 1]; if (t !== rt) return;
  $('#view').innerHTML = `<div class="home"><header class="hero"><div class="logo">${icon('book', 34)}<div><h1>The Bible</h1><p>King James Version \u00b7 all 66 books</p></div></div>
    <form id="hsearch" class="searchbox" role="search"><input id="hq" type="search" placeholder="Search a word, phrase or reference (John 3:16)" aria-label="Search Scripture"><button class="primary">Search</button></form></header>
    <section class="cta">${last ? `<div><small>Continue reading</small><h2>${state.books[last.b].name} ${last.c}</h2></div><a class="btn primary" href="${link(last.b, last.c)}">Continue</a>` : `<div><small>Start reading</small><h2>Genesis 1</h2></div><a class="btn primary" href="#/read/genesis/1">Begin</a>`}<a class="btn" href="#/read/genesis/1">Genesis</a></section>
    <section class="votd"><small>Verse of the day</small><blockquote>${esc(dt)}</blockquote><a href="${link(db.id, dc, dv)}">${db.name} ${dc}:${dv}</a></section>
    <section><h3>Reading progress</h3><div class="meter"><i style="width:${(p.n / 1189) * 100}%"></i></div><p class="muted">${p.n} of 1,189 chapters read \u00b7 Old Testament ${p.ot}/929 \u00b7 New Testament ${p.nt}/260</p></section>
    ${user.history.length ? `<section><h3>Recently read</h3><div class="chips">${user.history.slice(0, 8).map(h => `<a class="chip" href="${link(h.b, h.c)}">${state.books[h.b].name} ${h.c}</a>`).join('')}</div></section>` : ''}
    <section><h3>Old Testament</h3><div class="books">${state.books.filter(b => b.testament === 'OT').map(bookCard).join('')}</div><h3>New Testament</h3><div class="books">${state.books.filter(b => b.testament === 'NT').map(bookCard).join('')}</div></section></div>`;
  $('#hsearch').onsubmit = e => { e.preventDefault(); const q = $('#hq').value.trim(); if (q) location.hash = '#/search/' + encodeURIComponent(q); };
}
function booksPage() { $('#view').innerHTML = `<div class="pagew"><h1>Browse Books</h1><h3>Old Testament</h3><div class="books">${state.books.filter(b => b.testament === 'OT').map(bookCard).join('')}</div><h3>New Testament</h3><div class="books">${state.books.filter(b => b.testament === 'NT').map(bookCard).join('')}</div></div>`; }
function bookPage(slug) {
  const b = state.bySlug[slug]; if (!b) return notFound();
  $('#view').innerHTML = `<div class="pagew"><h1>${b.name}</h1><p class="muted">${b.chapters} chapters \u00b7 ${b.verses} verses</p><div class="chgrid">${b.counts.map((_, i) => `<a class="chn ${user.read[b.id + '.' + (i + 1)] ? 'done' : ''}" href="#/read/${slug}/${i + 1}">${i + 1}</a>`).join('')}</div></div>`;
}
const notFound = () => { $('#view').innerHTML = '<div class="pagew"><h1>Not found</h1><p><a href="#/home">Go home</a></p></div>'; };
const soon = (t, d) => { $('#view').innerHTML = `<div class="pagew"><h1>${t}</h1><p class="muted">${d}</p></div>`; };
const sortIds = ids => ids.sort((a, z) => { const x = parseVid(a), y = parseVid(z); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
const vlink = id => { const [b, c, v] = parseVid(id); return link(b, c, v); };

async function listPage(kind, filter) {
  const titles = { bookmarks: 'Bookmarks', highlights: 'Highlights', notes: 'Personal Notes' };
  let ids = sortIds(Object.keys(user[kind]));
  if (kind === 'highlights' && filter) ids = ids.filter(i => user.highlights[i] === filter);
  const t = rt, texts = await Promise.all(ids.map(verseText)); if (t !== rt) return;
  const chips = kind === 'highlights' ? `<div class="chips"><a class="chip ${filter ? '' : 'on'}" href="#/highlights">All</a>${COLORS.map(c => `<a class="chip ${filter === c ? 'on' : ''}" href="#/highlights/${c}"><i class="dot sw-${c}"></i>${c}</a>`).join('')}</div>` : '';
  $('#view').innerHTML = `<div class="pagew"><h1>${titles[kind]}</h1>${chips}${ids.length ? ids.map((id, i) => `<div class="item ${kind === 'highlights' ? 'hl-' + user.highlights[id] : ''}"><a href="${vlink(id)}"><strong>${refLabel(id)}</strong></a><p>${esc(texts[i])}</p>${kind === 'notes' ? `<p class="note">${esc(user.notes[id].text)}</p>` : ''}<div class="acts">${kind === 'notes' ? `<button data-a="edit" data-id="${id}">Edit</button>` : ''}<button data-a="del" data-id="${id}">Remove</button></div></div>`).join('') : `<p class="muted">Nothing here yet. ${kind === 'notes' ? 'Tap a verse while reading, then choose Note.' : kind === 'bookmarks' ? 'Tap a verse while reading, then choose Bookmark.' : 'Tap a verse while reading, then pick a colour.'}</p>`}</div>`;
  $('#view').onclick = e => {
    const b = e.target.closest('button[data-a]'); if (!b) return; const id = b.dataset.id;
    if (b.dataset.a === 'edit') return openNote(id);
    if (kind === 'highlights') setHighlight([id], null); else if (kind === 'bookmarks') toggleBookmark([id]); else setNote(id, '');
    listPage(kind, filter);
  };
}
function historyPage() {
  $('#view').innerHTML = `<div class="pagew"><h1>Reading History</h1>${user.history.length ? user.history.map(h => `<a class="item row" href="${link(h.b, h.c)}"><strong>${state.books[h.b].name} ${h.c}</strong><span class="muted">${new Date(h.ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span></a>`).join('') : '<p class="muted">Chapters you open will appear here.</p>'}</div>`;
}
function settingsPage() {
  const s = user.settings;
  const sel = (k, opts) => `<select data-k="${k}">${opts.map(([v, l]) => `<option value="${v}" ${String(s[k]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  $('#view').innerHTML = `<div class="pagew"><h1>Settings</h1><div class="set">
    <label>Theme ${sel('theme', [['light', 'Light'], ['dark', 'Dark'], ['sepia', 'Sepia']])}</label>
    <label>Font ${sel('family', [['serif', 'Georgia'], ['palatino', 'Palatino'], ['classic', 'Times'], ['sans', 'Sans-serif']])}</label>
    <label>Font size <input type="range" min="15" max="34" step="1" data-k="size" value="${s.size}"><output>${s.size}px</output></label>
    <label>Line spacing <input type="range" min="1.3" max="2.4" step="0.1" data-k="line" value="${s.line}"><output>${s.line}</output></label>
    <label>Text width <input type="range" min="440" max="960" step="20" data-k="width" value="${s.width}"><output>${s.width}px</output></label>
    <label>Paragraph spacing <input type="range" min="0" max="2" step="0.25" data-k="para" value="${s.para}"><output>${s.para}em</output></label>
    <label>Layout ${sel('layout', [['paragraph', 'Paragraph (verses run together)'], ['verse', 'One verse per line']])}</label>
    <label>Verse numbers ${sel('nums', [['true', 'Show'], ['false', 'Hide']])}</label></div>
    <div class="preview chapter"><p class="text"><span class="v"><sup class="vn">1</sup><span class="vt">In the beginning God created the heaven and the earth.</span></span> <span class="v"><sup class="vn">2</sup><span class="vt">And the earth was without form, and void; and darkness was upon the face of the deep.</span></span></p></div>
    <h3>Translation</h3><p class="muted">KJV is installed. To add another translation, put its JSON files in <code>data/&lt;id&gt;/</code> in the same format. The NKJV is copyrighted and needs a licence.</p></div>`;
  $('#view').oninput = e => { const k = e.target.dataset.k; if (!k) return; let v = e.target.value; if (k === 'nums') v = v === 'true'; else if (['size', 'line', 'width', 'para'].includes(k)) v = +v; setting(k, v); applySettings(); const o = e.target.nextElementSibling; if (o && o.tagName === 'OUTPUT') o.textContent = v + (k === 'size' || k === 'width' ? 'px' : k === 'para' ? 'em' : ''); };
}
async function searchPage(q) {
  const t = rt; q = decodeURIComponent(q); const ref = parseRef(q);
  $('#view').innerHTML = `<div class="pagew"><h1>Search</h1><form id="sf" class="searchbox"><input id="sq" type="search" value="${esc(q)}" aria-label="Search Scripture"><button class="primary">Search</button></form>${ref ? `<a class="item row" href="${link(ref.book.id, ref.c, ref.v)}"><strong>Open ${ref.book.name} ${ref.c}${ref.v ? ':' + ref.v : ''}</strong>${icon('right')}</a>` : ''}<div id="res"><p class="muted">Searching all 66 books\u2026</p></div></div>`;
  $('#sf').onsubmit = e => { e.preventDefault(); location.hash = '#/search/' + encodeURIComponent($('#sq').value.trim()); };
  const out = await searchText(q, (n, tot) => { const r = $('#res'); if (t === rt && r && r.firstChild && n < tot) r.firstChild.textContent = `Indexing Scripture\u2026 ${n}/${tot} books`; });
  if (t !== rt) return;
  const { words, results } = out; const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
  let shown = 0; const el = $('#res');
  const more = () => { el.querySelector('.more')?.remove(); const slice = results.slice(shown, shown + 50); shown += slice.length; el.insertAdjacentHTML('beforeend', slice.map(r => `<a class="item" href="${link(r.b, r.c, r.v)}"><strong>${state.books[r.b].name} ${r.c}:${r.v}</strong><p>${esc(r.t).replace(re, '<mark>$1</mark>')}</p></a>`).join('') + (shown < results.length ? '<button class="more btn">Show more</button>' : '')); el.querySelector('.more')?.addEventListener('click', more); };
  el.innerHTML = `<p class="muted">${results.length.toLocaleString()} verse${results.length === 1 ? '' : 's'} found</p>`; more();
}

async function route() {
  const [, r = 'home', a, b, c] = location.hash.split('/'); rt++; stopAudio(); clearSelection();
  $('#view').onclick = null; $('#view').oninput = null;
  const myrt = rt, reading = r === 'read';
  document.body.classList.toggle('reading', reading); $('#audio').hidden = !reading; $('#prog').parentElement.hidden = !reading;
  renderNav(reading ? 'read' : r); $('#title').textContent = ({ home: 'The Bible', books: 'Browse Books', bookmarks: 'Bookmarks', highlights: 'Highlights', notes: 'Notes', history: 'History', settings: 'Settings', search: 'Search', book: 'Books', study: 'Genesis Study', plans: 'Reading Plans' })[r] || (reading ? 'Reading' : 'The Bible');
  $('#sidebar').classList.remove('open');
  try {
    if (r === 'home') await home(); else if (r === 'read') { const l = user.last; if (!a) location.replace(l ? link(l.b, l.c) : '#/read/genesis/1'); else await renderReader(a, +b || 1, +c || 0, () => rt === myrt); }
    else if (r === 'books') booksPage(); else if (r === 'book') bookPage(a);
    else if (['bookmarks', 'highlights', 'notes'].includes(r)) await listPage(r, a); else if (r === 'history') historyPage(); else if (r === 'settings') settingsPage();
    else if (r === 'search') await searchPage(a || ''); else if (r === 'study') soon('Genesis Study', 'Chapter summaries, historical background and cross-references are planned. They will be kept clearly separate from the Scripture text, and none is included yet.');
    else if (r === 'plans') soon('Reading Plans', 'Guided reading plans are planned for a later version.'); else notFound();
  } catch (e) { console.error(e); $('#view').innerHTML = '<div class="pagew"><h1>Something went wrong</h1><p class="muted">Check that you opened the site through a web server, not by double-clicking index.html.</p></div>'; }
  if (!reading && myrt === rt) toTop();
}
const toTop = () => window.scrollTo({ top: 0, behavior: 'instant' });
async function start() {
  applySettings(); $('#menu').innerHTML = icon('menu'); $('#themebtn').innerHTML = icon('sun');
  $('#collapse').innerHTML = icon('left');
  try { await init(); } catch (e) { $('#view').innerHTML = '<div class="pagew"><h1>Could not load</h1><p class="muted">Open this site through a web server, for example <code>python3 -m http.server</code>, then visit http://localhost:8000.</p></div>'; return; }
  setHooks(() => {}, toast); initBar(); initNoteDialog(); initAudio();
  $('#menu').onclick = () => { if (innerWidth > 860) document.body.classList.toggle('collapsed'); else $('#sidebar').classList.toggle('open'); };
  $('#collapse').onclick = () => document.body.classList.toggle('collapsed'); $('#scrim').onclick = () => $('#sidebar').classList.remove('open');
  $('#themebtn').onclick = () => { setting('theme', user.settings.theme === 'dark' ? 'light' : 'dark'); applySettings(); };
  $('#gsearch').onsubmit = e => { e.preventDefault(); const q = $('#gq').value.trim(); if (q) { location.hash = '#/search/' + encodeURIComponent(q); $('#gq').value = ''; } };
  new ResizeObserver(() => document.documentElement.style.setProperty('--abar', ($('#audio').offsetHeight || 0) + 'px')).observe($('#audio'));
  addEventListener('hashchange', route); addEventListener('scroll', scrollProgress, { passive: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') clearSelection(); });
  route();
}
start();
