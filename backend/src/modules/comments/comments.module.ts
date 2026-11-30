import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { PostsModule } from "../posts/posts.module.js";
import { CommentsAdminController } from "./comments.admin.controller.js";
import { CommentsController } from "./comments.controller.js";
import { CommentsRepository } from "./comments.repository.js";
import { CommentsService } from "./comments.service.js";

@Module({
  imports: [PostsModule, NotificationsModule],
  controllers: [CommentsController, CommentsAdminController],
  providers: [CommentsService, CommentsRepository],
  exports: [CommentsService],
})
export class CommentsModule {}
