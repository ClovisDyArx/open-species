import { randomUUID } from 'expo-crypto';

import { db } from '@/db/database';

export function getSetting(key: string): string | null {
  const row = db.getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  db.runSync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value],
  );
}

export function getOrCreateContributorId(): string {
  const existing = getSetting('contributor_id');
  if (existing !== null) return existing;
  const created = randomUUID();
  setSetting('contributor_id', created);
  return created;
}
