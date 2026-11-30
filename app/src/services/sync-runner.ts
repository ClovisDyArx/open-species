import {
  clearPendingDeletion,
  hasObservationOrTombstone,
  insertRestoredObservation,
  listPendingDeletions,
  listUnsyncedObservations,
  markObservationSynced,
} from '@/repositories/observation-repository';
import { getOrCreateContributorId, getSetting } from '@/repositories/settings-repository';
import { downloadPhoto } from '@/services/photo-storage';
import { runRestore, type RestoreResult } from '@/services/restore-service';
import { normalizeServerUrl, runSync, type SyncResult } from '@/services/sync-service';

export type RestoreOutcome = RestoreResult | 'disabled' | 'no-server';

export type SyncOutcome = SyncResult | 'disabled' | 'no-server';

async function buildPhotoBody(photoUri: string): Promise<BodyInit> {
  const form = new FormData();
  form.append('file', { uri: photoUri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob);
  return form;
}

async function performSync(): Promise<SyncOutcome> {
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

let running: Promise<SyncOutcome> | null = null;

export function syncNow(): Promise<SyncOutcome> {
  if (running === null) {
    running = performSync().finally(() => {
      running = null;
    });
  }
  return running;
}

export function requestSync(): void {
  void syncNow().catch((error) => console.warn('[sync] failed', error));
}

export async function restoreFromServer(): Promise<RestoreOutcome> {
  if (getSetting('allow_export') !== '1') return 'disabled';
  const serverUrl = normalizeServerUrl(getSetting('server_url') ?? '');
  if (serverUrl === null) return 'no-server';

  return runRestore({
    serverUrl,
    contributorId: getOrCreateContributorId(),
    fetchFn: fetch,
    downloadPhoto,
    store: { isKnown: hasObservationOrTombstone, insert: insertRestoredObservation },
  });
}
