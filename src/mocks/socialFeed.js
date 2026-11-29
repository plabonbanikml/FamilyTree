const recipeArtwork = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 620"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#f1d7a8"/><stop offset="1" stop-color="#c47a4a"/></linearGradient></defs><rect width="900" height="620" fill="url(#a)"/><circle cx="450" cy="325" r="230" fill="#f9f1df"/><circle cx="450" cy="325" r="194" fill="#ad463a"/><circle cx="400" cy="280" r="28" fill="#f2b84b"/><circle cx="500" cy="350" r="34" fill="#f2b84b"/><circle cx="440" cy="400" r="25" fill="#84a65c"/><path d="M320 320q80-110 155-14t118 4" fill="none" stroke="#f5d694" stroke-width="13" stroke-linecap="round"/><text x="450" y="585" text-anchor="middle" font-family="sans-serif" font-size="27" fill="#fff8eb">A family recipe, passed down with love</text></svg>')}`;
const gatheringArtwork = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 620"><defs><linearGradient id="b" x2="0" y2="1"><stop stop-color="#b8d2bd"/><stop offset="1" stop-color="#728c70"/></linearGradient></defs><rect width="900" height="620" fill="url(#b)"/><circle cx="720" cy="115" r="63" fill="#f3d48e"/><path d="M0 360q175-90 350 0t350 0 300 0v260H0" fill="#718a61"/><rect x="180" y="300" width="540" height="210" rx="26" fill="#f6ead7"/><path d="M220 365h460M240 430h420" stroke="#bc8c63" stroke-width="12" stroke-linecap="round"/><circle cx="320" cy="255" r="52" fill="#b76f58"/><circle cx="450" cy="238" r="58" fill="#69506f"/><circle cx="580" cy="255" r="52" fill="#d49b4d"/><path d="M265 308q55 120 110 0M390 296q60 145 120 0M525 308q55 120 110 0" fill="#f1d4bd"/><text x="450" y="570" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#fff8eb">Together is our favorite place</text></svg>')}`;

export const INITIAL_POSTS = [
  {
    id: "post-2",
    kind: "post",
    scope: "family",
    language: "en",
    author: { id: "member-amina", name: "Amina Rahman", initials: "AR" },
    createdAt: "2026-11-25T15:30:00+06:00",
    updatedAt: null,
    content: "Found Grandma's old recipe notebook today. I will bring it to our next family gathering so we can make her mango pickle together. The little handwritten notes in the margins are my favorite part.",
    image: { src: recipeArtwork, name: "Grandma's mango pickle recipe" },
    images: [{ src: recipeArtwork, name: "Grandma's mango pickle recipe" }],
    comments: [
      { id: "comment-1", author: { id: "member-mariam", name: "Mariam Rahman", initials: "MR" }, content: "I remember that recipe!", language: "en", createdAt: "2026-11-25T16:00:00+06:00", updatedAt: null },
    ],
  },
  {
    id: "post-1",
    kind: "post",
    scope: "family",
    language: "en",
    author: { id: "member-mariam", name: "Mariam Rahman", initials: "MR" },
    createdAt: "2026-11-22T10:00:00+06:00",
    updatedAt: null,
    content: "A quiet afternoon with the family. We sat in the garden after lunch and listened to everyone's childhood stories. I hope we make this a regular Sunday tradition.",
    image: { src: gatheringArtwork, name: "A family afternoon together" },
    images: [{ src: gatheringArtwork, name: "A family afternoon together" }],
    comments: [],
  },
];
