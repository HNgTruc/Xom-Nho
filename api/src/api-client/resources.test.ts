import { describe, expect, it, vi } from "vitest";
import { createClient } from "./index.js";

function setup(body: unknown = { data: [] }, status = 200) {
  const fetchMock = vi.fn().mockImplementation(() =>
    Promise.resolve(
      status === 204
        ? new Response(null, { status })
        : new Response(JSON.stringify(body), {
            status,
            headers: { "Content-Type": "application/json" },
          }),
    ),
  );
  const api = createClient({ baseUrl: "http://x", fetch: fetchMock });
  const calledUrl = () => fetchMock.mock.calls[0]?.[0] as string;
  const calledInit = () => fetchMock.mock.calls[0]?.[1] as RequestInit;
  return { api, fetchMock, calledUrl, calledInit };
}

describe("api.posts", () => {
  it("list gửi bộ lọc lên query, bỏ bộ lọc rỗng", async () => {
    const { api, calledUrl } = setup();

    await api.posts.list({ page: 2, sort: "top", category: "doi-song", tag: undefined });

    expect(calledUrl()).toBe("http://x/api/v1/posts?page=2&sort=top&category=doi-song");
  });

  it("get mã hóa slug trong đường dẫn", async () => {
    const { api, calledUrl } = setup({ data: {} });

    await api.posts.get("ban tron/../x");

    expect(calledUrl()).toBe("http://x/api/v1/posts/ban%20tron%2F..%2Fx");
  });

  it("view gọi POST và chấp nhận 204 không có thân", async () => {
    const { api, calledUrl, calledInit } = setup(undefined, 204);

    await expect(api.posts.view("p1")).resolves.toBeUndefined();
    expect(calledUrl()).toBe("http://x/api/v1/posts/p1/view");
    expect(calledInit().method).toBe("POST");
  });

  it("like gọi PUT, trả số thích mới", async () => {
    const state = { liked: true, likeCount: 3 };
    const { api, calledUrl, calledInit } = setup({ data: state });

    await expect(api.posts.like("p1")).resolves.toEqual({ data: state });
    expect(calledUrl()).toBe("http://x/api/v1/posts/p1/like");
    expect(calledInit().method).toBe("PUT");
  });

  it("unlike gọi DELETE cùng đường dẫn, mã hóa id", async () => {
    const { api, calledUrl, calledInit } = setup({ data: { liked: false, likeCount: 0 } });

    await api.posts.unlike("a/b");

    expect(calledUrl()).toBe("http://x/api/v1/posts/a%2Fb/like");
    expect(calledInit().method).toBe("DELETE");
  });

  it("dislike gọi PUT /dislike, trả cả số thích lẫn số không thích", async () => {
    const state = { liked: false, likeCount: 2, disliked: true, dislikeCount: 1 };
    const { api, calledUrl, calledInit } = setup({ data: state });

    await expect(api.posts.dislike("p1")).resolves.toEqual({ data: state });
    expect(calledUrl()).toBe("http://x/api/v1/posts/p1/dislike");
    expect(calledInit().method).toBe("PUT");
  });

  it("undislike gọi DELETE cùng đường dẫn, mã hóa id", async () => {
    const { api, calledUrl, calledInit } = setup({ data: {} });

    await api.posts.undislike("a/b");

    expect(calledUrl()).toBe("http://x/api/v1/posts/a%2Fb/dislike");
    expect(calledInit().method).toBe("DELETE");
  });
});

