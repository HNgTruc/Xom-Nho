"use client";

import { authErrorMessage, changePasswordSchema, SETTINGS_MESSAGES } from "@xom-nho/api";
import { Button } from "@xom-nho/ui/components/button";
import { Checkbox } from "@xom-nho/ui/components/checkbox";
import { FieldError } from "@xom-nho/ui/components/field-error";
import { FormAlert } from "@xom-nho/ui/components/form-alert";
import { Label } from "@xom-nho/ui/components/label";
import { PasswordInput } from "@xom-nho/ui/components/password-input";
import { useZodForm } from "@xom-nho/ui/hooks/use-zod-form";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { authClient } from "@/lib/auth-client";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

/**
 * Các ô của form. Tách riêng để đổi xong thì dựng lại (`key`) cho sạch ô, vì `useZodForm` không có hàm xóa.
 */
function PasswordFields({ email, onDone }: { email: string; onDone: (revoked: boolean) => void }) {
  const router = useRouter();
  const form = useZodForm(changePasswordSchema, EMPTY);
  const [revokeOthers, setRevokeOthers] = useState(true);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = form.validateAll();
    if (!input) return;

    setPending(true);
    setFormError(null);
    // Mất mạng thì Better Auth ném lỗi thay vì trả `error`: báo câu chung, không để nút quay mãi
    const result = await authClient
      .changePassword({
        currentPassword: input.currentPassword,
        newPassword: input.newPassword,
        revokeOtherSessions: revokeOthers,
      })
      .catch(() => null);
    setPending(false);
    if (!result || result.error) {
      setFormError(authErrorMessage(result?.error));
      return;
    }
    // Đăng xuất thiết bị khác thì backend cấp phiên mới cho máy này (cookie mới): làm mới để server đọc phiên mới
    if (revokeOthers) router.refresh();
    onDone(revokeOthers);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormAlert message={formError} />

      {/* Trình quản lý mật khẩu cần ô tên tài khoản đi kèm để lưu đúng mục; ẩn với người dùng */}
      <input type="text" name="username" autoComplete="username" value={email} hidden readOnly />

      <div className="flex flex-col gap-2">
        <Label htmlFor="currentPassword">Mật khẩu hiện tại</Label>
        <PasswordInput
          {...form.field("currentPassword")}
          autoComplete="current-password"
          disabled={pending}
        />
        <FieldError id="currentPassword-error">{form.errors.currentPassword}</FieldError>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="newPassword">Mật khẩu mới</Label>
        <PasswordInput
          {...form.field("newPassword")}
          autoComplete="new-password"
          aria-describedby={form.errors.newPassword ? "newPassword-error" : "newPassword-hint"}
          disabled={pending}
        />
        {form.errors.newPassword ? (
          <FieldError id="newPassword-error">{form.errors.newPassword}</FieldError>
        ) : (
          <p id="newPassword-hint" className="text-sm text-muted-foreground">
            {SETTINGS_MESSAGES.PASSWORD_HINT}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="confirmPassword">Nhập lại mật khẩu mới</Label>
        <PasswordInput
          {...form.field("confirmPassword")}
          autoComplete="new-password"
          disabled={pending}
        />
        <FieldError id="confirmPassword-error">{form.errors.confirmPassword}</FieldError>
      </div>

      <div className="flex items-start gap-3">
        <Checkbox
          id="revokeOthers"
          checked={revokeOthers}
          onCheckedChange={(checked) => setRevokeOthers(checked === true)}
          disabled={pending}
          aria-describedby="revokeOthers-hint"
          className="mt-1"
        />
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="revokeOthers" className="cursor-pointer">
            {SETTINGS_MESSAGES.PASSWORD_REVOKE_OTHERS}
          </Label>
          <p id="revokeOthers-hint" className="text-sm text-muted-foreground">
            {SETTINGS_MESSAGES.PASSWORD_REVOKE_OTHERS_HINT}
          </p>
        </div>
      </div>

      <Button type="submit" className="self-start" loading={pending}>
        Đổi mật khẩu
      </Button>
    </form>
  );
}

/**
 * Đổi mật khẩu ở `/cai-dat` (docs/tinh-nang.md mục 1.4) qua Better Auth `/api/auth/change-password`, kiểm tra
 * trước bằng `changePasswordSchema`. Mặc định đăng xuất các thiết bị khác (đổi mật khẩu thường vì lo bị lộ).
 * Better Auth giới hạn 3 lần / 10 giây; sai mật khẩu hiện tại thì báo ở đầu form.
 * Tài khoản chỉ đăng nhập bằng Google, GitHub (`hasPassword` false) thì trang không hiện form này.
 */
export function ChangePasswordForm({ email }: { email: string }) {
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-5">
      {saved && (
        <output className="block rounded-md bg-accent px-4 py-3 text-base text-accent-foreground">
          {saved}
        </output>
      )}
      <PasswordFields
        key={round}
        email={email}
        onDone={(revoked) => {
          setSaved(
            revoked
              ? SETTINGS_MESSAGES.PASSWORD_SAVED_SIGNED_OUT
              : SETTINGS_MESSAGES.PASSWORD_SAVED,
          );
          setRound((value) => value + 1);
        }}
      />
    </div>
  );
}
