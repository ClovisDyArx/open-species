import io
from pathlib import Path
from uuid import UUID

from PIL import Image, ImageOps, UnidentifiedImageError

from app.config import settings

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MAX_PIXELS = 50_000_000


class InvalidPhotoError(ValueError):
    pass


def photo_path(observation_id: UUID) -> Path:
    return settings.photo_dir / f"{observation_id}.jpg"


def store_photo_without_exif(observation_id: UUID, data: bytes) -> Path:
    Image.MAX_IMAGE_PIXELS = MAX_PIXELS
    try:
        with Image.open(io.BytesIO(data)) as image:
            if image.format not in ALLOWED_FORMATS:
                raise InvalidPhotoError("Unsupported image format")
            image.load()
            upright = ImageOps.exif_transpose(image).convert("RGB")
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError) as error:
        raise InvalidPhotoError("Not a valid image") from error

    settings.photo_dir.mkdir(parents=True, exist_ok=True)
    path = photo_path(observation_id)
    upright.save(path, format="JPEG", quality=88)
    return path


def delete_photo(observation_id: UUID) -> None:
    photo_path(observation_id).unlink(missing_ok=True)
