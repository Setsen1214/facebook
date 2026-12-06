// Generated placeholder images (AC-M6-19): solid-plus-pattern PNGs built in code, never
// photographs. Uses only node:zlib (deflate + crc32), no image dependency.
import { crc32, deflateSync } from "node:zlib";

const PALETTE: [number, number, number][] = [
  [37, 99, 235], [22, 163, 74], [234, 88, 12], [147, 51, 234], [219, 39, 119],
  [8, 145, 178], [202, 138, 4], [71, 85, 105], [225, 29, 72], [13, 148, 136],
];

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
}

/** Square RGB PNG: base colour from `seed`, with stripes, checks or dots by `seed`. */
export function patternPng(seed: number, size = 96): Buffer {
  const base = PALETTE[Math.abs(seed) % PALETTE.length]!;
  const light = base.map((c) => Math.round(c + (255 - c) * 0.55)) as [number, number, number];
  const kind = Math.abs(seed >> 3) % 3;
  const step = 8 + (Math.abs(seed) % 4) * 4;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1);
    raw[row] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const on = kind === 0 ? Math.floor((x + y) / step) % 2 === 0
        : kind === 1 ? (Math.floor(x / step) + Math.floor(y / step)) % 2 === 0
        : (x % step) ** 2 + (y % step) ** 2 < (step / 3) ** 2;
      const c = on ? light : base;
      raw.set(c, row + 1 + x * 3);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8-bit, RGB, deflate, no filter, no interlace
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", header), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

/** Uploads a generated PNG; returns the object path. */
export async function uploadPng(
  storage: { from: (b: string) => { upload: (p: string, d: Buffer, o: object) => PromiseLike<{ error: { message: string } | null }> } },
  bucket: string, path: string, seed: number,
): Promise<string> {
  const { error } = await storage.from(bucket).upload(path, patternPng(seed), { contentType: "image/png", upsert: true });
  if (error) throw new Error(`upload ${bucket}: ${error.message}`);
  return path;
}
