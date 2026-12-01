import { useEffect, useRef } from 'react';
import { Animated, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { colors, goldGradient } from '../theme';
import { useData } from '../DataContext';
import { useI18n } from '../i18n';

/** Fades and lifts children in on mount, staggered by `index`. */
export function FadeIn({ index = 0, children, style }) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(value, { toValue: 1, duration: 520, delay: index * 70, useNativeDriver: true }).start();
  }, [index, value]);
  const translateY = value.interpolate({ inputRange: [0, 1], outputRange: [18, 0] });
  return <Animated.View style={[style, { opacity: value, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

export function Screen({ title, kicker, children }) {
  const { loading, refresh, offline, savedAt, error, data } = useData();
  const { t } = useI18n();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={refresh} tintColor={colors.gold} colors={[colors.gold]} />}
      >
        <FadeIn>
          {kicker ? <Text style={styles.kicker}>● {kicker.toUpperCase()}</Text> : null}
          <Text style={styles.title}>{title}</Text>
        </FadeIn>
        {offline ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{t('common.offline', { when: savedAt ? new Date(savedAt).toLocaleString() : t('common.earlier') })}</Text>
          </View>
        ) : null}
        {!data && error ? (
          <View style={styles.notice}><Text style={styles.noticeText}>{t('common.loadError', { error })}</Text></View>
        ) : null}
        {children}
        <Text style={styles.footer}>{t('common.disclaimer')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, index = 1, style, title, sub }) {
  return (
    <FadeIn index={index} style={[styles.card, style]}>
      {title ? <Text style={styles.cardTitle}>{title}</Text> : null}
      {sub ? <Text style={styles.cardSub}>{sub}</Text> : null}
      {children}
    </FadeIn>
  );
}

export function GoldText({ children, style }) {
  return <Text style={[styles.goldText, style]}>{children}</Text>;
}

export function Row({ label, value, strong, valueStyle }) {
  return (
    <View style={[styles.row, strong && styles.rowStrong]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, strong && styles.rowValueStrong, valueStyle]}>{value}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress }) {
  return (
    <Pressable
      onPress={() => { Haptics.selectionAsync(); onPress(); }}
      style={({ pressed }) => [styles.chipWrap, pressed && { transform: [{ scale: 0.96 }] }]}
    >
      {active ? (
        <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
          <Text style={[styles.chipText, { color: '#1C1404' }]}>{label}</Text>
        </LinearGradient>
      ) : (
        <View style={[styles.chip, styles.chipIdle]}><Text style={styles.chipText}>{label}</Text></View>
      )}
    </Pressable>
  );
}

export function GoldButton({ label, onPress }) {
  return (
    <Pressable
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
      style={({ pressed }) => [pressed && { transform: [{ scale: 0.97 }] }]}
    >
      <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.button}>
        <Text style={styles.buttonText}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 18, paddingBottom: 40, gap: 14 },
  kicker: { color: colors.gold, fontSize: 11, fontWeight: '700', letterSpacing: 1.6, marginTop: 6 },
  title: { color: colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.8, marginTop: 4 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 22, padding: 16, gap: 8 },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  cardSub: { color: colors.muted, fontSize: 12.5, lineHeight: 18 },
  goldText: { color: colors.goldLight, fontWeight: '800', textShadowColor: 'rgba(214,160,50,0.45)', textShadowRadius: 18 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowStrong: { borderBottomWidth: 0, paddingTop: 10 },
  rowLabel: { color: colors.textSecondary, fontSize: 14, flexShrink: 1, paddingRight: 8 },
  rowValue: { color: colors.text, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  rowValueStrong: { color: colors.goldLight, fontSize: 18, fontWeight: '800' },
  chipWrap: { borderRadius: 999 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  chipIdle: { borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: 'rgba(228,185,91,0.05)' },
  chipText: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' },
  button: { borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  buttonText: { color: '#1C1404', fontSize: 15, fontWeight: '800' },
  notice: { backgroundColor: 'rgba(245,196,88,0.12)', borderColor: 'rgba(245,196,88,0.35)', borderWidth: 1, borderRadius: 14, padding: 10 },
  noticeText: { color: colors.warn, fontSize: 12.5 },
  footer: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 10 },
  input: { backgroundColor: colors.surface2, color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  label: { color: colors.textSecondary, fontSize: 12.5, fontWeight: '600', marginBottom: 5 },
});
