import argparse
import asyncio
import json
from pathlib import Path

import httpx

GBIF = "https://api.gbif.org/v1"
KINGDOMS = {"Animalia": 1, "Plantae": 6, "Fungi": 5}
RANK_FIELDS = ("kingdom", "phylum", "class", "order", "family", "genus", "species")
OUTPUT = Path(__file__).resolve().parent.parent / "data" / "labels.json"


async def top_species_keys(client: httpx.AsyncClient, country: str, kingdom: int, limit: int):
    response = await client.get(
        f"{GBIF}/occurrence/search",
        params={
            "country": country,
            "mediaType": "StillImage",
            "limit": 0,
            "facet": "speciesKey",
            "facetLimit": limit,
            "taxonKey": kingdom,
        },
    )
    response.raise_for_status()
    return [int(item["name"]) for item in response.json()["facets"][0]["counts"]]


async def fetch_label(client: httpx.AsyncClient, semaphore: asyncio.Semaphore, key: int):
    async with semaphore:
        for _ in range(3):
            try:
                response = await client.get(f"{GBIF}/species/{key}")
                response.raise_for_status()
                data = response.json()
                break
            except httpx.HTTPError:
                await asyncio.sleep(1)
        else:
            return None
    if data.get("rank") != "SPECIES" or data.get("taxonomicStatus") != "ACCEPTED":
        return None
    name = data.get("canonicalName")
    if not name:
        return None
    taxonomy = {field: data[field] for field in RANK_FIELDS if data.get(field)}
    return {"taxon_id": f"gbif:{key}", "scientific_name": name, "taxonomy": taxonomy}


async def main(countries: list[str], per_kingdom: int, concurrency: int) -> None:
    semaphore = asyncio.Semaphore(concurrency)
    async with httpx.AsyncClient(timeout=30) as client:
        keys: list[int] = []
        for country in countries:
            for kingdom in KINGDOMS.values():
                keys.extend(await top_species_keys(client, country, kingdom, per_kingdom))
        labels = await asyncio.gather(*(fetch_label(client, semaphore, key) for key in keys))
    unique = {label["taxon_id"]: label for label in labels if label}
    OUTPUT.write_text(json.dumps(list(unique.values()), ensure_ascii=False))
    print(f"{len(unique)} labels written to {OUTPUT}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--countries", default="SE,FR")
    parser.add_argument("--per-kingdom", type=int, default=1500)
    parser.add_argument("--concurrency", type=int, default=10)
    arguments = parser.parse_args()
    asyncio.run(main(arguments.countries.split(","), arguments.per_kingdom, arguments.concurrency))
