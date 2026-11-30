import numpy as np
import pytest

from app.labels import Label
from app.ranking import rank_predictions


def test_closest_text_wins_and_scores_sum_below_one():
    texts = np.array([[1.0, 0.0], [0.0, 1.0], [0.7, 0.7]])
    predictions = rank_predictions(np.array([0.9, 0.1]), texts, top_k=2)
    assert [p.index for p in predictions] == [0, 2]
    assert predictions[0].score > predictions[1].score
    assert sum(p.score for p in predictions) <= 1.0


def test_scores_are_probabilities_over_all_labels():
    texts = np.eye(4)
    predictions = rank_predictions(np.array([1.0, 0.0, 0.0, 0.0]), texts, top_k=10)
    assert len(predictions) == 4
    assert sum(p.score for p in predictions) == pytest.approx(1.0)


def test_scale_of_features_does_not_matter():
    texts = np.array([[1.0, 0.0], [0.0, 1.0]])
    small = rank_predictions(np.array([0.2, 0.1]), texts * 0.01, top_k=2)
    large = rank_predictions(np.array([20.0, 10.0]), texts * 100, top_k=2)
    assert [p.score for p in small] == pytest.approx([p.score for p in large])


def test_top_k_is_at_least_one():
    assert len(rank_predictions(np.array([1.0, 0.0]), np.eye(2), top_k=0)) == 1


def test_prompt_follows_taxonomic_order_and_skips_missing_ranks():
    label = Label(
        taxon_id="gbif:1",
        scientific_name="Parus major",
        taxonomy={"genus": "Parus", "kingdom": "Animalia", "species": "Parus major"},
    )
    assert label.prompt == "Animalia Parus Parus major"
