"""Self-hosted loopback-only InsightFace buffalo_l face verification service.

- Binds strictly to 127.0.0.1 (CPUExecutionProvider only).
- Loads pretrained ONNX models strictly from local disk (never downloads at runtime).
- Fails closed (HTTP 503) if InsightFace or buffalo_l models are unavailable.
- Zero whole-image visual similarity fallback.
"""

from __future__ import annotations

import base64
import io
import os
from pathlib import Path
from typing import Any

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from PIL import Image, ImageOps
from pydantic import BaseModel, Field

MODEL_PACK_NAME = "buffalo_l"
REQUIRED_ONNX_FILES = ("det_10g.onnx", "w600k_r50.onnx")
EMBEDDING_DIM = 512
MAX_IMAGE_BYTES = 8 * 1024 * 1024
MIN_IMAGE_SIDE = 160
MIN_FACE_SIDE = 60
FACE_COUNT_SCORE_THRESHOLD = 0.45
MIN_DET_SCORE = 0.55
MIN_BRIGHTNESS = 25.0
MAX_BRIGHTNESS = 245.0
MIN_CONTRAST_STD = 10.0
MIN_BLUR_LAPLACIAN_VAR = 20.0

BIND_HOST = "127.0.0.1"
BIND_PORT = int(os.environ.get("LOCAL_PHOTO_ID_PORT", "8091"))
DEFAULT_THRESHOLD = float(os.environ.get("LOCAL_PHOTO_ID_THRESHOLD", "0.47"))

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = Path(
    os.environ.get("LOCAL_PHOTO_ID_MODEL_DIR", str(BASE_DIR / "models" / MODEL_PACK_NAME))
).expanduser().resolve()

app = FastAPI(title="FamilyTree Local InsightFace Service", version="2.0.0")

_INSIGHT_APP: Any = None
_CV2: Any = None
_MODEL_ERROR: str | None = None


def _load_local_model() -> tuple[Any, Any, str | None]:
    if not MODEL_DIR.is_dir():
        return None, None, f"model_directory_missing:{MODEL_DIR}"
    missing = [name for name in REQUIRED_ONNX_FILES if not (MODEL_DIR / name).is_file()]
    if missing:
        return None, None, f"model_files_missing:{','.join(missing)}"
    try:
        import cv2  # type: ignore
        from insightface.app import FaceAnalysis  # type: ignore

        face_app = FaceAnalysis(
            name=str(MODEL_DIR),
            allowed_modules=["detection", "recognition"],
            providers=["CPUExecutionProvider"],
        )
        face_app.prepare(ctx_id=-1, det_size=(640, 640))
        return face_app, cv2, None
    except Exception as exc:  # pragma: no cover - runtime guard
        return None, None, f"model_load_failed:{type(exc).__name__}"


_INSIGHT_APP, _CV2, _MODEL_ERROR = _load_local_model()


class EmbedRequest(BaseModel):
    imageBase64: str = Field(..., min_length=1)


class VerifyRequest(BaseModel):
    referenceEmbedding: list[float] = Field(..., min_length=EMBEDDING_DIM, max_length=EMBEDDING_DIM)
    probeImageBase64: str = Field(..., min_length=1)
    threshold: float | None = Field(default=None, ge=-1.0, le=1.0)


def _require_model() -> tuple[Any, Any]:
    if _INSIGHT_APP is None or _CV2 is None:
        raise HTTPException(
            status_code=503,
            detail="model_unavailable",
        )
    return _INSIGHT_APP, _CV2


def _decode_image(raw_b64: str) -> Image.Image:
    payload = raw_b64.split(",", 1)[-1].strip()
    try:
        data = base64.b64decode(payload, validate=True)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="invalid_base64") from exc
    if not data or len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="image_size_out_of_bounds")
    try:
        img = Image.open(io.BytesIO(data))
        img = ImageOps.exif_transpose(img).convert("RGB")
        return img
    except Exception as exc:
        raise HTTPException(status_code=400, detail="invalid_image") from exc


def _normalize_embedding(vec: np.ndarray) -> np.ndarray:
    arr = np.asarray(vec, dtype=np.float32).reshape(-1)
    if arr.shape[0] != EMBEDDING_DIM or not np.all(np.isfinite(arr)):
        raise HTTPException(status_code=400, detail="invalid_embedding")
    norm = float(np.linalg.norm(arr))
    if norm <= 1e-12:
        raise HTTPException(status_code=400, detail="invalid_embedding")
    return arr / norm


