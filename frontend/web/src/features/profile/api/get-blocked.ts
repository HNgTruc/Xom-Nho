import type { BlockedItem, PaginatedResponse } from "@xom-nho/api";
import { serverApi } from "@/lib/server-api";

/**
 * Trang đầu người mình đã chặn (`GET /blocks`) cho phần Đã chặn ở `/cai-dat`. Lỗi thì `null`: phần này báo lỗi
 * riêng, các phần khác của trang cài đặt vẫn dùng được.
 */
export async function getBlocked(): Promise<PaginatedResponse<BlockedItem> | null> {
  return serverApi.blocks.list().catch(() => null);
}
