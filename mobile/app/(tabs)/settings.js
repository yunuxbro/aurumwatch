import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, Switch, Text, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import { Card, GoldButton, Row, Screen, styles } from '../../src/components/ui';
import { enableNotifications, guidePrice, useData } from '../../src/DataContext';
import { API_BASE, readSetting, writeSetting } from '../../src/api';
import { colors, lkr } from '../../src/theme';
import { useUpdates } from '../../src/UpdateContext';

export default function SettingsScreen() {
  const { data, refresh } = useData();
  const updates = useUpdates();
  const [alert, setAlert] = useState({ above: '', below: '', notify: false });

  useEffect(() => {
    readSetting('alert', { above: '', below: '', notify: false }).then(setAlert);
  }, []);

  const save = async (next = alert) => {
    if (next.notify && !(await enableNotifications())) {
      Alert.alert('Notifications are off', 'Allow notifications for AurumWatch in your phone settings to receive price alerts.');
      next = { ...next, notify: false };
    }
    setAlert(next);
    await writeSetting('alert', { ...next, lastSent: null });
    refresh();
  };

  return (
    <Screen title="Settings" kicker="Alerts and about">
      <Card index={1} title="Price alerts" sub={`Today's 22K guide: ${lkr(guidePrice(data))} per 8 g. Alerts are checked whenever the app opens or refreshes.`}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>Phone notifications</Text>
          <Switch
            value={alert.notify}
            onValueChange={(notify) => save({ ...alert, notify })}
            trackColor={{ true: colors.goldDark, false: '#3A342A' }}
            thumbColor={alert.notify ? colors.goldLight : '#BBB'}
          />
        </View>
        <Text style={styles.label}>Alert when 22K rises above (LKR / 8 g)</Text>
        <TextInput style={styles.input} keyboardType="number-pad" placeholder="e.g. 330000" placeholderTextColor="#6E6453" value={String(alert.above || '')} onChangeText={(above) => setAlert({ ...alert, above })} />
        <Text style={styles.label}>Alert when 22K falls below (LKR / 8 g)</Text>
        <TextInput style={styles.input} keyboardType="number-pad" placeholder="e.g. 300000" placeholderTextColor="#6E6453" value={String(alert.below || '')} onChangeText={(below) => setAlert({ ...alert, below })} />
        <GoldButton label="Save alert" onPress={() => save()} />
      </Card>

      <Card index={2} title="Data" sub="Prices refresh in the cloud three times a day, every day.">
        <Row label="Last pipeline run" value={data?.updated_at ? new Date(data.updated_at).toLocaleString() : '—'} />
        <Row label="Pipeline status" value={data?.refresh_status || '—'} valueStyle={{ color: data?.refresh_status === 'success' ? colors.up : colors.warn }} />
        <Row label="Dealer sources" value={String(new Set((data?.dealer_rates || []).map((r) => r.shop)).size)} />
        <Pressable onPress={() => Linking.openURL(`${API_BASE}/data`)}><Text style={{ color: colors.gold, fontWeight: '700', marginTop: 6 }}>Open datasets and API ↗</Text></Pressable>
        <Pressable onPress={() => Linking.openURL(API_BASE)}><Text style={{ color: colors.gold, fontWeight: '700', marginTop: 6 }}>Open the full website ↗</Text></Pressable>
      </Card>

      <Card index={3} title="App updates" sub="New features install automatically. Check now to get the latest version straight away.">
        <Row label="Installed version" value={updates.info.version} />
        <Row label="Update channel" value={updates.info.channel} />
        <Row label="Current update" value={updates.info.updatedAt ? new Date(updates.info.updatedAt).toLocaleString() : 'Built-in'} />
        <Row
          label="Status"
          value={
            updates.status === 'checking' ? 'Checking…'
              : updates.otaReady ? 'Update ready'
              : updates.apk ? `Version ${updates.apk.version} available`
              : updates.checkedAt ? 'Up to date' : '—'
          }
          valueStyle={{ color: updates.otaReady || updates.apk ? colors.goldLight : colors.up }}
        />
        {updates.error ? <Text style={[styles.cardSub, { color: colors.warn }]}>{updates.error}</Text> : null}
        {!updates.info.enabled ? <Text style={styles.cardSub}>Automatic updates run in the installed app, not in Expo Go.</Text> : null}
        {updates.otaReady ? (
          <GoldButton label="Restart to update" onPress={updates.applyOta} />
        ) : updates.apk ? (
          <GoldButton label={`Download version ${updates.apk.version}`} onPress={updates.downloadApk} />
        ) : (
          <GoldButton label={updates.status === 'checking' ? 'Checking…' : 'Check for updates'} onPress={() => updates.check(true)} />
        )}
      </Card>

      <Card index={4} title="About AurumWatch LK" sub="Dated gold prices, stock risk and pricing tools for Sri Lankan jewellery businesses. Ranges and forecasts are model estimates, never buy or sell advice.">
        <Row label="App version" value={Constants.expoConfig?.version || '1.0.0'} />
      </Card>
    </Screen>
  );
}
