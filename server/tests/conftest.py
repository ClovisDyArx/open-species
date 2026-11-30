import io
from collections.abc import Iterator
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import settings
from app.db import connection
from app.main import app


@pytest.fixture
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    monkeypatch.setattr(settings, "photo_dir", tmp_path / "photos")
    with TestClient(app) as test_client:
        with connection() as conn:
            conn.execute("TRUNCATE observations")
        yield test_client


@pytest.fixture
def owner() -> dict[str, str]:
    return {"X-Contributor-Id": str(uuid4())}


@pytest.fixture
def other_owner() -> dict[str, str]:
    return {"X-Contributor-Id": str(uuid4())}


@pytest.fixture
def payload() -> dict[str, object]:
    return {
        "species_name": "Parus major",
        "taxon_id": "gbif:9705453",
        "count": 2,
        "observed_at": "2026-01-01T08:30:00Z",
        "latitude": 59.3293,
        "longitude": 18.0686,
        "accuracy_m": 8.5,
        "notes": "feeder",
    }


def make_jpeg_with_exif() -> bytes:
    image = Image.new("RGB", (40, 20), "green")
    exif = Image.Exif()
    exif[0x010F] = "SecretCameraMaker"
    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", exif=exif)
    return buffer.getvalue()
