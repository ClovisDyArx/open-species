import {
  clearPendingDeletion,
  listPendingDeletions,
  listUnsyncedObservations,
  markObservationSynced,
} from '@/repositories/observation-repository';
import { getOrCreateContributorId, getSetting } from '@/repositories/settings-repository';
import { normalizeServerUrl, runSync, type SyncResult } from '@/services/sync-service';

export type SyncOutcome = SyncResult | 'disabled' | 'no-server';

async function buildPhotoBody(photoUri: string): Promise<BodyInit> {
  const form = new FormData();
  form.append('file', { uri: photoUri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob);
  return form;
}

export async function syncNow(): Promise<SyncOutcome> {
  if (getSetting('allow_export') !== '1') return 'disabled';
  const serverUrl = normalizeServerUrl(getSetting('server_url') ?? '');
  if (serverUrl === null) return 'no-server';

  return runSync({
    serverUrl,
    contributorId: getOrCreateContributorId(),
    fetchFn: fetch,
    buildPhotoBody,
    store: {
      listUnsynced: listUnsyncedObservations,
      markSynced: markObservationSynced,
      listDeletions: listPendingDeletions,
      clearDeletion: clearPendingDeletion,
    },
  });
}
