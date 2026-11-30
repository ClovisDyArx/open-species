import io
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import httpx
from PIL import Image

from app import repository
from app.config import settings
from app.db import connection
from app.services import identify
from tests.conftest import make_jpeg_with_exif


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_put_creates_then_updates_idempotently(client, owner, payload):
    observation_id = uuid4()
    created = client.put(f"/observations/{observation_id}", json=payload, headers=owner)
    assert created.status_code == 200
    assert created.json()["latitude"] == 59.3293
    assert created.json()["taxon_id"] == "gbif:9705453"
    assert created.json()["longitude"] == 18.0686

    payload["count"] = 5
    updated = client.put(f"/observations/{observation_id}", json=payload, headers=owner)
    assert updated.status_code == 200
    assert updated.json()["count"] == 5
    assert len(client.get("/observations").json()) == 1


def test_put_requires_contributor_header(client, payload):
    response = client.put(f"/observations/{uuid4()}", json=payload)
    assert response.status_code == 422


def test_put_rejects_bad_contributor_header(client, payload):
    response = client.put(
        f"/observations/{uuid4()}", json=payload, headers={"X-Contributor-Id": "nope"}
    )
    assert response.status_code == 400


def test_cannot_overwrite_someone_elses_observation(client, owner, other_owner, payload):
    observation_id = uuid4()
    client.put(f"/observations/{observation_id}", json=payload, headers=owner)
    payload["count"] = 99
    response = client.put(f"/observations/{observation_id}", json=payload, headers=other_owner)
    assert response.status_code == 403
    assert client.get(f"/observations/{observation_id}").json()["count"] == 2


def test_validation(client, owner, payload):
    url = f"/observations/{uuid4()}"
    assert client.put(url, json={**payload, "latitude": 91}, headers=owner).status_code == 422
    assert client.put(url, json={**payload, "longitude": -181}, headers=owner).status_code == 422
    assert client.put(url, json={**payload, "count": 0}, headers=owner).status_code == 422
    assert (
        client.put(url, json={**payload, "taxon_id": "x; DROP"}, headers=owner).status_code == 422
    )
    future = (datetime.now(UTC) + timedelta(days=2)).isoformat()
    assert (
        client.put(url, json={**payload, "observed_at": future}, headers=owner).status_code == 422
    )
    naive = {**payload, "observed_at": "2026-01-01T08:30:00"}
    assert client.put(url, json=naive, headers=owner).status_code == 422


def test_blank_species_becomes_null(client, owner, payload):
    payload["species_name"] = "   "
    response = client.put(f"/observations/{uuid4()}", json=payload, headers=owner)
    assert response.json()["species_name"] is None


def test_public_output_never_exposes_contributor(client, owner, payload):
    client.put(f"/observations/{uuid4()}", json=payload, headers=owner)
    body = client.get("/observations").text
    assert owner["X-Contributor-Id"] not in body
    assert "contributor" not in body


def test_archived_is_hidden_from_public(client, owner, payload):
    observation_id = uuid4()
    client.put(
        f"/observations/{observation_id}", json={**payload, "status": "archived"}, headers=owner
    )
    assert client.get("/observations").json() == []
    assert client.get(f"/observations/{observation_id}").status_code == 404


def test_list_pagination_and_bbox(client, owner, payload):
    for day in (1, 2, 3):
        client.put(
            f"/observations/{uuid4()}",
            json={**payload, "observed_at": f"2026-01-0{day}T10:00:00Z"},
            headers=owner,
        )
    client.put(
        f"/observations/{uuid4()}",
        json={**payload, "latitude": 48.85, "longitude": 2.35},
        headers=owner,
    )
    newest_first = client.get("/observations", params={"limit": 2}).json()
    assert len(newest_first) == 2
    older = client.get("/observations", params={"before": "2026-01-02T00:00:00Z"}).json()
    assert all(item["observed_at"] < "2026-01-02" for item in older)
    stockholm = client.get("/observations", params={"bbox": "17,59,19,60"}).json()
    assert len(stockholm) == 3
    assert client.get("/observations", params={"bbox": "bad"}).status_code == 422


