import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  type ErrorBoundaryProps,
} from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useColorScheme } from 'react-native';

import { ErrorFallback } from '@/components/error-fallback';
import { migrate } from '@/db/database';
import { useAutoSync } from '@/hooks/sync/use-auto-sync';
import { useDeviceLanguage } from '@/i18n/use-device-language';

migrate();

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <ErrorFallback error={error} retry={retry} />;
}

export default function RootLayout() {
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  useDeviceLanguage();
  useAutoSync();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="observation/camera" />
        <Stack.Screen name="observation/new" />
        <Stack.Screen name="observations" options={{ headerShown: true, title: t('feed.title') }} />
        <Stack.Screen
          name="observation/[id]"
          options={{ headerShown: true, title: t('detail.title') }}
        />
        <Stack.Screen
          name="observation/pick-location"
          options={{ headerShown: true, title: t('map.title') }}
        />
        <Stack.Screen
          name="observation/edit"
          options={{ headerShown: true, title: t('edit.title') }}
        />
      </Stack>
    </ThemeProvider>
  );
}
