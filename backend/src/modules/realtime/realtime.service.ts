import { Injectable, Logger } from "@nestjs/common";
import { REALTIME_TIMING, type RealtimeToken, type ServerToClientPayloads } from "@xom-nho/api";
import type { Server } from "socket.io";
import type { SessionUser } from "../../common/types/session-user.js";
import { ConfigService } from "../../config/config.service.js";
import { isBanned } from "../../infrastructure/auth/session-user.js";
import { RealtimeRepository } from "./realtime.repository.js";
import { signRealtimeToken, verifyRealtimeToken } from "./realtime-token.js";

/** Phòng riêng của một người: mọi tab, mọi thiết bị của họ cùng ở đây (ADR 0006). */
export const userRoom = (userId: string) => `user:${userId}`;

/**
 * Đẩy sự kiện Socket.IO tới người dùng (docs/api.md mục "Sự kiện thời gian thực"). Module khác gọi service này sau
 * khi đã ghi database xong; phát lỗi hay chưa ai nghe thì bỏ qua, client tải bù bằng REST khi nối lại.
 */
@Injectable()
export class RealtimeService {
  private readonly logger = new Logger(RealtimeService.name);
  private server: Server | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly realtimeRepository: RealtimeRepository,
  ) {}

  /** Gateway gọi khi server Socket.IO đã dựng xong. */
  attach(server: Server): void {
    this.server = server;
  }

  /** Token sống `REALTIME_TIMING.TOKEN_TTL_SECONDS` giây cho người đang đăng nhập (AuthGuard đã loại người bị cấm). */
  issueToken(user: SessionUser, now = Date.now()): RealtimeToken {
    const exp = Math.floor(now / 1000) + REALTIME_TIMING.TOKEN_TTL_SECONDS;
    return {
      token: signRealtimeToken(this.config.get("BETTER_AUTH_SECRET"), { sub: user.id, exp }),
      expiresAt: new Date(exp * 1000).toISOString(),
    };
  }

  /**
   * Id người được nối socket: token đúng, còn hạn, tài khoản còn và không bị cấm. Sai bất kỳ điều gì: `null`
   * (một câu từ chối chung, không cho biết lý do).
   */
  async authenticate(token: unknown): Promise<string | null> {
    const userId = verifyRealtimeToken(this.config.get("BETTER_AUTH_SECRET"), token);
    if (!userId) return null;
    const user = await this.realtimeRepository.findConnectable(userId);
    return user && !isBanned(user) ? user.id : null;
  }

  /** Gửi một sự kiện tới phòng của từng người (trùng id chỉ gửi một lần). */
  emit<E extends keyof ServerToClientPayloads>(
    userIds: readonly string[],
    event: E,
    payload: ServerToClientPayloads[E],
  ): void {
    if (!this.server || userIds.length === 0) return;
    try {
      this.server.to([...new Set(userIds)].map(userRoom)).emit(event, payload);
    } catch (error) {
      this.logger.warn(`Không phát được ${event}: ${String(error)}`);
    }
  }

  /** Ngắt mọi kết nối của một người (bị cấm). Client nối lại sẽ bị từ chối ở `authenticate`. */
  disconnectUser(userId: string): void {
    this.server?.in(userRoom(userId)).disconnectSockets(true);
  }
}
