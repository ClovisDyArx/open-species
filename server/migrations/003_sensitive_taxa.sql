CREATE TABLE sensitive_taxa (
    taxon_id text PRIMARY KEY CHECK (taxon_id ~ '^gbif:[0-9]{1,12}$')
);
