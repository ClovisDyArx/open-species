import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { useCurrentPosition } from '@/hooks/location/use-current-position';
import { takePickedPosition } from '@/hooks/location/picked-position';
import { useAiIdentification, type AiIdentification } from '@/hooks/taxa/use-ai-identification';
import { useTaxonSearch, type TaxonSearch } from '@/hooks/taxa/use-taxon-search';
import type { ObservationDraft, Position, TaxonSuggestion } from '@/types/observation';

export type ObservationForm = {
  draft: ObservationDraft;
  setField: <K extends keyof ObservationDraft>(field: K, value: ObservationDraft[K]) => void;
  setPhotoUri: (uri: string | null) => void;
  setPosition: (position: Position) => void;
  setSpeciesText: (text: string) => void;
  selectTaxon: (suggestion: TaxonSuggestion) => void;
  taxa: TaxonSearch;
  ai: AiIdentification;
  identify: () => void;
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
    taxonId: null,
    count: '1',
    observedAt: new Date(),
    position: null,
    notes: '',
    ...initial,
  });
  const [pickedPosition, setPickedPositionState] = useState<Position | null>(null);
  const located = useCurrentPosition(autoLocate);
  const taxa = useTaxonSearch(draft.speciesName, draft.taxonId === null);
  const ai = useAiIdentification();

  useFocusEffect(
    useCallback(() => {
      const picked = takePickedPosition();
      if (picked !== null) {
        setPickedPositionState(picked);
      }
    }, []),
  );

  function setField<K extends keyof ObservationDraft>(field: K, value: ObservationDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  const setPhotoUri = useCallback((uri: string | null) => {
    setDraft((current) => ({ ...current, photoUri: uri }));
  }, []);

  function setSpeciesText(text: string) {
    setDraft((current) => ({ ...current, speciesName: text, taxonId: null }));
  }

  function selectTaxon(suggestion: TaxonSuggestion) {
    setDraft((current) => ({
      ...current,
      speciesName: suggestion.scientificName,
      taxonId: suggestion.taxonId,
    }));
    ai.clear();
  }

  function identify() {
    if (draft.photoUri !== null) {
      void ai.identify(draft.photoUri);
    }
  }

  async function locate() {
    setPickedPositionState(null);
    await located.locate();
  }

  const position = pickedPosition ?? located.position ?? draft.position;
  const effectiveDraft = useMemo(() => ({ ...draft, position }), [draft, position]);

  return {
    draft: effectiveDraft,
    setField,
    setPhotoUri,
    setPosition: setPickedPositionState,
    setSpeciesText,
    selectTaxon,
    taxa,
    ai,
    identify,
    isValid: position !== null,
    isLocating: located.isLocating,
    locationDenied: located.denied,
    locate,
  };
}
