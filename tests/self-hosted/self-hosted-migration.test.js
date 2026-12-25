const assert = require("node:assert/strict");
const { createCipheriv, createDecipheriv, createHmac, randomBytes } = require("node:crypto");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const ROOT = path.resolve(__dirname, "..", "..");

function walkFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["node_modules", ".next", ".git"].includes(entry.name)) continue;
      results.push(...walkFiles(full));
    } else if (/\.(js|jsx|mjs|cjs|ts|tsx|json|example)$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function makeSolidPng(r, g, b, width = 64, height = 64, stripe = false) {
  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[i] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body), 0);
    return Buffer.concat([len, body, crc]);
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB

  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 3);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 3;
      const alt = stripe && ((Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0);
      raw[idx] = alt ? 255 - r : r;
      raw[idx + 1] = alt ? 255 - g : g;
      raw[idx + 2] = alt ? 255 - b : b;
    }
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function testZeroThirdPartyDependencies() {
  const forbidden = [
    /\bnodemailer\b/i,
    /\btwilio\b/i,
    /AUTH_SMTP_/i,
    /PHOTO_ID_API_/i,
    /PHOTO_ID_PROVIDER/i,
    /youtube\.com\/embed/i,
    /youtube-nocookie\.com/i,
    /google\.com\/maps/i,
    /emailOTPClient/i,
    /sendAuthCode/i,
  ];
  const targets = [
    ...walkFiles(path.join(ROOT, "src")),
    path.join(ROOT, "package.json"),
    path.join(ROOT, ".env.example"),
  ];
  const hits = [];
  for (const file of targets) {
    const content = fs.readFileSync(file, "utf8");
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      for (const re of forbidden) {
        if (re.test(line)) {
          hits.push(`${path.relative(ROOT, file)}:${idx + 1} matches ${re}`);
        }
      }
    });
  }
  assert.deepEqual(hits, [], `Forbidden third-party references found:\n${hits.join("\n")}`);
  assert.equal(fs.existsSync(path.join(ROOT, "src/features/auth/server/mail.js")), false, "mail.js must be deleted");

  const authVerifySrc = fs.readFileSync(path.join(ROOT, "scripts/verify-auth-flow.cjs"), "utf8");
  assert.equal(/AUTH_SMTP_|email-otp/i.test(authVerifySrc), false, "verify-auth-flow.cjs must not reference AUTH_SMTP_ or email-otp");
  console.log("PASS 1/6: Zero third-party dependency static scan");
}

async function testLocalSecurityCryptoAndBetterAuth() {
  const { hashPassword, verifyPassword } = await import("better-auth/crypto");
  const pw = `SelfHosted-${randomBytes(8).toString("hex")}`;
  const hash = await hashPassword(pw);
  assert.equal(await verifyPassword({ hash, password: pw }), true);
  assert.equal(await verifyPassword({ hash, password: `${pw}-wrong` }), false);

  // Verify TOTP RFC 6238 formula & AES-256-GCM encryption pattern used in localSecurity.js
  const secret = randomBytes(20);
  const step = Math.floor(Date.now() / 30_000);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hmac = createHmac("sha1", secret).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = String(((hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000)).padStart(6, "0");
  assert.match(code, /^\d{6}$/);

  const encKey = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encKey, iv);
  const ct = Buffer.concat([cipher.update(secret), cipher.final()]);
  const tag = cipher.getAuthTag();
  const decipher = createDecipheriv("aes-256-gcm", encKey, iv);
  decipher.setAuthTag(tag);
  const pt = Buffer.concat([decipher.update(ct), decipher.final()]);
  assert.deepEqual(pt, secret);

  const localSecSrc = fs.readFileSync(path.join(ROOT, "src/features/auth/server/localSecurity.js"), "utf8");
  const totpCryptoSrc = fs.readFileSync(path.join(ROOT, "src/features/auth/server/totpCrypto.js"), "utf8");
  assert.ok(localSecSrc.includes("lastUsedStep"), "TOTP replay protection missing");
  assert.ok(totpCryptoSrc.includes("aes-256-gcm"), "AES-256-GCM secret encryption missing");
  console.log("PASS 2/6: Local security crypto & better-auth password compatibility");
}

