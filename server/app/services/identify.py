import httpx

from app.config import settings
from app.schemas import IdentifySuggestion

IDENTIFY_TIMEOUT_SECONDS = 60

transport: httpx.AsyncBaseTransport | None = None


class IdentifyUnavailableError(RuntimeError):
    pass


class IdentifyRejectedError(ValueError):
    pass


async def identify_photo(data: bytes, top_k: int) -> list[IdentifySuggestion]:
    if settings.identify_url is None:
        raise IdentifyUnavailableError("Identification is not configured")
    try:
        async with httpx.AsyncClient(
            base_url=settings.identify_url, timeout=IDENTIFY_TIMEOUT_SECONDS, transport=transport
        ) as client:
            response = await client.post(
                "/identify",
                params={"top_k": top_k},
                files={"file": ("photo.jpg", data, "application/octet-stream")},
            )
    except httpx.HTTPError as error:
        raise IdentifyUnavailableError("Identification service unreachable") from error
    if response.status_code in (413, 422):
        raise IdentifyRejectedError(response.json().get("detail", "Photo rejected"))
    if response.status_code != 200:
        raise IdentifyUnavailableError(f"Identification service answered {response.status_code}")
    return [IdentifySuggestion(**item) for item in response.json()]
