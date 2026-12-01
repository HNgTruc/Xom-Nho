/**
 * Dữ liệu mẫu cho máy dev: `pnpm --filter backend db:seed`. Chạy lại nhiều lần được (upsert theo khóa duy nhất).
 * Mọi tài khoản mẫu đăng nhập bằng `<username>@xomnho.local` / SEED_PASSWORD (chỉ dùng ở máy dev).
 */
import { slugify } from "@xom-nho/api";
import { hashPassword } from "better-auth/crypto";
import { loadEnv } from "../src/config/load-env.js";
import { type PostStatus } from "../src/generated/prisma/client.js";
import { createPrismaClient } from "../src/infrastructure/database/create-prisma-client.js";
import { orderUserPair } from "../src/common/utils/user-pair.js";
import { buildPostSearchText } from "../src/modules/posts/posts.search-text.js";

const env = loadEnv();
if (env.NODE_ENV === "production") throw new Error("Không chạy seed trên production.");

const prisma = createPrismaClient(env.DATABASE_URL);

const SEED_PASSWORD = "xomnho123";

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

// location null: hồ sơ không hiện dòng nơi ở (thử giao diện khi thiếu)
const users = [
  {
    id: "seed-admin",
    name: "Trưởng Xóm",
    username: "truongxom",
    role: "admin",
    location: "Hoàn Kiếm, Hà Nội",
  },
  {
    id: "seed-author-1",
    name: "Lan Anh",
    username: "lananh",
    role: "author",
    location: "Quận 3, TP.HCM",
  },
  {
    id: "seed-author-2",
    name: "Minh Khoa",
    username: "minhkhoa",
    role: "author",
    location: "Hải Châu, Đà Nẵng",
  },
  {
    id: "seed-user-1",
    name: "Bảo Ngọc",
    username: "baongoc",
    role: "user",
    location: "Ninh Kiều, Cần Thơ",
  },
  {
    id: "seed-user-2",
    name: "Quốc Huy",
    username: "quochuy",
    role: "user",
    location: "Thủ Đức, TP.HCM",
  },
  { id: "seed-user-3", name: "Thu Trang", username: "thutrang", role: "user", location: null },
] as const;

type SeedUserId = (typeof users)[number]["id"];

// Bạn bè và lời mời giữa người mẫu: [người gửi, người nhận, đã chấp nhận chưa].
// lananh có 3 bạn và 1 lời mời nhận được; baongoc có 1 lời mời đã gửi và 1 nhận được.
const friendships: [SeedUserId, SeedUserId, boolean][] = [
  ["seed-author-1", "seed-author-2", true],
  ["seed-user-1", "seed-author-1", true],
  ["seed-admin", "seed-author-1", true],
  ["seed-author-2", "seed-user-2", true],
  ["seed-user-1", "seed-user-2", false],
  ["seed-user-3", "seed-author-1", false],
  ["seed-user-3", "seed-user-1", false],
];

// [người chặn, người bị chặn]: quochuy chặn thutrang (thử nút Bỏ chặn, lời mời bị từ chối)
const blocks: [SeedUserId, SeedUserId][] = [["seed-user-2", "seed-user-3"]];

// Chỉ bạn bè được nhắn thẳng (4c): thutrang thử hộp Tin nhắn chờ; người khác giữ mặc định EVERYONE
const friendsOnlyMessaging: SeedUserId[] = ["seed-user-3"];
// Tắt "Đã xem" (4c): truongxom thử trường hợp không hiện "Đã xem" ở cả hai bên
const readReceiptsOff: SeedUserId[] = ["seed-admin"];
// Tin có nội dung này được tạo rồi đánh dấu thu hồi (content null, deletedAt), để thử chỗ "Tin nhắn đã thu hồi"
const RECALLED_CONTENT = "Tin này đã được thu hồi";

