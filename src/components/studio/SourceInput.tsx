"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FileText,
  Upload,
  Type,
  Loader2,
  X,
  AlertTriangle,
  CheckCircle2,
  FileType2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AutoTextarea } from "@/components/ui/auto-textarea";
import { Skeleton } from "@/components/ui/skeleton";
import type { ParsedFileResult } from "@/lib/types";

type Mode = "text" | "file";

const ACCEPT = ".txt,.docx,.doc,.ttx,.md,.csv";

interface Props {
  text: string;
  onTextChange: (text: string) => void;
  maxChars: number;
}

const KIND_LABEL: Record<string, string> = {
  txt: "純文字",
  docx: "Word 文件",
  doc: "舊版 Word",
  ttx: "Trados 標籤檔",
};

export function SourceInput({ text, onTextChange, maxChars }: Props) {
  const [mode, setMode] = React.useState<Mode>("text");
  const [dragging, setDragging] = React.useState(false);
  const [parsing, setParsing] = React.useState(false);
  const [parsed, setParsed] = React.useState<ParsedFileResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const over = text.length > maxChars;

  async function handleFile(file: File) {
    setError(null);
    setParsing(true);
    setParsed(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/parse", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "檔案解析失敗");
      const result = data as ParsedFileResult;
      setParsed(result);
      onTextChange(result.text);
      if (!result.text.trim()) {
        setError("未能從檔案中擷取到任何文字。");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "檔案解析失敗");
    } finally {
      setParsing(false);
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  function reset() {
    setParsed(null);
    setError(null);
    onTextChange("");
  }

  return (
    <div className="space-y-4">
      {/* Mode switch */}
      <div className="flex items-center gap-1 rounded-xl border border-border bg-surface-2/50 p-1 w-fit">
        {(
          [
            { id: "text", label: "純文字", icon: Type },
            { id: "file", label: "上傳檔案", icon: Upload },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setMode(id)}
            className={cn(
              "relative flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
              mode === id
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {mode === id && (
              <motion.span
                layoutId="mode-pill"
                className="absolute inset-0 rounded-lg bg-card border border-border shadow-sm"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
            <Icon className="relative z-10 h-4 w-4" />
            <span className="relative z-10">{label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {mode === "text" ? (
          <motion.div
            key="text"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <TextArea
              text={text}
              onTextChange={onTextChange}
              maxChars={maxChars}
              over={over}
            />
          </motion.div>
        ) : (
          <motion.div
            key="file"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
          >
            {parsing ? (
              <ParsingSkeleton />
            ) : parsed ? (
              <PreviewBlock
                parsed={parsed}
                text={text}
                onTextChange={onTextChange}
                onReset={reset}
                maxChars={maxChars}
                over={over}
              />
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                onClick={() => inputRef.current?.click()}
                className={cn(
                  "group relative flex cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed px-6 py-16 text-center transition-all",
                  dragging
                    ? "border-primary bg-primary/5 scale-[1.01]"
                    : "border-border hover:border-primary/50 hover:bg-surface-2/40",
                )}
              >
                <div
                  className={cn(
                    "flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-surface-2 transition-all",
                    dragging && "scale-110 border-primary/40 bg-primary/10",
                  )}
                >
                  <Upload
                    className={cn(
                      "h-7 w-7 transition-colors",
                      dragging ? "text-primary" : "text-muted-foreground",
                    )}
                  />
                </div>
                <div>
                  <p className="text-base font-medium text-foreground">
                    拖曳檔案到這裡，或點擊選擇
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    支援 .txt · .docx · .doc · .ttx（自動偵測編碼）
                  </p>
                </div>
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPT}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                    e.target.value = "";
                  }}
                />
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TextArea({
  text,
  onTextChange,
  maxChars,
  over,
}: {
  text: string;
  onTextChange: (t: string) => void;
  maxChars: number;
  over: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface-2/40 p-5 transition-colors focus-within:border-primary/40 focus-within:bg-surface-2/60">
      <AutoTextarea
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder="在此輸入或貼上文字，AI 將為您朗讀…"
        maxRows={14}
        className="min-h-[160px]"
      />
      <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3">
        <span className="text-xs text-muted-foreground">
          支援多段落 · 中英混合
        </span>
        <span
          className={cn(
            "text-xs tabular-nums",
            over ? "text-destructive font-medium" : "text-muted-foreground",
          )}
        >
          {text.length.toLocaleString()} / {maxChars.toLocaleString()}
        </span>
      </div>
    </div>
  );
}

function PreviewBlock({
  parsed,
  text,
  onTextChange,
  onReset,
  maxChars,
  over,
}: {
  parsed: ParsedFileResult;
  text: string;
  onTextChange: (t: string) => void;
  onReset: () => void;
  maxChars: number;
  over: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-2/60 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FileType2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">
              {parsed.fileName}
            </p>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{KIND_LABEL[parsed.kind] ?? parsed.kind}</span>
              {parsed.encoding && (
                <>
                  <span className="text-border">·</span>
                  <span>{parsed.encoding}</span>
                </>
              )}
              <span className="text-border">·</span>
              <span className="inline-flex items-center gap-1 text-success">
                <CheckCircle2 className="h-3 w-3" />
                {parsed.charCount.toLocaleString()} 字
              </span>
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onReset}>
          <X className="h-4 w-4" />
          重新上傳
        </Button>
      </div>

      {parsed.warning && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-500 dark:text-amber-400">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{parsed.warning}</span>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-surface-2/40 p-5 transition-colors focus-within:border-primary/40">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <FileText className="h-3.5 w-3.5" />
          解析預覽 — 可在轉換前微調文字
        </div>
        <AutoTextarea
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          maxRows={14}
          className="min-h-[140px]"
        />
        <div className="mt-3 flex items-center justify-end border-t border-border/60 pt-3">
          <span
            className={cn(
              "text-xs tabular-nums",
              over ? "text-destructive font-medium" : "text-muted-foreground",
            )}
          >
            {text.length.toLocaleString()} / {maxChars.toLocaleString()}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

function ParsingSkeleton() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/60 px-4 py-3">
        <Skeleton className="h-10 w-10 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
      </div>
      <div className="space-y-2.5 rounded-2xl border border-border bg-surface-2/40 p-5">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-[92%]" />
        <Skeleton className="h-3.5 w-[97%]" />
        <Skeleton className="h-3.5 w-[80%]" />
        <Skeleton className="h-3.5 w-[88%]" />
      </div>
    </div>
  );
}
