import { NotificationsPolicy } from "./notifications.policy.js";

describe("NotificationsPolicy.commentRecipients", () => {
  it("bình luận gốc của người khác: chỉ chủ bài nhận POST_COMMENT", () => {
    expect(
      NotificationsPolicy.commentRecipients({
        actorId: "minh",
        postAuthorId: "lan",
        parentAuthorId: null,
      }),
    ).toEqual([{ userId: "lan", type: "POST_COMMENT" }]);
  });

  it("trả lời bình luận của người thứ ba: người đó nhận COMMENT_REPLY, chủ bài nhận POST_COMMENT", () => {
    expect(
      NotificationsPolicy.commentRecipients({
        actorId: "minh",
        postAuthorId: "lan",
        parentAuthorId: "khoa",
      }),
    ).toEqual([
      { userId: "khoa", type: "COMMENT_REPLY" },
      { userId: "lan", type: "POST_COMMENT" },
    ]);
  });

  it("trả lời bình luận của chính chủ bài: chủ bài chỉ nhận một thông báo (COMMENT_REPLY)", () => {
    expect(
      NotificationsPolicy.commentRecipients({
        actorId: "minh",
        postAuthorId: "lan",
        parentAuthorId: "lan",
      }),
    ).toEqual([{ userId: "lan", type: "COMMENT_REPLY" }]);
  });

  it("tự bình luận bài mình, tự trả lời bình luận mình: không ai nhận", () => {
    expect(
      NotificationsPolicy.commentRecipients({
        actorId: "lan",
        postAuthorId: "lan",
        parentAuthorId: null,
      }),
    ).toEqual([]);
    expect(
      NotificationsPolicy.commentRecipients({
        actorId: "lan",
        postAuthorId: "lan",
        parentAuthorId: "lan",
      }),
    ).toEqual([]);
  });

  it("chủ bài trả lời bình luận của người khác: người đó nhận, chủ bài không tự nhận", () => {
    expect(
      NotificationsPolicy.commentRecipients({
        actorId: "lan",
        postAuthorId: "lan",
        parentAuthorId: "minh",
      }),
    ).toEqual([{ userId: "minh", type: "COMMENT_REPLY" }]);
  });
});

describe("NotificationsPolicy.notifiesOwner", () => {
  it("không báo cho hành động của chính mình (tự thích, trưởng xóm ẩn bài của mình)", () => {
    expect(NotificationsPolicy.notifiesOwner("lan", "lan")).toBe(false);
    expect(NotificationsPolicy.notifiesOwner("lan", "minh")).toBe(true);
  });
});
