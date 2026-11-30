import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NewObservationActions } from '@/components/home/new-observation-actions';
import { RecentObservations } from '@/components/home/recent-observations';
import { ThemedText } from '@/components/themes/themed-text';
import { ThemedView } from '@/components/themes/themed-view';
import { useRecentObservations } from '@/hooks/observations/use-recent-observations';

export default function HomeScreen() {
  const observations = useRecentObservations(5);

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, gap: 24, paddingVertical: 24 }}>
        <ThemedText type="title" style={{ textAlign: 'center' }}>
          open-species
        </ThemedText>

        <NewObservationActions
          onTakePicture={() => router.push('/observation/camera')}
          onManualEntry={() => router.push('/observation/new')}
        />

        <RecentObservations
          observations={observations}
          onSeeAll={() => router.push('/observations')}
          onOpen={(id) => router.push({ pathname: '/observation/[id]', params: { id } })}
        />
      </SafeAreaView>
    </ThemedView>
  );
}
