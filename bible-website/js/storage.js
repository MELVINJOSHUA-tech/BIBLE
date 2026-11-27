// Storage adapter. Swap the body of get/set for IndexedDB or a cloud API later; callers stay unchanged.
const P = 'bible:v1:';
export const store = {
  get(k, d) { try { const v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { console.warn('Storage unavailable', e); } },
};
