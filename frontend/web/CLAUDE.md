# frontend/web

Next.js App Router. Trang cho **hàng xóm, cây bút**: đọc, tìm, viết bài, bình luận, hồ sơ. **Khách chỉ thấy trang chào mừng, đăng nhập, đăng ký** (ADR 0007). **Không có trang quản trị** (ở `frontend/admin`). **Không có database, không có API riêng**: mọi dữ liệu lấy từ `backend` qua `@xom-nho/api/api-client`.

> **Giao diện**: theo `docs/design-system/xom-nho/MASTER.md`. Dùng skill ui-ux-pro-max khi làm trang/màn hình/component, chạy checklist trong các file đó trước khi xong.

## Trước khi viết code

Next.js bản mới có nhiều thay đổi phá vỡ. Đọc `AGENTS.md` (Next.js tạo) và tài liệu trong `node_modules/next/dist/docs/` cho API định dùng. Kiểm tra `next.config.ts` có bật `cacheComponents` không.

## Cấu trúc

```
src/
├── app/                        CHỈ định tuyến
│   ├── layout.tsx
│   ├── (guest)/chao-mung/      trang chào mừng (khách mở `/` thì proxy hiện trang này)
│   ├── (site)/                 trang cho thành viên
│   │   ├── page.tsx            trang chủ (feed)
│   │   ├── bai-viet/[slug]/
│   │   ├── danh-muc/[slug]/
│   │   ├── tag/[slug]/
│   │   ├── tim-kiem/
│   │   ├── ban-be/             bạn bè, lời mời (tab trên URL)
│   │   ├── tin-nhan/           tin nhắn: layout giữ danh sách, [id]/ là khung chat
│   │   └── u/[username]/
│   ├── (auth)/                 dang-nhap/, dang-ky/
│   └── (author)/               cần đăng nhập: viet-bai/, bai-cua-toi/, sua-bai/[id]/
├── features/
│   ├── posts/                  PostCard, PostList, PostContent, api/
│   ├── comments/               CommentThread, CommentForm, api/
│   ├── editor/                 trình soạn Markdown + xem trước
│   ├── auth/                   form đăng nhập/đăng ký, nút OAuth
│   ├── search/
│   ├── friends/                trang bạn bè
│   ├── messages/               trang tin nhắn, bảng Tin nhắn ở header
│   ├── notifications/          bảng Thông báo ở header
│   ├── realtime/               RealtimeProvider: một kết nối Socket.IO cho cả trang (bọc trong SiteShell), số chưa đọc
│   └── profile/                hồ sơ, cài đặt (ảnh, thông tin, đã chặn)
├── components/
│   ├── layout/                 SiteHeader, SiteFooter, Container
│   └── common/                 EmptyState, ErrorState, Pagination, UserRow, FriendRowActions...
├── lib/
│   ├── server-api.ts           api-client cho Server Components (chuyển tiếp cookie; mọi dữ liệu cần đăng nhập)
│   ├── browser-api.ts          api-client cho Client Components (credentials: include)
│   ├── auth-client.ts          Better Auth client trỏ về backend
│   ├── markdown.tsx            render Markdown an toàn
│   └── query-client.ts
├── hooks/
└── styles/globals.css          import theme từ @xom-nho/ui
```

## Quy ước

- **Đọc dữ liệu** trong Server Component bằng `server-api.ts`. **Ghi dữ liệu** (đăng bài, bình luận) từ Client Component bằng `browser-api.ts` + TanStack Query `useMutation`, xong thì `router.refresh()` hoặc invalidate query.
- Trang trong `app/` chỉ lấy dữ liệu và ghép component từ `features/`; không viết giao diện dài trong `page.tsx`.
- Component nền (Button, Input, Dialog...) import từ `@xom-nho/ui`, không tạo bản sao trong web. Component chỉ web dùng thì để trong `features/` hoặc `components/`.
- Mặc định Server Component; `"use client"` chỉ cho phần tương tác, đặt ranh giới client thấp nhất có thể.
- Khách: `src/proxy.ts` chỉ cho mở trang trong `features/auth/lib/guest-access.ts` (chào mừng, đăng nhập, đăng ký); trang khác sang `/dang-nhap?next=...`. Trang mới **tự động** cần đăng nhập.
- Trang cho thành viên vẫn gọi `requireUser(next)` trong `<Suspense>` (cookie còn mà phiên hết hạn). Quyền thật vẫn do backend quyết.
- Mọi trang có `metadata` tiếng Việt; trang bài viết có Open Graph (chỉ người đăng nhập thấy).
- Ảnh `next/image`, liên kết `next/link`, font `next/font`.
- Thời gian thực (ADR 0006): nghe sự kiện bằng `useRealtimeEvent` của `features/realtime`, không tự tạo kết nối Socket.IO khác. Trang tin nhắn đọc dữ liệu ở client (`browser-api.ts`) vì phải gộp với sự kiện đến liên tục.

## Lệnh

```bash
pnpm --filter web dev            # http://localhost:3000 (backend phải chạy ở :4000)
pnpm --filter web test
pnpm --filter web test:e2e       # Playwright: tự dựng backend :4100 (database _test) + web :3100, cần MySQL
```

Test Playwright đặt ở `e2e/*.e2e.ts` (đuôi `.e2e.ts` để Vitest không chạy nhầm). Cách chạy và lưu ý: `docs/thiet-lap-moi-truong.md` mục 4, "Test Playwright của web".
