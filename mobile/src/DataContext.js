import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { loadSummary, readSetting, writeSetting } from './api';
import { lkr } from './theme';
import { storedLanguage, translate } from './i18n';

const DataContext = createContext(null);
const REFRESH_MS = 15 * 60 * 1000;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

/** 22K reference used everywhere: current dealer guide, else the world benchmark. */
export function guidePrice(data) {
  return data?.dealer_guide_22k?.status === 'current'
    ? data.dealer_guide_22k.price_lkr_per_8g
    : data?.benchmark?.lkr_per_8g?.[22] ?? null;
}

export async function enableNotifications() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('price-alerts', { name: 'Price alerts', importance: Notifications.AndroidImportance.HIGH });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.status === 'granted';
}

async function checkAlert(data) {
  const alert = await readSetting('alert', { above: '', below: '', notify: false, lastSent: null });
  const price = guidePrice(data);
  if (!price || !alert.notify) return;
  const above = Number(alert.above), below = Number(alert.below);
  const lang = (await storedLanguage()) || 'en';
  const crossed = (above > 0 && price > above) ? translate(lang, 'alert.above', { level: lkr(above) })
    : (below > 0 && price < below) ? translate(lang, 'alert.below', { level: lkr(below) }) : null;
  const stamp = `${data.updated_at}:${price}`;
  if (!crossed || alert.lastSent === stamp) return;
  await Notifications.scheduleNotificationAsync({
    content: { title: translate(lang, 'alert.title'), body: translate(lang, 'alert.body', { price: lkr(price), crossed }) },
    trigger: null,
  });
  await writeSetting('alert', { ...alert, lastSent: stamp });
}

export function DataProvider({ children }) {
  const [state, setState] = useState({ data: null, loading: true, offline: false, error: null });
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setState((current) => ({ ...current, loading: true }));
    try {
      const result = await loadSummary();
      setState({ data: result.data, loading: false, offline: result.offline, error: result.error || null, savedAt: result.savedAt });
      checkAlert(result.data).catch(() => {});
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error: String(error.message || error) }));
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, REFRESH_MS);
    const subscription = AppState.addEventListener('change', (status) => { if (status === 'active') refresh(); });
    return () => { clearTimeout(first); clearInterval(timer); subscription.remove(); };
  }, [refresh]);

  return <DataContext.Provider value={{ ...state, refresh }}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);
