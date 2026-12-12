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

export const LANDING_TREE_NODES = [
  // Generation 1
  {
    id: "ajimuddin",
    initials: "আআ",
    generation: 1,
    x: 330,
    y: 12,
    portrait: "/images/family/Ajimuddin_ahmed_1stgen.jpg",
    relatedIds: ["fatema", "faizur"],
  },
  {
    id: "fatema",
    initials: "ফব",
    generation: 1,
    x: 510,
    y: 12,
    portrait: "/images/family/Fatemabegum_1stgen.jpg",
    relatedIds: ["ajimuddin", "faizur"],
  },
  {
    id: "abul",
    initials: "আহ",
    generation: 1,
    x: 690,
    y: 12,
    portrait: "/images/family/Abul_hossain_1stgen.jpg",
    relatedIds: ["khairunnesa", "aysha"],
  },
  {
    id: "khairunnesa",
    initials: "খন",
    generation: 1,
    x: 870,
    y: 12,
    portrait: "/images/family/khairunnesa_1stgen.jpg",
    relatedIds: ["abul", "aysha"],
  },

  // Generation 2
  {
    id: "faizur",
    initials: "ফর",
    generation: 2,
    x: 420,
    y: 138,
    portrait: "/images/family/Faizur_Rahman_Ahmed_gen2.jpg",
    relatedIds: ["ajimuddin", "fatema", "aysha", "humayun", "zafar", "ahsan", "sufia", "mamtaz", "rukhsana"],
  },
  {
    id: "aysha",
    initials: "আফ",
    generation: 2,
    x: 780,
    y: 138,
    portrait: "/images/family/Aysha_foyez_gen2.jpg",
    relatedIds: ["abul", "khairunnesa", "faizur", "humayun", "zafar", "ahsan", "sufia", "mamtaz", "rukhsana"],
  },

  // Generation 3
  {
    id: "gultekin",
    initials: "গখ",
    generation: 3,
    x: 75,
    y: 264,
    portrait: "/images/family/Guliketin_gen3.png",
    relatedIds: ["humayun", "nuhash"],
  },
  {
    id: "humayun",
    initials: "হআ",
    generation: 3,
    x: 235,
    y: 264,
    portrait: "/images/family/Humayun_ahmed_gen3.jpg",
    relatedIds: ["faizur", "aysha", "gultekin", "shawon", "nuhash", "zafar", "ahsan"],
  },
  {
    id: "shawon",
    initials: "মশ",
    generation: 3,
    x: 390,
    y: 264,
    portrait: "/images/family/Shawon%20gen3.png",
    relatedIds: ["humayun"],
  },
  {
    id: "zafar",
    initials: "জই",
    generation: 3,
    x: 540,
    y: 264,
    portrait: "/images/family/Muhammed_Zafar_Iqbal_gen3.jpg",
    relatedIds: ["faizur", "aysha", "humayun", "ahsan", "sufia", "mamtaz", "rukhsana"],
  },
  {
    id: "ahsan",
    initials: "আহ",
    generation: 3,
    x: 685,
    y: 264,
    portrait: "/images/family/Ahsan_Habib_gen3.jpg",
    relatedIds: ["faizur", "aysha", "humayun", "zafar", "sufia", "mamtaz", "rukhsana"],
  },
  {
    id: "sufia",
    initials: "সহ",
    generation: 3,
    x: 830,
    y: 264,
    portrait: "/images/family/sufia_hayder_gen3.jpg",
    relatedIds: ["faizur", "aysha", "humayun", "zafar", "ahsan", "mamtaz", "rukhsana"],
  },
  {
    id: "mamtaz",
    initials: "মশ",
    generation: 3,
    x: 975,
    y: 264,
    portrait: "/images/family/Mamtaz_shahid_gen3.jpg",
    relatedIds: ["faizur", "aysha", "humayun", "zafar", "ahsan", "sufia", "rukhsana"],
  },
  {
    id: "rukhsana",
    initials: "রআ",
    generation: 3,
    x: 1120,
    y: 264,
    portrait: "/images/family/Rukhsana_ahmed_gen3.jpg",
    relatedIds: ["faizur", "aysha", "humayun", "zafar", "ahsan", "sufia", "mamtaz"],
  },

  // Generation 4
  {
    id: "nuhash",
    initials: "নহ",
    generation: 4,
    x: 155,
    y: 406,
    portrait: "/images/family/Nuhash_humayun_gen4.png",
    relatedIds: ["humayun", "gultekin"],
  },
];

