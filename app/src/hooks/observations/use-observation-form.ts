import { useState } from 'react';

import { useCurrentPosition } from '@/hooks/location/use-current-position';
import type { ObservationDraft } from '@/types/observation';

export type ObservationForm = {
  draft: ObservationDraft;
  setField: <K extends keyof ObservationDraft>(field: K, value: ObservationDraft[K]) => void;
  isValid: boolean;
  isLocating: boolean;
  locationDenied: boolean;
  locate: () => Promise<void>;
};

export function useObservationForm(
  initial: Partial<ObservationDraft>,
  autoLocate: boolean,
): ObservationForm {
  const [draft, setDraft] = useState<ObservationDraft>({
    photoUri: null,
    speciesName: '',
    count: '1',
    observedAt: new Date(),
    position: null,
    notes: '',
    ...initial,
  });
  const located = useCurrentPosition(autoLocate);

  function setField<K extends keyof ObservationDraft>(field: K, value: ObservationDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  const position = located.position ?? draft.position;

  return {
    draft: { ...draft, position },
    setField,
    isValid: position !== null,
    isLocating: located.isLocating,
    locationDenied: located.denied,
    locate: located.locate,
  };
}
