import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DraftsSection } from '@/components/home/drafts-section';
import { NewObservationActions } from '@/components/home/new-observation-actions';
import { RecentObservations } from '@/components/home/recent-observations';
import { ThemedText } from '@/components/themes/themed-text';
import { ThemedView } from '@/components/themes/themed-view';
import { useDrafts } from '@/hooks/observations/use-drafts';
import { useRecentObservations } from '@/hooks/observations/use-recent-observations';

export default function HomeScreen() {
  const observations = useRecentObservations(5);
  const drafts = useDrafts();

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ gap: 24, paddingVertical: 24 }}>
          <ThemedText type="title" style={{ textAlign: 'center' }}>
            open-species
          </ThemedText>

          <NewObservationActions
            onTakePicture={() => router.push('/observation/camera')}
            onManualEntry={() => router.push('/observation/new')}
          />

          <DraftsSection
            drafts={drafts}
            onOpen={(draftId) => router.push({ pathname: '/observation/new', params: { draftId } })}
          />

          <RecentObservations
            observations={observations}
            onSeeAll={() => router.push('/observations')}
            onOpen={(id) => router.push({ pathname: '/observation/[id]', params: { id } })}
          />
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}