// Tin nhắn mẫu (4c): [người mở cuộc trò chuyện, người kia, trạng thái của người kia, các tin [người gửi, nội dung, phút trước]]
// Người mở luôn ACTIVE. lananh chưa đọc 2 tin cuối của minhkhoa; tin của minhkhoa nằm trong Tin nhắn chờ của thutrang.
const conversations: [
  SeedUserId,
  SeedUserId,
  "ACTIVE" | "REQUEST",
  [SeedUserId, string, number][],
][] = [
  [
    "seed-author-2",
    "seed-author-1",
    "ACTIVE",
    [
      ["seed-author-2", "Lan Anh ơi, bài viết hôm qua hay quá!", 300],
      ["seed-author-1", "Cảm ơn Khoa nha, mình viết cả buổi tối đó.", 290],
      ["seed-author-2", "Cuối tuần này đi cà phê không?", 30],
      ["seed-author-2", "Quán đầu ngõ mới mở, nghe nói ngon lắm.", 28],
    ],
  ],
  [
    "seed-admin",
    "seed-author-1",
    "ACTIVE",
    [
      ["seed-admin", "Chào Lan Anh, cảm ơn bạn đã viết đều cho xóm.", 2 * 24 * 60],
      ["seed-admin", RECALLED_CONTENT, 2 * 24 * 60 - 5],
      ["seed-author-1", "Dạ, em cảm ơn trưởng xóm ạ.", 2 * 24 * 60 - 10],
    ],
  ],
  [
    "seed-author-2",
    "seed-user-3",
    "REQUEST",
    [
      [
        "seed-author-2",
        "Chào Thu Trang, mình đọc bài của bạn về học tiếng Anh, muốn hỏi thêm chút.",
        120,
      ],
    ],
  ],
];

const categories = [
  // icon: khóa biểu tượng (api/src/constants/category-icons.ts, MASTER mục 6)
  { name: "Đời sống", description: "Chuyện thường ngày trong xóm", color: "amber", icon: "tea" },
  { name: "Công nghệ", description: "Máy móc, phần mềm, mẹo vặt", color: "blue", icon: "chip" },
  { name: "Học tập", description: "Kinh nghiệm học, sách hay", color: "green", icon: "notebook" },
  {
    name: "Góc kể chuyện",
    description: "Truyện ngắn, tản văn, kỷ niệm",
    color: "purple",
    icon: "moon",
  },
  { name: "Hỏi đáp", description: "Thắc mắc gì cứ hỏi hàng xóm", color: "rose", icon: "question" },
];

const tags = [
  "nấu ăn",
  "du lịch",
  "sức khỏe",
  "gia đình",
  "lập trình",
  "điện thoại",
  "máy tính",
  "tiếng anh",
  "sách",
  "kỷ niệm",
  "tuổi thơ",
  "mẹo vặt",
  "đồ ăn",
  "hà nội",
  "sài gòn",
];

// [tiêu đề, danh mục (chỉ số), tag (chỉ số), trạng thái]
const posts: [string, number, number[], PostStatus][] = [
  ["Bàn tròn cuối tuần: món ngon dễ nấu", 0, [0, 12], "PUBLISHED"],
  ["Đồ ăn đường phố Hà Nội mùa đông", 0, [12, 13], "PUBLISHED"],
  ["Một ngày rong ruổi Sài Gòn", 0, [1, 14], "PUBLISHED"],
  ["Giữ sức khỏe khi làm việc tại nhà", 0, [2, 11], "PUBLISHED"],
  ["Bữa cơm gia đình ngày mưa", 0, [3, 0], "PUBLISHED"],
  ["Mẹo dọn nhà nhanh trong 15 phút", 0, [11], "PENDING"],
  ["Học lập trình từ con số không", 1, [4], "PUBLISHED"],
  ["Chọn điện thoại cũ sao cho khỏi hớ", 1, [5, 11], "PUBLISHED"],
  ["Lắp máy tính đầu tiên của mình", 1, [6], "PUBLISHED"],
  ["Viết web đầu tiên bằng Next.js", 1, [4, 6], "PUBLISHED"],
  ["Sao lưu ảnh điện thoại cho bố mẹ", 1, [5, 3], "DRAFT"],
  ["Tự học tiếng Anh mỗi ngày 20 phút", 2, [7], "PUBLISHED"],
  ["Năm cuốn sách đổi cách mình nghĩ", 2, [8], "PUBLISHED"],
  ["Ghi chép thế nào để nhớ lâu", 2, [8, 11], "PUBLISHED"],
  ["Ôn thi không thức khuya", 2, [2], "REJECTED"],
  ["Đọc sách tiếng Anh cho người mới", 2, [7, 8], "PENDING"],
  ["Mùa hè năm ấy ở quê ngoại", 3, [9, 10], "PUBLISHED"],
  ["Chiếc xe đạp cũ của ba", 3, [9, 3], "PUBLISHED"],
  ["Tiếng rao đêm trong hẻm nhỏ", 3, [14, 9], "PUBLISHED"],
  ["Trò chơi tuổi thơ giờ còn ai nhớ", 3, [10], "PUBLISHED"],
  ["Lá thư chưa gửi", 3, [9], "DRAFT"],
  ["Cây hoa sữa đầu ngõ", 3, [13, 9], "ARCHIVED"],
  ["Nên mua laptop nào để học lập trình?", 4, [6, 4], "PUBLISHED"],
  ["Ăn gì ở Sài Gòn khi chỉ có một ngày?", 4, [12, 14], "PUBLISHED"],
  ["Làm sao để ngủ sớm hơn?", 4, [2], "PUBLISHED"],
  ["Có nên học tiếng Anh qua phim?", 4, [7], "PUBLISHED"],
  ["Gửi đồ ăn từ Hà Nội vào Sài Gòn thế nào?", 4, [12, 13, 14], "PENDING"],
  ["Điện thoại nóng máy phải làm sao?", 4, [5], "REJECTED"],
  ["Đi du lịch một mình có an toàn không?", 4, [1], "DRAFT"],
  ["Cách dạy con tự lập từ nhỏ", 0, [3], "ARCHIVED"],
];

