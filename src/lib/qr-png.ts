import QRCode from "qrcode";

// QR code PNG through the maintained `qrcode` package (orchestrator decision 2).
// Error correction M, 4-module quiet zone, black on white, exact pixel width.

/** PNG bytes of a QR code for `text`, `sizePx` wide and high. */
export function qrPng(text: string, sizePx: number): Promise<Buffer> {
  return QRCode.toBuffer(text, {
    type: "png",
    errorCorrectionLevel: "M",
    margin: 4,
    width: sizePx,
    color: { dark: "#000000ff", light: "#ffffffff" },
  });
}
