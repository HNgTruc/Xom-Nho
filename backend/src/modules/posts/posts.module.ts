import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { PostsAdminController } from "./posts.admin.controller.js";
import { PostsController } from "./posts.controller.js";
import { PostsMeController } from "./posts.me.controller.js";
import { PostsRepository } from "./posts.repository.js";
import { PostsService } from "./posts.service.js";

@Module({
  imports: [NotificationsModule],
  controllers: [PostsController, PostsMeController, PostsAdminController],
  providers: [PostsService, PostsRepository],
  exports: [PostsService],
})
export class PostsModule {}
