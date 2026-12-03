# Override: frontend/mobile-app

Áp dụng cho app Expo. Quy tắc ở đây **ghi đè** `../MASTER.md`; mục nào không nhắc tới thì theo MASTER. Dựa trên `references/pro-rules.md` của skill ui-ux-pro-max (quy tắc cho giao diện app native) và kết quả `--stack react-native`.

## Token

- Màu, chữ, khoảng cách lấy từ `@xom-nho/ui/tokens` qua `src/theme`; tên token giống web.
- Đơn vị là point/dp (không phải px): khoảng cách theo nhịp 4/8 như MASTER.
- Chữ nội dung bài: Lora 17 / dòng 28. Chữ giao diện: Be Vietnam Pro 16 / 24.
- **Hỗ trợ chữ to của hệ thống (Dynamic Type / Font scale)**: không khóa `allowFontScaling`; bố cục phải chịu được cỡ chữ lớn nhất mà không cắt chữ (dùng `flexWrap`, không đặt chiều cao cố định cho khối chữ).

## Điều hướng

- Thanh tab dưới **4 tab** (giới hạn ≤ 5): Trang chủ, Tìm kiếm, Viết, Cá nhân. Mỗi tab có biểu tượng + nhãn chữ.
- **Thanh tab nổi** (chốt 2026-11-13): viên `glass-bar` bo `radius-full`, cách hai mép 12, cách đáy 20 (cộng `useSafeAreaInsets().bottom` nếu lớn hơn), cao 64, đệm 6, bóng `glass-shadow-hover`. Biểu tượng Lucide 22, nhãn 12/16 đậm 600. Danh sách cuộn có đệm đáy ≥ 100 để mục cuối không bị che.
- Tab đang chọn: một **viên `glass-primary` trượt** phủ cả ô (biểu tượng và nhãn), chữ và biểu tượng trong viên màu `primary-foreground`; tab khác màu `muted-foreground`. Có `accessibilityState={{ selected: true }}`.
- Chuyển động của thanh tab (chỉ `transform`, `opacity`; tắt hết khi bật Reduce Motion):
  - Chạm xuống một tab: viên trượt sang tab đó ngay (320ms, `cubic-bezier(0.2, 0, 0, 1)`), rồi mới chuyển màn hình.
  - Vào màn hình: viên nảy nhẹ (scale 0.72 → 1.04 → 1, 460ms).
  - Cuộn xuống quá 48 (mỗi lần lệch ≥ 6): thanh thu còn `scale(0.86)` neo đáy giữa, nhãn mờ hẳn, biểu tượng dời xuống giữa ô; header trượt lên ẩn (`translateY(-100%)`). Cuộn lên: hiện lại đủ. Nhãn chỉ tạm ẩn khi đang cuộn xuống, vẫn đọc được bằng trình đọc màn hình.
- Thanh chọn dạng viên trong màn hình (sắp xếp feed, Tất cả / Đang ẩn ở hồ sơ) dùng cùng kiểu viên trượt (`src/components/segmented-tabs.tsx`); các ô bằng nhau (140 cho "Nhiều người đọc", 112 ở hồ sơ). Thanh lọc danh mục ở Tìm kiếm (chip dài ngắn khác nhau, cuộn ngang) giữ đổi màu tức thì, không trượt.
- Làm bằng `Animated` có sẵn của React Native (`useNativeDriver: true`), không cần thêm thư viện.
- Code (đợt 6.1, 2026-12-01): `src/components/floating-tab-bar.tsx` (thanh tab tự vẽ cho `Tabs` của `expo-router/js-tabs`, phát `tabPress` như thanh mặc định), `tab-chrome.tsx` (trạng thái co lại dùng chung cho header và thanh tab), `tab-header.tsx`, `tab-screen.tsx` (khung một màn trong tab, chừa chỗ header và thanh tab). Bật Reduce Motion thì header và thanh tab **không co** khi cuộn. Bàn phím mở thì ẩn thanh tab.
- **Header của tab** (chốt 2026-12-01): thanh `glass-bar` dính trên cùng, chỉ có viên logo không viền ("xn" 28 + "Xóm Nhỏ"). Nút Tin nhắn, Thông báo thêm ở giai đoạn 6b. Riêng tab Tìm kiếm, ô tìm thay cho viên logo (chốt 2026-12-02).
- **Tab Viết là tab thường** (chốt 2026-12-01): viên chọn trượt sang "Viết", thanh tab vẫn hiện; không mở màn phủ toàn màn hình.
- Màn đăng nhập, đăng ký, chào mừng không có header: nút quay lại tròn 44 (`glass-button`, `ChevronLeft`) ở góc trên khi có màn trước; vuốt quay lại (iOS), nút Back (Android) vẫn chạy.
- Nút quay lại luôn đưa về đúng màn hình trước; hỗ trợ vuốt quay lại trên iOS, nút Back trên Android.
- Màn hình chi tiết bài mở được bằng deep link (`xomnho://bai-viet/<slug>`).

