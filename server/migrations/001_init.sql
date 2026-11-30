CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE observations (
    id uuid PRIMARY KEY,
    contributor_hash text NOT NULL,
    species_name text,
    count integer NOT NULL CHECK (count >= 1),
    observed_at timestamptz NOT NULL,
    geom geography(Point, 4326) NOT NULL,
    accuracy_m real CHECK (accuracy_m >= 0),
    notes text NOT NULL DEFAULT '',
    recorded_by text,
    status text NOT NULL CHECK (status IN ('saved', 'archived')),
    photo_path text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX observations_geom_idx ON observations USING GIST (geom);
CREATE INDEX observations_observed_at_idx ON observations (observed_at DESC);
CREATE INDEX observations_contributor_idx ON observations (contributor_hash);