def _extract_single_face_embedding(img: Image.Image) -> tuple[np.ndarray, dict[str, Any]]:
    face_app, cv2 = _require_model()
    width, height = img.size
    if min(width, height) < MIN_IMAGE_SIDE:
        raise HTTPException(status_code=422, detail="image_too_small")

    rgb = np.asarray(img, dtype=np.uint8)
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)

    img_brightness = float(np.mean(gray))
    img_contrast = float(np.std(gray))
    if (
        img_brightness < MIN_BRIGHTNESS
        or img_brightness > MAX_BRIGHTNESS
        or img_contrast < MIN_CONTRAST_STD
    ):
        raise HTTPException(status_code=422, detail="poor_lighting")

    raw_faces = face_app.get(bgr)
    faces = [f for f in raw_faces if float(getattr(f, "det_score", 0.0)) >= FACE_COUNT_SCORE_THRESHOLD]

    if len(faces) == 0:
        raise HTTPException(status_code=422, detail="no_face_detected")
    if len(faces) > 1:
        raise HTTPException(status_code=422, detail="multiple_faces_detected")

    face = faces[0]
    det_score = float(getattr(face, "det_score", 0.0))
    if det_score < MIN_DET_SCORE:
        raise HTTPException(status_code=422, detail="low_detection_confidence")

    x1, y1, x2, y2 = [int(round(v)) for v in face.bbox[:4]]
    x1 = max(0, x1)
    y1 = max(0, y1)
    x2 = min(width, x2)
    y2 = min(height, y2)
    face_w = x2 - x1
    face_h = y2 - y1
    if min(face_w, face_h) < MIN_FACE_SIDE:
        raise HTTPException(status_code=422, detail="face_too_small")

    face_gray = gray[y1:y2, x1:x2]
    face_brightness = float(np.mean(face_gray))
    face_contrast = float(np.std(face_gray))
    if (
        face_brightness < MIN_BRIGHTNESS
        or face_brightness > MAX_BRIGHTNESS
        or face_contrast < MIN_CONTRAST_STD
    ):
        raise HTTPException(status_code=422, detail="poor_lighting")

    sharpness = float(cv2.Laplacian(face_gray, cv2.CV_64F).var())
    if sharpness < MIN_BLUR_LAPLACIAN_VAR:
        raise HTTPException(status_code=422, detail="image_too_blurry")

    raw_emb = getattr(face, "normed_embedding", None)
    if raw_emb is None:
        raw_emb = getattr(face, "embedding", None)
    if raw_emb is None:
        raise HTTPException(status_code=503, detail="model_unavailable")

    emb = _normalize_embedding(raw_emb)
    meta = {
        "detScore": round(det_score, 4),
        "faceBox": {"x1": x1, "y1": y1, "x2": x2, "y2": y2, "width": face_w, "height": face_h},
        "quality": {
            "imageWidth": width,
            "imageHeight": height,
            "brightness": round(face_brightness, 2),
            "contrast": round(face_contrast, 2),
            "sharpness": round(sharpness, 2),
        },
    }
    return emb, meta


@app.get("/health")
def health() -> JSONResponse:
    if _INSIGHT_APP is None or _CV2 is None:
        return JSONResponse(
            status_code=503,
            content={
                "ok": False,
                "engine": "insightface",
                "model": MODEL_PACK_NAME,
                "modelLoaded": False,
                "biometric": True,
                "error": _MODEL_ERROR or "model_unavailable",
                "version": "2.0.0",
            },
        )
    return JSONResponse(
        status_code=200,
        content={
            "ok": True,
            "engine": "insightface",
            "model": MODEL_PACK_NAME,
            "modelLoaded": True,
            "biometric": True,
            "embeddingDim": EMBEDDING_DIM,
            "threshold": round(DEFAULT_THRESHOLD, 4),
            "providers": ["CPUExecutionProvider"],
            "modelDir": str(MODEL_DIR),
            "version": "2.0.0",
        },
    )


@app.post("/embed")
def embed(req: EmbedRequest) -> dict[str, Any]:
    img = _decode_image(req.imageBase64)
    emb, meta = _extract_single_face_embedding(img)
    return {
        "ok": True,
        "engine": "insightface",
        "model": MODEL_PACK_NAME,
        "biometric": True,
        "embeddingDim": EMBEDDING_DIM,
        "embedding": [round(float(v), 7) for v in emb.tolist()],
        **meta,
    }


@app.post("/verify")
def verify(req: VerifyRequest) -> dict[str, Any]:
    ref_emb = _normalize_embedding(np.asarray(req.referenceEmbedding, dtype=np.float32))
    probe_img = _decode_image(req.probeImageBase64)
    probe_emb, meta = _extract_single_face_embedding(probe_img)

    similarity = float(np.clip(np.dot(ref_emb, probe_emb), -1.0, 1.0))
    threshold = req.threshold if req.threshold is not None else DEFAULT_THRESHOLD
    return {
        "matched": bool(similarity >= threshold),
        "similarity": round(similarity, 4),
        "confidence": round(similarity, 4),
        "threshold": round(threshold, 4),
        "engine": "insightface",
        "model": MODEL_PACK_NAME,
        "biometric": True,
        **meta,
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host=BIND_HOST, port=BIND_PORT)
