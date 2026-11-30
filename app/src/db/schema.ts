export const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS observations
  (
    id TEXT PRIMARY KEY not null,
    photo_uri TEXT,
    species_name TEXT,
    count INTEGER not null default 1,
    observed_at TEXT not null,
    recorded_by TEXT,
    latitude REAL not null,
    longitude REAL not null,
    accuracy_gps REAL,
    notes TEXT default '',
    status TEXT default 'saved' not null,
    sync_state TEXT default 'local' not null,
    created_at TEXT,
    CONSTRAINT status_constraint CHECK (status IN ('draft', 'saved', 'archived')),
    CONSTRAINT sync_state_constraint CHECK (sync_state IN ('local', 'pending', 'synced'))
  );

  CREATE INDEX idx_observations_observed_at ON observations(observed_at);
  `,
  `
  CREATE TABLE settings
  (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,
  `
  CREATE TABLE pending_deletions
  (
    id TEXT PRIMARY KEY NOT NULL
  );
  `,
  `
  ALTER TABLE observations ADD COLUMN taxon_id TEXT;
  `,
  `
  CREATE TABLE drafts
  (
    id TEXT PRIMARY KEY NOT NULL,
    payload TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  `,
];
