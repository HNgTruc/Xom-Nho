import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../infrastructure/database/prisma.service.js";

/** `account.providerId` của tài khoản email + mật khẩu trong Better Auth. */
const CREDENTIAL_PROVIDER_ID = "credential";

export const meSelect = {
  id: true,
  name: true,
  email: true,
  username: true,
  image: true,
  avatarId: true,
  bio: true,
  role: true,
  createdAt: true,
  coverId: true,
  location: true,
  messagePolicy: true,
  readReceipts: true,
  // Chỉ để biết có mật khẩu hay không: không bao giờ lấy cột `password` ra
  accounts: {
    where: { providerId: CREDENTIAL_PROVIDER_ID, password: { not: null } },
    select: { id: true },
    take: 1,
  },
} as const;

export type MeRow = {
  id: string;
  name: string;
  email: string;
  username: string | null;
  image: string | null;
  avatarId: string | null;
  bio: string | null;
  role: string;
  createdAt: Date;
  coverId: string | null;
  location: string | null;
  messagePolicy: "EVERYONE" | "FRIENDS";
  readReceipts: boolean;
  /** Tài khoản đăng nhập bằng mật khẩu (tối đa 1 dòng) */
  accounts: { id: string }[];
};

export type MeUpdateData = {
  name?: string;
  bio?: string | null;
  image?: string | null;
  avatarId?: string | null;
  coverId?: string | null;
  location?: string | null;
  messagePolicy?: "EVERYONE" | "FRIENDS";
  readReceipts?: boolean;
};

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMe(userId: string): Promise<MeRow | null> {
    return this.prisma.user.findUnique({ where: { id: userId }, select: meSelect });
  }

  /** Ảnh đại diện đang dùng, để xóa sau khi đổi. */
  async findAvatarId(userId: string): Promise<string | null> {
    const row = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarId: true },
    });
    return row?.avatarId ?? null;
  }

  /** Ảnh bìa đang dùng, để xóa sau khi đổi hay bỏ. */
  async findCoverId(userId: string): Promise<string | null> {
    const row = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { coverId: true },
    });
    return row?.coverId ?? null;
  }

  updateMe(userId: string, data: MeUpdateData): Promise<MeRow> {
    return this.prisma.user.update({ where: { id: userId }, data, select: meSelect });
  }
}
