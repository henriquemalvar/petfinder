import { describe, expect, it } from "vitest";
import {
  buildQuery,
  formatPetType,
  isSafeNextImageSrc,
  isValidUuid,
  safeRedirect,
} from "../utils";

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

describe("isValidUuid e isSafeNextImageSrc", () => {
  it("valida UUIDs estritamente e rejeita dot-segments", () => {
    expect(isValidUuid("123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    expect(isValidUuid("..")).toBe(false);
    expect(isValidUuid("../posts")).toBe(false);
  });

  it("aceita apenas hosts de imagem permitidos no next.config sem porta ou credenciais", () => {
    expect(isSafeNextImageSrc("https://res.cloudinary.com/demo/image/upload/v1/petfinder/a.jpg")).toBe(true);
    expect(isSafeNextImageSrc("https://images.unsplash.com/photo-1")).toBe(true);
    expect(isSafeNextImageSrc("https://example.com/evil.jpg")).toBe(false);
    expect(isSafeNextImageSrc("http://res.cloudinary.com/a.jpg")).toBe(false);
    expect(isSafeNextImageSrc("https://images.unsplash.com:8443/photo-1")).toBe(false);
    expect(isSafeNextImageSrc("https://.cloudinary.com/a.jpg")).toBe(false);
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
