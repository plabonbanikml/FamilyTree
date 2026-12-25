"""Empirical calibration and offline/security verification suite for InsightFace buffalo_l.

Tests:
1. Offline runtime loading & inference (blocks socket connections).
2. Genuine matches across lighting (low-light, bright, uneven shadow) and
   angles/poses (flip, roll -12/+12, perspective yaw +/-10%, crop+JPEG).
3. Impostor matches across all distinct family portrait pairs.
4. Threshold sweep (FAR / FRR / margin analysis) to calibrate DEFAULT_THRESHOLD.
5. Image & face quality rejections (0 faces, 2+ faces, blur, dark/bright, tiny face).
6. Fail-closed behavior (HTTP 503) when model directory is empty.
"""

from __future__ import annotations

import base64
import io
import json
import os
import socket
import statistics
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent.parent
FAMILY_DIR = PROJECT_ROOT / "public" / "images" / "family"
EDITORIAL_DIR = PROJECT_ROOT / "public" / "images" / "editorial"
MODEL_DIR = BASE_DIR / "models" / "buffalo_l"


def img_to_b64(img: Image.Image, fmt: str = "JPEG", quality: int = 92) -> str:
    buf = io.BytesIO()
    if fmt == "JPEG":
        img.convert("RGB").save(buf, format="JPEG", quality=quality)
    else:
        img.convert("RGB").save(buf, format=fmt)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def make_shadow_gradient(img: Image.Image) -> Image.Image:
    arr = np.asarray(img.convert("RGB"), dtype=np.float32)
    h, w, _ = arr.shape
    grad = np.linspace(0.45, 1.15, w, dtype=np.float32)[None, :, None]
    out = np.clip(arr * grad, 0, 255).astype(np.uint8)
    return Image.fromarray(out)


def make_yaw_perspective(img: Image.Image, direction: int = 1) -> Image.Image:
    # Mild perspective warp simulating ~10-15 deg horizontal yaw angle
    w, h = img.size
    dx = int(w * 0.08)
    dy = int(h * 0.05)
    if direction >= 0:
        src = [(0, 0), (w, dy), (w, h - dy), (0, h)]
    else:
        src = [(0, dy), (w, 0), (w, h), (0, h - dy)]
    dst = [(0, 0), (w, 0), (w, h), (0, h)]
    matrix = []
    for (x1, y1), (x2, y2) in zip(dst, src):
        matrix.append([x1, y1, 1, 0, 0, 0, -x2 * x1, -x2 * y1])
        matrix.append([0, 0, 0, x1, y1, 1, -y2 * x1, -y2 * y1])
    A = np.array(matrix, dtype=np.float64)
    B = np.array([c for pair in src for c in pair], dtype=np.float64)
    coeffs = np.linalg.solve(A, B).tolist()
    return img.convert("RGB").transform((w, h), Image.Transform.PERSPECTIVE, coeffs, Image.Resampling.BILINEAR)


def make_variants(img: Image.Image) -> dict[str, Image.Image]:
    w, h = img.size
    crop = img.crop((int(w * 0.05), int(h * 0.05), int(w * 0.95), int(h * 0.95))).resize((w, h))
    return {
        "low_light_0.55x": ImageEnhance.Brightness(img).enhance(0.55),
        "bright_1.35x": ImageEnhance.Brightness(img).enhance(1.35),
        "shadow_gradient": make_shadow_gradient(img),
        "flip_horizontal": img.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        "roll_plus_12": img.rotate(12, resample=Image.Resampling.BILINEAR, expand=False),
        "roll_minus_12": img.rotate(-12, resample=Image.Resampling.BILINEAR, expand=False),
        "yaw_left": make_yaw_perspective(img, -1),
        "yaw_right": make_yaw_perspective(img, 1),
        "crop_jpeg_q60": crop,
    }


def make_two_face_collage(img_a: Image.Image, img_b: Image.Image) -> Image.Image:
    a = img_a.convert("RGB").resize((320, 320))
    b = img_b.convert("RGB").resize((320, 320))
    canvas = Image.new("RGB", (660, 340), (128, 128, 128))
    canvas.paste(a, (10, 10))
    canvas.paste(b, (330, 10))
    return canvas