## Chạm và phản hồi

- Mọi phần tử bấm được dùng `Pressable` (không dùng `TouchableOpacity` cho code mới).
- Phản hồi khi nhấn trong 80 đến 150ms: Android `android_ripple`, iOS giảm opacity còn 0.7. **Không** đổi kích thước hay vị trí khi nhấn (tránh xô bố cục).
- Vùng chạm tối thiểu **44×44pt (iOS) / 48×48dp (Android)**; biểu tượng nhỏ thì mở rộng `hitSlop`.
- Khoảng cách giữa hai vùng chạm ≥ 8.
- Mỗi vùng chỉ một cử chỉ chính; không đặt vuốt ngang trong danh sách bài (tránh xung đột với vuốt quay lại).

## Bố cục

- Tôn trọng vùng an toàn: header, thanh tab, nút cố định ở đáy đều dùng `useSafeAreaInsets`.
- Danh sách có `contentInset`/padding đáy bằng chiều cao thanh tab để mục cuối không bị che.
- Lề ngang 16 (điện thoại), 24 (tablet); trên tablet giới hạn cột chữ bài viết khoảng 640 thay vì tràn hết chiều ngang.
- Nhịp khoảng cách theo cấp: 8 (trong thành phần), 16 (giữa thành phần), 24 và 32 (giữa khối).

## Danh sách

- `FlatList` với item bọc `React.memo`, `renderItem` không viết inline cả cây giao diện, có `keyExtractor`.
- Kéo để làm mới (`RefreshControl` màu `primary`), cuộn vô hạn với footer "Đang tải thêm…".
- Skeleton có cùng chiều cao với thẻ bài thật.

## Chế độ tối

- Theo cài đặt hệ thống (`useColorScheme`), dùng bộ màu "Tối" của MASTER.
- Kiểm tra tương phản riêng cho chế độ tối; viền và đường phân cách phải nhìn thấy ở cả hai chế độ.
- Lớp phủ sau bottom sheet / modal: đen 50% trên chế độ sáng, đen 60% trên chế độ tối.

## Bàn phím và form

- `KeyboardAvoidingView` (iOS `padding`) cho màn hình Viết bài và ô bình luận; `keyboardShouldPersistTaps="handled"`.
- Ô bình luận dính đáy màn hình chi tiết bài, nằm trên vùng an toàn.
- Đặt `returnKeyType`, `textContentType`/`autoComplete` cho email và mật khẩu.

## Checklist trước khi giao (từ pro-rules của skill)

- [ ] Thử ở màn hình 375 và khi xoay ngang
- [ ] Bật Reduce Motion và cỡ chữ lớn nhất của hệ thống: vẫn dùng được, không cắt chữ
- [ ] Kiểm tra riêng tương phản chế độ tối
- [ ] Mọi vùng chạm ≥ 44pt / 48dp, không có nội dung bị che bởi tai thỏ hay thanh điều hướng
- [ ] Không dùng emoji làm biểu tượng; một bộ biểu tượng (Lucide) cùng kiểu nét
- [ ] Phản hồi khi nhấn rõ ràng, không xô bố cục
- [ ] Trạng thái vô hiệu rõ ràng và thật sự không bấm được
- [ ] Thứ tự focus của trình đọc màn hình khớp thứ tự hiển thị; nhãn mô tả rõ
- [ ] Không có xung đột cử chỉ (chạm/kéo/vuốt quay lại)

## Bản thiết kế tham khảo (giai đoạn 6)

