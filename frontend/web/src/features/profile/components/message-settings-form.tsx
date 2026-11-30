"use client";

import { CHAT_MESSAGES, MESSAGE_POLICIES, type MessagePolicy } from "@xom-nho/api";
import { isApiError } from "@xom-nho/api/api-client";
import { Button } from "@xom-nho/ui/components/button";
import { Checkbox } from "@xom-nho/ui/components/checkbox";
import { FormAlert } from "@xom-nho/ui/components/form-alert";
import { Label } from "@xom-nho/ui/components/label";
import { cn } from "@xom-nho/ui/lib/utils";
import { useId, useState } from "react";
import { browserApi } from "@/lib/browser-api";

const POLICY_OPTIONS = [
  {
    value: MESSAGE_POLICIES.EVERYONE,
    label: CHAT_MESSAGES.SETTINGS_EVERYONE,
    hint: CHAT_MESSAGES.SETTINGS_EVERYONE_HINT,
  },
  {
    value: MESSAGE_POLICIES.FRIENDS,
    label: CHAT_MESSAGES.SETTINGS_FRIENDS,
    hint: CHAT_MESSAGES.SETTINGS_FRIENDS_HINT,
  },
] as const;

/**
 * Lựa chọn tin nhắn ở `/cai-dat` (docs/tinh-nang.md mục 5, chốt 2026-11-28): ai được nhắn thẳng vào Hộp chính, và
 * có gửi, xem "Đã xem" không. Lưu bằng `PATCH /me` chỉ với phần đã đổi.
 */
export function MessageSettingsForm({
  initial,
}: {
  initial: { messagePolicy: MessagePolicy; readReceipts: boolean };
}) {
  const groupId = useId();
  const receiptsId = useId();
  const receiptsHintId = useId();
  const [saved, setSaved] = useState(initial);
  const [policy, setPolicy] = useState(initial.messagePolicy);
  const [receipts, setReceipts] = useState(initial.readReceipts);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "error"; text: string } | null>(null);

  const changes = {
    ...(policy !== saved.messagePolicy && { messagePolicy: policy }),
    ...(receipts !== saved.readReceipts && { readReceipts: receipts }),
  };
  const dirty = Object.keys(changes).length > 0;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dirty) return;
    setPending(true);
    setMessage(null);
    try {
      const { data } = await browserApi.me.update(changes);
      setSaved({ messagePolicy: data.messagePolicy, readReceipts: data.readReceipts });
      setMessage({ tone: "info", text: CHAT_MESSAGES.SETTINGS_SAVED });
    } catch (error) {
      setMessage({
        tone: "error",
        text: isApiError(error) ? error.message : CHAT_MESSAGES.LOAD_ERROR,
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      {message?.tone === "error" && <FormAlert message={message.text} />}

      <fieldset className="flex flex-col gap-3">
        <legend id={groupId} className="mb-3 text-base font-medium">
          {CHAT_MESSAGES.SETTINGS_POLICY}
        </legend>
        {POLICY_OPTIONS.map((option) => {
          const id = `${groupId}-${option.value}`;
          return (
            // Nhãn có chữ (tên lựa chọn và gợi ý) qua biến, công cụ lint không thấy được
            // oxlint-disable-next-line jsx-a11y/label-has-associated-control
            <label
              key={option.value}
              htmlFor={id}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-md border px-4 py-3 transition-colors duration-200",
                policy === option.value ? "border-ring" : "border-input/60 hover:border-input",
              )}
            >
              <input
                id={id}
                type="radio"
                name="messagePolicy"
                value={option.value}
                checked={policy === option.value}
                onChange={() => setPolicy(option.value)}
                className="mt-1 size-4 shrink-0 cursor-pointer accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-base font-medium">{option.label}</span>
                <span className="text-sm text-muted-foreground">{option.hint}</span>
              </span>
            </label>
          );
        })}
      </fieldset>

      <div className="flex items-start gap-3">
        <Checkbox
          id={receiptsId}
          checked={receipts}
          onCheckedChange={(value) => setReceipts(value === true)}
          aria-describedby={receiptsHintId}
          className="mt-1"
        />
        <div className="flex flex-col gap-0.5">
          <Label htmlFor={receiptsId} className="cursor-pointer text-base font-medium">
            {CHAT_MESSAGES.SETTINGS_RECEIPTS}
          </Label>
          <p id={receiptsHintId} className="text-sm text-muted-foreground">
            {CHAT_MESSAGES.SETTINGS_RECEIPTS_HINT}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={pending} disabled={!dirty} className="max-sm:h-11">
          {CHAT_MESSAGES.SETTINGS_SAVE}
        </Button>
        <output aria-live="polite" className="text-sm font-medium empty:hidden">
          {message?.tone === "info" && !dirty ? message.text : ""}
        </output>
      </div>
    </form>
  );
}
