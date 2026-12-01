# Cơ sở dữ liệu

MySQL 8.4, bảng mã `utf8mb4`, collation `utf8mb4_0900_ai_ci`. Truy cập qua Prisma. Xem dữ liệu bằng Adminer ở http://localhost:8080 (server: `mysql`, user/mật khẩu trong `.env`).

## Sơ đồ quan hệ

```mermaid
erDiagram
  User ||--o{ Post : "viết"
  User ||--o{ Comment : "bình luận"
  User ||--o{ Session : ""
  User ||--o{ Account : ""
  Category ||--o{ Post : "chứa"
  Post ||--o{ PostTag : ""
  Tag ||--o{ PostTag : ""
  Post ||--o{ Comment : "có"
  Comment ||--o{ Comment : "trả lời"
  User ||--o{ Media : "tải lên"
  User |o--o| Media : "ảnh đại diện (avatarId)"
  User |o--o| Media : "ảnh bìa (coverId)"
  Post ||--o{ Media : "gắn"
  User ||--o{ Post : "duyệt (reviewer)"
  Post ||--o{ PostLike : "được thích"
  User ||--o{ PostLike : "thích"
  Post ||--o{ PostDislike : "bị không thích"
  User ||--o{ PostDislike : "không thích"
  User ||--o{ Friendship : "userLowId / userHighId"
  User ||--o{ Friendship : "gửi lời mời (requesterId)"
  User ||--o{ UserBlock : "chặn (blockerId)"
  User ||--o{ UserBlock : "bị chặn (blockedId)"
  User ||--o{ Conversation : "userLowId / userHighId"
  Conversation ||--|{ ConversationMember : "hai người"
  User ||--o{ ConversationMember : "thành viên"
  Conversation ||--o{ Message : "có"
  User ||--o{ Message : "gửi (senderId)"
  Message ||--o{ Media : "đính kèm (messageId)"

  User {
    string id PK
    string name
    string email UK
    boolean emailVerified
    string image
    string role "user | author | admin"
    boolean banned
    string bio
    string username UK
    string avatarId FK,UK "ảnh tự tải lên, null = dùng image"
    string coverId FK,UK "ảnh bìa hồ sơ, null = nền mặc định"
    string location "nơi ở, chữ tự do"
    datetime createdAt
  }
  Post {
    string id PK
    string title
    string slug UK
    string excerpt
    text content "Markdown hoặc chữ thường"
    enum contentFormat "MARKDOWN PLAIN"
    text searchText "đã bỏ dấu, FULLTEXT"
    enum status "DRAFT PENDING PUBLISHED REJECTED ARCHIVED"
    string rejectReason
    int viewCount
    string authorId FK
    string categoryId FK
    string reviewerId FK
    datetime publishedAt
    datetime createdAt
    datetime updatedAt
  }
  Media {
    string id PK
    enum kind "IMAGE VIDEO"
    enum purpose "POST AVATAR COVER"
    string mimeType
    int sizeBytes
    string storageKey UK "tên file trên đĩa, ngẫu nhiên"
    string ownerId FK
    string postId FK "null = chưa gắn bài"
    int position
    datetime createdAt
  }
  Category {
    string id PK
    string name UK
    string slug UK
    string description
    string color "amber | blue | green | purple | rose"
    string icon "tea | chip | notebook | moon | question, null = chấm màu"
    int sortOrder
  }
  Tag {
    string id PK
    string name UK
    string slug UK
  }
  PostTag {
    string postId PK
    string tagId PK
  }
  PostLike {
    string postId PK
    string userId PK
    datetime createdAt
  }
  PostDislike {
    string postId PK
    string userId PK
    datetime createdAt
  }
  Friendship {
    string userLowId PK,FK "id nhỏ hơn của cặp"
    string userHighId PK,FK "id lớn hơn của cặp"
    string requesterId FK "ai gửi lời mời"
    enum status "PENDING ACCEPTED"
    datetime createdAt
    datetime acceptedAt "null = chưa chấp nhận"
  }
  UserBlock {
    string blockerId PK,FK
    string blockedId PK,FK
    datetime createdAt
  }
  Comment {
    string id PK
    text content
    enum status "VISIBLE HIDDEN"
    string postId FK
    string authorId FK
    string parentId FK "null = bình luận gốc"
    datetime createdAt
    datetime updatedAt
    datetime editedAt "null = chưa sửa"
  }
```