Bản demo bấm thử được (riêng tư trong tài khoản claude.ai của chủ dự án): <https://claude.ai/artifact/LJPrv7UVt6DaQcanfRvMBd>. Gồm Đăng nhập, Trang chủ, Bài viết, Viết bài, Tìm kiếm, Cá nhân, hai màn chế độ tối và component thanh tab; mỗi màn có Tweaks bật/tắt chế độ tối và kính mờ. Khi code lệch với bản demo thì file này và MASTER thắng.

Quyết định rút ra từ bản demo (2026-11-13), áp dụng khi làm giai đoạn 6:

- **Ô tạo bài ở Trang chủ gọn một hàng**: viên "Chào {tên}, hôm nay có chuyện gì?" và nút tròn 44 "Đăng ảnh hoặc video" (cả hai mở màn Viết). Không có avatar và hàng Ảnh/Video riêng như web, vì đã có tab Viết và màn hẹp.
- **Avatar người khác nền `muted`, chữ `foreground`**; chỉ avatar của chính mình nền `accent`. Không tô avatar bằng màu danh mục: màu danh mục chỉ mang một nghĩa.
- **Vùng chạm 44 cho mọi thứ bấm được**, kể cả nút Thích, Trả lời / Sửa / Xóa, chip danh mục, viên tab sắp xếp, "Quên mật khẩu?". Viên số bình luận nhìn cao 28 nhưng vùng bấm 44. Nút gỡ ảnh 32 và chip thẻ (tag) 32 dùng `hitSlop` cho đủ 44.
- **Hàng hành động của thẻ bài**: nút Thích (biểu tượng tim, tô `rose` khi đã thích, `accessibilityState={{ selected }}`) bên trái, viên số bình luận `accent` bên phải; dưới là tối đa 2 bình luận xem trước trên nền `muted`.
- **Ảnh bìa hồ sơ** giảm sáng 25% ở chế độ tối như ảnh nền.
- Chữ nhỏ nhất 12 ở mọi chỗ, kể cả chữ cái trong avatar.

Chốt thêm 2026-12-01:

- **Thẻ bài đưa tác giả lên đầu** (avatar, tên, giờ, badge danh mục) rồi mới tới nội dung, vì từ ADR 0008 nhiều bài không có tiêu đề.
- **Bỏ viền quanh viên logo** ở header mobile để bớt nhiễu.
- **Trang chủ có hai tab "Mới" / "Nhiều người đọc"** như web, dùng viên trượt (mục "Điều hướng").
- **Hồ sơ của mình**: tab Tất cả / Đang ẩn (kèm lý do) như web, thay cho "Bài viết / Bản nháp" (không còn bản nháp từ ADR 0008).
- **Hàng hành động của thẻ bài một hàng gọn** (chốt 2026-12-01, thay cho 3 cột đều của web): trái là cặp Thích (tim, tô `rose` khi đã thích, kèm số; chưa ai thích thì chữ "Thích") + Không thích (`ThumbsDown` đơn sắc, tô đặc khi đã bấm, kèm số khi có, ADR 0009), rồi nút Chia sẻ (`Share2`); phải là viên "N bình luận" `accent`. Mọi nút vùng chạm 44. Lỗi khi lưu hiện chữ `destructive` dưới hàng 5 giây.
- **Chia sẻ gửi link web** `https://<web>/bai-viet/<slug>` (chốt 2026-12-01) qua bảng chia sẻ của hệ điều hành; địa chỉ web là `EXPO_PUBLIC_WEB_URL`, hay IP máy chạy Metro cổng 3000 khi dev. Không biết địa chỉ thì ẩn nút.
- **Video trong lưới thẻ bài** (chốt 2026-12-01): ô nền tối (`card` của bộ tối) có nút phát tròn đen 60%, không tải khung đầu ở feed. Xem video ở màn chi tiết.
- Bấm vào phần trên của thẻ (tác giả tới thẻ) hay viên số bình luận thì mở `bai-viet/[slug]`; bấm viên số bình luận ở màn chi tiết thì cuộn tới khối bình luận. Tag và badge danh mục chưa bấm riêng được.

### Màn chi tiết bài (đợt Chi tiết bài, 2026-12-01)

