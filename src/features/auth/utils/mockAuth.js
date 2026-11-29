import { DEMO_USER } from "@/mocks/demoUser";

const DEMO_DELAY_MS = 350;

function demonstrate(result) {
  return new Promise((resolve) => setTimeout(() => resolve(result), DEMO_DELAY_MS));
}

export function mockLogin(email) {
  return demonstrate({ ok: email.trim().toLowerCase() === DEMO_USER.email });
}

export function mockRegister() {
  return demonstrate({ ok: true });
}

export function mockVerifyOtp(code) {
  return demonstrate({ ok: code !== "000000" });
}

export function mockRequestRecovery() {
  return demonstrate({ ok: true });
}

export function mockResetPassword() {
  return demonstrate({ ok: true });
}

export function maskEmail(email) {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "d***@example.com";
  return `${local.slice(0, 1)}***@${domain}`;
}
