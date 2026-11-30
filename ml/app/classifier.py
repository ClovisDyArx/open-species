import io
import json
import os
from pathlib import Path
from threading import Lock

import numpy as np
import open_clip
import torch
from PIL import Image, ImageOps, UnidentifiedImageError

from app.labels import Label, load_labels
from app.ranking import Prediction, rank_predictions

MODEL_NAME = "hf-hub:imageomics/bioclip"
DATA_DIR = Path(__file__).resolve().parent.parent / "data"
CACHE_DIR = Path(os.environ.get("ML_CACHE_DIR", DATA_DIR))
EMBEDDINGS_PATH = CACHE_DIR / "embeddings.npy"
EMBEDDINGS_META_PATH = CACHE_DIR / "embeddings.meta.json"
TEXT_BATCH_SIZE = 128
MAX_PIXELS = 50_000_000


class InvalidImageError(ValueError):
    pass


class BioClipClassifier:
    def __init__(self) -> None:
        self._lock = Lock()
        self.labels: list[Label] = []
        self._text_features: np.ndarray | None = None
        self._model = None
        self._preprocess = None
        self._tokenizer = None

    @property
    def ready(self) -> bool:
        return self._text_features is not None

    def load(self) -> None:
        with self._lock:
            if self.ready:
                return
            model, _, preprocess = open_clip.create_model_and_transforms(MODEL_NAME)
            model.eval()
            self._model = model
            self._preprocess = preprocess
            self._tokenizer = open_clip.get_tokenizer(MODEL_NAME)
            self.labels = load_labels()
            self._text_features = self._load_or_build_text_features()

    def _fingerprint(self) -> dict[str, object]:
        return {
            "model": MODEL_NAME,
            "count": len(self.labels),
            "first": self.labels[0].taxon_id if self.labels else None,
            "last": self.labels[-1].taxon_id if self.labels else None,
        }

    def _load_or_build_text_features(self) -> np.ndarray:
        fingerprint = self._fingerprint()
        if EMBEDDINGS_PATH.exists() and EMBEDDINGS_META_PATH.exists():
            if json.loads(EMBEDDINGS_META_PATH.read_text()) == fingerprint:
                return np.load(EMBEDDINGS_PATH)
        prompts = [f"a photo of {label.prompt}" for label in self.labels]
        batches = []
        for start in range(0, len(prompts), TEXT_BATCH_SIZE):
            tokens = self._tokenizer(prompts[start : start + TEXT_BATCH_SIZE])
            with torch.inference_mode():
                features = self._model.encode_text(tokens)
            batches.append(features.float().numpy())
        text_features = np.concatenate(batches)
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        np.save(EMBEDDINGS_PATH, text_features)
        EMBEDDINGS_META_PATH.write_text(json.dumps(fingerprint))
        return text_features

    def predict(self, data: bytes, top_k: int) -> list[tuple[Label, float]]:
        if not self.ready:
            raise RuntimeError("Model is not loaded")
        Image.MAX_IMAGE_PIXELS = MAX_PIXELS
        try:
            with Image.open(io.BytesIO(data)) as image:
                image.load()
                upright = ImageOps.exif_transpose(image).convert("RGB")
        except (UnidentifiedImageError, Image.DecompressionBombError, OSError) as error:
            raise InvalidImageError("Not a valid image") from error
        tensor = self._preprocess(upright).unsqueeze(0)
        with torch.inference_mode():
            image_features = self._model.encode_image(tensor).float().numpy()[0]
        predictions: list[Prediction] = rank_predictions(image_features, self._text_features, top_k)
        return [(self.labels[p.index], p.score) for p in predictions]


classifier = BioClipClassifier()
