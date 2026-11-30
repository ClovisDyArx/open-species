import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Button } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/themes/themed-view';

type PhotoPreviewProps = {
  uri: string;
  onCancel: () => void;
  onUse: () => void;
};

export function PhotoPreview({ uri, onCancel, onUse }: PhotoPreviewProps) {
  const { t } = useTranslation();

  return (
    <ThemedView style={{ flex: 1 }}>
      <Image style={{ flex: 1 }} source={{ uri }} contentFit="contain" />
      <SafeAreaView
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          flexDirection: 'row',
          justifyContent: 'space-around',
        }}>
        <Button title={t('preview.cancel')} onPress={onCancel} />
        <Button title={t('preview.use')} onPress={onUse} />
      </SafeAreaView>
    </ThemedView>
  );
}
