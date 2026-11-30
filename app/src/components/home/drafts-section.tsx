import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { ObservationCard } from '@/components/home/observation-card';
import { ThemedText } from '@/components/themes/themed-text';
import type { ObservationSummary } from '@/types/observation';

type DraftsSectionProps = {
  drafts: ObservationSummary[];
  onOpen: (id: string) => void;
};

export function DraftsSection({ drafts, onOpen }: DraftsSectionProps) {
  const { t } = useTranslation();

  if (drafts.length === 0) return null;

  return (
    <View style={{ gap: 8 }}>
      <ThemedText type="subtitle" style={{ paddingHorizontal: 16 }}>
        {t('home.draftsTitle')}
      </ThemedText>
      <FlatList
        data={drafts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ObservationCard observation={item} onPress={() => onOpen(item.id)} />
        )}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
      />
    </View>
  );
}
