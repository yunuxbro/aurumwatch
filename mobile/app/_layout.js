import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DataProvider } from '../src/DataContext';
import { UpdateBanner, UpdateProvider } from '../src/UpdateContext';
import { I18nProvider } from '../src/i18n';
import { WelcomeLanguage } from '../src/components/LanguagePicker';
import { colors } from '../src/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <DataProvider>
          <UpdateProvider>
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
              <Stack.Screen name="(tabs)" />
            </Stack>
            <UpdateBanner />
            <WelcomeLanguage />
          </UpdateProvider>
        </DataProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
