import { LIMITS } from "@xom-nho/api";

/** Chờ người dùng ngừng gõ bao lâu thì tìm (chốt 2026-12-02: gõ tới đâu tìm tới đó). */
export const SEARCH_DEBOUNCE_MS = 400;

/**
 * Từ khóa gửi lên `GET /search` từ chữ trong ô tìm: bỏ khoảng trắng đầu cuối, gộp khoảng trắng liền nhau (để
 * "bàn  tròn" và "bàn tròn" dùng chung một kết quả đã tải), cắt ở `LIMITS.SEARCH_QUERY_MAX` ký tự như schema.
 * Giữ nguyên dấu và chữ hoa: backend tự bỏ dấu khi so. Chỉ có khoảng trắng: trả chuỗi rỗng (không tìm).
 */
export function normalizeSearchTerm(input: string): string {
  return input.replace(/\s+/g, " ").trim().slice(0, LIMITS.SEARCH_QUERY_MAX).trim();
}
