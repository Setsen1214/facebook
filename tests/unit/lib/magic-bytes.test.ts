import { describe, expect, it } from "vitest";
import { fitWithin } from "@/lib/image-compress";
import { detectImageKind } from "@/lib/magic-bytes";

const bytes = (...b: number[]) => new Uint8Array(b);
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

// AC-M1-31: only real JPEG, PNG and WebP signatures pass.
describe("detectImageKind", () => {
  it("detects JPEG, PNG and WebP", () => {
    expect(detectImageKind(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0))).toBe("jpeg");
    expect(detectImageKind(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe("png");
    expect(detectImageKind(bytes(...ascii("RIFF"), 1, 2, 3, 4, ...ascii("WEBPVP8 ")))).toBe("webp");
  });

  it("rejects text, PDF, GIF, empty and truncated input", () => {
    expect(detectImageKind(bytes(...ascii("hello world")))).toBeNull();
    expect(detectImageKind(bytes(...ascii("%PDF-1.7")))).toBeNull();
    expect(detectImageKind(bytes(...ascii("GIF89a")))).toBeNull();
    expect(detectImageKind(bytes())).toBeNull();
    expect(detectImageKind(bytes(0xff, 0xd8))).toBeNull();
    expect(detectImageKind(bytes(...ascii("RIFF"), 1, 2, 3, 4, ...ascii("WAVE")))).toBeNull();
  });
});

describe("fitWithin", () => {
  it("keeps small images and scales the longest side to 1600", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(1000, 3200)).toEqual({ width: 500, height: 1600 });
  });
});