- Trên cùng: nút quay lại tròn 44 và, với bài của mình, nút "…" (`Ellipsis`) mở bảng chọn trượt từ đáy (`ActionSheet`): **Sửa bài** (mở màn `sua-bai/[slug]`, 2026-12-02) và **Xóa bài** (hỏi lại "Xóa bài viết?", nút `destructive` "Xóa bài", "Giữ lại"; xóa xong về Trang chủ).
- Một tấm `glass-strong` bo `radius-xl`, đệm 16: badge danh mục, tiêu đề 24/700, tác giả (avatar 40, tên 16/500, "giờ đăng · N lượt đọc" 14 `muted-foreground`), hộp lý do ẩn (viền `destructive`, chỉ tác giả và trưởng xóm thấy), thân bài, ảnh và video, thẻ, hàng hành động (như thẻ bài; viên số bình luận cuộn tới khối bình luận), khối bình luận. Bài chưa đăng hay đang ẩn: không có hàng hành động, không có ô bình luận, có câu "Bài này đang ẩn nên không nhận bình luận nữa."
- **Thân bài Markdown** (chốt 2026-12-01): `marked` chỉ để tách cú pháp (`features/posts/lib/markdown.ts`), app tự vẽ (`markdown-view.tsx`): tiêu đề Be Vietnam Pro 20 hay 18 đậm, đoạn Lora 17/28, danh sách chấm, số, việc cần làm (☐ / ☑, trình đọc màn hình đọc "Chưa xong" / "Đã xong"), trích dẫn có vạch dọc màu `input`, code nền `muted`, bảng, liên kết màu `link` gạch chân mở bằng trình duyệt trong app. HTML thô bị bỏ, chỉ giữ chữ; liên kết chỉ nhận `http(s)`, `mailto`; ảnh trong Markdown thành liên kết, không tải về. Bài `PLAIN`: chữ thường Lora, giữ xuống dòng.
- **Ảnh** xếp dọc giữ tỉ lệ thật, cao tối đa 80% màn hình, bo `radius-lg`; bấm thì mở **lớp xem ảnh to** (chốt 2026-12-01): nền tối, vuốt ngang qua ảnh khác, chụm để phóng to (tối đa 4 lần), chạm hai lần phóng to / thu lại, kéo khi đang phóng to, "2/5" và nút Đóng tròn 44 (đen 60%). **Video**: `expo-video` có điều khiển của hệ điều hành, nút toàn màn hình, nền tối, 16:9, gửi kèm cookie phiên.
- **Bình luận**: tiêu đề "Bình luận (N)", nhánh cũ trước mới sau; mỗi bình luận avatar 32, tên 14/600, thời gian tương đối (" · đã sửa"), nội dung chữ thường 16; nút chữ "Trả lời", "Sửa", "Xóa" (`destructive`) cao 44 không biểu tượng. Trả lời thụt khoảng 24 có vạch dọc `border` 2. Sửa ngay tại chỗ (ô viền `ring`, "Lưu", "Hủy"); xóa hỏi lại bằng hộp thoại của hệ điều hành (xóa bình luận gốc nói rõ mất cả các trả lời). Bình luận đã ẩn (chỉ trưởng xóm thấy): mờ 60%, nhãn "Đã ẩn", không trả lời, không sửa.
- **Ô bình luận dính đáy** (`CommentComposer`, `glass-bar` như header): nhãn luôn hiện "Bình luận của bạn" hay "Trả lời {tên}" kèm nút ✕ bỏ trả lời; trả lời một trả lời của người khác thì điền sẵn "@tên "; nút gửi tròn 44 `glass-primary`; lỗi `destructive` ngay dưới ô. Màn đẩy lên theo bàn phím (`KeyboardAvoidingView`).
- Mỗi bài tính một lượt xem mỗi lần mở app (`features/posts/lib/view-once.ts`).
- Thẻ bài trên feed: tấm `glass` bo `radius-xl`, đệm 16; hàng tác giả (avatar 36, tên 16/600, giờ đăng cụ thể 14 `muted-foreground`, badge danh mục bên phải); tiêu đề 18/600 + tóm tắt 2 dòng, hay đầu nội dung 4 dòng khi không có tiêu đề; lưới ảnh như web (1 ô 16:9, 2 đến 4 ô khung 4:3, ô cuối "+N"); tag 14 `muted-foreground`.

### Màn Viết bài (đợt Viết bài, 2026-12-02)

Theo bản demo "Viết bài", chốt 2026-12-02:

