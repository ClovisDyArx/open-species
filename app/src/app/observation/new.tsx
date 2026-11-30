import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ObservationForm } from '@/components/observation/observation-form';
import { ThemedView } from '@/components/themes/themed-view';
import { usePickFromGallery } from '@/hooks/camera/use-pick-from-gallery';
import { useObservationForm } from '@/hooks/observations/use-observation-form';
import { readRecordedBy } from '@/hooks/settings/use-settings';
import { insertObservation } from '@/repositories/observation-repository';
import { deletePhoto, persistPhoto } from '@/services/photo-storage';
import { syncNow } from '@/services/sync-runner';

export default function NewObservationScreen() {
  const { t } = useTranslation();
  const { photoUri } = useLocalSearchParams<{ photoUri?: string }>();
  const form = useObservationForm({ photoUri: photoUri ?? null }, true);

  const { pickFromGallery } = usePickFromGallery();

  async function pickPhoto() {
    const picked = await pickFromGallery();
    if (picked) {
      form.setField('photoUri', picked.uri);
    }
  }

  async function save() {
    let storedPhotoUri: string | null = null;
    try {
      storedPhotoUri =
        form.draft.photoUri !== null ? await persistPhoto(form.draft.photoUri) : null;
      insertObservation(form.draft, storedPhotoUri, readRecordedBy());
      void syncNow().catch((error) => console.warn('[sync] failed', error));
      router.dismissTo('/');
    } catch (error) {
      console.warn('[form] save failed', form.draft.photoUri, error);
      if (storedPhotoUri !== null) {
        deletePhoto(storedPhotoUri);
      }
      Alert.alert(t('form.saveError'));
    }
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ObservationForm
            draft={form.draft}
            onChange={form.setField}
            isValid={form.isValid}
            isLocating={form.isLocating}
            locationDenied={form.locationDenied}
            onLocate={form.locate}
            onPickPhoto={() => void pickPhoto()}
            onSave={() => void save()}
            onCancel={() => router.back()}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}
