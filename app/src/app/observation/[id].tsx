import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { ObservationDetailView } from '@/components/observation/observation-detail-view';
import { ThemedText } from '@/components/themes/themed-text';
import { ThemedView } from '@/components/themes/themed-view';
import { useObservation } from '@/hooks/observations/use-observation';
import { deleteObservation, setObservationStatus } from '@/repositories/observation-repository';
import { deletePhoto } from '@/services/photo-storage';
import { requestSync } from '@/services/sync-runner';

export default function ObservationDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { observation, isLoaded, reload } = useObservation(id);

  if (!isLoaded) {
    return <ThemedView style={{ flex: 1 }} />;
  }

  if (observation === null) {
    return (
      <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ThemedText>{t('detail.notFound')}</ThemedText>
      </ThemedView>
    );
  }

  function toggleArchive() {
    if (observation === null) return;
    setObservationStatus(id, observation.status === 'archived' ? 'saved' : 'archived');
    reload();
    requestSync();
  }

  function confirmDelete() {
    Alert.alert(t('detail.deleteTitle'), t('detail.deleteMessage'), [
      { text: t('form.cancel'), style: 'cancel' },
      {
        text: t('detail.delete'),
        style: 'destructive',
        onPress: () => {
          deleteObservation(id);
          requestSync();
          if (observation?.photoUri) {
            deletePhoto(observation.photoUri);
          }
          router.back();
        },
      },
    ]);
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <ObservationDetailView
        observation={observation}
        onEdit={() => router.push({ pathname: '/observation/edit', params: { id } })}
        onToggleArchive={toggleArchive}
        onDelete={confirmDelete}
      />
    </ThemedView>
  );
}
