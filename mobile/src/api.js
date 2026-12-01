import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_BASE = 'https://aurumwatchlk.vercel.app';
const CACHE_KEY = 'aw-summary-cache';

/** Fetch the public summary; fall back to the last cached copy when offline. */
export async function loadSummary() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const response = await fetch(`${API_BASE}/api/v1/summary?days=365`, { signal: controller.signal });
    clearTimeout(timer);
    if (!response.ok) throw new Error(`Server returned ${response.status}`);
    const data = await response.json();
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: new Date().toISOString(), data }));
    return { data, offline: false };
  } catch (error) {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) {
      const { data, savedAt } = JSON.parse(cached);
      return { data, offline: true, savedAt, error: String(error.message || error) };
    }
    throw error;
  }
}

export async function readSetting(key, fallback) {
  try {
    const value = await AsyncStorage.getItem(`aw-${key}`);
    return value == null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

export async function writeSetting(key, value) {
  await AsyncStorage.setItem(`aw-${key}`, JSON.stringify(value));
}
