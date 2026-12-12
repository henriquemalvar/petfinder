import { describe, expect, it } from "vitest";
import { buildQuery, safeRedirect } from "../utils";

describe("safeRedirect", () => {
  it("aceita rotas internas com query string", () => {
    expect(safeRedirect("/post?type=LOST")).toBe("/post?type=LOST");
    expect(safeRedirect("/profile")).toBe("/profile");
  });

  it("rejeita URLs externas, protocol-relative e barras invertidas", () => {
    expect(safeRedirect("https://evil.com")).toBe("/");
    expect(safeRedirect("//evil.com/path")).toBe("/");
    expect(safeRedirect("/\\evil.com")).toBe("/");
    expect(safeRedirect("  //evil.com")).toBe("/");
    expect(safeRedirect(null, "/home")).toBe("/home");
  });
});

describe("buildQuery", () => {
  it("ignora valores vazios ou undefined", () => {
    expect(buildQuery({ type: "LOST", search: "", page: 2, limit: undefined })).toBe(
      "?type=LOST&page=2",
    );
    expect(buildQuery({ search: undefined })).toBe("");
  });
});
