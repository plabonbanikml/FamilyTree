export const TRUST_MILESTONES = [
  { key: "profile", points: 25 },
  { key: "kyc", points: 45 },
  { key: "vault", points: 30 },
];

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

export const AUTHOR_METADATA = {
  "member-amina": {
    avatar: "/images/family/Aysha_foyez_gen2.jpg",
    badge: "golden",
    familyName: "Rahman Family",
  },
  "member-mariam": {
    avatar: "/images/family/Fatemabegum_1stgen.jpg",
    badge: "golden",
    familyName: "Rahman Family",
  },
  "demo-user-001": {
    avatar: "/images/family/Humayun_ahmed_gen3.jpg",
    badge: "blue",
    familyName: "Rahman Family",
  },
};

export const POST_PHOTO_OVERRIDES = {
  "post-2": "/images/editorial/vintage-sofa.jpg",
  "post-1": "/images/editorial/multigen-garden.avif",
};

// Strictly Blue or Golden verified people eligible for Social Feed Suggestions.
// Connecting adds them ONLY to Social Feed — never to Family Tree / Family Space.
export const VERIFIED_SUGGESTIONS = [
  {
    id: "vs-rafiq",
    name: "Rafiq Hasan",
    avatar: "/images/family/Ahsan_Habib_gen3.jpg",
    badge: "golden",
    points: 100,
    familyLabel: "Hasan Family",
    verifiedFamilyMembers: [
      {
        id: "vs-salma",
        name: "Salma Hasan",
        avatar: "/images/family/Guliketin_gen3.png",
        badge: "golden",
        points: 100,
        via: "Rafiq Hasan",
        familyLabel: "Hasan Family",
      },
      {
        id: "vs-tanim",
        name: "Tanim Hasan",
        avatar: "/images/family/Nuhash_humayun_gen4.png",
        badge: "blue",
        points: 70,
        via: "Rafiq Hasan",
        familyLabel: "Hasan Family",
      },
    ],
  },
  {
    id: "vs-farzana",
    name: "Farzana Kabir",
    avatar: "/images/family/Rukhsana_ahmed_gen3.jpg",
    badge: "blue",
    points: 70,
    familyLabel: "Kabir Family",
    verifiedFamilyMembers: [
      {
        id: "vs-mahmud",
        name: "Mahmud Kabir",
        avatar: "/images/family/Muhammed_Zafar_Iqbal_gen3.jpg",
        badge: "golden",
        points: 100,
        via: "Farzana Kabir",
        familyLabel: "Kabir Family",
      },
    ],
  },
  {
    id: "vs-kamrul",
    name: "Kamrul Islam",
    avatar: "/images/family/Faizur_Rahman_Ahmed_gen2.jpg",
    badge: "golden",
    points: 100,
    familyLabel: "Islam Family",
    verifiedFamilyMembers: [],
  },
];