`Session`, `Account`, `Verification` do Better Auth quản lý. Sinh schema của chúng bằng CLI của Better Auth (xem tài liệu bản đã cài), rồi thêm các cột riêng của Xóm Nhỏ (`bio`, `username`) vào model `User`. Plugin admin tự thêm `role`, `banned`, `banReason`, `banExpires`.

Hiện trạng (giai đoạn 2, better-auth 1.7): `session`, `account`, `verification` thêm ở migration `add_better_auth_tables`, cột lấy đúng theo định nghĩa bảng trong mã nguồn Better Auth (bảng core + `session.impersonatedBy` của plugin admin), không dùng CLI vì cấu hình Better Auth nằm trong Nest. Id của bốn bảng auth do Better Auth sinh (32 ký tự), không phải `cuid()`. `username` tự sinh khi đăng ký (từ tên, bỏ dấu, trùng thì thêm số, `infrastructure/auth/username.ts`). Mật khẩu băm nằm ở `account.password` với `providerId = "credential"`; không repository nào đọc bảng `account`, `session`.

Nâng cấp Better Auth lên bản mới: so lại cột với `@better-auth/core/dist/db/get-tables.mjs` và schema của plugin admin; lệch thì tạo migration mới.

Ghi chú cài đặt:

- Tên bảng viết thường, số ít, gạch dưới (`user`, `post`, `post_tag`) qua `@@map`; tên cột giữ camelCase như Better Auth.
- `Post.contentFormat`: `MARKDOWN` (bài kiểu diễn đàn, có trước) hoặc `PLAIN` (soạn ở trang chủ, ADR 0008). Bài soạn ở trang chủ có thể có `title` rỗng.
- `Media`: ảnh, video tải lên (ADR 0005). File nằm trên đĩa backend (`UPLOAD_DIR`, mặc định `media/` ở gốc repo), đường dẫn là `storageKey` dạng `<thư mục>/<uuid>.<đuôi>`: thư mục `images` hoặc `videos` theo `kind`, `avatars` cho ảnh đại diện; đuôi do backend chọn theo chữ ký nhị phân. `purpose` cho biết file dùng vào đâu: `POST` (ảnh, video trong bài: tải lên trước với `postId = null`, gắn khi đăng bài), `AVATAR` (ảnh đại diện: `postId` luôn `null`, `user.avatarId` trỏ tới) hay `COVER` (ảnh bìa hồ sơ, thêm 2026-11-15: như `AVATAR`, lưu ở thư mục `covers`, `user.coverId` trỏ tới). Xóa bài thì xóa dòng media (cascade); gỡ file khỏi bài khi sửa thì xóa dòng. Cả hai trường hợp backend xóa file trên đĩa sau khi transaction xong (`posts.service.ts`). Chỉ gắn được file `purpose = POST` vào bài. Việc dọn file không gắn bài **phải bỏ qua `AVATAR` và `COVER`** (truy vấn chỉ lấy `purpose = POST`): `FilesScheduler` (`@nestjs/schedule`) chạy mỗi giờ, xóa file `purpose = POST`, `postId = null` tạo quá 1 ngày, mỗi lần tối đa 1000 file (10 lô 100). Xóa dòng trước rồi chỉ xóa trên đĩa file đã xóa dòng thật, nên file vừa được gắn bài giữa chừng không bị mất (`files.service.ts`, `files-cleanup.e2e-spec.ts`).
- `Comment`: trả lời chỉ một cấp, `parentId` luôn trỏ về bình luận gốc. Xóa bình luận gốc thì trả lời bị xóa theo (`onDelete: Cascade`). `editedAt` ghi lần người viết sửa nội dung; không dùng `updatedAt` để hiện "đã sửa" vì trưởng xóm ẩn, hiện bình luận cũng đổi cột đó.
- `PostLike` (bảng `post_like`): một hàng xóm thích một bài. Khóa chính ghép `(postId, userId)` nên mỗi người thích mỗi bài một lần ngay ở tầng database; backend ghi bằng `createMany({ skipDuplicates: true })` (`INSERT IGNORE`) và bỏ thích bằng `deleteMany`, nên gọi lặp lại hay gửi cùng lúc không làm sai số. Xóa bài hay người dùng thì lượt thích đi theo (`onDelete: Cascade`). Số thích đếm bằng `COUNT` theo khóa chính (`_count.likes`), chưa lưu sẵn cột đếm trong `post`: xem lại ở giai đoạn 7 nếu feed chậm.
- `PostDislike` (bảng `post_dislike`, ADR 0009): một hàng xóm không thích một bài, giống hệt `PostLike`. Một người chỉ Thích **hoặc** Không thích một bài: backend gỡ dòng ở bảng kia trong cùng transaction, sau khi khóa dòng `post` (`SELECT ... FOR UPDATE`) để các lượt ghi trên cùng bài chạy lần lượt (không khóa thì gap lock của InnoDB gây deadlock khi gửi cùng lúc). Bảng riêng chứ không đổi `PostLike` thành bảng phản ứng có cột loại: không đụng dữ liệu, truy vấn của Thích.
- Bình luận xem trước trên thẻ bài (`PostListItem.latestComments`): 2 bình luận gốc `VISIBLE` mới nhất của mỗi bài, lấy cho cả trang trong **một** truy vấn `ROW_NUMBER() OVER (PARTITION BY postId ORDER BY createdAt DESC, id DESC)` (`posts.repository.ts`, `findLatestComments`). Không dùng `take` lồng trong `findMany` danh sách bài, vì Prisma có thể tải hết bình luận rồi mới cắt.
- `User.avatarId`: ảnh đại diện tự tải lên (`PUT /me/avatar`). Có thì hiện ảnh này, không thì hiện `image` (link từ Google, GitHub). Đổi ảnh hay xóa ảnh thì backend xóa dòng media cũ và file trên đĩa; xóa dòng media thì `avatarId` tự về `null` (`ON DELETE SET NULL`).
- `User.coverId`: ảnh bìa hồ sơ (`PUT /me/cover`), cùng cách làm với `avatarId`: đổi hay xóa thì backend xóa dòng media cũ và file trên đĩa; xóa dòng media thì `coverId` về `null` (`ON DELETE SET NULL`). Chưa có ảnh bìa thì giao diện hiện nền mặc định. `User.location`: nơi ở, chữ tự do tối đa 100 ký tự, không có danh sách tỉnh thành (chốt 2026-11-15).
- `Friendship` (bảng `friendship`, giai đoạn 4b): quan hệ bạn bè, **mỗi cặp người một dòng** (chốt 2026-11-15). Khóa chính `(userLowId, userHighId)` với `userLowId` là id nhỏ hơn, nên database tự chặn mời trùng và trường hợp hai người mời nhau cùng lúc (người sau vấp khóa chính, backend chuyển thành chấp nhận). `requesterId` là người gửi lời mời; `status` là `PENDING` (chờ người nhận) hoặc `ACCEPTED` (đã là bạn, `acceptedAt` ghi lúc chấp nhận). Từ chối, hủy lời mời, hủy kết bạn đều **xóa dòng**, không giữ lịch sử, nên người bị từ chối mời lại được. Số bạn bè chỉ đếm `ACCEPTED`.
  - **Thứ tự cặp do backend quyết định**, bằng một hàm duy nhất `orderUserPair` (`backend/src/common/utils/user-pair.ts`, dùng chung với `Conversation`), so sánh `<` của JavaScript. Không dùng `CHECK (userLowId < userHighId)` hay `ORDER BY` của MySQL để sắp: collation `unicode_ci` không phân biệt hoa thường, còn id của Better Auth có cả hai, nên MySQL và JavaScript có thể sắp khác nhau. Seed cũng gọi hàm này.
  - Tìm quan hệ của một người phải xét cả hai cột (`userLowId = ? OR userHighId = ?`); mỗi phía có chỉ mục `(…Id, status, acceptedAt)` riêng.
