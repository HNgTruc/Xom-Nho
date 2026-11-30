import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../infrastructure/database/prisma.service.js";

@Injectable()
export class RealtimeRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Phần cần để quyết định cho nối socket: còn tài khoản không, có đang bị cấm không. */
  findConnectable(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, banned: true, banExpires: true },
    });
  }
}
