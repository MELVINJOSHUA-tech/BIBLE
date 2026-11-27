const P = {
  prev: '<path d="M6 5v14M18 5l-9 7 9 7z"/>', next: '<path d="M18 5v14M6 5l9 7-9 7z"/>', play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M7 4h4v16H7zM13 4h4v16h-4z"/>',
  stop: '<path d="M6 6h12v12H6z"/>', repeat: '<path d="M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3" fill="none"/>', verse: '<path d="M4 6h16M4 12h10M4 18h16" fill="none"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16" fill="none"/>', home: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" fill="none"/>', book: '<path d="M4 4h7a3 3 0 013 3v13a2 2 0 00-2-2H4zM20 4h-6M20 4v14h-6" fill="none"/>',
  grid: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" fill="none"/>', bookmark: '<path d="M6 3h12v18l-6-4-6 4z" fill="none"/>', hl: '<path d="M4 20h16M6 16l8-10 4 3-8 10H6z" fill="none"/>',
  note: '<path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5" fill="none"/>', clock: '<circle cx="12" cy="12" r="9" fill="none"/><path d="M12 7v5l3 2" fill="none"/>', gear: '<circle cx="12" cy="12" r="3" fill="none"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" fill="none"/>',
  search: '<circle cx="11" cy="11" r="7" fill="none"/><path d="M16 16l5 5" fill="none"/>', sun: '<circle cx="12" cy="12" r="4" fill="none"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" fill="none"/>',
  study: '<path d="M3 9l9-5 9 5-9 5zM7 12v5c3 2 7 2 10 0v-5" fill="none"/>', plan: '<path d="M4 5h16v15H4zM4 10h16M9 3v4M15 3v4" fill="none"/>', close: '<path d="M6 6l12 12M18 6L6 18" fill="none"/>',
  left: '<path d="M15 5l-7 7 7 7" fill="none"/>', right: '<path d="M9 5l7 7-7 7" fill="none"/>', audio: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6" fill="none"/>',
};
export const icon = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" stroke="currentColor" fill="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
