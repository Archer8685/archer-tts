import mammoth from "mammoth";
import type { ParsedFileResult } from "../types";
import { decodeText } from "./txt";
import { parseTtx } from "./ttx";
import { parseLegacyDoc } from "./doc";

function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i + 1).toLowerCase();
}

function normalizeWhitespace(s: string): string {
  return s
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Dispatch a file buffer to the right parser based on its extension. */
export async function parseFile(
  fileName: string,
  buf: Buffer,
): Promise<ParsedFileResult> {
  const ext = extOf(fileName);

  if (ext === "txt" || ext === "md" || ext === "csv") {
    const { text, encoding } = decodeText(buf);
    return {
      fileName,
      kind: "txt",
      text: normalizeWhitespace(text),
      charCount: text.length,
      encoding,
    };
  }

  if (ext === "docx") {
    const { value } = await mammoth.extractRawText({ buffer: buf });
    const text = normalizeWhitespace(value);
    return { fileName, kind: "docx", text, charCount: text.length };
  }

  if (ext === "ttx") {
    const { text: raw } = decodeText(buf);
    const text = normalizeWhitespace(parseTtx(raw));
    return { fileName, kind: "ttx", text, charCount: text.length };
  }

  if (ext === "doc") {
    const { text: raw, warning } = await parseLegacyDoc(buf);
    const text = normalizeWhitespace(raw);
    return {
      fileName,
      kind: "doc",
      text,
      charCount: text.length,
      warning,
    };
  }

  throw new Error(`不支援的檔案格式：.${ext}`);
}

export const ACCEPTED_EXTENSIONS = [".txt", ".docx", ".doc", ".ttx"] as const;
