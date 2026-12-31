const SAVED_KEY = 'zerofee:saved:v1';
const APPLIED_KEY = 'zerofee:applied:v1';
const REPORTED_KEY = 'zerofee:reported:v1';
const THEME_KEY = 'zerofee:theme:v1';

function readStringSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function writeStringSet(key: string, set: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    // Ignore storage quota errors in restricted/private mode
  }
}

export const loadSavedIds = () => readStringSet(SAVED_KEY);
export const saveSavedIds = (ids: Set<string>) => writeStringSet(SAVED_KEY, ids);

export const loadAppliedIds = () => readStringSet(APPLIED_KEY);
export const saveAppliedIds = (ids: Set<string>) => writeStringSet(APPLIED_KEY, ids);

export const loadReportedIds = () => readStringSet(REPORTED_KEY);
export const saveReportedIds = (ids: Set<string>) => writeStringSet(REPORTED_KEY, ids);

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Fallback to dark
  }
  return 'dark';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}
