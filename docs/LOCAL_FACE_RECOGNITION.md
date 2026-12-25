# Local InsightFace `buffalo_l` Face Verification

FamilyTree's Emergency Bridge photo verification runs **100% locally on CPU** using the pretrained InsightFace **`buffalo_l`** model pack (`det_10g.onnx` SCRFD detector + `w600k_r50.onnx` ArcFace 512-dim recognizer) inside an isolated Python virtual environment.

There is **no cloud AI API** and **no whole-image visual-similarity fallback**. If the model files or Python service are unavailable, the service fails closed (`HTTP 503`).

---

## 1. Licensing & Intended-Use Restrictions

> **Important:** The inference software and the pretrained model weights carry **different licenses**:
> - **Code (`deepinsight/insightface`):** **MIT License** (commercial and academic use permitted).
> - **Pretrained weights (`buffalo_l` pack):** **Non-Commercial Research Purposes Only** (`InsightFace-Model-License`). Commercial deployment, SaaS products, or enterprise production use require a separate commercial license from InsightFace AI Technology Limited (`contact@insightface.ai`).

A local copy of this notice is generated at `services/local-photo-id/MODEL_LICENSE_NOTICE.txt`.

---

## 2. Architecture & Security Design

- **Isolated Python environment:** `services/local-photo-id/.venv/` (Python `3.13.5`, gitignored).
- **Local model storage:** `services/local-photo-id/models/buffalo_l/` (gitignored; checksums in `checksums.json`).
- **Offline runtime enforcement:** `server.py` checks local ONNX files (`det_10g.onnx`, `w600k_r50.onnx`) before calling `FaceAnalysis(name=str(MODEL_DIR), allowed_modules=["detection", "recognition"], providers=["CPUExecutionProvider"])`, so runtime inference never downloads models or touches the network.
- **Loopback-only binding:** `server.py` binds strictly to `127.0.0.1:8091`. On the Next.js side, `src/features/emergency-bridge/server/localPhotoId.js` enforces `isLoopbackUrl()` (rejecting any host other than `127.0.0.1`, `localhost`, or `::1`).
- **Encrypted embedding storage (no raw photos kept):**
  - Enrollment requires explicit consent (`aiPhotoIdEnabled && aiPhotoIdConsentDate`) and owner authorization.
  - `POST /api/emergency-bridge/photo-enroll` sends the uploaded image to `POST /embed`, receives the L2-normalized 512-dim float32 embedding, encrypts the JSON template with **AES-256-GCM** (key derived via HMAC-SHA256 from `VAULT_ENCRYPTION_KEY || BETTER_AUTH_SECRET`), and stores only `<uuid>.emb.json` under `storage/bridge-photos/` (outside `public/`, gitignored).
  - The raw source photo is **not** written to disk.
- **Quality & face-count validation (`HTTP 422`):**
  - Minimum resolution `160×160` px (`image_too_small`)
  - Brightness `[25, 245]` and contrast std `>= 10` (`poor_lighting`)
  - Exactly one face with detection score `>= 0.45` (`no_face_detected` / `multiple_faces_detected`)
  - Single-face detection score `>= 0.55` (`low_detection_confidence`)
  - Face bounding box `>= 60×60` px (`face_too_small`)
  - Face crop sharpness (Laplacian variance `>= 20.0`) (`image_too_blurry`)

---

## 3. Installed Package Versions (`.venv`)

- Python `3.13.5` (Windows x64)
- `insightface 2.2`
- `onnxruntime 1.32.0` (`CPUExecutionProvider`)
- `opencv-python-headless 5.1.0.95`
- `fastapi 0.168.4`
- `uvicorn 0.58.0`
- `pillow 13.0.0`
- `numpy 2.5.5`
- `scipy 1.18.1`, `scikit-image 0.26.0`, `onnx 1.24.0`, `pydantic 2.14.4`

*(Note: `insightface 2.2` declares `opencv-python` as a transitive dependency, so both `opencv-python 5.1.0.95` and `opencv-python-headless 5.1.0.95` are present in `.venv`.)*

---

## 4. Staged Model Checksums (`services/local-photo-id/models/buffalo_l/`)

| File | Bytes | SHA-256 |
|---|---:|---|
| `det_10g.onnx` | 16,923,827 | `5838f7fe053675b1c7a08b633df49e7af5495cee0493c7dcf6697200b85b5b91` |
| `w600k_r50.onnx` | 174,383,860 | `4c06341c33c2ca1f86781dab0e829f88ad5b64be9fba56e56bc9ebdefc619e43` |
| `1k3d68.onnx` | 143,607,619 | `df5c06b8a0c12e422b2ed8947b8869faa4105387f199c477af038aa01f9a45cc` |
| `2d106det.onnx` | 5,030,888 | `f001b856447c413801ef5c42091ed0cd516fcd21f2d6b79635b1e733a7109dbf` |
| `genderage.onnx` | 1,322,532 | `4fde69b1c810857b88c64a335084f1c3fe8f01246c9a191b48c7bb756d6652fb` |

