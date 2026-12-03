# Lộ trình

Làm theo thứ tự. Mỗi giai đoạn kết thúc bằng một thứ chạy được. Đánh `[x]` khi xong.

Gõ `/tiep-theo` trong Claude Code để được gợi ý việc kế tiếp.

## Giai đoạn 0: Khung project

- [x] Tài liệu thiết kế, `CLAUDE.md`, cấu hình `.claude/`
- [x] Cây thư mục `backend/`, `frontend/`, `frontend/ui/`, `api/`
- [x] `database/docker-compose.yml` cho MySQL + Adminer
- [x] `pnpm db:up` chạy được, vào được Adminer
- [x] `api`: package.json, tsconfig, `src/index.ts`
- [x] `ui`: package.json, `tokens/`, `styles/theme.css`, shadcn init, vài component đầu tiên
- [x] `backend`: `nest new`, cổng 4000, endpoint `GET /api/v1/health`
- [x] `frontend/web`: `create-next-app`, import theme từ `ui`
- [x] `frontend/admin`: Vite React TS, Tailwind, React Router, import theme từ `ui`
- [x] `frontend/mobile-app`: `create-expo-app`, `src/theme` đọc token từ `ui`
- [x] Mỗi package có script `dev`, `build`, `lint`, `typecheck`, `test` để `turbo` chạy được (`ui` không có `dev`/`build` vì xuất thẳng TS; mobile không có `build`, build app bằng EAS ở giai đoạn 7)
- [x] `pnpm dev` chạy được cả 4, mỗi frontend gọi được `/api/v1/health`
- [x] GitHub Actions: lint + typecheck + test mỗi lần push
- [x] Kiểm tra app trên điện thoại thật bằng Expo Go (iPhone hiện "Đã kết nối backend")
- [x] Commit đầu tiên lên GitHub

**Xong khi:** clone repo về máy khác, làm theo README là thấy cả 4 phần chạy và nói chuyện được với backend.

## Giai đoạn 1: Nền móng backend

- [x] `config/`: đọc và kiểm tra biến môi trường bằng Zod
- [x] `common/`: `ZodValidationPipe`, `AppException` + filter, response interceptor, `@Public`, `@CurrentUser`, `@Roles`
- [x] `infrastructure/database`: Prisma kết nối MySQL Docker
- [x] Schema Prisma theo `co-so-du-lieu.md`, migration đầu tiên
- [x] `api`: `slugify`, `removeVietnameseTones`, `Result`, hằng số vai trò/trạng thái/mã lỗi, có test
- [x] Seed dữ liệu mẫu
- [x] `api/api-client`: `createClient`, `ApiError`

**Xong khi:** mở Adminer thấy đủ bảng và dữ liệu mẫu; `GET /api/v1/categories` trả đúng định dạng.

## Giai đoạn 2: Đăng nhập

- [x] Better Auth trong backend (`infrastructure/auth`), sinh bảng auth, migration
- [x] `AuthGuard` toàn cục, `RolesGuard`, plugin admin (vai trò `user`, `author`, `admin`)
- [x] CORS + `trustedOrigins` cho web và admin
- [x] `modules/auth`: `GET /me`, `PATCH /me`
- [x] Web: đăng ký, đăng nhập email, chuyển tiếp cookie trong Server Components
- [x] Admin: trang đăng nhập, chặn người không phải admin
- [x] Mobile: plugin Expo, đăng nhập email, nhớ phiên
- [x] Google + GitHub trên web (đã thử với khóa thật)

**Xong khi:** cùng một tài khoản đăng nhập được ở cả 3 frontend; tài khoản thường không vào được admin.

## Giai đoạn 3: Đọc bài

- [x] Backend: `posts` (danh sách, chi tiết), `categories`, `tags`, `users` (hồ sơ), `search`
- [x] Test service + policy cho từng vai trò
- [x] Web: trang chủ có phân trang, chi tiết bài (Markdown an toàn), danh mục, tag, hồ sơ, tìm kiếm (ô tìm ở header, trang `/tim-kiem`)
- [x] Web: metadata, Open Graph (không làm sitemap: khách không đọc được bài, ADR 0007)
- [x] Chỉ thành viên đọc được: backend bỏ `@Public()` ở route đọc, web có `proxy.ts` và trang chào mừng cho khách (ADR 0007)
- [x] Web: giao diện kính trên ảnh nền, header viên thuốc, chuyển động (MASTER 2.4, 5)
- [x] Web: menu người dùng (Hồ sơ, Cài đặt, Hiển thị và trợ năng, Đăng xuất)

