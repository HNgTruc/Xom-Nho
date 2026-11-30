import type { INestApplicationContext } from "@nestjs/common";
import { IoAdapter } from "@nestjs/platform-socket.io";
import type { Server, ServerOptions } from "socket.io";

/**
 * Adapter Socket.IO đặt CORS theo `CORS_ORIGINS` (decorator `@WebSocketGateway` chỉ nhận giá trị cố định). Không
 * dùng origin "*". Xác thực bằng token trong `auth` nên không cần cookie, nhưng vẫn giới hạn origin cho trình duyệt.
 */
export class RealtimeIoAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly origins: string[],
  ) {
    super(app);
  }

  override createIOServer(port: number | undefined, options?: ServerOptions): Server {
    return super.createIOServer(port, {
      ...options,
      cors: { origin: this.origins, credentials: true },
      // Tin nhắn gửi qua REST; socket chỉ nhận `typing` rất nhỏ
      maxHttpBufferSize: 16 * 1024,
    } as ServerOptions);
  }
}
