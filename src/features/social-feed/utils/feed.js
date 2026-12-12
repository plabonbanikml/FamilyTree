export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function canPublishPost(content, image) {
  return Boolean(cleanText(content) || (Array.isArray(image) ? image.length : image));
}

export function sortPosts(posts) {
  return [...posts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function createPost({ id, author, content, image = null, images = null, createdAt }) {
  const allImages = images || (image ? [image] : []);
  if (!canPublishPost(content, allImages)) return null;
  return { id, kind: "post", scope: "family", author, content: cleanText(content), image: allImages[0] || null, images: allImages, createdAt, updatedAt: null, comments: [] };
}

export function editPost(posts, postId, authorId, content, updatedAt) {
  return posts.map((post) => post.id === postId && post.author.id === authorId
    ? { ...post, content: cleanText(content), updatedAt }
    : post);
}

export function deletePost(posts, postId, authorId) {
  return posts.filter((post) => post.id !== postId || post.author.id !== authorId);
}

export function addComment(posts, postId, comment) {
  if (!cleanText(comment.content)) return posts;
  return posts.map((post) => post.id === postId
    ? { ...post, comments: [...post.comments, { ...comment, content: cleanText(comment.content) }] }
    : post);
}

export function editComment(posts, postId, commentId, authorId, content, updatedAt) {
  if (!cleanText(content)) return posts;
  return posts.map((post) => post.id === postId
    ? { ...post, comments: post.comments.map((comment) => comment.id === commentId && comment.author.id === authorId
      ? { ...comment, content: cleanText(content), updatedAt }
      : comment) }
    : post);
}

export function deleteComment(posts, postId, commentId, authorId) {
  return posts.map((post) => post.id === postId
    ? { ...post, comments: post.comments.filter((comment) => comment.id !== commentId || comment.author.id !== authorId) }
    : post);
}

export function createProfileShare({ id, original, author, caption, createdAt }) {
  if (!original || !["family", "verifiedCircle"].includes(original.scope || "family")) return null;
  const source = original.kind === "share" ? original.original : original;
  return {
    id, kind: "share", scope: "family", destination: "profile", profileOwnerId: author.id,
    author, content: cleanText(caption), image: null, createdAt, updatedAt: null, comments: [],
    original: {
      postId: source.postId || source.id,
      author: source.author,
      content: source.content,
      image: source.image,
      images: source.images || (source.image ? [source.image] : []),
      language: source.language,
      createdAt: source.createdAt,
    },
  };
}

export function getShareCount(posts, postId) {
  return posts.filter((post) => post.kind === "share" && post.original.postId === postId).length;
}

export function selectProfileShares(posts, profileOwnerId) {
  return sortPosts(posts.filter((post) => post.kind === "share" && post.profileOwnerId === profileOwnerId));
}
