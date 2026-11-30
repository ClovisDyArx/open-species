import { openDatabaseSync } from 'expo-sqlite';

import { MIGRATIONS } from '@/db/schema';

export const db = openDatabaseSync('open-species.db');

export function migrate(): void {
  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  if (current >= MIGRATIONS.length) return;

  db.withTransactionSync(() => {
    for (const sql of MIGRATIONS.slice(current)) {
      db.execSync(sql);
    }
    db.execSync(`PRAGMA user_version = ${MIGRATIONS.length}`);
  });
}
