# API (`backend`, `/api/v1`)

Backend NestJS là nguồn dữ liệu duy nhất cho cả ba frontend. Frontend gọi qua `@xom-nho/api/api-client`, không tự viết `fetch`.

- `/api/auth/*`: Better Auth (đăng ký, đăng nhập, OAuth, phiên)
- `/api/v1/*`: dùng cho web và mobile-app
- `/api/v1/admin/*`: chỉ dùng cho admin, mọi route yêu cầu vai trò `admin`

## Quy ước chung

**Đăng nhập.** Mặc định mọi route cần đăng nhập, **kể cả route đọc** (ADR 0007: khách chỉ thấy trang chào mừng). Ký hiệu: 🌐 công khai (`@Public()`), 🔒 cần đăng nhập, 🛡️ cần `admin`. Khách gọi route 🔒 nhận 401, người bị cấm nhận 403.

**Định dạng phản hồi.**

```jsonc
// Thành công
{ "data": { ... } }

// Thành công, có phân trang
{ "data": [ ... ], "meta": { "page": 1, "pageSize": 10, "total": 57, "totalPages": 6 } }

// Lỗi
{ "error": { "code": "VALIDATION_ERROR", "message": "Tiêu đề quá ngắn", "fields": { "title": "Tối thiểu 5 ký tự" } } }
```

Interceptor (`common/interceptors/response.interceptor.ts`) bọc `data`/`meta`; exception filter (`common/filters/`) tạo khối `error`. Controller chỉ trả dữ liệu hoặc ném `AppException`.

**Mã lỗi** (khai báo ở `api/src/constants/error-codes.ts`):

| code               | HTTP | Khi nào                                   |
| ------------------ | ---- | ----------------------------------------- |
| `VALIDATION_ERROR` | 400  | Dữ liệu không qua schema Zod              |
| `UNAUTHORIZED`     | 401  | Chưa đăng nhập                            |
| `FORBIDDEN`        | 403  | Không đủ quyền, hoặc bị cấm               |
| `NOT_FOUND`        | 404  | Không có hoặc không được xem              |
| `CONFLICT`         | 409  | Trùng (slug, tên tag...)                  |
| `RATE_LIMITED`     | 429  | Gửi quá nhanh                             |
| `INTERNAL_ERROR`   | 500  | Lỗi không lường trước (không lộ chi tiết) |

**Kiểu dữ liệu**: mọi phản hồi khai báo trong `api/src/types/`. Mọi body nhận vào có schema trong `api/src/schemas/`.

**Phân trang**: `?page=1&pageSize=10`; `pageSize` tối đa 50 (admin tối đa 100).

**Phiên bản**: đổi định dạng theo kiểu phá vỡ frontend cũ (nhất là app đã cài trên điện thoại) thì tạo `/api/v2`, không sửa `/api/v1` đang chạy.

### Quy tắc thay đổi API v1

Kiểu trong `api` chỉ bảo vệ lúc build. App đã cài trên điện thoại vẫn chạy code cũ và có thể không được cập nhật trong nhiều tháng. Vì vậy mọi thay đổi trong `/api/v1` phải để client cũ chạy tiếp được.

**Được làm (không phá client cũ):**

- Thêm trường mới vào phản hồi.
- Thêm query hoặc trường body **tùy chọn**, có giá trị mặc định giữ nguyên hành vi cũ.
- Thêm endpoint mới.
- Thêm giá trị mới vào enum trả về (`sort`, `status`, `role`...), với điều kiện client đã xử lý giá trị lạ (xem bên dưới).
- Nới giới hạn kiểm tra dữ liệu vào (ví dụ tăng độ dài tối đa).

**Không được làm (phải tạo `/api/v2`):**

- Đổi tên, xóa, đổi kiểu một trường đã trả về (kể cả đổi `string` thành `string | null`).
- Đổi ý nghĩa một trường hoặc một query đang có.
- Biến query hoặc trường body tùy chọn thành bắt buộc, hoặc siết giới hạn kiểm tra.
- Đổi định dạng `{ data, meta }`, `{ error }`, hoặc mã lỗi của một tình huống đã có.
- Đổi đường dẫn, method, hoặc mã HTTP thành công (`200`, `204`) của endpoint đang có.

**Client phải chịu được thay đổi:**

- Bỏ qua trường không biết trong phản hồi.
- Gặp giá trị enum lạ thì có nhánh mặc định (hiện như giá trị trung tính, không crash). Trên mobile, đây là điều kiện để thêm giá trị enum mới.
- Không dựa vào thứ tự trường hay số phần tử cố định trong mảng.

**Khi cần bỏ một thứ cũ:** thêm cái mới bên cạnh, đánh dấu cái cũ là "sắp bỏ" (comment `@deprecated` trong `api`, ghi chú ở bảng endpoint), chờ bản app mới đủ phổ biến rồi mới xóa ở `/api/v2`.

**Ví dụ đã tính sẵn:** muốn chuyển app sang cuộn bằng con trỏ thì thêm `?cursor=` tùy chọn cạnh `page` (được làm). Đổi `page` thành `cursor` thì không được làm.

## Dành cho web và mobile-app

### Bài viết (`modules/posts`)

