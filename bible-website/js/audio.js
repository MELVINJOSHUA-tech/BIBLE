// Read Aloud using the browser's SpeechSynthesis API. Pause is implemented as stop + resume-from-verse,
// because pause()/resume() is unreliable on Chrome for Android.
export const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export class Narrator {
  constructor(on) { this.on = on; this.verses = []; this.i = 0; this.state = 'stopped'; this.rate = 1; this.voice = ''; this.repeat = false; this.once = false; this.token = 0; }
  voices() { return supported ? speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)) : []; }
  load(verses) { this.stop(); this.verses = verses; this.i = 0; this.emit(); }
  emit() { this.on && this.on({ state: this.state, i: this.i, n: this.verses.length }); }
  play(from, once = false) {
    if (!supported || !this.verses.length) return;
    if (typeof from === 'number') this.i = Math.max(0, Math.min(from, this.verses.length - 1));
    this.once = once; this.state = 'playing'; this.speak();
  }
  speak() {
    const my = ++this.token; speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(this.verses[this.i]);
    u.rate = this.rate; const v = this.voices().find(x => x.voiceURI === this.voice); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
    u.onend = () => {
      if (my !== this.token || this.state !== 'playing') return;
      if (this.repeat || this.once) { if (this.once && !this.repeat) return this.stop(); return this.speak(); }
      if (this.i + 1 < this.verses.length) { this.i++; this.emit(); this.speak(); } else { this.state = 'stopped'; this.i = 0; this.emit(); this.on && this.on({ state: 'stopped', done: true, i: 0, n: this.verses.length }); }
    };
    u.onerror = e => { if (my === this.token && e.error !== 'interrupted' && e.error !== 'canceled') { this.state = 'stopped'; this.emit(); this.on && this.on({ error: e.error, state: 'stopped', i: this.i, n: this.verses.length }); } };
    this.emit(); speechSynthesis.speak(u);
  }
  pause() { if (this.state !== 'playing') return; this.token++; speechSynthesis.cancel(); this.state = 'paused'; this.emit(); }
  resume() { if (this.state === 'paused') { this.state = 'playing'; this.speak(); } }
  toggle() { this.state === 'playing' ? this.pause() : this.state === 'paused' ? this.resume() : this.play(this.i); }
  stop() { this.token++; if (supported) speechSynthesis.cancel(); this.state = 'stopped'; this.emit(); }
  step(d) { const j = this.i + d; if (j < 0 || j >= this.verses.length) return; this.i = j; if (this.state === 'playing') this.speak(); else this.emit(); }
  setRate(r) { this.rate = r; if (this.state === 'playing') this.speak(); }
  setVoice(v) { this.voice = v; if (this.state === 'playing') this.speak(); }
}
