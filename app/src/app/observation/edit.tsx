import { router, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { ObservationForm } from '@/components/observation/observation-form';
import { ThemedView } from '@/components/themes/themed-view';
import { useObservation } from '@/hooks/observations/use-observation';
import { useObservationForm } from '@/hooks/observations/use-observation-form';
import { updateObservation } from '@/repositories/observation-repository';
import { requestSync } from '@/services/sync-runner';
import type { ObservationDetail } from '@/types/observation';

type EditFormProps = { observation: ObservationDetail };

function EditForm({ observation }: EditFormProps) {
  const form = useObservationForm(
    {
      photoUri: observation.photoUri,
      speciesName: observation.speciesName ?? '',
      taxonId: observation.taxonId,
      count: String(observation.count),
      observedAt: new Date(observation.observedAt),
      position: observation.position,
      notes: observation.notes,
    },
    false,
  );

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

  function save() {
    updateObservation(observation.id, form.draft);
    requestSync();
    router.back();
  }

  return (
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
        onSave={save}
        onCancel={() => router.back()}
      />
    </KeyboardAvoidingView>
  );
}

export default function EditObservationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { observation, isLoaded } = useObservation(id);

  return (
    <ThemedView style={{ flex: 1 }}>
      {isLoaded && observation !== null && <EditForm observation={observation} />}
    </ThemedView>
  );
}
