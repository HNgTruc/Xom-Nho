import { describe, expect, it } from "vitest";
import { decodeEntities, inlineText, type MdBlock, parseMarkdown, safeHref } from "./markdown";

/** Gom mọi chữ (kể cả trong liên kết) để kiểm tra không sót, không thừa. */
function allText(blocks: MdBlock[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case "heading":
        case "paragraph":
          return inlineText(block.children);
        case "list":
          return block.items.map(allText).join("|");
        case "blockquote":
          return allText(block.children);
        case "code":
          return block.text;
        case "table":
          return [...block.header, ...block.rows.flat()].map(inlineText).join("|");
        default:
          return "";
      }
    })
    .join("\n");
}

describe("parseMarkdown", () => {
  it("tiêu đề, đoạn, chữ đậm, nghiêng có dấu tiếng Việt", () => {
    const blocks = parseMarkdown("## Chuyện bắt đầu\n\nHồi đầu mình **lúng túng** và *ngại*.");
    expect(blocks[0]).toEqual({
      type: "heading",
      level: 2,
      children: [{ type: "text", text: "Chuyện bắt đầu" }],
    });
    expect(blocks[1]).toEqual({
      type: "paragraph",
      children: [
        { type: "text", text: "Hồi đầu mình " },
        { type: "strong", children: [{ type: "text", text: "lúng túng" }] },
        { type: "text", text: " và " },
        { type: "em", children: [{ type: "text", text: "ngại" }] },
        { type: "text", text: "." },
      ],
    });
  });

  it("tiêu đề cấp 4 trở xuống hiện như cấp 3", () => {
    expect(parseMarkdown("#### Nhỏ")[0]).toMatchObject({ type: "heading", level: 3 });
  });

  it("liên kết javascript: thành chữ thường, liên kết https giữ nguyên", () => {
    const [paragraph] = parseMarkdown("[xấu](javascript:alert(1)) [tốt](https://vi.wikipedia.org)");
    expect(paragraph).toMatchObject({
      type: "paragraph",
      children: [
        { type: "link", href: null, children: [{ type: "text", text: "xấu" }] },
        { type: "text", text: " " },
        { type: "link", href: "https://vi.wikipedia.org" },
      ],
    });
  });

  it("thẻ HTML thô bị bỏ, chỉ giữ chữ; không còn dấu < > của thẻ nào", () => {
    const blocks = parseMarkdown(
      'Chào <i>xóm</i> <script>alert(1)</script>\n\n<div onclick="x()">khối html</div>',
    );
    const all = allText(blocks);
    expect(all).toContain("Chào xóm");
    expect(all).toContain("khối html");
    expect(all).not.toMatch(/<\/?(i|script|div)/);
  });

  it("giải mã thực thể HTML trong chữ", () => {
    expect(allText(parseMarkdown("Bún &amp; phở &#39;ngon&#39;"))).toBe("Bún & phở 'ngon'");
  });

  it("danh sách có thứ tự, không thứ tự, lồng nhau", () => {
    const [list] = parseMarkdown("3. ba\n4. bốn\n   - con");
    expect(list).toMatchObject({ type: "list", ordered: true, start: 3 });
    if (list?.type !== "list") throw new Error("không phải danh sách");
    expect(list.items).toHaveLength(2);
    expect(list.items[1]?.some((block) => block.type === "list")).toBe(true);
  });

  it("ảnh trong Markdown thành liên kết mang chữ thay thế, không tải ảnh", () => {
    const [paragraph] = parseMarkdown("![Chợ phiên](https://x.vn/a.png)");
    expect(paragraph).toMatchObject({
      type: "paragraph",
      children: [
        {
          type: "link",
          href: "https://x.vn/a.png",
          children: [{ type: "text", text: "Chợ phiên" }],
        },
      ],
    });
  });

  it("trích dẫn, khối code, đường kẻ, bảng", () => {
    const blocks = parseMarkdown(
      "> trích\n\n```\nconst a = 1;\n```\n\n---\n\n| A | B |\n|---|---|\n| 1 | 2 |",
    );
    expect(blocks.map((block) => block.type)).toEqual(["blockquote", "code", "hr", "table"]);
    expect(blocks[1]).toEqual({ type: "code", text: "const a = 1;" });
    expect(allText([blocks[3]!])).toBe("A|B|1|2");
  });

  it('danh sách việc cần làm (GFM): ô đánh dấu là trạng thái của mục, không thành dòng chữ "[ ]"', () => {
    const [list] = parseMarkdown("- [ ] Hỏi ý kiến hàng xóm\n- [x] Tổng kết");
    if (list?.type !== "list") throw new Error("không phải danh sách");
    expect(list.checks).toEqual([false, true]);
    expect(list.items.map(allText)).toEqual(["Hỏi ý kiến hàng xóm", "Tổng kết"]);
  });

  it("danh sách thường không có trạng thái đánh dấu", () => {
    const [list] = parseMarkdown("- một\n- hai");
    if (list?.type !== "list") throw new Error("không phải danh sách");
    expect(list.checks).toEqual([null, null]);
  });

  it("chuỗi rỗng thì không có khối nào", () => {
    expect(parseMarkdown("")).toEqual([]);
  });
});

describe("safeHref, decodeEntities", () => {
  it("chỉ nhận http, https, mailto", () => {
    expect(safeHref("https://a.vn")).toBe("https://a.vn");
    expect(safeHref("  http://a.vn ")).toBe("http://a.vn");
    expect(safeHref("mailto:lan@xom.vn")).toBe("mailto:lan@xom.vn");
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("JAVASCRIPT:alert(1)")).toBeNull();
    expect(safeHref("data:text/html,x")).toBeNull();
    expect(safeHref("/bai-viet/x")).toBeNull();
    expect(safeHref(undefined)).toBeNull();
  });

  it("thực thể lạ giữ nguyên, số ngoài phạm vi không lỗi", () => {
    expect(decodeEntities("&foo; &#x110000; &lt;b&gt;")).toBe("&foo; &#x110000; <b>");
  });
});