- `UserBlock` (bảng `user_block`, giai đoạn 4b): `blockerId` chặn `blockedId`, khóa chính ghép nên chặn lặp lại không sinh dòng mới. Chặn thì backend xóa dòng `friendship` của cặp đó trong cùng transaction; khi còn một lượt chặn ở **bất kỳ chiều nào**, không ai gửi được lời mời cho ai. Bỏ chặn chỉ xóa dòng `user_block`, quan hệ bạn bè không tự quay lại. Giai đoạn 4c dùng thêm bảng này để chặn tin nhắn. Xóa người dùng thì `friendship` và `user_block` của họ đi theo (`onDelete: Cascade`).
- **Tin nhắn riêng** (giai đoạn 4c, thiết kế chốt 2026-11-28, ADR 0006). Chỉ chat hai người (nhóm chat để sau).
  - `Conversation` (bảng `conversation`): **mỗi cặp người một dòng**, `@@unique([userLowId, userHighId])`, thứ tự cặp do cùng một hàm sắp với `Friendship` (`orderUserPair`). `lastMessageAt` (`null` khi chưa có tin) để xếp danh sách, cập nhật trong cùng transaction với tin mới. Mở cuộc trò chuyện với người đã có thì trả dòng cũ (hai người mở cùng lúc: người ghi sau vấp khóa `unique`, đọc lại dòng).
  - `ConversationMember` (bảng `conversation_member`, khóa chính `(conversationId, userId)`): mỗi bên một dòng. `status`: `ACTIVE` (hộp chính), `REQUEST` (hộp **Tin nhắn chờ** của người nhận), `DECLINED` (người nhận đã từ chối: ẩn khỏi cả hai hộp của họ, bên kia không gửi tiếp được). Người mở cuộc trò chuyện luôn `ACTIVE`. Người kia là `REQUEST` khi hai người chưa là bạn **và** người kia đặt `messagePolicy = FRIENDS`, còn lại `ACTIVE`. Người nhận trả lời (coi như chấp nhận), bấm chấp nhận, hoặc hai người kết bạn rồi có tin mới thì chuyển sang `ACTIVE`. Người đã từ chối tự mở lại cuộc trò chuyện (nút Nhắn tin) thì về `ACTIVE`; bên bị từ chối không tự gỡ được (chốt 2026-11-28). `lastReadAt`: đọc tới đâu; số tin chưa đọc = tin của người kia có `createdAt > lastReadAt`; người kia thấy "Đã xem" khi `lastReadAt` của mình không nhỏ hơn giờ tin cuối.
  - `Message` (bảng `message`): `conversationId`, `senderId`, `content` (`TEXT`, chữ thường, tối đa `LIMITS.MESSAGE_MAX` = 5000 ký tự (chốt 2026-11-28), `null` khi chỉ gửi file), `createdAt`, `deletedAt`. **Thu hồi** (chốt 2026-11-28): chỉ người gửi, lúc nào cũng được; backend đặt `deletedAt`, `content = null`, xóa dòng `media` của tin và file trên đĩa, dòng `message` giữ lại để hai bên thấy "Tin nhắn đã thu hồi" đúng chỗ. Chưa có sửa tin. Tải theo con trỏ trên `(createdAt, id)`.
  - File đính kèm dùng lại `Media` (chốt 2026-11-28, thay cho bảng `MessageAttachment` ghi trong lộ trình): `purpose = MESSAGE`, cột mới `messageId` (khóa ngoại `onDelete: Cascade`), `position` như file trong bài; tải lên bằng `POST /files?purpose=message`, gắn khi gửi tin (tối đa 4, chỉ file `MESSAGE` của mình chưa gắn tin). Lưu ở thư mục riêng `messages` (chốt 2026-11-28: tách file riêng tư khỏi ảnh bài công khai để sao lưu, dọn, sau này mã hóa riêng). `FilesScheduler` dọn cả file `MESSAGE` chưa gắn tin quá 1 ngày. Xóa cuộc trò chuyện chưa có (để sau); xóa người dùng thì tin và file của họ đi theo cascade, file trên đĩa do service dọn.
  - `User.readReceipts` (mặc định `true`, chốt 2026-11-28): tắt thì **hai chiều** như WhatsApp: người kia không thấy "Đã xem" của mình, mình cũng không thấy "Đã xem" của ai. `lastReadAt` vẫn ghi để đếm tin chưa đọc; chỉ không trả ra ngoài. Đổi ở `/cai-dat`.
  - `User.messagePolicy` (enum `MessagePolicy`): `EVERYONE` (mặc định, chốt 2026-11-28: ai cũng nhắn thẳng vào hộp chính) hoặc `FRIENDS` (người chưa kết bạn nhắn thì vào Tin nhắn chờ). Đổi ở `/cai-dat`; chỉ áp dụng cho cuộc trò chuyện mở **sau** khi đổi.
