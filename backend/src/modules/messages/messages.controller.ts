import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from "@nestjs/common";
import {
  type ConversationDetail,
  type ConversationItem,
  type ListConversationsQuery,
  type ListMessagesQuery,
  listConversationsQuerySchema,
  listMessagesQuerySchema,
  type MessageItem,
  type SendMessageInput,
  sendMessageSchema,
  type UnreadCounts,
} from "@xom-nho/api";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe.js";
import type { Paginated } from "../../common/types/paginated.js";
import type { SessionUser } from "../../common/types/session-user.js";
import { type MessagesPage, MessagesService } from "./messages.service.js";

/**
 * Tin nhắn riêng của người đang đăng nhập (docs/api.md mục "Tin nhắn riêng"). `:id` là id cuộc trò chuyện,
 * `:userId` là id người kia. Route cụ thể (`unread`, `with/:userId`) khai báo trước `:id`.
 */
@Controller("conversations")
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get()
  list(
    @CurrentUser() user: SessionUser,
    @Query(new ZodValidationPipe(listConversationsQuerySchema)) query: ListConversationsQuery,
  ): Promise<Paginated<ConversationItem>> {
    return this.messagesService.list(user, query);
  }

  @Get("unread")
  unread(@CurrentUser() user: SessionUser): Promise<UnreadCounts> {
    return this.messagesService.unread(user);
  }

  @Put("with/:userId")
  openWith(
    @CurrentUser() user: SessionUser,
    @Param("userId") userId: string,
  ): Promise<ConversationDetail> {
    return this.messagesService.openWith(user, userId);
  }

  @Get(":id")
  get(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<ConversationDetail> {
    return this.messagesService.get(user, id);
  }

  @Get(":id/messages")
  messages(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Query(new ZodValidationPipe(listMessagesQuerySchema)) query: ListMessagesQuery,
  ): Promise<MessagesPage> {
    return this.messagesService.messages(user, id, query);
  }

  /** Gửi tin. 201 + `MessageItem`. */
  @Post(":id/messages")
  send(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(sendMessageSchema)) input: SendMessageInput,
  ): Promise<MessageItem> {
    return this.messagesService.send(user, id, input);
  }

  /** Thu hồi tin của mình. 200 + tin sau khi thu hồi. */
  @Delete(":id/messages/:messageId")
  recall(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Param("messageId") messageId: string,
  ): Promise<MessageItem> {
    return this.messagesService.recall(user, id, messageId);
  }

  @Put(":id/read")
  markRead(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<null> {
    return this.messagesService.markRead(user, id);
  }

  @Post(":id/accept")
  @HttpCode(200)
  accept(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<ConversationDetail> {
    return this.messagesService.accept(user, id);
  }

  @Post(":id/decline")
  @HttpCode(200)
  decline(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<ConversationDetail> {
    return this.messagesService.decline(user, id);
  }
}
