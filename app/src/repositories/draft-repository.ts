import { db } from '@/db/database';
import type { ObservationDraft, ObservationSummary } from '@/types/observation';

type StoredDraft = Omit<ObservationDraft, 'observedAt'> & { observedAt: string };

type DraftRow = { id: string; payload: string; updated_at: string };

function parse(row: DraftRow): ObservationDraft | null {
  try {
    const stored = JSON.parse(row.payload) as StoredDraft;
    return { ...stored, observedAt: new Date(stored.observedAt) };
  } catch {
    return null;
  }
}

export function saveDraft(id: string, draft: ObservationDraft): void {
  const stored: StoredDraft = { ...draft, observedAt: draft.observedAt.toISOString() };
  db.runSync(
    `INSERT INTO drafts (id, payload, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    [id, JSON.stringify(stored), new Date().toISOString()],
  );
}

export function getDraft(id: string): ObservationDraft | null {
  const row = db.getFirstSync<DraftRow>('SELECT * FROM drafts WHERE id = ?', [id]);
  return row ? parse(row) : null;
}

export function listDrafts(): ObservationSummary[] {
  return db.getAllSync<DraftRow>('SELECT * FROM drafts ORDER BY updated_at DESC').flatMap((row) => {
    const draft = parse(row);
    if (draft === null) return [];
    return [
      {
        id: row.id,
        photoUri: draft.photoUri,
        speciesName: draft.speciesName.trim() || null,
        observedAt: row.updated_at,
      },
    ];
  });
}

export function deleteDraft(id: string): void {
  db.runSync('DELETE FROM drafts WHERE id = ?', [id]);
}
