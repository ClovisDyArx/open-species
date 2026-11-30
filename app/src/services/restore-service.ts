import type { ObservationStatus } from '@/types/observation';

export type RemoteObservation = {
  id: string;
  species_name: string | null;
  taxon_id: string | null;
  count: number;
  observed_at: string;
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  notes: string;
  recorded_by: string | null;
  status: ObservationStatus;
  photo_url: string | null;
};

export type RestoredObservation = {
  id: string;
  speciesName: string | null;
  taxonId: string | null;
  count: number;
  observedAt: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  notes: string;
  recordedBy: string | null;
  status: ObservationStatus;
  photoUri: string | null;
};

export type RestoreStore = {
  isKnown: (id: string) => boolean;
  insert: (observation: RestoredObservation) => void;
};

export type RestoreDependencies = {
  serverUrl: string;
  contributorId: string;
  store: RestoreStore;
  fetchFn: typeof fetch;
  downloadPhoto: (url: string) => Promise<string | null>;
  pageSize?: number;
};

export type RestoreResult = { restored: number; skipped: number; failed: number };

function isRemoteObservation(value: unknown): value is RemoteObservation {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.observed_at === 'string' &&
    typeof item.latitude === 'number' &&
    typeof item.longitude === 'number' &&
    typeof item.count === 'number'
  );
}

export async function runRestore(deps: RestoreDependencies): Promise<RestoreResult> {
  const { serverUrl, contributorId, store, fetchFn, downloadPhoto, pageSize = 100 } = deps;
  const result: RestoreResult = { restored: 0, skipped: 0, failed: 0 };
  let offset = 0;

  while (true) {
    const response = await fetchFn(
      `${serverUrl}/me/observations?limit=${pageSize}&offset=${offset}`,
      {
        headers: { 'X-Contributor-Id': contributorId },
      },
    );
    if (!response.ok) throw new Error(`Restore failed with status ${response.status}`);
    const body: unknown = await response.json();
    if (!Array.isArray(body)) throw new Error('Unexpected restore response');

    for (const item of body) {
      if (!isRemoteObservation(item)) {
        result.failed += 1;
        continue;
      }
      if (store.isKnown(item.id)) {
        result.skipped += 1;
        continue;
      }
      try {
        const photoUri =
          item.photo_url !== null && item.status !== 'archived'
            ? await downloadPhoto(`${serverUrl}${item.photo_url}`)
            : null;
        store.insert({
          id: item.id,
          speciesName: item.species_name,
          taxonId: item.taxon_id,
          count: item.count,
          observedAt: item.observed_at,
          latitude: item.latitude,
          longitude: item.longitude,
          accuracyMeters: item.accuracy_m,
          notes: item.notes ?? '',
          recordedBy: item.recorded_by,
          status: item.status === 'archived' ? 'archived' : 'saved',
          photoUri,
        });
        result.restored += 1;
      } catch {
        result.failed += 1;
      }
    }

    if (body.length < pageSize) return result;
    offset += pageSize;
  }
}
