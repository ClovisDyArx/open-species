from dataclasses import dataclass

import numpy as np

LOGIT_SCALE = 100.0


@dataclass(frozen=True)
class Prediction:
    index: int
    score: float


def rank_predictions(
    image_features: np.ndarray, text_features: np.ndarray, top_k: int
) -> list[Prediction]:
    image = image_features / np.linalg.norm(image_features)
    texts = text_features / np.linalg.norm(text_features, axis=1, keepdims=True)
    logits = LOGIT_SCALE * (texts @ image)
    logits -= logits.max()
    probabilities = np.exp(logits)
    probabilities /= probabilities.sum()
    best = np.argsort(-probabilities)[: max(1, min(top_k, len(probabilities)))]
    return [Prediction(index=int(i), score=float(probabilities[i])) for i in best]
