// index.html applies the saved theme before first paint; keep the storage key in step with it
const KEY = 'fueltrack.theme';

/** 'light', 'dark' or 'system' */
export function getTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}

export function setTheme(theme) {
  if (theme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(KEY, theme); } catch { /* applies until reload */ }
}
