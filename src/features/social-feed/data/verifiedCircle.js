export function computeTrustProfile({ profileComplete, kycVerified, vaultActive }) {
  const points =
    (profileComplete ? 25 : 0) +
    (kycVerified ? 45 : 0) +
    (vaultActive ? 30 : 0);

  let tier = "unverified";
  if (kycVerified && vaultActive && points >= 100) {
    tier = "golden";
  } else if (kycVerified && points >= 70) {
    tier = "blue";
  }

  return {
    points,
    tier,
    discoverableInFeed: tier === "blue" || tier === "golden",
  };
}