- **Tab Viết giữ header logo** như các tab khác; nội dung là một tấm `glass-strong` bo `radius-xl`, đệm 16, các khối cách 16: dòng tác giả (avatar 40 của mình, tên 16/600, "Đăng lên xóm, ai cũng đọc được" 14 `muted-foreground`), ô "Tiêu đề (không bắt buộc)", ô "Nội dung" nhiều dòng cao tối thiểu 140, lưới ảnh/video, nút viền "Ảnh/Video" (cao 48, biểu tượng `ImagePlus`) kèm dòng gợi ý giới hạn (đổi thành lỗi `destructive` khi có), "Danh mục", lỗi chung, nút chính "Đăng bài", và nút viền "Bỏ bài" khi đang viết dở.
- **Chuyển tab vẫn giữ bài đang viết** và file đang tải (tới khi tắt app); "Bỏ bài" hỏi lại bằng hộp thoại của hệ điều hành ("Bỏ bài đang viết dở?", "Viết tiếp" / "Bỏ bài"). Đăng xong: form xóa trắng, về Trang chủ tab Mới, cuộn lên đầu, dòng "Bài của bạn đã lên xóm." (nền `card`, biểu tượng `CircleCheck`) ở đầu bảng tin 5 giây, trình đọc màn hình đọc câu này.
- **Nút Ảnh/Video** mở bảng chọn trượt từ đáy: "Chọn từ thư viện" (ảnh và video, chọn nhiều một lần tới đủ 10 file, theo thứ tự chọn) và "Chụp ảnh". **Không có "Quay video"**: iPhone quay trong app ra file MOV mà backend không nhận; muốn đăng video vừa quay thì quay bằng app Camera rồi chọn từ thư viện. **Không nén ảnh** (`quality: 1`); iOS đổi HEIC sang JPG, MOV trong thư viện sang MP4. Quá cỡ, sai loại: ô báo lỗi như web. Đủ 10 file mà bấm thêm: báo "Mỗi bài tối đa 10 ảnh, video." ngay, không mở bảng. Máy ảnh bị từ chối hẳn: hộp thoại có "Mở Cài đặt".
- **Lưới ô xem trước**: 3 cột ô vuông cách 8, bo `radius-md`; ảnh hiện ảnh thật, video là ô tối có nút phát (không tải khung đầu, như feed). Nút gỡ tròn 32 đen 60% ở góc trên phải (`hitSlop` cho đủ 44). Đang tải: lớp đen 45%, vòng xoay và "Đang tải lên" (không có số %, chốt 2026-12-02). Lỗi: lớp đen 60%, `CircleAlert` và câu lỗi 12.
- **Danh mục là hàng chip** cao 44, xuống dòng khi hết chỗ, mỗi chip có biểu tượng danh mục 16 (`src/components/category-icon.tsx`, cùng nét với web qua `categoryGlyphs` của `@xom-nho/ui/tokens`; không có biểu tượng thì chấm màu) và tên 14/600. Chip đang chọn: nền và chữ theo màu badge của danh mục, viền 2 cùng màu chữ; chip khác `glass-button` viền `glass-border-hover`. Trình đọc màn hình đọc như nhóm nút chọn một. Mặc định chọn danh mục đầu; đăng xong giữ danh mục vừa dùng.
- **Màn Sửa bài** (`sua-bai/[slug]`): đẩy lên trên màn chi tiết, hàng trên có nút quay lại tròn 44 và tiêu đề "Sửa bài viết" ở giữa, cùng form (nút chính "Lưu thay đổi", không có "Bỏ bài"). Chỉ gửi trường đã đổi; chưa đổi gì mà bấm lưu thì báo "Bạn chưa thay đổi gì" như web. Quay lại (nút, vuốt, nút Back) khi có thay đổi chưa lưu: hỏi "Bỏ các thay đổi chưa lưu?" ("Sửa tiếp" / "Bỏ thay đổi"). Lưu xong về màn chi tiết đã cập nhật.
- Code: `features/editor/` (`compose-screen.tsx`, `edit-post-screen.tsx`, `post-editor-form.tsx`, `media-tiles.tsx`, `category-picker.tsx`; `hooks/use-post-editor.ts` cùng logic với web, `hooks/use-media-picker.ts`; `lib/picked-file.ts` đổi file chọn từ máy sang `{ uri, name, type }` và kiểm tra bằng `checkMediaFile` của `@xom-nho/api`).

### Màn Tìm kiếm (đợt Tìm kiếm, 2026-12-02)

Theo bản demo "Tìm kiếm", chốt 2026-12-02:

