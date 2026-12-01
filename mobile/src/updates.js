import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import * as Updates from 'expo-updates';
import Constants from 'expo-constants';
import { API_BASE } from './api';

/** Compare dotted versions: returns true when `a` is newer than `b`. */
export function isNewer(a, b) {
  const pa = String(a || '0').split('.').map(Number);
  const pb = String(b || '0').split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  }
  return false;
}

export const installedVersion = () => Constants.expoConfig?.version || '1.0.0';

/**
 * Keeps the app current in two ways:
 *  1. Over-the-air (EAS Update): new JavaScript is downloaded in the background and
 *     applied with one tap ("Restart to update").
 *  2. New APK: the website publishes the latest APK version; if it is newer than the
 *     installed one, the user is offered the download.
 */
export function useAppUpdates() {
  const [state, setState] = useState({ status: 'idle', otaReady: false, apk: null, error: null, checkedAt: null });

  const check = useCallback(async (manual = false) => {
    setState((current) => ({ ...current, status: 'checking', error: null }));
    let otaReady = false;
    let apk = null;
    let error = null;
    try {
      if (Updates.isEnabled && !__DEV__) {
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) {
          const fetched = await Updates.fetchUpdateAsync();
          otaReady = fetched.isNew !== false;
        }
      }
    } catch (err) {
      error = { key: 'update.otaFailed', detail: String(err.message || err) };
    }
    try {
      const response = await fetch(`${API_BASE}/data/mobile_app.json`, { cache: 'no-store' });
      if (response.ok) {
        const latest = await response.json();
        if (latest.apk_url && isNewer(latest.version, installedVersion())) apk = latest;
      }
    } catch (err) {
      if (manual) error = error || { key: 'update.serverFailed', detail: String(err.message || err) };
    }
    setState({ status: 'done', otaReady, apk, error, checkedAt: new Date() });
    return { otaReady, apk };
  }, []);

  useEffect(() => {
    const first = setTimeout(() => check(false), 3000);
    const subscription = AppState.addEventListener('change', (next) => { if (next === 'active') check(false); });
    return () => { clearTimeout(first); subscription.remove(); };
  }, [check]);

  const applyOta = useCallback(() => Updates.reloadAsync(), []);
  const downloadApk = useCallback(() => state.apk && Linking.openURL(state.apk.apk_url), [state.apk]);

  return {
    ...state,
    check,
    applyOta,
    downloadApk,
    info: {
      version: installedVersion(),
      channel: Updates.channel || 'development',
      updateId: Updates.updateId || null,
      updatedAt: Updates.createdAt || null,
      enabled: Updates.isEnabled && !__DEV__,
    },
  };
}
