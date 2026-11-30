import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { listObservations } from '@/repositories/observation-repository';
import type { ObservationSummary } from '@/types/observation';

export function useObservations(includeArchived: boolean): ObservationSummary[] {
  const [observations, setObservations] = useState<ObservationSummary[]>([]);

  useFocusEffect(
    useCallback(() => {
      setObservations(listObservations(includeArchived));
    }, [includeArchived]),
  );

  return observations;
}
