# open-species identify

Zero-shot species suggestions with BioCLIP (`imageomics/bioclip`), CPU only.

```bash
uv sync
uv run python scripts/build_labels.py --countries SE,FR --per-kingdom 1500   # data/labels.json from GBIF (Sweden and France)
uv run uvicorn app.main:app --port 8001                    # first start downloads the model
uv run python scripts/evaluate.py --samples 300            # top-1 / top-5 on CC0 and CC-BY GBIF photos
uv run pytest
```

Or run everything with `docker compose up -d --build` from `server/` (the API proxies `/identify`).

Baseline on 172 Swedish species (seed 11): top-1 54 %, top-5 76 %.