| Method | Đường dẫn                                           |     | Mô tả                                                                                                                                                                                                                                                                          |
| ------ | --------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/posts?page=&category=&tag=&author=&sort=new\|top` | 🔒  | Danh sách bài đã đăng. Query: `listPostsQuerySchema` (`author` là username)                                                                                                                                                                                                    |
| GET    | `/posts/:slug`                                      | 🔒  | Chi tiết bài (Markdown thô hoặc chữ thường, xem `contentFormat`). Bài chưa đăng: chỉ tác giả và admin xem được, người khác nhận 404                                                                                                                                            |
| POST   | `/posts/:id/view`                                   | 🔒  | Tăng lượt xem. Trả 204. Frontend gọi một lần mỗi phiên cho mỗi bài                                                                                                                                                                                                             |
| POST   | `/posts`                                            | 🔒  | Đăng bài, vào thẳng `PUBLISHED` (ADR 0008). Body: `createPostSchema` (`title` tùy chọn, `content` chữ thường, `category` slug, `mediaIds` tối đa 10, chỉ file `POST /files` của mình chưa gắn bài, không nhận ảnh đại diện). Trả 201 + `PostDetail`. Giới hạn 10 bài / 10 phút |
| PATCH  | `/posts/:id`                                        | 🔒  | Sửa bài của mình. Body: `updatePostSchema` (chỉ gửi trường muốn đổi). Trả `PostDetail`, slug giữ nguyên. Xem ghi chú bên dưới                                                                                                                                                  |
| DELETE | `/posts/:id`                                        | 🔒  | Xóa hẳn bài của mình: bình luận, tag, ảnh, video đi theo, file xóa khỏi ổ đĩa. Trả 204                                                                                                                                                                                         |
| PUT    | `/posts/:id/like`                                   | 🔒  | Thích bài. Trả `PostLikeState` `{ liked, likeCount, disliked, dislikeCount }`. Đang Không thích thì tự gỡ. Gọi lặp lại vẫn chỉ tính một lần. Xem ghi chú bên dưới                                                                                                              |
| PUT    | `/posts/:id/dislike`                                | 🔒  | Không thích bài (ADR 0009). Trả `PostLikeState`. Đang Thích thì tự gỡ. Cùng quy tắc với Thích                                                                                                                                                                                  |
| DELETE | `/posts/:id/dislike`                                | 🔒  | Bỏ Không thích. Trả 200 + `PostLikeState`. Chưa bấm cũng không lỗi                                                                                                                                                                                                             |
| DELETE | `/posts/:id/like`                                   | 🔒  | Bỏ thích. Trả 200 + `PostLikeState` (không phải 204, để frontend cập nhật số). Chưa thích cũng không lỗi                                                                                                                                                                       |
| GET    | `/me/posts?page=&status=`                           | 🔒  | Bài của tôi, mọi trạng thái, mới tạo trước (thêm 2026-11-15). Query: `listMyPostsQuerySchema` (`status` tùy chọn, rỗng là lấy hết). Trả `MyPostListItem[]` + `meta`                                                                                                            |

`PostListItem`: `id, title, slug, excerpt, publishedAt, viewCount, commentCount, likeCount, likedByMe, dislikeCount, dislikedByMe, latestComments [{ id, content, author, createdAt }], author { id, name, username, image, avatarId }, category { name, slug, color }, tags [{ name, slug }], media [{ id, kind, mimeType }]`. `title` rỗng với bài không đặt tiêu đề (frontend hiện `excerpt`). `media` theo thứ tự trong bài. `commentCount` chỉ đếm bình luận đang hiện. `likedByMe`, `dislikedByMe` theo người đang gọi (không cùng `true`). `dislikeCount` hiện công khai (ADR 0009). `latestComments` (`CommentPreview[]`): tối đa `LIMITS.FEED_LATEST_COMMENTS` (2) bình luận **gốc** đang hiện, mới nhất trước; không có trả lời, không có bình luận đã ẩn, kể cả với trưởng xóm. `author.id` để frontend so với `Me.id`.
`PostDetail`: `PostListItem` (trừ `latestComments`: trang bài tải đủ bằng `GET /posts/:id/comments`) + `content, contentFormat (MARKDOWN | PLAIN), status, rejectReason, updatedAt`. `PLAIN`: chữ thường giữ xuống dòng, không render Markdown. `rejectReason` là `null` trừ khi bài bị từ chối hoặc bị trưởng xóm ẩn (lý do ẩn lưu cùng cột, xem `POST /admin/posts/:id/archive`); chỉ tác giả và trưởng xóm nhận được bài đã ẩn nên chỉ họ thấy lý do.
`MyPostListItem` (`GET /me/posts`): `PostListItem` + `status, rejectReason, createdAt`. `rejectReason` theo cùng quy tắc với `PostDetail` (chỉ khi bị từ chối hoặc bị ẩn). Xếp theo `createdAt` vì bài chưa đăng không có `publishedAt`. Chỉ trả bài của người đang gọi, nên trang hồ sơ của mình hiện được cả bài bị trưởng xóm ẩn kèm lý do.

**Thích, Không thích bài** (`PUT`, `DELETE /posts/:id/like` và `/dislike`, docs/tinh-nang.md mục 2.6, ADR 0009):

- Thích: mọi thành viên không bị cấm, kể cả tác giả tự thích bài mình, chỉ với bài `PUBLISHED`. Bài không xem được (bài ẩn của người khác) hoặc không có: 404. Xem được mà bài không ở `PUBLISHED` (chủ bài, trưởng xóm mở bài đã ẩn): 403 `LIKE_MESSAGES.POST_CLOSED`.
- Bỏ thích: chỉ cần xem được bài, kể cả bài đã ẩn.
- Gọi lặp lại hay gửi cùng lúc đều không sai số: khóa chính `(postId, userId)` ở bảng `post_like` (docs/co-so-du-lieu.md). Frontend nên dùng `PUT`/`DELETE` theo trạng thái muốn có, không tự đảo trạng thái.
- Không thích: cùng quy tắc với Thích (câu 403 là `DISLIKE_MESSAGES.POST_CLOSED`). Thích và Không thích **loại trừ nhau**: ghi cái này thì gỡ cái kia trong cùng transaction.
- Mọi lượt ghi trên cùng một bài khóa dòng bài trước (`SELECT ... FOR UPDATE`) nên chạy lần lượt: gửi cùng lúc Thích, Không thích, bỏ không gây deadlock (500), không để lại cả hai dòng (`posts-dislike.e2e-spec.ts`). Web gửi các lượt bấm của một người lần lượt theo thứ tự bấm.
- Giới hạn 60 lần thích, không thích hoặc bỏ / phút / người, chung một bộ đếm: 429 `LIKE_MESSAGES.RATE_LIMITED`.

**Sửa, xóa bài** (`PATCH`, `DELETE /posts/:id`, docs/tinh-nang.md mục 2.3):

- Chỉ tác giả, ở mọi trạng thái (bài bị ẩn vẫn sửa, xóa được; sửa không đổi trạng thái). Người khác thấy được bài (bài đã đăng): 403 `POST_MESSAGES.NOT_OWNER`, kể cả trưởng xóm (trưởng xóm chỉ ẩn, xóa bài người khác bằng route admin, không sửa). Không thấy được (bài ẩn của người khác) hoặc không có: 404.
- `mediaIds` là danh sách **đầy đủ** sau khi sửa, theo thứ tự hiển thị. File bỏ ra bị xóa dòng và xóa trên đĩa; file mới phải là file của mình chưa gắn bài, không phải ảnh đại diện. Không đạt (hoặc danh mục không còn): 400 ở `fields.mediaIds` / `fields.category`, không đổi gì (một transaction).
- Đổi tiêu đề, nội dung thì tóm tắt và `searchText` tính lại; slug giữ nguyên để liên kết đã chia sẻ không hỏng. Sửa xong mà không còn chữ lẫn ảnh, video: 400 ở `fields.content`. Body rỗng: 400 "Bạn chưa thay đổi gì".
- File trên đĩa xóa sau khi database xong; xóa file lỗi chỉ ghi log (rác vô hại), không làm hỏng yêu cầu.

Đường dẫn khớp chính xác: `:slug` (bài, tag) và `:username` phải đúng dạng chuẩn (chữ thường, không khoảng trắng). Sai dạng, kể cả viết hoa (`/posts/Moi-Nhat`), trả 404 như không có, không phải 400: mỗi trang chỉ có một URL. `:id` sai dạng (quá 64 ký tự, có ký tự lạ) cũng trả 404. Bộ lọc trong query (`?category=`, `?tag=`, `?author=`) thì dễ dãi hơn: tự cắt khoảng trắng, đổi chữ thường.

Cache của `GET /posts/:slug`: mọi phản hồi (cả 404) có `Vary: Cookie`; bài chưa đăng có thêm `Cache-Control: private, no-store` để CDN hay trình duyệt không lưu bản nháp rồi đưa cho người khác.

`sort=top` sắp theo `viewCount`, không có index (cột bị ghi mỗi lượt xem, thêm index thì ghi chậm). MySQL sắp mọi bài đã đăng mỗi lần gọi: ổn với vài nghìn bài, xem lại ở giai đoạn 7. Lượt xem chưa giới hạn tần suất (xem mục Giới hạn tần suất) nên tab "Nhiều người đọc" dễ bị đẩy số tới khi làm giai đoạn 4.

Lỗi khi đăng: `VALIDATION_ERROR` kèm `fields` (`content` khi không có chữ lẫn ảnh, `category` khi danh mục không còn, `mediaIds` khi file không phải của mình, đã gắn bài khác, hoặc không có).

### Ảnh, video (`modules/files`, ADR 0005)

| Method | Đường dẫn    |     | Mô tả                                                                                                                                                                                                                                                                                                             |
| ------ | ------------ | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/files`     | 🔒  | Tải một file, multipart trường `file`. `?purpose=message` (giai đoạn 4c): file cho tin nhắn, gắn vào tin thay vì bài. Ảnh JPG/PNG/WebP đến 5 MB, video MP4/WebM đến 25 MB, nhận loại bằng chữ ký nhị phân. Trả 201 + `MediaItem { id, kind, mimeType }`, chưa gắn bài. Quá 25 MB: 413. Giới hạn 30 file / 10 phút |
| GET    | `/files/:id` | 🔒  | Nội dung file. Ảnh đại diện và file trong bài đã đăng: mọi thành viên; file trong tin nhắn: chỉ hai người trong cuộc trò chuyện (trưởng xóm cũng 404); còn lại chỉ người tải lên và admin, người khác 404. Có `Range` (tua video), `Cache-Control: private`, `X-Content-Type-Options: nosniff`                    |

