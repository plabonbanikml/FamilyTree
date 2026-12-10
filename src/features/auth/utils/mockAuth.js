export function maskEmail(email) {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "d***@example.com";
  return `${local.slice(0, 1)}***@${domain}`;
}
