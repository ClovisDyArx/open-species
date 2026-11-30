from collections.abc import Iterator
from datetime import datetime
from uuid import UUID

from psycopg import Connection

from app.schemas import ObservationIn, ObservationOut

SELECT_COLUMNS = """
    id, species_name, taxon_id, count, observed_at,
    ST_Y(geom::geometry) AS latitude, ST_X(geom::geometry) AS longitude,
    accuracy_m, notes, recorded_by, status,
    CASE WHEN photo_path IS NULL THEN NULL ELSE '/observations/' || id || '/photo' END AS photo_url,
    created_at, updated_at
"""


GENERALIZED_DECIMALS = 1
GENERALIZED_ACCURACY_M = 15000.0


def sensitive_taxon_ids(conn: Connection) -> set[str]:
    return {row["taxon_id"] for row in conn.execute("SELECT taxon_id FROM sensitive_taxa")}


def generalize(observation: ObservationOut, sensitive: set[str]) -> ObservationOut:
    if observation.taxon_id is None or observation.taxon_id not in sensitive:
        return observation
    return observation.model_copy(
        update={
            "latitude": round(observation.latitude, GENERALIZED_DECIMALS),
            "longitude": round(observation.longitude, GENERALIZED_DECIMALS),
            "accuracy_m": GENERALIZED_ACCURACY_M,
        }
    )


def upsert(
    conn: Connection, observation_id: UUID, owner: str, data: ObservationIn
) -> ObservationOut | None:
    row = conn.execute(
        f"""
        INSERT INTO observations
            (id, contributor_hash, species_name, taxon_id, count, observed_at, geom,
             accuracy_m, notes, recorded_by, status)
        VALUES (%(id)s, %(owner)s, %(species_name)s, %(taxon_id)s, %(count)s, %(observed_at)s,
                ST_SetSRID(ST_MakePoint(%(longitude)s, %(latitude)s), 4326)::geography,
                %(accuracy_m)s, %(notes)s, %(recorded_by)s, %(status)s)
        ON CONFLICT (id) DO UPDATE SET
            species_name = EXCLUDED.species_name,
            taxon_id = EXCLUDED.taxon_id,
            count = EXCLUDED.count,
            observed_at = EXCLUDED.observed_at,
            geom = EXCLUDED.geom,
            accuracy_m = EXCLUDED.accuracy_m,
            notes = EXCLUDED.notes,
            recorded_by = EXCLUDED.recorded_by,
            status = EXCLUDED.status,
            updated_at = now()
        WHERE observations.contributor_hash = EXCLUDED.contributor_hash
        RETURNING {SELECT_COLUMNS}
        """,
        {"id": observation_id, "owner": owner, **data.model_dump()},
    ).fetchone()
    return ObservationOut(**row) if row else None


def get(conn: Connection, observation_id: UUID) -> tuple[ObservationOut, str] | None:
    row = conn.execute(
        f"SELECT {SELECT_COLUMNS}, contributor_hash FROM observations WHERE id = %s",
        (observation_id,),
    ).fetchone()
    if row is None:
        return None
    owner = row.pop("contributor_hash")
    return ObservationOut(**row), owner


def list_public(
    conn: Connection,
    limit: int,
    before: datetime | None,
    bbox: tuple[float, float, float, float] | None,
) -> list[ObservationOut]:
    conditions = ["status = 'saved'"]
    params: dict[str, object] = {"limit": limit}
    if before is not None:
        conditions.append("observed_at < %(before)s")
        params["before"] = before
    if bbox is not None:
        conditions.append("geom::geometry && ST_MakeEnvelope(%(w)s, %(s)s, %(e)s, %(n)s, 4326)")
        params.update(w=bbox[0], s=bbox[1], e=bbox[2], n=bbox[3])
    rows = conn.execute(
        f"""
        SELECT {SELECT_COLUMNS} FROM observations
        WHERE {" AND ".join(conditions)}
        ORDER BY observed_at DESC LIMIT %(limit)s
        """,
        params,
    ).fetchall()
    sensitive = sensitive_taxon_ids(conn)
    return [generalize(ObservationOut(**row), sensitive) for row in rows]


def list_of(conn: Connection, owner: str, limit: int, offset: int) -> list[ObservationOut]:
    rows = conn.execute(
        f"""
        SELECT {SELECT_COLUMNS} FROM observations
        WHERE contributor_hash = %s
        ORDER BY observed_at DESC, id DESC LIMIT %s OFFSET %s
        """,
        (owner, limit, offset),
    ).fetchall()
    return [ObservationOut(**row) for row in rows]


EXPORT_PAGE_SIZE = 1000


def iter_public(conn: Connection, page_size: int | None = None) -> Iterator[ObservationOut]:
    size = page_size or EXPORT_PAGE_SIZE
    sensitive = sensitive_taxon_ids(conn)
    cursor: tuple[datetime, UUID] | None = None
    while True:
        condition = "status = 'saved'"
        params: dict[str, object] = {"limit": size}
        if cursor is not None:
            condition += " AND (observed_at, id) < (%(at)s, %(id)s)"
            params.update(at=cursor[0], id=cursor[1])
        rows = conn.execute(
            f"""
            SELECT {SELECT_COLUMNS} FROM observations
            WHERE {condition}
            ORDER BY observed_at DESC, id DESC LIMIT %(limit)s
            """,
            params,
        ).fetchall()
        for row in rows:
            yield generalize(ObservationOut(**row), sensitive)
        if len(rows) < size:
            return
        cursor = (rows[-1]["observed_at"], rows[-1]["id"])


def set_photo(conn: Connection, observation_id: UUID, path: str | None) -> None:
    conn.execute("UPDATE observations SET photo_path = %s WHERE id = %s", (path, observation_id))


def photo_of(conn: Connection, observation_id: UUID) -> str | None:
    row = conn.execute(
        "SELECT photo_path FROM observations WHERE id = %s AND status = 'saved'",
        (observation_id,),
    ).fetchone()
    return row["photo_path"] if row else None


def delete(conn: Connection, observation_id: UUID) -> None:
    conn.execute("DELETE FROM observations WHERE id = %s", (observation_id,))


def delete_all_of(conn: Connection, owner: str) -> list[UUID]:
    rows = conn.execute(
        "DELETE FROM observations WHERE contributor_hash = %s RETURNING id", (owner,)
    ).fetchall()
    return [row["id"] for row in rows]
