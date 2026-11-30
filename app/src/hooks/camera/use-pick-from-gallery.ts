import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';

export type PickedPhoto = {
  uri: string;
  exif: Record<string, unknown> | null;
};

export type PickFromGallery = {
  isPicking: boolean;
  pickFromGallery: () => Promise<PickedPhoto | null>;
};

export function usePickFromGallery(): PickFromGallery {
  const pickingRef = useRef(false);
  const [isPicking, setIsPicking] = useState(false);

  async function pickFromGallery(): Promise<PickedPhoto | null> {
    if (pickingRef.current) return null;
    pickingRef.current = true;
    setIsPicking(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
        exif: true,
        allowsMultipleSelection: false,
      });
      if (result.canceled) return null;
      const asset = result.assets[0];
      return { uri: asset.uri, exif: asset.exif ?? null };
    } catch (error) {
      console.error('Échec de la sélection dans la galerie :', error);
      return null;
    } finally {
      pickingRef.current = false;
      setIsPicking(false);
    }
  }

  return { isPicking, pickFromGallery };
}
