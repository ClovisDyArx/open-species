import re
from datetime import UTC, datetime, timedelta
from typing import Literal
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, Field, field_validator

MAX_FUTURE_SKEW = timedelta(minutes=5)


class ObservationIn(BaseModel):
    species_name: str | None = Field(default=None, max_length=200)
    taxon_id: str | None = Field(default=None, pattern=r"^gbif:\d{1,12}$")
    count: int = Field(default=1, ge=1, le=100_000)
    observed_at: AwareDatetime
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    accuracy_m: float | None = Field(default=None, ge=0)
    notes: str = Field(default="", max_length=5000)
    recorded_by: str | None = Field(default=None, max_length=100)
    status: Literal["saved", "archived"] = "saved"

    @field_validator("species_name", "recorded_by")
    @classmethod
    def blank_to_none(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = re.sub(r"\s+", " ", value).strip()
        return value or None

    @field_validator("observed_at")
    @classmethod
    def not_in_future(cls, value: datetime) -> datetime:
        if value > datetime.now(UTC) + MAX_FUTURE_SKEW:
            raise ValueError("observed_at cannot be in the future")
        return value


class IdentifySuggestion(BaseModel):
    taxon_id: str
    scientific_name: str
    score: float


class ObservationOut(BaseModel):
    id: UUID
    species_name: str | None
    taxon_id: str | None
    count: int
    observed_at: datetime
    latitude: float
    longitude: float
    accuracy_m: float | None
    notes: str
    recorded_by: str | None
    status: Literal["saved", "archived"]
    photo_url: str | None
    created_at: datetime
    updated_at: datetime
