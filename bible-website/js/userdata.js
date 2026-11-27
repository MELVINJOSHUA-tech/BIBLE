import { store } from './storage.js';
// User data: highlights {vid: color}, bookmarks {vid: ts}, notes {vid: {text, ts}}, progress, history, settings.
export const DEFAULTS = { theme: 'light', size: 20, family: 'serif', line: 1.8, width: 680, nums: true, para: 1, layout: 'paragraph', rate: 1, voice: '' };
export const user = {
  highlights: store.get('highlights', {}), bookmarks: store.get('bookmarks', {}), notes: store.get('notes', {}),
  read: store.get('read', {}), history: store.get('history', []), last: store.get('last', null),
  settings: { ...DEFAULTS, ...store.get('settings', {}) },
};
export const save = k => store.set(k, user[k]);
export function setHighlight(ids, color) { ids.forEach(i => color ? (user.highlights[i] = color) : delete user.highlights[i]); save('highlights'); }
export function toggleBookmark(ids) { const all = ids.every(i => user.bookmarks[i]); ids.forEach(i => all ? delete user.bookmarks[i] : (user.bookmarks[i] = Date.now())); save('bookmarks'); return !all; }
export function setNote(id, text) { text.trim() ? (user.notes[id] = { text: text.trim(), ts: Date.now() }) : delete user.notes[id]; save('notes'); }
export function markRead(b, c) { user.read[`${b}.${c}`] = Date.now(); save('read'); }
export function visit(b, c) {
  user.last = { b, c }; save('last');
  user.history = [{ b, c, ts: Date.now() }, ...user.history.filter(h => !(h.b === b && h.c === c))].slice(0, 100); save('history');
}
export function setting(k, v) { user.settings[k] = v; save('settings'); }
