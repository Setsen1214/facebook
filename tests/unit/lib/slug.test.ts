import { describe, expect, it } from "vitest";
import { outletSlug, slugBase } from "@/lib/slug";

describe("outlet slugs", () => {
  it("transliterates Mongolian Cyrillic and keeps the DB slug pattern", () => {
    expect(slugBase("Өдрийн сонин")).toBe("udriin-sonin");
    expect(slugBase("Хүүхдийн Цаг 24")).toBe("khuukhdiin-tsag-24");
    expect(slugBase("!!!")).toBe("outlet");
    const slug = outletSlug("Үнэн мэдээ", "A1B2C3D4");
    expect(slug).toBe("unen-medee-a1b2c3");
    expect(slug).toMatch(/^[a-z0-9-]{2,60}$/);
    expect(outletSlug("x".repeat(100), "ffffff").length).toBeLessThanOrEqual(60);
  });
});