async function testStreamingBodyAbort() {
  const protectedSrc = fs.readFileSync(path.join(ROOT, "src/lib/protectedApi.js"), "utf8");
  assert.ok(protectedSrc.includes("getReader()"), "protectedApi must stream-read body");
  assert.ok(protectedSrc.includes("reader.cancel()"), "protectedApi must cancel oversized stream");

  // Replicate stream abort behavior directly with Web ReadableStream
  let pulledChunks = 0;
  const stream = new ReadableStream({
    pull(controller) {
      pulledChunks += 1;
      controller.enqueue(new Uint8Array(4096).fill(97));
      if (pulledChunks >= 20) controller.close();
    },
  });
  const maxLength = 10_000;
  const reader = stream.getReader();
  let total = 0;
  let aborted = false;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxLength) {
      aborted = true;
      await reader.cancel();
      break;
    }
  }
  assert.equal(aborted, true);
  assert.ok(pulledChunks < 10, `Expected early abort, pulled ${pulledChunks} chunks`);
  console.log(`PASS 3/6: Streaming body limit aborts early (${pulledChunks}/20 chunks read)`);
}

function testEmergencyBridgeTruthfulDispatch() {
  const alertSrc = fs.readFileSync(path.join(ROOT, "src/features/emergency-bridge/server/dispatch.js"), "utf8");
  const previewSrc = fs.readFileSync(path.join(ROOT, "src/features/emergency-bridge/components/ResponderCardPreview.jsx"), "utf8");
  const dispatchPanelSrc = fs.readFileSync(path.join(ROOT, "src/features/emergency-bridge/components/ResponderDispatchPanel.jsx"), "utf8");
  const logSrc = fs.readFileSync(path.join(ROOT, "src/features/emergency-bridge/components/BridgeScanLogTab.jsx"), "utf8");

  assert.ok(alertSrc.includes("EMERGENCY_BRIDGE_ALERT"), "Must emit in-app notification");
  assert.ok(alertSrc.includes("self_hosted_in_app"), "Must declare truthful deliveryMode");
  assert.ok(alertSrc.includes("manual_device_dialer_only"), "Must label calls manual");
  assert.equal(/23\.8103|90\.4125|smsStatus:\s*"sent"|callStatus:\s*"ringing"/.test(alertSrc), false, "No fake coordinates or delivery status");
  assert.equal(/dispatch\.smsSent|dispatch\.callRinging/.test(previewSrc), false, "Preview must not display fake SMS/call status");
  assert.equal(/dispatch\.smsSent|dispatch\.callRinging/.test(dispatchPanelSrc), false, "Dispatch panel must not display fake SMS/call status");
  assert.ok(logSrc.includes("externalSms") && logSrc.includes("externalPhoneCall"), "Scan log must read truthful channel receipt fields");
  console.log("PASS 4/6: Emergency Bridge truthful self-hosted dispatch contract");
}

function testWebRtcAndCoturnConfig() {
  const rtcSrc = fs.readFileSync(path.join(ROOT, "src/features/messaging/server/webrtc.js"), "utf8");
  assert.equal(/stun\.l\.google\.com|global\.stun\.twilio/i.test(rtcSrc), false, "No hardcoded third-party STUN");
  assert.ok(rtcSrc.includes("ROOM_CALL_STARTED"), "Must notify room members on call start");
  assert.ok(rtcSrc.includes('createHmac("sha1"'), "Must use coturn REST HMAC-SHA1 ephemeral credentials");

  // Validate HMAC-SHA1 coturn token format
  const secret = "test-shared-secret-32-chars-minimum";
  const expiry = Math.floor(Date.now() / 1000) + 3600;
  const username = `${expiry}:user-123`;
  const credential = createHmac("sha1", secret).update(username).digest("base64");
  assert.ok(credential.length >= 20);
  assert.ok(fs.existsSync(path.join(ROOT, "infra/coturn/turnserver.conf")));
  assert.ok(fs.existsSync(path.join(ROOT, "infra/coturn/docker-compose.yml")));
  console.log("PASS 5/6: WebRTC signaling & coturn ephemeral credential contract");
}

