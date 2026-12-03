// localStorage wrapper: every access is guarded (private mode, blocked storage, quota).
const PREFIX = 'moonlit-masquerade:';

export function load(key, fallback) {
  try {
    const s = localStorage.getItem(PREFIX + key);
    return s == null ? fallback : JSON.parse(s);
  } catch (e) { return fallback; }
}
export function save(key, value) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* ignore */ }
}
export function remove(key) {
  try { localStorage.removeItem(PREFIX + key); } catch (e) { /* ignore */ }
}
export function loadRaw(key) {
  try { return localStorage.getItem(PREFIX + key); } catch (e) { return null; }
}
export function saveRaw(key, str) {
  try { localStorage.setItem(PREFIX + key, str); } catch (e) { /* ignore */ }
}