## Giai đoạn 4: Viết bài + bình luận

- [x] Backend: tạo bài kèm ảnh/video, đăng thẳng (ADR 0008), giới hạn tần suất trong bộ nhớ (`infrastructure/rate-limit`)
- [x] Web: tấm tạo bài ở trang chủ, hộp soạn tải ảnh/video, lưới ảnh trên thẻ bài, ảnh/video ở trang bài
- [x] Backend: `comments` (bình luận, trả lời một cấp, sửa, xóa của mình, giới hạn 1 bình luận / 10 giây), cột `comment.editedAt`
- [x] Backend: sửa/xóa bài (xóa cả file trên đĩa), chặn gắn ảnh đại diện vào bài
- [x] Web: sửa, xóa bài của mình (menu trên thẻ bài và trang bài, hộp soạn ở chế độ sửa)
- [x] Dọn file tải lên mà không gắn bài quá 1 ngày (bỏ qua ảnh đại diện: `purpose = AVATAR`)
- [x] Backend: `PostLike` (thích / bỏ thích, `PUT`/`DELETE /posts/:id/like`), feed trả số thích, `likedByMe` và 2 bình luận gốc đang hiện mới nhất
- [x] Web: bình luận + trả lời ở trang bài (gửi, trả lời có "@tên", sửa, xóa có hỏi lại, "đã sửa", bình luận ẩn hiện mờ cho admin)
- [x] Web: thẻ bài có người đăng, thời gian cụ thể, Thích, Chia sẻ, 2 bình luận mới nhất; trang bài có Thích, Chia sẻ
- [x] Không thích ([ADR 0009](quyet-dinh/0009-nut-khong-thich-cong-khai.md)): bảng `PostDislike`, `PUT`/`DELETE /posts/:id/dislike`, loại trừ với Thích, số công khai; nút ghép cặp với Thích trên thẻ bài và trang bài (web, 2026-11-13; app 2026-12-01 ở đợt Trang chủ)
- [x] Test Playwright: đăng ký → viết bài → bình luận (`frontend/web/e2e/`, chạy riêng ở cổng 3100/4100 trên database test; chưa có trong CI)

## Giai đoạn 4b: Hồ sơ, cài đặt, kết bạn

- [x] `infrastructure/storage` + module `files`: tải ảnh, video, kiểm tra chữ ký nhị phân, giới hạn 5 MB / 25 MB ([ADR 0005](quyet-dinh/0005-luu-file-tren-o-dia-backend.md)); làm sớm ở giai đoạn 4 cho bài viết
- [x] Ảnh đại diện: `PUT /me/avatar`, `media.purpose`, `user.avatarId`, lưu ở `media/avatars`, đổi hay xóa thì xóa file cũ; phần Ảnh đại diện ở `/cai-dat` (web). Mobile chưa
- [x] Migration: `user.coverId` (ảnh bìa là `Media` purpose `COVER`, như ảnh đại diện, thay cho cột chữ `coverImage`), `user.location`, bảng `Friendship` (mỗi cặp một dòng), `UserBlock`; seed bạn bè, lời mời, chặn; thiết kế ghi ở `co-so-du-lieu.md`, `api.md` mục "Bạn bè, chặn", `phan-quyen.md` (2026-11-15)
- [x] Backend: `modules/friends` (mời, chấp nhận, từ chối, hủy, chặn, bỏ chặn, danh sách bạn, lời mời, người đã chặn), hồ sơ trả số bạn bè và quan hệ với người xem, `PUT`/`DELETE /me/cover`, `location` trong `PATCH /me`, `GET /me/posts`; `api` có schema, kiểu, client; test policy, service, e2e (2026-11-15)
- [x] Web: trang hồ sơ có ảnh bìa, ảnh đại diện, nơi ở, số bạn bè, bài viết, ô viết bài; nút Kết bạn, Hủy lời mời, Chấp nhận / Từ chối, Bạn bè (Hủy kết bạn), Chặn, Bỏ chặn; `/cai-dat` thêm ảnh bìa, nơi ở (2026-11-27). Nút Nhắn tin để giai đoạn 4c
- [x] Web: bài của tôi trên hồ sơ của mình (`GET /me/posts`, mọi trạng thái, tab Tất cả / Đang ẩn, thẻ bài có trạng thái kèm lý do, bài chưa đăng không có hàng nút Thích, Chia sẻ) (2026-11-28)
- [x] Web: trang `/ban-be` (tab Bạn bè, Lời mời, Đã gửi có số, phân trang), mục Bạn bè trong menu tài khoản, phần Đã chặn có Bỏ chặn ở `/cai-dat` (2026-11-27)
- [x] Web: đổi mật khẩu ở `/cai-dat` (Better Auth `change-password`, mặc định đăng xuất thiết bị khác; `GET /me` thêm `hasPassword` để ẩn form với tài khoản chỉ dùng Google/GitHub) (2026-11-27)
- [x] Test phân quyền cho từng vai trò, người bị cấm: `profile-friends-access.e2e-spec.ts` (khách 401, bị cấm 403 ở mọi route 4b, ba vai trò như nhau), đổi mật khẩu trong `auth.e2e-spec.ts` (2026-11-27)

