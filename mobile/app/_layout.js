import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DataProvider } from '../src/DataContext';
import { UpdateBanner, UpdateProvider } from '../src/UpdateContext';
import { colors } from '../src/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <DataProvider>
        <UpdateProvider>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
            <Stack.Screen name="(tabs)" />
          </Stack>
          <UpdateBanner />
        </UpdateProvider>
      </DataProvider>
    </SafeAreaProvider>
  );
}
