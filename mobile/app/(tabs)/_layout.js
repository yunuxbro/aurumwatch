import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useI18n } from '../../src/i18n';
import { colors } from '../../src/theme';

const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;

export default function TabLayout() {
  const { t } = useI18n();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: '#0E0C09', borderTopColor: colors.border, height: 66, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tab.prices'), tabBarIcon: icon('trending-up') }} />
      <Tabs.Screen name="shops" options={{ title: t('tab.shops'), tabBarIcon: icon('storefront-outline') }} />
      <Tabs.Screen name="tools" options={{ title: t('tab.tools'), tabBarIcon: icon('calculator-outline') }} />
      <Tabs.Screen name="insights" options={{ title: t('tab.risk'), tabBarIcon: icon('pulse-outline') }} />
      <Tabs.Screen name="settings" options={{ title: t('tab.settings'), tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
