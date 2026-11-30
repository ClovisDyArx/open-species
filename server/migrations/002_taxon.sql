ALTER TABLE observations ADD COLUMN taxon_id text;
CREATE INDEX observations_taxon_idx ON observations (taxon_id);