- `Notification` (bảng `notification`, giai đoạn 4c, chốt 2026-11-30, migration `add_notifications`): thông báo của một người (`userId`). `type` (enum `NotificationType`, danh sách ở `api.md` mục "Thông báo"), `actorId` (người gây ra; `null` khi là trưởng xóm), `actorCount` (số người thích, loại khác là 1), `postId`, `commentId` (cho phép `null`), `readAt`, `activityAt` (lần hoạt động cuối, xếp và dọn theo cột này), `createdAt`. Lượt thích **gộp theo bài**: `groupKey = "like:<postId>"`, `@@unique([userId, groupKey])` nên mỗi bài một dòng (MySQL cho nhiều `NULL` trong UNIQUE, loại khác để `groupKey = null`). Xóa người nhận, người gây ra, bài hay bình luận thì thông báo xóa theo (`onDelete: Cascade`). Không lưu câu chữ hay lý do ẩn: đọc từ bài, bình luận lúc trả về, nên sửa bài thì thông báo hiện tên mới. Ngoại lệ `POST_DELETED` (trưởng xóm xóa bài, chốt 2026-12-01, migration `add_notification_post_deleted`): bài đã mất nên `postId = null`, tên bài lúc xóa lưu ở `postLabel` (`VARCHAR(80)`, loại khác để `null`). Giữ 90 ngày.
- `Post.content` là `MEDIUMTEXT` (16 MB): `TEXT` chỉ 64 KB, bài tiếng Việt dài (mỗi chữ có dấu 2-3 byte) dễ vượt.
- Server MySQL mặc định `utf8mb4_0900_ai_ci`, nhưng Prisma tạo từng bảng với `utf8mb4_unicode_ci` và không theo dõi collation. Giữ nguyên `unicode_ci` cho mọi bảng (không sửa tay migration) để các bảng luôn đồng nhất. Cả hai collation đều không phân biệt dấu khi so sánh, nên cột `UNIQUE` coi "bàn" và "ban" là trùng (hai tag này không cùng tồn tại được). Đây là hành vi mong muốn cho tên tag, danh mục. Tìm kiếm không phụ thuộc collation vì `searchText` đã bỏ dấu sẵn.
- Kết nối qua driver adapter `@prisma/adapter-mariadb` (Prisma 7 bắt buộc dùng adapter). `DATABASE_URL` khai báo trong `backend/prisma.config.ts` (file này trỏ tới `database/prisma/`), không còn trong `schema.prisma`.

