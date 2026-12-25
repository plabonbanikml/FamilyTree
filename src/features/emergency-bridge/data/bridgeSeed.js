export const INITIAL_BRIDGE_PROFILES = [
  {
    id: "mariam",
    name: "Mariam Rahman",
    relationKey: "relations.grandmother",
    portrait: "/images/family/Fatemabegum_1stgen.jpg",
    age: 74,
    token: "ft-emg-mariam-92k4",
    active: true,
    bloodGroup: "O+",
    allergies: "Penicillin, Sulfa drugs",
    medications: "Amlodipine 5mg (morning), Metformin 500mg (after meals)",
    conditions: "Hypertension, Type 2 Diabetes",
    doctorNote: "Prefers Square Hospital Dhaka. Speaks Bengali primarily.",
    contacts: [
      { id: "c-1", name: "Rafiq Hasan", relation: "Son-in-law", phone: "+8801711000201", priority: 1 },
      { id: "c-2", name: "Amina Rahman", relation: "Daughter", phone: "+8801711000202", priority: 2 },
    ],
    visibility: {
      showBloodGroup: true,
      showAllergies: true,
      showMedications: true,
      showConditions: true,
      showEmergencyContacts: true,
      notifyFamilyOnScan: true,
    },
    automation: {
      autoCaptureGpsOnScan: true,
      autoNotifyFamilyInApp: true,
      autoPostEmergencyFeed: true,
    },
    photoId: {
      enabled: true,
      consentDate: "2026-12-01",
      strictEmergencyOnly: true,
    },
    scans: [
      {
        id: "sc-1",
        time: "2026-12-08 10:15",
        source: "qr_scan",
        situation: "Clinic check-in test",
        location: "Dhanmondi 27, Dhaka",
        lat: 23.7509,
        lng: 90.3776,
        accuracyMeters: 22,
        mapsUrl: "geo:23.750900,90.377600?q=23.750900,90.377600",
        notified: true,
        channels: [
          { contactName: "Rafiq Hasan", phone: "+8801711000201", inAppStatus: "delivered", externalSms: "not_supported_self_hosted", externalPhoneCall: "manual_device_dialer_only" },
          { contactName: "Amina Rahman", phone: "+8801711000202", inAppStatus: "delivered", externalSms: "not_supported_self_hosted", externalPhoneCall: "manual_device_dialer_only" },
        ],
      },
    ],
  },
  {
    id: "self",
    name: "Sami Hasan",
    relationKey: "relations.self",
    portrait: "/images/family/Ahsan_Habib_gen3.jpg",
    age: 26,
    token: "ft-emg-sami-47x8",
    active: true,
    bloodGroup: "B+",
    allergies: "None known",
    medications: "None",
    conditions: "Mild seasonal asthma (carries inhaler)",
    doctorNote: "Notify family contacts immediately if unconscious.",
    contacts: [
      { id: "c-3", name: "Rafiq Hasan", relation: "Father", phone: "+8801711000201", priority: 1 },
      { id: "c-4", name: "Nila Hasan", relation: "Sister", phone: "+8801711000209", priority: 2 },
    ],
    visibility: {
      showBloodGroup: true,
      showAllergies: true,
      showMedications: false,
      showConditions: true,
      showEmergencyContacts: true,
      notifyFamilyOnScan: true,
    },
    automation: {
      autoCaptureGpsOnScan: true,
      autoNotifyFamilyInApp: true,
      autoPostEmergencyFeed: true,
    },
    photoId: {
      enabled: true,
      consentDate: "2026-12-05",
      strictEmergencyOnly: true,
    },
    scans: [],
  },
  {
    id: "rafiq",
    name: "Rafiq Hasan",
    relationKey: "relations.father",
    portrait: "/images/family/Faizur_Rahman_Ahmed_gen2.jpg",
    age: 54,
    token: "ft-emg-rafiq-61m2",
    active: true,
    bloodGroup: "A+",
    allergies: "Aspirin",
    medications: "Atorvastatin 10mg (night)",
    conditions: "Mild cholesterol management",
    doctorNote: "Travels frequently between Dhaka and Chattogram.",
    contacts: [
      { id: "c-5", name: "Amina Rahman", relation: "Spouse", phone: "+8801711000202", priority: 1 },
      { id: "c-6", name: "Sami Hasan", relation: "Son", phone: "+8801711000101", priority: 2 },
    ],
    visibility: {
      showBloodGroup: true,
      showAllergies: true,
      showMedications: true,
      showConditions: false,
      showEmergencyContacts: true,
      notifyFamilyOnScan: true,
    },
    automation: {
      autoCaptureGpsOnScan: true,
      autoNotifyFamilyInApp: true,
      autoPostEmergencyFeed: true,
    },
    photoId: {
      enabled: false,
      consentDate: null,
      strictEmergencyOnly: true,
    },
    scans: [],
  },
];

export function generateBridgeToken(memberId) {
  const randomPart = Math.random().toString(36).slice(2, 6);
  const timePart = Date.now().toString(36).slice(-3);
  return `ft-emg-${memberId}-${randomPart}${timePart}`;
}

export function findBridgeProfileByToken(token, profiles = INITIAL_BRIDGE_PROFILES) {
  return profiles.find((profile) => profile.token === token) || null;
}

export function buildLocationUri(lat, lng) {
  if (typeof lat !== "number" || typeof lng !== "number" || Number.isNaN(lat) || Number.isNaN(lng)) {
    return null;
  }
  const latStr = lat.toFixed(6);
  const lngStr = lng.toFixed(6);
  const template = process.env.NEXT_PUBLIC_SELF_HOSTED_MAP_URL || "";
  if (template && template.includes("{lat}") && template.includes("{lng}")) {
    return template
      .replaceAll("{lat}", encodeURIComponent(latStr))
      .replaceAll("{lng}", encodeURIComponent(lngStr));
  }
  return `geo:${latStr},${lngStr}?q=${latStr},${lngStr}`;
}
