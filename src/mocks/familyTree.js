export const FAMILY_MEMBERS = [
  { id: "mariam", uid: "FT-MOCK-001", name: "Mariam Rahman", initials: "MR", roleKey: "grandmother", generation: 0, parentIds: [], spouseIds: ["jalal"], relationLinks: [] },
  { id: "jalal", uid: "FT-MOCK-002", name: "Jalal Rahman", initials: "JR", roleKey: "grandfather", generation: 0, parentIds: [], spouseIds: ["mariam"], relationLinks: [] },
  { id: "amina", uid: "FT-MOCK-003", name: "Amina Rahman", initials: "AR", roleKey: "mother", generation: 1, parentIds: ["mariam", "jalal"], spouseIds: ["rafiq"], relationLinks: [] },
  { id: "rafiq", uid: "FT-MOCK-004", name: "Rafiq Hasan", initials: "RH", roleKey: "father", generation: 1, parentIds: [], spouseIds: ["amina"], relationLinks: [] },
  { id: "nila", uid: "FT-MOCK-005", name: "Nila Hasan", initials: "NH", roleKey: "daughter", generation: 2, parentIds: ["amina", "rafiq"], spouseIds: [], relationLinks: [] },
  { id: "sami", uid: "FT-MOCK-006", name: "Sami Hasan", initials: "SH", roleKey: "son", generation: 2, parentIds: ["amina", "rafiq"], spouseIds: [], relationLinks: [] },
  { id: "tara", uid: "FT-MOCK-007", name: "Tara Hasan", initials: "TH", roleKey: "daughter", generation: 2, parentIds: ["amina", "rafiq"], spouseIds: [], relationLinks: [] },
];
