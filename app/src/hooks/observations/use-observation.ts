import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { getObservation } from '@/repositories/observation-repository';
import type { ObservationDetail } from '@/types/observation';

export type ObservationQuery = {
  observation: ObservationDetail | null;
  isLoaded: boolean;
  reload: () => void;
};

export function useObservation(id: string): ObservationQuery {
  const [observation, setObservation] = useState<ObservationDetail | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const reload = useCallback(() => {
    setObservation(getObservation(id));
    setIsLoaded(true);
  }, [id]);

  useFocusEffect(reload);

  return { observation, isLoaded, reload };
}
