import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { listRecentObservations } from '@/repositories/observation-repository';
import type { ObservationSummary } from '@/types/observation';

export function useRecentObservations(limit: number): ObservationSummary[] {
  const [observations, setObservations] = useState<ObservationSummary[]>([]);

  useFocusEffect(
    useCallback(() => {
      setObservations(listRecentObservations(limit));
    }, [limit]),
  );

  return observations;
}
