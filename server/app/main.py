from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.db import close_pool, migrate, open_pool
from app.routes import observations


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    open_pool()
    migrate()
    yield
    close_pool()


app = FastAPI(title="open-species", version="0.1.0", lifespan=lifespan)
app.include_router(observations.router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