- **Ô tìm thay viên logo trong header** của tab: viên cao 44 bo `radius-full`, nền `card`, viền `input` (viền `ring` 2 khi đang gõ), kính lúp 18 `muted-foreground` bên trái, chữ gợi ý "Tìm trong xóm", nút xóa ✕ vùng chạm 44 bên phải khi có chữ. Header co lại theo cuộn như các tab khác.
- **Mở tab khi ô trống thì bật bàn phím** ngay; đã có từ khóa thì giữ nguyên kết quả, không bật. **Gõ tới đâu tìm tới đó**: ngừng gõ 0,4 giây thì tìm; nút Tìm trên bàn phím tìm ngay và hạ bàn phím; kéo danh sách cũng hạ bàn phím. Xóa hết chữ thì về câu nhắc ngay.
- Có từ khóa: tấm `glass` đệm 16 gồm "Tìm kiếm" 14/500 `muted-foreground`, “từ khóa” 24/700, "N bài" 14 (đang tìm: "Đang tìm…", trình đọc màn hình đọc khi đổi); dưới là thanh lọc danh mục (mục "Điều hướng"): "Tất cả" rồi từng danh mục, chip cao 44, chip đang chọn `glass-primary`. Đổi từ khóa vẫn giữ danh mục đang lọc.
- **Kết quả dùng thẻ bài như Trang chủ** (`PostCard`), cách nhau 12, cuộn vô hạn 10 bài một lần với chân "Đang tải thêm…", kéo để làm mới. Đang tìm từ khóa mới: kết quả cũ mờ 50% tới khi có kết quả mới, không nháy trắng. Từ khóa hay danh mục mới thì về đầu danh sách.
- Trạng thái: chưa gõ (khung trống kính lúp, "Tìm kiếm", câu nhắc như web), đang tải (2 khung chờ thẻ bài), lỗi (câu lỗi + Thử lại), không có kết quả (biểu tượng `SearchX`, câu mẫu "Không thấy bài nào khớp …"; đang lọc danh mục thì thêm "Bạn đang lọc theo danh mục …" và nút viền "Tìm trong tất cả" bỏ lọc). Chuyển tab vẫn giữ từ khóa và kết quả.
- Code: `features/search/` (`search-screen.tsx`, `search-field.tsx`, `category-filter.tsx`; `api/use-search.ts`; `lib/search-term.ts` chuẩn hóa từ khóa). `TabHeader` nhận `children` thay cho viên logo.

### Màn Hồ sơ (đợt Hồ sơ, 2026-12-02)

Theo bản demo "Cá nhân", chốt 2026-12-02:

- **Đầu hồ sơ** (`features/profile/components/profile-header.tsx`): tấm `glass` bo `radius-xl`, ảnh bìa 3:1 (chưa có hay lỗi: nền `accent`, chế độ tối `accent` 25% cho khỏi chói; có ảnh thì chế độ tối phủ đen 25%), ảnh đại diện 96 viền `card` 4 đè nửa lên mép ảnh bìa, tên 24/700, @username 14 `muted-foreground` và badge vai trò `accent` 12/600, giới thiệu 16, rồi một hàng gói dòng: nơi ở (`MapPin`), "Tham gia {ngày}", "N bài viết", "N bạn bè" (chữ 14 `muted-foreground`, số đậm `foreground`).
- **Tab Cá nhân là hồ sơ của mình**: header logo như các tab; nút **"…" tròn 44 đen 60% ở góc trên phải ảnh bìa** mở bảng chọn "Tài khoản" có **Bạn bè** (mở màn Bạn bè, 2026-12-03) và **Đăng xuất** (hỏi lại "Đăng xuất khỏi Xóm Nhỏ?", "Ở lại" / "Đăng xuất"); đợt Cài đặt thêm Cài đặt vào bảng này. Dưới đầu hồ sơ là **ô tạo bài một hàng** như Trang chủ (mở tab Viết), rồi tab **Tất cả / Đang ẩn** (viên trượt, ô 112), rồi bài của tôi (mọi trạng thái, mới tạo trước).
- Thẻ bài như Trang chủ; **bài chưa đăng hay đang ẩn** có hộp trạng thái dưới hàng tác giả: badge trạng thái (màu MASTER 2.3, chữ + biểu tượng) và câu giải thích; bị trưởng xóm ẩn kèm lý do hay bị từ chối thì hộp viền và chữ `destructive` trên nền `destructive` 10%. Bài này không có hàng Thích, Chia sẻ; giờ lấy theo lúc tạo. Trang trống: "Bạn chưa đăng bài nào…" hay "Không có bài nào của bạn đang bị ẩn."
- Hồ sơ chưa tải được: khung lỗi có Thử lại, kèm trạng thái kết nối backend và nút "Đăng xuất" (không có ảnh bìa để đặt nút "…").
- **Hồ sơ người khác** (`u/[username]`): màn đẩy lên, nút quay lại tròn 44, đầu hồ sơ có hàng nút kết bạn và nút "…" (Chặn), rồi bài đã đăng của người đó, trống thì "Hàng xóm này chưa đăng bài nào." Mở từ **avatar, tên tác giả ở màn chi tiết bài và ở bình luận** (`src/components/user-link.tsx`); thẻ bài ở bảng tin giữ nguyên (bấm phần trên là mở bài). Mở hồ sơ của chính mình thì chuyển sang tab Cá nhân. Nút Nhắn tin thêm ở đợt Tin nhắn.
- Cả hai màn cuộn vô hạn, kéo để làm mới. Đăng, sửa, xóa bài thì làm mới mọi danh sách và số bài (`features/posts/api/invalidate-post-lists.ts`).

