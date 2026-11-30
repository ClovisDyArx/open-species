import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, FlatList } from 'react-native';

import { ObservationRow } from '@/components/observation/observation-row';
import { ThemedText } from '@/components/themes/themed-text';
import { ThemedView } from '@/components/themes/themed-view';
import { useObservations } from '@/hooks/observations/use-observations';

export default function ObservationsScreen() {
  const { t } = useTranslation();
  const [includeArchived, setIncludeArchived] = useState(false);
  const observations = useObservations(includeArchived);

  return (
    <ThemedView style={{ flex: 1 }}>
      <FlatList
        data={observations}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ObservationRow
            observation={item}
            onPress={() =>
              router.push({
                pathname: '/observation/[id]',
                params: { id: item.id },
              })
            }
          />
        )}
        ListHeaderComponent={
          <Button
            title={includeArchived ? t('feed.hideArchived') : t('feed.showArchived')}
            onPress={() => setIncludeArchived((current) => !current)}
          />
        }
        ListEmptyComponent={
          <ThemedText style={{ padding: 16 }}>{t('home.noObservations')}</ThemedText>
        }
        contentContainerStyle={{ gap: 12, paddingVertical: 12 }}
      />
    </ThemedView>
  );
}
