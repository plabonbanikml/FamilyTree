const portrait = (name, initials, hue) => ({ name, initials, color: hue });

export const CURRENT_CHAT_USER = portrait("Demo User", "DU", "bg-primary-soft text-primary");
export const FAMILY_CONTACTS = [
  { id: "mariam", ...portrait("Mariam Rahman", "MR", "bg-brand-accent-soft text-brand-accent-foreground"), online: true },
  { id: "amina", ...portrait("Amina Rahman", "AR", "bg-success-soft text-success"), online: true },
  { id: "jalal", ...portrait("Jalal Rahman", "JR", "bg-information-soft text-information"), online: false },
  { id: "nila", ...portrait("Nila Hasan", "NH", "bg-danger-soft text-danger"), online: true },
  { id: "rafiq", ...portrait("Rafiq Hasan", "RH", "bg-warning-soft text-warning"), online: false },
  { id: "sami", ...portrait("Sami Hasan", "SH", "bg-primary-soft text-primary"), online: false },
  { id: "tara", ...portrait("Tara Hasan", "TH", "bg-brand-accent-soft text-brand-accent-foreground"), online: true },
];

export const INITIAL_CONVERSATIONS = [
  { id: "chat-amina", type: "private", name: "Amina Rahman", avatar: FAMILY_CONTACTS[1], participantIds: ["amina"], unread: 2, pinned: true, muted: false, archived: false, messages: [
    { id: "a1", senderId: "amina", content: "I found Grandma's recipe notebook! 📖", time: "2026-11-28T10:20:00+06:00", status: "read", reactions: ["❤️"] },
    { id: "a2", senderId: "demo-user-001", content: "Bring it on Sunday, please!", time: "2026-11-28T10:23:00+06:00", status: "read", reactions: [] },
    { id: "a3", senderId: "amina", content: "Absolutely. I can almost taste that mango pickle already 😄", time: "2026-11-28T10:28:00+06:00", status: "delivered", reactions: [] },
  ] },
  { id: "chat-family", type: "group", name: "Rahman Family", avatar: { ...portrait("Rahman Family", "RF", "bg-primary-soft text-primary"), group: true }, participantIds: ["mariam", "amina", "jalal", "nila", "rafiq", "sami", "tara"], unread: 4, pinned: true, muted: false, archived: false, messages: [
    { id: "g1", senderId: "mariam", content: "Sunday lunch is at our place this week. Everyone is welcome! 🍲", time: "2026-11-28T09:05:00+06:00", status: "read", reactions: ["❤️", "😋"] },
    { id: "g2", senderId: "sami", content: "I'll bring dessert!", time: "2026-11-28T09:14:00+06:00", status: "read", reactions: [] },
    { id: "g3", senderId: "demo-user-001", content: "Looking forward to seeing everyone 💜", time: "2026-11-28T09:30:00+06:00", status: "read", reactions: [] },
  ] },
  { id: "chat-nila", type: "private", name: "Nila Hasan", avatar: FAMILY_CONTACTS[3], participantIds: ["nila"], unread: 1, pinned: false, muted: false, archived: false, messages: [
    { id: "n1", senderId: "nila", content: "The garden looks so lovely after the rain 🌿", time: "2026-11-27T18:40:00+06:00", status: "read", reactions: [] },
  ] },
  { id: "chat-mariam", type: "private", name: "Mariam Rahman", avatar: FAMILY_CONTACTS[0], participantIds: ["mariam"], unread: 0, pinned: false, muted: true, archived: false, messages: [
    { id: "m1", senderId: "mariam", content: "I found some old family photographs to share with you.", time: "2026-11-26T14:15:00+06:00", status: "read", reactions: [] },
  ] },
  { id: "chat-rafiq", type: "private", name: "Rafiq Hasan", avatar: FAMILY_CONTACTS[4], participantIds: ["rafiq"], unread: 0, pinned: false, muted: false, archived: false, messages: [
    { id: "r1", senderId: "demo-user-001", content: "Thanks for helping me with the bookshelf!", time: "2026-11-24T11:10:00+06:00", status: "read", reactions: [] },
  ] },
];

export const QUICK_EMOJI = ["😊", "❤️", "😂", "🥰", "👍", "🎉", "🙏", "🌿", "✨", "😋", "💜", "😄"];
