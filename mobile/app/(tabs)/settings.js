import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, Switch, Text, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import { Card, GoldButton, Row, Screen, styles } from '../../src/components/ui';
import { LanguageOptions } from '../../src/components/LanguagePicker';
import { enableNotifications, guidePrice, useData } from '../../src/DataContext';
import { API_BASE, readSetting, writeSetting } from '../../src/api';
import { useI18n } from '../../src/i18n';
import { colors, lkr } from '../../src/theme';
import { useUpdates } from '../../src/UpdateContext';

export default function SettingsScreen() {
  const { data, refresh } = useData();
  const { t } = useI18n();
  const updates = useUpdates();
  const [alert, setAlert] = useState({ above: '', below: '', notify: false });

  useEffect(() => {
    readSetting('alert', { above: '', below: '', notify: false }).then(setAlert);
  }, []);

  const save = async (next = alert) => {
    if (next.notify && !(await enableNotifications())) {
      Alert.alert(t('settings.notifOff'), t('settings.notifOffBody'));
      next = { ...next, notify: false };
    }
    setAlert(next);
    await writeSetting('alert', { ...next, lastSent: null });
    refresh();
  };

  const updateStatus = updates.status === 'checking' ? t('settings.checking')
    : updates.otaReady ? t('settings.ready')
    : updates.apk ? t('settings.available', { v: updates.apk.version })
    : updates.checkedAt ? t('settings.upToDate') : '—';

  return (
    <Screen title={t('settings.title')} kicker={t('settings.kicker')}>
      <Card index={1} title={t('settings.language')} sub={t('settings.languageSub')}>
        <LanguageOptions />
      </Card>

      <Card index={2} title={t('settings.alerts')} sub={t('settings.alertsSub', { price: lkr(guidePrice(data)) })}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600', flexShrink: 1 }}>{t('settings.notifications')}</Text>
          <Switch
            value={alert.notify}
            onValueChange={(notify) => save({ ...alert, notify })}
            trackColor={{ true: colors.goldDark, false: '#3A342A' }}
            thumbColor={alert.notify ? colors.goldLight : '#BBB'}
          />
        </View>
        <Text style={styles.label}>{t('settings.above')}</Text>
        <TextInput style={styles.input} keyboardType="number-pad" placeholder="330000" placeholderTextColor="#6E6453" value={String(alert.above || '')} onChangeText={(above) => setAlert({ ...alert, above })} />
        <Text style={styles.label}>{t('settings.below')}</Text>
        <TextInput style={styles.input} keyboardType="number-pad" placeholder="300000" placeholderTextColor="#6E6453" value={String(alert.below || '')} onChangeText={(below) => setAlert({ ...alert, below })} />
        <GoldButton label={t('settings.saveAlert')} onPress={() => save()} />
      </Card>

      <Card index={3} title={t('settings.updates')} sub={t('settings.updatesSub')}>
        <Row label={t('settings.installed')} value={updates.info.version} />
        <Row label={t('settings.channel')} value={updates.info.channel} />
        <Row label={t('settings.current')} value={updates.info.updatedAt ? new Date(updates.info.updatedAt).toLocaleString() : t('settings.builtIn')} />
        <Row label={t('settings.updStatus')} value={updateStatus} valueStyle={{ color: updates.otaReady || updates.apk ? colors.goldLight : colors.up }} />
        {updates.error ? <Text style={[styles.cardSub, { color: colors.warn }]}>{t(updates.error.key, { error: updates.error.detail })}</Text> : null}
        {!updates.info.enabled ? <Text style={styles.cardSub}>{t('settings.expoGo')}</Text> : null}
        {updates.otaReady ? (
          <GoldButton label={t('settings.restart')} onPress={updates.applyOta} />
        ) : updates.apk ? (
          <GoldButton label={t('settings.download', { v: updates.apk.version })} onPress={updates.downloadApk} />
        ) : (
          <GoldButton label={updates.status === 'checking' ? t('settings.checking') : t('settings.check')} onPress={() => updates.check(true)} />
        )}
      </Card>

      <Card index={4} title={t('settings.data')} sub={t('settings.dataSub')}>
        <Row label={t('settings.lastRun')} value={data?.updated_at ? new Date(data.updated_at).toLocaleString() : '—'} />
        <Row label={t('settings.status')} value={data?.refresh_status || '—'} valueStyle={{ color: data?.refresh_status === 'success' ? colors.up : colors.warn }} />
        <Row label={t('settings.sources')} value={String(new Set((data?.dealer_rates || []).map((r) => r.shop)).size)} />
        <Pressable onPress={() => Linking.openURL(`${API_BASE}/data`)}><Text style={{ color: colors.gold, fontWeight: '700', marginTop: 6 }}>{t('settings.openData')}</Text></Pressable>
        <Pressable onPress={() => Linking.openURL(API_BASE)}><Text style={{ color: colors.gold, fontWeight: '700', marginTop: 6 }}>{t('settings.openSite')}</Text></Pressable>
      </Card>

      <Card index={5} title={t('settings.about')} sub={t('settings.aboutSub')}>
        <Row label={t('settings.appVersion')} value={Constants.expoConfig?.version || '1.0.0'} />
      </Card>
    </Screen>
  );
}
