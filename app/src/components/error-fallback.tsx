import { useTranslation } from 'react-i18next';
import { Button } from 'react-native';

import { ThemedText } from '@/components/themes/themed-text';
import { ThemedView } from '@/components/themes/themed-view';

type ErrorFallbackProps = {
  error: Error;
  retry: () => void;
};

export function ErrorFallback({ error, retry }: ErrorFallbackProps) {
  const { t } = useTranslation();

  return (
    <ThemedView
      style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 24 }}>
      <ThemedText type="subtitle">{t('error.title')}</ThemedText>
      <ThemedText type="small">{error.message}</ThemedText>
      <Button title={t('error.retry')} onPress={retry} />
    </ThemedView>
  );
}
