import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BUNDLED from './strings.json';
import { API_BASE } from './api';

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'si', label: 'Sinhala', native: 'සිංහල' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
];

// Translations live in one shared file on the website (web/public/i18n/strings.json).
// The app ships with a copy for offline use and refreshes it from the website on launch,
// so a wording fix published to the site reaches the app without an app update.
let STRINGS = BUNDLED;
const CACHE_KEY = 'aw-strings-cache';
const isValid = (data) => data && typeof data === 'object' && data.en && data.si && data.ta;

async function loadCachedStrings() {
  try {
    const cached = JSON.parse((await AsyncStorage.getItem(CACHE_KEY)) || 'null');
    if (isValid(cached)) STRINGS = { en: { ...BUNDLED.en, ...cached.en }, si: { ...BUNDLED.si, ...cached.si }, ta: { ...BUNDLED.ta, ...cached.ta } };
  } catch { /* keep bundled */ }
}

async function fetchLatestStrings() {
  try {
    const response = await fetch(`${API_BASE}/i18n/strings.json`, { cache: 'no-store' });
    if (!response.ok) return false;
    const latest = await response.json();
    if (!isValid(latest)) return false;
    STRINGS = { en: { ...BUNDLED.en, ...latest.en }, si: { ...BUNDLED.si, ...latest.si }, ta: { ...BUNDLED.ta, ...latest.ta } };
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(latest));
    return true;
  } catch {
    return false;
  }
}

const LANG_KEY = 'aw-language';

/** Translate a key for a language, filling {placeholders}; falls back to English. */
export function translate(lang, key, vars = {}) {
  const template = STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? `{${name}}`));
}

export async function storedLanguage() {
  try {
    return await AsyncStorage.getItem(LANG_KEY);
  } catch {
    return null;
  }
}

const I18nContext = createContext({ lang: 'en', t: (key, vars) => translate('en', key, vars), setLang: () => {}, ready: false, chosen: true });

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState('en');
  const [ready, setReady] = useState(false);
  const [chosen, setChosen] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    loadCachedStrings().then(() => setVersion((v) => v + 1)).then(fetchLatestStrings).then((changed) => { if (changed) setVersion((v) => v + 1); });
    storedLanguage().then((saved) => {
      if (saved && STRINGS[saved]) setLangState(saved);
      setChosen(Boolean(saved));
      setReady(true);
    });
  }, []);

  const setLang = useCallback(async (code) => {
    setLangState(code);
    setChosen(true);
    try { await AsyncStorage.setItem(LANG_KEY, code); } catch { /* applies for this session */ }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const t = useCallback((key, vars) => translate(lang, key, vars), [lang, version]);
  return <I18nContext.Provider value={{ lang, t, setLang, ready, chosen }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