### Bạn bè (đợt Bạn bè, giai đoạn 6b, 2026-12-03)

Chốt 2026-12-03 (theo đề xuất): Hủy kết bạn nằm trong bảng chọn của nút "Bạn bè", Chặn nằm trong nút "…" trên ảnh bìa; nút Nhắn tin để tới đợt Tin nhắn; danh sách Đã chặn ở đợt Cài đặt.

- **Hàng nút trên hồ sơ người khác** (`features/friends/components/profile-friend-actions.tsx`), ở cuối tấm đầu hồ sơ, nút viên thuốc cao 48 (`AppButton`) kèm biểu tượng 18: chưa có quan hệ: **Kết bạn** (nút chính, `UserPlus`); đã mời: **Hủy lời mời** (viền, `UserX`); được mời: **Chấp nhận** (nút chính, `UserCheck`, nhãn đọc "Chấp nhận kết bạn") và **Từ chối** (viền), người gửi bị cấm thì chỉ còn Từ chối; đã là bạn: **Bạn bè** (viền, `UserCheck`) mở bảng chọn tên người đó có "Hủy kết bạn" màu `destructive`; đang chặn: **Bỏ chặn** (viền, `LockOpen`). Người kia bị cấm hay chặn mình: không có nút, không nói lý do. Logic chọn nút dùng chung với web (`relationshipView` trong `@xom-nho/api`).
- **Nút "…" trên ảnh bìa** (nhãn đọc "Thao tác khác") mở bảng chọn có **Chặn** (`Ban`, `destructive`); không có khi đang chặn (đã có Bỏ chặn).
- **Hỏi lại** trước Hủy kết bạn và Chặn bằng hộp thoại của hệ điều hành, chữ như hộp của web: "Hủy kết bạn với {tên}?" / "Giữ bạn bè" / "Hủy kết bạn"; "Chặn {tên}?" / "Không chặn" / "Chặn".
- Đang gửi: nút vừa bấm hiện vòng quay, mọi nút khác khóa (cả nút "…"). Xong thì nút đổi theo quan hệ mới và số bạn bè trên đầu hồ sơ đổi ngay (`FriendshipState`, không tải lại), trình đọc màn hình đọc câu báo ("Đã gửi lời mời kết bạn."). Lỗi: chữ 14/500 `destructive` dưới hàng nút tới lần bấm sau.
- **Màn Bạn bè** (`ban-be`, `features/friends/components/friends-screen.tsx`), mở từ bảng "Tài khoản" ở tab Cá nhân: nút quay lại tròn 44, tấm `glass` "Bạn bè" 24/700 + câu mô tả 16 `muted-foreground`, thanh tab viên trượt **Bạn bè N / Lời mời N / Đã gửi N** (ô bằng nhau tối đa 116, co cho vừa máy hẹp), rồi danh sách.
- **Một dòng** (`friend-row.tsx`): tấm `glass` bo `radius-xl` đệm 12, ảnh đại diện 48 và tên 16/600 (bấm mở hồ sơ), dòng phụ 14 `muted-foreground` "Bạn bè từ {ngày}" hay giờ gửi lời mời. Tab Bạn bè: nút "…" tròn 44 cùng hàng mở bảng chọn Hủy kết bạn. Tab Lời mời: Chấp nhận, Từ chối **chia đôi bề ngang thẻ** dưới tên (thụt theo avatar thì hai nút rớt hai hàng trên máy 390pt, thấy trong ảnh chụp 2026-12-03). Tab Đã gửi: Hủy lời mời. Các dòng cách nhau 12.
- Bấm nút trên một dòng: dòng **giữ nguyên chỗ**, nút thay bằng câu kết quả 14/500 `muted-foreground` (như web); hai tab kia tải lại ngay, tab đang xem tải lại khi đổi tab hay kéo để làm mới.
- Trạng thái: đang tải (tấm kính có vòng xoay), lỗi (câu lỗi + Thử lại), trống (biểu tượng `Users`, câu như web: "Bạn chưa có bạn bè nào…", "Chưa có ai gửi lời mời…", "Bạn không có lời mời nào đang chờ trả lời."). 20 người một lần, cuộn vô hạn, kéo để làm mới.

