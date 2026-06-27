import { NextResponse } from "next/server";
import { listVoices } from "edge-tts-universal";
import { normalizeVoice, groupVoices } from "@/lib/voice-format";
import type { VoiceInfo } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Cache the voice catalogue for the server lifetime (it rarely changes).
let cache: { voices: VoiceInfo[]; ts: number } | null = null;
const TTL = 1000 * 60 * 60; // 1 hour

export async function GET() {
  try {
    if (!cache || Date.now() - cache.ts > TTL) {
      const raw = await listVoices();
      const voices = raw.map(normalizeVoice);
      cache = { voices, ts: Date.now() };
    }
    const groups = groupVoices(cache.voices);
    return NextResponse.json(
      { voices: cache.voices, groups, count: cache.voices.length },
      { headers: { "Cache-Control": "public, max-age=600" } },
    );
  } catch (err) {
    console.error("[voices] failed:", err);
    return NextResponse.json(
      { error: "無法取得語音清單，請稍後再試。" },
      { status: 502 },
    );
  }
}
