import argparse
import asyncio
import json
import random
from collections import Counter, defaultdict
from pathlib import Path

import httpx

GBIF = "https://api.gbif.org/v1"
LABELS = Path(__file__).resolve().parent.parent / "data" / "labels.json"
LICENSES = ["CC0_1_0", "CC_BY_4_0"]


async def sample_image_url(client: httpx.AsyncClient, key: str) -> str | None:
    response = await client.get(
        f"{GBIF}/occurrence/search",
        params={
            "speciesKey": key,
            "mediaType": "StillImage",
            "basisOfRecord": "HUMAN_OBSERVATION",
            "license": LICENSES,
            "country": "SE",
            "limit": 5,
        },
    )
    response.raise_for_status()
    for occurrence in response.json()["results"]:
        for media in occurrence.get("media", []):
            if media.get("type") == "StillImage" and media.get("identifier"):
                return media["identifier"]
    return None


async def evaluate_one(client, semaphore, identify_url, label, failures):
    key = label["taxon_id"].removeprefix("gbif:")
    async with semaphore:
        try:
            url = await sample_image_url(client, key)
            if url is None:
                failures["no image"] += 1
                return None
            image = await client.get(url, follow_redirects=True)
            image.raise_for_status()
            response = await client.post(
                identify_url,
                params={"top_k": 5},
                files={"file": ("photo.jpg", image.content, "image/jpeg")},
            )
            response.raise_for_status()
        except httpx.HTTPError as error:
            status = getattr(getattr(error, "response", None), "status_code", "")
            host = error.request.url.host if getattr(error, "request", None) else ""
            failures[f"{type(error).__name__} {status} {host}"] += 1
            return None
    ranked = [item["taxon_id"] for item in response.json()]
    return label, ranked


async def main(identify_url: str, samples: int, seed: int) -> None:
    labels = json.loads(LABELS.read_text())
    random.Random(seed).shuffle(labels)
    semaphore = asyncio.Semaphore(2)
    failures: Counter[str] = Counter()
    async with httpx.AsyncClient(timeout=60) as client:
        results = await asyncio.gather(
            *(
                evaluate_one(client, semaphore, identify_url, label, failures)
                for label in labels[:samples]
            )
        )
    scored = [result for result in results if result is not None]
    per_kingdom: dict[str, list[tuple[bool, bool]]] = defaultdict(list)
    for label, ranked in scored:
        per_kingdom[label["taxonomy"].get("kingdom", "?")].append(
            (ranked[0] == label["taxon_id"], label["taxon_id"] in ranked)
        )
    total = len(scored)
    top1 = sum(hit1 for entries in per_kingdom.values() for hit1, _ in entries)
    top5 = sum(hit5 for entries in per_kingdom.values() for _, hit5 in entries)
    print(f"evaluated {total}/{samples} species, skipped: {dict(failures)}")
    print(f"top-1 {top1 / total:.0%}  top-5 {top5 / total:.0%}")
    for kingdom, entries in sorted(per_kingdom.items()):
        n = len(entries)
        print(
            f"  {kingdom}: n={n} top-1 {sum(a for a, _ in entries) / n:.0%} "
            f"top-5 {sum(b for _, b in entries) / n:.0%}"
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://localhost:8001/identify")
    parser.add_argument("--samples", type=int, default=80)
    parser.add_argument("--seed", type=int, default=7)
    arguments = parser.parse_args()
    asyncio.run(main(arguments.url, arguments.samples, arguments.seed))
