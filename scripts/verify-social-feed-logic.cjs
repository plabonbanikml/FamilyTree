const assert = require("node:assert/strict");
const fs = require("node:fs");

async function main() {
  const INITIAL_POSTS = [
    {
      id: "post-2",
      kind: "post",
      scope: "family",
      language: "en",
      author: { id: "member-amina", name: "Amina Rahman", initials: "AR" },
      createdAt: "2026-11-25T15:30:00+06:00",
      updatedAt: null,
      content: "Found Grandma's old recipe notebook today.",
      image: null,
      images: [],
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
      content: "A quiet afternoon with the family.",
      image: null,
      images: [],
      comments: [],
    },
  ];
  const {
    canPublishPost, sortPosts, createPost, editPost, deletePost,
    addComment, editComment, deleteComment, createProfileShare,
    getShareCount, selectProfileShares,
  } = await import("../src/features/social-feed/utils/feed.js");
  const demo = { id: "demo-user-001", name: "Demo User", initials: "DU" };
  const now = "2026-11-27T10:00:00+06:00";

  assert.equal(canPublishPost("  ", null), false);
  assert.equal(canPublishPost("", { src: "data:image/png;base64,AA==" }), true);
  const own = createPost({ id: "own-post", author: demo, content: "  Family note  ", createdAt: now });
  assert.equal(own.content, "Family note");
  assert.equal(own.scope, "family");
  assert.equal(createPost({ id: "empty", author: demo, content: "  ", createdAt: now }), null);
  const posts = [...INITIAL_POSTS, own];
  assert.equal(sortPosts(posts)[0].id, "own-post");
  assert.equal(posts[0].id, "post-2", "sorting must not mutate the feed");

  const untouched = editPost(posts, "post-2", demo.id, "Wrong owner", now);
  assert.equal(untouched[0].content, INITIAL_POSTS[0].content);
  const edited = editPost(posts, own.id, demo.id, " Updated ", now);
  assert.equal(edited[2].content, "Updated");
  assert.equal(own.content, "Family note", "editing must preserve the previous state");
  assert.equal(deletePost(posts, "post-2", demo.id).length, 3);
  assert.equal(deletePost(posts, own.id, demo.id).length, 2);

  const comment = { id: "mine", author: demo, content: "  Hello  ", createdAt: now, updatedAt: null };
  const commented = addComment(posts, "post-2", comment);
  assert.equal(commented[0].comments[1].content, "Hello");
  assert.equal(posts[0].comments.length, 1);
  assert.equal(addComment(posts, "post-2", { ...comment, content: " " }), posts);
  assert.equal(editComment(commented, "post-2", "comment-1", demo.id, "No", now)[0].comments[0].content, "I remember that recipe!");
  const updatedComment = editComment(commented, "post-2", "mine", demo.id, "  Changed  ", now);
  assert.equal(updatedComment[0].comments[1].content, "Changed");
  assert.equal(deleteComment(commented, "post-2", "comment-1", demo.id)[0].comments.length, 2);
  assert.equal(deleteComment(commented, "post-2", "mine", demo.id)[0].comments.length, 1);

  const share = createProfileShare({ id: "share-1", original: INITIAL_POSTS[0], author: demo, caption: "  Remember this  ", createdAt: now });
  assert.equal(share.destination, "profile");
  assert.equal(share.profileOwnerId, demo.id);
  assert.equal(share.scope, "family");
  assert.equal(share.original.postId, "post-2");
  assert.equal(share.original.author.name, "Amina Rahman");
  assert.equal(share.content, "Remember this");
  const reshared = createProfileShare({ id: "share-2", original: share, author: demo, caption: "", createdAt: now });
  assert.equal(reshared.original.postId, "post-2", "resharing must reference the first original");
  assert.equal(getShareCount([...posts, share, reshared], "post-2"), 2);
  assert.deepEqual(selectProfileShares([...posts, share], demo.id).map((item) => item.id), ["share-1"]);
  assert.equal(selectProfileShares([...posts, share], "someone-else").length, 0);
  assert.equal(createProfileShare({ id: "bad", original: { ...own, scope: "public" }, author: demo, createdAt: now }), null);

  const en = JSON.parse(fs.readFileSync("messages/en.json", "utf8"));
  const bn = JSON.parse(fs.readFileSync("messages/bn.json", "utf8"));
  assert.deepEqual(Object.keys(en.SocialFeed).sort(), Object.keys(bn.SocialFeed).sort());
  const gate = fs.readFileSync("src/app/[locale]/(application)/layout.js", "utf8");
  assert(gate.includes('process.env.NODE_ENV !== "development"'));
  assert(gate.includes("SocialFeedProvider"));
  assert(fs.existsSync("src/app/[locale]/(application)/social-feed/page.js"));
  console.log(JSON.stringify({ mockPosts: INITIAL_POSTS.length, translatedKeys: Object.keys(en.SocialFeed).length, developmentGate: true, passed: true }));
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