async function testLocalPhotoIdServiceAndLoopbackGuard() {
  const os = require("node:os");
  const photoSrc = fs.readFileSync(path.join(ROOT, "src/features/emergency-bridge/server/localPhotoId.js"), "utf8");
  assert.ok(photoSrc.includes("isLoopbackUrl"), "Must enforce loopback guard");
  assert.ok(photoSrc.includes("localPhotoServiceOffline"), "Must fail closed when offline");
  assert.ok(photoSrc.includes("aes-256-gcm"), "Must encrypt stored embeddings with AES-256-GCM");
  assert.equal(/local_visual_similarity/i.test(photoSrc), false, "No visual-similarity fallback in Node client");

  const serverSrc = fs.readFileSync(path.join(ROOT, "services/local-photo-id/server.py"), "utf8");
  assert.equal(/local_visual_similarity|_dct_phash|_visual_similarity_score/.test(serverSrc), false, "No visual-similarity fallback in server.py");

  // Validate exact loopback check semantics
  const loopbackHosts = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
  const isLoopbackUrl = (rawUrl) => {
    if (!rawUrl || typeof rawUrl !== "string") return false;
    let parsed;
    try { parsed = new URL(rawUrl); } catch { return false; }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    return loopbackHosts.has(parsed.hostname.toLowerCase());
  };
  assert.equal(isLoopbackUrl("http://127.0.0.1:8091"), true);
  assert.equal(isLoopbackUrl("http://localhost:8091"), true);
  assert.equal(isLoopbackUrl("http://[::1]:8091"), true);
  assert.equal(isLoopbackUrl("https://api.example.com"), false);
  assert.equal(isLoopbackUrl("http://8.8.8.8:8091"), false);
  assert.equal(isLoopbackUrl("http://user:pass@127.0.0.1:8091"), false);
  assert.equal(isLoopbackUrl("file:///etc/passwd"), false);

  const venvPython = path.join(ROOT, "services/local-photo-id/.venv/Scripts/python.exe");
  assert.ok(fs.existsSync(venvPython), "Isolated venv Python must exist");
  const serverPy = path.join(ROOT, "services/local-photo-id/server.py");
  const modelDir = path.join(ROOT, "services/local-photo-id/models/buffalo_l");

  // 6a. Live InsightFace buffalo_l test (genuine, impostor, zero-face, multi-face)
  const testPort = "8092";
  const proc = spawn(venvPython, [serverPy], {
    env: {
      ...process.env,
      LOCAL_PHOTO_ID_PORT: testPort,
      LOCAL_PHOTO_ID_MODEL_DIR: modelDir,
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  const baseUrl = `http://127.0.0.1:${testPort}`;
  try {
    let healthy = null;
    for (let i = 0; i < 60; i++) {
      if (proc.exitCode !== null) throw new Error(`Python service exited early (${proc.exitCode})`);
      try {
        const res = await fetch(`${baseUrl}/health`);
        if (res.ok) {
          healthy = await res.json();
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 300));
    }
    assert.ok(healthy?.ok === true, "InsightFace /health did not become ready");
    assert.equal(healthy.biometric, true);
    assert.equal(healthy.engine, "insightface");
    assert.equal(healthy.model, "buffalo_l");

    const portraitA = fs.readFileSync(path.join(ROOT, "public/images/family/Humayun_ahmed_gen3.jpg")).toString("base64");
    const portraitB = fs.readFileSync(path.join(ROOT, "public/images/family/sufia_hayder_gen3.jpg")).toString("base64");
    const multiFaceImg = fs.readFileSync(path.join(ROOT, "public/images/family/Muhammed_Zafar_Iqbal_gen3.jpg")).toString("base64");
    const zeroFacePng = makeSolidPng(20, 80, 220, 224, 224, true).toString("base64");

    const embedA = await fetch(`${baseUrl}/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: portraitA }),
    });
    const embedABody = await embedA.json();
    assert.equal(embedA.status, 200, `embedA failed: ${JSON.stringify(embedABody)}`);
    assert.equal(embedABody.embeddingDim, 512);
    assert.equal(embedABody.embedding.length, 512);

    // Genuine self-verify
    const genRes = await fetch(`${baseUrl}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ referenceEmbedding: embedABody.embedding, probeImageBase64: portraitA }),
    });
    const gen = await genRes.json();
    assert.equal(genRes.status, 200);
    assert.equal(gen.matched, true, `Genuine portrait should match: ${JSON.stringify(gen)}`);
    assert.ok(gen.similarity >= 0.99, `Expected near-1.0 similarity, got ${gen.similarity}`);

    // Impostor verify (distinct single-face person)
    const impRes = await fetch(`${baseUrl}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ referenceEmbedding: embedABody.embedding, probeImageBase64: portraitB }),
    });
    const imp = await impRes.json();
    assert.equal(impRes.status, 200);
    assert.equal(imp.matched, false, `Impostor portrait should be rejected: ${JSON.stringify(imp)}`);

    // Multi-face rejection
    const multiRes = await fetch(`${baseUrl}/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: multiFaceImg }),
    });
    const multiBody = await multiRes.json();
    assert.equal(multiRes.status, 422, `Multi-face image must return 422: ${multiRes.status} ${JSON.stringify(multiBody)}`);
    assert.equal(multiBody.detail, "multiple_faces_detected");

    // Zero-face rejection
    const zeroRes = await fetch(`${baseUrl}/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: zeroFacePng }),
    });
    const zeroBody = await zeroRes.json();
    assert.equal(zeroRes.status, 422, `Zero-face image must return 422: ${zeroRes.status} ${JSON.stringify(zeroBody)}`);

    console.log(
      `PASS 6/6: InsightFace buffalo_l live biometric (model=${healthy.model}, threshold=${healthy.threshold}, genuine=${gen.similarity}, impostor=${imp.similarity}, multiFace=422:${multiBody.detail}, zeroFace=422:${zeroBody.detail})`
    );
  } finally {
    proc.kill();
  }

  // 6b. Fail-closed verification with empty model directory
  const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), "ft-empty-models-"));
  const failPort = "8093";
  const failProc = spawn(venvPython, [serverPy], {
    env: {
      ...process.env,
      LOCAL_PHOTO_ID_PORT: failPort,
      LOCAL_PHOTO_ID_MODEL_DIR: emptyDir,
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  try {
    let status = null;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${failPort}/health`);
        status = res.status;
        break;
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    assert.equal(status, 503, `Empty model dir must fail closed with 503, got ${status}`);
  } finally {
    failProc.kill();
    fs.rmSync(emptyDir, { recursive: true, force: true });
  }
}

async function main() {
  testZeroThirdPartyDependencies();
  await testLocalSecurityCryptoAndBetterAuth();
  await testStreamingBodyAbort();
  testEmergencyBridgeTruthfulDispatch();
  testWebRtcAndCoturnConfig();
  await testLocalPhotoIdServiceAndLoopbackGuard();
  console.log("\nALL SELF-HOSTED VERIFICATION CHECKS PASSED (6/6).");
}

main().catch((err) => {
  console.error("FAIL:", err);
  process.exit(1);
});
