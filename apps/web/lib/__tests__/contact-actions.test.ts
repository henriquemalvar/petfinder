import { describe, expect, it } from "vitest";
import { normalizeInstagramUrl, normalizeWhatsappUrl } from "../contact-links";

describe("normalizeWhatsappUrl", () => {
  it("adiciona DDI 55 para números brasileiros sem código do país, inclusive DDD 55", () => {
    expect(normalizeWhatsappUrl("31999998888")).toBe("https://wa.me/5531999998888");
    expect(normalizeWhatsappUrl("(31) 99999-8888")).toBe("https://wa.me/5531999998888");
    expect(normalizeWhatsappUrl("(55) 99999-8888")).toBe("https://wa.me/5555999998888");
  });

  it("mantém números que já possuem DDI 55", () => {
    expect(normalizeWhatsappUrl("+55 31 99999-8888")).toBe("https://wa.me/5531999998888");
  });

  it("adiciona DDI 55 para números com DDD 55", () => {
    expect(normalizeWhatsappUrl("(55) 99999-8888")).toBe("https://wa.me/5555999998888");
    expect(normalizeWhatsappUrl("55 3222-1234")).toBe("https://wa.me/555532221234");
  });

  it("retorna null quando não há dígitos suficientes", () => {
    expect(normalizeWhatsappUrl("---")).toBeNull();
    expect(normalizeWhatsappUrl("123")).toBeNull();
  });
});

describe("normalizeInstagramUrl", () => {
  it("normaliza handle simples, com arroba ou URL completa com query string", () => {
    expect(normalizeInstagramUrl("@joaosilva")).toBe("https://instagram.com/joaosilva");
    expect(normalizeInstagramUrl("joaosilva")).toBe("https://instagram.com/joaosilva");
    expect(normalizeInstagramUrl("https://www.instagram.com/joaosilva/")).toBe(
      "https://instagram.com/joaosilva",
    );
    expect(normalizeInstagramUrl("https://www.instagram.com/joaosilva?igsh=abc123")).toBe(
      "https://instagram.com/joaosilva",
    );
  });

  it("retorna null para entrada vazia", () => {
    expect(normalizeInstagramUrl("   ")).toBeNull();
    expect(normalizeInstagramUrl("@")).toBeNull();
  });
});
