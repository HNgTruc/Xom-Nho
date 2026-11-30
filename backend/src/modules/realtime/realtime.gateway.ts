import { Logger } from "@nestjs/common";
import { type OnGatewayConnection, type OnGatewayInit, WebSocketGateway } from "@nestjs/websockets";
import type { Server, Socket } from "socket.io";
import { RealtimeService, userRoom } from "./realtime.service.js";

/** Dữ liệu gateway gắn vào mỗi socket sau khi xác thực. */
export interface RealtimeSocketData {
  userId: string;
}

// oxlint-disable-next-line typescript/no-explicit-any -- sự kiện có kiểu ở `@xom-nho/api`, socket ở đây chỉ cần `data`
export type RealtimeSocket = Socket<any, any, any, RealtimeSocketData>;

/** Câu từ chối chung khi bắt tay: không nói rõ token sai, hết hạn hay tài khoản bị cấm. */
export const UNAUTHORIZED_SOCKET = "UNAUTHORIZED";

/**
 * Socket.IO (ADR 0006), cùng cổng với HTTP, đường dẫn mặc định `/socket.io`. Bắt tay phải kèm `auth.token` lấy từ
 * `POST /realtime/token` (chốt 2026-11-30); sai thì từ chối trước khi vào bất kỳ handler nào. Mỗi người vào phòng
 * `user:<id>`. CORS đặt ở `RealtimeIoAdapter` (theo `CORS_ORIGINS`). Gateway khác (ví dụ `typing` của tin nhắn)
 * dùng chung server này và đọc `socket.data.userId`.
 */
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayInit<Server>, OnGatewayConnection<RealtimeSocket> {
  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(private readonly realtimeService: RealtimeService) {}

  afterInit(server: Server): void {
    this.realtimeService.attach(server);
    server.use((socket, next) => {
      const auth = socket.handshake.auth as Record<string, unknown> | undefined;
      this.realtimeService
        .authenticate(auth?.token)
        .then((userId) => {
          if (!userId) return next(new Error(UNAUTHORIZED_SOCKET));
          (socket as RealtimeSocket).data.userId = userId;
          next();
        })
        .catch((error: unknown) => {
          this.logger.error(`Lỗi xác thực socket: ${String(error)}`);
          next(new Error(UNAUTHORIZED_SOCKET));
        });
    });
  }

  async handleConnection(socket: RealtimeSocket): Promise<void> {
    await socket.join(userRoom(socket.data.userId));
  }
}
