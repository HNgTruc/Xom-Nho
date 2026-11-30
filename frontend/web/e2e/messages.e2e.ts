import { type Browser, expect, type Page, test } from "@playwright/test";
import { CHAT_MESSAGES } from "@xom-nho/api";

/**
 * Tiêu chí "Xong khi" của giai đoạn 4c (docs/lo-trinh.md): hai tài khoản trên hai trình duyệt nhắn cho nhau, tin
 * hiện ngay không cần tải lại trang (Socket.IO, ADR 0006), có "đang gõ" và "Đã xem". Dùng hai người mẫu của seed
 * (backend e2e chạy seed trên database test): lananh và minhkhoa đã là bạn, cả hai bật "Đã xem".
 */
async function signIn(browser: Browser, email: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/dang-nhap");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("xomnho123");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL("/", { timeout: 15_000 });
  return page;
}

test("hai hàng xóm nhắn cho nhau: tin hiện ngay ở trình duyệt bên kia, có đang gõ, Đã xem, gửi được ảnh và video", async ({
  browser,
}) => {
  const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const hello = `Chào Khoa, chiều nay đi chợ phiên không? ${suffix}`;
  const reply = `Đi chứ, 4 giờ nha ${suffix}`;

  const lan = await signIn(browser, "lananh@xomnho.local");
  const khoa = await signIn(browser, "minhkhoa@xomnho.local");

  let chatUrl = "";
  await test.step("Lan Anh bấm Nhắn tin trên hồ sơ Minh Khoa thì mở khung chat", async () => {
    await lan.goto("/u/minhkhoa");
    await expect(async () => {
      await lan.getByRole("button", { name: CHAT_MESSAGES.MESSAGE_BUTTON }).click();
      await expect(lan).toHaveURL(/\/tin-nhan\/[^/]+$/, { timeout: 2_000 });
    }).toPass();
    chatUrl = new URL(lan.url()).pathname;
  });

  await test.step("Minh Khoa mở cùng cuộc trò chuyện ở trình duyệt khác", async () => {
    await khoa.goto(chatUrl);
    await expect(khoa.getByRole("heading", { name: "Lan Anh" })).toBeVisible();
  });

  const lanBox = lan.getByLabel(CHAT_MESSAGES.COMPOSER_LABEL);
  const khoaBox = khoa.getByLabel(CHAT_MESSAGES.COMPOSER_LABEL);

  await test.step("Lan Anh gửi: Minh Khoa thấy ngay, không tải lại trang", async () => {
    await lanBox.fill(hello);
    await lanBox.press("Enter");
    await expect(lan.getByRole("log").getByText(hello)).toBeVisible();
    await expect(khoa.getByRole("log").getByText(hello)).toBeVisible({ timeout: 5_000 });
  });

  await test.step("Minh Khoa đã đọc nên Lan Anh thấy Đã xem dưới tin của mình", async () => {
    await expect(lan.getByText(CHAT_MESSAGES.SEEN)).toBeVisible({ timeout: 5_000 });
  });

  await test.step("Minh Khoa gõ thì Lan Anh thấy đang gõ; gửi thì tin hiện ngay bên Lan Anh", async () => {
    await khoaBox.pressSequentially("Đi", { delay: 50 });
    await expect(lan.getByText(CHAT_MESSAGES.TYPING, { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await khoaBox.fill(reply);
    await khoaBox.press("Enter");
    await expect(lan.getByRole("log").getByText(reply)).toBeVisible({ timeout: 5_000 });
    // Có tin mới thì "đang gõ" tắt
    await expect(lan.getByText(CHAT_MESSAGES.TYPING, { exact: true })).toBeHidden();
  });

  await test.step("Lan Anh gửi ảnh và video: tải lên ngay khi chọn, Minh Khoa thấy ngay", async () => {
    // File nhỏ nhưng đúng chữ ký nhị phân (backend kiểm tra đầu file, không tin đuôi hay loại trình duyệt báo)
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
    const mp4 = Buffer.concat([
      Buffer.from([0, 0, 0, 0x20]),
      Buffer.from("ftypisom"),
      Buffer.alloc(2048, 7),
    ]);
    await lan.locator('input[type="file"]').setInputFiles([
      { name: "cho-phien.png", mimeType: "image/png", buffer: png },
      { name: "cho-phien.mp4", mimeType: "video/mp4", buffer: mp4 },
    ]);
    const send = lan.getByRole("button", { name: CHAT_MESSAGES.SEND, exact: true });
    // Nút Gửi mở khi cả hai file đã tải xong
    await expect(send).toBeEnabled({ timeout: 10_000 });
    await send.click();

    const khoaLog = khoa.getByRole("log");
    await expect(khoaLog.getByRole("img", { name: "Ảnh 1 Lan Anh gửi" })).toBeAttached({
      timeout: 5_000,
    });
    await expect(khoaLog.getByLabel("Video Lan Anh gửi")).toBeAttached();
  });

  await lan.context().close();
  await khoa.context().close();
});
