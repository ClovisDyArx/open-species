# open-species server

FastAPI + PostGIS. Local development only for now.

```bash
docker compose up -d --build        # API on http://localhost:8000 (docs at /docs)
docker compose run --rm api pytest  # tests, against the compose database
uv run ruff check . && uv run ruff format .
```

Authentication: none. The app sends a random UUID in `X-Contributor-Id`; only its SHA-256 is stored
and it acts as the ownership token for writes and deletes. It is never returned by the API.

Sensitive species: taxon ids listed in the `sensitive_taxa` table (for example
`INSERT INTO sensitive_taxa VALUES ('gbif:123')`) have their coordinates rounded to 0.1 degree in the
public list, single-observation view and exports. The contributor still sees exact values through
`GET /me/observations`.
