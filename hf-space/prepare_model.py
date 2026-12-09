"""Run inside the Docker build only. No credentials are required."""
from hashlib import file_digest
from pathlib import Path
from huggingface_hub import snapshot_download
from model_files import ARTIFACTS, MODEL_DIRECTORY, MODEL_ID, MODEL_REVISION, WEIGHT_SHA256

snapshot_download(repo_id=MODEL_ID, revision=MODEL_REVISION, token=False,
                  allow_patterns=list(ARTIFACTS), local_dir=MODEL_DIRECTORY,
                  max_workers=2)
root = Path(MODEL_DIRECTORY)
if not all((root / name).is_file() for name in ARTIFACTS):
    raise RuntimeError("Pinned snapshot is incomplete")
with (root / "model.safetensors").open("rb") as weight:
    if file_digest(weight, "sha256").hexdigest() != WEIGHT_SHA256:
        raise RuntimeError("Pinned weight checksum mismatch")
