import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ObservationForm } from '@/components/observation/observation-form';
import { ThemedView } from '@/components/themes/themed-view';
import { usePickFromGallery } from '@/hooks/camera/use-pick-from-gallery';
import { useDraftAutosave } from '@/hooks/observations/use-draft-autosave';
import { useObservationForm } from '@/hooks/observations/use-observation-form';
import { readRecordedBy } from '@/hooks/settings/use-settings';
import { deleteDraft, getDraft } from '@/repositories/draft-repository';
import { insertObservation } from '@/repositories/observation-repository';
import { extractPhotoMetadata } from '@/services/photo-metadata';
import { deletePhoto, isStoredPhoto, persistPhoto } from '@/services/photo-storage';
import { requestSync } from '@/services/sync-runner';
import type { ObservationDraft } from '@/types/observation';

type Params = {
  draftId?: string;
  photoUri?: string;
  observedAt?: string;
  latitude?: string;
  longitude?: string;
};

function initialFromParams(params: Params): Partial<ObservationDraft> {
  const initial: Partial<ObservationDraft> = { photoUri: params.photoUri ?? null };
  if (params.observedAt !== undefined) {
    const date = new Date(params.observedAt);
    if (!Number.isNaN(date.getTime())) initial.observedAt = date;
  }
  const latitude = Number(params.latitude);
  const longitude = Number(params.longitude);
  if (params.latitude !== undefined && Number.isFinite(latitude) && Number.isFinite(longitude)) {
    initial.position = { latitude, longitude, accuracyMeters: null };
  }
  return initial;
}

export default function NewObservationScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<Params>();
  const [draftId] = useState(() => params.draftId ?? randomUUID());
  const [initial] = useState(() => {
    const stored = params.draftId !== undefined ? getDraft(params.draftId) : null;
    return stored ?? initialFromParams(params);
  });
  const form = useObservationForm(initial, initial.position == null);
  const autosave = useDraftAutosave(draftId, form.draft, form.setPhotoUri);
  const { pickFromGallery } = usePickFromGallery();

  function discardPhoto(uri: string | null) {
    if (uri !== null && isStoredPhoto(uri)) {
      deletePhoto(uri);
    }
  }

  function removePhoto() {
    discardPhoto(form.draft.photoUri);
    form.setPhotoUri(null);
  }

  async function pickPhoto() {
    const picked = await pickFromGallery();
    if (!picked) return;
    discardPhoto(form.draft.photoUri);
    form.setPhotoUri(picked.uri);
    const metadata = extractPhotoMetadata(picked.exif);
    if (metadata.observedAt !== null) form.setField('observedAt', metadata.observedAt);
    if (metadata.position !== null) form.setPosition(metadata.position);
  }

  function openMap() {
    const { position } = form.draft;
    router.push({
      pathname: '/observation/pick-location',
      params:
        position !== null
          ? { latitude: String(position.latitude), longitude: String(position.longitude) }
          : {},
    });
  }

  function discardDraft() {
    Alert.alert(t('form.discardTitle'), t('form.discardMessage'), [
      { text: t('form.cancel'), style: 'cancel' },
      {
        text: t('form.discard'),
        style: 'destructive',
        onPress: () => {
          autosave.stop();
          discardPhoto(form.draft.photoUri);
          deleteDraft(draftId);
          router.back();
        },
      },
    ]);
  }

  async function save() {
    let storedPhotoUri: string | null = null;
    let createdPhoto = false;
    try {
      const { photoUri } = form.draft;
      if (photoUri !== null && isStoredPhoto(photoUri)) {
        storedPhotoUri = photoUri;
      } else if (photoUri !== null) {
        storedPhotoUri = await persistPhoto(photoUri);
        createdPhoto = true;
      }
      autosave.stop();
      insertObservation(form.draft, storedPhotoUri, readRecordedBy());
      deleteDraft(draftId);
      requestSync();
      router.dismissTo('/');
    } catch (error) {
      console.warn('[form] save failed', form.draft.photoUri, error);
      if (createdPhoto) {
        discardPhoto(storedPhotoUri);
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
            onSpeciesChange={form.setSpeciesText}
            onSelectTaxon={form.selectTaxon}
            taxa={form.taxa}
            ai={form.ai}
            onIdentify={form.identify}
            onOpenMap={openMap}
            isValid={form.isValid}
            isLocating={form.isLocating}
            locationDenied={form.locationDenied}
            onLocate={form.locate}
            onPickPhoto={() => void pickPhoto()}
            onRemovePhoto={removePhoto}
            onDiscard={discardDraft}
            onSave={() => void save()}
            onCancel={() => router.back()}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}