**Xong khi:** hai tài khoản kết bạn được với nhau, đổi được ảnh đại diện và ảnh bìa.

## Giai đoạn 4c: Tin nhắn riêng

- [x] Thiết kế: bảng, quy tắc hộp chính / Tin nhắn chờ, REST, sự kiện Socket.IO, quyền (`co-so-du-lieu.md`, `api.md`, `phan-quyen.md`, 2026-11-28). File đính kèm dùng lại `Media` (`purpose = MESSAGE`), không tạo `MessageAttachment`; mặc định ai cũng nhắn thẳng (`messagePolicy = EVERYONE`)
- [x] Migration `add_conversations_messages` và `add_message_recall_read_receipts` (`message.deletedAt` cho thu hồi tin, `user.readReceipts` cho tắt "Đã xem"): `Conversation`, `ConversationMember`, `Message`, `media.messageId` (purpose `MESSAGE`, lưu ở `media/messages`), `user.messagePolicy`; seed 3 cuộc trò chuyện (có tin chưa đọc, có Tin nhắn chờ); `orderUserPair` chuyển sang `common/utils` (2026-11-28)
- [x] Backend: `modules/messages` (REST, 10 route), hộp Tin nhắn chờ, thu hồi tin, tắt Đã xem, file tin nhắn ở `media/messages` (quyền chỉ hai người, bộ đếm riêng 60 file / 10 phút, dọn file bỏ dở); `api`: schema, kiểu, client `conversations`; test policy, service, e2e (2026-11-28)
- [x] Backend: gateway Socket.IO ([ADR 0006](quyet-dinh/0006-chat-thoi-gian-thuc-bang-socket-io.md)): `message:new`, `message:read`, `message:deleted`, `typing`; xác thực bằng token riêng `POST /realtime/token` (chốt 2026-11-30), ngắt khi bị cấm, "đang gõ" không gửi vào Tin nhắn chờ; e2e hai client `realtime.e2e-spec.ts` (2026-11-30)
- [x] Web: trang `/tin-nhan` và `/tin-nhan/[id]` (hai cột từ 1024px), gửi ảnh và video (5 MB / 25 MB, kiểm tra ở trình duyệt), Đã xem, đang gõ, thu hồi, Chấp nhận / Từ chối Tin nhắn chờ, tải bù khi nối lại; nút Nhắn tin trên hồ sơ; mục Tin nhắn ở `/cai-dat`; số chưa đọc trên tiêu đề tab (2026-11-30)
- [x] Test: người ngoài cuộc trò chuyện không đọc được tin, không mở được file (`messages.e2e-spec.ts`, 2026-11-28); hai trình duyệt nhắn cho nhau (Playwright `messages.e2e.ts`, 2026-11-30)
- [x] Web: nút Tin nhắn, Thông báo ở header (giao diện, chưa có dữ liệu)
- [x] Backend: `modules/notifications` (bảng `Notification`, migration `add_notifications`; tạo khi bình luận, trả lời, thích gộp theo bài, kết bạn, bài và bình luận bị ẩn hay hiện lại), đẩy `notification:new` qua Socket.IO, dọn thông báo cũ hơn 90 ngày mỗi đêm; seed có thông báo; test policy, service, e2e (2026-11-30)
- [x] Web: bảng Thông báo (cuộn tải thêm, Đánh dấu tất cả đã đọc), bảng Tin nhắn có dữ liệu thật, số chưa đọc cập nhật ngay (2026-11-30)

**Xong khi:** hai tài khoản trên hai trình duyệt nhắn cho nhau, tin hiện ngay, gửi được ảnh và video.

## Giai đoạn 5: Trang quản trị

