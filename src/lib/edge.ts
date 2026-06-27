import { Communicate } from "edge-tts-universal";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AudioFormat } from "./types";

export interface ProsodyInput {
  rate: number; // 0.5 .. 2.0  (1 = normal)
  pitch: number; // -50 .. 50 Hz
  volume: number; // -50 .. 50 %
}

/** Convert UI numbers into the "+10%", "+5Hz" strings Edge TTS expects. */
export function toProsodyStrings({ rate, pitch, volume }: ProsodyInput) {
  const ratePct = Math.round((rate - 1) * 100);
  return {
    rate: `${ratePct >= 0 ? "+" : ""}${ratePct}%`,
    pitch: `${pitch >= 0 ? "+" : ""}${Math.round(pitch)}Hz`,
    volume: `${volume >= 0 ? "+" : ""}${Math.round(volume)}%`,
  };
}

/**
 * Synthesize text to an MP3 buffer using Microsoft Edge's online neural TTS.
 * `Communicate` transparently splits long input into multiple websocket
 * requests, so documents of arbitrary length are supported.
 */
export async function synthesizeMp3(
  text: string,
  voice: string,
  prosody: ProsodyInput,
): Promise<Buffer> {
  const p = toProsodyStrings(prosody);
  const communicate = new Communicate(text, {
    voice,
    rate: p.rate,
    pitch: p.pitch,
    volume: p.volume,
    connectionTimeout: 20000,
  });

  const chunks: Buffer[] = [];
  for await (const chunk of communicate.stream()) {
    if (chunk.type === "audio" && chunk.data) {
      chunks.push(Buffer.from(chunk.data));
    }
  }
  if (chunks.length === 0) {
    throw new Error("No audio received from Edge TTS");
  }
  return Buffer.concat(chunks);
}

export const MIME: Record<AudioFormat, string> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
};

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", args, { windowsHide: true });
    let stderr = "";
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-500)}`));
    });
  });
}

/**
 * Transcode the source MP3 into the requested container/codec.
 *  - mp3 : passthrough (native Edge output)
 *  - wav : 16-bit PCM, lossless container
 *  - m4a : AAC ~192kbps, high quality / small size
 */
export async function convertAudio(
  mp3: Buffer,
  format: AudioFormat,
): Promise<Buffer> {
  if (format === "mp3") return mp3;

  const dir = await mkdtemp(join(tmpdir(), "ttsx-"));
  const inPath = join(dir, "in.mp3");
  const outPath = join(dir, `out.${format}`);
  try {
    await writeFile(inPath, mp3);
    const args =
      format === "wav"
        ? ["-y", "-hide_banner", "-loglevel", "error", "-i", inPath, "-acodec", "pcm_s16le", outPath]
        : ["-y", "-hide_banner", "-loglevel", "error", "-i", inPath, "-c:a", "aac", "-b:a", "192k", outPath];
    await runFfmpeg(args);
    return await readFile(outPath);
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
