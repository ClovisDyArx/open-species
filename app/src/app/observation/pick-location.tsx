import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LocationPickerMap } from '@/components/map/location-picker-map';
import { ThemedText } from '@/components/themes/themed-text';
import { ThemedView } from '@/components/themes/themed-view';
import { setPickedPosition } from '@/hooks/location/picked-position';

type Picked = { latitude: number; longitude: number };

const SWEDEN_CENTER = { latitude: 62, longitude: 15 };

export default function PickLocationScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ latitude?: string; longitude?: string }>();
  const initialLatitude = Number(params.latitude);
  const initialLongitude = Number(params.longitude);
  const hasInitial =
    params.latitude !== undefined &&
    params.longitude !== undefined &&
    Number.isFinite(initialLatitude) &&
    Number.isFinite(initialLongitude);

  const [start] = useState(() =>
    hasInitial
      ? { latitude: initialLatitude, longitude: initialLongitude, zoom: 15, hasMarker: true }
      : { ...SWEDEN_CENTER, zoom: 4, hasMarker: false },
  );
  const [picked, setPicked] = useState<Picked | null>(
    hasInitial ? { latitude: initialLatitude, longitude: initialLongitude } : null,
  );

  function confirm() {
    if (picked === null) return;
    setPickedPosition({ ...picked, accuracyMeters: null });
    router.back();
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <LocationPickerMap start={start} onPick={setPicked} />
      <SafeAreaView edges={['bottom']} style={{ padding: 12, gap: 8 }}>
        <ThemedText type="small">
          {picked === null
            ? t('map.hint')
            : `${picked.latitude.toFixed(5)}, ${picked.longitude.toFixed(5)}`}
        </ThemedText>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          <Button title={t('form.cancel')} onPress={() => router.back()} />
          <Button title={t('map.confirm')} onPress={confirm} disabled={picked === null} />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}
