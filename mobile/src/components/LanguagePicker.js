import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { LANGUAGES, translate, useI18n } from '../i18n';
import { colors, goldGradient } from '../theme';

/** Three large language buttons, each labelled in its own script. */
export function LanguageOptions() {
  const { lang, setLang } = useI18n();
  return (
    <View style={{ gap: 10 }}>
      {LANGUAGES.map((option) => {
        const active = option.code === lang;
        const content = (
          <View style={styles.optionInner}>
            <Text style={[styles.optionNative, active && { color: '#1C1404' }]}>{option.native}</Text>
            <Text style={[styles.optionLabel, active && { color: '#3A2A08' }]}>{option.label}</Text>
          </View>
        );
        return (
          <Pressable key={option.code} onPress={() => { Haptics.selectionAsync(); setLang(option.code); }} accessibilityRole="button" accessibilityState={{ selected: active }}>
            {active ? (
              <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.option}>{content}</LinearGradient>
            ) : (
              <View style={[styles.option, styles.optionIdle]}>{content}</View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Full-screen language choice shown once, on first launch. */
export function WelcomeLanguage() {
  const { ready, chosen, setLang, lang } = useI18n();
  if (!ready || chosen) return null;
  return (
    <View style={StyleSheet.absoluteFill}>
      <SafeAreaView style={styles.welcome}>
        <Text style={styles.brand}>AurumWatch <Text style={{ color: colors.gold }}>LK</Text></Text>
        <Text style={styles.title}>{translate(lang, 'welcome.title')}</Text>
        <Text style={styles.sub}>{translate('si', 'welcome.title')} · {translate('ta', 'welcome.title')}</Text>
        <LanguageOptions />
        <Text style={styles.sub}>{translate(lang, 'welcome.sub')}</Text>
        <Pressable onPress={() => setLang(lang)}>
          <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.continue}>
            <Text style={styles.continueText}>{translate(lang, 'welcome.continue')}</Text>
          </LinearGradient>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  option: { borderRadius: 16, paddingVertical: 14, paddingHorizontal: 18 },
  optionIdle: { borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  optionInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionNative: { color: colors.text, fontSize: 20, fontWeight: '800' },
  optionLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  welcome: { flex: 1, backgroundColor: colors.bg, padding: 24, justifyContent: 'center', gap: 16 },
  brand: { color: colors.text, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  title: { color: colors.goldLight, fontSize: 26, fontWeight: '800', textAlign: 'center' },
  sub: { color: colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  continue: { borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  continueText: { color: '#1C1404', fontSize: 16, fontWeight: '800' },
});
