import type { ApiResponse } from "../types/api-response.js";
import type { RealtimeToken } from "../types/realtime.js";
import type { RequestFn } from "./client.js";

export function realtimeApi(request: RequestFn) {
  return {
    /**
     * `POST /realtime/token`: token sống 60 giây để nối Socket.IO. Gọi ngay trước mỗi lần nối (kể cả nối lại),
     * không lưu lại dùng sau.
     */
    token: () => request<ApiResponse<RealtimeToken>>("/realtime/token", { method: "POST" }),
  };
}