## Quy ước

- Khóa chính: chuỗi `cuid()` (hoặc id do Better Auth sinh cho bảng của nó), không dùng số tự tăng lộ ra URL.
- URL dùng `slug`, không dùng `id`. Slug sinh từ tiêu đề đã bỏ dấu (`api/src/utils/slugify.ts`), trùng thì thêm hậu tố `-2`, `-3`.
- Mọi bảng có `createdAt`; bảng sửa được có `updatedAt @updatedAt`.
- Xóa bài: xóa thật kèm bình luận (`onDelete: Cascade`). Xóa người dùng: không cho xóa nếu còn bài; dùng `banned` thay thế.
- Enum đặt tên tiếng Anh viết hoa (`PUBLISHED`), tên hiển thị tiếng Việt nằm ở `api/src/constants`.

## Chỉ mục

| Bảng               | Chỉ mục                                 | Phục vụ                                         |
| ------------------ | --------------------------------------- | ----------------------------------------------- |
| Post               | `(status, publishedAt DESC)`            | Trang chủ: bài mới nhất đã đăng                 |
| Post               | `(categoryId, status, publishedAt)`     | Lọc theo danh mục                               |
| Post               | `(authorId, status, publishedAt)`       | Bài của tôi, hồ sơ (`?author=`)                 |
| Post               | `FULLTEXT(searchText)`                  | Tìm kiếm                                        |
| Media              | `(postId, position)`                    | Ảnh, video của bài theo thứ tự                  |
| Media              | `(ownerId, postId, createdAt)`          | File chưa gắn bài (gắn, dọn rác)                |
| Comment            | `(postId, status, createdAt)`           | Bình luận dưới bài                              |
| Comment            | `(parentId)`                            | Trả lời                                         |
| PostTag            | `(tagId)`                               | Lọc theo tag                                    |
| PostLike           | `(postId, userId)` (khóa chính)         | Đếm số thích, người xem đã thích chưa           |
| PostLike           | `(userId, createdAt)`                   | Bài một người đã thích; khóa ngoại `userId`     |
| PostDislike        | `(postId, userId)` (khóa chính)         | Đếm số không thích, người xem đã bấm chưa       |
| PostDislike        | `(userId, createdAt)`                   | Khóa ngoại `userId`                             |
| Friendship         | `(userLowId, userHighId)` (khóa chính)  | Quan hệ giữa hai người, chặn mời trùng          |
| Friendship         | `(userLowId, status, acceptedAt)`       | Bạn bè, lời mời nhận được, số bạn (phía thấp)   |
| Friendship         | `(userHighId, status, acceptedAt)`      | Như trên, phía cao                              |
| Friendship         | `(requesterId, status, createdAt)`      | Lời mời đã gửi; khóa ngoại `requesterId`        |
| UserBlock          | `(blockerId, blockedId)` (khóa chính)   | Danh sách mình đã chặn, kiểm tra một chiều      |
| UserBlock          | `(blockedId)`                           | Chiều ngược lại (ai đã chặn mình); khóa ngoại   |
| Conversation       | `(userLowId, userHighId)` (unique)      | Mở cuộc trò chuyện với một người, chặn trùng    |
| Conversation       | `(userHighId)`                          | Khóa ngoại phía cao                             |
| ConversationMember | `(conversationId, userId)` (khóa chính) | Kiểm tra thành viên, mốc đã đọc                 |
| ConversationMember | `(userId, status)`                      | Danh sách hộp chính, Tin nhắn chờ của một người |
| Message            | `(conversationId, createdAt, id)`       | Tải tin theo con trỏ, đếm chưa đọc, tin cuối    |
| Message            | `(senderId)`                            | Khóa ngoại                                      |
| Media              | `(messageId, position)`                 | File của một tin theo thứ tự                    |
| Notification       | `(userId, activityAt desc)`             | Danh sách thông báo, mới nhất trước             |
| Notification       | `(userId, readAt)`                      | Đếm chưa đọc, đánh dấu tất cả đã đọc            |
| Notification       | `(userId, groupKey)` (unique)           | Gộp lượt thích một bài vào một dòng             |
| Notification       | `(activityAt)`                          | Dọn thông báo cũ hơn 90 ngày                    |

