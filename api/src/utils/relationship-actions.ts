import { RELATIONSHIP_STATUSES, toRelationshipStatus } from "../constants/friendship.js";
import { FRIEND_MESSAGES } from "../constants/messages.js";
import type { Relationship } from "../types/friend.js";

/**
 * Nút quan hệ trên hồ sơ (docs/tinh-nang.md mục 1.3, 1.5; web và app), suy từ `PublicProfile.relationship`:
 * - `self`: hồ sơ của mình (web: nút Sửa hồ sơ; app: không có nút)
 * - `blocked`: mình đang chặn người này, nút Bỏ chặn (thay cho Kết bạn)
 * - `friends`: nút Bạn bè mở menu Hủy kết bạn
 * - `outgoing`: mình đã mời, nút Hủy lời mời
 * - `incoming`: người kia mời mình, nút Chấp nhận (khi `canAccept`) và Từ chối. Người gửi bị cấm sau khi mời thì
 *   chưa chấp nhận được nhưng vẫn từ chối được (docs/api.md mục "Bạn bè, chặn")
 * - `add`: nút Kết bạn
 * - `hidden`: không có nút (người kia bị cấm, hay đang chặn mình). Không nói lý do để không lộ ai chặn ai
 *
 * Chỉ để ẩn, hiện nút; backend kiểm tra lại mọi thao tác.
 */
export type RelationshipView =
  | { kind: "self" }
  | { kind: "blocked" }
  | { kind: "friends" }
  | { kind: "outgoing" }
  | { kind: "incoming"; canAccept: boolean }
  | { kind: "add" }
  | { kind: "hidden" };

export function relationshipView(relationship: Relationship): RelationshipView {
  // Bản backend mới hơn gửi giá trị lạ thì coi như chưa có quan hệ
  const status = toRelationshipStatus(relationship.status);
  if (status === RELATIONSHIP_STATUSES.SELF) return { kind: "self" };
  if (relationship.blockedByMe) return { kind: "blocked" };

  switch (status) {
    case RELATIONSHIP_STATUSES.FRIENDS:
      return { kind: "friends" };
    case RELATIONSHIP_STATUSES.OUTGOING:
      return { kind: "outgoing" };
    case RELATIONSHIP_STATUSES.INCOMING:
      return { kind: "incoming", canAccept: relationship.canRequest };
    default:
      return relationship.canRequest ? { kind: "add" } : { kind: "hidden" };
  }
}

/** Menu "…" có mục Chặn: mọi hồ sơ trừ của mình và người đã chặn (đã có nút Bỏ chặn). */
export function canBlock(view: RelationshipView): boolean {
  return view.kind !== "self" && view.kind !== "blocked";
}

/**
 * Thao tác kết bạn, chặn (docs/api.md mục "Bạn bè, chặn"). Kết bạn và chấp nhận cùng là `PUT /friends/:userId`;
 * hủy lời mời, từ chối, hủy kết bạn cùng là `DELETE`, chỉ khác câu báo.
 */
export type FriendAction =
  "add" | "accept" | "cancel" | "decline" | "unfriend" | "block" | "unblock";

/** Câu báo sau khi thao tác xong (trình đọc màn hình đọc lên; dòng trong danh sách bạn bè hiện thay cho nút). */
export const FRIEND_ACTION_DONE: Record<FriendAction, string> = {
  add: FRIEND_MESSAGES.REQUEST_SENT,
  accept: FRIEND_MESSAGES.ACCEPTED,
  cancel: FRIEND_MESSAGES.REQUEST_CANCELLED,
  decline: FRIEND_MESSAGES.DECLINED,
  unfriend: FRIEND_MESSAGES.UNFRIENDED,
  block: FRIEND_MESSAGES.BLOCKED,
  unblock: FRIEND_MESSAGES.UNBLOCKED,
};
