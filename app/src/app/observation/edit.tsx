import { router, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { ObservationForm } from '@/components/observation/observation-form';
import { ThemedView } from '@/components/themes/themed-view';
import { useObservation } from '@/hooks/observations/use-observation';
import { useObservationForm } from '@/hooks/observations/use-observation-form';
import { updateObservation } from '@/repositories/observation-repository';
import type { ObservationDetail } from '@/types/observation';

type EditFormProps = { observation: ObservationDetail };

function EditForm({ observation }: EditFormProps) {
  const form = useObservationForm(
    {
      photoUri: observation.photoUri,
      speciesName: observation.speciesName ?? '',
      count: String(observation.count),
      observedAt: new Date(observation.observedAt),
      position: observation.position,
      notes: observation.notes,
    },
    false,
  );

  function save() {
    updateObservation(observation.id, form.draft);
    router.back();
  }

  return (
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