Thiết kế: [pages/admin.md](design-system/xom-nho/pages/admin.md), mục "Kính mờ" (admin dùng kính như web), "Thẻ số liệu" (biểu đồ cột có chuyển động) và "Bản thiết kế tham khảo" (bản demo trên canvas, quyết định rút ra), "Bài mới", "Ẩn bài".

- [x] Chốt đề xuất thiết kế admin: màn Bài mới thay hàng chờ duyệt, ẩn bài bắt buộc lý do, bảng dày hơn MASTER (2026-11-13)
- [x] Backend kiểm duyệt tối thiểu: `posts.admin.controller.ts` (danh sách có `since`, ẩn kèm lý do, hiện lại, xóa), `comments.admin.controller.ts` (danh sách, ẩn, hiện, xóa), `users.admin.controller.ts` (danh sách có email, đổi vai trò, cấm, bỏ cấm), `api.admin.*` trong api-client, test policy, service, e2e (2026-11-13)
- [x] Backend thống kê màn Bài viết: `GET /admin/posts/stats`, bảng xếp hạng `range`, `sort=likes|dislikes|comments|views`, `order` (2026-11-13)
- [x] Web: hiện lý do ẩn cho tác giả trên trang bài (`archivedNote`, hộp `destructive` nhạt, 2026-11-14)
- [x] Backend: `GET /admin/users/:id` (số bài, bình luận đang ẩn), `GET /admin/users/stats`; tắt route `/api/auth/admin/*` của Better Auth (2026-11-14)
- [x] Backend: `modules/dashboard` (`GET /admin/dashboard`: 30 ngày theo giờ Việt Nam, so 7 ngày, số đang ẩn; test service, e2e) (2026-11-15)
- [x] Backend: danh mục (`GET`/`POST`/`PATCH`/`DELETE /admin/categories`, `PUT /admin/categories/order`), tag (`GET /admin/tags`, gộp, xóa, tính lại `searchText`); test service, e2e (2026-11-15)
- [x] Báo cho tác giả khi trưởng xóm xóa bài của họ: thông báo `POST_DELETED`, không kèm lý do, giữ tên bài ở `notification.postLabel` (migration `add_notification_post_deleted`); trưởng xóm tự xóa bài mình thì không báo; test service, e2e (2026-12-01)
- Không làm `PATCH /admin/posts/:id`: trưởng xóm không sửa bài của hàng xóm, bài không hợp với xóm thì ẩn (kèm lý do) hoặc xóa (chốt 2026-12-01)
- [x] Admin: layout (sidebar 240/64px, ngăn kéo dưới 1024px, topbar, kính mờ trên ảnh nền), `DataTable` dùng chung (TanStack Table 9), hộp xác nhận, badge trạng thái/vai trò, toast; trang đăng nhập kính (Đợt 1, 2026-11-14)
- [x] Tổng quan số liệu: 4 thẻ số liệu đếm lên kèm cột nhỏ 7 ngày, thẻ "Đang ẩn" có thanh chia bài/bình luận, biểu đồ cột 30 ngày (đổi số liệu, rê chuột hiện số, "Xem bảng số liệu", lựa chọn nằm trên URL), Bài mới chưa xem, Thành viên mới, nút Làm mới (Đợt 5, 2026-11-15)
- [x] Bài mới (xem lần lượt, ẩn bài kèm lý do), thay hàng chờ duyệt: danh sách 360px + xem bài, phím J/K/H/O, "Đã xem", mốc lưu theo máy chỉ dời khi "Đánh dấu đã xem hết", số chưa xem trên sidebar, khung tác giả (Đợt 3, 2026-11-14)
- [x] Màn Bài viết: thống kê theo khoảng, bảng xếp hạng 20/30 bài theo cột, bảng mọi bài (tab trạng thái có số, tìm, lọc danh mục, chọn nhiều để ẩn/hiện/xóa, ẩn bài kèm lý do chọn nhanh, toast có Hoàn tác) (Đợt 2, 2026-11-14)
- [x] Màn Bình luận: tab Tất cả / Đang hiện / Đã ẩn, tìm trong nội dung, chọn nhiều để ẩn/hiện/xóa, mở bài gốc, ẩn có Hoàn tác (Đợt 4, 2026-11-14)
- [x] Danh mục: danh sách kéo thả (`@dnd-kit`, có bàn phím và thông báo cho trình đọc màn hình), khung sửa có màu, biểu tượng, xem trước ba chỗ hiện trên web, ngăn kéo dưới 1024px; Thẻ: tìm, xếp theo số bài hoặc tên, gộp vào thẻ khác (chọn thẻ đích), xóa (Đợt 6, 2026-11-15)
- [x] Thành viên: tab vai trò và "Đang bị cấm" có số, tìm theo tên/email, đổi vai trò (hỏi lại khi dính tới trưởng xóm), cấm 1/7/30 ngày hoặc vĩnh viễn kèm lý do, bỏ cấm, toast có Hoàn tác; dòng của mình bị khóa (Đợt 4, 2026-11-14)

