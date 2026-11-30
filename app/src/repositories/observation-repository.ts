import { randomUUID } from 'expo-crypto';

import { db } from '@/db/database';
import type {
  ObservationDetail,
  ObservationDraft,
  ObservationStatus,
  ObservationSummary,
} from '@/types/observation';

type SummaryRow = {
  id: string;
  photo_uri: string | null;
  species_name: string | null;
  observed_at: string;
};

type DetailRow = SummaryRow & {
  taxon_id: string | null;
  count: number;
  latitude: number;
  longitude: number;
  accuracy_gps: number | null;
  notes: string;
  status: ObservationStatus;
  recorded_by: string | null;
};

const SUMMARY_COLUMNS = 'id, photo_uri, species_name, observed_at';

function rowToSummary(row: SummaryRow): ObservationSummary {
  return {
    id: row.id,
    photoUri: row.photo_uri,
    speciesName: row.species_name,
    observedAt: row.observed_at,
  };
}

function rowToDetail(row: DetailRow): ObservationDetail {
  return {
    ...rowToSummary(row),
    taxonId: row.taxon_id,
    count: row.count,
    position: {
      latitude: row.latitude,
      longitude: row.longitude,
      accuracyMeters: row.accuracy_gps,
    },
    notes: row.notes,
    status: row.status,
    recordedBy: row.recorded_by,
  };
}

function parseCount(text: string): number {
  return Math.max(1, parseInt(text, 10) || 1);
}

export function insertObservation(
  draft: ObservationDraft,
  photoUri: string | null,
  recordedBy: string | null,
): string {
  if (draft.position === null) {
    throw new Error('An observation needs a position');
  }
  const id = randomUUID();
  db.runSync(
    `INSERT INTO observations
      (id, photo_uri, species_name, taxon_id, count, observed_at, recorded_by,
       latitude, longitude, accuracy_gps, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      photoUri,
      draft.speciesName.trim() || null,
      draft.taxonId,
      parseCount(draft.count),
      draft.observedAt.toISOString(),
      recordedBy,
      draft.position.latitude,
      draft.position.longitude,
      draft.position.accuracyMeters,
      draft.notes,
      new Date().toISOString(),
    ],
  );
  return id;
}

export function updateObservation(id: string, draft: ObservationDraft): void {
  if (draft.position === null) {
    throw new Error('An observation needs a position');
  }
  db.runSync(
    `UPDATE observations
     SET species_name = ?, taxon_id = ?, count = ?, observed_at = ?,
         latitude = ?, longitude = ?, accuracy_gps = ?, notes = ?,
         sync_state = CASE WHEN sync_state = 'synced' THEN 'pending' ELSE sync_state END
     WHERE id = ?`,
    [
      draft.speciesName.trim() || null,
      draft.taxonId,
      parseCount(draft.count),
      draft.observedAt.toISOString(),
      draft.position.latitude,
      draft.position.longitude,
      draft.position.accuracyMeters,
      draft.notes,
      id,
    ],
  );
}

export function listRecentObservations(limit: number): ObservationSummary[] {
  return db
    .getAllSync<SummaryRow>(
      `SELECT ${SUMMARY_COLUMNS} FROM observations
       WHERE status != 'archived' ORDER BY observed_at DESC LIMIT ?`,
      [limit],
    )
    .map(rowToSummary);
}

export function listObservations(includeArchived: boolean): ObservationSummary[] {
  const where = includeArchived ? '' : "WHERE status != 'archived'";
  return db
    .getAllSync<SummaryRow>(
      `SELECT ${SUMMARY_COLUMNS} FROM observations ${where} ORDER BY observed_at DESC`,
    )
    .map(rowToSummary);
}

export function listObservationDetails(): ObservationDetail[] {
  return db
    .getAllSync<DetailRow>(
      "SELECT * FROM observations WHERE status != 'archived' ORDER BY observed_at ASC",
    )
    .map(rowToDetail);
}

export function signPastObservations(name: string): void {
  db.runSync('UPDATE observations SET recorded_by = ? WHERE recorded_by IS NULL', [name]);
}

export function deleteAllObservations(): string[] {
  let photos: string[] = [];
  db.withTransactionSync(() => {
    photos = db
      .getAllSync<{ photo_uri: string }>(
        'SELECT photo_uri FROM observations WHERE photo_uri IS NOT NULL',
      )
      .map((row) => row.photo_uri);
    db.runSync('INSERT OR IGNORE INTO pending_deletions (id) SELECT id FROM observations');
    db.runSync('DELETE FROM observations');
  });
  return photos;
}

export function getObservation(id: string): ObservationDetail | null {
  const row = db.getFirstSync<DetailRow>('SELECT * FROM observations WHERE id = ?', [id]);
  return row ? rowToDetail(row) : null;
}

export function setObservationStatus(id: string, status: ObservationStatus): void {
  db.runSync(
    `UPDATE observations
     SET status = ?,
         sync_state = CASE WHEN sync_state = 'synced' THEN 'pending' ELSE sync_state END
     WHERE id = ?`,
    [status, id],
  );
}

export function deleteObservation(id: string): void {
  db.withTransactionSync(() => {
    db.runSync('INSERT OR IGNORE INTO pending_deletions (id) VALUES (?)', [id]);
    db.runSync('DELETE FROM observations WHERE id = ?', [id]);
  });
}

export function listUnsyncedObservations(): ObservationDetail[] {
  return db
    .getAllSync<DetailRow>(
      "SELECT * FROM observations WHERE sync_state != 'synced' AND status != 'draft' ORDER BY created_at ASC",
    )
    .map(rowToDetail);
}

export function markObservationSynced(id: string): void {
  db.runSync("UPDATE observations SET sync_state = 'synced' WHERE id = ?", [id]);
}

export function listPendingDeletions(): string[] {
  return db.getAllSync<{ id: string }>('SELECT id FROM pending_deletions').map((row) => row.id);
}

export function clearPendingDeletion(id: string): void {
  db.runSync('DELETE FROM pending_deletions WHERE id = ?', [id]);
}

export function hasObservationOrTombstone(id: string): boolean {
  const row = db.getFirstSync<{ found: number }>(
    `SELECT 1 AS found FROM observations WHERE id = ?
     UNION SELECT 1 FROM pending_deletions WHERE id = ?`,
    [id, id],
  );
  return row !== null;
}

export function insertRestoredObservation(observation: {
  id: string;
  photoUri: string | null;
  speciesName: string | null;
  taxonId: string | null;
  count: number;
  observedAt: string;
  recordedBy: string | null;
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  notes: string;
  status: ObservationStatus;
}): void {
  db.runSync(
    `INSERT INTO observations
      (id, photo_uri, species_name, taxon_id, count, observed_at, recorded_by,
       latitude, longitude, accuracy_gps, notes, status, sync_state, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', ?)`,
    [
      observation.id,
      observation.photoUri,
      observation.speciesName,
      observation.taxonId,
      observation.count,
      observation.observedAt,
      observation.recordedBy,
      observation.latitude,
      observation.longitude,
      observation.accuracyMeters,
      observation.notes,
      observation.status,
      new Date().toISOString(),
    ],
  );
}