def test_delete_requires_ownership_and_is_real(client, owner, other_owner, payload):
    observation_id = uuid4()
    client.put(f"/observations/{observation_id}", json=payload, headers=owner)
    assert client.delete(f"/observations/{observation_id}", headers=other_owner).status_code == 403
    assert client.delete(f"/observations/{observation_id}", headers=owner).status_code == 204
    assert client.get(f"/observations/{observation_id}").status_code == 404
    assert client.delete(f"/observations/{observation_id}", headers=owner).status_code == 404


def test_photo_upload_strips_exif(client, owner, payload):
    observation_id = uuid4()
    client.put(f"/observations/{observation_id}", json=payload, headers=owner)
    upload = client.put(
        f"/observations/{observation_id}/photo",
        files={"file": ("p.jpg", make_jpeg_with_exif(), "image/jpeg")},
        headers=owner,
    )
    assert upload.status_code == 204
    assert client.get(f"/observations/{observation_id}").json()["photo_url"] is not None
    photo = client.get(f"/observations/{observation_id}/photo")
    assert photo.status_code == 200
    assert b"SecretCameraMaker" not in photo.content
    assert len(Image.open(io.BytesIO(photo.content)).getexif()) == 0


def test_photo_rejects_non_images_and_foreign_uploads(client, owner, other_owner, payload):
    observation_id = uuid4()
    client.put(f"/observations/{observation_id}", json=payload, headers=owner)
    url = f"/observations/{observation_id}/photo"
    bad = client.put(url, files={"file": ("x.jpg", b"not an image", "image/jpeg")}, headers=owner)
    assert bad.status_code == 422
    foreign = client.put(
        url, files={"file": ("p.jpg", make_jpeg_with_exif(), "image/jpeg")}, headers=other_owner
    )
    assert foreign.status_code == 403


def test_delete_contributor_removes_everything(client, owner, other_owner, payload):
    mine, theirs = uuid4(), uuid4()
    client.put(f"/observations/{mine}", json=payload, headers=owner)
    client.put(f"/observations/{theirs}", json=payload, headers=other_owner)
    client.put(
        f"/observations/{mine}/photo",
        files={"file": ("p.jpg", make_jpeg_with_exif(), "image/jpeg")},
        headers=owner,
    )
    assert client.delete("/contributor", headers=owner).status_code == 204
    remaining = client.get("/observations").json()
    assert [item["id"] for item in remaining] == [str(theirs)]
    assert client.get(f"/observations/{mine}/photo").status_code == 404


def test_exports(client, owner, payload):
    payload["notes"] = 'say "hi", ok'
    client.put(f"/observations/{uuid4()}", json=payload, headers=owner)
    csv_body = client.get("/exports/observations.csv").text
    assert csv_body.startswith("occurrenceID,basisOfRecord,scientificName")
    assert '"say ""hi"", ok"' in csv_body
    geojson = client.get("/exports/observations.geojson").json()
    assert geojson["features"][0]["geometry"]["coordinates"] == [18.0686, 59.3293]
    assert geojson["features"][0]["properties"]["basisOfRecord"] == "HumanObservation"
    assert geojson["features"][0]["properties"]["taxonID"] == "gbif:9705453"


def test_exports_include_every_row_across_pages(client, owner, payload, monkeypatch):
    monkeypatch.setattr(repository, "EXPORT_PAGE_SIZE", 2)
    ids = {str(uuid4()) for _ in range(5)}
    for observation_id in ids:
        client.put(f"/observations/{observation_id}", json=payload, headers=owner)
    features = client.get("/exports/observations.geojson").json()["features"]
    assert {feature["properties"]["occurrenceID"] for feature in features} == ids
    csv_rows = client.get("/exports/observations.csv").text.strip().split("\n")
    assert len(csv_rows) == 6


def identify_transport(handler):
    return httpx.MockTransport(handler)


