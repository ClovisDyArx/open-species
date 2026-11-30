import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import FastAPI, HTTPException, Query, UploadFile
from pydantic import BaseModel

from app.classifier import InvalidImageError, classifier

MAX_IMAGE_BYTES = 10 * 1024 * 1024


class Suggestion(BaseModel):
    taxon_id: str
    scientific_name: str
    score: float


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    task = asyncio.create_task(asyncio.to_thread(classifier.load))
    yield
    task.cancel()


app = FastAPI(title="open-species identify", version="0.1.0", lifespan=lifespan)


@app.get("/health")
def health() -> dict[str, object]:
    return {"status": "ok", "ready": classifier.ready, "labels": len(classifier.labels)}


@app.post("/identify", response_model=list[Suggestion])
async def identify(
    file: UploadFile, top_k: Annotated[int, Query(ge=1, le=10)] = 5
) -> list[Suggestion]:
    if not classifier.ready:
        raise HTTPException(status_code=503, detail="Model is still loading")
    data = await file.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image too large")
    try:
        results = await asyncio.to_thread(classifier.predict, data, top_k)
    except InvalidImageError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return [
        Suggestion(taxon_id=label.taxon_id, scientific_name=label.scientific_name, score=score)
        for label, score in results
    ]
