import { lexer, type Token, type Tokens } from "marked";

/**
 * Markdown của người dùng cho app (chốt 2026-12-01: `marked` chỉ để tách cú pháp, app tự vẽ). Cùng nguyên tắc an
 * toàn với web (docs/quyet-dinh/0003-hien-thi-markdown.md):
 * - Không có HTML nào được hiển thị: thẻ HTML thô (trong dòng hay cả khối) bị bỏ, chỉ giữ chữ bên trong.
 * - Liên kết chỉ nhận `http(s):` và `mailto:`; còn lại (`javascript:`, `data:`, đường dẫn tương đối) thành chữ thường.
 * - Ảnh trong Markdown không tải về: hiện thành liên kết mang chữ thay thế (alt).
 * Kết quả là một cây đơn giản (`MdBlock`, `MdInline`) để `MarkdownView` vẽ bằng Text/View; loại token lạ thành chữ.
 */
export type MdInline =
  | { type: "text"; text: string }
  | { type: "strong" | "em" | "del"; children: MdInline[] }
  | { type: "code"; text: string }
  | { type: "link"; href: string | null; children: MdInline[] }
  | { type: "break" };

export type MdBlock =
  | { type: "heading"; level: 1 | 2 | 3; children: MdInline[] }
  | { type: "paragraph"; children: MdInline[] }
  | {
      type: "list";
      ordered: boolean;
      start: number;
      items: MdBlock[][];
      /** Danh sách việc cần làm (GFM `- [ ]`): đã đánh dấu chưa; mục thường là `null` */
      checks: (boolean | null)[];
    }
  | { type: "blockquote"; children: MdBlock[] }
  | { type: "code"; text: string }
  | { type: "hr" }
  | { type: "table"; header: MdInline[][]; rows: MdInline[][][] };

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** Giải mã thực thể HTML trong chữ (`&amp;`, `&#39;`, `&#x1F600;`); thực thể lạ giữ nguyên. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] === "#") {
      const code =
        body[1] === "x" || body[1] === "X"
          ? parseInt(body.slice(2), 16)
          : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

/** Bỏ mọi thẻ HTML, giữ chữ bên trong. */
function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ""));
}

/** Chỉ nhận liên kết `http(s):` và `mailto:`; còn lại trả `null` (hiện thành chữ thường). */
export function safeHref(href: string | undefined | null): string | null {
  const value = href?.trim() ?? "";
  return /^(https?:\/\/|mailto:)/i.test(value) ? value : null;
}

function text(value: string): MdInline {
  return { type: "text", text: decodeEntities(value) };
}

function toInlines(tokens: Token[] | undefined): MdInline[] {
  const out: MdInline[] = [];
  for (const token of tokens ?? []) {
    switch (token.type) {
      case "text":
      case "escape": {
        const t = token as Tokens.Text;
        if (t.tokens && t.tokens.length > 0) out.push(...toInlines(t.tokens));
        else out.push(text(t.text));
        break;
      }
      case "strong":
      case "em":
      case "del":
        out.push({ type: token.type, children: toInlines((token as Tokens.Strong).tokens) });
        break;
      case "codespan":
        out.push({ type: "code", text: decodeEntities((token as Tokens.Codespan).text) });
        break;
      case "br":
        out.push({ type: "break" });
        break;
      case "link": {
        const link = token as Tokens.Link;
        out.push({ type: "link", href: safeHref(link.href), children: toInlines(link.tokens) });
        break;
      }
      case "image": {
        const image = token as Tokens.Image;
        const label = image.text.trim() || "Ảnh";
        out.push({ type: "link", href: safeHref(image.href), children: [text(label)] });
        break;
      }
      case "html": {
        // Thẻ HTML trong dòng (`<i>`, `<script>`): bỏ thẻ, chữ giữa hai thẻ là token text riêng nên vẫn còn
        const stripped = stripTags((token as Tokens.HTML).text);
        if (stripped) out.push({ type: "text", text: stripped });
        break;
      }
      default: {
        const raw = (token as Tokens.Generic).text ?? (token as Tokens.Generic).raw ?? "";
        if (raw) out.push(text(String(raw)));
      }
    }
  }
  return out;
}

function toBlocks(tokens: Token[]): MdBlock[] {
  const out: MdBlock[] = [];
  for (const token of tokens) {
    switch (token.type) {
      case "space":
      case "def":
      // Ô đánh dấu của danh sách việc cần làm: đã thành `checks` của danh sách
      case "checkbox":
        break;
      case "heading": {
        const heading = token as Tokens.Heading;
        const level = Math.min(Math.max(heading.depth, 1), 3) as 1 | 2 | 3;
        out.push({ type: "heading", level, children: toInlines(heading.tokens) });
        break;
      }
      case "paragraph":
        out.push({ type: "paragraph", children: toInlines((token as Tokens.Paragraph).tokens) });
        break;
      case "text": {
        // Chữ trong mục danh sách gọn (không có dòng trống) là token "text" cấp khối
        const t = token as Tokens.Text;
        out.push({ type: "paragraph", children: t.tokens ? toInlines(t.tokens) : [text(t.text)] });
        break;
      }
      case "list": {
        const list = token as Tokens.List;
        out.push({
          type: "list",
          ordered: list.ordered,
          start: typeof list.start === "number" ? list.start : 1,
          items: list.items.map((item) => toBlocks(item.tokens)),
          checks: list.items.map((item) => (item.task ? Boolean(item.checked) : null)),
        });
        break;
      }
      case "blockquote":
        out.push({ type: "blockquote", children: toBlocks((token as Tokens.Blockquote).tokens) });
        break;
      case "code":
        out.push({ type: "code", text: (token as Tokens.Code).text });
        break;
      case "hr":
        out.push({ type: "hr" });
        break;
      case "table": {
        const table = token as Tokens.Table;
        out.push({
          type: "table",
          header: table.header.map((cell) => toInlines(cell.tokens)),
          rows: table.rows.map((row) => row.map((cell) => toInlines(cell.tokens))),
        });
        break;
      }
      case "html": {
        // Khối HTML thô: chỉ giữ chữ, thành một đoạn
        const stripped = stripTags((token as Tokens.HTML).text).trim();
        if (stripped) out.push({ type: "paragraph", children: [{ type: "text", text: stripped }] });
        break;
      }
      default: {
        const raw = (token as Tokens.Generic).text ?? (token as Tokens.Generic).raw ?? "";
        if (String(raw).trim()) out.push({ type: "paragraph", children: [text(String(raw))] });
      }
    }
  }
  return out;
}

/** Tách Markdown thành cây khối để vẽ. Lỗi bất ngờ khi tách: trả cả bài thành các đoạn chữ thường. */
export function parseMarkdown(source: string): MdBlock[] {
  try {
    return toBlocks(lexer(source, { gfm: true }));
  } catch {
    return source
      .split(/\n{2,}/)
      .filter((part) => part.trim())
      .map((part) => ({ type: "paragraph", children: [{ type: "text", text: part }] }));
  }
}

/** Chữ thuần của một dãy inline (nhãn trình đọc màn hình, chữ trong bảng). */
export function inlineText(nodes: MdInline[]): string {
  return nodes
    .map((node) => {
      if (node.type === "text" || node.type === "code") return node.text;
      if (node.type === "break") return "\n";
      return inlineText(node.children);
    })
    .join("");
}