Frontend lấy đường dẫn bằng `fileUrl(baseUrl, id)` trong api-client (ảnh đại diện: `avatarUrl(baseUrl, user)`, xem `UserSummary`); web dùng thẳng trong `<img>`, `<video>` (trình duyệt tự gửi cookie, web và backend cùng site).

Kiểu khai báo ở `api/src/types/post.ts`, `media.ts`, `user.ts`, `tag.ts`; schema query ở `api/src/schemas/post.ts`, `search.ts`, `tag.ts`.

### Tìm kiếm (`modules/search`)

| Method | Đường dẫn                    |     | Mô tả                                                                                   |
| ------ | ---------------------------- | --- | --------------------------------------------------------------------------------------- |
| GET    | `/search?q=&category=&page=` | 🔒  | Tìm theo tiêu đề, tóm tắt, tag; có dấu / không dấu đều được. Query: `searchQuerySchema` |

Trả `PostListItem[]` có phân trang, bài liên quan nhất trước (cùng mức thì mới nhất trước). Mọi từ đều phải có trong bài. Ký tự ngoài chữ và số (kể cả toán tử boolean của MySQL) bị bỏ. `q` rỗng, hoặc chỉ có ký tự đặc biệt, trả danh sách rỗng, không truy vấn database. `api.search.posts` trả rỗng ngay mà không gọi backend. Cách tìm: `docs/co-so-du-lieu.md`, mục Tìm kiếm tiếng Việt.

### Bình luận (`modules/comments`)

| Method | Đường dẫn             |     | Mô tả                                                                                                                                           |
| ------ | --------------------- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/posts/:id/comments` | 🔒  | `CommentThread[]`: bình luận gốc cũ trước, mỗi cái kèm `replies[]` (cũng cũ trước). Bài không xem được: 404. `Cache-Control: private, no-store` |
| POST   | `/posts/:id/comments` | 🔒  | Body `createCommentSchema`: `{ content, parentId? }`. Trả 201 + `CommentItem`. Bài đã bị ẩn: 403 (chủ bài) hoặc 404 (người khác)                |
| PATCH  | `/comments/:id`       | 🔒  | Body `updateCommentSchema`: `{ content }`. Sửa bình luận của mình, đặt `editedAt`. Của người khác: 403                                          |
| DELETE | `/comments/:id`       | 🔒  | Xóa hẳn bình luận của mình, trả lời bên dưới bị xóa theo. 204. Của người khác: 403                                                              |

`CommentItem`: `id, postId, parentId, content, author (UserSummary), status, createdAt, editedAt`. `CommentThread` thêm `replies: CommentItem[]`. `content` là chữ thường (tối đa `LIMITS.COMMENT_MAX` = 2000 ký tự, đã cắt khoảng trắng hai đầu): frontend hiện dạng text, giữ xuống dòng, không render Markdown hay HTML. `editedAt` khác `null` thì hiện "đã sửa"; trưởng xóm ẩn, hiện bình luận không đổi `editedAt`.

- **Một cấp trả lời**: `parentId` là bình luận đang trả lời (gốc hay trả lời đều được); backend luôn gắn vào bình luận gốc của nhánh. Frontend tự điền `@tên ` vào đầu nội dung khi trả lời một trả lời. `parentId` không có, thuộc bài khác, hoặc (cùng bình luận gốc của nó) đã ẩn với người gửi: 400 với `fields.parentId`.
- **Bình luận đã ẩn** (`status: HIDDEN`): người thường, kể cả người viết, không thấy, và không thấy cả các trả lời của nó; trưởng xóm thấy kèm `status` để hiện mờ. Người viết sửa, xóa bình luận đã ẩn: 404.
- Người khác (kể cả trưởng xóm) sửa, xóa bình luận đang hiện: 403. Trưởng xóm ẩn, xóa bình luận của người khác bằng route admin.

### Danh mục, tag, người dùng

| Method | Đường dẫn          |     | Mô tả                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------ | ------------------ | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/categories`      | 🔒  | Tất cả danh mục, kèm số bài                                                                                                                                                                                                                                                                                                                                                                                              |
| GET    | `/tags?q=`         | 🔒  | Gợi ý tag khi gõ (tối đa 10), tên hoặc slug chứa `q`, có dấu hay không. `q` rỗng: tag dùng nhiều nhất                                                                                                                                                                                                                                                                                                                    |
| GET    | `/tags/:slug`      | 🔒  | Một tag (`Tag`), làm tiêu đề trang `/tag/<slug>` kể cả khi tag chưa có bài. Không có: 404                                                                                                                                                                                                                                                                                                                                |
| GET    | `/users/:username` | 🔒  | Hồ sơ (`PublicProfile`: phần mọi thành viên thấy, kèm số bạn bè và quan hệ với người xem). Bài đã đăng lấy bằng `GET /posts?author=<username>`. Không có: 404                                                                                                                                                                                                                                                            |
| GET    | `/me`              | 🔒  | Thông tin của tôi (gồm `role`; `hasPassword` thêm 2026-11-27: có mật khẩu để đổi hay chỉ đăng nhập bằng Google/GitHub)                                                                                                                                                                                                                                                                                                   |
| PATCH  | `/me`              | 🔒  | Sửa tên, giới thiệu, nơi ở, ảnh đại diện. Body: `updateMeSchema`. Gửi `image` (link hoặc `null`) thì bỏ luôn ảnh đã tải lên, xóa file. `location` (thêm 2026-11-15): chữ tự do tối đa `LIMITS.USER_LOCATION_MAX` (100), cắt khoảng trắng hai đầu, rỗng hoặc `null` là xóa. `messagePolicy` (giai đoạn 4c): `EVERYONE` hoặc `FRIENDS`, ai được nhắn thẳng vào hộp chính. `readReceipts` (giai đoạn 4c): bật, tắt "Đã xem" |
| PUT    | `/me/avatar`       | 🔒  | Đổi ảnh đại diện, multipart trường `file`: ảnh JPG/PNG/WebP đến 5 MB (video, file khác: 400). Lưu ở `media/avatars`, xóa ảnh cũ. Trả `Me`. Đếm chung giới hạn 30 file / 10 phút với `POST /files`                                                                                                                                                                                                                        |
| PUT    | `/me/cover`        | 🔒  | Đổi ảnh bìa hồ sơ (thêm 2026-11-15), multipart trường `file`: như `PUT /me/avatar` (ảnh JPG/PNG/WebP đến 5 MB, video, file khác: 400). Lưu ở `media/covers`, xóa ảnh cũ. Trả `Me`. Đếm chung giới hạn 30 file / 10 phút với `POST /files`                                                                                                                                                                                |
| DELETE | `/me/cover`        | 🔒  | Bỏ ảnh bìa (thêm 2026-11-15), xóa file. Trả `Me`. Chưa có ảnh bìa cũng không lỗi                                                                                                                                                                                                                                                                                                                                         |
| GET    | `/auth/providers`  | 🌐  | `{ email, google, github }`: cách đăng nhập đang bật (thiếu khóa OAuth thì `false`, frontend ẩn nút)                                                                                                                                                                                                                                                                                                                     |

