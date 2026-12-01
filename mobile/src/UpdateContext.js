import { createContext, useContext } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppUpdates } from './updates';
import { colors, goldGradient } from './theme';
import { useI18n } from './i18n';

const UpdateContext = createContext(null);

export function UpdateProvider({ children }) {
  const updates = useAppUpdates();
  return <UpdateContext.Provider value={updates}>{children}</UpdateContext.Provider>;
}

export const useUpdates = () => useContext(UpdateContext);

/** Floating banner shown on every screen when an update is ready to install. */
export function UpdateBanner() {
  const updates = useUpdates();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  if (!updates || (!updates.otaReady && !updates.apk)) return null;
  const apk = !updates.otaReady && updates.apk;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + 8 }]}>
      <View style={styles.banner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{apk ? t('update.apkTitle', { v: updates.apk.version }) : t('update.otaTitle')}</Text>
          <Text style={styles.sub}>{apk ? t('update.apkSub') : t('update.otaSub')}</Text>
        </View>
        <Pressable onPress={apk ? updates.downloadApk : updates.applyOta}>
          <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.button}>
            <Text style={styles.buttonText}>{apk ? t('update.download') : t('update.restart')}</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, zIndex: 50 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: '#1F1A12', borderWidth: 1, borderColor: colors.borderStrong, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
  title: { color: colors.text, fontWeight: '800', fontSize: 14 },
  sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  button: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12 },
  buttonText: { color: '#1C1404', fontWeight: '800' },
});
