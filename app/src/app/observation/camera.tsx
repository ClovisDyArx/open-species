import { useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button } from 'react-native';

import { CameraCapture } from '@/components/camera/camera-capture';
import { PhotoPreview } from '@/components/camera/photo-preview';
import { ThemedText } from '@/components/themes/themed-text';
import { ThemedView } from '@/components/themes/themed-view';
import { useCapturePhoto } from '@/hooks/camera/use-capture-photo';
import { usePickFromGallery } from '@/hooks/camera/use-pick-from-gallery';

export default function CameraScreen() {
  const { t } = useTranslation();
  const [permission, requestPermission] = useCameraPermissions();
  const {
    cameraRef,
    facing,
    photoUri,
    isCapturing,
    takePicture,
    selectPhoto,
    retake,
    toggleFacing,
  } = useCapturePhoto();
  const { isPicking, pickFromGallery } = usePickFromGallery();

  async function handlePickFromGallery() {
    const picked = await pickFromGallery();
    if (picked) {
      selectPhoto(picked.uri);
    }
  }

  function confirmPicture() {
    router.replace({ pathname: '/observation/new', params: { photoUri } });
  }

  if (permission === null) {
    return (
      <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ThemedText>{t('camera.loading')}</ThemedText>
      </ThemedView>
    );
  }

  if (!permission.granted) {
    return (
      <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ThemedText>{t('camera.permissionRequired')}</ThemedText>
        <Button title={t('camera.authorize')} onPress={requestPermission} />
      </ThemedView>
    );
  }

  if (photoUri !== null) {
    return <PhotoPreview uri={photoUri} onCancel={retake} onUse={confirmPicture} />;
  }

  return (
    <CameraCapture
      cameraRef={cameraRef}
      facing={facing}
      busy={isCapturing || isPicking}
      onTakePicture={takePicture}
      onToggleFacing={toggleFacing}
      onPickFromGallery={handlePickFromGallery}
    />
  );
}
