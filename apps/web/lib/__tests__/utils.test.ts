import { describe, expect, it } from "vitest";
import { buildQuery, formatPetType, safeRedirect } from "../utils";

describe("formatPetType", () => {
  it("traduz espécies em inglês do seed para português", () => {
    expect(formatPetType("DOG")).toBe("Cachorro");
    expect(formatPetType("cat")).toBe("Gato");
    expect(formatPetType("BIRD")).toBe("Pássaro");
  });

  it("preserva espécies já em português ou personalizadas", () => {
    expect(formatPetType("Cachorro")).toBe("Cachorro");
    expect(formatPetType("Coelho")).toBe("Coelho");
  });
});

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

  it("rejeita caminhos que viram URL externa depois de normalizados", () => {
    expect(safeRedirect("/.//evil.com")).toBe("/");
    expect(safeRedirect("/..//evil.com")).toBe("/");
    expect(safeRedirect("/a/..//evil.com")).toBe("/");
    expect(safeRedirect("/%2e//evil.com")).toBe("/");
    expect(safeRedirect("/./\\evil.com")).toBe("/");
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
