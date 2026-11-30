import csv
import io
import json
from typing import Any

from app.schemas import ObservationOut

CSV_COLUMNS = [
    "occurrenceID",
    "basisOfRecord",
    "scientificName",
    "taxonID",
    "individualCount",
    "eventDate",
    "decimalLatitude",
    "decimalLongitude",
    "coordinateUncertaintyInMeters",
    "occurrenceRemarks",
    "recordedBy",
]


def to_darwin_core(observation: ObservationOut) -> dict[str, Any]:
    return {
        "occurrenceID": str(observation.id),
        "basisOfRecord": "HumanObservation",
        "scientificName": observation.species_name or "",
        "taxonID": observation.taxon_id or "",
        "individualCount": observation.count,
        "eventDate": observation.observed_at.isoformat(),
        "decimalLatitude": observation.latitude,
        "decimalLongitude": observation.longitude,
        "coordinateUncertaintyInMeters": (
            "" if observation.accuracy_m is None else observation.accuracy_m
        ),
        "occurrenceRemarks": observation.notes,
        "recordedBy": observation.recorded_by or "",
    }


def to_csv(observations: list[ObservationOut]) -> str:
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=CSV_COLUMNS, lineterminator="\n")
    writer.writeheader()
    for observation in observations:
        writer.writerow(to_darwin_core(observation))
    return buffer.getvalue()


def to_geojson(observations: list[ObservationOut]) -> str:
    features = []
    for observation in observations:
        record = to_darwin_core(observation)
        lat = record.pop("decimalLatitude")
        lon = record.pop("decimalLongitude")
        features.append(
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [lon, lat]},
                "properties": record,
            }
        )
    return json.dumps({"type": "FeatureCollection", "features": features})