## Kính mờ (MASTER 2.4)

- Màu nhấn đen + xanh nhạt và bảng màu trung tính lạnh áp dụng ngay vì app đọc chung `@xom-nho/ui/tokens`; nút, tab dạng viên thuốc theo MASTER 7.
- **Ảnh nền biển dùng trên app** (chốt 2026-12-01): `src/components/app-backdrop.tsx`, đặt một lần trong `app/_layout.tsx` sau mọi màn (các màn và theme của navigator để nền trong suốt). Ảnh `@xom-nho/ui/assets/backdrop/bien-may.jpg` làm mờ sẵn 6 (`blurRadius`), phóng to 8% để mép mờ nằm ngoài màn hình; chế độ tối phủ đen 25% (`backdropDim`).
- Lớp kính trên app (`src/components/glass.tsx`): `GlassPanel` cho thẻ, đầu trang, form (`surface`, `strong`): chỉ là màu trong suốt trên ảnh đã mờ, không tự làm mờ. `GlassBar` cho thanh tab, header, form đăng nhập: **iOS** làm mờ thật bằng `expo-blur` (cường độ 40) dưới lớp màu 85%; **Android** (và bản web) không làm mờ (làm mờ thật trên Android phải bọc cả màn hình trong `BlurTargetView`, tốn pin): header và thanh tab trôi trên danh sách cuộn (`overContent`) thành nền `card` đặc như dự phòng của MASTER 2.4, vì qua lớp 85% không mờ thì chữ của thẻ bài lộ ra chồng lên logo, nhãn tab (thấy trong ảnh chụp 2026-12-01); form đăng nhập nằm yên trên ảnh nền giữ màu kính 85%.
- Token kính viết `rgb(9 9 11 / 0.68)` (cú pháp CSS mới, dùng chung với web): `src/theme` đổi sang `rgba(...)` (`glassColors`, `toRgba`) để bản web của app (react-native-web) cũng đọc được.
- "Giảm độ trong suốt" (iOS, `AccessibilityInfo.isReduceTransparencyEnabled()`, theo dõi khi đổi): không ảnh nền, không làm mờ, mọi lớp kính thành nền đặc (`solidGlass`: khung `background`, tấm `card`, nút viền `input`). "Giảm chuyển động" cũng đọc ở `src/lib/accessibility-prefs.tsx`.
- Không dùng `expo-blur` cho từng thẻ trong danh sách cuộn (tốn pin, giật trên Android).

## Chữ

- Be Vietnam Pro 400, 500, 600, 700 nạp bằng `@expo-google-fonts/be-vietnam-pro` trong `app/_layout.tsx` (giữ màn khởi động tới khi nạp xong; nạp lỗi thì dùng font hệ thống). React Native không chọn file font theo `fontWeight`: dùng `font.regular` / `font.medium` / `font.semibold` / `font.bold` của `src/theme` (mỗi độ đậm một `fontFamily`), không viết `fontWeight`. `text.*` đã kèm font thường. Thân bài: Lora 400, 400 nghiêng, 600 (`@expo-google-fonts/lora`, chốt 2026-12-01), kiểu `reading.body` (17/28), `reading.italic`, `reading.semibold` của `src/theme`.