describe("api.posts.create và api.files", () => {
  it("create gửi JSON bằng POST", async () => {
    const { api, calledUrl, calledInit } = setup({ data: {} });
    const input = { title: "", content: "Chào", category: "doi-song", mediaIds: ["m1"] };

    await api.posts.create(input);

    expect(calledUrl()).toBe("http://x/api/v1/posts");
    expect(calledInit().method).toBe("POST");
    expect(JSON.parse(calledInit().body as string)).toEqual(input);
    expect(new Headers(calledInit().headers).get("Content-Type")).toBe("application/json");
  });

  it("upload gửi multipart trường file, không tự đặt Content-Type", async () => {
    const { api, calledUrl, calledInit } = setup({ data: {} });

    await api.files.upload(new Blob(["abc"], { type: "image/png" }), "anh.png");

    expect(calledUrl()).toBe("http://x/api/v1/files");
    expect(calledInit().method).toBe("POST");
    const body = calledInit().body as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect((body.get("file") as File).name).toBe("anh.png");
    expect(new Headers(calledInit().headers).has("Content-Type")).toBe(false);
  });

  it("upload nhận file của app ({ uri, name, type }): gửi nguyên object trong trường file", async () => {
    const { api, calledInit } = setup({ data: {} });
    const appended: unknown[] = [];
    const append = vi.spyOn(FormData.prototype, "append").mockImplementation(function (
      this: FormData,
      ...args: unknown[]
    ) {
      appended.push(args);
    });

    const file = { uri: "file:///anh.jpg", name: "anh.jpg", type: "image/jpeg" };
    await api.files.upload(file);

    expect(appended).toEqual([["file", file]]);
    expect(calledInit().body).toBeInstanceOf(FormData);
    append.mockRestore();
  });

  it("fileUrl ghép đúng đường dẫn, mã hóa id", async () => {
    const { fileUrl } = await import("./index.js");
    expect(fileUrl("http://x/", "a b")).toBe("http://x/api/v1/files/a%20b");
  });

  it("avatarUrl ưu tiên ảnh tải lên, rồi tới link ngoài, không có thì null", async () => {
    const { avatarUrl } = await import("./index.js");
    const google = "https://lh3.googleusercontent.com/a/x";

    expect(avatarUrl("http://x", { avatarId: "m1", image: google })).toBe(
      "http://x/api/v1/files/m1",
    );
    expect(avatarUrl("http://x", { avatarId: null, image: google })).toBe(google);
    expect(avatarUrl("http://x", { avatarId: null, image: null })).toBeNull();
  });
});

describe("api.me", () => {
  it("uploadAvatar gửi PUT multipart trường file tới /me/avatar", async () => {
    const { api, calledUrl, calledInit } = setup({ data: {} });

    await api.me.uploadAvatar(new Blob(["abc"], { type: "image/webp" }), "mat.webp");

    expect(calledUrl()).toBe("http://x/api/v1/me/avatar");
    expect(calledInit().method).toBe("PUT");
    expect(((calledInit().body as FormData).get("file") as File).name).toBe("mat.webp");
  });
});

