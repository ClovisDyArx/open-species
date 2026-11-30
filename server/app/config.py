from pathlib import Path

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://openspecies:openspecies@localhost:5432/openspecies"
    photo_dir: Path = Path("/data/photos")
    max_photo_bytes: int = 10 * 1024 * 1024
    identify_url: str | None = None
    migrations_dir: Path = Path(__file__).resolve().parent.parent / "migrations"


settings = Settings()