---

## 5. Setup & Startup

```powershell
# 1. Create isolated virtual environment & install dependencies
cd services\local-photo-id
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# 2. Download & verify pretrained buffalo_l ONNX models locally (one-time setup)
.\.venv\Scripts\python.exe download_models.py

# 3. Start loopback-only CPU inference server (works fully offline afterwards)
.\start.ps1
```

Environment variables (optional; defaults in `.env.example`):
- `LOCAL_PHOTO_ID_URL="http://127.0.0.1:8091"`
- `LOCAL_PHOTO_ID_MODEL_DIR=""` (defaults to `services/local-photo-id/models/buffalo_l`)
- `LOCAL_PHOTO_ID_THRESHOLD="0.47"`

---

## 6. Empirical Threshold Calibration & Test Results

Executed offline via `services/local-photo-id/.venv/Scripts/python.exe services/local-photo-id/calibrate_and_test.py` (with `socket.create_connection` monkeypatched to fail if any network request were attempted):

- **Single-face portraits enrolled:** `8` valid portraits from `public/images/family/` (`6` older/stylized/small skipped with `422`, `1` group image `Muhammed_Zafar_Iqbal_gen3.jpg` rejected with `422 multiple_faces_detected`).
- **Genuine probes (`n = 69` accepted variants across 9 perturbations):**
  - `bright_1.35x`: min `0.8401`, mean `0.9221`, max `0.9691`
  - `low_light_0.55x`: min `0.8855`, mean `0.9659`, max `0.9864`
  - `shadow_gradient`: min `0.9288`, mean `0.9784`, max `0.9909`
  - `flip_horizontal`: min `0.8506`, mean `0.9435`, max `0.9709`
  - `roll_minus_12`: min `0.9478`, mean `0.9835`, max `0.9954`
  - `roll_plus_12`: min `0.7288`, mean `0.9519`, max `0.9938`
  - `yaw_left`: min `0.9060`, mean `0.9673`, max `0.9829`
  - `yaw_right`: min `0.9241`, mean `0.9656`, max `0.9786`
  - `crop_jpeg_q60`: min `0.8980`, mean `0.9733`, max `0.9924`
  - Overall genuine range: **min `0.7288`, median `0.9766`, max `0.9954`** (3 variants rejected by quality/detection gates).
- **Impostor pairs (`n = 28` distinct pairs, including genetically related family members):**
  - Overall impostor range: **min `-0.1269`, mean `0.0537`, max `0.2077`** (highest: `Faizur_Rahman_Ahmed_gen2.jpg` ↔ `Humayun_ahmed_gen3.jpg` at `0.2077`).
- **Threshold sweep (`0.25–0.60`):** `FAR = 0.00%` (`0/28`) and `FRR = 0.00%` (`0/69`) across the tested range.
- **Calibrated default threshold:** **`0.47`** (midpoint between max impostor `0.2077` and min genuine `0.7288`, giving `+0.2623` margin above max impostor).
- **Quality & security rejections:** `zero_face_noise`, `multiple_faces_collage`, `heavy_blur`, `underexposed_dark`, `overexposed_white`, `image_too_small`, and `face_too_small` all returned `HTTP 422`.
- **Fail-closed check (empty model directory):** `GET /health` → `HTTP 503`, `POST /embed` → `HTTP 503`.

---

## 7. Security & Operational Limitations

1. **Non-commercial model license:** `buffalo_l` weights may not be deployed commercially without purchasing a commercial license from InsightFace.
2. **Real-world cross-session threshold:** Because the available test set contains one photo per person with synthetic lighting/pose perturbations, genuine scores are higher than typical real-world cross-year / cross-camera photos. Re-calibrate `LOCAL_PHOTO_ID_THRESHOLD` once you have multi-photo genuine sets.
3. **1-to-1 owner-scoped verification:** Both `POST /api/emergency-bridge/photo-enroll` and `POST /api/emergency-bridge/photo-identify` require an authenticated session and match strictly against the owner's explicitly consented card (`aiPhotoIdEnabled && aiPhotoIdConsentDate`).
4. **No liveness / anti-spoofing:** Printed photos or screen replays are not blocked (no presentation-attack detection model is loaded).
5. **Legacy raw-image keys:** Any card pointing to a legacy `.jpg`/`.png`/`.webp` key returns `400 photoReferenceReenrollRequired` until re-enrolled as an encrypted `.emb.json` template.
6. **Deprecation warning:** `insightface 2.2` emits a harmless scikit-image `FutureWarning` on `tform.estimate(lmk, dst)` during alignment.