describe("api.search", () => {
  it.each(["", "   "])("từ khóa %j trả trang rỗng, không gọi backend", async (q) => {
    const { api, fetchMock } = setup();

    await expect(api.search.posts({ q })).resolves.toEqual({
      data: [],
      meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("có từ khóa thì gọi /search với từ khóa đã cắt khoảng trắng", async () => {
    const { api, calledUrl } = setup({ data: [], meta: {} });

    await api.search.posts({ q: "  đồ ăn ", category: "am-thuc", page: 2 });

    const url = new URL(calledUrl());
    expect(url.pathname).toBe("/api/v1/search");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      q: "đồ ăn",
      category: "am-thuc",
      page: "2",
    });
  });
});

describe("api.tags, api.users", () => {
  it("tags.suggest gửi q", async () => {
    const { api, calledUrl } = setup();

    await api.tags.suggest("an vat");

    expect(calledUrl()).toBe("http://x/api/v1/tags?q=an+vat");
  });

  it("tags.get và users.get dựng đúng đường dẫn", async () => {
    const tags = setup({ data: {} });
    await tags.api.tags.get("an-vat");
    expect(tags.calledUrl()).toBe("http://x/api/v1/tags/an-vat");

    const users = setup({ data: {} });
    await users.api.users.get("lananh");
    expect(users.calledUrl()).toBe("http://x/api/v1/users/lananh");
  });
});

describe("api.comments", () => {
  it("list gọi đúng đường dẫn, mã hóa id bài", async () => {
    const { api, calledUrl } = setup();

    await api.comments.list("bai 1");

    expect(calledUrl()).toBe("http://x/api/v1/posts/bai%201/comments");
  });

  it("create gửi POST kèm content, parentId", async () => {
    const { api, calledUrl, calledInit } = setup({ data: {} });

    await api.comments.create("p1", { content: "Hay quá", parentId: "c1" });

    expect(calledUrl()).toBe("http://x/api/v1/posts/p1/comments");
    expect(calledInit().method).toBe("POST");
    expect(JSON.parse(calledInit().body as string)).toEqual({ content: "Hay quá", parentId: "c1" });
  });

  it("update gửi PATCH, remove gửi DELETE tới /comments/:id", async () => {
    const patch = setup({ data: {} });
    await patch.api.comments.update("c1", { content: "sửa" });
    expect(patch.calledUrl()).toBe("http://x/api/v1/comments/c1");
    expect(patch.calledInit().method).toBe("PATCH");

    const del = setup(null, 204);
    await del.api.comments.remove("c1");
    expect(del.calledUrl()).toBe("http://x/api/v1/comments/c1");
    expect(del.calledInit().method).toBe("DELETE");
  });
});

describe("api.posts sửa, xóa", () => {
  it("update gửi PATCH chỉ các trường đổi, remove gửi DELETE", async () => {
    const patch = setup({ data: {} });
    await patch.api.posts.update("p 1", { title: "Mới", mediaIds: ["m2", "m1"] });
    expect(patch.calledUrl()).toBe("http://x/api/v1/posts/p%201");
    expect(patch.calledInit().method).toBe("PATCH");
    expect(JSON.parse(patch.calledInit().body as string)).toEqual({
      title: "Mới",
      mediaIds: ["m2", "m1"],
    });

    const del = setup(null, 204);
    await del.api.posts.remove("p1");
    expect(del.calledUrl()).toBe("http://x/api/v1/posts/p1");
    expect(del.calledInit().method).toBe("DELETE");
  });
});

describe("api.me ảnh bìa, bài của tôi", () => {
  it("uploadCover gửi PUT multipart trường file tới /me/cover", async () => {
    const { api, calledUrl, calledInit } = setup({ data: {} });

    await api.me.uploadCover(new Blob(["x"]), "bia.jpg");

    expect(calledUrl()).toBe("http://x/api/v1/me/cover");
    expect(calledInit().method).toBe("PUT");
    expect(((calledInit().body as FormData).get("file") as File).name).toBe("bia.jpg");
  });

  it("removeCover gửi DELETE /me/cover", async () => {
    const { api, calledUrl, calledInit } = setup({ data: {} });

    await api.me.removeCover();

    expect(calledUrl()).toBe("http://x/api/v1/me/cover");
    expect(calledInit().method).toBe("DELETE");
  });

  it("posts gửi bộ lọc trạng thái lên query", async () => {
    const { api, calledUrl } = setup();

    await api.me.posts({ status: "ARCHIVED", page: 2 });

    expect(calledUrl()).toBe("http://x/api/v1/me/posts?status=ARCHIVED&page=2");
  });
});

describe("api.friends, api.blocks", () => {
  it("friends.list và requests gửi trang, chiều lời mời", async () => {
    const list = setup();
    await list.api.friends.list({ page: 2 });
    expect(list.calledUrl()).toBe("http://x/api/v1/friends?page=2");

    const requests = setup();
    await requests.api.friends.requests({ direction: "outgoing" });
    expect(requests.calledUrl()).toBe("http://x/api/v1/friends/requests?direction=outgoing");
  });

  it("friends.add gửi PUT, remove gửi DELETE, mã hóa id", async () => {
    const add = setup({ data: {} });
    await add.api.friends.add("a/b");
    expect(add.calledUrl()).toBe("http://x/api/v1/friends/a%2Fb");
    expect(add.calledInit().method).toBe("PUT");

    const remove = setup({ data: {} });
    await remove.api.friends.remove("u1");
    expect(remove.calledUrl()).toBe("http://x/api/v1/friends/u1");
    expect(remove.calledInit().method).toBe("DELETE");
  });

  it("blocks.block gửi PUT, unblock gửi DELETE, list gọi /blocks", async () => {
    const block = setup({ data: {} });
    await block.api.blocks.block("u1");
    expect(block.calledUrl()).toBe("http://x/api/v1/blocks/u1");
    expect(block.calledInit().method).toBe("PUT");

    const unblock = setup({ data: {} });
    await unblock.api.blocks.unblock("u1");
    expect(unblock.calledInit().method).toBe("DELETE");

    const list = setup();
    await list.api.blocks.list();
    expect(list.calledUrl()).toBe("http://x/api/v1/blocks");
  });
});

describe("api.conversations", () => {
  it("list gửi hộp và trang; unread gọi đúng đường dẫn", async () => {
    const list = setup();
    await list.api.conversations.list({ folder: "requests", page: 2 });
    expect(list.calledUrl()).toBe("http://x/api/v1/conversations?folder=requests&page=2");

    const unread = setup({ data: { inbox: 1, requests: 0 } });
    await unread.api.conversations.unread();
    expect(unread.calledUrl()).toBe("http://x/api/v1/conversations/unread");
  });

  it("openWith gửi PUT tới /conversations/with/:userId, mã hóa id", async () => {
    const { api, calledUrl, calledInit } = setup({ data: {} });
    await api.conversations.openWith("a/b");
    expect(calledUrl()).toBe("http://x/api/v1/conversations/with/a%2Fb");
    expect(calledInit().method).toBe("PUT");
  });

  it("messages gửi con trỏ lên query", async () => {
    const { api, calledUrl } = setup({ data: [], meta: { hasMore: false } });
    await api.conversations.messages("c1", { after: "m9" });
    expect(calledUrl()).toBe("http://x/api/v1/conversations/c1/messages?after=m9");
  });

  it("send gửi POST JSON; recall gửi DELETE tới tin", async () => {
    const send = setup({ data: {} });
    await send.api.conversations.send("c1", { content: "Chào", mediaIds: ["f1"] });
    expect(send.calledUrl()).toBe("http://x/api/v1/conversations/c1/messages");
    expect(send.calledInit().method).toBe("POST");
    expect(JSON.parse(send.calledInit().body as string)).toEqual({
      content: "Chào",
      mediaIds: ["f1"],
    });

    const recall = setup({ data: {} });
    await recall.api.conversations.recall("c1", "m1");
    expect(recall.calledUrl()).toBe("http://x/api/v1/conversations/c1/messages/m1");
    expect(recall.calledInit().method).toBe("DELETE");
  });

  it("markRead, accept, decline gọi đúng method", async () => {
    const read = setup({ data: null });
    await read.api.conversations.markRead("c1");
    expect(read.calledUrl()).toBe("http://x/api/v1/conversations/c1/read");
    expect(read.calledInit().method).toBe("PUT");

    const accept = setup({ data: {} });
    await accept.api.conversations.accept("c1");
    expect(accept.calledUrl()).toBe("http://x/api/v1/conversations/c1/accept");
    expect(accept.calledInit().method).toBe("POST");

    const decline = setup({ data: {} });
    await decline.api.conversations.decline("c1");
    expect(decline.calledUrl()).toBe("http://x/api/v1/conversations/c1/decline");
  });

  it("uploadForMessage gửi multipart tới /files?purpose=message", async () => {
    const { api, calledUrl, calledInit } = setup({ data: {} });
    await api.files.uploadForMessage(new Blob(["x"]), "anh.jpg");
    expect(calledUrl()).toBe("http://x/api/v1/files?purpose=message");
    expect(calledInit().body).toBeInstanceOf(FormData);
  });
});