Không có index cho `Post.viewCount` (tab "Nhiều người đọc"): cột bị ghi mỗi lượt xem. Đánh đổi có chủ ý, xem lại ở giai đoạn 7 nếu bài nhiều.

## Tìm kiếm tiếng Việt

Vấn đề: người dùng hay gõ không dấu ("ban tron"), và collation của MySQL không coi `đ` và `d` là một.

Cách làm:

1. Cột `Post.searchText` = tiêu đề + tóm tắt + tên tag, **chuyển chữ thường, bỏ dấu, đổi `đ` thành `d`**. Chỉ tạo bằng `buildPostSearchText` (`backend/src/modules/posts/posts.search-text.ts`, dùng `toSearchText` của `api`), không tự ghép ở chỗ khác.
2. `FULLTEXT` index trên `searchText`, **không dùng stopword**. Docker đặt `innodb_ft_min_token_size=1` để không bỏ sót từ ngắn như "ăn", "đi".
3. Từ khóa người dùng gõ đi qua `toBooleanQuery` (`backend/src/modules/search/search.query.ts`): `toSearchText`, đổi mọi ký tự ngoài a-z, 0-9 thành khoảng trắng (nên toán tử boolean `+ - < > ( ) ~ * " @` không lọt vào), bỏ từ trùng, rồi tìm bằng `MATCH ... AGAINST ('+tu1 +tu2' IN BOOLEAN MODE)`. Không còn từ nào thì không truy vấn.
4. Truy vấn tìm kiếm viết bằng `$queryRaw` dạng tagged template (có tham số, không nối chuỗi).

**Khi nào phải tính lại `searchText`:**

| Thao tác                                     | Giai đoạn | Việc cần làm                                                                                |
| -------------------------------------------- | --------- | ------------------------------------------------------------------------------------------- |
| Tạo, sửa bài (tiêu đề, tóm tắt, tag)         | 4         | Tính tóm tắt cuối cùng trước (tự lấy 160 ký tự nếu để trống), rồi gọi `buildPostSearchText` |
| Admin gộp tag (`POST /admin/tags/:id/merge`) | 5         | Tính lại cho mọi bài gắn tag nguồn, trong cùng transaction                                  |
| Admin xóa tag (`DELETE /admin/tags/:id`)     | 5         | Tính lại cho mọi bài gắn tag đó, trong cùng transaction                                     |

