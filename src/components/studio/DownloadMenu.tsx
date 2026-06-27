"use client";

import * as React from "react";
import { Download, ChevronDown, Loader2, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import type { AudioFormat } from "@/lib/types";

export interface SynthesisSnapshot {
  text: string;
  voice: string;
  rate: number;
  pitch: number;
  volume: number;
  label: string; // for filename
}

interface Props {
  snapshot: SynthesisSnapshot;
  /** The already-synthesized MP3 blob, reused for instant MP3 download. */
  mp3Blob: Blob;
}

const FORMATS: { id: AudioFormat; label: string; desc: string }[] = [
  { id: "mp3", label: "MP3", desc: "原生格式 · 通用相容" },
  { id: "wav", label: "WAV", desc: "無損 PCM · 最高品質" },
  { id: "m4a", label: "M4A", desc: "AAC 高壓縮 · 體積最小" },
];

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function DownloadMenu({ snapshot, mp3Blob }: Props) {
  const [busy, setBusy] = React.useState<AudioFormat | null>(null);
  const [done, setDone] = React.useState<AudioFormat | null>(null);

  function fileName(fmt: AudioFormat) {
    const stamp = new Date().toISOString().slice(0, 10);
    const safe = snapshot.label.replace(/[^\w一-鿿-]+/g, "") || "voice";
    return `archertts-${safe}-${stamp}.${fmt}`;
  }

  async function download(fmt: AudioFormat) {
    if (busy) return;
    setBusy(fmt);
    try {
      if (fmt === "mp3") {
        triggerDownload(mp3Blob, fileName("mp3"));
      } else {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...snapshot, format: fmt }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "下載失敗");
        }
        const blob = await res.blob();
        triggerDownload(blob, fileName(fmt));
      }
      setDone(fmt);
      setTimeout(() => setDone(null), 1500);
    } catch (e) {
      console.error(e);
      alert(e instanceof Error ? e.message : "下載失敗");
    } finally {
      setBusy(null);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="gradient" className="shrink-0">
          <Download className="h-4 w-4" />
          下載
          <ChevronDown className="h-4 w-4 opacity-80" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>選擇下載格式</DropdownMenuLabel>
        {FORMATS.map((f) => (
          <DropdownMenuItem
            key={f.id}
            onSelect={(e) => {
              e.preventDefault();
              download(f.id);
            }}
          >
            <span className="flex h-8 w-12 items-center justify-center rounded-md bg-surface-2 text-xs font-bold text-primary">
              {f.label}
            </span>
            <span className="flex-1">
              <span className="block text-sm font-medium text-foreground">
                {f.label}
              </span>
              <span className="block text-xs text-muted-foreground">
                {f.desc}
              </span>
            </span>
            {busy === f.id ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            ) : done === f.id ? (
              <Check className="h-4 w-4 text-success" />
            ) : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
