import type { ObservationDetail } from '@/types/observation';

export type SyncStore = {
  listUnsynced: () => ObservationDetail[];
  markSynced: (id: string) => void;
  listDeletions: () => string[];
  clearDeletion: (id: string) => void;
};

export type SyncDependencies = {
  serverUrl: string;
  contributorId: string;
  store: SyncStore;
  fetchFn: typeof fetch;
  buildPhotoBody: (photoUri: string) => Promise<BodyInit>;
  timeoutMs?: number;
};

export type SyncResult = {
  uploaded: number;
  deleted: number;
  failed: number;
};

export function normalizeServerUrl(value: string): string | null {
  const trimmed = value.trim().replace(/\/+$/, '');
  return /^https?:\/\/[^\s/]+/.test(trimmed) ? trimmed : null;
}

function toPayload(observation: ObservationDetail) {
  return {
    species_name: observation.speciesName,
    taxon_id: observation.taxonId,
    count: observation.count,
    observed_at: observation.observedAt,
    latitude: observation.position.latitude,
    longitude: observation.position.longitude,
    accuracy_m: observation.position.accuracyMeters,
    notes: observation.notes,
    recorded_by: observation.recordedBy,
    status: observation.status === 'archived' ? 'archived' : 'saved',
  };
}

export async function runSync(deps: SyncDependencies): Promise<SyncResult> {
  const { serverUrl, contributorId, store, fetchFn, buildPhotoBody, timeoutMs = 15000 } = deps;
  const result: SyncResult = { uploaded: 0, deleted: 0, failed: 0 };

  async function request(path: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetchFn(`${serverUrl}${path}`, {
        ...init,
        headers: { ...init.headers, 'X-Contributor-Id': contributorId },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  for (const id of store.listDeletions()) {
    try {
      const response = await request(`/observations/${id}`, { method: 'DELETE' });
      if (response.ok || response.status === 404) {
        store.clearDeletion(id);
        result.deleted += 1;
      } else {
        result.failed += 1;
      }
    } catch {
      result.failed += 1;
    }
  }

  for (const observation of store.listUnsynced()) {
    try {
      const put = await request(`/observations/${observation.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toPayload(observation)),
      });
      if (!put.ok) {
        result.failed += 1;
        continue;
      }
      if (observation.photoUri !== null && observation.status !== 'archived') {
        const photo = await request(`/observations/${observation.id}/photo`, {
          method: 'PUT',
          body: await buildPhotoBody(observation.photoUri),
        });
        if (!photo.ok) {
          result.failed += 1;
          continue;
        }
      }
      store.markSynced(observation.id);
      result.uploaded += 1;
    } catch {
      result.failed += 1;
    }
  }

  return result;
}
