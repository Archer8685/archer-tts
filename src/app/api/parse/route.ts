import { NextRequest, NextResponse } from "next/server";
import { parseFile } from "@/lib/parse";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "無效的上傳內容。" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "找不到上傳的檔案。" }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "檔案是空的。" }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "檔案過大，上限為 15 MB。" },
      { status: 413 },
    );
  }

  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const result = await parseFile(file.name, buf);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "檔案解析失敗。";
    console.error("[parse] failed:", message);
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
