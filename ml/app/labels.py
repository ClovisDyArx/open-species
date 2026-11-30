import json
from dataclasses import dataclass
from pathlib import Path

LABELS_PATH = Path(__file__).resolve().parent.parent / "data" / "labels.json"
RANKS = ("kingdom", "phylum", "class", "order", "family", "genus", "species")


@dataclass(frozen=True)
class Label:
    taxon_id: str
    scientific_name: str
    taxonomy: dict[str, str]

    @property
    def prompt(self) -> str:
        parts = [self.taxonomy.get(rank, "") for rank in RANKS]
        return " ".join(part for part in parts if part)


def load_labels(path: Path = LABELS_PATH) -> list[Label]:
    raw = json.loads(path.read_text())
    return [
        Label(
            taxon_id=item["taxon_id"],
            scientific_name=item["scientific_name"],
            taxonomy=item["taxonomy"],
        )
        for item in raw
    ]
