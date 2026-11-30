import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themes/themed-text';
import type { ObservationSummary } from '@/types/observation';

export const CARD_WIDTH = 140;

type ObservationCardProps = {
  observation: ObservationSummary;
  onPress: () => void;
};

export function ObservationCard({ observation, onPress }: ObservationCardProps) {
  const { t, i18n } = useTranslation();
  const date = new Date(observation.observedAt).toLocaleDateString(i18n.language);

  return (
    <Pressable onPress={onPress} style={{ width: CARD_WIDTH, gap: 4 }}>
      {observation.photoUri !== null ? (
        <Image
          source={{ uri: observation.photoUri }}
          contentFit="cover"
          style={{ width: CARD_WIDTH, height: CARD_WIDTH, borderRadius: 12 }}
        />
      ) : (
        <View
          style={{
            width: CARD_WIDTH,
            height: CARD_WIDTH,
            borderRadius: 12,
            backgroundColor: '#8884',
          }}
        />
      )}
      <ThemedText numberOfLines={1}>
        {observation.speciesName ?? t('home.unknownSpecies')}
      </ThemedText>
      <ThemedText type="small">{date}</ThemedText>
    </Pressable>
  );
}
