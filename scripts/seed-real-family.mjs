import "dotenv/config";
import { createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const BASE_URL = process.env.BETTER_AUTH_URL || "http://localhost:3000";

function getDb() {
  const url = new URL(process.env.DATABASE_URL);
  const adapter = new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ""),
    connectionLimit: 5,
  });
  return new PrismaClient({ adapter });
}

async function ensureAuthUser(db, { name, email, password, dateOfBirth }) {
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    await db.user.update({ where: { id: existing.id }, data: { emailVerified: true } });
    return existing;
  }
  const res = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE_URL },
    body: JSON.stringify({ name, email, password, dateOfBirth }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Failed to register ${email}: ${res.status} ${JSON.stringify(body)}`);
  }
  const user = await db.user.findUnique({ where: { email } });
  if (!user) throw new Error(`User ${email} not found after sign-up`);
  await db.user.update({ where: { id: user.id }, data: { emailVerified: true, emailVerifiedAt: new Date() } });
  return user;
}

async function main() {
  const db = getDb();
  try {
    console.log("1. Creating real authenticated users via Better Auth...");
    const plabon = await ensureAuthUser(db, {
      name: "Plabon Rahman",
      email: "plabon@familytree.local",
      password: "Family@2026",
      dateOfBirth: "1999-05-14T00:00:00.000Z",
    });
    const amina = await ensureAuthUser(db, {
      name: "Amina Rahman",
      email: "amina@familytree.local",
      password: "Family@2026",
      dateOfBirth: "1972-03-10T00:00:00.000Z",
    });
    const rafiq = await ensureAuthUser(db, {
      name: "Rafiq Hasan",
      email: "rafiq@familytree.local",
      password: "Family@2026",
      dateOfBirth: "1968-08-22T00:00:00.000Z",
    });
    const nila = await ensureAuthUser(db, {
      name: "Nila Hasan",
      email: "nila@familytree.local",
      password: "Family@2026",
      dateOfBirth: "2002-11-05T00:00:00.000Z",
    });
    const tariq = await ensureAuthUser(db, {
      name: "Tariq Mahmud",
      email: "tariq@familytree.local",
      password: "Family@2026",
      dateOfBirth: "1998-02-19T00:00:00.000Z",
    });

    console.log("2. Upserting real Profile & Settings (no photos uploaded)...");
    await db.userProfile.upsert({
      where: { userId: plabon.id },
      update: {
        bio: "Software Engineering student building our family archive and connecting 4 generations.",
        location: "Dhaka, Bangladesh",
        occupation: "Software Engineering Student",
        education: "B.Sc. in Software Engineering",
        phone: "+880 1711-223344",
        visibleToFamily: true,
        showBirthday: true,
        showContact: true,
      },
      create: {
        userId: plabon.id,
        bio: "Software Engineering student building our family archive and connecting 4 generations.",
        location: "Dhaka, Bangladesh",
        occupation: "Software Engineering Student",
        education: "B.Sc. in Software Engineering",
        phone: "+880 1711-223344",
        visibleToFamily: true,
        showBirthday: true,
        showContact: true,
      },
    });
    await db.userSettings.upsert({
      where: { userId: plabon.id },
      update: {},
      create: { userId: plabon.id, familyInvitationAlerts: true, familyReviewAlerts: true },
    });

    console.log("3. Creating 4-generation FamilySpace (Ancestors + Parents + Self + Descendant)...");
    let space = await db.familySpace.findFirst({ where: { ownerId: plabon.id, name: "Rahman–Hasan Family" } });
    if (space) {
      await db.familySpace.delete({ where: { id: space.id } });
    }
    space = await db.familySpace.create({
      data: {
        name: "Rahman–Hasan Family",
        lang: "en",
        ownerId: plabon.id,
        memberships: {
          create: [
            { userId: plabon.id, role: "OWNER", status: "ACTIVE" },
            { userId: amina.id, role: "ADMIN", status: "ACTIVE" },
            { userId: rafiq.id, role: "MEMBER", status: "ACTIVE" },
            { userId: nila.id, role: "MEMBER", status: "ACTIVE" },
          ],
        },
      },
    });

    const createPerson = (data) =>
      db.person.create({
        data: {
          spaceId: space.id,
          createdById: plabon.id,
          status: "PUBLISHED",
          visibility: "FAMILY",
          lang: "en",
          ...data,
        },
      });

    // Gen 1 — Maternal & Paternal Grandparents (Ancestors)
    const jalal = await createPerson({ uid: "FT-RH-001", name: "Jalal Rahman", gender: "male", birthYear: 1944, biography: "Maternal grandfather (Nana), retired headmaster from Cumilla." });
    const mariam = await createPerson({ uid: "FT-RH-002", name: "Mariam Rahman", gender: "female", birthYear: 1948, biography: "Maternal grandmother (Nani), keeper of all family recipes." });
    const karim = await createPerson({ uid: "FT-RH-003", name: "Karim Hasan", gender: "male", birthYear: 1942, biography: "Paternal grandfather (Dada), civil engineer." });
    const salma = await createPerson({ uid: "FT-RH-004", name: "Salma Hasan", gender: "female", birthYear: 1946, biography: "Paternal grandmother (Dadi)." });

    // Gen 2 — Parents + Maternal Uncle (Mama)
    const aminaP = await createPerson({ uid: "FT-RH-005", name: "Amina Rahman", gender: "female", birthYear: 1972, linkedUserId: amina.id, biography: "Mother and family organizer." });
    const rafiqP = await createPerson({ uid: "FT-RH-006", name: "Rafiq Hasan", gender: "male", birthYear: 1968, linkedUserId: rafiq.id, biography: "Father, architect in Dhaka." });
    const kamalP = await createPerson({ uid: "FT-RH-007", name: "Kamal Rahman", gender: "male", birthYear: 1975, biography: "Maternal uncle (Mama), living in Chattogram." });

    // Gen 3 — Self + Sister
    const plabonP = await createPerson({ uid: "FT-RH-008", name: "Plabon Rahman", gender: "male", birthYear: 1999, linkedUserId: plabon.id, biography: "Family space creator." });
    const nilaP = await createPerson({ uid: "FT-RH-009", name: "Nila Hasan", gender: "female", birthYear: 2002, linkedUserId: nila.id, biography: "Younger sister, medical student." });

    // Gen 4 — Descendant (Child of Plabon)
    const ayaanP = await createPerson({ uid: "FT-RH-010", name: "Ayaan Rahman", gender: "male", birthYear: 2025, biography: "Youngest generation of the Rahman–Hasan family." });

    const rels = [
      // Partner links
      [jalal.id, mariam.id, "PARTNER"],
      [karim.id, salma.id, "PARTNER"],
      [aminaP.id, rafiqP.id, "PARTNER"],
      // Gen 1 -> Gen 2
      [jalal.id, aminaP.id, "PARENT"],
      [mariam.id, aminaP.id, "PARENT"],
      [jalal.id, kamalP.id, "PARENT"],
      [mariam.id, kamalP.id, "PARENT"],
      [karim.id, rafiqP.id, "PARENT"],
      [salma.id, rafiqP.id, "PARENT"],
      // Gen 2 -> Gen 3
      [aminaP.id, plabonP.id, "PARENT"],
      [rafiqP.id, plabonP.id, "PARENT"],
      [aminaP.id, nilaP.id, "PARENT"],
      [rafiqP.id, nilaP.id, "PARENT"],
      // Gen 3 -> Gen 4 (Descendant!)
      [plabonP.id, ayaanP.id, "PARENT"],
    ];

    for (const [fromPersonId, toPersonId, type] of rels) {
      await db.relationship.create({ data: { spaceId: space.id, fromPersonId, toPersonId, type } });
    }

    console.log("4. Seeding real Events, Social Posts, Friends, Messages, Emergency Feed & Bridge...");
    // Events
    await db.familyEvent.create({
      data: {
        spaceId: space.id,
        organizerId: plabon.id,
        name: "Friday Family Dinner at Dhanmondi",
        category: "gathering",
        mode: "planned",
        description: "Four generations gathering for lunch, old stories, and tea.",
        startAt: new Date("2026-12-18T13:00:00+06:00"),
        endAt: new Date("2026-12-18T18:00:00+06:00"),
        location: "Dhanmondi Road 9/A, Dhaka",
        budget: 15000,
        guests: {
          create: [
            { personId: plabonP.id, userId: plabon.id, guestName: "Plabon Rahman", rsvp: "going", partySize: 2 },
            { personId: aminaP.id, userId: amina.id, guestName: "Amina Rahman", rsvp: "going", partySize: 1 },
            { personId: rafiqP.id, userId: rafiq.id, guestName: "Rafiq Hasan", rsvp: "going", partySize: 1 },
            { personId: nilaP.id, userId: nila.id, guestName: "Nila Hasan", rsvp: "maybe", partySize: 1 },
            { personId: jalal.id, guestName: "Jalal Rahman", rsvp: "awaiting", partySize: 2 },
          ],
        },
        tasks: {
          create: [
            { title: "Order kacchi biryani & mishti doi", assigneeName: "Rafiq Hasan", dueDate: "2026-12-17", priority: "high", done: true },
            { title: "Arrange ground-floor seating for Nana & Nani", assigneeName: "Plabon Rahman", dueDate: "2026-12-18", priority: "high", done: false },
          ],
        },
        expenses: {
          create: [
            { name: "Catering advance", category: "food", amount: 6500, paidByName: "Rafiq Hasan", status: "paid" },
          ],
        },
        contributions: {
          create: [
            { memberName: "Rafiq Hasan", amount: 8000, status: "paid" },
            { memberName: "Plabon Rahman", amount: 4000, status: "paid" },
          ],
        },
        polls: {
          create: [
            {
              question: "Which dessert should we serve after lunch?",
              optionsJson: [
                { id: "opt-1", label: "Bogura Mishti Doi", votes: [amina.id] },
                { id: "opt-2", label: "Homemade Payesh", votes: [rafiq.id] },
              ],
              voterIdsJson: [amina.id, rafiq.id],
              closed: false,
            },
          ],
        },
        comments: {
          create: [
            { authorId: amina.id, text: "Everyone please try to arrive before 1:30 PM!" },
          ],
        },
      },
    });

    await db.familyEvent.create({
      data: {
        spaceId: space.id,
        organizerId: amina.id,
        name: "Mariam Rahman's Birthday Tea",
        category: "birthday",
        mode: "simple",
        description: "Warm afternoon tea and cake for Nani.",
        startAt: new Date("2026-12-24T16:30:00+06:00"),
        endAt: new Date("2026-12-24T19:00:00+06:00"),
        location: "Rahman Residence",
        budget: 4000,
        guests: {
          create: [
            { personId: plabonP.id, userId: plabon.id, guestName: "Plabon Rahman", rsvp: "going", partySize: 1 },
            { personId: aminaP.id, userId: amina.id, guestName: "Amina Rahman", rsvp: "going", partySize: 1 },
          ],
        },
      },
    });

    // Social Feed
    await db.socialPost.create({
      data: {
        spaceId: space.id,
        authorId: plabon.id,
        content: "Welcome to our real Rahman–Hasan Family space! All four generations are now connected on our Family Tree—feel free to upload your profile photos and share family updates here.",
        category: "family",
        visibility: "family",
        reactions: { create: [{ userId: amina.id, kind: "heart" }, { userId: nila.id, kind: "heart" }] },
        comments: { create: [{ authorId: amina.id, text: "So happy to see Nana, Nani, Dada, and Dadi all together here!" }] },
      },
    });
    await db.socialPost.create({
      data: {
        spaceId: space.id,
        authorId: amina.id,
        content: "Preparing for Friday's family lunch—please vote on the dessert poll inside the Events tab.",
        category: "family",
        visibility: "family",
      },
    });

    // Friends
    await db.friendConnection.upsert({
      where: { requesterId_addresseeId: { requesterId: tariq.id, addresseeId: plabon.id } },
      update: { status: "ACCEPTED" },
      create: { requesterId: tariq.id, addresseeId: plabon.id, status: "ACCEPTED" },
    });
    await db.friendConnection.upsert({
      where: { requesterId_addresseeId: { requesterId: nila.id, addresseeId: plabon.id } },
      update: { status: "PENDING" },
      create: { requesterId: nila.id, addresseeId: plabon.id, status: "PENDING" },
    });

    // Messages (Direct thread with Amina + Family Group)
    const directPair = [plabon.id, amina.id].sort().join(":");
    const directKey = createHash("sha256").update(`${space.id}:${directPair}`).digest("hex");
    await db.chatThread.create({
      data: {
        spaceId: space.id,
        kind: "DIRECT",
        directKey,
        createdById: plabon.id,
        lastMessageAt: new Date(),
        participants: {
          create: [
            { userId: plabon.id, active: true },
            { userId: amina.id, active: true },
          ],
        },
        messages: {
          create: [
            { senderId: amina.id, body: "Assalamu alaikum Plabon! Have you checked Nana's Emergency QR card?" },
            { senderId: plabon.id, body: "Walaikum assalam Ammu, yes! It's active and saved in our database." },
          ],
        },
      },
    });
    await db.chatThread.create({
      data: {
        spaceId: space.id,
        kind: "GROUP",
        title: "Rahman–Hasan Family Group",
        createdById: plabon.id,
        lastMessageAt: new Date(),
        participants: {
          create: [
            { userId: plabon.id, active: true },
            { userId: amina.id, active: true },
            { userId: rafiq.id, active: true },
            { userId: nila.id, active: true },
          ],
        },
        messages: {
          create: [
            { senderId: rafiq.id, body: "Everyone please confirm your RSVP for Friday's dinner!" },
          ],
        },
      },
    });

    // Emergency Feed
    await db.emergencyAlert.create({
      data: {
        spaceId: space.id,
        authorId: amina.id,
        title: "Nana (Jalal Rahman) — Cardiology Follow-Up Transport Needed",
        category: "transport",
        priority: "urgent",
        lifecycle: "active",
        description: "Need someone with a car to accompany Jalal Rahman to National Heart Foundation at 10:00 AM tomorrow and carry his previous ECG file.",
        location: "National Heart Foundation, Mirpur, Dhaka",
        bloodGroup: "O+",
        contactPhone: "+880 1711-223344",
        tasks: {
          create: [
            { title: "Drive Nana to hospital by 9:30 AM", status: "open" },
            { title: "Bring previous ECG & prescription folder", status: "claimed", volunteerId: nila.id, volunteerName: "Nila Hasan" },
          ],
        },
      },
    });

    // Emergency Bridge Cards
    await db.emergencyBridgeCard.create({
      data: {
        spaceId: space.id,
        ownerUserId: plabon.id,
        personName: "Plabon Rahman",
        relationLabel: "Self",
        token: "eb-plabon-2026",
        active: true,
        bloodGroup: "B+",
        allergies: "None known",
        medications: "None",
        medicalNotes: "Contact parents immediately in case of road emergency.",
        emergencyContactName: "Amina Rahman (Mother)",
        emergencyContactPhone: "+880 1711-223355",
      },
    });
    await db.emergencyBridgeCard.create({
      data: {
        spaceId: space.id,
        ownerUserId: plabon.id,
        personName: "Jalal Rahman",
        relationLabel: "Nana (Maternal Grandfather)",
        token: "eb-jalal-2026",
        active: true,
        bloodGroup: "O+",
        allergies: "Penicillin",
        medications: "Losartan 50mg (morning), Aspirin 75mg",
        medicalNotes: "Hypertension history. Keep calm and contact family immediately.",
        emergencyContactName: "Plabon Rahman (Grandson)",
        emergencyContactPhone: "+880 1711-223344",
      },
    });

    console.log("SEED_COMPLETE:", {
      primaryEmail: "plabon@familytree.local",
      spaceId: space.id,
      persons: 10,
      relationships: rels.length,
    });
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
