import type { CameraType, CameraView } from 'expo-camera';
import { useRef, useState } from 'react';
import type { RefObject } from 'react';

export type CapturePhoto = {
  cameraRef: RefObject<CameraView | null>;
  facing: CameraType;
  photoUri: string | null;
  isCapturing: boolean;
  takePicture: () => Promise<void>;
  selectPhoto: (uri: string) => void;
  retake: () => void;
  toggleFacing: () => void;
};

export function useCapturePhoto(): CapturePhoto {
  const cameraRef = useRef<CameraView>(null);
  const capturingRef = useRef(false);

  const [facing, setFacing] = useState<CameraType>('back');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  async function takePicture() {
    if (capturingRef.current) return;
    capturingRef.current = true;
    setIsCapturing(true);
    try {
      const photo = await cameraRef.current?.takePictureAsync({
        quality: 0.8,
        exif: true,
      });
      if (photo?.uri) {
        setPhotoUri(photo.uri);
      }
    } catch (error) {
      console.error('Échec de la capture :', error);
    } finally {
      capturingRef.current = false;
      setIsCapturing(false);
    }
  }

  function selectPhoto(uri: string) {
    setPhotoUri(uri);
  }

  function retake() {
    setPhotoUri(null);
  }

  function toggleFacing() {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  }

  return {
    cameraRef,
    facing,
    photoUri,
    isCapturing,
    takePicture,
    selectPhoto,
    retake,
    toggleFacing,
  };
}
