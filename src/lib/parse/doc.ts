import WordExtractor from "word-extractor";

const extractor = new WordExtractor();

/**
 * Remove Word's C0 control marks (field codes, cell separators, etc.) while
 * preserving normal text, spaces, tabs and newlines. Vertical-tab (0x0B) and
 * form-feed (0x0C) are line/cell breaks, so they become newlines.
 */
function cleanControls(input: string): string {
  let out = "";
  for (const ch of input) {
    const code = ch.charCodeAt(0);
    if (code === 11 || code === 12) {
      out += "\n";
    } else if (code < 32 && code !== 9 && code !== 10 && code !== 13) {
      // drop other control chars (keep tab/newline/carriage-return)
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Extract text from a legacy binary .doc (Word 97-2003 / OLE2 compound file).
 *
 * `word-extractor` parses the OLE2 structure, the Word FIB and the piece table
 * to recover clean body text — far more reliable than scanning the raw bytes,
 * which only yields garbage from the compound-document tables.
 */
export async function parseLegacyDoc(
  buf: Buffer,
): Promise<{ text: string; warning?: string }> {
  try {
    const doc = await extractor.extract(buf);
    const text = cleanControls(doc.getBody() ?? "")
      .replace(/\r\n?/g, "\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    if (!text) {
      return {
        text: "",
        warning:
          "未能從此 .doc 檔擷取到文字內容，建議於 Word 另存為 .docx 後再上傳。",
      };
    }
    return { text };
  } catch {
    return {
      text: "",
      warning:
        ".doc 檔解析失敗（可能為損毀或極舊版格式），建議另存為 .docx 後再試。",
    };
  }
}