## Giai đoạn 6: Mobile app

Thiết kế: [pages/mobile.md](design-system/xom-nho/pages/mobile.md), mục "Điều hướng" (thanh tab nổi, co khi cuộn) và "Bản thiết kế tham khảo" (bản demo trên canvas, quyết định rút ra).

Thư viện đã duyệt (2026-12-01): `expo-image-picker`, `expo-video`, `lucide-react-native` + `react-native-svg`, `expo-blur`. Phạm vi: phần cốt lõi ở đây, tin nhắn, thông báo, bạn bè, cài đặt ở giai đoạn 6b (chốt 2026-12-01).

- [x] Nền cho app (2026-12-01): khách chỉ thấy màn chào mừng (`Stack.Protected` trong `app/_layout.tsx`, màn `chao-mung` tạm, giao diện kính làm ở đợt Khung); `useMediaSource` gắn cookie phiên vào ảnh, video của backend (không gắn cho ảnh Google, GitHub); `files.upload`, `me.uploadAvatar`, `me.uploadCover` nhận file `{ uri, name, type }` của React Native; logic Thích / Không thích và "chỉ gửi trường đã đổi" chuyển sang `api` (`post-like-state`, `post-changes`) để web và app dùng chung; `flattenUniqueById` bỏ bài trùng khi cuộn vô hạn; `notificationText` có câu chung cho loại thông báo lạ
- [x] Khung (2026-12-01): 4 tab Trang chủ, Tìm kiếm, Viết, Cá nhân với thanh tab nổi kính mờ (viên trượt, nảy, co khi cuộn), header chỉ viên logo, ảnh nền biển, font Be Vietnam Pro, màn chào mừng và đăng nhập, đăng ký trên kính; tôn trọng Giảm chuyển động, Giảm độ trong suốt. Ba tab đầu đang là khung trống, tab Cá nhân có Đăng xuất (`pages/mobile.md`)
- [x] Trang chủ (2026-12-01): ô tạo bài một hàng (mở tab Viết), tab Mới / Nhiều người đọc có viên trượt, cuộn vô hạn 10 bài một lần (bỏ bài trùng), kéo để làm mới, khung chờ, khung lỗi có Thử lại, trang trống; thẻ bài có tác giả ở đầu, lưới ảnh, video là ô tối có nút phát; Thích, Không thích cập nhật ngay, gửi đúng thứ tự bấm; Chia sẻ link web; bấm thẻ mở màn chi tiết tạm
- [x] Chi tiết bài (2026-12-01): deep link `xomnho://bai-viet/<slug>`, thân bài Markdown an toàn (`marked` + tự vẽ) hay chữ thường bằng Lora, ảnh xếp dọc và lớp xem ảnh to (vuốt, chụm, chạm hai lần), video `expo-video`, bình luận, trả lời có "@tên", sửa, xóa bình luận của mình, bình luận ẩn hiện mờ cho admin, ô bình luận dính đáy, Xóa bài của mình qua nút "…" (Sửa bài ở đợt Viết bài), đếm lượt xem mỗi phiên
- [x] Viết bài (2026-12-02): tab Viết có form trong tấm kính (tác giả, tiêu đề, nội dung, lưới ảnh/video, chip danh mục có biểu tượng), nút Ảnh/Video mở bảng "Chọn từ thư viện" / "Chụp ảnh" (`expo-image-picker`, không nén; iOS đổi HEIC sang JPG, MOV sang MP4), tải lên ngay, ô đang tải có vòng xoay, ô lỗi có câu lỗi; chuyển tab giữ bài, "Bỏ bài" hỏi lại; đăng xong về Trang chủ tab Mới, cuộn đầu, báo "Bài của bạn đã lên xóm."; màn `sua-bai/[slug]` mở từ nút "…" ở chi tiết bài, chỉ gửi trường đã đổi, quay lại khi chưa lưu thì hỏi. `checkMediaFile` chuyển sang `api`, nét vẽ biểu tượng danh mục sang `@xom-nho/ui/tokens` (`categoryGlyphs`) để app vẽ cùng hình với web
- [x] Tab Tìm kiếm (2026-12-02): ô tìm thay viên logo trong header (co theo cuộn), mở tab khi ô trống thì bật bàn phím, gõ tới đâu tìm tới đó, nút Tìm trên bàn phím tìm ngay; tấm "Tìm kiếm / “từ khóa” / N bài", thanh lọc danh mục cuộn ngang, kết quả bằng thẻ bài như Trang chủ, cuộn vô hạn 10 bài một lần, kéo để làm mới, kết quả cũ mờ đi khi đang tìm từ khóa mới; đủ trạng thái chưa gõ, đang tải, lỗi, "Tìm không ra". Chân danh sách "Đang tải thêm…" tách thành `LoadMoreFooter` dùng chung
- [x] Hồ sơ (2026-12-02): tab Cá nhân là hồ sơ của mình: ảnh bìa (chưa có thì nền `accent`, tối giảm sáng 25%), ảnh đại diện 96, tên, vai trò, giới thiệu, nơi ở, ngày tham gia, số bài, số bạn bè; nút "…" trên ảnh bìa mở bảng Đăng xuất (hỏi lại); ô tạo bài một hàng; tab Tất cả / Đang ẩn (viên trượt), bài của tôi bằng thẻ bài như Trang chủ, bài chưa đăng hay đang ẩn có hộp trạng thái kèm lý do, không có hàng Thích. Màn `u/[username]` (mở từ avatar, tên ở chi tiết bài và bình luận; hồ sơ của mình thì về tab Cá nhân). Đăng, sửa, xóa bài làm mới mọi danh sách (`invalidatePostLists`). `postStatusNote`, `isModeratedPost` chuyển sang `api` cho web và app; thanh viên trượt tách thành `SegmentedTabs`

