export const CARE_PEOPLE = [
  { id: "mariam", name: "Mariam Rahman", initials: "MR", relation: "Grandmother" },
  { id: "jalal", name: "Jalal Rahman", initials: "JR", relation: "Grandfather" },
  { id: "amina", name: "Amina Rahman", initials: "AR", relation: "Mother" },
  { id: "rafiq", name: "Rafiq Hasan", initials: "RH", relation: "Father" },
  { id: "nila", name: "Nila Hasan", initials: "NH", relation: "Daughter" },
  { id: "sami", name: "Sami Hasan", initials: "SH", relation: "Son" },
  { id: "tara", name: "Tara Hasan", initials: "TH", relation: "Daughter" },
];

export const CARE_CATEGORIES = ["medical", "nutrition", "hydration", "physical", "appointment", "wellness", "daily", "custom"];

export const INITIAL_CARE_STATE = {
  currentRole: "caregiver",
  grants: [
    { caregiverId: "demo-user-001", recipientId: "mariam", categories: ["medical", "nutrition", "hydration", "appointment", "daily"], status: "accepted" },
    { caregiverId: "amina", recipientId: "mariam", categories: ["medical", "daily"], status: "accepted" },
    { caregiverId: "amina", recipientId: "demo-user-001", categories: ["daily", "wellness"], status: "accepted" },
  ],
  requests: [{ id: "request-1", caregiverId: "rafiq", recipientId: "mariam", categories: ["daily", "appointment"], status: "pending" }],
  tasks: [
    { id: "care-1", recipientId: "mariam", title: "Morning medicine", category: "medical", instructions: "Follow the written care plan.", startDate: "2026-11-28", endDate: "2026-12-31", times: ["08:00"], recurrence: "daily", assignedTo: "demo-user-001", reminder: "15min", prescriptionId: "prescription-1", occurrences: [{ date: "2026-11-28", time: "08:00", status: "completed", actorId: "demo-user-001", confirmedAt: "2026-11-28T08:05:00+06:00" }] },
    { id: "care-2", recipientId: "mariam", title: "Drink a glass of water", category: "hydration", instructions: "Offer water with breakfast.", startDate: "2026-11-28", endDate: "2026-12-31", times: ["09:00", "14:00", "19:00"], recurrence: "daily", assignedTo: "demo-user-001", reminder: "atTime", occurrences: [{ date: "2026-11-28", time: "09:00", status: "unconfirmed", actorId: null, confirmedAt: null }] },
    { id: "care-3", recipientId: "demo-user-001", title: "Gentle morning stretch", category: "physical", instructions: "A comfortable short stretch.", startDate: "2026-11-28", endDate: "2026-11-28", times: ["10:30"], recurrence: "once", assignedTo: "amina", reminder: "atTime", occurrences: [{ date: "2026-11-28", time: "10:30", status: "due", actorId: null, confirmedAt: null }] },
    { id: "care-4", recipientId: "mariam", title: "Family doctor appointment", category: "appointment", instructions: "Bring the appointment card.", startDate: "2026-12-02", endDate: "2026-12-02", times: ["11:00"], recurrence: "once", assignedTo: "demo-user-001", reminder: "1day", occurrences: [] },
    { id: "care-5", recipientId: "demo-user-001", title: "Afternoon check-in", category: "daily", instructions: "Call and see how the day is going.", startDate: "2026-11-28", endDate: "2026-11-28", times: ["16:00"], recurrence: "once", assignedTo: "amina", reminder: "atTime", occurrences: [] },
  ],
  prescriptions: [{ id: "prescription-1", recipientId: "mariam", medicine: "Example medicine", doctor: "Dr. Samira Karim", date: "2026-11-20", notes: "Fictional sample only", fileName: "care-plan-preview.pdf", sharedWith: ["demo-user-001"], review: false, schedules: ["care-1"] }],
  activity: [{ id: "history-1", taskId: "care-1", recipientId: "mariam", actorId: "demo-user-001", status: "completed", date: "2026-11-28", time: "08:05", label: "Morning medicine" }],
};
