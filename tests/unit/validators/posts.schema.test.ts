import { describe, expect, it } from "vitest";
import { feedCopy as m } from "@/lib/i18n/copy/feed";
import { createCommentSchema, toggleLikeSchema } from "@/server/validators/comments.schema";
import { createPostSchema, editPostSchema } from "@/server/validators/posts.schema";
import { userTargetSchema } from "@/server/validators/social.schema";

// Post, comment, like and social validators (AC-M2-04, AC-M2-05, AC-M2-06).
const uid = "6f1b8d2e-3c4a-4b5d-8e6f-7a8b9c0d1e2f";
const img = (n: number) => `posts/${uid}/00000000-0000-4000-8000-00000000000${n}.webp`;
const issue = (r: { success: boolean; error?: { issues: { message: string }[] } }) => r.error?.issues[0]?.message;

describe("createPostSchema", () => {
  it("accepts text up to 2000 chars and 0-4 images; defaults kind to post", () => {
    const r = createPostSchema.parse({ body: " я".repeat(1000).trim() });
    expect(r.kind).toBe("post");
    expect(r.imagePaths).toEqual([]);
    expect(createPostSchema.safeParse({ body: "x", imagePaths: [0, 1, 2, 3].map(img) }).success).toBe(true);
  });

  it("rejects 2001 chars and 5 images", () => {
    expect(issue(createPostSchema.safeParse({ body: "я".repeat(2001) }))).toBe(m.bodyTooLong);
    expect(issue(createPostSchema.safeParse({ body: "x", imagePaths: [0, 1, 2, 3, 4].map(img) }))).toBe(m.tooManyImages);
  });

  it("rejects bad or duplicate image paths", () => {
    for (const p of [["avatars/x.webp"], [`posts/${uid}/../x.webp`], [img(1), img(1)]]) {
      expect(createPostSchema.safeParse({ body: "x", imagePaths: p }).success).toBe(false);
    }
  });

  it("needs text, an image or a repost", () => {
    expect(issue(createPostSchema.safeParse({ body: "   " }))).toBe(m.bodyRequired);
    expect(createPostSchema.safeParse({ imagePaths: [img(0)] }).success).toBe(true);
    expect(createPostSchema.safeParse({ repostOf: uid }).success).toBe(true);
  });

  it("accepts the labeled kinds only (AC-M2-05)", () => {
    for (const kind of ["supplier", "partner", "employee"]) expect(createPostSchema.safeParse({ body: "x", kind }).success).toBe(true);
    expect(issue(createPostSchema.safeParse({ body: "x", kind: "ad" }))).toBe(m.kindInvalid);
  });

  it("edit needs an id and non-empty body", () => {
    expect(editPostSchema.safeParse({ id: uid, body: "new" }).success).toBe(true);
    expect(editPostSchema.safeParse({ id: "x", body: "new" }).success).toBe(false);
    expect(issue(editPostSchema.safeParse({ id: uid, body: " " }))).toBe(m.bodyRequired);
  });
});

describe("comment, like and social schemas", () => {
  it("comment body 1-1000 chars, optional parent", () => {
    expect(createCommentSchema.safeParse({ postId: uid, parentId: uid, body: "ok" }).success).toBe(true);
    expect(issue(createCommentSchema.safeParse({ postId: uid, body: "" }))).toBe(m.commentRequired);
    expect(issue(createCommentSchema.safeParse({ postId: uid, body: "x".repeat(1001) }))).toBe(m.commentTooLong);
  });

  it("like target is post or comment", () => {
    expect(toggleLikeSchema.safeParse({ targetType: "post", targetId: uid }).success).toBe(true);
    expect(toggleLikeSchema.safeParse({ targetType: "user", targetId: uid }).success).toBe(false);
  });

  it("social target is a uuid", () => {
    expect(userTargetSchema.safeParse({ userId: uid }).success).toBe(true);
    expect(userTargetSchema.safeParse({ userId: "me" }).success).toBe(false);
  });
});
