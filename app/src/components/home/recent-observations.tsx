import { useTranslation } from 'react-i18next';
import { Button, FlatList, View } from 'react-native';

import { ObservationCard } from '@/components/home/observation-card';
import { ThemedText } from '@/components/themes/themed-text';
import type { ObservationSummary } from '@/types/observation';

type RecentObservationsProps = {
  observations: ObservationSummary[];
  onSeeAll: () => void;
  onOpen: (id: string) => void;
};

export function RecentObservations({ observations, onSeeAll, onOpen }: RecentObservationsProps) {
  const { t } = useTranslation();

  return (
    <View style={{ gap: 8 }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: 16,
        }}>
        <ThemedText type="subtitle">{t('home.recentTitle')}</ThemedText>
        <Button title={t('home.seeAll')} onPress={onSeeAll} />
      </View>

      {observations.length === 0 ? (
        <ThemedText style={{ paddingHorizontal: 16 }}>{t('home.noObservations')}</ThemedText>
      ) : (
        <FlatList
          data={observations}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ObservationCard observation={item} onPress={() => onOpen(item.id)} />
          )}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        />
      )}
    </View>
  );
}
