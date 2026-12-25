"""Download and locally stage pretrained InsightFace buffalo_l ONNX models.

Usage:
    services/local-photo-id/.venv/Scripts/python.exe services/local-photo-id/download_models.py

License note:
    - InsightFace inference library (deepinsight/insightface): MIT License.
    - Pretrained buffalo_l model weights: NON-COMMERCIAL RESEARCH PURPOSES ONLY
      (InsightFace-Model-License). Commercial deployment requires a separate
      license from contact@insightface.ai.
"""

from __future__ import annotations

import hashlib
import io
import json
import os
import shutil
import sys
import urllib.request
import zipfile
from pathlib import Path

MODEL_PACK_NAME = "buffalo_l"
DOWNLOAD_URL = (
    "https://github.com/deepinsight/insightface/releases/download/model-zoo/buffalo_l.zip"
)
REQUIRED_ONNX_FILES = ("det_10g.onnx", "w600k_r50.onnx")

BASE_DIR = Path(__file__).resolve().parent
MODELS_ROOT = Path(os.environ.get("LOCAL_PHOTO_ID_MODEL_DIR", BASE_DIR / "models" / MODEL_PACK_NAME)).resolve()
LICENSE_NOTICE_PATH = BASE_DIR / "MODEL_LICENSE_NOTICE.txt"

LICENSE_NOTICE_TEXT = """InsightFace & buffalo_l Model Licensing Notice
==============================================

1. Software / Inference Code (deepinsight/insightface)
   License: MIT License
   Permitted for academic and commercial use subject to MIT terms.

2. Pretrained Model Weights (buffalo_l: det_10g.onnx, w600k_r50.onnx, etc.)
   Source: https://github.com/deepinsight/insightface/releases/tag/model-zoo
   License: Non-Commercial Research Purposes Only (InsightFace-Model-License)
   Restrictions:
     - Strictly limited to non-commercial, academic, and research use.
     - Commercial deployment, SaaS products, or enterprise production pipelines
       require a separate commercial model license from InsightFace AI Technology
       Limited (contact@insightface.ai).
     - Do not redistribute model weights in public repositories.
"""


def sha256_file(file_path: Path) -> str:
    h = hashlib.sha256()
    with file_path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> int:
    LICENSE_NOTICE_PATH.write_text(LICENSE_NOTICE_TEXT, encoding="utf-8")
    MODELS_ROOT.mkdir(parents=True, exist_ok=True)

    if all((MODELS_ROOT / name).is_file() for name in REQUIRED_ONNX_FILES):
        print(f"Models already present in {MODELS_ROOT}")
    else:
        print(f"Downloading {DOWNLOAD_URL} ...")
        req = urllib.request.Request(DOWNLOAD_URL, headers={"User-Agent": "FamilyTree-LocalSetup/1.0"})
        with urllib.request.urlopen(req, timeout=180) as resp:
            data = resp.read()
        print(f"Downloaded {len(data):,} bytes. Extracting ONNX files ...")

        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            extracted_any = False
            for member in zf.infolist():
                if member.is_dir():
                    continue
                basename = Path(member.filename).name
                if not basename.endswith(".onnx"):
                    continue
                target = MODELS_ROOT / basename
                with zf.open(member) as src, target.open("wb") as dst:
                    shutil.copyfileobj(src, dst)
                extracted_any = True
                print(f"  extracted: {basename}")

        if not extracted_any:
            print("ERROR: No .onnx files found inside buffalo_l.zip", file=sys.stderr)
            return 1

    missing = [name for name in REQUIRED_ONNX_FILES if not (MODELS_ROOT / name).is_file()]
    if missing:
        print(f"ERROR: Missing required model files: {missing}", file=sys.stderr)
        return 1

    checksums: dict[str, dict[str, object]] = {}
    for onnx_path in sorted(MODELS_ROOT.glob("*.onnx")):
        digest = sha256_file(onnx_path)
        size = onnx_path.stat().st_size
        checksums[onnx_path.name] = {"sha256": digest, "bytes": size}
        print(f"  {onnx_path.name}: {size:,} bytes | sha256={digest}")

    checksum_path = MODELS_ROOT / "checksums.json"
    checksum_path.write_text(
        json.dumps(
            {
                "modelPack": MODEL_PACK_NAME,
                "sourceUrl": DOWNLOAD_URL,
                "license": "Non-Commercial Research Purposes Only (InsightFace-Model-License)",
                "files": checksums,
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Wrote checksums to {checksum_path}")
    print(f"Wrote license notice to {LICENSE_NOTICE_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
