import { Logger } from "@nestjs/common";
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
} from "@nestjs/websockets";
import { REALTIME_EVENTS, typingPayloadSchema } from "@xom-nho/api";
import type { RealtimeSocket } from "../realtime/realtime.gateway.js";
import { MessagesService } from "./messages.service.js";

/**
 * Sự kiện duy nhất client gửi lên: `typing` (ADR 0006). Dùng chung server Socket.IO với `RealtimeGateway`, nên
 * socket tới đây đã qua xác thực và có `data.userId`. Dữ liệu sai, không phải thành viên, không gửi được tin, hay
 * gửi dày quá: bỏ qua, không trả lỗi.
 */
@WebSocketGateway()
export class MessagesGateway {
  private readonly logger = new Logger(MessagesGateway.name);

  constructor(private readonly messagesService: MessagesService) {}

  @SubscribeMessage(REALTIME_EVENTS.TYPING)
  async typing(
    @ConnectedSocket() socket: RealtimeSocket,
    @MessageBody() body: unknown,
  ): Promise<void> {
    const parsed = typingPayloadSchema.safeParse(body);
    const userId = socket.data.userId;
    if (!parsed.success || !userId) return;
    try {
      await this.messagesService.typing(userId, parsed.data.conversationId);
    } catch (error) {
      this.logger.warn(`Bỏ qua typing lỗi: ${String(error)}`);
    }
  }
}
