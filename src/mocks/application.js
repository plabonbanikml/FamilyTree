export const MOCK_UNREAD_MESSAGES = 2;

export const NOTIFICATIONS = [
  { id: "emergency", group: "alerts", key: "emergency", href: "/emergency", important: true, needsAction: true, read: false },
  { id: "care-reminder", group: "alerts", key: "careReminder", href: "/family-care", important: false, needsAction: true, read: false },
  { id: "tree-request", group: "requests", key: "treeRequest", href: "/family-tree", important: false, needsAction: true, read: false },
  { id: "care-confirmation", group: "requests", key: "careConfirmation", href: "/family-care", important: false, needsAction: true, read: false },
  { id: "event-invite", group: "requests", key: "eventInvite", href: "/events", important: false, needsAction: true, read: false },
  { id: "social", group: "activity", key: "social", href: "/social-feed", important: false, needsAction: false, read: true },
];

export const DASHBOARD_SCHEDULE = [
  { key: "careCheck", time: "2026-01-01T09:00:00+06:00", href: "/family-care" },
  { key: "familyCall", time: "2026-01-01T18:30:00+06:00", href: "/messages" },
];

export const DASHBOARD_EVENTS = [
  { key: "gathering", when: "weekend", href: "/events" },
  { key: "birthday", when: "nextWeek", href: "/events" },
];

export const DASHBOARD_ACTIVITY = [
  { key: "photo", person: "Mariam Rahman", href: "/social-feed" },
  { key: "tree", person: "Amina Rahman", href: "/family-tree" },
];
