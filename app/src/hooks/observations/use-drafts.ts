import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { listDrafts } from '@/repositories/draft-repository';
import type { ObservationSummary } from '@/types/observation';

export function useDrafts(): ObservationSummary[] {
  const [drafts, setDrafts] = useState<ObservationSummary[]>([]);

  useFocusEffect(
    useCallback(() => {
      setDrafts(listDrafts());
    }, []),
  );

  return drafts;
}
