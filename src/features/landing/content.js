import {
  Network,
  Newspaper,
  Siren,
  MessagesSquare,
  CalendarDays,
  HeartHandshake,
  BookHeart,
} from "lucide-react";

export { FAMILY_MEMBERS } from "@/mocks/familyTree";

export const FEATURES = [
  {
    key: "tree",
    icon: Network,
  },
  {
    key: "feed",
    icon: Newspaper,
  },
  {
    key: "emergency",
    icon: Siren,
  },
  {
    key: "messages",
    icon: MessagesSquare,
  },
  {
    key: "events",
    icon: CalendarDays,
  },
  {
    key: "care",
    icon: HeartHandshake,
  },
  {
    key: "legacy",
    icon: BookHeart,
  },
];

export const STEPS = [
  {
    number: 1,
    key: "create",
  },
  {
    number: 2,
    key: "connect",
  },
  {
    number: 3,
    key: "stay",
  },
];

