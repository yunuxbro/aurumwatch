import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { colors } from '../../src/theme';

const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: '#0E0C09', borderTopColor: colors.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Prices', tabBarIcon: icon('trending-up') }} />
      <Tabs.Screen name="shops" options={{ title: 'Shops', tabBarIcon: icon('storefront-outline') }} />
      <Tabs.Screen name="tools" options={{ title: 'Tools', tabBarIcon: icon('calculator-outline') }} />
      <Tabs.Screen name="insights" options={{ title: 'Risk', tabBarIcon: icon('pulse-outline') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
