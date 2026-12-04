import { describe, expect, it } from "vitest";
import { generateSync } from "otplib";
import { slugifyBlogTitle } from "@/lib/blog";
import { SAMPLE_BLOG_POSTS } from "@/lib/blog-data";
import { computeReviewSummary } from "@/lib/reviews";
import {
  buildTotpUri,
  generateTotpSecret,
  verifyTotpCode,
} from "@/lib/totp";

describe("fase final: blog, reseñas y 2FA TOTP", () => {
  it("slugifyBlogTitle normaliza tildes y caracteres especiales", () => {
    expect(slugifyBlogTitle("Qué visitar en Chepén: ¡Guía 2026!")).toBe(
      "que-visitar-en-chepen-guia-2026"
    );
  });

  it("incluye exactamente 4 entradas de Guía de Chepén con los slugs requeridos", () => {
    expect(SAMPLE_BLOG_POSTS).toHaveLength(4);
    expect(SAMPLE_BLOG_POSTS.map((p) => p.slug)).toEqual([
      "que-hacer-en-chepen",
      "hotel-con-cochera-en-chepen",
      "fiestas-de-chepen",
      "como-llegar-a-san-jose-de-moro",
    ]);
    for (const post of SAMPLE_BLOG_POSTS) {
      expect(post.summary.length).toBeGreaterThan(10);
      expect(post.content.length).toBeGreaterThan(50);
    }
  });

  it("computeReviewSummary devuelve null cuando no hay reseñas y calcula el promedio cuando hay aprobadas", () => {
    expect(computeReviewSummary([])).toBeNull();
    expect(
      computeReviewSummary([
        {
          id: "r1",
          name: "Ana",
          rating: 5,
          comment: "Excelente descanso.",
          approved: true,
          ownerReply: null,
          ownerRepliedAt: null,
          createdAt: "2026-12-01T12:00:00Z",
        },
        {
          id: "r2",
          name: "Luis",
          rating: 4,
          comment: "Muy buena ubicación.",
          approved: true,
          ownerReply: null,
          ownerRepliedAt: null,
          createdAt: "2026-12-02T12:00:00Z",
        },
      ])
    ).toEqual({ count: 2, average: 4.5 });
  });

  it("verifica códigos TOTP válidos y rechaza códigos incorrectos o mal formados", () => {
    const secret = generateTotpSecret();
    const uri = buildTotpUri("propietario@bombonera.test", secret);
    expect(uri).toContain("otpauth://totp/");
    expect(uri).toContain(secret);

    const validToken = generateSync({ secret });
    expect(verifyTotpCode(validToken, secret)).toBe(true);
    expect(verifyTotpCode("000000", secret) && validToken !== "000000").toBe(
      false
    );
    expect(verifyTotpCode("abc", secret)).toBe(false);
    expect(verifyTotpCode("12345", secret)).toBe(false);
  });
});
