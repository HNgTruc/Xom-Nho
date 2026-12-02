/**
 * Chữ chỉ app dùng trong form soạn bài (câu dùng chung với web nằm ở `COMPOSER_MESSAGES`, `POST_MESSAGES` của
 * `@xom-nho/api`). Giọng văn theo docs/giong-van-va-giao-dien.md.
 */
export const EDITOR_TEXT = {
  AUTHOR_HINT: "Đăng lên xóm, ai cũng đọc được",
  TITLE_LABEL: "Tiêu đề",
  TITLE_OPTIONAL: "(không bắt buộc)",
  TITLE_PLACEHOLDER: "Một dòng cho dễ tìm",
  MEDIA_SOURCE_TITLE: "Thêm ảnh, video",
  FROM_LIBRARY: "Chọn từ thư viện",
  FROM_CAMERA: "Chụp ảnh",
  PICK_FAILED: "Chưa mở được ảnh, video. Bạn thử lại nhé.",
  CAMERA_DENIED_TITLE: "Chưa dùng được máy ảnh",
  CAMERA_DENIED_BODY:
    "Bạn cho Xóm Nhỏ dùng máy ảnh trong Cài đặt của máy để chụp ảnh đăng bài nhé.",
  OPEN_SETTINGS: "Mở Cài đặt",
  NOT_NOW: "Để sau",
  OK: "Đã hiểu",
  DISCARD: "Bỏ bài",
  DISCARD_KEEP: "Viết tiếp",
  DISCARD_CONFIRM_BUTTON: "Bỏ bài",
  DISCARD_EDIT_BUTTON: "Bỏ thay đổi",
  DISCARD_EDIT_KEEP: "Sửa tiếp",
  CATEGORIES_FAILED: "Chưa tải được danh mục.",
  RETRY: "Thử lại",
  VIDEO: "Video",
} as const;