const commentPool = [
  "Đọc xong thấy ấm lòng ghê.",
  "Cảm ơn bạn đã chia sẻ, mình lưu lại rồi.",
  "Mình cũng từng như vậy, đồng cảm lắm.",
  "Bài viết dễ hiểu, mong bạn viết thêm phần sau.",
  "Đoạn cuối hay quá!",
  "Mình thử làm theo và thấy hiệu quả thật.",
  "Có ai ở gần đây muốn đi cùng không?",
  "Bạn có thể nói rõ hơn chỗ này không?",
  "Nhớ hồi xưa quá trời.",
  "Ghé xóm mấy hôm nay, bài này thích nhất.",
];
const replyPool = [
  "Đúng rồi đó bạn.",
  "Cảm ơn bạn nha!",
  "Mình cũng nghĩ vậy.",
  "Hay quá, để mình thử.",
];

function excerptOf(title: string): string {
  return `${title}. Vài dòng chia sẻ từ một hàng xóm trong xóm nhỏ.`.slice(0, 160);
}

/**
 * Nội dung Markdown mẫu. Bài chẵn có đủ kiểu (nhiều mục để hiện mục lục, bảng, code, trích dẫn, liên kết ngoài,
 * danh sách việc) để xem thử trang bài viết; bài lẻ ngắn như bài thường gặp.
 */
function contentOf(title: string, index: number): string {
  const short = [
    `## ${title}`,
    "",
    "Mình viết bài này sau một thời gian để ý chuyện quanh mình. Hy vọng có ích cho bạn.",
    "",
    "- Điều thứ nhất: bắt đầu từ việc nhỏ.",
    "- Điều thứ hai: kiên nhẫn với chính mình.",
    "- Điều thứ ba: hỏi hàng xóm khi cần.",
    "",
    "Bạn nghĩ sao? Để lại bình luận cho mình biết nhé.",
  ];
  if (index % 2 === 1) return short.join("\n");

  return [
    ...short,
    "",
    "## Chuyện bắt đầu thế nào",
    "",
    "Hồi đầu mình cũng **lúng túng** lắm. Đọc mấy bài trên [Wikipedia](https://vi.wikipedia.org) thấy rối,",
    "nên mình ghi lại theo cách *dễ hiểu nhất* cho bản thân.",
    "",
    "> Việc nhỏ làm đều đặn thì thành chuyện lớn.",
    "",
    "### Những thứ cần chuẩn bị",
    "",
    "| Món        | Số lượng | Ghi chú           |",
    "| ---------- | -------- | ----------------- |",
    "| Sổ tay     | 1        | Loại nhỏ, bỏ túi  |",
    "| Bút        | 2        | Một xanh, một đỏ  |",
    "| Thời gian  | 15 phút  | Mỗi tối trước ngủ |",
    "",
    "## Mẹo nhỏ cho người mới",
    "",
    "1. Đặt nhắc việc cố định mỗi ngày.",
    "2. Ghi ngắn thôi, đừng cầu toàn.",
    "3. Cuối tuần đọc lại một lượt.",
    "",
    "Ai thích dùng máy tính thì có thể ghi bằng lệnh `echo` cho nhanh:",
    "",
    "```bash",
    'echo "Hôm nay mình học được một điều mới" >> nhat-ky.txt',
    "```",
    "",
    "## Việc của tuần này",
    "",
    "- [x] Viết bài chia sẻ",
    "- [ ] Hỏi ý kiến hàng xóm",
    "- [ ] Tổng kết sau một tháng",
  ].join("\n");
}