## Giai đoạn 6b: Mobile app, phần còn lại

- [ ] Tin nhắn riêng (Socket.IO, token `POST /realtime/token`), Tin nhắn chờ, gửi ảnh và video
- [ ] Thông báo: danh sách, số chưa đọc cập nhật ngay
- [x] Bạn bè (2026-12-03): hồ sơ người khác có hàng nút Kết bạn, Hủy lời mời, Chấp nhận / Từ chối, Bạn bè (bảng chọn Hủy kết bạn, hỏi lại), Bỏ chặn; nút "…" trên ảnh bìa có Chặn (hỏi lại); màn `ban-be` mở từ nút "…" ở tab Cá nhân, ba tab Bạn bè / Lời mời / Đã gửi kèm số, cuộn vô hạn, dòng vừa bấm giữ chỗ và hiện kết quả. `relationshipView`, `canBlock` chuyển từ web sang `api` (kèm `FRIEND_ACTION_DONE`) cho web và app dùng chung. Nút Nhắn tin ở đợt Tin nhắn, danh sách Đã chặn ở đợt Cài đặt
- [ ] Cài đặt: tên, giới thiệu, nơi ở, ảnh đại diện, ảnh bìa, đổi mật khẩu, mục Tin nhắn

## Giai đoạn 7: Hoàn thiện

- [ ] Rà soát bảo mật (agent `kiem-tra-bao-mat`), có WebSocket và tải file
- [ ] Deploy: ổ đĩa lưu lâu dài cho `media/` và sao lưu; nhiều bản backend thì chuyển file lên cloud và thêm adapter Redis cho Socket.IO
- [ ] Rà soát hiệu năng (agent `kiem-tra-hieu-nang`)
- [ ] Ảnh chụp màn hình, GIF demo trong README
- [ ] Deploy: backend + MySQL, web, admin (tên miền con riêng). MySQL cần `innodb_ft_min_token_size=1` và `innodb_ft_enable_stopword=OFF` (xem `co-so-du-lieu.md`, mục Tìm kiếm tiếng Việt)
- [ ] Thử đăng nhập Google/GitHub trên app (cần backend có địa chỉ công khai; code và test e2e đã có từ giai đoạn 2, xem `thiet-lap-moi-truong.md` mục 6)
- [ ] Build app bằng EAS (tùy chọn)
- [ ] Trình soạn Markdown có xem trước cho bài dài (tùy chọn, `contentFormat = MARKDOWN`): chuyển từ giai đoạn 4, vì hộp soạn kiểu mạng xã hội đã thay (ADR 0008)
