from datetime import datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Response, UploadFile
from fastapi.responses import FileResponse

from app import repository
from app.auth import ContributorHash
from app.config import settings
from app.db import connection
from app.schemas import IdentifySuggestion, ObservationIn, ObservationOut
from app.services import identify, photos
from app.services.export import to_csv, to_geojson

router = APIRouter()


def parse_bbox(value: str | None) -> tuple[float, float, float, float] | None:
    if value is None:
        return None
    try:
        west, south, east, north = (float(part) for part in value.split(","))
    except ValueError:
        raise HTTPException(status_code=422, detail="bbox must be west,south,east,north") from None
    if not (-180 <= west <= east <= 180 and -90 <= south <= north <= 90):
        raise HTTPException(status_code=422, detail="bbox out of range")
    return west, south, east, north


@router.put("/observations/{observation_id}", response_model=ObservationOut)
def put_observation(
    observation_id: UUID, data: ObservationIn, owner: ContributorHash
) -> ObservationOut:
    with connection() as conn:
        stored = repository.upsert(conn, observation_id, owner, data)
    if stored is None:
        raise HTTPException(status_code=403, detail="This observation belongs to someone else")
    return stored


@router.get("/observations", response_model=list[ObservationOut])
def list_observations(
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
    before: datetime | None = None,
    bbox: str | None = None,
) -> list[ObservationOut]:
    with connection() as conn:
        return repository.list_public(conn, limit, before, parse_bbox(bbox))


@router.get("/me/observations", response_model=list[ObservationOut])
def list_my_observations(
    owner: ContributorHash,
    limit: Annotated[int, Query(ge=1, le=500)] = 100,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[ObservationOut]:
    with connection() as conn:
        return repository.list_of(conn, owner, limit, offset)


@router.get("/observations/{observation_id}", response_model=ObservationOut)
def get_observation(observation_id: UUID) -> ObservationOut:
    with connection() as conn:
        found = repository.get(conn, observation_id)
        sensitive = repository.sensitive_taxon_ids(conn)
    if found is None or found[0].status != "saved":
        raise HTTPException(status_code=404, detail="Observation not found")
    return repository.generalize(found[0], sensitive)


@router.delete("/observations/{observation_id}", status_code=204)
def delete_observation(observation_id: UUID, owner: ContributorHash) -> Response:
    with connection() as conn:
        found = repository.get(conn, observation_id)
        if found is None:
            raise HTTPException(status_code=404, detail="Observation not found")
        if found[1] != owner:
            raise HTTPException(status_code=403, detail="This observation belongs to someone else")
        repository.delete(conn, observation_id)
    photos.delete_photo(observation_id)
    return Response(status_code=204)


@router.put("/observations/{observation_id}/photo", status_code=204)
async def put_photo(observation_id: UUID, file: UploadFile, owner: ContributorHash) -> Response:
    data = await file.read(settings.max_photo_bytes + 1)
    if len(data) > settings.max_photo_bytes:
        raise HTTPException(status_code=413, detail="Photo too large")
    with connection() as conn:
        found = repository.get(conn, observation_id)
        if found is None:
            raise HTTPException(status_code=404, detail="Observation not found")
        if found[1] != owner:
            raise HTTPException(status_code=403, detail="This observation belongs to someone else")
        try:
            path = photos.store_photo_without_exif(observation_id, data)
        except photos.InvalidPhotoError as error:
            raise HTTPException(status_code=422, detail=str(error)) from error
        repository.set_photo(conn, observation_id, path.name)
    return Response(status_code=204)


@router.get("/observations/{observation_id}/photo")
def get_photo(observation_id: UUID) -> FileResponse:
    with connection() as conn:
        stored = repository.photo_of(conn, observation_id)
    path = photos.photo_path(observation_id)
    if stored is None or not path.exists():
        raise HTTPException(status_code=404, detail="Photo not found")
    return FileResponse(path, media_type="image/jpeg")


@router.delete("/contributor", status_code=204)
def delete_contributor(owner: ContributorHash) -> Response:
    with connection() as conn:
        deleted = repository.delete_all_of(conn, owner)
    for observation_id in deleted:
        photos.delete_photo(observation_id)
    return Response(status_code=204)


@router.get("/exports/observations.csv")
def export_csv() -> Response:
    with connection() as conn:
        rows = list(repository.iter_public(conn))
    return Response(to_csv(rows), media_type="text/csv")


@router.get("/exports/observations.geojson")
def export_geojson() -> Response:
    with connection() as conn:
        rows = list(repository.iter_public(conn))
    return Response(to_geojson(rows), media_type="application/geo+json")


@router.post("/identify", response_model=list[IdentifySuggestion])
async def identify_species(
    file: UploadFile,
    owner: ContributorHash,
    top_k: Annotated[int, Query(ge=1, le=10)] = 5,
) -> list[IdentifySuggestion]:
    data = await file.read(settings.max_photo_bytes + 1)
    if len(data) > settings.max_photo_bytes:
        raise HTTPException(status_code=413, detail="Photo too large")
    try:
        return await identify.identify_photo(data, top_k)
    except identify.IdentifyRejectedError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except identify.IdentifyUnavailableError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