**Stopword.** Danh sách stopword mặc định của InnoDB (`a, an, de, en, i, la...`) trùng với từ tiếng Việt đã bỏ dấu ("ăn", "để", "dễ", "là"). Nếu để mặc định, index bỏ qua các từ này và "do an" không tìm ra "đồ ăn". Migration `rebuild_fulltext_without_stopwords` tạo lại index với `SET SESSION innodb_ft_enable_stopword = OFF`. InnoDB ghi cách xử lý stopword vào index lúc tạo, nên index đúng trên mọi server. Docker cũng đặt `--innodb-ft-enable-stopword=OFF` để index tạo sau này (ví dụ Prisma tạo lại khi đổi cột) không dính stopword. Kiểm tra bằng `backend/test/e2e/search-fulltext.e2e-spec.ts`.

**Index lệch với dữ liệu.** InnoDB không xóa ngay token của dòng đã xóa khỏi index FULLTEXT mà ghi vào một danh sách chờ dọn. Nếu MySQL tắt không sạch (tắt Docker Desktop, tắt máy) đúng lúc bảng vừa bị xóa nhiều, index có thể lệch: tìm ra cả bài đã xóa (đếm ra nhiều dòng hơn số bài có trong bảng), bỏ sót bài mới đăng. Đã gặp trên `xom_nho_test` ngày 2026-11-13: 16 test tìm kiếm hỏng dù cấu hình đúng. Cách sửa: `OPTIMIZE TABLE post;` (dựng lại bảng và index, không mất dữ liệu). Test e2e tự chạy lệnh này mỗi lần trong `backend/test/e2e/global-setup.ts`. Database dev gặp lỗi tương tự (tìm kiếm ra kết quả lạ) thì chạy tay trong Adminer.

**Server deploy (giai đoạn 7).** MySQL phải khởi động với `innodb_ft_min_token_size=1`. Biến này chỉ đặt được lúc khởi động, migration không thay được, và chỉ áp dụng cho index tạo **sau** khi server chạy với cấu hình đó. Nếu server có sẵn index từ trước khi đặt biến, phải tạo lại index. Nên đặt thêm `innodb_ft_enable_stopword=OFF`.

## Phân trang

- Danh sách bài (trang chủ, danh mục, tag, tìm kiếm): phân trang theo số trang (`?page=2`), 10 bài/trang, trả kèm tổng số để vẽ thanh phân trang trên web.
- App: dùng cùng API, cuộn vô hạn bằng cách tăng `page`.
- Bình luận: lấy hết bình luận gốc theo thời gian, mỗi bình luận gốc kèm các trả lời. Trả lời chỉ một cấp: trả lời một trả lời thì vẫn gắn vào bình luận gốc (lưu `parentId` = id bình luận gốc), giao diện hiện "@tên" ở đầu.

## Dữ liệu mẫu (seed)

`backend/scripts/seed.ts` tạo:

- 1 trưởng xóm, 2 cây bút, 3 hàng xóm (mật khẩu ghi trong file seed, chỉ dùng ở máy dev)
- 5 danh mục: Đời sống, Công nghệ, Học tập, Góc kể chuyện, Hỏi đáp
- khoảng 15 tag, 30 bài ở đủ các trạng thái, 100 bình luận có trả lời
- lượt thích trên bài đã đăng, mỗi bài 1 đến 6 người thích (chạy lại chỉ tạo lại lượt thích của người mẫu)
- nơi ở cho 5 người (`thutrang` để trống), 4 cặp bạn bè, 3 lời mời đang chờ (`lananh` có 3 bạn và 1 lời mời nhận được), `quochuy` chặn `thutrang`. Chạy lại chỉ tạo lại quan hệ giữa người mẫu với nhau
- tin nhắn (giai đoạn 4c): `lananh` trò chuyện với `minhkhoa` (bạn bè, có tin chưa đọc) và `truongxom`; `thutrang` đặt `messagePolicy = FRIENDS` và có một cuộc trò chuyện trong Tin nhắn chờ từ `minhkhoa`; `truongxom` tắt "Đã xem" và có một tin đã thu hồi trong cuộc trò chuyện với `lananh`. Chạy lại chỉ tạo lại tin giữa người mẫu