export const EMOTIONAL_STORIES = [
  {
    key: "roots",
    image: "/images/editorial/heritage-roots.webp",
    objectPosition: "object-top",
  },
  {
    key: "evenings",
    image: "/images/editorial/nostalgia-1980.jpg",
    objectPosition: "object-center",
  },
  {
    key: "presence",
    image: "/images/editorial/birthday-candles.jpg",
    objectPosition: "object-center",
  },
];

export const MOMENT_SHOWCASES = [
  {
    key: "emergencyFeed",
    image: "/images/scenes/care.jpg",
    href: "/emergency",
    avatars: [
      { name: "Mariam Rahman", src: "/images/portraits/mariam.jpg", initials: "MR" },
      { name: "Amina Rahman", src: "/images/portraits/amina.jpg", initials: "AR" },
      { name: "Rafiq Hasan", src: "/images/portraits/rafiq.jpg", initials: "RH" },
    ],
  },
  {
    key: "emergencyBridge",
    image: "/images/editorial/multigen-garden.avif",
    href: "/emergency",
    avatars: [
      { name: "Jalal Rahman", src: "/images/portraits/jalal.jpg", initials: "JR" },
      { name: "Nila Hasan", src: "/images/portraits/nila.jpg", initials: "NH" },
    ],
  },
  {
    key: "gathering",
    image: "/images/editorial/birthday-candles.jpg",
    href: "/events",
    avatars: [
      { name: "Jalal Rahman", src: "/images/portraits/jalal.jpg", initials: "JR" },
      { name: "Amina Rahman", src: "/images/portraits/amina.jpg", initials: "AR" },
      { name: "Rafiq Hasan", src: "/images/portraits/rafiq.jpg", initials: "RH" },
    ],
  },
  {
    key: "care",
    image: "/images/scenes/care.jpg",
    href: "/family-care",
    avatars: [
      { name: "Mariam Rahman", src: "/images/portraits/mariam.jpg", initials: "MR" },
      { name: "Amina Rahman", src: "/images/portraits/amina.jpg", initials: "AR" },
    ],
  },
  {
    key: "legacy",
    image: "/images/editorial/heritage-roots.webp",
    href: "/death-vault",
    avatars: [
      { name: "Jalal Rahman", src: "/images/portraits/jalal.jpg", initials: "JR" },
      { name: "Nila Hasan", src: "/images/portraits/nila.jpg", initials: "NH" },
    ],
  },
];

export const FEATURES = [
  {
    key: "tree",
    icon: Network,
    href: "/family-tree",
    previewImage: "/images/editorial/wedding-portrait.jpg",
  },
  {
    key: "feed",
    icon: Newspaper,
    href: "/social-feed",
    previewImage: "/images/editorial/vintage-sofa.jpg",
  },
  {
    key: "emergency",
    icon: Siren,
    href: "/emergency",
    previewImage: "/images/scenes/care.jpg",
  },
  {
    key: "messages",
    icon: MessagesSquare,
    href: "/messages",
    previewImage: "/images/editorial/multigen-garden.avif",
  },
  {
    key: "events",
    icon: CalendarDays,
    href: "/events",
    previewImage: "/images/editorial/festival-lights.jpg",
  },
  {
    key: "care",
    icon: HeartHandshake,
    href: "/family-care",
    previewImage: "/images/editorial/sunset-swing.jpg",
  },
  {
    key: "legacy",
    icon: BookHeart,
    href: "/death-vault",
    previewImage: "/images/editorial/beach-family.jpg",
  },
];

export const STEPS = [
  {
    number: 1,
    key: "create",
    image: "/images/editorial/multigen-garden.avif",
  },
  {
    number: 2,
    key: "connect",
    image: "/images/editorial/festival-lights.jpg",
  },
  {
    number: 3,
    key: "stay",
    image: "/images/editorial/beach-family.jpg",
  },
];

export const PRIVACY_GALLERY = [
  { key: "sofa", src: "/images/editorial/vintage-sofa.jpg" },
  { key: "wedding", src: "/images/editorial/wedding-portrait.jpg" },
  { key: "sunset", src: "/images/editorial/sunset-swing.jpg" },
  { key: "beach", src: "/images/editorial/beach-family.jpg" },
];
