require("dotenv/config");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
if (!/^[0-9a-fA-F]{64}$/.test(process.env.VAULT_ENCRYPTION_KEY || "")) {
  throw new Error("VAULT_ENCRYPTION_KEY (64 hex chars) is required in .env");
}

const db = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL) });
const ROLLBACK = Symbol("rollback verification");

function encryptTestNote(text) {
  const key = Buffer.from(process.env.VAULT_ENCRYPTION_KEY, "hex");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return {
    noteCiphertext: enc.toString("base64"),
    noteIv: iv.toString("hex"),
    noteAuthTag: cipher.getAuthTag().toString("hex"),
  };
}

function decryptTestNote(enc) {
  const key = Buffer.from(process.env.VAULT_ENCRYPTION_KEY, "hex");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(enc.noteIv, "hex"));
  decipher.setAuthTag(Buffer.from(enc.noteAuthTag, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(enc.noteCiphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

async function main() {
  const newModels = [
    "deathVault",
    "vaultRoleAssignment",
    "vaultItem",
    "vaultItemRecipient",
    "vaultAttachment",
    "vaultReleaseCase",
    "vaultVerificationVote",
    "vaultManualReleaseVote",
    "vaultReportCooldown",
    "vaultAuditLog",
    "memorialProfile",
    "memorialEntry",
    "memorialMedia",
    "memorialVerifier",
    "memorialPassingReport",
    "memorialVerificationVote",
    "memorialCandle",
    "memorialTribute",
    "memorialAuditEvent",
  ];
  const extraModels = ["familyEvent", "celebrationWish", "emergencyBridgeCard", "emergencyBridgeLog", "emergencyAlert", "friendConnection"];
  const allTracked = [...newModels, ...extraModels];

  const beforeCounts = await Promise.all(allTracked.map((m) => db[m].count()));

  // 1. Crypto round-trip check
  const sampleSecret = "Private bilingual note — আমার গোপন নোট ২০২৬";
  const encrypted = encryptTestNote(sampleSecret);
  assert.equal(decryptTestNote(encrypted), sampleSecret, "AES-256-GCM round-trip must match");
  assert.notEqual(encrypted.noteCiphertext, sampleSecret, "ciphertext must not contain plaintext");

  const pinSalt = crypto.randomBytes(16).toString("hex");
  const pinDerived = crypto.scryptSync("4829", pinSalt, 64);
  const pinCheck = crypto.scryptSync("4829", pinSalt, 64);
  assert.equal(crypto.timingSafeEqual(pinDerived, pinCheck), true, "scrypt PIN verify must match");

  // 2. Full relational DB integrity checks inside a rolled-back transaction
  try {
    await db.$transaction(async (tx) => {
      const s = crypto.randomUUID().slice(0, 8);
      const owner = await tx.user.create({
        data: { email: `api-owner-${s}@example.invalid`, displayName: "Test Owner" },
      });
      const ben = await tx.user.create({
        data: { email: `api-ben-${s}@example.invalid`, displayName: "Test Beneficiary" },
      });
      const ver1 = await tx.user.create({
        data: { email: `api-v1-${s}@example.invalid`, displayName: "Test Verifier 1" },
      });
      const ver2 = await tx.user.create({
        data: { email: `api-v2-${s}@example.invalid`, displayName: "Test Verifier 2" },
      });
      const space = await tx.familySpace.create({
        data: { name: `Verify Space ${s}`, ownerId: owner.id },
      });

      // Death Vault + COI unique constraints + attachments + release case + votes + cooldown + audit
      const vault = await tx.deathVault.create({
        data: {
          ownerUserId: owner.id,
          spaceId: space.id,
          title: "Private Legacy Vault",
          accessKeyHash: crypto.createHash("sha256").update(`KEY-${s}`).digest("hex"),
          accessKeyHint: "••••-TEST",
        },
      });
      await tx.vaultRoleAssignment.create({
        data: { vaultId: vault.id, userId: ben.id, role: "BENEFICIARY" },
      });
      await assert.rejects(
        tx.vaultRoleAssignment.create({
          data: { vaultId: vault.id, userId: ben.id, role: "TRUSTED_VERIFIER" },
        }),
        "same user must not be both BENEFICIARY and TRUSTED_VERIFIER"
      );
      await tx.vaultRoleAssignment.create({
        data: { vaultId: vault.id, userId: ver1.id, role: "TRUSTED_VERIFIER" },
      });

      const item = await tx.vaultItem.create({
        data: {
          vaultId: vault.id,
          title: "Property Deed Note",
          category: "PROPERTY",
          priority: "ESTATE",
          ...encrypted,
          keyVersion: 1,
          releaseRule: "VERIFIED",
        },
      });
      await tx.vaultItemRecipient.create({
        data: { itemId: item.id, beneficiaryUserId: ben.id },
      });
      await assert.rejects(
        tx.vaultItemRecipient.create({
          data: { itemId: item.id, beneficiaryUserId: ben.id },
        }),
        "duplicate recipient must be rejected"
      );
      await tx.vaultAttachment.create({
        data: {
          itemId: item.id,
          originalName: "deed.pdf",
          mimeType: "application/pdf",
          sizeBytes: 1024,
          storageKey: `${crypto.randomUUID()}.pdf`,
          sha256: crypto.createHash("sha256").update("pdf").digest("hex"),
        },
      });
      const rc = await tx.vaultReleaseCase.create({
        data: { vaultId: vault.id, status: "VERIFYING", reporterUserId: ben.id },
      });
      await tx.vaultVerificationVote.create({
        data: { releaseCaseId: rc.id, verifierUserId: ver1.id, decision: "ACCEPTED" },
      });
      await assert.rejects(
        tx.vaultVerificationVote.create({
          data: { releaseCaseId: rc.id, verifierUserId: ver1.id, decision: "REJECTED" },
        }),
        "duplicate verifier vote must be rejected"
      );
      await tx.vaultManualReleaseVote.create({
        data: { itemId: item.id, verifierUserId: ver1.id },
      });
      await tx.vaultReportCooldown.create({
        data: {
          vaultId: vault.id,
          reporterUserId: ben.id,
          cooldownUntil: new Date(Date.now() + 86400000),
        },
      });
      await tx.vaultAuditLog.create({
        data: { vaultId: vault.id, actorUserId: owner.id, actionKey: "audit.vaultCreated" },
      });

      // Digital Memorial + unique verifier/candle/vote constraints
      const memorial = await tx.memorialProfile.create({
        data: {
          ownerUserId: owner.id,
          spaceId: space.id,
          displayName: "Test Owner Archive",
          publishMemorial: false,
          autoPostToFamily: false,
          allowAiCompanion: false,
        },
      });
      const entry = await tx.memorialEntry.create({
        data: {
          profileId: memorial.id,
          category: "NOTES",
          title: "Childhood Memory",
          summary: "Growing up near the river.",
          visibility: "PRIVATE",
          allowAi: false,
        },
      });
      await tx.memorialMedia.create({
        data: {
          entryId: entry.id,
          kind: "IMAGE",
          fileName: "river.jpg",
          mimeType: "image/jpeg",
          sizeBytes: 2048,
          storageKey: `${crypto.randomUUID()}.jpg`,
          sha256: crypto.createHash("sha256").update("jpg").digest("hex"),
        },
      });
      await tx.memorialVerifier.create({
        data: { profileId: memorial.id, userId: ver1.id },
      });
      await tx.memorialVerifier.create({
        data: { profileId: memorial.id, userId: ver2.id },
      });
      await assert.rejects(
        tx.memorialVerifier.create({
          data: { profileId: memorial.id, userId: ver1.id },
        }),
        "duplicate memorial verifier must be rejected"
      );
      const report = await tx.memorialPassingReport.create({
        data: { profileId: memorial.id, reporterUserId: ben.id, status: "VERIFYING" },
      });
      await tx.memorialVerificationVote.create({
        data: { reportId: report.id, verifierUserId: ver1.id, decision: "ACCEPTED" },
      });
      await tx.memorialCandle.create({
        data: { profileId: memorial.id, userId: ben.id },
      });
      await assert.rejects(
        tx.memorialCandle.create({
          data: { profileId: memorial.id, userId: ben.id },
        }),
        "one candle per user per memorial must be enforced"
      );
      await tx.memorialTribute.create({
        data: { profileId: memorial.id, authorUserId: ben.id, message: "Always remembered." },
      });
      await tx.memorialAuditEvent.create({
        data: { profileId: memorial.id, actorUserId: owner.id, actionKey: "audit.archiveCreated" },
      });

      // Events coOrganizersJson + Wishes
      const ev = await tx.familyEvent.create({
        data: {
          spaceId: space.id,
          organizerId: owner.id,
          name: "Verify Dinner",
          startAt: new Date(),
          endAt: new Date(Date.now() + 3600000),
          coOrganizersJson: [ver1.id],
        },
      });
      assert.deepEqual(ev.coOrganizersJson, [ver1.id]);
      await tx.celebrationWish.create({
        data: { spaceId: space.id, fromUserId: owner.id, targetName: "Ben", message: "Happy Birthday!" },
      });

      // EmergencyBridgeCard + Log + Alert
      const card = await tx.emergencyBridgeCard.create({
        data: {
          spaceId: space.id,
          ownerUserId: owner.id,
          personName: "Owner",
          token: `eb-ver-${s}`,
          emergencyContactName: "Ben",
          emergencyContactPhone: "+8801700000000",
        },
      });
      await tx.emergencyBridgeLog.create({
        data: { cardId: card.id, eventType: "gps_alert", source: "qr_scan" },
      });
      await tx.emergencyAlert.create({
        data: { spaceId: space.id, authorId: owner.id, title: "Test alert", description: "Test" },
      });

      // Cascade delete check: deleting FamilySpace clears vault + memorial + bridge + event
      await tx.familySpace.delete({ where: { id: space.id } });
      assert.equal(await tx.deathVault.count({ where: { id: vault.id } }), 0);
      assert.equal(await tx.memorialProfile.count({ where: { id: memorial.id } }), 0);
      assert.equal(await tx.emergencyBridgeCard.count({ where: { id: card.id } }), 0);
      assert.equal(await tx.familyEvent.count({ where: { id: ev.id } }), 0);

      throw ROLLBACK;
    });
  } catch (error) {
    if (error !== ROLLBACK) throw error;
  }

  const afterCounts = await Promise.all(allTracked.map((m) => db[m].count()));
  assert.deepEqual(afterCounts, beforeCounts, "verification must leave DB row counts unchanged");

  console.log(`ALL ${newModels.length} NEW TABLES + ${extraModels.length} UPDATED MODULES VERIFIED!`);
  console.log(`Crypto AES-256-GCM + scrypt PIN: PASS`);
  console.log(`Row counts before/after: ${beforeCounts.reduce((a, b) => a + b, 0)}/${afterCounts.reduce((a, b) => a + b, 0)}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
