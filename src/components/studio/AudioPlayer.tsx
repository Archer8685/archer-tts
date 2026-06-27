"use client";

import * as React from "react";
import { Play, Pause, Volume2, VolumeX, RotateCcw } from "lucide-react";
import { cn, formatTime } from "@/lib/utils";

const BAR_COUNT = 72;

interface Props {
  src: string;
  /** Rendered on the right side of the control bar (e.g. download menu). */
  actions?: React.ReactNode;
}

/** Decode the audio into `BAR_COUNT` normalized peak heights for the waveform. */
async function computeWaveform(src: string): Promise<number[]> {
  const res = await fetch(src);
  const buf = await res.arrayBuffer();
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const ctx = new Ctx();
  try {
    const audio = await ctx.decodeAudioData(buf.slice(0));
    const data = audio.getChannelData(0);
    const block = Math.floor(data.length / BAR_COUNT) || 1;
    const peaks: number[] = [];
    let max = 0;
    for (let i = 0; i < BAR_COUNT; i++) {
      let sum = 0;
      const start = i * block;
      for (let j = 0; j < block; j++) {
        const v = data[start + j] || 0;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / block);
      peaks.push(rms);
      if (rms > max) max = rms;
    }
    return peaks.map((p) => (max > 0 ? Math.max(0.06, p / max) : 0.06));
  } finally {
    ctx.close();
  }
}

export function AudioPlayer({ src, actions }: Props) {
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const rafRef = React.useRef<number | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const [progress, setProgress] = React.useState(0); // 0..1
  const [current, setCurrent] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [muted, setMuted] = React.useState(false);
  const [bars, setBars] = React.useState<number[] | null>(null);

  // Decode waveform whenever the source changes.
  React.useEffect(() => {
    let cancelled = false;
    setBars(null);
    setProgress(0);
    setCurrent(0);
    computeWaveform(src)
      .then((peaks) => {
        if (!cancelled) setBars(peaks);
      })
      .catch(() => {
        if (!cancelled)
          setBars(Array.from({ length: BAR_COUNT }, () => 0.3));
      });
    return () => {
      cancelled = true;
    };
  }, [src]);

  // Smooth progress updates while playing.
  React.useEffect(() => {
    const tick = () => {
      const a = audioRef.current;
      if (a && a.duration) {
        setProgress(a.currentTime / a.duration);
        setCurrent(a.currentTime);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    if (playing) rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  function toggle() {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play();
    else a.pause();
  }

  function seekToRatio(ratio: number) {
    const a = audioRef.current;
    if (!a || !a.duration) return;
    a.currentTime = Math.max(0, Math.min(1, ratio)) * a.duration;
    setProgress(ratio);
  }

  function restart() {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = 0;
    a.play();
  }

  return (
    <div className="rounded-2xl border border-border bg-[linear-gradient(135deg,hsl(var(--surface)),hsl(var(--surface-2)))] p-5">
      <audio
        ref={audioRef}
        src={src}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(1);
        }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
      />

      {/* Waveform */}
      <Waveform
        bars={bars}
        progress={progress}
        playing={playing}
        onSeek={seekToRatio}
      />

      {/* Controls */}
      <div className="mt-5 flex items-center gap-4">
        <button
          onClick={toggle}
          className="group flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,hsl(var(--primary)),hsl(var(--accent)))] text-white shadow-lg shadow-primary/30 transition-transform hover:scale-105 active:scale-95"
          aria-label={playing ? "暫停" : "播放"}
        >
          {playing ? (
            <Pause className="h-5 w-5" fill="currentColor" />
          ) : (
            <Play className="h-5 w-5 translate-x-0.5" fill="currentColor" />
          )}
        </button>

        <button
          onClick={restart}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          aria-label="重新播放"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5 font-medium tabular-nums text-sm">
          <span className="text-foreground">{formatTime(current)}</span>
          <span className="text-muted-foreground">/</span>
          <span className="text-muted-foreground">{formatTime(duration)}</span>
        </div>

        <button
          onClick={() => {
            const a = audioRef.current;
            if (a) {
              a.muted = !a.muted;
              setMuted(a.muted);
            }
          }}
          className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          aria-label={muted ? "取消靜音" : "靜音"}
        >
          {muted ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>

        {actions}
      </div>
    </div>
  );
}

function Waveform({
  bars,
  progress,
  playing,
  onSeek,
}: {
  bars: number[] | null;
  progress: number;
  playing: boolean;
  onSeek: (ratio: number) => void;
}) {
  const ref = React.useRef<HTMLDivElement>(null);

  function handleClick(e: React.MouseEvent) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    onSeek((e.clientX - rect.left) / rect.width);
  }

  const display =
    bars ?? Array.from({ length: BAR_COUNT }, (_, i) => 0.25 + (i % 5) * 0.06);
  const loading = bars === null;

  return (
    <div
      ref={ref}
      onClick={handleClick}
      className="flex h-24 cursor-pointer items-center gap-[3px]"
    >
      {display.map((h, i) => {
        const played = i / display.length <= progress;
        return (
          <div
            key={i}
            className={cn(
              "flex-1 rounded-full transition-colors duration-150",
              loading
                ? "bg-muted-foreground/20"
                : played
                  ? "bg-[linear-gradient(180deg,hsl(var(--primary)),hsl(var(--accent)))]"
                  : "bg-muted-foreground/25",
              loading && playing && "animate-[wave_1.1s_ease-in-out_infinite]",
            )}
            style={{
              height: `${Math.max(6, h * 100)}%`,
              animationDelay: loading ? `${(i % 12) * 0.07}s` : undefined,
            }}
          />
        );
      })}
    </div>
  );
}