`Category`: `id, name, slug, description, color, icon, postCount`. `postCount` chỉ đếm bài đã đăng.
`Tag`: `id, name, slug`.
`color` (trong `Category` và `category` của bài) là khóa màu badge: `amber | blue | green | purple | rose` (`CATEGORY_COLORS` trong `api`, MASTER mục 2.2). Sau này có thể thêm màu, nên client gặp giá trị lạ thì dùng `toCategoryColor` để về màu mặc định, không báo lỗi.
`icon` (chỉ trong `Category`, thêm 2026-11-12) là khóa biểu tượng danh mục: `tea | chip | notebook | moon | question` hoặc `null` (chưa có, frontend hiện chấm màu). `CATEGORY_ICONS` trong `api`, MASTER mục 6. Gặp khóa lạ thì dùng `toCategoryIcon` (trả `null`), không báo lỗi.
`UserSummary` (tác giả bài): `id, name, username, image, avatarId`. `image` là link ảnh bên ngoài (Google, GitHub), `avatarId` là ảnh tự tải lên (thêm 2026-11-12); frontend hiện ảnh bằng `avatarUrl(baseUrl, user)`: `avatarId` trước, rồi `image`, không có thì chữ cái đầu.
`PublicProfile`: `id, name, username, image, avatarId, bio, role, createdAt, postCount` + `coverId, location, friendCount, relationship` (thêm 2026-11-15). Không có `email` và thông tin cấm. `postCount` chỉ đếm bài đã đăng. Người bị cấm vẫn có hồ sơ (bài cũ của họ vẫn hiện), hồ sơ không cho biết ai bị cấm.

- `coverId`: ảnh bìa (`GET /files/:id`), `null` thì frontend hiện nền mặc định. `location`: nơi ở hoặc `null`.
- `friendCount`: số bạn bè đã chấp nhận (lời mời đang chờ không tính).
- `relationship` (`Relationship`, theo người đang xem): `{ status, blockedByMe, canRequest }`. `status`: `self` (hồ sơ của mình) | `none` | `outgoing` (mình đã mời, chờ người kia) | `incoming` (người kia mời mình) | `friends`. `blockedByMe`: mình đang chặn người này. `canRequest`: nút Kết bạn bấm được, tức `status` là `none` hoặc `incoming`, người kia không bị cấm và không có lượt chặn ở chiều nào. Không có trường "người kia chặn mình": khi đó chỉ thấy `canRequest: false`. Client gặp `status` lạ thì coi như `none` và ẩn nút.

Ràng buộc `username` trong `api` (chỉ a-z, 0-9, tối đa 20 ký tự) hẹp hơn cột `user.username` (50 ký tự). Sau này cho người dùng tự đặt username theo quy tắc rộng hơn thì phải nới schema cùng lúc, nếu không `?author=` và `/users/:username` sẽ từ chối username hợp lệ. Nới ra là được phép trong v1, siết lại thì không.
`Me`: `id, name, email, username, image, avatarId, bio, role, createdAt` + `coverId, location` (thêm 2026-11-15). Người bị cấm gọi route 🔒 nhận 403 kèm lý do trong `message`.

### Bạn bè, chặn

Thiết kế chốt và làm xong backend 2026-11-15 (`backend/src/modules/friends`), docs/tinh-nang.md mục 1.5, bảng `friendship` và `user_block` trong `co-so-du-lieu.md`. `:userId` là `id` của người kia (`PublicProfile.id`, `UserSummary.id`), không dùng username vì username có thể đổi sau này.

