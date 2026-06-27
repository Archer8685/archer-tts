import iconv from "iconv-lite";

function isValidUtf8(buf: Buffer): boolean {
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(buf);
    return true;
  } catch {
    return false;
  }
}

/**
 * Decode a text buffer, auto-detecting common encodings used in Traditional
 * Chinese documents: UTF-8 (with/without BOM), UTF-16, and legacy Big5.
 */
export function decodeText(buf: Buffer): { text: string; encoding: string } {
  // BOM sniffing
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return { text: buf.subarray(3).toString("utf8"), encoding: "UTF-8 (BOM)" };
  }
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return { text: iconv.decode(buf, "utf-16le"), encoding: "UTF-16 LE" };
  }
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    return { text: iconv.decode(buf, "utf-16be"), encoding: "UTF-16 BE" };
  }

  if (isValidUtf8(buf)) {
    return { text: buf.toString("utf8"), encoding: "UTF-8" };
  }

  // Fall back to Big5 (most common legacy zh-TW encoding); GB18030 as backup.
  const big5 = iconv.decode(buf, "big5");
  const replacementsBig5 = (big5.match(/�/g) ?? []).length;
  if (replacementsBig5 / Math.max(big5.length, 1) < 0.02) {
    return { text: big5, encoding: "Big5" };
  }
  const gb = iconv.decode(buf, "gb18030");
  return { text: gb, encoding: "GB18030" };
}