def test_identify_forwards_the_photo_and_returns_suggestions(client, owner, monkeypatch):
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["path"] = request.url.path
        seen["top_k"] = request.url.params["top_k"]
        seen["body_has_photo"] = b"filename" in request.content
        return httpx.Response(
            200,
            json=[{"taxon_id": "gbif:9705453", "scientific_name": "Parus major", "score": 0.9}],
        )

    monkeypatch.setattr(settings, "identify_url", "http://identify")
    monkeypatch.setattr(identify, "transport", identify_transport(handler))
    response = client.post(
        "/identify",
        params={"top_k": 3},
        files={"file": ("p.jpg", make_jpeg_with_exif(), "image/jpeg")},
        headers=owner,
    )
    assert response.status_code == 200
    assert response.json()[0]["scientific_name"] == "Parus major"
    assert seen == {"path": "/identify", "top_k": "3", "body_has_photo": True}


def test_identify_reports_unavailable_service_and_missing_config(client, owner, monkeypatch):
    files = {"file": ("p.jpg", make_jpeg_with_exif(), "image/jpeg")}
    assert client.post("/identify", files=files, headers=owner).status_code == 503

    def failing(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("down", request=request)

    monkeypatch.setattr(settings, "identify_url", "http://identify")
    monkeypatch.setattr(identify, "transport", identify_transport(failing))
    assert client.post("/identify", files=files, headers=owner).status_code == 503

    monkeypatch.setattr(
        identify, "transport", identify_transport(lambda request: httpx.Response(500))
    )
    assert client.post("/identify", files=files, headers=owner).status_code == 503


def test_identify_passes_rejections_through_and_requires_contributor(client, owner, monkeypatch):
    monkeypatch.setattr(settings, "identify_url", "http://identify")
    monkeypatch.setattr(
        identify,
        "transport",
        identify_transport(
            lambda request: httpx.Response(422, json={"detail": "Not a valid image"})
        ),
    )
    files = {"file": ("x.jpg", b"junk", "image/jpeg")}
    rejected = client.post("/identify", files=files, headers=owner)
    assert rejected.status_code == 422
    assert rejected.json()["detail"] == "Not a valid image"
    assert client.post("/identify", files=files).status_code == 422


def test_me_lists_only_own_observations_including_archived(client, owner, other_owner, payload):
    mine = uuid4()
    archived = uuid4()
    client.put(f"/observations/{mine}", json=payload, headers=owner)
    client.put(f"/observations/{archived}", json={**payload, "status": "archived"}, headers=owner)
    client.put(f"/observations/{uuid4()}", json=payload, headers=other_owner)

    listed = client.get("/me/observations", headers=owner).json()
    assert {item["id"] for item in listed} == {str(mine), str(archived)}
    assert len(client.get("/me/observations?limit=1", headers=owner).json()) == 1
    assert len(client.get("/me/observations?offset=1", headers=owner).json()) == 1


def test_me_requires_contributor_header(client):
    assert client.get("/me/observations").status_code == 422


def test_sensitive_taxa_are_generalized_publicly_but_not_for_the_owner(client, owner, payload):
    observation_id = uuid4()
    with connection() as conn:
        conn.execute("INSERT INTO sensitive_taxa (taxon_id) VALUES ('gbif:9705453')")
    try:
        client.put(f"/observations/{observation_id}", json=payload, headers=owner)

        public = client.get("/observations").json()[0]
        assert (public["latitude"], public["longitude"]) == (59.3, 18.1)
        assert public["accuracy_m"] == 15000.0
        single = client.get(f"/observations/{observation_id}").json()
        assert single["latitude"] == 59.3
        assert "59.3293" not in client.get("/exports/observations.csv").text
        assert "59.3293" not in client.get("/exports/observations.geojson").text

        mine = client.get("/me/observations", headers=owner).json()[0]
        assert mine["latitude"] == 59.3293
    finally:
        with connection() as conn:
            conn.execute("TRUNCATE sensitive_taxa")


def test_other_taxa_keep_exact_coordinates(client, owner, payload):
    client.put(f"/observations/{uuid4()}", json=payload, headers=owner)
    assert client.get("/observations").json()[0]["latitude"] == 59.3293
