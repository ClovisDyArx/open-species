import { useEffect, useRef } from 'react';

import { saveDraft } from '@/repositories/draft-repository';
import { isStoredPhoto, persistPhoto } from '@/services/photo-storage';
import type { ObservationDraft } from '@/types/observation';

const AUTOSAVE_DELAY_MS = 800;

export function hasContent(draft: ObservationDraft): boolean {
  return (
    draft.photoUri !== null ||
    draft.speciesName.trim() !== '' ||
    draft.notes.trim() !== '' ||
    draft.count !== '1'
  );
}

export type DraftAutosave = {
  stop: () => void;
};

export function useDraftAutosave(
  draftId: string,
  draft: ObservationDraft,
  onPhotoStored: (uri: string) => void,
): DraftAutosave {
  const stoppedRef = useRef(false);

  useEffect(() => {
    if (!hasContent(draft)) return;
    const timer = setTimeout(async () => {
      try {
        let photoUri = draft.photoUri;
        if (photoUri !== null && !isStoredPhoto(photoUri)) {
          photoUri = await persistPhoto(photoUri);
          if (stoppedRef.current) return;
          onPhotoStored(photoUri);
        }
        if (!stoppedRef.current) {
          saveDraft(draftId, { ...draft, photoUri });
        }
      } catch (error) {
        console.warn('[draft] autosave failed', error);
      }
    }, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, draftId, onPhotoStored]);

  return {
    stop: () => {
      stoppedRef.current = true;
    },
  };
}
