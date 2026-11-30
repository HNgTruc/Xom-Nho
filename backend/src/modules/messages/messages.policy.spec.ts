import { type ConversationFacts, MessagesPolicy } from "./messages.policy.js";

function facts(patch: {
  me?: Partial<ConversationFacts["me"]>;
  other?: Partial<ConversationFacts["other"]>;
  friends?: boolean;
  blocked?: boolean;
}): ConversationFacts {
  return {
    me: { id: "lan", status: "ACTIVE", readReceipts: true, ...patch.me },
    other: { id: "minh", status: "ACTIVE", banned: false, readReceipts: true, ...patch.other },
    friends: patch.friends ?? false,
    blocked: patch.blocked ?? false,
  };
}

describe("MessagesPolicy.canSend", () => {
  it("bình thường thì gửi được, kể cả khi người kia đang để tin trong Tin nhắn chờ", () => {
    expect(MessagesPolicy.canSend(facts({}))).toBe(true);
    expect(MessagesPolicy.canSend(facts({ other: { status: "REQUEST" } }))).toBe(true);
  });

  it("có lượt chặn (chiều nào cũng vậy) thì không gửi được", () => {
    expect(MessagesPolicy.canSend(facts({ blocked: true }))).toBe(false);
  });

  it("người kia bị cấm thì không gửi được", () => {
    expect(MessagesPolicy.canSend(facts({ other: { banned: true } }))).toBe(false);
  });

  it("người kia đã từ chối thì không gửi được; mình đã từ chối mà gửi thì được (mở lại)", () => {
    expect(MessagesPolicy.canSend(facts({ other: { status: "DECLINED" } }))).toBe(false);
    expect(MessagesPolicy.canSend(facts({ me: { status: "DECLINED" } }))).toBe(true);
  });
});

describe("MessagesPolicy.canSignalTyping", () => {
  it("gửi được tin và người kia để cuộc trò chuyện ở hộp chính: báo đang gõ", () => {
    expect(MessagesPolicy.canSignalTyping(facts({}))).toBe(true);
    expect(MessagesPolicy.canSignalTyping(facts({ me: { status: "REQUEST" } }))).toBe(true);
  });

  it("còn trong Tin nhắn chờ của người kia: không báo (chốt 2026-11-30)", () => {
    expect(MessagesPolicy.canSignalTyping(facts({ other: { status: "REQUEST" } }))).toBe(false);
  });

  it("không gửi được tin (chặn, bị cấm, đã từ chối): không báo", () => {
    expect(MessagesPolicy.canSignalTyping(facts({ blocked: true }))).toBe(false);
    expect(MessagesPolicy.canSignalTyping(facts({ other: { banned: true } }))).toBe(false);
    expect(MessagesPolicy.canSignalTyping(facts({ other: { status: "DECLINED" } }))).toBe(false);
  });
});

describe("MessagesPolicy.canStart", () => {
  it("chặn hay người kia bị cấm thì không mở cuộc trò chuyện mới được", () => {
    expect(MessagesPolicy.canStart({ banned: false }, false)).toBe(true);
    expect(MessagesPolicy.canStart({ banned: false }, true)).toBe(false);
    expect(MessagesPolicy.canStart({ banned: true }, false)).toBe(false);
  });
});

describe("MessagesPolicy.initialStatus", () => {
  it("mặc định mọi người nhắn thẳng vào hộp chính", () => {
    expect(MessagesPolicy.initialStatus("EVERYONE", false)).toBe("ACTIVE");
  });

  it("người nhận chỉ cho bạn bè: người lạ vào Tin nhắn chờ, bạn bè vào hộp chính", () => {
    expect(MessagesPolicy.initialStatus("FRIENDS", false)).toBe("REQUEST");
    expect(MessagesPolicy.initialStatus("FRIENDS", true)).toBe("ACTIVE");
  });
});

describe("MessagesPolicy.recipientStatusAfterSend", () => {
  it("Tin nhắn chờ mà hai người đã kết bạn thì sang hộp chính", () => {
    expect(
      MessagesPolicy.recipientStatusAfterSend(
        facts({ other: { status: "REQUEST" }, friends: true }),
      ),
    ).toBe("ACTIVE");
  });

  it("chưa kết bạn thì vẫn ở Tin nhắn chờ; hộp chính giữ nguyên", () => {
    expect(MessagesPolicy.recipientStatusAfterSend(facts({ other: { status: "REQUEST" } }))).toBe(
      "REQUEST",
    );
    expect(MessagesPolicy.recipientStatusAfterSend(facts({}))).toBe("ACTIVE");
  });
});

describe("MessagesPolicy.canRecall", () => {
  it("chỉ người gửi thu hồi được; người kia không (vai trò không thêm quyền, trưởng xóm cũng vậy)", () => {
    expect(MessagesPolicy.canRecall("lan", { senderId: "lan" })).toBe(true);
    expect(MessagesPolicy.canRecall("minh", { senderId: "lan" })).toBe(false);
  });
});

describe("MessagesPolicy.showsReadReceipts", () => {
  it("cả hai bật thì thấy; một trong hai tắt thì không ai thấy của ai", () => {
    expect(MessagesPolicy.showsReadReceipts(facts({}))).toBe(true);
    expect(MessagesPolicy.showsReadReceipts(facts({ me: { readReceipts: false } }))).toBe(false);
    expect(MessagesPolicy.showsReadReceipts(facts({ other: { readReceipts: false } }))).toBe(false);
  });
});