| Method | Đường dẫn                                              |     | Mô tả                                                                                                                                                                  |
| ------ | ------------------------------------------------------ | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/friends?page=`                                       | 🔒  | Bạn bè của tôi, mới kết bạn trước (`acceptedAt` giảm dần), 20 người / trang. `FriendItem[]` + `meta`                                                                   |
| GET    | `/friends/requests?direction=incoming\|outgoing&page=` | 🔒  | Lời mời nhận được (mặc định) hoặc đã gửi, mới trước, 20 / trang. `FriendRequestItem[]` + `meta`                                                                        |
| PUT    | `/friends/:userId`                                     | 🔒  | Kết bạn. Chưa có quan hệ: gửi lời mời. Người kia đã mời mình: chấp nhận, thành bạn luôn. Đã mời hay đã là bạn: giữ nguyên. Trả `FriendshipState`. Xem quy tắc bên dưới |
| DELETE | `/friends/:userId`                                     | 🔒  | Gỡ quan hệ: hủy lời mời đã gửi, từ chối lời mời nhận được, hoặc hủy kết bạn. Chưa có quan hệ cũng không lỗi. Trả 200 + `FriendshipState`                               |
| GET    | `/blocks?page=`                                        | 🔒  | Người tôi đã chặn, mới trước, 20 / trang (phần Đã chặn ở `/cai-dat`). `BlockedItem[]` + `meta`                                                                         |
| PUT    | `/blocks/:userId`                                      | 🔒  | Chặn. Xóa quan hệ bạn bè, lời mời giữa hai người trong cùng transaction. Chặn lặp lại không lỗi. Trả `FriendshipState`                                                 |
| DELETE | `/blocks/:userId`                                      | 🔒  | Bỏ chặn. Quan hệ bạn bè không tự quay lại. Chưa chặn cũng không lỗi. Trả `FriendshipState`                                                                             |

`FriendItem`: `{ user: UserSummary, since }` (`since` = `acceptedAt`). `FriendRequestItem`: `{ user: UserSummary, createdAt }`, `user` là người kia (người gửi với `incoming`, người nhận với `outgoing`). `BlockedItem`: `{ user: UserSummary, blockedAt }`.
`FriendshipState`: `{ relationship: Relationship, friendCount }`, trạng thái **sau** thao tác, `friendCount` là số bạn của **người kia**, để trang hồ sơ cập nhật nút và số mà không tải lại.

Quy tắc (`friends.policy.ts`, `friends.service.ts`):

- `:userId` là chính mình: 400. Người không có: 404.
- Gửi lời mời (`PUT /friends/:userId` khi chưa có quan hệ): người kia đang bị cấm, hoặc một trong hai người đã chặn người kia: 403 `FRIEND_MESSAGES.CANNOT_REQUEST` ("Không gửi được lời mời kết bạn cho người này"). Cùng một thông điệp cho mọi trường hợp, để không lộ ai chặn ai hay ai bị cấm. Người đang bị cấm thì không qua được `AuthGuard` nên không gửi được.
- Chấp nhận (`PUT` khi `status = incoming`): cùng điều kiện và cùng lỗi như gửi. Người gửi bị cấm sau khi mời thì lời mời vẫn nằm trong danh sách nhận được nhưng chưa chấp nhận được (`canRequest: false`) cho tới khi họ hết cấm; người nhận vẫn từ chối được.
- Hai người mời nhau cùng lúc: người ghi sau vấp khóa chính `(userLowId, userHighId)`, backend đọc lại dòng và chấp nhận luôn, nên cả hai thành bạn, không có lỗi 409.
- Giới hạn 20 lời mời **mới** / 10 phút / người: 429 `FRIEND_MESSAGES.RATE_LIMITED`. Chấp nhận, gỡ, chặn, gọi lặp không tính.
- Chặn được mọi người trừ chính mình, kể cả trưởng xóm (chặn không ảnh hưởng việc kiểm duyệt). Trong 4b chặn chỉ tác động lên kết bạn: bài, bình luận của hai bên vẫn hiện với nhau. Giai đoạn 4c thêm tác dụng lên tin nhắn.

### Tin nhắn riêng (`modules/messages`, giai đoạn 4c)

Thiết kế chốt 2026-11-28, REST làm xong 2026-11-28 (`backend/src/modules/messages`, e2e `messages.e2e-spec.ts`), sự kiện thời gian thực 2026-11-30 (`modules/realtime`, `messages.gateway.ts`, e2e `realtime.e2e-spec.ts`), ADR 0006, docs/tinh-nang.md mục 5, bảng `conversation`, `conversation_member`, `message` trong `co-so-du-lieu.md`. Gửi, đọc tin qua REST; Socket.IO chỉ đẩy sự kiện (mục "Sự kiện thời gian thực" bên dưới). Chỉ chat hai người.

| Method | Đường dẫn                                           |     | Mô tả                                                                                                                                                                                                                                                     |
| ------ | --------------------------------------------------- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/conversations?folder=inbox\|requests&page=`       | 🔒  | Cuộc trò chuyện của tôi trong hộp chính (mặc định) hoặc Tin nhắn chờ, chỉ cuộc đã có tin, tin mới nhất trước (`lastMessageAt`), 20 / trang. `ConversationItem[]` + `meta`                                                                                 |
| GET    | `/conversations/unread`                             | 🔒  | Số cuộc trò chuyện có tin chưa đọc: `{ inbox, requests }` (số trên nút Tin nhắn ở header)                                                                                                                                                                 |
| PUT    | `/conversations/with/:userId`                       | 🔒  | Mở cuộc trò chuyện với một người (nút Nhắn tin trên hồ sơ): có rồi thì trả cuộc cũ, chưa có thì tạo (chưa gửi tin nào, người kia chưa thấy). Trả `ConversationDetail`. Chưa có mà không nhắn được (chặn, người kia bị cấm): 403                           |
| GET    | `/conversations/:id`                                | 🔒  | `ConversationDetail`. Không phải thành viên: 404                                                                                                                                                                                                          |
| GET    | `/conversations/:id/messages?before=&after=&limit=` | 🔒  | Tin theo con trỏ (id tin). Mặc định và `before`: 30 tin cũ hơn, mới nhất trước. `after`: tin mới hơn, cũ nhất trước, tối đa 100 (tải bù sau khi mất kết nối). `MessageItem[]` + `meta.hasMore`. Không phải thành viên: 404                                |
| POST   | `/conversations/:id/messages`                       | 🔒  | Gửi tin. Body `sendMessageSchema`: `content` (chữ thường, đến 5000 ký tự) và/hoặc `mediaIds` (tối đa 4, file `POST /files?purpose=message` của mình chưa gắn tin). Trả 201 + `MessageItem`, đẩy `message:new` cho cả hai người. Giới hạn 20 tin / 30 giây |
| PUT    | `/conversations/:id/read`                           | 🔒  | Đánh dấu đã đọc tới bây giờ (`lastReadAt`), đẩy `message:read` cho người kia. Gọi lặp không lỗi                                                                                                                                                           |
| DELETE | `/conversations/:id/messages/:messageId`            | 🔒  | Thu hồi tin của mình (lúc nào cũng được): xóa chữ và file, giữ chỗ "Tin nhắn đã thu hồi". Đẩy `message:deleted` cho cả hai người. Tin của người khác: 403; thu hồi lặp lại không lỗi. Trả `MessageItem`                                                   |
| POST   | `/conversations/:id/accept`                         | 🔒  | Chấp nhận cuộc trò chuyện trong Tin nhắn chờ: sang hộp chính. Trả `ConversationDetail`                                                                                                                                                                    |
| POST   | `/conversations/:id/decline`                        | 🔒  | Từ chối: ẩn khỏi cả hai hộp của mình, người kia không gửi tiếp được (403, câu chung). Mình mở lại (`PUT /conversations/with/:userId`) thì hết từ chối                                                                                                     |

`ConversationItem`: `{ id, other: UserSummary, lastMessage: { preview, senderId, createdAt, hasMedia } | null, unreadCount, status }`. `preview` là 80 ký tự đầu của tin, chỉ có file thì rỗng (`hasMedia: true`, giao diện ghi "Đã gửi ảnh, video").
`ConversationDetail`: `{ id, other: UserSummary, status, canSend, otherLastReadAt }`. `status` là trạng thái **của tôi** (`ACTIVE`, `REQUEST`, `DECLINED`); `canSend` chỉ để ẩn ô soạn, backend kiểm tra lại; `otherLastReadAt` để hiện "Đã xem" dưới tin cuối của mình; là `null` khi một trong hai người tắt "Đã xem" (`readReceipts`).
`MessageItem`: `{ id, conversationId, senderId, content, media: MediaItem[], createdAt, deletedAt }`. Tin đã thu hồi: `content: null`, `media: []`, `deletedAt` có giá trị; `lastMessage.preview` của tin thu hồi để rỗng kèm `deleted: true`. `content` là chữ thường: frontend hiện như văn bản, không render HTML hay Markdown.

Quy tắc (`messages.policy.ts`, `messages.service.ts`):

- Chỉ hai thành viên đọc được cuộc trò chuyện, tin và file đính kèm. Người khác, **kể cả trưởng xóm**, nhận 404 (không lộ cuộc trò chuyện có tồn tại).
- Gửi tin bị từ chối khi: có lượt chặn ở bất kỳ chiều nào, người kia đang bị cấm, hoặc người kia đã từ chối cuộc trò chuyện: 403 `MESSAGE_MESSAGES.CANNOT_SEND` ("Không gửi được tin cho người này"), một câu cho mọi trường hợp. Lịch sử tin vẫn đọc được.
- Tin vào hộp nào của người nhận: theo `conversation_member.status` (docs/co-so-du-lieu.md). Người nhận trả lời một cuộc trò chuyện trong Tin nhắn chờ thì coi như chấp nhận.
- Tin rỗng (không chữ, không file): 400. File không phải của mình, đã gắn tin khác, hoặc không phải `purpose = MESSAGE`: 400 như khi đăng bài.
- Tự nhắn cho mình: 400. Người không có: 404.

### Sự kiện thời gian thực (Socket.IO, ADR 0006)

Kết nối tới địa chỉ backend, đường dẫn mặc định `/socket.io`, cùng cổng với REST (`backend/src/modules/realtime`).

Xác thực bằng **token riêng ngắn hạn** (chốt 2026-11-30, thay cho cookie khi bắt tay; web và app dùng chung một cách):

