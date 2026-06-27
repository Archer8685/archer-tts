"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, AudioLines, AlertTriangle, Wand2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SourceInput } from "./SourceInput";
import { VoicePicker } from "./VoicePicker";
import { VoiceControls, DEFAULT_PARAMS, type VoiceParams } from "./VoiceControls";
import { AudioPlayer } from "./AudioPlayer";
import { DownloadMenu, type SynthesisSnapshot } from "./DownloadMenu";
import type { VoiceInfo, LocaleGroup } from "@/lib/types";

const MAX_CHARS = 20000;

/**
 * Pre-computed bars for the "synthesizing" equalizer. Values are derived
 * deterministically from the index (no Math.random at render → no SSR/client
 * hydration mismatch). A sine envelope makes the cluster fuller in the middle,
 * while per-bar duration + negative delay desynchronises the motion so it flows
 * organically instead of pulsing in lockstep.
 */
const WAVE_BARS = (() => {
  const COUNT = 64;
  const noise = (i: number, seed: number) => {
    const x = Math.sin((i + 1) * 12.9898 * seed + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return Array.from({ length: COUNT }, (_, i) => {
    const envelope = Math.sin((i / (COUNT - 1)) * Math.PI); // 0 → 1 → 0 arch
    return {
      height: Math.round(22 + envelope * 56 + noise(i, 1) * 16),
      duration: Number((0.85 + noise(i, 2) * 0.95).toFixed(2)),
      delay: Number((-noise(i, 3) * 1.8).toFixed(2)),
    };
  });
})();

interface Result {
  url: string;
  blob: Blob;
  snapshot: SynthesisSnapshot;
}

export function Studio() {
  const [groups, setGroups] = React.useState<LocaleGroup[]>([]);
  const [voicesLoading, setVoicesLoading] = React.useState(true);
  const [voicesError, setVoicesError] = React.useState<string | null>(null);

  const [text, setText] = React.useState("");
  const [voice, setVoice] = React.useState<VoiceInfo | null>(null);
  const [params, setParams] = React.useState<VoiceParams>(DEFAULT_PARAMS);

  const [synthesizing, setSynthesizing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<Result | null>(null);
  const prevUrl = React.useRef<string | null>(null);

  // Load voices once.
  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/voices");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "無法取得語音清單");
        if (!active) return;
        setGroups(data.groups as LocaleGroup[]);
        // Default to first voice of the first (priority) group.
        const first = (data.groups as LocaleGroup[])[0]?.voices?.[0] ?? null;
        setVoice(first);
      } catch (e) {
        if (active)
          setVoicesError(e instanceof Error ? e.message : "無法取得語音清單");
      } finally {
        if (active) setVoicesLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    return () => {
      if (prevUrl.current) URL.revokeObjectURL(prevUrl.current);
    };
  }, []);

  const canGenerate =
    !!voice && text.trim().length > 0 && text.length <= MAX_CHARS && !synthesizing;

  async function generate() {
    if (!voice || !text.trim()) return;
    setSynthesizing(true);
    setError(null);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.trim(),
          voice: voice.shortName,
          rate: params.rate,
          pitch: params.pitch,
          volume: params.volume,
          format: "mp3",
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "語音合成失敗");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (prevUrl.current) URL.revokeObjectURL(prevUrl.current);
      prevUrl.current = url;
      setResult({
        url,
        blob,
        snapshot: {
          text: text.trim(),
          voice: voice.shortName,
          rate: params.rate,
          pitch: params.pitch,
          volume: params.volume,
          label: voice.displayName,
        },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "語音合成失敗");
    } finally {
      setSynthesizing(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,380px)]">
      {/* Main column */}
      <div className="space-y-6">
        <Card>
          <CardHeader
            icon={<Wand2 className="h-4 w-4" />}
            title="輸入文字"
            subtitle="輸入文字或上傳文件，最長 20,000 字"
          />
          <SourceInput
            text={text}
            onTextChange={setText}
            maxChars={MAX_CHARS}
          />
        </Card>

        <ResultSection
          synthesizing={synthesizing}
          result={result}
          error={error}
        />
      </div>

      {/* Settings sidebar */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <Card className="space-y-6">
          <div className="space-y-3">
            <CardHeader
              icon={<AudioLines className="h-4 w-4" />}
              title="語音與聲音"
              subtitle="數百種各國 Neural 語音"
            />
            {voicesError ? (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{voicesError}</span>
              </div>
            ) : (
              <VoicePicker
                groups={groups}
                value={voice}
                onChange={setVoice}
                loading={voicesLoading}
              />
            )}
          </div>

          <div className="h-px bg-border" />

          <VoiceControls params={params} onChange={setParams} />

          <Button
            onClick={generate}
            disabled={!canGenerate}
            variant="gradient"
            size="lg"
            className="w-full"
          >
            {synthesizing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                生成中…
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                生成語音
              </>
            )}
          </Button>
          {text.length > MAX_CHARS && (
            <p className="-mt-3 text-center text-xs text-destructive">
              文字超過上限，請刪減後再試
            </p>
          )}
        </Card>
      </aside>
    </div>
  );
}

