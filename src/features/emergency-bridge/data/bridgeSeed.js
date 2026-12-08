export const INITIAL_BRIDGE_PROFILES = [
  {
    id: "mariam",
    name: "Mariam Begum",
    relationKey: "relations.grandmother",
    age: 74,
    token: "ft-emg-mariam-92k4",
    active: true,
    bloodGroup: "O+",
    allergies: "Penicillin, Sulfa drugs",
    medications: "Amlodipine 5mg (morning), Metformin 500mg (after meals)",
    conditions: "Hypertension, Type 2 Diabetes",
    doctorNote: "Prefers Square Hospital Dhaka. Speaks Bengali primarily.",
    contacts: [
      { id: "c-1", name: "Tariq Rahman", relation: "Son", phone: "+8801711000201" },
      { id: "c-2", name: "Amina Rahman", relation: "Granddaughter", phone: "+8801711000202" },
    ],
    visibility: {
      showBloodGroup: true,
      showAllergies: true,
      showMedications: true,
      showConditions: true,
      showEmergencyContacts: true,
      notifyFamilyOnScan: true,
    },
    scans: [
      {
        id: "sc-1",
        time: "2026-12-02 10:15",
        location: "Dhanmondi Clinic Check-in",
        notified: true,
      },
    ],
  },
  {
    id: "self",
    name: "Demo User",
    relationKey: "relations.self",
    age: 24,
    token: "ft-emg-demo-47x8",
    active: true,
    bloodGroup: "B+",
    allergies: "None known",
    medications: "None",
    conditions: "Mild seasonal asthma (carries inhaler)",
    doctorNote: "Notify family contacts immediately if unconscious.",
    contacts: [
      { id: "c-3", name: "Tariq Rahman", relation: "Father", phone: "+8801711000201" },
      { id: "c-4", name: "Farah Karim", relation: "Sister", phone: "+8801711000209" },
    ],
    visibility: {
      showBloodGroup: true,
      showAllergies: true,
      showMedications: false,
      showConditions: true,
      showEmergencyContacts: true,
      notifyFamilyOnScan: true,
    },
    scans: [],
  },
  {
    id: "tariq",
    name: "Tariq Rahman",
    relationKey: "relations.father",
    age: 54,
    token: "ft-emg-tariq-61m2",
    active: true,
    bloodGroup: "A+",
    allergies: "Aspirin",
    medications: "Atorvastatin 10mg (night)",
    conditions: "Mild cholesterol management",
    doctorNote: "Travels frequently between Dhaka and Chattogram.",
    contacts: [
      { id: "c-5", name: "Amina Rahman", relation: "Daughter", phone: "+8801711000202" },
    ],
    visibility: {
      showBloodGroup: true,
      showAllergies: true,
      showMedications: true,
      showConditions: false,
      showEmergencyContacts: true,
      notifyFamilyOnScan: true,
    },
    scans: [],
  },
];

export function generateBridgeToken(memberId) {
  const randomPart = Math.random().toString(36).slice(2, 6);
  const timePart = Date.now().toString(36).slice(-3);
  return `ft-emg-${memberId}-${randomPart}${timePart}`;
}

export function findBridgeProfileByToken(token) {
  return INITIAL_BRIDGE_PROFILES.find((profile) => profile.token === token) || null;
}
