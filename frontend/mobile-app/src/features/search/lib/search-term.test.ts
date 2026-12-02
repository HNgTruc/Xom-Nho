import { LIMITS } from "@xom-nho/api";
import { describe, expect, it } from "vitest";
import { normalizeSearchTerm } from "./search-term";

describe("normalizeSearchTerm", () => {
  it("bỏ khoảng trắng đầu cuối, gộp khoảng trắng giữa các từ", () => {
    expect(normalizeSearchTerm("  bàn   tròn \n cuối tuần  ")).toBe("bàn tròn cuối tuần");
  });

  it("chỉ có khoảng trắng: rỗng, không tìm", () => {
    expect(normalizeSearchTerm(" \t\n ")).toBe("");
  });

  it("giữ nguyên dấu, đ/Đ và chữ hoa (backend tự bỏ dấu khi so)", () => {
    expect(normalizeSearchTerm("Đồ Ăn đường phố")).toBe("Đồ Ăn đường phố");
    expect(normalizeSearchTerm("do an")).toBe("do an");
  });

  it("chuỗi NFD giữ nguyên để backend chuẩn hóa", () => {
    const nfd = "bàn tròn".normalize("NFD");
    expect(normalizeSearchTerm(` ${nfd} `)).toBe(nfd);
  });

  it("cắt ở giới hạn của schema, không để khoảng trắng thừa ở cuối", () => {
    const long = `${"a".repeat(LIMITS.SEARCH_QUERY_MAX - 1)} bcd`;
    const term = normalizeSearchTerm(long);
    expect(term.length).toBeLessThanOrEqual(LIMITS.SEARCH_QUERY_MAX);
    expect(term).toBe("a".repeat(LIMITS.SEARCH_QUERY_MAX - 1));
  });

  it("ký tự đặc biệt giữ nguyên", () => {
    expect(normalizeSearchTerm("C++ & Next.js?")).toBe("C++ & Next.js?");
  });
});
