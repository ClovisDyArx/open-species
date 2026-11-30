import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Button, Pressable, ScrollView, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themes/themed-text';
import { canPickDateTime, pickDateTime } from '@/hooks/observations/use-pick-date-time';
import type { AiIdentification } from '@/hooks/taxa/use-ai-identification';
import type { TaxonSearch } from '@/hooks/taxa/use-taxon-search';
import { useTheme } from '@/hooks/use-theme';
import type { ObservationDraft, Position, TaxonSuggestion } from '@/types/observation';

type ObservationFormProps = {
  draft: ObservationDraft;
  onChange: <K extends keyof ObservationDraft>(field: K, value: ObservationDraft[K]) => void;
  onSpeciesChange: (text: string) => void;
  onSelectTaxon: (suggestion: TaxonSuggestion) => void;
  taxa: TaxonSearch;
  ai: AiIdentification;
  onIdentify: () => void;
  onOpenMap: () => void;
  isValid: boolean;
  isLocating: boolean;
  locationDenied: boolean;
  onLocate: () => void;
  onPickPhoto?: () => void;
  onRemovePhoto?: () => void;
  onDiscard?: () => void;
  onSave: () => void;
  onCancel: () => void;
};

function formatPosition(position: Position): string {
  const accuracy =
    position.accuracyMeters !== null ? ` (±${Math.round(position.accuracyMeters)} m)` : '';
  return `${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}${accuracy}`;
}

export function ObservationForm({
  draft,
  onChange,
  onSpeciesChange,
  onSelectTaxon,
  taxa,
  ai,
  onIdentify,
  onOpenMap,
  isValid,
  isLocating,
  locationDenied,
  onLocate,
  onPickPhoto,
  onRemovePhoto,
  onDiscard,
  onSave,
  onCancel,
}: ObservationFormProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();

  const inputStyle = {
    color: theme.text,
    backgroundColor: theme.backgroundElement,
    borderRadius: 8,
    padding: 12,
  };

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 16 }}
      keyboardShouldPersistTaps="handled">
      {(draft.photoUri !== null || onPickPhoto) && (
        <View style={{ gap: 4 }}>
          <ThemedText type="smallBold">{t('form.picture')}</ThemedText>
          {draft.photoUri !== null && (
            <Image
              source={{ uri: draft.photoUri }}
              contentFit="cover"
              style={{ width: '100%', height: 220, borderRadius: 12 }}
            />
          )}
          {onPickPhoto && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
              <Button
                title={draft.photoUri !== null ? t('form.changePhoto') : t('form.addPhoto')}
                onPress={onPickPhoto}
              />
              {draft.photoUri !== null && (
                <Button title={t('form.removePhoto')} onPress={() => onRemovePhoto?.()} />
              )}
            </View>
          )}
        </View>
      )}

      <View style={{ gap: 4 }}>
        <ThemedText type="smallBold">{t('form.species')}</ThemedText>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            style={[inputStyle, { flex: 1 }]}
            value={draft.speciesName}
            onChangeText={onSpeciesChange}
            placeholder={t('form.speciesPlaceholder')}
            placeholderTextColor={theme.textSecondary}
          />
          <Button
            title={t('form.ai')}
            onPress={onIdentify}
            disabled={draft.photoUri === null || ai.isIdentifying}
          />
        </View>
        {draft.taxonId !== null && (
          <ThemedText type="small">{t('form.taxonLinked', { id: draft.taxonId })}</ThemedText>
        )}
        {ai.isIdentifying && <ThemedText type="small">{t('form.aiIdentifying')}</ThemedText>}
        {ai.message !== null && (
          <ThemedText type="small">{t(`form.aiMessage.${ai.message}`)}</ThemedText>
        )}
        {ai.suggestions.map((suggestion) => (
          <Pressable
            key={`ai-${suggestion.taxonId}`}
            onPress={() => onSelectTaxon(suggestion)}
            style={{ ...inputStyle, paddingVertical: 8 }}>
            <ThemedText>{suggestion.scientificName}</ThemedText>
            <ThemedText type="small">
              {t('form.aiConfidence', { percent: Math.round(suggestion.score * 100) })}
            </ThemedText>
          </Pressable>
        ))}
        {taxa.isSearching && <ThemedText type="small">{t('form.taxonSearching')}</ThemedText>}
        {taxa.failed && <ThemedText type="small">{t('form.taxonOffline')}</ThemedText>}
        {taxa.suggestions.map((suggestion) => (
          <Pressable
            key={suggestion.taxonId}
            onPress={() => onSelectTaxon(suggestion)}
            style={{ ...inputStyle, paddingVertical: 8 }}>
            <ThemedText>{suggestion.scientificName}</ThemedText>
            {suggestion.vernacularName !== null && (
              <ThemedText type="small">{suggestion.vernacularName}</ThemedText>
            )}
          </Pressable>
        ))}
      </View>

      <View style={{ gap: 4 }}>
        <ThemedText type="smallBold">{t('form.count')}</ThemedText>
        <TextInput
          style={inputStyle}
          value={draft.count}
          onChangeText={(text) => onChange('count', text.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
        />
      </View>

      <View style={{ gap: 4 }}>
        <ThemedText type="smallBold">{t('form.date')}</ThemedText>
        <ThemedText>{draft.observedAt.toLocaleString(i18n.language)}</ThemedText>
        {canPickDateTime() && (
          <Button
            title={t('form.changeDate')}
            onPress={() => pickDateTime(draft.observedAt, (date) => onChange('observedAt', date))}
          />
        )}
      </View>

      <View style={{ gap: 4 }}>
        <ThemedText type="smallBold">{t('form.position')}</ThemedText>
        <ThemedText>
          {isLocating
            ? t('form.locating')
            : draft.position !== null
              ? formatPosition(draft.position)
              : locationDenied
                ? t('form.locationDenied')
                : t('form.noPosition')}
        </ThemedText>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          <Button title={t('form.locate')} onPress={onLocate} disabled={isLocating} />
          <Button title={t('form.map')} onPress={onOpenMap} />
        </View>
      </View>

      <View style={{ gap: 4 }}>
        <ThemedText type="smallBold">{t('form.notes')}</ThemedText>
        <TextInput
          style={[inputStyle, { minHeight: 90, textAlignVertical: 'top' }]}
          value={draft.notes}
          onChangeText={(text) => onChange('notes', text)}
          multiline
        />
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        <Button title={t('form.cancel')} onPress={onCancel} />
        <Button title={t('form.save')} onPress={onSave} disabled={!isValid} />
      </View>
      {onDiscard && <Button title={t('form.discard')} onPress={onDiscard} color="#d32f2f" />}
    </ScrollView>
  );
}
