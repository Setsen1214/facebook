// Minimal PNG reader for tests: 8-bit gray, RGB or RGBA, non-interlaced, all five filters.
// Returns RGBA pixels for a QR decoder (jsQR).
import { inflateSync } from "node:zlib";

const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 6: 4 };

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function unfilter(raw: Buffer, width: number, height: number, bpp: number): Buffer {
  const stride = width * bpp;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const type = raw[y * (stride + 1)]!;
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x]!;
      const a = x >= bpp ? out[y * stride + x - bpp]! : 0;
      const b = y > 0 ? out[(y - 1) * stride + x]! : 0;
      const c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp]! : 0;
      const pred = [0, a, b, (a + b) >> 1, paeth(a, b, c)][type];
      if (pred === undefined) throw new Error(`png: bad filter ${type}`);
      out[y * stride + x] = (v + pred) & 0xff;
    }
  }
  return out;
}

export function decodePngRgba(png: Buffer): { width: number; height: number; rgba: Uint8ClampedArray } {
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const depth = png[24];
  const bpp = CHANNELS[png[25]!];
  if (depth !== 8 || !bpp || png[28] !== 0) throw new Error("png: unsupported format");
  const idat: Buffer[] = [];
  for (let at = 8; at < png.length; ) {
    const len = png.readUInt32BE(at);
    if (png.toString("ascii", at + 4, at + 8) === "IDAT") idat.push(png.subarray(at + 8, at + 8 + len));
    at += len + 12;
  }
  const px = unfilter(inflateSync(Buffer.concat(idat)), width, height, bpp);
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const s = px.subarray(i * bpp, i * bpp + bpp);
    rgba.set(bpp === 1 ? [s[0]!, s[0]!, s[0]!, 255] : [s[0]!, s[1]!, s[2]!, bpp === 4 ? s[3]! : 255], i * 4);
  }
  return { width, height, rgba };
}
