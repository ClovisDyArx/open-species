import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Position } from '@/types/observation';

export type CurrentPosition = {
  position: Position | null;
  isLocating: boolean;
  denied: boolean;
  locate: () => Promise<void>;
};

export function useCurrentPosition(autoLocate: boolean = true): CurrentPosition {
  const [position, setPosition] = useState<Position | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [denied, setDenied] = useState(false);
  const locatingRef = useRef(false);

  const locate = useCallback(async () => {
    if (locatingRef.current) return;
    locatingRef.current = true;
    setIsLocating(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      setDenied(!granted);
      if (!granted) return;
      const result = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setPosition({
        latitude: result.coords.latitude,
        longitude: result.coords.longitude,
        accuracyMeters: result.coords.accuracy,
      });
    } catch (error) {
      console.warn('[location] failed', error);
    } finally {
      locatingRef.current = false;
      setIsLocating(false);
    }
  }, []);

  useEffect(() => {
    if (autoLocate) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void locate();
    }
  }, [autoLocate, locate]);

  return { position, isLocating, denied, locate };
}
