import { orderUserPair } from "./user-pair.js";

describe("orderUserPair", () => {
  it("cùng một cặp thì cho cùng một khóa, bất kể ai đứng trước", () => {
    expect(orderUserPair("lan", "minh")).toEqual({ userLowId: "lan", userHighId: "minh" });
    expect(orderUserPair("minh", "lan")).toEqual({ userLowId: "lan", userHighId: "minh" });
  });

  it("phân biệt hoa thường theo mã ký tự, không theo collation MySQL", () => {
    // "B" (66) đứng trước "a" (97); unicode_ci thì coi "a" < "B"
    expect(orderUserPair("aXyz", "BXyz")).toEqual({ userLowId: "BXyz", userHighId: "aXyz" });
  });

  it("không ghép một người với chính mình", () => {
    expect(() => orderUserPair("lan", "lan")).toThrow();
  });
});
