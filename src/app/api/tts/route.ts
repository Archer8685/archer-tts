import { NextRequest, NextResponse } from "next/server";
import { synthesizeMp3, convertAudio, MIME } from "@/lib/edge";
import type { AudioFormat } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const FORMATS: AudioFormat[] = ["mp3", "wav", "m4a"];
const MAX_CHARS = 20000;

function clamp(n: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "無效的請求內容。" }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  const voice = typeof body.voice === "string" ? body.voice : "";
  const format = (
    FORMATS.includes(body.format as AudioFormat) ? body.format : "mp3"
  ) as AudioFormat;

  if (!text) {
    return NextResponse.json({ error: "請輸入要轉換的文字。" }, { status: 400 });
  }
  if (text.length > MAX_CHARS) {
    return NextResponse.json(
      { error: `文字長度上限為 ${MAX_CHARS} 字，目前為 ${text.length} 字。` },
      { status: 400 },
    );
  }
  if (!voice) {
    return NextResponse.json({ error: "請選擇一個語音。" }, { status: 400 });
  }

  const rate = clamp(Number(body.rate), 0.5, 2, 1);
  const pitch = clamp(Number(body.pitch), -50, 50, 0);
  const volume = clamp(Number(body.volume), -50, 50, 0);

  try {
    const mp3 = await synthesizeMp3(text, voice, { rate, pitch, volume });
    const audio = await convertAudio(mp3, format);

    const bytes = new Uint8Array(audio);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": MIME[format],
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "no-store",
        "X-Audio-Format": format,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "語音合成失敗。";
    console.error("[tts] failed:", message);
    return NextResponse.json(
      { error: `語音合成失敗：${message}` },
      { status: 502 },
    );
  }
}