| Method | Đường dẫn         |     | Mô tả                                                                                                                                       |
| ------ | ----------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/realtime/token` | 🔒  | `{ token, expiresAt }`: token sống 60 giây (`REALTIME_TIMING.TOKEN_TTL_SECONDS`). Client gọi ngay trước mỗi lần nối, kể cả nối lại; trả 200 |

Client nối bằng `io(url, { auth: { token } })` (web truyền `auth` dạng hàm để mỗi lần nối lại tự lấy token mới). Token là `<payload>.<chữ ký>`, ký HMAC-SHA256 bằng khóa suy từ `BETTER_AUTH_SECRET` kèm nhãn riêng (`realtime-token.ts`), payload chỉ có id người dùng và hạn. Bắt tay không có token, token sai, hết hạn, tài khoản không còn hay đang bị cấm: từ chối với cùng một lỗi `UNAUTHORIZED` (không cho biết lý do). Trưởng xóm cấm ai thì mọi kết nối của người đó bị ngắt ngay (`UsersService.ban`). Đăng xuất không ngắt kết nối đang mở (token đã dùng xong); web tự ngắt khi rời trang, lần nối sau cần phiên mới. CORS theo `CORS_ORIGINS` (`RealtimeIoAdapter`), gói tin tối đa 16 KB. Mỗi người vào phòng `user:<id>`, mở nhiều tab thì tab nào cũng nhận.

| Chiều           | Sự kiện            | Dữ liệu                                           | Khi nào                                                                                                            |
| --------------- | ------------------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| server → client | `message:new`      | `{ conversationId, message: MessageItem }`        | Có tin mới (gửi cho cả người gửi, để các tab khác của họ cập nhật)                                                 |
| server → client | `message:deleted`  | `{ conversationId, messageId }`                   | Tin bị người gửi thu hồi                                                                                           |
| server → client | `message:read`     | `{ conversationId, userId, readAt }`              | Người kia đánh dấu đã đọc (không gửi khi một trong hai người tắt "Đã xem")                                         |
| server → client | `typing`           | `{ conversationId, userId }`                      | Người kia đang gõ (client tự tắt sau 4 giây không nhận thêm)                                                       |
| client → server | `typing`           | `{ conversationId }`                              | Mình đang gõ. Server bỏ qua nếu không phải thành viên hay không gửi được tin; tối đa 1 lần / 2 giây / người / cuộc |
| server → client | `notification:new` | `{ notification: NotificationItem, unreadCount }` | Có thông báo mới, hoặc thông báo thích gộp vừa có thêm người (mục "Thông báo")                                     |

"Đang gõ" không gửi khi cuộc trò chuyện còn nằm trong Tin nhắn chờ của người nhận (chốt 2026-11-30): người lạ không làm phiền được bằng dấu đang gõ (`MessagesPolicy.canSignalTyping`).

Kiểu dữ liệu sự kiện nằm ở `api/src/types/realtime.ts`, tên sự kiện ở `REALTIME_EVENTS`. Mất kết nối rồi nối lại: client gọi `GET /conversations/:id/messages?after=<id tin cuối đã có>` cho cuộc đang mở, `GET /conversations/unread` và `GET /notifications/unread`, nên không mất tin.

### Thông báo (`modules/notifications`, giai đoạn 4c)

Làm xong 2026-11-30 (chốt cùng ngày), docs/tinh-nang.md mục 6, bảng `notification` trong `co-so-du-lieu.md`. Chỉ người nhận thấy thông báo của mình.

| Method | Đường dẫn                       |     | Mô tả                                                                                                                                      |
| ------ | ------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/notifications?before=&limit=` | 🔒  | Mới nhất trước (theo lần hoạt động cuối), 20 mỗi lần (tối đa 50). `before`: id thông báo cuối đã có. `NotificationItem[]` + `meta.hasMore` |
| GET    | `/notifications/unread`         | 🔒  | `{ count }`: số chưa đọc (số trên nút chuông)                                                                                              |
| PUT    | `/notifications/:id/read`       | 🔒  | Đánh dấu một thông báo đã đọc. Không phải của mình hay không có: bỏ qua, vẫn 200 (không lộ là có)                                          |
| PUT    | `/notifications/read`           | 🔒  | Đánh dấu tất cả đã đọc                                                                                                                     |

`NotificationItem`: `{ id, type, actor: UserSummary | null, actorCount, post: { id, slug, label } | null, comment: { id, preview } | null, reason, deletedPostLabel, readAt, createdAt }`. `actor` là `null` với thông báo của trưởng xóm (không cho biết trưởng xóm nào). `label` là tiêu đề bài, bài không tiêu đề thì là đầu nội dung (60 ký tự). `reason` là lý do ẩn (`POST_HIDDEN`, chỉ khi bài còn đang ẩn). `deletedPostLabel` là tên bài lúc bị trưởng xóm xóa (`POST_DELETED`, khi đó `post` là `null`), loại khác là `null`. Câu hiển thị: `notificationText(item)` trong `api` (web, mobile dùng chung).

Khi nào tạo (`NotificationsService`, module khác gọi sau khi ghi xong; tạo hỏng thì ghi log, thao tác chính vẫn thành công):

