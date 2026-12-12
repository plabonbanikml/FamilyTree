require("dotenv/config");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { spawn } = require("node:child_process");
const { join } = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");
const { chromium } = require("playwright-core");
const bnMessages = require("../messages/bn.json");

const ROOT = join(__dirname, "..");
const BASE = process.env.AUTH_VERIFY_BASE_URL || "http://localhost:3010";
const email = `auth-check-${randomUUID()}@example.invalid`;
const secondEmail = `profile-other-${randomUUID()}@example.invalid`;
const password = `Test-${randomUUID()}-pass`;
const db = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL) });

async function api(path, body, cookie, method = body ? "POST" : "GET") {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: { origin: BASE, ...(body ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data;
  try { data = await response.json(); } catch { data = null; }
  return { status: response.status, data, cookie: response.headers.get("set-cookie") };
}

async function waitForServer(child) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`Next.js exited: ${child.exitCode}`);
    try {
      const [authReady, treeReady, notificationsReady] = await Promise.all([
        fetch(`${BASE}/api/auth/get-session`), fetch(`${BASE}/family-tree`), fetch(`${BASE}/notifications`),
      ]);
      if (authReady.ok && treeReady.ok && notificationsReady.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Next.js did not become ready");
}

async function main() {
  assert.ok(process.env.DATABASE_URL && process.env.BETTER_AUTH_SECRET, "local auth environment is required");
  let createdSpaceId;
  let revokedUserId;
  const child = process.env.AUTH_VERIFY_BASE_URL ? null : spawn(process.execPath, [join(ROOT, "node_modules/next/dist/bin/next"), "dev", "--port", "3010"], {
    cwd: ROOT,
    env: { ...process.env, AUTH_VERIFY_DIST_DIR: "1", BETTER_AUTH_URL: BASE, AUTH_SMTP_HOST: "", AUTH_SMTP_FROM: "" },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  let serverOutput = "";
  for (const stream of child ? [child.stdout, child.stderr] : []) stream.on("data", (chunk) => {
    serverOutput = (serverOutput + chunk.toString()).slice(-3000);
  });
  try {
    try { if (child) await waitForServer(child); }
    catch (error) { throw new Error(`${error.message}\n${serverOutput}`); }
    assert.equal((await api("/api/family-spaces")).status, 401);
    assert.equal((await api("/api/family-invitations")).status, 401);
    assert.equal((await api("/api/notifications")).status, 401);
    assert.equal((await api("/api/notifications/read-all", {}, null)).status, 401);
    assert.equal((await api("/api/profile")).status, 401);
    assert.equal((await api("/api/messages/contacts")).status, 401);
    assert.equal((await api("/api/messages/threads")).status, 401);
    const missingRecovery = await api("/api/auth/email-otp/request-password-reset", { email: `missing-${randomUUID()}@example.invalid` });
    assert.equal(missingRecovery.status, 200, "unknown email recovery should not reveal account existence");
    const invalidEmail = `invalid-birth-${randomUUID()}@example.invalid`;
    const invalidBirth = await api("/api/auth/sign-up/email", {
      name: "Fictional Invalid Tester", email: invalidEmail, password, dateOfBirth: "2100-01-01T00:00:00.000Z",
    });
    assert.notEqual(invalidBirth.status, 200, "future birth date must be rejected by the server");
    assert.equal(await db.user.count({ where: { email: invalidEmail } }), 0);
    const signup = await api("/api/auth/sign-up/email", { name: "Fictional Auth Tester", email, password, dateOfBirth: "2000-01-02T00:00:00.000Z" });
    assert.equal(signup.status, 200, `signup failed: ${signup.status} ${signup.data?.code || ""}`);
    const denied = await api("/api/auth/sign-in/email", { email, password });
    assert.notEqual(denied.status, 200, "unverified account must not sign in");
    const verified = await api("/api/auth/email-otp/verify-email", { email, otp: "123456" });
    assert.equal(verified.status, 200, `verification failed: ${verified.status} ${verified.data?.code || ""}`);
    const login = await api("/api/auth/sign-in/email", { email, password });
    assert.equal(login.status, 200, `login failed: ${login.status} ${login.data?.code || ""}`);
    const cookie = login.cookie?.split(";")[0];
    assert.ok(cookie, "login must set a session cookie");
    assert.deepEqual((await api("/api/notifications", null, cookie)).data.items, []);
    assert.equal((await api("/api/notifications?offset=-1", null, cookie)).status, 400);
    assert.equal((await api("/api/family-spaces", null, cookie)).status, 200);
    assert.equal((await api("/api/settings", null)).status, 401);
    assert.equal((await api("/api/settings/export", null)).status, 401);
    const initialSettings = await api("/api/settings", null, cookie);
    assert.equal(initialSettings.status, 200);
    assert.equal(initialSettings.data.familyInvitationAlerts, true);
    assert.deepEqual(initialSettings.data.ownedSpaces, []);
    const savedSettings = await api("/api/settings", { familyInvitationAlerts: false, familyReviewAlerts: true, revision: 0 }, cookie, "PATCH");
    assert.equal(savedSettings.status, 200);
    assert.equal(savedSettings.data.revision, 1);
    assert.equal((await api("/api/settings", { familyInvitationAlerts: true, familyReviewAlerts: true, revision: 0 }, cookie, "PATCH")).status, 409);
    const session = await api("/api/auth/get-session", null, cookie);
    assert.equal(session.data?.user?.email, email);
    const initialProfile = await api("/api/profile", null, cookie);
    assert.equal(initialProfile.status, 200);
    assert.equal(initialProfile.data.email, email);
    assert.equal(initialProfile.data.dateOfBirth, "2000-01-02");
    assert.equal(initialProfile.data.revision, 0);
    assert.equal(initialProfile.data.visibleToFamily, false, "new profiles must be private by default");
    const onboardingBrowser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
    try {
      const onboarding = await onboardingBrowser.newPage({ viewport: { width: 1280, height: 900 } });
      const separator = cookie.indexOf("=");
      await onboarding.context().addCookies([{ name: cookie.slice(0, separator), value: cookie.slice(separator + 1), url: BASE }]);
      await onboarding.goto(`${BASE}/dashboard`);
      await onboarding.getByRole("heading", { name: "A place for your family" }).waitFor();
      await onboarding.getByRole("complementary", { name: "Your next steps" }).getByRole("link", { name: "Start your family tree" }).click();
      await onboarding.goto(`${BASE}/family-tree`);
      await onboarding.getByRole("heading", { name: "Start your family tree" }).waitFor();
      await onboarding.getByRole("button", { name: "Join with a code" }).click();
      await onboarding.getByRole("dialog").getByRole("heading", { name: "Join an existing family" }).waitFor();
      await onboarding.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
      await onboarding.getByRole("button", { name: "Create a family space" }).focus();
      await onboarding.keyboard.press("Enter");
      await onboarding.locator("#real-self-name").waitFor();
      await onboarding.keyboard.press("Escape");
      assert.equal(await onboarding.getByRole("dialog").count(), 0);
    } finally { await onboardingBrowser.close(); }
    const profileInput = {
      displayName: "Fictional Profile Tester", dateOfBirth: "2000-01-02",
      bio: "A short family introduction", location: "Test city", occupation: "Tester",
      education: "Test school", phone: "0123456789", visibleToFamily: true,
      showBirthday: false, showContact: false, revision: 0,
    };
    const updatedProfile = await api("/api/profile", profileInput, cookie, "PATCH");
    assert.equal(updatedProfile.status, 200, `profile update failed: ${updatedProfile.status} ${updatedProfile.data?.error || ""}`);
    assert.equal(updatedProfile.data.revision, 1);
    assert.equal(updatedProfile.data.bio, profileInput.bio);
    assert.equal(updatedProfile.data.email, email, "profile edit must not change login email");
    assert.equal((await api("/api/profile", profileInput, cookie, "PATCH")).status, 409, "stale profile revision must conflict");
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==", "base64");
    const uploaded = await fetch(`${BASE}/api/profile/images/avatar`, { method: "PUT", headers: { origin: BASE, cookie, "content-type": "image/png" }, body: png });
    assert.equal(uploaded.status, 200, `image upload failed: ${uploaded.status}`);
    const image = await fetch(`${BASE}/api/profile/images/avatar`, { headers: { cookie } });
    assert.equal(image.status, 200);
    assert.equal(image.headers.get("content-type"), "image/png");
    assert.equal(Buffer.compare(Buffer.from(await image.arrayBuffer()), png), 0);
    assert.equal((await fetch(`${BASE}/api/profile/images/avatar`)).status, 401);
    const firstExport = await api("/api/settings/export", null, cookie);
    assert.equal(firstExport.status, 200);
    assert.equal(firstExport.data.account.email, email);
    assert.equal(firstExport.data.images[0].dataBase64, png.toString("base64"));
    assert.equal(JSON.stringify(firstExport.data).includes("password"), false, "export must omit password hashes");
    const created = await api("/api/family-spaces", { name: "Test family", selfName: "Test owner", lang: "en" }, cookie);
    assert.equal(created.status, 200, `space creation failed: ${created.status} ${created.data?.error || ""}`);
    createdSpaceId = created.data.id;
    const base = `/api/family-spaces/${createdSpaceId}`;
    const initialTree = await api(base, null, cookie);
    assert.equal(initialTree.status, 200);
    assert.equal(initialTree.data.persons.length, 1);
    const ownerId = initialTree.data.persons[0].id;
    const ownerMemberProfile = await api(`/api/profile/people/${ownerId}`, null, cookie);
    assert.equal(ownerMemberProfile.status, 200);
    assert.equal(ownerMemberProfile.data.name, "Fictional Profile Tester");
    assert.equal(ownerMemberProfile.data.phone, null, "contact must be hidden by default");
    const secondSignup = await api("/api/auth/sign-up/email", { name: "Unrelated Tester", email: secondEmail, password, dateOfBirth: "2001-02-03T00:00:00.000Z" });
    assert.equal(secondSignup.status, 200);
    assert.equal((await api("/api/auth/email-otp/verify-email", { email: secondEmail, otp: "123456" })).status, 200);
    const secondLogin = await api("/api/auth/sign-in/email", { email: secondEmail, password });
    assert.equal(secondLogin.status, 200);
    const secondCookie = secondLogin.cookie?.split(";")[0];
    assert.equal((await api(`/api/profile/people/${ownerId}`, null, secondCookie)).status, 404, "unrelated accounts must not read member profile");
    assert.equal((await fetch(`${BASE}/api/profile/images/avatar?personId=${ownerId}`, { headers: { cookie: secondCookie } })).status, 404);
    const secondUser = await db.user.findUnique({ where: { email: secondEmail }, select: { id: true } });
    assert.equal((await api(base, null, secondCookie)).status, 404, "nonmembers must not read a private tree");
    assert.equal((await api(`${base}/people/search?q=Test`, null, secondCookie)).status, 404);
    assert.equal((await api(`${base}/branches?focusId=${ownerId}&direction=all`, null, secondCookie)).status, 404);
    assert.equal((await api(`${base}/memberships`, null, secondCookie)).status, 404, "nonmembers must not list family members");
    assert.equal((await api(`${base}/invitations`, null, secondCookie)).status, 404, "nonmembers must not list invitations");
    assert.deepEqual((await api("/api/family-invitations", null, secondCookie)).data, []);
    assert.deepEqual((await api("/api/messages/contacts", null, secondCookie)).data.spaces, []);
    assert.equal((await api("/api/messages/threads", { spaceId: createdSpaceId, kind: "DIRECT",
      memberIds: [secondUser.id] }, cookie)).status, 404, "a nonmember cannot be a chat recipient");
    const joiningBrowser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
    try {
      const admin = await joiningBrowser.newPage({ viewport: { width: 1280, height: 900 } });
      const adminSeparator = cookie.indexOf("=");
      await admin.context().addCookies([{ name: cookie.slice(0, adminSeparator), value: cookie.slice(adminSeparator + 1), url: BASE }]);
      await admin.goto(`${BASE}/dashboard`);
      await admin.getByRole("heading", { name: "Test family" }).waitFor();
      if (process.env.REAL_DASHBOARD_SCREENSHOT_PATH) await admin.screenshot({ path: process.env.REAL_DASHBOARD_SCREENSHOT_PATH, fullPage: true });
      await admin.getByRole("complementary", { name: "Your next steps" }).getByRole("link", { name: "Invite a relative" }).click();
      await admin.getByRole("dialog").getByRole("heading", { name: "Invite an account" }).waitFor();
      await admin.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
      await admin.goto(`${BASE}/family-tree`);
      await admin.getByRole("heading", { name: "Test family" }).waitFor();
      await admin.getByRole("region", { name: "Your next steps" }).getByRole("button", { name: "Add a person" }).click();
      await admin.locator("#person-birth-year").waitFor();
      await admin.locator("#person-biography").fill("A private family story");
      await admin.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
      await admin.getByRole("button", { name: "Center selected" }).click();
      await admin.getByRole("tab", { name: "Family access" }).click();
      await admin.getByRole("button", { name: "Invite an account" }).click();
      await admin.locator("#invite-target-id").fill(secondUser.id);
      await admin.getByRole("dialog").getByRole("button", { name: "Create invitation" }).click();
      await admin.locator("#issued-code").waitFor();
      const invitationCode = await admin.locator("#issued-code").inputValue();
      assert.match(invitationCode, /^\d{16}$/);
      await admin.getByRole("dialog").getByRole("button", { name: "Done" }).click();
      assert.equal((await api(`${base}/invitations`, { targetUserId: secondUser.id }, cookie)).status, 409,
        "a second live invitation to the same account must be rejected");
      await db.invitation.createMany({ data: Array.from({ length: 101 }, () => ({ spaceId: createdSpaceId,
        targetUserId: secondUser.id, status: "REVOKED", codeHash: randomUUID().replaceAll("-", "").repeat(2),
        expiresAt: new Date(Date.now() + 60_000) })) });
      assert.ok((await api(`${base}/invitations`, null, cookie)).data.some((item) => item.status === "OPEN"),
        "an open invitation must remain visible after 100 closed invitations");
      const recipientSuggestions = await api("/api/family-invitations", null, secondCookie);
      assert.equal(recipientSuggestions.status, 200);
      assert.equal(recipientSuggestions.data.length, 1);
      assert.equal(recipientSuggestions.data[0].space.name, "Test family");
      assert.equal(JSON.stringify(recipientSuggestions.data).includes(invitationCode), false, "suggestions must not leak invitation codes");
      const recipientInbox = await api("/api/notifications", null, secondCookie);
      assert.equal(recipientInbox.status, 200);
      const invitationNotice = recipientInbox.data.items.find((item) => item.kind === "FAMILY_INVITATION");
      assert.ok(invitationNotice?.needsAction, "only the invited account gets an actionable inbox item");
      assert.equal(invitationNotice.space.name, "Test family");
      assert.equal(JSON.stringify(recipientInbox.data).includes(invitationCode), false, "notification must not reveal the private code");
      assert.equal((await api(`/api/notifications/${invitationNotice.id}`, {}, cookie, "PATCH")).status, 404, "another account cannot mark the recipient's notification read");
      assert.equal((await api(`/api/notifications/${invitationNotice.id}`, {}, secondCookie, "PATCH")).status, 200);
      const readInvitation = (await api("/api/notifications", null, secondCookie)).data.items.find((item) => item.id === invitationNotice.id);
      assert.ok(readInvitation.readAt && readInvitation.needsAction, "reading an invitation does not complete its action");
      assert.equal((await api("/api/notifications/read-all", {}, secondCookie)).status, 200);
      assert.deepEqual((await api("/api/family-invitations", null, cookie)).data, [], "sender cannot see recipient suggestions");
      const expiredInvitation = await db.invitation.create({ data: {
        spaceId: createdSpaceId, sentById: session.data.user.id, targetUserId: secondUser.id,
        codeHash: randomUUID().replaceAll("-", "").repeat(2),
        expiresAt: new Date(Date.now() - 60_000),
      } });
      assert.equal((await api(`${base}/invitations`, null, cookie)).data.find((item) => item.id === expiredInvitation.id).status, "EXPIRED");
      assert.equal((await api("/api/family-invitations", null, secondCookie)).data.length, 1, "expired invitations must not be suggested");
      const olderOpenInvitation = await db.invitation.create({ data: { spaceId: createdSpaceId,
        targetUserId: secondUser.id, codeHash: randomUUID().replaceAll("-", "").repeat(2),
        expiresAt: new Date(Date.now() + 60_000) } });

      const joining = await joiningBrowser.newPage({ viewport: { width: 1280, height: 900 } });
      const separator = secondCookie.indexOf("=");
      await joining.context().addCookies([{ name: secondCookie.slice(0, separator), value: secondCookie.slice(separator + 1), url: BASE }]);
      await joining.goto(`${BASE}/settings`);
      await joining.getByText(secondUser.id).waitFor();
      await joining.getByRole("button", { name: "Copy account ID" }).waitFor();
      await joining.goto(`${BASE}/notifications`);
      await joining.getByRole("heading", { name: "Invitation to a family space" }).waitFor();
      assert.equal(await joining.getByRole("heading", { name: "Emergency assistance requested" }).count(), 0, "real inbox must not show fictional emergency alerts");
      if (process.env.NOTIFICATION_SCREENSHOT_PATH) await joining.screenshot({ path: process.env.NOTIFICATION_SCREENSHOT_PATH, fullPage: true });
      if (process.env.NOTIFICATION_PANEL_SCREENSHOT_PATH) {
        await joining.getByRole("button", { name: /unread notifications/i }).click();
        await joining.getByRole("dialog", { name: "Notifications" }).waitFor();
        await joining.getByRole("dialog", { name: "Notifications" }).evaluate((dialog) => Promise.all(dialog.getAnimations().map((animation) => animation.finished)));
        await joining.screenshot({ path: process.env.NOTIFICATION_PANEL_SCREENSHOT_PATH });
      }
      await joining.goto(`${BASE}/dashboard`);
      await joining.getByRole("heading", { name: "You have a family invitation" }).waitFor();
      await joining.goto(`${BASE}/family-tree`);
      await joining.getByRole("heading", { name: "Start your family tree" }).waitFor();
      await joining.getByText("You have an invitation to").waitFor();
      await joining.getByRole("button", { name: "Join with a code" }).first().click();
      await joining.locator("#real-join-code").fill(invitationCode);
      await joining.getByRole("dialog").getByRole("button", { name: "Request to join" }).click();
      await joining.getByText("Waiting for family approval").waitFor();
      assert.deepEqual((await api("/api/family-invitations", null, secondCookie)).data, [], "used invitations must disappear");
      assert.equal((await db.invitation.findUnique({ where: { id: olderOpenInvitation.id } })).status, "REVOKED",
        "using one code must revoke other unused codes for the same account and space");
      assert.equal((await api("/api/notifications", null, secondCookie)).data.items.find((item) => item.kind === "FAMILY_INVITATION").needsAction, false);
      const joinReviewNotice = (await api("/api/notifications", null, cookie)).data.items.find((item) => item.kind === "JOIN_REQUEST");
      assert.ok(joinReviewNotice?.needsAction, "family administrator should receive the join request");
      await joining.reload();
      await joining.getByText("Waiting for family approval").waitFor();
      await admin.goto(`${BASE}/dashboard`);
      await admin.getByRole("complementary", { name: "Your next steps" }).getByRole("heading", { name: "New request to join" }).waitFor();
      await admin.getByRole("complementary", { name: "Your next steps" }).getByRole("link", { name: "Review request" }).click();
      await admin.getByRole("button", { name: "Approve" }).waitFor();
      await admin.getByRole("button", { name: "Approve" }).click();
      await admin.getByText("Join request approved. The person can now activate access.").waitFor();
      assert.equal((await api("/api/notifications", null, cookie)).data.items.find((item) => item.id === joinReviewNotice.id).needsAction, false);
      assert.ok((await api("/api/notifications", null, secondCookie)).data.items.find((item) => item.kind === "JOIN_APPROVED")?.needsAction);
      await joining.reload();
      await joining.getByRole("button", { name: "Activate access" }).click();
      await joining.getByRole("heading", { name: "Test family" }).waitFor();
      assert.equal((await api("/api/notifications", null, secondCookie)).data.items.find((item) => item.kind === "JOIN_APPROVED").needsAction, false);
      assert.equal(await joining.getByRole("button", { name: "Edit member" }).count(), 0, "members must not see edit controls for someone else's person");
      await joining.goto(`${BASE}/messages`);
      await joining.getByRole("heading", { level: 1, name: "Family messages" }).waitFor();
      await joining.getByRole("button", { name: "New conversation" }).first().click();
      await joining.getByRole("dialog").getByText("Fictional Profile Tester").click();
      await joining.getByRole("dialog").getByRole("button", { name: "Start conversation" }).click();
      await joining.getByRole("textbox", { name: "Message" }).fill("Hello from the family browser");
      await joining.getByRole("button", { name: "Send message" }).click();
      await joining.waitForFunction(() => [...document.querySelectorAll("p")]
        .some((element) => element.textContent === "Hello from the family browser"));
      await joining.waitForFunction(() => document.querySelector("#real-message-input")?.value === "");
      if (process.env.MESSAGING_SCREENSHOT_PATH) await joining.screenshot({ path: process.env.MESSAGING_SCREENSHOT_PATH, fullPage: true });
      await joining.goto(`${BASE}/bn/messages`);
      await joining.getByRole("heading", { level: 1, name: "পরিবারের বার্তা" }).waitFor();
    } finally { await joiningBrowser.close(); }
    const directThread = (await api("/api/messages/threads", null, secondCookie)).data.items[0];
    assert.equal(directThread.kind, "DIRECT");
    assert.equal(directThread.participants.length, 2);
    assert.equal((await api("/api/messages/threads", { spaceId: createdSpaceId, kind: "DIRECT",
      memberIds: [secondUser.id] }, cookie)).data.id, directThread.id, "direct chats should be reused");
    assert.equal((await api("/api/messages/threads", null, cookie)).data.items[0].unreadCount, 1);
    const chatPath = `/api/messages/threads/${directThread.id}`;
    const browserMessage = (await api(chatPath, null, cookie)).data.messages[0];
    assert.equal(browserMessage.body, "Hello from the family browser");
    assert.equal(browserMessage.senderId, secondUser.id);
    assert.equal((await api(`${chatPath}/read`, { upToId: browserMessage.id }, cookie)).status, 200);
    assert.equal((await api("/api/messages/threads", null, cookie)).data.items[0].unreadCount, 0);
    const ownerMessage = await api(`${chatPath}/messages`, { body: "Private family hello" }, cookie);
    assert.equal(ownerMessage.status, 200);
    assert.equal((await api("/api/messages/threads", null, secondCookie)).data.items[0].unreadCount, 1);
    assert.equal((await api(`${chatPath}/messages/${ownerMessage.data.id}`, { body: "Not mine" }, secondCookie, "PATCH")).status, 404);
    assert.equal((await api(`${chatPath}/messages/${ownerMessage.data.id}`, null, secondCookie, "DELETE")).status, 404);
    assert.equal((await api(`${chatPath}/messages/${ownerMessage.data.id}`, { body: "Edited family hello" }, cookie, "PATCH")).status, 200);
    assert.equal((await api(chatPath, null, secondCookie)).data.messages.at(-1).body, "Edited family hello");
    assert.equal((await api(`${chatPath}/messages/${ownerMessage.data.id}`, null, cookie, "DELETE")).status, 200);
    assert.equal((await api(chatPath, null, secondCookie)).data.messages.at(-1).body, null);
    const groupThread = await api("/api/messages/threads", { spaceId: createdSpaceId, kind: "GROUP",
      title: "Family plans", memberIds: [secondUser.id] }, cookie);
    assert.equal(groupThread.status, 200);
    assert.equal((await api(`/api/messages/threads/${groupThread.data.id}`, null, secondCookie)).data.thread.participants.length, 2);
    assert.equal((await api(`/api/messages/threads/${groupThread.data.id}`, { pinned: true }, secondCookie, "PATCH")).status, 200);
    assert.equal((await api(`/api/messages/threads/${groupThread.data.id}`, null, secondCookie)).data.thread.pinned, true);
    await db.chatMessage.createMany({ data: Array.from({ length: 55 }, (_, index) => ({
      threadId: groupThread.data.id, senderId: session.data.user.id, body: `Older group note ${index}`,
      createdAt: new Date(Date.now() - (55 - index) * 1000),
    })) });
    const firstChatPage = (await api(`/api/messages/threads/${groupThread.data.id}`, null, secondCookie)).data;
    assert.equal(firstChatPage.messages.length, 50);
    assert.equal(firstChatPage.hasMore, true);
    const olderChatPage = (await api(`/api/messages/threads/${groupThread.data.id}?before=${firstChatPage.messages[0].id}`, null, secondCookie)).data;
    assert.equal(olderChatPage.messages.length, 5);
    assert.equal(olderChatPage.hasMore, false);
    assert.equal(olderChatPage.messages.at(-1).body, "Older group note 4");
    assert.equal((await api("/api/settings/export", null, cookie)).data.sentMessages.some((item) => item.id === ownerMessage.data.id), true);
    assert.equal((await api(base, null, secondCookie)).status, 200);
    assert.equal((await api(`${base}/memberships`, null, secondCookie)).status, 403, "members must not list all memberships");
    assert.equal((await api(`${base}/invitations`, null, secondCookie)).status, 403, "members must not list all invitations");
    assert.equal((await api(`${base}/invitations`, { targetUserId: session.data.user.id }, secondCookie)).status, 403, "members must not issue invitations");
    const shared = await api(`/api/profile/people/${ownerId}`, null, secondCookie);
    assert.equal(shared.status, 200);
    assert.equal(shared.data.bio, profileInput.bio);
    assert.equal(shared.data.phone, null);
    assert.equal(shared.data.dateOfBirth, null);
    const privateProfile = await api("/api/profile", { ...profileInput, revision: 1, visibleToFamily: false }, cookie, "PATCH");
    assert.equal(privateProfile.status, 200);
    const hidden = await api(`/api/profile/people/${ownerId}`, null, secondCookie);
    assert.equal(hidden.data.private, true);
    assert.equal(hidden.data.bio, undefined);
    assert.equal((await fetch(`${BASE}/api/profile/images/avatar?personId=${ownerId}`, { headers: { cookie: secondCookie } })).status, 404);
    const added = await api(`${base}/people`, { name: "Test child", lang: "en" }, cookie);
    assert.equal(added.status, 200);
    const published = await api(`${base}/people/${added.data.id}/publish`, {}, cookie);
    assert.equal(published.status, 200);
    const renamed = await api(`${base}/people/${added.data.id}`, { name: "Renamed child", revision: 1 }, cookie, "PATCH");
    assert.equal(renamed.status, 200, `rename failed: ${renamed.status} ${renamed.data?.error || ""}`);
    const proposed = await api(`${base}/relationship-proposals`, { from: ownerId, to: added.data.id, type: "parent" }, cookie);
    assert.equal(proposed.status, 200);
    const approved = await api(`${base}/relationship-proposals/${proposed.data.id}`, { decision: "confirmed" }, cookie, "PATCH");
    assert.equal(approved.status, 200, `approval failed: ${approved.status} ${approved.data?.error || ""}`);
    const savedTree = await api(base, null, cookie);
    assert.equal(savedTree.data.persons.find((person) => person.id === added.data.id)?.name, "Renamed child");
    assert.equal(savedTree.data.relationships.length, 1);
    assert.equal((await api(`${base}/people`, { name: "Hidden without review", visibility: "RESTRICTED" }, secondCookie)).status, 403);
    const restricted = await api(`${base}/people`, { name: "Private relative", lang: "en", birthYear: "1950",
      deathYear: "2020", biography: "Family note", visibility: "RESTRICTED" }, cookie);
    assert.equal(restricted.status, 200);
    assert.equal((await api(`${base}/people/${restricted.data.id}/publish`, {}, cookie)).status, 200);
    assert.equal((await api(base, null, secondCookie)).data.persons.some((person) => person.id === restricted.data.id), false);
    assert.deepEqual((await api(`${base}/people/search?q=Private%20relative`, null, secondCookie)).data, []);
    assert.equal((await api(`${base}/branches?focusId=${restricted.data.id}&direction=all`, null, secondCookie)).status, 404);
    assert.equal((await api(`/api/profile/people/${restricted.data.id}`, null, secondCookie)).status, 404);
    assert.equal((await api(`/api/profile/people/${restricted.data.id}`, null, cookie)).status, 200);
    const hiddenLink = await api(`${base}/relationship-proposals`, { from: restricted.data.id, to: ownerId, type: "guardian" }, cookie);
    assert.equal(hiddenLink.status, 200);
    assert.equal((await api(`${base}/relationship-proposals/${hiddenLink.data.id}`, { decision: "confirmed" }, cookie, "PATCH")).status, 200);
    assert.equal((await api(base, null, secondCookie)).data.relationships.some((edge) => edge.from === restricted.data.id), false);
    assert.equal((await api(`${base}/people/${restricted.data.id}/claims`, {}, secondCookie)).status, 404);
    assert.equal((await api(`${base}/relationship-proposals`, { from: ownerId, to: restricted.data.id, type: "guardian" }, secondCookie)).status, 404);
    assert.equal((await api(`${base}/people/${restricted.data.id}`, { name: "Private relative", revision: 1,
      birthYear: "2021", deathYear: "2020" }, cookie, "PATCH")).status, 400, "death year cannot precede birth year");
    const sharedRelative = await api(`${base}/people/${restricted.data.id}`, { name: "Private relative", revision: 1, visibility: "FAMILY" }, cookie, "PATCH");
    assert.equal(sharedRelative.status, 200);
    assert.equal(sharedRelative.data.birthYear, 1950);
    assert.equal((await api(base, null, secondCookie)).data.persons.some((person) => person.id === restricted.data.id), true);
    const sourceDuplicate = await api(`${base}/people`, { name: "Duplicate relative", birthYear: 1940 }, cookie);
    const targetDuplicate = await api(`${base}/people`, { name: "Duplicate relative", birthYear: 1940 }, cookie);
    assert.equal(sourceDuplicate.status, 200);
    assert.equal(targetDuplicate.status, 200);
    assert.equal((await api(`${base}/people/${sourceDuplicate.data.id}/publish`, {}, cookie)).status, 200);
    assert.equal((await api(`${base}/people/${targetDuplicate.data.id}/publish`, {}, cookie)).status, 200);
    assert.equal((await api(`${base}/people/${sourceDuplicate.data.id}/duplicates`, null, secondCookie)).status, 403);
    assert.ok((await api(`${base}/people/${sourceDuplicate.data.id}/duplicates`, null, cookie)).data.some((person) => person.id === targetDuplicate.data.id));
    const duplicateBrowser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
    try {
      const reviewer = await duplicateBrowser.newPage({ viewport: { width: 1280, height: 900 } });
      const separator = cookie.indexOf("=");
      await reviewer.context().addCookies([{ name: cookie.slice(0, separator), value: cookie.slice(separator + 1), url: BASE }]);
      await reviewer.goto(`${BASE}/family-tree`);
      await reviewer.locator("#real-tree-search").fill("Duplicate relative");
      await reviewer.getByRole("group", { name: "Matching people" }).getByRole("button", { name: "Duplicate relative" }).first().click();
      await reviewer.getByRole("button", { name: "Check possible duplicates" }).click();
      await reviewer.getByRole("dialog").getByRole("heading", { name: "Possible duplicate people" }).waitFor();
      await reviewer.locator("#duplicate-target").click();
      await reviewer.getByRole("option", { name: /Duplicate relative/ }).click();
      await reviewer.locator("#merge-confirmation").fill("Duplicate relative");
      assert.equal(await reviewer.getByRole("dialog").getByRole("button", { name: "Merge people" }).isEnabled(), true);
      await reviewer.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
    } finally { await duplicateBrowser.close(); }
    const adoptive = await api(`${base}/relationship-proposals`, { from: ownerId, to: sourceDuplicate.data.id, type: "adoptiveParent" }, cookie);
    assert.equal(adoptive.status, 200);
    assert.equal((await api(`${base}/relationship-proposals/${adoptive.data.id}`, { decision: "confirmed" }, cookie, "PATCH")).status, 200);
    const originalEdge = (await api(base, null, cookie)).data.relationships.find((edge) => edge.to === sourceDuplicate.data.id && edge.type === "adoptiveParent");
    assert.ok(originalEdge);
    const smallWindow = await api(`${base}?limit=1`, null, cookie);
    assert.equal(smallWindow.status, 200);
    assert.equal(smallWindow.data.persons.filter((person) => !person.draft).length, 1);
    assert.equal(smallWindow.data.hasMorePeople, true);
    assert.ok(smallWindow.data.totalPeople > 1);
    const branchWindow = await api(`${base}/branches?focusId=${sourceDuplicate.data.id}&direction=ancestors`, null, cookie);
    assert.equal(branchWindow.status, 200);
    assert.ok(branchWindow.data.persons.some((person) => person.id === ownerId));
    assert.ok((await api(`${base}/people/search?q=Duplicate`, null, cookie)).data.some((person) => person.id === sourceDuplicate.data.id));
    const mergeInput = { sourceId: sourceDuplicate.data.id, targetId: targetDuplicate.data.id, sourceRevision: 1, targetRevision: 1 };
    assert.equal((await api(`${base}/people/merge`, mergeInput, secondCookie)).status, 403);
    const merged = await api(`${base}/people/merge`, mergeInput, cookie);
    assert.equal(merged.status, 200, `merge failed: ${merged.status} ${merged.data?.error || ""}`);
    const afterMerge = await api(base, null, cookie);
    assert.equal(afterMerge.data.persons.some((person) => person.id === sourceDuplicate.data.id), false);
    assert.ok(afterMerge.data.relationships.some((edge) => edge.to === targetDuplicate.data.id && edge.type === "adoptiveParent"));
    assert.equal((await db.person.findUnique({ where: { id: sourceDuplicate.data.id } })).status, "MERGED");
    assert.equal((await api(`${base}/people/merges`, null, secondCookie)).status, 403);
    assert.ok((await api(`${base}/people/merges`, null, cookie)).data.some((item) => item.id === merged.data.mergeEventId));
    const undoBrowser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
    try {
      const reviewer = await undoBrowser.newPage({ viewport: { width: 1280, height: 900 } });
      const separator = cookie.indexOf("=");
      await reviewer.context().addCookies([{ name: cookie.slice(0, separator), value: cookie.slice(separator + 1), url: BASE }]);
      await reviewer.goto(`${BASE}/family-tree`);
      await reviewer.getByRole("tab", { name: /Review/ }).click();
      await reviewer.getByRole("heading", { name: "Recent merges" }).waitFor();
      await reviewer.getByRole("button", { name: "Undo merge" }).first().click();
      await reviewer.getByRole("dialog").getByRole("heading", { name: "Undo person merge" }).waitFor();
      await reviewer.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
    } finally { await undoBrowser.close(); }
    assert.equal((await api(`${base}/people/merges/${merged.data.mergeEventId}/undo`, {}, secondCookie)).status, 403);
    const undone = await api(`${base}/people/merges/${merged.data.mergeEventId}/undo`, {}, cookie);
    assert.equal(undone.status, 200, `undo failed: ${undone.status} ${undone.data?.error || ""}`);
    const afterUndo = await api(base, null, cookie);
    assert.ok(afterUndo.data.persons.some((person) => person.id === sourceDuplicate.data.id));
    assert.ok(afterUndo.data.relationships.some((edge) => edge.id === originalEdge.id && edge.to === sourceDuplicate.data.id));
    assert.equal(afterUndo.data.relationships.some((edge) => edge.to === targetDuplicate.data.id && edge.type === "adoptiveParent"), false);
    assert.equal((await api(`${base}/people/merges/${merged.data.mergeEventId}/undo`, {}, cookie)).status, 409);
    const laterMerge = await api(`${base}/people/merge`, { ...mergeInput, sourceRevision: 3, targetRevision: 3 }, cookie);
    assert.equal(laterMerge.status, 200);
    assert.equal((await api(`${base}/people/${targetDuplicate.data.id}`, { name: "Duplicate relative revised", revision: 4 }, cookie, "PATCH")).status, 200);
    assert.equal((await api(`${base}/people/merges/${laterMerge.data.mergeEventId}/undo`, {}, cookie)).status, 409,
      "a person edit after merging must block undo");
    assert.equal((await api(`${base}/people/merges`, null, cookie)).data.length, 0,
      "unavailable merges must not appear as actionable review items");
    const claimBrowser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
    try {
      const claimant = await claimBrowser.newPage({ viewport: { width: 1280, height: 900 } });
      const separator = secondCookie.indexOf("=");
      await claimant.context().addCookies([{ name: secondCookie.slice(0, separator), value: secondCookie.slice(separator + 1), url: BASE }]);
      await claimant.goto(`${BASE}/family-tree`);
      await claimant.getByRole("heading", { name: "Test family" }).waitFor();
      await claimant.locator("#real-tree-search").fill("Renamed child");
      await claimant.getByRole("group", { name: "Matching people" }).getByRole("button", { name: "Renamed child" }).click();
      await claimant.getByRole("button", { name: "Request this person" }).click();
      await claimant.getByText("Your request was sent for family review.").waitFor();
    } finally { await claimBrowser.close(); }
    assert.equal((await api(`${base}/claims`, null, secondCookie)).status, 403, "members must not review claims");
    const pendingClaims = await api(`${base}/claims`, null, cookie);
    assert.equal(pendingClaims.status, 200);
    const claim = pendingClaims.data.find((item) => item.personId === added.data.id && item.userId === secondUser.id);
    assert.ok(claim);
    const claimNotice = (await api("/api/notifications", null, cookie)).data.items.find((item) => item.kind === "CLAIM_REQUEST" && item.subjectId === claim.id);
    assert.ok(claimNotice?.needsAction);
    assert.equal((await api(`${base}/claims/${claim.id}`, { decision: "confirmed" }, secondCookie, "PATCH")).status, 403);
    const reviewBrowser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
    try {
      const reviewer = await reviewBrowser.newPage({ viewport: { width: 1280, height: 900 } });
      const separator = cookie.indexOf("=");
      await reviewer.context().addCookies([{ name: cookie.slice(0, separator), value: cookie.slice(separator + 1), url: BASE }]);
      await reviewer.goto(`${BASE}/family-tree`);
      await reviewer.getByRole("heading", { name: "Person identity requests" }).waitFor();
      await reviewer.getByRole("region", { name: "Person identity requests" }).getByRole("button", { name: "Approve" }).click();
      await reviewer.getByText("Person claim approved.").waitFor();
    } finally { await reviewBrowser.close(); }
    assert.equal((await api(base, null, cookie)).data.persons.find((person) => person.id === added.data.id).accountId, secondUser.id);
    assert.equal((await api("/api/notifications", null, cookie)).data.items.find((item) => item.id === claimNotice.id).needsAction, false);
    assert.ok((await api("/api/notifications", null, secondCookie)).data.items.some((item) => item.kind === "CLAIM_CONFIRMED"));
    const quietSettings = await api("/api/settings", { familyInvitationAlerts: false, familyReviewAlerts: false, revision: 1 }, cookie, "PATCH");
    assert.equal(quietSettings.status, 200);
    const quietProposal = await api(`${base}/relationship-proposals`, { from: ownerId, to: added.data.id, type: "guardian" }, secondCookie);
    assert.equal(quietProposal.status, 200);
    assert.equal((await api("/api/notifications", null, cookie)).data.items.some((item) => item.kind === "RELATIONSHIP_PROPOSAL" && item.subjectId === quietProposal.data.id), false, "disabled review alerts must not appear in the inbox");
    assert.equal((await api(`${base}/relationship-proposals/${quietProposal.data.id}`, { decision: "declined" }, cookie, "PATCH")).status, 200, "the family review remains available with alerts off");
    const linkedRevision = (await api(base, null, cookie)).data.persons.find((person) => person.id === added.data.id).revision;
    const settingsPassword = `Settings-${randomUUID()}-pass`;
    const browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
      headless: true,
    });
    try {
      const visitor = await browser.newPage();
      await visitor.goto(`${BASE}/family-tree`);
      await visitor.getByRole("heading", { name: "Your family tree is private" }).waitFor();
      await visitor.goto(`${BASE}/settings`);
      await visitor.getByRole("heading", { name: "Your settings are private" }).waitFor();
      await visitor.goto(`${BASE}/notifications`);
      await visitor.getByText("These example alerts are fictional.", { exact: false }).waitFor();
      await visitor.close();
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const separator = cookie.indexOf("=");
      await context.addCookies([{ name: cookie.slice(0, separator), value: cookie.slice(separator + 1), url: BASE }]);
      const page = await context.newPage();
      const browserErrors = [];
      page.on("pageerror", (error) => browserErrors.push(error.message));
      await page.goto(`${BASE}/family-tree`);
      await page.getByRole("heading", { name: "Test family" }).waitFor();
      await page.getByText("Renamed child").first().waitFor();
      await page.getByRole("button", { name: "Create a family space" }).click();
      await page.getByRole("dialog").getByRole("heading", { name: "Create a family space" }).waitFor();
      await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
      await page.getByRole("button", { name: "Add person" }).first().click();
      await page.locator("#real-person-name").fill("Browser added relative");
      await page.getByRole("dialog").getByRole("button", { name: "Add person" }).click();
      await page.getByRole("tab", { name: /Review/ }).waitFor();
      await page.getByText("Browser added relative").waitFor();
      await page.getByRole("button", { name: "Publish person" }).click();
      await page.getByRole("tab", { name: "Tree" }).click();
      await page.getByRole("button", { name: "View details for Browser added relative" }).waitFor();
      await page.locator("#real-tree-search").fill("Renamed child");
      await page.getByRole("group", { name: "Matching people" }).getByRole("button", { name: "Renamed child" }).click();
      await page.getByRole("heading", { name: "Member details" }).waitFor();
      await page.locator("#real-tree-branch").click();
      await page.getByRole("option", { name: "Selected person's ancestors" }).click();
      assert.equal(await page.getByRole("button", { name: "View details for Browser added relative" }).count(), 0);
      await page.locator("#real-tree-branch").click();
      await page.getByRole("option", { name: "Whole tree" }).click();
      await page.getByRole("button", { name: "Edit member" }).click();
      await page.locator("#real-edit-name").waitFor();
      await page.locator("#person-birth-year").waitFor();
      await page.locator("#person-visibility").click();
      await page.getByRole("option", { name: "Administrators and this person's account" }).waitFor();
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
      await page.getByRole("button", { name: "Manage relationships" }).click();
      await page.getByRole("dialog").getByRole("heading", { name: "Propose a relationship" }).waitFor();
      await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
      await page.getByRole("button", { name: "Refresh tree" }).click();
      const liveRename = await api(`${base}/people/${added.data.id}`, { name: "Live child", revision: linkedRevision }, cookie, "PATCH");
      assert.equal(liveRename.status, 200, "second family member change should save");
      await page.evaluate(() => window.dispatchEvent(new Event("focus")));
      await page.getByRole("button", { name: "View details for Live child" }).waitFor();
      if (process.env.FAMILY_TREE_SCREENSHOT_PATH) await page.screenshot({ path: process.env.FAMILY_TREE_SCREENSHOT_PATH, fullPage: true });
      await page.reload();
      await page.getByRole("heading", { name: "Test family" }).waitFor();
      await page.goto(`${BASE}/bn/family-tree`);
      await page.getByRole("heading", { name: "Test family" }).waitFor();
      assert.equal(await page.locator("html").getAttribute("lang"), "bn");
      await page.getByRole("button", { name: bnMessages.RealFamilyTree.addPerson }).first().click();
      await page.locator("#person-birth-year").waitFor();
      await page.getByRole("dialog").getByRole("button", { name: bnMessages.RealFamilyTree.cancel }).click();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => localStorage.setItem("familytree-theme", "dark"));
      await page.reload();
      await page.getByRole("heading", { name: "Test family" }).waitFor();
      assert.equal(await page.locator("html").evaluate((element) => element.classList.contains("dark")), true, "dark mode should apply to the family tree");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), true, "mobile family tree should not overflow horizontally");
      await page.getByRole("button", { name: /Live child/ }).first().click();
      await page.getByRole("dialog").getByRole("heading", { name: bnMessages.FamilyTree.detailsTitle }).waitFor();
      await page.getByRole("dialog").getByRole("button", { name: bnMessages.FamilyWorkspace.closeDetails }).click();
      if (process.env.FAMILY_TREE_MOBILE_SCREENSHOT_PATH) await page.screenshot({ path: process.env.FAMILY_TREE_MOBILE_SCREENSHOT_PATH, fullPage: true });
      await page.goto(`${BASE}/bn/dashboard`);
      await page.getByRole("heading", { name: bnMessages.RealDashboard.title }).waitFor();
      await page.getByRole("heading", { name: bnMessages.RealDashboard.nextSteps }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), true, "mobile Bengali dashboard should not overflow horizontally");
      if (process.env.REAL_DASHBOARD_MOBILE_SCREENSHOT_PATH) await page.screenshot({ path: process.env.REAL_DASHBOARD_MOBILE_SCREENSHOT_PATH, fullPage: true });
      await context.addCookies([{ name: "NEXT_LOCALE", value: "en", url: BASE }]);
      await page.goto(`${BASE}/profile`);
      assert.equal(await page.locator("html").getAttribute("lang"), "en");
      await page.getByRole("heading", { name: "Fictional Profile Tester" }).waitFor();
      await page.getByText("A short family introduction").waitFor();
      await page.getByAltText("Profile photo").waitFor();
      await page.getByRole("button", { name: "Edit profile" }).click();
      await page.locator("#real-profile-name").fill("Renamed Profile Tester");
      await page.locator("#real-profile-bio").fill("Saved from the profile page");
      await page.getByRole("button", { name: "Save profile" }).click();
      await page.getByText("Saved from the profile page").waitFor();
      await page.getByRole("heading", { name: "Renamed Profile Tester" }).waitFor();
      await page.getByRole("button", { name: "Profile menu" }).click();
      await page.getByRole("menu", { name: "Profile menu" }).getByText(email).waitFor();
      await page.getByRole("menu", { name: "Profile menu" }).getByText("Renamed Profile Tester").waitFor();
      await page.keyboard.press("Escape");
      await page.reload();
      await page.getByRole("heading", { name: "Renamed Profile Tester" }).waitFor();
      await page.getByText("Saved from the profile page").waitFor();
      await page.goto(`${BASE}/settings`);
      await page.getByRole("heading", { name: "Settings" }).waitFor();
      await page.getByText(email).waitFor();
      if (process.env.SETTINGS_SCREENSHOT_PATH) await page.screenshot({ path: process.env.SETTINGS_SCREENSHOT_PATH, fullPage: true });
      await page.getByRole("button", { name: "Privacy" }).click();
      await page.locator("#privacy-visibleToFamily").click();
      await page.getByRole("button", { name: "Save changes" }).click();
      await page.getByText("Privacy settings saved.").waitFor();
      assert.equal((await api("/api/profile", null, cookie)).data.visibleToFamily, true);
      await page.reload();
      await page.getByRole("button", { name: "Privacy" }).click();
      await page.locator("#privacy-visibleToFamily").waitFor();
      assert.equal(await page.locator("#privacy-visibleToFamily").getAttribute("data-state"), "checked");
      await page.getByRole("button", { name: "More options" }).click();
      await page.locator("#alert-familyInvitationAlerts").waitFor();
      assert.equal(await page.locator("#alert-familyInvitationAlerts").getAttribute("data-state"), "unchecked");
      await page.locator("#alert-familyInvitationAlerts").click();
      await page.getByRole("button", { name: "Save changes" }).click();
      await page.getByText("Notification preferences saved.").waitFor();
      assert.equal((await api("/api/settings", null, cookie)).data.familyInvitationAlerts, true);
      await page.goto(`${BASE}/privacy-security`);
      await page.getByRole("heading", { name: "Privacy" }).waitFor();
      await page.getByRole("button", { name: "Security" }).click();
      await page.getByText("Where you're signed in").waitFor();
      await page.getByText("This device").waitFor();
      await page.locator("#current-password").fill("wrong-password");
      await page.locator("#new-password").fill("Test-new-password-123");
      await page.getByRole("button", { name: "Change password" }).click();
      await page.getByRole("alert").waitFor();
      await page.locator("#current-password").fill(password);
      await page.locator("#new-password").fill(settingsPassword);
      await page.getByRole("button", { name: "Change password" }).click();
      await page.getByText("Password changed. Other sessions were signed out.").waitFor();
      await page.goto(`${BASE}/bn/settings`);
      await page.getByRole("heading", { name: bnMessages.RealSettings.title }).waitFor();
      assert.equal(await page.locator("html").getAttribute("lang"), "bn");
      await page.goto(`${BASE}/bn/notifications`);
      await page.getByRole("heading", { name: bnMessages.Notifications.title }).waitFor();
      assert.equal(await page.locator("html").getAttribute("lang"), "bn");
      await page.goto(`${BASE}/bn/profile`);
      await page.getByRole("heading", { name: "Renamed Profile Tester" }).waitFor();
      assert.equal(await page.locator("html").getAttribute("lang"), "bn");
      assert.deepEqual(browserErrors, []);
      await page.getByRole("button", { name: bnMessages.Shell.profileMenu }).click();
      await page.getByRole("menuitem", { name: bnMessages.Shell.logout }).click();
      await page.waitForURL(/\/bn\/login/);
    } finally { await browser.close(); }
    assert.equal((await api("/api/family-spaces", null, cookie)).status, 401, "signed-out session must be rejected");
    assert.equal((await api("/api/profile", null, cookie)).status, 401, "signed-out profile must be rejected");
    assert.notEqual((await api("/api/auth/sign-in/email", { email, password })).status, 200, "old password must stop working after settings change");
    assert.equal((await api("/api/auth/sign-in/email", { email, password: settingsPassword })).status, 200, "new settings password must work");
    const recovery = await api("/api/auth/email-otp/request-password-reset", { email });
    assert.equal(recovery.status, 200);
    const newPassword = `Changed-${randomUUID()}-pass`;
    const reset = await api("/api/auth/email-otp/reset-password", { email, otp: "123456", password: newPassword });
    assert.equal(reset.status, 200, `password reset failed: ${reset.status} ${reset.data?.code || ""}`);
    assert.notEqual((await api("/api/auth/sign-in/email", { email, password })).status, 200);
    const finalLogin = await api("/api/auth/sign-in/email", { email, password: newPassword });
    assert.equal(finalLogin.status, 200);
    const finalCookie = finalLogin.cookie?.split(";")[0];
    const revokedUser = await db.user.create({ data: { email: `revoked-${randomUUID()}@example.invalid`, displayName: "Fictional revoked member" } });
    revokedUserId = revokedUser.id;
    await db.membership.create({ data: { spaceId: createdSpaceId, userId: revokedUserId, status: "ACTIVE" } });
    const editCandidate = await db.person.create({ data: { spaceId: createdSpaceId, name: "Claim under review", status: "PUBLISHED" } });
    const staleClaim = await db.personClaim.create({ data: { spaceId: createdSpaceId, personId: editCandidate.id, userId: revokedUserId } });
    const olderPendingClaim = await db.personClaim.create({ data: { spaceId: createdSpaceId, personId: editCandidate.id, userId: secondUser.id } });
    await db.personClaim.createMany({ data: Array.from({ length: 101 }, () => ({ spaceId: createdSpaceId,
      personId: editCandidate.id, userId: secondUser.id, status: "DECLINED" })) });
    assert.ok((await api(base, null, secondCookie)).data.myClaims.some((item) => item.id === olderPendingClaim.id),
      "a pending personal claim must remain visible after 100 closed claims");
    assert.ok((await api(`${base}/claims`, null, finalCookie)).data.some((item) => item.id === staleClaim.id),
      "a pending admin claim must remain visible after 100 closed claims");
    const staleClaimNotice = await db.notification.create({ data: { spaceId: createdSpaceId, recipientId: session.data.user.id,
      kind: "CLAIM_REQUEST", subjectId: staleClaim.id, actionRequired: true } });
    assert.equal((await api(`${base}/people/${editCandidate.id}`, { name: "Updated identity", revision: 0 }, finalCookie, "PATCH")).status, 200);
    assert.equal((await db.personClaim.findUnique({ where: { id: staleClaim.id } })).status, "DECLINED",
      "editing identity details must cancel a pending claim");
    assert.ok((await db.notification.findUnique({ where: { id: staleClaimNotice.id } })).resolvedAt);
    assert.ok(await db.notification.findFirst({ where: { spaceId: createdSpaceId, recipientId: revokedUserId,
      kind: "CLAIM_DECLINED", subjectId: staleClaim.id } }));
    const staleLink = await db.relationshipProposal.create({ data: { spaceId: createdSpaceId, fromPersonId: ownerId,
      toPersonId: editCandidate.id, type: "GUARDIAN", proposedById: revokedUserId,
      baseRevision: (await db.familySpace.findUnique({ where: { id: createdSpaceId }, select: { graphRevision: true } })).graphRevision } });
    const staleLinkNotice = await db.notification.create({ data: { spaceId: createdSpaceId, recipientId: session.data.user.id,
      kind: "RELATIONSHIP_PROPOSAL", subjectId: staleLink.id, actionRequired: true } });
    assert.equal((await api(`${base}/people/${editCandidate.id}`, { name: "Updated identity", revision: 1,
      visibility: "RESTRICTED" }, finalCookie, "PATCH")).status, 200);
    assert.equal((await db.relationshipProposal.findUnique({ where: { id: staleLink.id } })).status, "DECLINED",
      "restricting a person must cancel pending links to them");
    assert.ok((await db.notification.findUnique({ where: { id: staleLinkNotice.id } })).resolvedAt);
    const hiddenClaim = await db.personClaim.create({ data: { spaceId: createdSpaceId, personId: editCandidate.id, userId: revokedUserId } });
    assert.equal((await api(`${base}/claims/${hiddenClaim.id}`, { decision: "confirmed" }, finalCookie, "PATCH")).status, 409,
      "a restricted person must not be linked through a stale claim");
    const staleInvitation = await db.invitation.create({ data: { spaceId: createdSpaceId, targetUserId: revokedUserId,
      codeHash: randomUUID().replaceAll("-", "").repeat(2), expiresAt: new Date(Date.now() + 60_000) } });
    const staleInvitationNotice = await db.notification.create({ data: { spaceId: createdSpaceId, recipientId: revokedUserId,
      kind: "FAMILY_INVITATION", subjectId: staleInvitation.id, actionRequired: true } });
    const claimableAfterRevoke = await db.person.create({ data: { spaceId: createdSpaceId, name: "Unlinked review person", status: "PUBLISHED" } });
    const revokedClaim = await db.personClaim.create({ data: { spaceId: createdSpaceId, personId: claimableAfterRevoke.id, userId: revokedUserId } });
    const revokedProposal = await db.relationshipProposal.create({ data: { spaceId: createdSpaceId, fromPersonId: ownerId,
      toPersonId: claimableAfterRevoke.id, type: "GUARDIAN", proposedById: revokedUserId,
      baseRevision: (await db.familySpace.findUnique({ where: { id: createdSpaceId }, select: { graphRevision: true } })).graphRevision } });
    await db.notification.create({ data: { spaceId: createdSpaceId, recipientId: session.data.user.id,
      kind: "CLAIM_REQUEST", subjectId: revokedClaim.id, actionRequired: true } });
    assert.equal((await api(`${base}/memberships/${revokedUserId}`, { decision: "REVOKED" }, finalCookie, "PATCH")).status, 200);
    assert.equal((await db.personClaim.findUnique({ where: { id: revokedClaim.id } })).status, "DECLINED");
    assert.equal((await db.relationshipProposal.findUnique({ where: { id: revokedProposal.id } })).status, "DECLINED");
    assert.ok((await db.notification.findFirst({ where: { spaceId: createdSpaceId, kind: "CLAIM_REQUEST", subjectId: revokedClaim.id } })).resolvedAt);
    assert.equal((await db.invitation.findUnique({ where: { id: staleInvitation.id } })).status, "REVOKED",
      "removing a member must invalidate their unused invitation codes");
    assert.ok((await db.notification.findUnique({ where: { id: staleInvitationNotice.id } })).resolvedAt);
    assert.equal((await db.personClaim.findUnique({ where: { id: hiddenClaim.id } })).status, "DECLINED");
    assert.equal((await api("/api/auth/delete-user", { password: newPassword }, finalCookie)).data?.code, "OWNERSHIP_REQUIRED", "owner must transfer before deletion");
    assert.equal((await api(`${base}/ownership`, { targetUserId: session.data.user.id }, secondCookie)).status, 403, "only the owner can transfer");
    const transfer = await api(`${base}/ownership`, { targetUserId: secondUser.id }, finalCookie);
    assert.equal(transfer.status, 200, `ownership transfer failed: ${transfer.status} ${transfer.data?.error || ""}`);
    assert.equal((await api(base, null, secondCookie)).data.role, "OWNER");
    assert.ok((await api("/api/notifications", null, secondCookie)).data.items.some((item) => item.kind === "OWNERSHIP_TRANSFERRED"));
    assert.deepEqual((await api("/api/settings", null, finalCookie)).data.ownedSpaces, []);
    const departingProposal = await api(`${base}/relationship-proposals`, { from: ownerId, to: restricted.data.id, type: "guardian" }, finalCookie);
    assert.equal(departingProposal.status, 200);
    const departingInvitation = await db.invitation.create({ data: { spaceId: createdSpaceId,
      targetUserId: session.data.user.id, codeHash: randomUUID().replaceAll("-", "").repeat(2),
      expiresAt: new Date(Date.now() + 60_000) } });
    assert.equal((await api(`${base}/membership/leave`, {}, finalCookie)).status, 200);
    assert.equal((await api(base, null, finalCookie)).status, 404);
    assert.equal((await api(chatPath, null, finalCookie)).status, 404, "leaving must close old chat access");
    assert.equal((await api(chatPath, null, secondCookie)).status, 200, "remaining members keep their chat history");
    assert.equal((await api(`${chatPath}/messages`, { body: "Nobody else remains" }, secondCookie)).status, 409,
      "a conversation without another active participant must be read-only");
    assert.equal((await api(`${base}/people/search?q=Live`, null, finalCookie)).status, 404);
    assert.equal((await api(`${base}/branches?focusId=${ownerId}&direction=all`, null, finalCookie)).status, 404);
    assert.equal((await db.relationshipProposal.findUnique({ where: { id: departingProposal.data.id } })).status, "DECLINED");
    assert.equal((await db.invitation.findUnique({ where: { id: departingInvitation.id } })).status, "REVOKED");
    assert.equal((await db.person.findUnique({ where: { id: ownerId } })).linkedUserId, null);
    const deleted = await api("/api/auth/delete-user", { password: newPassword }, finalCookie);
    assert.equal(deleted.status, 200, `account deletion failed: ${deleted.status} ${deleted.data?.code || ""}`);
    assert.equal(await db.user.count({ where: { email } }), 0);
    assert.equal((await api(base, null, secondCookie)).data.persons.length > 0, true, "family tree must survive former owner's deletion");
    await db.person.createMany({ data: Array.from({ length: 210 }, (_, index) => ({
      spaceId: createdSpaceId, name: `Large tree member ${index}`, status: "PUBLISHED",
    })) });
    const largeOverview = await api(base, null, secondCookie);
    assert.equal(largeOverview.status, 200);
    assert.equal(largeOverview.data.persons.filter((person) => !person.draft).length, 200,
      "large trees should send only the first overview window");
    assert.ok(largeOverview.data.totalPeople > 200 && largeOverview.data.hasMorePeople);
    const remotePerson = (await api(`${base}/people/search?q=Large%20tree%20member%20209`, null, secondCookie)).data[0];
    assert.equal(remotePerson?.name, "Large tree member 209");
    const remoteBranch = await api(`${base}/branches?focusId=${remotePerson.id}&direction=all`, null, secondCookie);
    assert.equal(remoteBranch.status, 200);
    assert.ok(remoteBranch.data.persons.some((person) => person.id === remotePerson.id));
    console.log("Auth, family tree, profile, settings, notifications and messaging flows passed: access checks, unread/read state, edit/delete, en/bn browser.");
  } finally {
    child?.kill();
    if (createdSpaceId) {
      await db.relationship.deleteMany({ where: { spaceId: createdSpaceId } });
      await db.relationshipProposal.deleteMany({ where: { spaceId: createdSpaceId } });
      await db.auditEvent.deleteMany({ where: { spaceId: createdSpaceId } });
      await db.familySpace.delete({ where: { id: createdSpaceId } });
    }
    const user = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (user) await db.user.delete({ where: { id: user.id } });
    const secondUser = await db.user.findUnique({ where: { email: secondEmail }, select: { id: true } });
    if (secondUser) await db.user.delete({ where: { id: secondUser.id } });
    if (revokedUserId) await db.user.delete({ where: { id: revokedUserId } });
    await db.$disconnect();
  }
}

main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