async function main() {
  for (const user of users) {
    const data = {
      name: user.name,
      email: `${user.username}@xomnho.local`,
      emailVerified: true,
      username: user.username,
      role: user.role,
      bio: `Xin chào, mình là ${user.name}.`,
      location: user.location,
      messagePolicy: friendsOnlyMessaging.includes(user.id)
        ? ("FRIENDS" as const)
        : ("EVERYONE" as const),
      readReceipts: !readReceiptsOff.includes(user.id),
    };
    await prisma.user.upsert({
      where: { id: user.id },
      create: { id: user.id, ...data },
      update: data,
    });
  }

  // Tài khoản "credential" của Better Auth: accountId là id người dùng, mật khẩu băm bằng hàm của Better Auth
  const passwordHash = await hashPassword(SEED_PASSWORD);
  for (const user of users) {
    const data = {
      accountId: user.id,
      providerId: "credential",
      userId: user.id,
      password: passwordHash,
    };
    await prisma.account.upsert({
      where: { id: `${user.id}-credential` },
      create: { id: `${user.id}-credential`, ...data },
      update: data,
    });
  }

  const categoryIds: string[] = [];
  for (const [index, category] of categories.entries()) {
    const data = { ...category, slug: slugify(category.name), sortOrder: index };
    const row = await prisma.category.upsert({
      where: { name: category.name },
      create: data,
      update: data,
    });
    categoryIds.push(row.id);
  }

  const tagIds: string[] = [];
  for (const name of tags) {
    const row = await prisma.tag.upsert({
      where: { name },
      create: { name, slug: slugify(name) },
      update: { slug: slugify(name) },
    });
    tagIds.push(row.id);
  }

  const authorIds = users.map((u) => u.id);
  const publishedPostIds: string[] = [];

  for (const [index, [title, categoryIndex, tagIndexes, status]] of posts.entries()) {
    const slug = slugify(title);
    const excerpt = excerptOf(title);
    const authorId = authorIds[index % authorIds.length]!;
    const isPublic = status === "PUBLISHED" || status === "ARCHIVED";
    const data = {
      title,
      excerpt,
      content: contentOf(title, index),
      searchText: buildPostSearchText({
        title,
        excerpt,
        tagNames: tagIndexes.map((i) => tags[i]!),
      }),
      status,
      rejectReason:
        status === "REJECTED" ? "Bài còn ngắn, bạn bổ sung thêm trải nghiệm thật nhé." : null,
      viewCount: isPublic ? (index * 37) % 500 : 0,
      authorId,
      categoryId: categoryIds[categoryIndex]!,
      reviewerId: status === "PUBLISHED" || status === "REJECTED" ? "seed-admin" : null,
      publishedAt: isPublic ? new Date(now - index * 2 * DAY) : null,
    };

    const post = await prisma.post.upsert({
      where: { slug },
      create: { slug, ...data },
      update: data,
    });

    await prisma.$transaction([
      prisma.postTag.deleteMany({ where: { postId: post.id } }),
      prisma.postTag.createMany({
        data: tagIndexes.map((i) => ({ postId: post.id, tagId: tagIds[i]! })),
      }),
    ]);

    if (status === "PUBLISHED") publishedPostIds.push(post.id);
  }

  // Bình luận: xóa của bài mẫu rồi tạo lại, mỗi bài đã đăng 3 bình luận gốc + 2 trả lời (20 bài = 100 bình luận)
  await prisma.comment.deleteMany({ where: { postId: { in: publishedPostIds } } });
  let n = 0;
  for (const postId of publishedPostIds) {
    const roots = [];
    for (let i = 0; i < 3; i++, n++) {
      roots.push(
        await prisma.comment.create({
          data: {
            postId,
            authorId: authorIds[n % authorIds.length]!,
            content: commentPool[n % commentPool.length]!,
            status: n % 17 === 0 ? "HIDDEN" : "VISIBLE",
          },
        }),
      );
    }
    for (let i = 0; i < 2; i++, n++) {
      await prisma.comment.create({
        data: {
          postId,
          parentId: roots[i]!.id,
          authorId: authorIds[(n + 1) % authorIds.length]!,
          content: replyPool[n % replyPool.length]!,
        },
      });
    }
  }

  // Lượt thích: bài thứ i có (i mod số người + 1) người thích, để số thích trên các thẻ bài khác nhau.
  // Xóa lượt thích của người mẫu trên bài mẫu rồi tạo lại (lượt thích người dùng thật tự bấm vẫn giữ).
  await prisma.postLike.deleteMany({
    where: { postId: { in: publishedPostIds }, userId: { in: authorIds } },
  });
  const likes = publishedPostIds.flatMap((postId, i) =>
    authorIds.slice(0, (i % authorIds.length) + 1).map((userId) => ({ postId, userId })),
  );
  await prisma.postLike.createMany({ data: likes, skipDuplicates: true });

  // Bạn bè, lời mời, chặn: xóa mọi quan hệ giữa hai người mẫu rồi tạo lại (quan hệ với người dùng thật giữ nguyên)
  await prisma.friendship.deleteMany({
    where: { userLowId: { in: authorIds }, userHighId: { in: authorIds } },
  });
  await prisma.friendship.createMany({
    data: friendships.map(([requesterId, addresseeId, accepted], i) => ({
      ...orderUserPair(requesterId, addresseeId),
      requesterId,
      status: accepted ? ("ACCEPTED" as const) : ("PENDING" as const),
      createdAt: new Date(now - (20 - i) * DAY),
      acceptedAt: accepted ? new Date(now - (19 - i) * DAY) : null,
    })),
  });
  await prisma.userBlock.deleteMany({
    where: { blockerId: { in: authorIds }, blockedId: { in: authorIds } },
  });
  await prisma.userBlock.createMany({
    data: blocks.map(([blockerId, blockedId]) => ({ blockerId, blockedId })),
  });

  // Tin nhắn: xóa cuộc trò chuyện giữa hai người mẫu (tin, thành viên đi theo cascade) rồi tạo lại.
  // Cuộc trò chuyện với người dùng thật giữ nguyên. Đọc tới đâu: lananh chưa đọc 2 tin cuối của minhkhoa.
  await prisma.conversation.deleteMany({
    where: { userLowId: { in: authorIds }, userHighId: { in: authorIds } },
  });
  let messageCount = 0;
  for (const [openerId, otherId, otherStatus, messages] of conversations) {
    const at = (minutesAgo: number) => new Date(now - minutesAgo * 60 * 1000);
    const lastAt = at(Math.min(...messages.map(([, , minutesAgo]) => minutesAgo)));
    // Mỗi người đọc tới tin cuối của chính mình (gửi tin là đã xem cuộc trò chuyện tới lúc đó)
    const readUntil = (userId: SeedUserId) => {
      const own = messages.filter(([senderId]) => senderId === userId);
      return own.length > 0 ? at(Math.min(...own.map(([, , minutesAgo]) => minutesAgo))) : null;
    };
    await prisma.conversation.create({
      data: {
        ...orderUserPair(openerId, otherId),
        createdAt: at(Math.max(...messages.map(([, , minutesAgo]) => minutesAgo)) + 1),
        lastMessageAt: lastAt,
        members: {
          create: [
            { userId: openerId, status: "ACTIVE", lastReadAt: lastAt },
            { userId: otherId, status: otherStatus, lastReadAt: readUntil(otherId) },
          ],
        },
        messages: {
          create: messages.map(([senderId, content, minutesAgo]) => ({
            senderId,
            content,
            createdAt: at(minutesAgo),
          })),
        },
      },
    });
    messageCount += messages.length;
  }
  await prisma.message.updateMany({
    where: { content: RECALLED_CONTENT, senderId: { in: authorIds } },
    data: { content: null, deletedAt: new Date(now - (2 * 24 * 60 - 6) * 60 * 1000) },
  });

  // Thông báo (4c): xóa của người mẫu rồi dựng lại từ bình luận, lượt thích, lời mời vừa tạo, như backend tạo thật.
  // Mỗi người 3 thông báo mới nhất chưa đọc, còn lại đã đọc. Thông báo của người dùng thật giữ nguyên.
  await prisma.notification.deleteMany({ where: { userId: { in: authorIds } } });
  const seededComments = await prisma.comment.findMany({
    where: { postId: { in: publishedPostIds }, status: "VISIBLE" },
    select: {
      id: true,
      postId: true,
      authorId: true,
      post: { select: { authorId: true } },
      parent: { select: { authorId: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  type SeedNotification = {
    userId: string;
    type: "POST_COMMENT" | "COMMENT_REPLY" | "POST_LIKE" | "FRIEND_REQUEST" | "POST_DELETED";
    actorId: string | null;
    actorCount?: number;
    postId?: string;
    postLabel?: string;
    commentId?: string;
    groupKey?: string;
  };
  const notifications: SeedNotification[] = [];
  for (const comment of seededComments) {
    const parentAuthor = comment.parent?.authorId;
    if (parentAuthor && parentAuthor !== comment.authorId) {
      notifications.push({
        userId: parentAuthor,
        type: "COMMENT_REPLY",
        actorId: comment.authorId,
        postId: comment.postId,
        commentId: comment.id,
      });
    }
    if (comment.post.authorId !== comment.authorId && comment.post.authorId !== parentAuthor) {
      notifications.push({
        userId: comment.post.authorId,
        type: "POST_COMMENT",
        actorId: comment.authorId,
        postId: comment.postId,
        commentId: comment.id,
      });
    }
  }
  const postAuthors = new Map(
    (
      await prisma.post.findMany({
        where: { id: { in: publishedPostIds } },
        select: { id: true, authorId: true },
      })
    ).map((post) => [post.id, post.authorId]),
  );
  for (const postId of publishedPostIds) {
    const authorId = postAuthors.get(postId)!;
    const likers = likes.filter((like) => like.postId === postId && like.userId !== authorId);
    if (likers.length === 0) continue;
    notifications.push({
      userId: authorId,
      type: "POST_LIKE",
      actorId: likers.at(-1)!.userId,
      actorCount: likers.length,
      postId,
      groupKey: `like:${postId}`,
    });
  }
  for (const [requesterId, addresseeId, accepted] of friendships) {
    if (!accepted) {
      notifications.push({ userId: addresseeId, type: "FRIEND_REQUEST", actorId: requesterId });
    }
  }
  // Trưởng xóm đã xóa một bài của Lan Anh (bài không còn, chỉ giữ tên bài)
  notifications.push({
    userId: authorIds[users.findIndex((user) => user.username === "lananh")]!,
    type: "POST_DELETED",
    actorId: null,
    postLabel: "Thanh lý xe đạp cũ, ai cần nhắn mình",
  });
  // Mới nhất ở cuối mảng: cách nhau 37 phút để thứ tự ổn định
  const unreadPerUser = new Map<string, number>();
  const notificationRows = notifications.reverse().map((notification, i) => {
    const activityAt = new Date(now - i * 37 * 60 * 1000);
    const seen = unreadPerUser.get(notification.userId) ?? 0;
    unreadPerUser.set(notification.userId, seen + 1);
    return {
      ...notification,
      activityAt,
      createdAt: activityAt,
      readAt: seen < 3 ? null : activityAt,
    };
  });
  await prisma.notification.createMany({ data: notificationRows });

  console.info(
    `Seed xong: ${users.length} người dùng, ${categories.length} danh mục, ${tags.length} tag, ${posts.length} bài, ${n} bình luận, ${likes.length} lượt thích, ${friendships.length} quan hệ bạn bè và lời mời, ${blocks.length} lượt chặn, ${conversations.length} cuộc trò chuyện, ${messageCount} tin nhắn, ${notificationRows.length} thông báo.`,
  );
  console.info(
    `Đăng nhập: truongxom@xomnho.local (trưởng xóm), lananh@xomnho.local (cây bút), baongoc@xomnho.local (hàng xóm); mật khẩu ${SEED_PASSWORD}`,
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
