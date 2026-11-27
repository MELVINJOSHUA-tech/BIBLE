import { state, loadBook, vid } from './data.js';
import { user, visit, markRead, save } from './userdata.js';
import { paint, toggleSelect, clearSelection, selected } from './highlights.js';
import { Narrator, supported } from './audio.js';
import { icon } from './icons.js';
const $ = s => document.querySelector(s);
let cur = null, obs = null, narrator = null, verseEls = [];

export function initAudio() {
  const el = $('#audio');
  if (!supported) { el.innerHTML = '<p class="muted pad">Read Aloud is not supported in this browser. Try Chrome.</p>'; return; }
  el.innerHTML = `<div class="a-row"><span id="apos" class="apos">Verse 1 / 1</span>
    <button id="a-prev" aria-label="Previous verse">${icon('prev')}</button><button id="a-play" class="primary" aria-label="Play">${icon('play')}</button>
    <button id="a-stop" aria-label="Stop">${icon('stop')}</button><button id="a-next" aria-label="Next verse">${icon('next')}</button>
    <button id="a-rep" aria-label="Repeat current verse" aria-pressed="false" title="Repeat verse">${icon('repeat')}</button>
    <button id="a-one" title="Read the selected or current verse once">Read verse</button></div>
    <div class="a-row"><label>Speed <select id="a-rate">${[0.7, 0.85, 1, 1.15, 1.3, 1.6].map(r => `<option value="${r}">${r}\u00d7</option>`).join('')}</select></label>
    <label>Voice <select id="a-voice"><option value="">Default</option></select></label></div><p id="a-msg" class="muted"></p>`;
  narrator = new Narrator(s => {
    if (s.error) $('#a-msg').textContent = 'Speech stopped (' + s.error + '). Try another voice.';
    $('#a-play').innerHTML = icon(s.state === 'playing' ? 'pause' : 'play'); $('#a-play').setAttribute('aria-label', s.state === 'playing' ? 'Pause' : s.state === 'paused' ? 'Resume' : 'Play');
    $('#apos').textContent = `Verse ${Math.min(s.i + 1, s.n)} / ${s.n}`;
    verseEls.forEach((e, i) => e.classList.toggle('speaking', s.state !== 'stopped' && i === s.i));
    if (s.state === 'playing' && verseEls[s.i]) verseEls[s.i].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  });
  narrator.rate = user.settings.rate; narrator.voice = user.settings.voice; $('#a-rate').value = user.settings.rate;
  const fill = () => { const vs = narrator.voices(); const sel = $('#a-voice'); sel.innerHTML = '<option value="">Default</option>' + vs.map(v => `<option value="${v.voiceURI}">${v.name} (${v.lang})</option>`).join(''); sel.value = user.settings.voice; if (!vs.length) $('#a-msg').textContent = 'No English voices found; the default voice will be used.'; };
  fill(); speechSynthesis.onvoiceschanged = fill;
  $('#a-play').onclick = () => { if (narrator.state === 'stopped') narrator.play(startIndex()); else narrator.toggle(); };
  $('#a-stop').onclick = () => narrator.stop(); $('#a-prev').onclick = () => narrator.step(-1); $('#a-next').onclick = () => narrator.step(1);
  $('#a-one').onclick = () => narrator.play(startIndex(), true);
  $('#a-rep').onclick = e => { narrator.repeat = !narrator.repeat; e.currentTarget.setAttribute('aria-pressed', narrator.repeat); e.currentTarget.classList.toggle('on', narrator.repeat); };
  $('#a-rate').onchange = e => { user.settings.rate = +e.target.value; save('settings'); narrator.setRate(+e.target.value); };
  $('#a-voice').onchange = e => { user.settings.voice = e.target.value; save('settings'); narrator.setVoice(e.target.value); };
}
const startIndex = () => { const s = verseEls.findIndex(e => selected.has(e.dataset.vid)); return s >= 0 ? s : narrator.state === 'stopped' ? Math.max(narrator.i, 0) : narrator.i; };
export const stopAudio = () => narrator && narrator.stop();

