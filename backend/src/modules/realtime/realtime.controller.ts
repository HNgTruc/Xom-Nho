import { Controller, HttpCode, Post } from "@nestjs/common";
import type { RealtimeToken } from "@xom-nho/api";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import type { SessionUser } from "../../common/types/session-user.js";
import { RealtimeService } from "./realtime.service.js";

/** Token nối Socket.IO (docs/api.md mục "Sự kiện thời gian thực"). Cần đăng nhập như mọi route. */
@Controller("realtime")
export class RealtimeController {
  constructor(private readonly realtimeService: RealtimeService) {}

  @Post("token")
  @HttpCode(200)
  token(@CurrentUser() user: SessionUser): RealtimeToken {
    return this.realtimeService.issueToken(user);
  }
}
