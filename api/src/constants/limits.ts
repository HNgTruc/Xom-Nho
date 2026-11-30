/** Giới hạn dùng chung cho schema Zod (frontend + backend) và cột trong database. */
export const LIMITS = {
  PAGE_SIZE_DEFAULT: 10,
  PAGE_SIZE_MAX: 50,
  ADMIN_PAGE_SIZE_MAX: 100,
  ADMIN_PAGE_SIZE_DEFAULT: 20,
  /** Lý do ẩn bài, cấm thành viên: cột `post.rejectReason`, `user.banReason` (VARCHAR 500) */
  MODERATION_REASON_MAX: 500,

  PASSWORD_MIN: 8,
  /** Better Auth mặc định từ chối mật khẩu dài hơn 128 */
  PASSWORD_MAX: 128,
  USER_NAME_MIN: 2,
  USER_NAME_MAX: 50,
  USER_BIO_MAX: 500,
  /** Nơi ở, chữ tự do: cột `user.location` (VARCHAR 100) */
  USER_LOCATION_MAX: 100,
  /** Một trang bạn bè, lời mời, người đã chặn */
  FRIENDS_PAGE_SIZE: 20,
  /** Username tự sinh từ tên: chỉ a-z, 0-9 */
  USERNAME_MAX: 20,
  URL_MAX: 500,

  POST_TITLE_MIN: 5,
  POST_TITLE_MAX: 200,
  SLUG_MAX: 220,
  POST_EXCERPT_MAX: 160,
  POST_TAGS_MAX: 5,
  /** Nội dung bài soạn kiểu mạng xã hội (chữ thường) */
  POST_PLAIN_CONTENT_MAX: 10_000,
  /** Số ảnh, video tối đa mỗi bài */
  POST_MEDIA_MAX: 10,

  /** Ảnh tải lên: 5 MB (ADR 0005) */
  IMAGE_MAX_BYTES: 5 * 1024 * 1024,
  /** Video tải lên: 25 MB (ADR 0005) */
  VIDEO_MAX_BYTES: 25 * 1024 * 1024,

  /** Độ dài một bình luận (chữ thường) */
  COMMENT_MAX: 2000,
  /** Số bình luận xem trước trên mỗi thẻ bài trong danh sách */
  FEED_LATEST_COMMENTS: 2,

  CATEGORY_NAME_MAX: 50,
  /** Cột `category.description` (VARCHAR 300) */
  CATEGORY_DESCRIPTION_MAX: 300,
  /** Cột `category.slug` (VARCHAR 60) */
  CATEGORY_SLUG_MAX: 60,
  /** Số danh mục tối đa trong một lần sắp xếp (`PUT /admin/categories/order`) */
  CATEGORIES_MAX: 100,
  TAG_NAME_MAX: 30,
  /** Số tag gợi ý tối đa khi gõ (`GET /tags?q=`) */
  TAG_SUGGEST_MAX: 10,

  SEARCH_QUERY_MAX: 100,

  /** Một tin nhắn (chữ thường, cột `message.content` TEXT), chốt 2026-11-28 */
  MESSAGE_MAX: 5000,
  /** Số ảnh, video tối đa mỗi tin nhắn */
  MESSAGE_MEDIA_MAX: 4,
  /** Một trang cuộc trò chuyện */
  CONVERSATIONS_PAGE_SIZE: 20,
  /** Số tin mỗi lần tải lên trên (`before`) */
  MESSAGES_PAGE_SIZE: 30,
  /** Số tin tối đa mỗi lần tải bù (`after`) */
  MESSAGES_PAGE_MAX: 100,
  /** Độ dài đoạn xem trước tin cuối trong danh sách cuộc trò chuyện */
  MESSAGE_PREVIEW_MAX: 80,

  /** Số thông báo mỗi lần tải (bảng chuông, cuộn xuống tải thêm) */
  NOTIFICATIONS_PAGE_SIZE: 20,
  NOTIFICATIONS_PAGE_MAX: 50,
  /** Độ dài đoạn xem trước bài, bình luận trong thông báo */
  NOTIFICATION_PREVIEW_MAX: 60,
  /** Thông báo cũ hơn chừng này ngày bị xóa (việc chạy mỗi đêm), chốt 2026-11-30 */
  NOTIFICATION_RETENTION_DAYS: 90,
} as const;
