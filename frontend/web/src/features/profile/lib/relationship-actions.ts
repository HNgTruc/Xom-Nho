import { type Relationship, RELATIONSHIP_STATUSES, toRelationshipStatus } from "@xom-nho/api";

/**
 * Nút quan hệ trên hồ sơ (docs/tinh-nang.md mục 1.3, 1.5), suy từ `PublicProfile.relationship`:
 * - `self`: hồ sơ của mình, nút Sửa hồ sơ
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
