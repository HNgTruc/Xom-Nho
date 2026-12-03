# frontend/mobile-app

App Expo (Expo Router, TypeScript), chạy thử bằng **Expo Go trên điện thoại thật** qua Wi-Fi. Có mọi tính năng của web **trừ quản trị**. Gọi `backend` qua `@xom-nho/api/api-client`.

> **Giao diện**: theo `docs/design-system/xom-nho/MASTER.md` và override `docs/design-system/xom-nho/pages/mobile.md` (override thắng). Dùng skill ui-ux-pro-max khi làm trang/màn hình/component, chạy checklist trong các file đó trước khi xong.

## Trước khi viết code

- Chỉ dùng thư viện có trong Expo SDK hoặc thuần JS (chạy được trên Expo Go). Thư viện cần native code riêng thì hỏi trước.
- Cài bằng `npx expo install <tên>`.
- Đọc tài liệu theo đúng phiên bản SDK trong `package.json`.

## Cấu trúc

```
app/                            CHỈ định tuyến (mỗi file là một màn hình)
├── _layout.tsx                 providers; Stack.Protected: khách chỉ vào chao-mung, (auth) (ADR 0007)
├── chao-mung.tsx               màn chào mừng cho khách
├── (tabs)/
│   ├── _layout.tsx             4 tab: Trang chủ, Tìm kiếm, Viết, Cá nhân
│   ├── index.tsx
│   ├── tim-kiem.tsx
│   ├── viet-bai.tsx
│   └── ca-nhan.tsx
├── bai-viet/[slug].tsx
├── sua-bai/[slug].tsx          sửa bài của mình (mở từ nút "…" ở chi tiết bài)
├── danh-muc/[slug].tsx
├── u/[username].tsx            hồ sơ người khác (mở từ avatar, tên ở chi tiết bài và bình luận), có nút kết bạn, Chặn
├── ban-be.tsx                  bạn bè, lời mời (mở từ nút "…" ở tab Cá nhân)
└── (auth)/dang-nhap.tsx, dang-ky.tsx
src/
├── features/
│   ├── posts/                  components/, api/ (query hooks), hooks/, lib/ (markdown.ts: tách Markdown an toàn)
│   ├── comments/               khối bình luận, ô bình luận dính đáy (logic cây bình luận dùng chung ở @xom-nho/api)
│   ├── editor/                 form soạn bài dùng chung tab Viết và Sửa bài; hooks/ (trạng thái form, chọn ảnh từ máy), lib/picked-file.ts
│   ├── auth/
│   ├── search/                 tab Tìm kiếm: ô tìm trong header, lọc danh mục, kết quả cuộn vô hạn
│   ├── profile/                tab Cá nhân (hồ sơ của mình, bài của tôi, Đăng xuất), hồ sơ người khác
│   └── friends/                nút kết bạn, chặn trên hồ sơ; màn Bạn bè; logic chọn nút dùng chung ở @xom-nho/api
├── components/                 viết bằng React Native, style từ theme:
│   ├── app-backdrop.tsx        ảnh nền biển sau mọi màn
│   ├── glass.tsx               GlassPanel (thẻ, form), GlassBar (thanh tab, header: làm mờ thật trên iOS)
│   ├── floating-tab-bar.tsx    thanh tab nổi; tab-chrome.tsx: co lại khi cuộn; tab-header.tsx, tab-screen.tsx
│   ├── load-more-footer.tsx    chân danh sách cuộn vô hạn ("Đang tải thêm…", thử lại)
│   ├── segmented-tabs.tsx      thanh chọn dạng viên trượt; user-link.tsx: vùng bấm mở hồ sơ
│   ├── action-sheet.tsx        bảng chọn trượt từ đáy; category-icon.tsx: biểu tượng danh mục (nét từ @xom-nho/ui/tokens)
│   ├── app-button.tsx, text-field.tsx, avatar.tsx, back-button.tsx, empty-state.tsx, error-state.tsx, logo-mark.tsx, rise-in.tsx
├── hooks/
│   └── use-media-source.ts     nguồn ảnh, video kèm cookie phiên (chỉ cho file trên backend)
├── lib/
│   ├── accessibility-prefs.tsx Giảm chuyển động, Giảm độ trong suốt của máy
│   ├── api.ts                  api-client, baseUrl = EXPO_PUBLIC_API_URL
│   ├── auth-client.ts          Better Auth + plugin Expo + expo-secure-store
│   ├── media-source.ts         gắn cookie vào nguồn ảnh khi đúng là backend
│   ├── flatten-pages.ts        gộp trang cuộn vô hạn, bỏ trùng id
│   └── query-client.ts
└── theme/                      đọc token từ @xom-nho/ui/tokens, export màu, cỡ chữ, khoảng cách
assets/                         icon, splash, font
```

File trong `app/` chỉ lấy tham số route và render component từ `src/features/`.

## Quy ước

- Chữ: `text.*` (đã kèm font Be Vietnam Pro) và `font.semibold`... thay cho `fontWeight` (React Native không chọn file font theo độ đậm). Màu kính lấy từ `useTheme().glass` (đã đổi sẵn sang dạng đặc khi máy bật Giảm độ trong suốt).
- Màn trong tab dùng `TabScreen` (hay `TabHeader` + `useTabContentInsets` + `useTabChrome().onScroll` cho FlatList), nền trong suốt để thấy ảnh nền.
- Màu, cỡ chữ, khoảng cách **chỉ lấy từ `src/theme`** (gốc là `@xom-nho/ui/tokens`), để app và web luôn cùng một bộ màu. **Không import component từ `@xom-nho/ui`** (đó là component web).
- Dữ liệu server: TanStack Query; danh sách dài: `FlatList` có `onEndReached` + `RefreshControl`.
- Màn hình nào cũng xử lý đủ: đang tải, lỗi (nút thử lại), trống, có dữ liệu.
- `SafeAreaView`, `KeyboardAvoidingView` cho form; vùng chạm ≥ 44; `accessibilityLabel` tiếng Việt cho nút biểu tượng.
- Phiên đăng nhập lưu bằng `expo-secure-store`, không AsyncStorage.
- Ảnh, video từ backend (`/files/:id`) cần cookie: lấy nguồn qua `useMediaSource()` (`source.file(id)`, `source.avatar(user)`), không ghép URL trơn. Chọn file từ máy thì gửi `{ uri, name, type }` cho `api.files.upload`.
- Logic dùng chung với web (Thích / Không thích lạc quan, chỉ gửi trường đã đổi khi sửa bài, câu thông báo) lấy từ `@xom-nho/api`, không viết lại.

## Lỗi mạng hay gặp

"Network request failed" gần như luôn do: sai IP trong `EXPO_PUBLIC_API_URL`, backend chưa lắng nghe `0.0.0.0`, tường lửa Windows chặn cổng 4000, hoặc điện thoại khác Wi-Fi. Xem `docs/thiet-lap-moi-truong.md`.

## Lệnh

```bash
pnpm --filter mobile-app start
pnpm --filter mobile-app start -- --tunnel
```