| `type`                               | Người nhận               | Khi nào                                                                                                                                                                                                                                                                                        |
| ------------------------------------ | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST_COMMENT`                       | Chủ bài                  | Có bình luận hay trả lời trong bài (trừ khi chủ bài đã nhận `COMMENT_REPLY` cho chính bình luận đó)                                                                                                                                                                                            |
| `COMMENT_REPLY`                      | Người viết bình luận gốc | Có trả lời bình luận của mình                                                                                                                                                                                                                                                                  |
| `POST_LIKE`                          | Chủ bài                  | Có người thích. **Gộp theo bài** (`groupKey = like:<postId>`): một dòng mỗi bài, `actorCount` là số người thích (trừ chủ bài), `actor` là người thích gần nhất; lượt thích mới đẩy dòng lên đầu và thành chưa đọc. Bỏ thích (hay chuyển sang Không thích) chỉ sửa số, không còn ai thì gỡ dòng |
| `FRIEND_REQUEST`                     | Người được mời           | Gửi lời mời mới. Hủy, từ chối, chặn, chấp nhận thì gỡ thông báo lời mời                                                                                                                                                                                                                        |
| `FRIEND_ACCEPT`                      | Người đã mời             | Người kia chấp nhận (kể cả hai bên mời cùng lúc)                                                                                                                                                                                                                                               |
| `POST_HIDDEN`, `POST_RESTORED`       | Tác giả                  | Trưởng xóm ẩn (kèm lý do) hay hiện lại bài                                                                                                                                                                                                                                                     |
| `COMMENT_HIDDEN`, `COMMENT_RESTORED` | Người viết               | Trưởng xóm ẩn hay hiện lại bình luận; ẩn lặp lại không báo nữa                                                                                                                                                                                                                                 |
| `POST_DELETED`                       | Tác giả                  | Trưởng xóm xóa bài (`DELETE /admin/posts/:id`), không kèm lý do (chốt 2026-12-01). Tạo sau khi xóa xong: không trỏ tới bài (bài đã mất), tên bài giữ ở cột `postLabel`. Web không có link, bấm chỉ đánh dấu đã đọc                                                                             |

- Không tạo cho hành động của chính mình (tự bình luận, tự thích, trưởng xóm ẩn bài của chính mình): `NotificationsPolicy`.
- Bài, bình luận, người gây ra bị xóa thì thông báo xóa theo (khóa ngoại `Cascade`). Bài đang ẩn, bình luận đang ẩn thì thông báo liên quan không hiện và không tính vào số chưa đọc, trừ chính thông báo ẩn, hiện lại.
- Thông báo cũ hơn 90 ngày bị xóa lúc 3 giờ sáng mỗi đêm (`NotificationsScheduler`, chốt 2026-11-30).

### Đăng nhập (`/api/auth/*`, Better Auth)

Không nằm dưới `/api/v1`, định dạng phản hồi là của Better Auth (lỗi: `{ code, message }`). Frontend gọi qua Better Auth client, không qua `api-client`. Các endpoint đang dùng:

| Method | Đường dẫn                  | Mô tả                                                                                |
| ------ | -------------------------- | ------------------------------------------------------------------------------------ |
| POST   | `/api/auth/sign-up/email`  | Đăng ký `{ name, email, password }` (schema `signUpSchema`), vai trò mặc định `user` |
| POST   | `/api/auth/sign-in/email`  | Đăng nhập. Sai 5 lần/phút bị chặn (429)                                              |
| POST   | `/api/auth/sign-in/social` | Google/GitHub (chỉ khi backend có khóa)                                              |
| POST   | `/api/auth/sign-out`       | Đăng xuất                                                                            |
| GET    | `/api/auth/get-session`    | Phiên hiện tại                                                                       |

Mã lỗi Better Auth → câu tiếng Việt: `authErrorMessage()` trong `api/src/constants/auth-messages.ts`. Origin được tin (chống CSRF): các origin trong `CORS_ORIGINS`, `xomnho://` (app), `exp://**` khi không phải production.

### Hệ thống

| Method | Đường dẫn |     | Mô tả                                |
| ------ | --------- | --- | ------------------------------------ |
| GET    | `/health` | 🌐  | Kiểm tra backend và kết nối database |

## Dành cho admin (`/api/v1/admin`, tất cả 🛡️)

Mỗi module có file `*.admin.controller.ts` riêng, dùng chung service với controller công khai. Khách nhận 401, người không phải `admin` nhận 403 ở mọi route dưới đây. Client: `api.admin.dashboard`, `api.admin.posts`, `api.admin.comments`, `api.admin.users`, `api.admin.categories`, `api.admin.tags` (`api/src/api-client/admin/`).

Đã làm (2026-11-13): bài viết, bình luận, thành viên, trừ các dòng ghi "Chưa làm". Tổng quan, danh mục, tag: 2026-11-15. Danh sách mặc định 20 dòng mỗi trang, tối đa 100 (`?pageSize=`).

### Tổng quan (`modules/dashboard`)

| Method | Đường dẫn          | Mô tả                                                                                   |
| ------ | ------------------ | --------------------------------------------------------------------------------------- |
| GET    | `/admin/dashboard` | Số đang ẩn (bài, bình luận), bài/bình luận/thành viên mới trong 7 ngày, biểu đồ 30 ngày |

Kiểu trả về `AdminDashboard` (`api/src/types/admin.ts`):

- `daily`: đúng 30 ngày, cũ trước, ngày cuối là hôm nay. Mỗi ngày `{ date: "YYYY-MM-DD", posts, comments, members }`, số **tạo** trong ngày (bài mọi trạng thái, bình luận kể cả đã ẩn). Ngày tính theo **giờ Việt Nam** (UTC+7); ngày không có gì vẫn có mặt với số 0.
- `recent`: `{ posts, comments, members }`, mỗi mục `{ current, previous }` là tổng 7 ngày cuối của `daily` và 7 ngày liền trước. Cộng từ chính `daily` nên số trên thẻ khớp với cột biểu đồ.
- `hidden`: `{ posts, comments }` đang ẩn mọi lúc (bài `ARCHIVED`, bình luận `HIDDEN`).
- `generatedAt`: ISO 8601, lúc tính số liệu.

Màn Tổng quan lấy thêm "Bài mới chưa xem" bằng `GET /admin/posts?since=&sort=newest&pageSize=5` và "Thành viên mới" bằng `GET /admin/users?pageSize=5`, không cần endpoint riêng.

### Bài viết

| Method | Đường dẫn                                               | Mô tả                                                                                                                                                                                                                                                                                                           |
| ------ | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/admin/posts?status=&category=&author=&q=&page=&sort=` | Mọi bài, mọi trạng thái, sắp theo lúc tạo (`sort=newest` mặc định, `oldest`). `q` có dấu hay không đều được (so với `searchText`)                                                                                                                                                                               |
| GET    | `/admin/posts?since=&sort=oldest`                       | Màn Bài mới: bài tạo sau mốc `since` (ISO 8601 có múi giờ), cũ nhất trước; `meta.total` là số bài chưa xem                                                                                                                                                                                                      |
| GET    | `/admin/posts?range=&sort=&order=&pageSize=`            | Bảng xếp hạng màn Bài viết: `range=7d\|30d\|all` (bài **tạo** trong khoảng; bỏ trống là không lọc), `sort=likes\|dislikes\|comments\|views`, `order=desc` (mặc định, cao xuống thấp) hoặc `asc`, `pageSize=20\|30`. Trùng số thì bài mới hơn trước. `comments` đếm cả bình luận đã ẩn                           |
| GET    | `/admin/posts/stats?range=`                             | Thẻ số liệu màn Bài viết (`range` mặc định `30d`): `AdminPostStats` `{ range, from, to, total, previousTotal, byStatus }`. `total`: số bài tạo trong khoảng, mọi trạng thái; `previousTotal`: khoảng liền trước cùng độ dài (`null` với `all`); `byStatus`: số bài mọi lúc theo trạng thái, cho số trên các tab |
| GET    | `/admin/posts/:id`                                      | Chưa làm. Chi tiết, kể cả bài nháp (tạm dùng `GET /posts/:slug`: trưởng xóm mở được bài ẩn)                                                                                                                                                                                                                     |
| POST   | `/admin/posts/:id/archive`                              | Ẩn bài: `PUBLISHED` → `ARCHIVED`. Body: `{ reason }` (bắt buộc, tối đa 500 ký tự), lưu vào `rejectReason`, ghi `reviewerId`. Bài không đang hiện: 409                                                                                                                                                           |
| POST   | `/admin/posts/:id/restore`                              | Hiện lại: `ARCHIVED` → `PUBLISHED`, xóa `rejectReason`. Bài không đang ẩn: 409                                                                                                                                                                                                                                  |
| POST   | `/admin/posts/:id/approve`                              | Chưa làm (ADR 0008): chỉ khi bật lại duyệt bài. Duyệt `PENDING` → `PUBLISHED`                                                                                                                                                                                                                                   |
| POST   | `/admin/posts/:id/reject`                               | Chưa làm (ADR 0008): như trên. Từ chối, body `{ reason }`                                                                                                                                                                                                                                                       |
| PATCH  | `/admin/posts/:id`                                      | Không làm (chốt 2026-12-01): trưởng xóm không sửa bài của hàng xóm, chỉ ẩn hoặc xóa                                                                                                                                                                                                                             |
| DELETE | `/admin/posts/:id`                                      | Xóa hẳn bài bất kỳ, cả bình luận, ảnh, video (xóa cả file trên đĩa). Trả 204. Bài của người khác thì tác giả nhận `POST_DELETED` (không lý do)                                                                                                                                                                  |

`GET` trả `AdminPostListItem[]`; `archive`, `restore` trả `AdminPostListItem`: `id, title, slug, excerpt, status, rejectReason, createdAt, publishedAt, viewCount, commentCount (cả bình luận đã ẩn), likeCount, dislikeCount, mediaCount, author (UserSummary), category`. Không có `content`.

### Bình luận

| Method | Đường dẫn                                        | Mô tả                                                                              |
| ------ | ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| GET    | `/admin/comments?status=&post=&author=&q=&page=` | Mọi bình luận (cả đã ẩn), mới nhất trước. `post` là id bài, `q` tìm trong nội dung |
| POST   | `/admin/comments/:id/hide`                       | Ẩn. Gọi lặp lại không lỗi                                                          |
| POST   | `/admin/comments/:id/show`                       | Hiện lại. Gọi lặp lại không lỗi                                                    |
| DELETE | `/admin/comments/:id`                            | Xóa hẳn, trả lời bên dưới bị xóa theo. Trả 204                                     |

`AdminCommentListItem`: `id, content, status, parentId, createdAt, editedAt, author (UserSummary), post { id, title, slug, excerpt }`.

### Danh mục, tag

| Method | Đường dẫn                    | Mô tả                                                                                                                                                                                                                                                                                           |
| ------ | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/admin/categories`          | Mọi danh mục theo thứ tự menu Chủ đề, `AdminCategory`: như `Category` thêm `totalPostCount` (mọi bài, mọi trạng thái; `postCount` vẫn chỉ đếm bài đã đăng)                                                                                                                                      |
| POST   | `/admin/categories`          | Thêm vào cuối menu. Body `categoryInputSchema`: `name`, `description` (rỗng thành `null`), `color`, `icon` (khóa trong `CATEGORY_COLORS`, `CATEGORY_ICONS`; `icon` được `null`). Đường dẫn sinh từ tên, trùng thì thêm `-2`. Tên trùng (kể cả khác dấu, khác hoa thường): 409 kèm `fields.name` |
| PATCH  | `/admin/categories/:id`      | Sửa, gửi đủ các trường như khi thêm. **Đường dẫn giữ nguyên khi đổi tên** (link cũ không gãy). Tên trùng: 409                                                                                                                                                                                   |
| PUT    | `/admin/categories/order`    | Sắp xếp lại. Body: `{ ids: string[] }`, đủ mọi danh mục, không trùng; thiếu hay thừa: 409. Trả danh sách mới                                                                                                                                                                                    |
| DELETE | `/admin/categories/:id`      | Xóa, chỉ khi không còn bài nào (kể cả bài đang ẩn); còn bài: 409. Trả 204                                                                                                                                                                                                                       |
| GET    | `/admin/tags?q=&sort=&page=` | `AdminTag` (`id, name, slug, postCount, createdAt`). `q` có dấu hay không đều được; `sort=posts` (mặc định, nhiều bài trước) hoặc `name`                                                                                                                                                        |
| POST   | `/admin/tags/:id/merge`      | Gộp vào tag khác. Body: `{ targetId }`. Bài của tag nguồn chuyển sang tag đích (bài có cả hai không bị lặp), tag nguồn bị xóa, `searchText` tính lại. Trả tag đích. Gộp vào chính nó: 400                                                                                                       |
| DELETE | `/admin/tags/:id`            | Xóa, gỡ khỏi mọi bài (bài vẫn còn), `searchText` tính lại. Trả 204                                                                                                                                                                                                                              |

### Thành viên

| Method | Đường dẫn                             | Mô tả                                                                                                                                                                                                                                                |
| ------ | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/admin/users?role=&banned=&q=&page=` | Danh sách, mới tham gia trước, tìm theo tên/email. `banned=true` chỉ người đang bị cấm (cấm hết hạn không tính)                                                                                                                                      |
| GET    | `/admin/users/stats`                  | `AdminUserStats` `{ total, newLast7Days, byRole: { user, author, admin }, banned }`: số trên các tab và dòng tóm tắt màn Thành viên. `banned` chỉ người đang bị cấm                                                                                  |
| GET    | `/admin/users/:id`                    | `AdminUserDetail`: như dòng danh sách + `hiddenPostCount`, `hiddenCommentCount` (số **đang** ẩn; bài đã hiện lại không tính, chưa có lịch sử kiểm duyệt). Khung tác giả ở màn Bài mới                                                                |
| PATCH  | `/admin/users/:id/role`               | Body: `{ role }`. Có hiệu lực ngay ở request sau. Tự đổi vai trò của mình: 403                                                                                                                                                                       |
| POST   | `/admin/users/:id/ban`                | Body: `{ reason, expiresAt? }` (`expiresAt` ISO 8601, sau hiện tại; bỏ trống hoặc `null` là vĩnh viễn). Xóa mọi phiên của người đó: bị đăng xuất ngay, đăng nhập lại nhận 403. Tự cấm mình hoặc cấm trưởng xóm khác: 403 (hạ vai trò người đó trước) |
| POST   | `/admin/users/:id/unban`              | Bỏ cấm. Không bị cấm thì giữ nguyên                                                                                                                                                                                                                  |

`AdminUserListItem`: `UserSummary` + `email, role, banned, banReason, banExpires, createdAt, postCount, commentCount`. Đây là route duy nhất trả `email` của người khác (docs/phan-quyen.md). `banned` theo cùng quy tắc AuthGuard: cấm đã hết hạn thì `false`, không trả lý do, hạn cũ.

Đổi vai trò, cấm ghi thẳng các cột của plugin admin Better Auth (`role`, `banned`, `banReason`, `banExpires`) và xóa bảng `session` trong một transaction, như `banUser` của plugin, chứ không gọi `auth.api.*` (cần header phiên của admin, service không đọc request). Better Auth không bật cookie cache nên thay đổi có hiệu lực ngay. Mọi endpoint `/api/auth/admin/*` của plugin **đã tắt** (`disabledPaths`, `DISABLED_ADMIN_PATHS` trong `create-auth.ts`, trả 404): chúng bỏ qua quy tắc ở trên (tự hạ vai trò, cấm không lý do) và có cả xóa thành viên, đặt lại mật khẩu, đóng vai người khác. Plugin vẫn bật cho các cột và hook chặn người bị cấm đăng nhập. Test e2e so danh sách tắt với các endpoint của plugin, nên nâng bản Better Auth mà plugin thêm route mới thì test báo.

## Giới hạn tần suất

- Đăng nhập/đăng ký: giới hạn sẵn của Better Auth.
- Tạo bài: tối đa 10 bài / 10 phút mỗi người (`posts.service.ts`).
- Tải file: tối đa 30 file / 10 phút mỗi người (`files.service.ts`). File cho tin nhắn (`?purpose=message`) đếm riêng: 60 file / 10 phút (chốt 2026-11-28).
- Bình luận: tối đa 1 bình luận / 10 giây / người (`comments.service.ts`). Bình luận bị từ chối vì dữ liệu sai không tính.
- Thích, bỏ thích: tối đa 60 lần / phút / người, chung một bộ đếm (`posts.service.ts`). Ghi lặp không làm sai số; giới hạn để chặn script bấm liên tục.
- Lời mời kết bạn: tối đa 20 lời mời mới / 10 phút / người (`friends.service.ts`). Chấp nhận, gỡ, chặn không tính.
- Tin nhắn (giai đoạn 4c): tối đa 20 tin / 30 giây / người (`messages.service.ts`); sự kiện `typing` tối đa 1 lần / 2 giây / người / cuộc trò chuyện, quá thì bỏ qua không báo lỗi.
- Lượt xem (`POST /posts/:id/view`): hiện chưa giới hạn, ai gọi lặp cũng tăng được. Khi làm `infrastructure/rate-limit` (giai đoạn 4), giới hạn theo IP + bài (ví dụ 1 lần / 30 phút).

Bộ đếm lưu trong bộ nhớ (`infrastructure/rate-limit/rate-limiter.ts`, cửa sổ trượt theo khóa); khi chạy nhiều instance thì chuyển sang MySQL hoặc Redis.
