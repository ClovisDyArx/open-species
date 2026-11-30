import { CameraView } from 'expo-camera';
import type { CameraType } from 'expo-camera';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type CameraCaptureProps = {
  cameraRef: RefObject<CameraView | null>;
  facing: CameraType;
  busy: boolean;
  onTakePicture: () => void;
  onToggleFacing: () => void;
  onPickFromGallery: () => void;
};

export function CameraCapture({
  cameraRef,
  facing,
  busy,
  onTakePicture,
  onToggleFacing,
  onPickFromGallery,
}: CameraCaptureProps) {
  const { t } = useTranslation();

  return (
    <View style={{ flex: 1 }}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing={facing} />
      <SafeAreaView
        style={[
          StyleSheet.absoluteFill,
          {
            flexDirection: 'row',
            justifyContent: 'space-around',
            alignItems: 'flex-end',
          },
        ]}>
        <Button title={t('camera.gallery')} onPress={onPickFromGallery} disabled={busy} />
        <Button title={t('camera.takePicture')} onPress={onTakePicture} disabled={busy} />
        <Button title={t('camera.flip')} onPress={onToggleFacing} disabled={busy} />
      </SafeAreaView>
    </View>
  );
}