function ResultSection({
  synthesizing,
  result,
  error,
}: {
  synthesizing: boolean;
  result: Result | null;
  error: string | null;
}) {
  return (
    <AnimatePresence mode="wait">
      {synthesizing ? (
        <motion.div
          key="loading"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
        >
          <Card>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Loader2 className="h-4 w-4 animate-spin" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  正在生成高音質語音…
                </p>
                <p className="text-xs text-muted-foreground">
                  透過微軟 Edge Neural 引擎合成
                </p>
              </div>
            </div>
            <div className="mt-6 flex h-24 items-end justify-center gap-[3px]">
              {WAVE_BARS.map((bar, i) => (
                <div
                  key={i}
                  className="flex-1 origin-bottom rounded-full bg-[linear-gradient(180deg,hsl(var(--accent)/0.85),hsl(var(--primary)/0.65))] animate-[wave_1s_cubic-bezier(0.45,0,0.55,1)_infinite] motion-reduce:animate-none"
                  style={{
                    height: `${bar.height}%`,
                    animationDuration: `${bar.duration}s`,
                    animationDelay: `${bar.delay}s`,
                  }}
                />
              ))}
            </div>
            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full w-1/3 rounded-full bg-[linear-gradient(90deg,hsl(var(--primary)),hsl(var(--accent)),hsl(var(--primary)))] animate-[progress-indeterminate_1.5s_ease-in-out_infinite] motion-reduce:animate-none motion-reduce:w-1/2" />
            </div>
          </Card>
        </motion.div>
      ) : error ? (
        <motion.div
          key="error"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
        >
          <Card className="border-destructive/30">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  生成失敗
                </p>
                <p className="text-xs text-muted-foreground">{error}</p>
              </div>
            </div>
          </Card>
        </motion.div>
      ) : result ? (
        <motion.div
          key="result"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
        >
          <Card>
            <CardHeader
              icon={<AudioLines className="h-4 w-4" />}
              title="合成結果"
              subtitle={`${result.snapshot.label} · 線上試聽與下載`}
            />
            <AudioPlayer
              src={result.url}
              actions={
                <DownloadMenu
                  snapshot={result.snapshot}
                  mp3Blob={result.blob}
                />
              }
            />
          </Card>
        </motion.div>
      ) : (
        <motion.div
          key="empty"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <Card className="border-dashed">
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface-2 text-muted-foreground">
                <AudioLines className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-medium text-foreground">
                  尚未生成語音
                </p>
                <p className="text-xs text-muted-foreground">
                  輸入文字並點擊「生成語音」即可在此試聽與下載
                </p>
              </div>
            </div>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-border bg-card/60 p-6 shadow-xl shadow-black/5 backdrop-blur-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

function CardHeader({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </span>
      <div>
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
    </div>
  );
}
