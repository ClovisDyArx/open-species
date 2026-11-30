import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themes/themed-text';
import type { ObservationSummary } from '@/types/observation';

type ObservationRowProps = {
  observation: ObservationSummary;
  onPress: () => void;
};

export function ObservationRow({ observation, onPress }: ObservationRowProps) {
  const { t, i18n } = useTranslation();
  const date = new Date(observation.observedAt).toLocaleString(i18n.language);

  return (
    <Pressable onPress={onPress} style={{ gap: 6, paddingHorizontal: 16 }}>
      <ThemedText type="subtitle" numberOfLines={1}>
        {observation.speciesName ?? t('home.unknownSpecies')}
      </ThemedText>
      {observation.photoUri !== null ? (
        <Image
          source={{ uri: observation.photoUri }}
          contentFit="cover"
          style={{ width: '100%', height: 200, borderRadius: 16 }}
        />
      ) : (
        <View
          style={{
            width: '100%',
            height: 200,
            borderRadius: 16,
            backgroundColor: '#8884',
          }}
        />
      )}
      <ThemedText type="small">{date}</ThemedText>
    </Pressable>
  );
}
