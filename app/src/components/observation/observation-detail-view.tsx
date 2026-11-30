import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Button, ScrollView, View } from 'react-native';

import { ThemedText } from '@/components/themes/themed-text';
import type { ObservationDetail } from '@/types/observation';

type ObservationDetailViewProps = {
  observation: ObservationDetail;
  onEdit: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
};

type FieldProps = { label: string; value: string };

function Field({ label, value }: FieldProps) {
  return (
    <View style={{ gap: 2 }}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <ThemedText>{value}</ThemedText>
    </View>
  );
}

export function ObservationDetailView({
  observation,
  onEdit,
  onToggleArchive,
  onDelete,
}: ObservationDetailViewProps) {
  const { t, i18n } = useTranslation();
  const { position } = observation;
  const accuracy =
    position.accuracyMeters !== null ? ` (±${Math.round(position.accuracyMeters)} m)` : '';

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      {observation.photoUri !== null && (
        <Image
          source={{ uri: observation.photoUri }}
          contentFit="cover"
          style={{ width: '100%', height: 260, borderRadius: 12 }}
        />
      )}
      {observation.status === 'archived' && (
        <ThemedText type="smallBold">{t('detail.archivedBadge')}</ThemedText>
      )}
      <Field
        label={t('form.species')}
        value={observation.speciesName ?? t('home.unknownSpecies')}
      />
      {observation.taxonId !== null && (
        <Field label={t('detail.taxonId')} value={observation.taxonId} />
      )}
      <Field label={t('form.count')} value={String(observation.count)} />
      <Field
        label={t('form.date')}
        value={new Date(observation.observedAt).toLocaleString(i18n.language)}
      />
      <Field
        label={t('form.position')}
        value={`${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}${accuracy}`}
      />
      {observation.notes !== '' && <Field label={t('form.notes')} value={observation.notes} />}
      <Field
        label={t('detail.recordedBy')}
        value={observation.recordedBy ?? t('detail.anonymous')}
      />
      <View style={{ gap: 8 }}>
        <Button title={t('detail.edit')} onPress={onEdit} />
        <Button
          title={observation.status === 'archived' ? t('detail.unarchive') : t('detail.archive')}
          onPress={onToggleArchive}
        />
        <Button title={t('detail.delete')} onPress={onDelete} color="#d32f2f" />
      </View>
    </ScrollView>
  );
}