export async function renderReader(slug, ch, verse, alive = () => true) {
  const b = state.bySlug[slug]; const view = $('#view');
  if (!b || ch < 1 || ch > b.chapters) { view.innerHTML = '<p class="pad">That chapter does not exist.</p>'; return; }
  view.innerHTML = '<p class="muted pad">Loading\u2026</p>';
  let data; try { data = await loadBook(slug); } catch (e) { view.innerHTML = `<div class="pad"><h2>Could not load ${b.name}</h2><p class="muted">Open the site through a web server (for example <code>python3 -m http.server</code>) and check that <code>data/kjv/${slug}.json</code> exists.</p></div>`; return; }
  if (!alive()) return;
  stopAudio(); clearSelection(); cur = { b, ch }; visit(b.id, ch);
  const verses = data.chapters[ch - 1];
  const prev = ch > 1 ? `#/read/${slug}/${ch - 1}` : b.id > 0 ? `#/read/${state.books[b.id - 1].slug}/${state.books[b.id - 1].chapters}` : null;
  const next = ch < b.chapters ? `#/read/${slug}/${ch + 1}` : b.id < 65 ? `#/read/${state.books[b.id + 1].slug}/1` : null;
  const opts = g => state.books.filter(x => x.testament === g).map(x => `<option value="${x.slug}" ${x.slug === slug ? 'selected' : ''}>${x.name}</option>`).join('');
  view.innerHTML = `<div class="rhead"><a class="btn ${prev ? '' : 'dis'}" ${prev ? `href="${prev}"` : ''} aria-label="Previous chapter">${icon('left')}</a>
    <select id="selbook" aria-label="Book"><optgroup label="Old Testament">${opts('OT')}</optgroup><optgroup label="New Testament">${opts('NT')}</optgroup></select>
    <select id="selch" aria-label="Chapter">${Array.from({ length: b.chapters }, (_, i) => `<option ${i + 1 === ch ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>
    <a class="btn ${next ? '' : 'dis'}" ${next ? `href="${next}"` : ''} aria-label="Next chapter">${icon('right')}</a></div>
    <article class="chapter"><h1>${b.name} <span>${ch}</span></h1><p class="trans">King James Version \u00b7 ${verses.length} verses</p>
    <div class="text" id="text">${verses.map((t, i) => `<span class="v" data-vid="${vid(b.id, ch, i + 1)}"><sup class="vn">${i + 1}</sup><span class="vt">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span> </span>`).join('')}</div>
    <div class="cfoot"><span id="readmark" class="muted">${user.read[b.id + '.' + ch] ? 'Chapter read' : ''}</span><div><a class="btn ${prev ? '' : 'dis'}" ${prev ? `href="${prev}"` : ''}>${icon('left')} Previous</a> <a class="btn primary ${next ? '' : 'dis'}" ${next ? `href="${next}"` : ''}>Next ${icon('right')}</a></div></div><div id="end"></div></article>`;
  $('#selbook').onchange = e => { location.hash = `#/read/${e.target.value}/1`; }; $('#selch').onchange = e => { location.hash = `#/read/${slug}/${e.target.value}`; };
  const text = $('#text'); verseEls = [...text.querySelectorAll('.v')]; verseEls.forEach(paint);
  text.onclick = e => { const v = e.target.closest('.v'); if (!v) return; const s = getSelection(); if (s && !s.isCollapsed && s.toString().trim()) return; toggleSelect(v.dataset.vid); };
  if (narrator) narrator.load(verses);
  obs && obs.disconnect(); obs = new IntersectionObserver(es => { if (es[0].isIntersecting && cur) { markRead(cur.b.id, cur.ch); const m = $('#readmark'); if (m) m.textContent = 'Chapter read'; obs.disconnect(); } }, { rootMargin: '0px 0px -10% 0px' });
  obs.observe($('#end'));
  if (verse && verseEls[verse - 1]) { verseEls[verse - 1].scrollIntoView({ block: 'center' }); verseEls[verse - 1].classList.add('flash'); } else window.scrollTo({ top: 0, behavior: "instant" });
}
export function scrollProgress() {
  const bar = $('#prog'); if (!bar) return; const h = document.documentElement; const max = h.scrollHeight - h.clientHeight;
  bar.style.width = (max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 0) + '%';
}