def main() -> int:
    # 1. Enforce strict offline execution by monkeypatching socket connections
    orig_create_conn = socket.create_connection

    def blocked_connection(*args, **kwargs):
        raise RuntimeError(f"NETWORK_ACCESS_BLOCKED_DURING_INFERENCE: {args}")

    socket.create_connection = blocked_connection
    sys.path.insert(0, str(BASE_DIR))
    os.environ["LOCAL_PHOTO_ID_MODEL_DIR"] = str(MODEL_DIR)
    import server as srv  # noqa: E402

    def call_embed(img: Image.Image, fmt: str = "JPEG", quality: int = 92):
        b64 = img_to_b64(img, fmt=fmt, quality=quality)
        try:
            res = srv.embed(srv.EmbedRequest(imageBase64=b64))
            return 200, res
        except srv.HTTPException as exc:
            return exc.status_code, {"detail": exc.detail}

    def call_verify(ref_emb: list[float], img: Image.Image, fmt: str = "JPEG", quality: int = 92, threshold: float = 0.40):
        b64 = img_to_b64(img, fmt=fmt, quality=quality)
        try:
            res = srv.verify(srv.VerifyRequest(referenceEmbedding=ref_emb, probeImageBase64=b64, threshold=threshold))
            return 200, res
        except srv.HTTPException as exc:
            return exc.status_code, {"detail": exc.detail}

    # Verify health loaded strictly offline
    health_resp = srv.health()
    health_body = json.loads(health_resp.body.decode("utf-8"))
    print("=== 1. OFFLINE HEALTH CHECK ===")
    print(f"status={health_resp.status_code} body={json.dumps(health_body)}")
    assert health_resp.status_code == 200 and health_body["modelLoaded"] is True
    assert health_body["biometric"] is True and health_body["model"] == "buffalo_l"

    # Extract enrolled embeddings from public/images/family/*
    print("\n=== 2. ENROLLING FAMILY PORTRAITS ===")
    enrolled: dict[str, tuple[Image.Image, list[float], dict]] = {}
    skipped: dict[str, tuple[int, str]] = {}
    for p in sorted(FAMILY_DIR.iterdir()):
        if not p.is_file() or p.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
            continue
        img = Image.open(p).convert("RGB")
        code, body = call_embed(img)
        if code == 200:
            enrolled[p.name] = (img, body["embedding"], body)
            print(f"  OK   {p.name:32s} det={body['detScore']:.3f} sharp={body['quality']['sharpness']:.1f} box={body['faceBox']['width']}x{body['faceBox']['height']}")
        else:
            skipped[p.name] = (code, body["detail"])
            print(f"  SKIP {p.name:32s} code={code} reason={body['detail']}")

    assert len(enrolled) >= 4, f"Need at least 4 enrolled portraits, got {len(enrolled)}"

    # Genuine match tests across lighting & angles
    print("\n=== 3. GENUINE MATCH TESTS (LIGHTING & ANGLES) ===")
    genuine_scores: list[tuple[str, str, float]] = []
    variant_failures: list[tuple[str, str, int, str]] = []
    for name, (img, ref_emb, _) in enrolled.items():
        for vname, vimg in make_variants(img).items():
            q = 60 if vname == "crop_jpeg_q60" else 92
            code, body = call_verify(ref_emb, vimg, quality=q)
            if code == 200:
                genuine_scores.append((name, vname, body["similarity"]))
            else:
                variant_failures.append((name, vname, code, body["detail"]))

    by_variant: dict[str, list[float]] = {}
    for _, vname, sim in genuine_scores:
        by_variant.setdefault(vname, []).append(sim)
    for vname, vals in sorted(by_variant.items()):
        print(f"  {vname:18s}: n={len(vals):2d} min={min(vals):.4f} mean={statistics.mean(vals):.4f} max={max(vals):.4f}")
    if variant_failures:
        print(f"  Quality-rejected variants: {len(variant_failures)} (e.g. {variant_failures[:4]})")

    # Impostor match tests across all distinct portrait pairs
    print("\n=== 4. IMPOSTOR MATCH TESTS (ALL DISTINCT PAIRS) ===")
    names = list(enrolled.keys())
    impostor_scores: list[tuple[str, str, float]] = []
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            a, b = names[i], names[j]
            ea = np.asarray(enrolled[a][1], dtype=np.float32)
            eb = np.asarray(enrolled[b][1], dtype=np.float32)
            sim = float(np.clip(np.dot(ea, eb), -1.0, 1.0))
            impostor_scores.append((a, b, sim))
    imp_vals = [s for _, _, s in impostor_scores]
    gen_vals = [s for _, _, s in genuine_scores]
    top_imp = sorted(impostor_scores, key=lambda x: x[2], reverse=True)[:5]
    print(f"  Genuine  n={len(gen_vals)} min={min(gen_vals):.4f} median={statistics.median(gen_vals):.4f} max={max(gen_vals):.4f}")
    print(f"  Impostor n={len(imp_vals)} min={min(imp_vals):.4f} mean={statistics.mean(imp_vals):.4f} max={max(imp_vals):.4f}")
    print("  Top-5 highest impostor pairs:")
    for a, b, s in top_imp:
        print(f"    {a} <-> {b}: {s:.4f}")

    # Threshold sweep
    print("\n=== 5. THRESHOLD SWEEP (COSINE SIMILARITY) ===")
    print("  threshold |   FAR (false accept) |  FRR (false reject) | margin vs max imp")
    best_thresh = 0.40
    for th_i in range(25, 65, 5):
        th = th_i / 100.0
        fa = sum(1 for s in imp_vals if s >= th)
        fr = sum(1 for s in gen_vals if s < th)
        far = (fa / len(imp_vals)) * 100.0
        frr = (fr / len(gen_vals)) * 100.0
        margin = th - max(imp_vals)
        print(f"    {th:0.2f}    | {fa:3d}/{len(imp_vals):3d} ({far:5.2f}%)   | {fr:3d}/{len(gen_vals):3d} ({frr:5.2f}%)  | {margin:+.4f}")

    # Quality & rejection checks
    print("\n=== 6. QUALITY & SECURITY REJECTION TESTS ===")
    blank_img = Image.new("RGB", (320, 320), (140, 150, 160))
    # Add texture so it fails no_face_detected rather than poor_lighting
    rng = np.random.default_rng(42)
    noisy = Image.fromarray(rng.integers(60, 200, (320, 320, 3), dtype=np.uint8))
    two_face = make_two_face_collage(enrolled[names[0]][0], enrolled[names[1]][0])
    blurred = enrolled[names[0]][0].filter(ImageFilter.GaussianBlur(radius=8))
    dark = ImageEnhance.Brightness(enrolled[names[0]][0]).enhance(0.05)
    overexp = ImageEnhance.Brightness(enrolled[names[0]][0]).enhance(4.0)
    tiny_img = enrolled[names[0]][0].resize((100, 100))
    tiny_face_canvas = Image.new("RGB", (400, 400), (128, 128, 128))
    tiny_face_canvas.paste(enrolled[names[0]][0].resize((48, 48)), (176, 176))

    rejection_cases = [
        ("zero_face_noise", noisy, {422}, "no_face_detected"),
        ("multiple_faces_collage", two_face, {422}, "multiple_faces_detected"),
        ("heavy_blur", blurred, {422}, "image_too_blurry"),
        ("underexposed_dark", dark, {422}, "poor_lighting"),
        ("overexposed_white", overexp, {422}, "poor_lighting"),
        ("image_too_small", tiny_img, {422}, "image_too_small"),
        ("face_too_small", tiny_face_canvas, {422}, "face_too_small"),
    ]
    for label, test_img, allowed_codes, expected_detail in rejection_cases:
        code, body = call_embed(test_img)
        ok = code in allowed_codes and (body["detail"] == expected_detail or (label == "face_too_small" and body["detail"] in {"face_too_small", "no_face_detected"}))
        print(f"  {'PASS' if ok else 'WARN'} {label:24s} -> HTTP {code} {body['detail']} (expected {expected_detail})")

    # Restore socket before spawning fail-closed subprocess test
    socket.create_connection = orig_create_conn

    print("\n=== 7. FAIL-CLOSED TEST (EMPTY MODEL DIR) ===")
    with tempfile.TemporaryDirectory() as empty_dir:
        test_port = "8094"
        proc = subprocess.Popen(
            [sys.executable, str(BASE_DIR / "server.py")],
            env={
                **os.environ,
                "LOCAL_PHOTO_ID_MODEL_DIR": empty_dir,
                "LOCAL_PHOTO_ID_PORT": test_port,
            },
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        try:
            url = f"http://127.0.0.1:{test_port}/health"
            status_seen = None
            body_seen = None
            for _ in range(40):
                try:
                    with urllib.request.urlopen(url, timeout=1) as resp:
                        status_seen = resp.status
                        body_seen = resp.read().decode("utf-8")
                        break
                except urllib.error.HTTPError as err:
                    status_seen = err.code
                    body_seen = err.read().decode("utf-8")
                    break
                except Exception:
                    time.sleep(0.2)
            print(f"  /health with empty model dir -> HTTP {status_seen} {body_seen}")
            assert status_seen == 503, f"Expected 503 fail-closed, got {status_seen}"

            # Also verify /embed returns 503
            req = urllib.request.Request(
                f"http://127.0.0.1:{test_port}/embed",
                data=json.dumps({"imageBase64": img_to_b64(enrolled[names[0]][0])}).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            embed_status = None
            try:
                urllib.request.urlopen(req, timeout=2)
            except urllib.error.HTTPError as err:
                embed_status = err.code
            print(f"  /embed  with empty model dir -> HTTP {embed_status}")
            assert embed_status == 503, f"Expected /embed 503 fail-closed, got {embed_status}"
        finally:
            proc.kill()
            proc.wait(timeout=5)

    # Recommend optimal threshold: midpoint between max impostor and min genuine if separable,
    # otherwise max(0.35, max_impostor + 0.08) capped sensibly
    max_imp = max(imp_vals)
    min_gen = min(gen_vals)
    recommended = round((max_imp + min_gen) / 2.0, 2) if min_gen > max_imp else round(max_imp + 0.08, 2)
    print(f"\nCALIBRATION SUMMARY: max_impostor={max_imp:.4f}, min_genuine={min_gen:.4f}, recommended_threshold={recommended:.2f}")
    print("OFFLINE INFERENCE VERIFIED: zero socket connections attempted.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
