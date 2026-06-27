"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  ChevronDown,
  Check,
  Mic2,
  Loader2,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { VoiceInfo, LocaleGroup } from "@/lib/types";

interface Props {
  groups: LocaleGroup[];
  value: VoiceInfo | null;
  onChange: (v: VoiceInfo) => void;
  loading?: boolean;
}

type Gender = "all" | "Female" | "Male";

const STYLE_CHIPS: { label: string; tags: string[] }[] = [
  { label: "商務專業", tags: ["Professional", "Authority", "Confident", "Rational"] },
  { label: "溫柔親切", tags: ["Warm", "Caring", "Comfort", "Pleasant", "Sincere", "Considerate"] },
  { label: "開朗活潑", tags: ["Cheerful", "Lively", "Bright", "Sunshine", "Positive"] },
  { label: "友善自然", tags: ["Friendly", "Approachable", "Casual", "Conversation", "Conversational"] },
  { label: "新聞播報", tags: ["News", "Clear", "Authority"] },
  { label: "說故事", tags: ["Novel"] },
];

function genderLabel(g: "Male" | "Female") {
  return g === "Female" ? "女聲" : "男聲";
}

export function VoicePicker({ groups, value, onChange, loading }: Props) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [gender, setGender] = React.useState<Gender>("all");
  const [style, setStyle] = React.useState<string | null>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    function onDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", onDown);
      setTimeout(() => searchRef.current?.focus(), 50);
    }
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const styleTags = React.useMemo(
    () => STYLE_CHIPS.find((c) => c.label === style)?.tags ?? null,
    [style],
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const out: LocaleGroup[] = [];
    for (const group of groups) {
      const voices = group.voices.filter((v) => {
        if (gender !== "all" && v.gender !== gender) return false;
        if (styleTags) {
          const tagset = [...v.personalities, ...v.categories];
          if (!styleTags.some((t) => tagset.includes(t))) return false;
        }
        if (q) {
          const hay = (
            v.displayName +
            " " +
            v.friendlyName +
            " " +
            v.locale +
            " " +
            v.localeName +
            " " +
            v.personalities.join(" ")
          ).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      if (voices.length) out.push({ ...group, voices });
    }
    return out;
  }, [groups, query, gender, styleTags]);

  const totalShown = filtered.reduce((n, g) => n + g.voices.length, 0);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={loading}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl border border-border bg-surface-2/50 px-4 py-3 text-left transition-all hover:border-primary/40 hover:bg-surface-2",
          open && "border-primary/50 bg-surface-2 ring-2 ring-ring/20",
        )}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[linear-gradient(135deg,hsl(var(--primary)/0.2),hsl(var(--accent)/0.2))] text-primary">
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Mic2 className="h-5 w-5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          {value ? (
            <>
              <p className="truncate text-sm font-medium text-foreground">
                {value.displayName}
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  {genderLabel(value.gender)}
                </span>
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {value.localeName}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              {loading ? "正在載入語音清單…" : "選擇語音"}
            </p>
          )}
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.15 }}
            className="absolute z-40 mt-2 w-full overflow-hidden rounded-2xl border border-border glass shadow-2xl shadow-black/50"
          >
            {/* Search + filters */}
            <div className="space-y-3 border-b border-border p-3">
              <div className="flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3">
                <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜尋語音名稱、語言或風格…"
                  className="w-full bg-transparent py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["all", "全部"],
                    ["Female", "女聲"],
                    ["Male", "男聲"],
                  ] as const
                ).map(([g, label]) => (
                  <button
                    key={g}
                    onClick={() => setGender(g)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      gender === g
                        ? "bg-primary text-primary-foreground"
                        : "bg-surface-2 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                ))}
                <span className="mx-1 h-4 w-px bg-border" />
                {STYLE_CHIPS.map((c) => (
                  <button
                    key={c.label}
                    onClick={() =>
                      setStyle((s) => (s === c.label ? null : c.label))
                    }
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      style === c.label
                        ? "bg-accent text-accent-foreground"
                        : "bg-surface-2 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* List */}
            <div className="max-h-[340px] overflow-y-auto p-1.5">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
                  <Globe className="h-6 w-6 opacity-50" />
                  找不到符合條件的語音
                </div>
              ) : (
                filtered.map((group) => (
                  <div key={group.locale} className="mb-1">
                    <div className="sticky top-0 z-10 flex items-center gap-2 bg-card/80 px-3 py-1.5 backdrop-blur">
                      <span className="text-xs font-semibold text-foreground">
                        {group.localeName}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {group.locale}
                      </span>
                    </div>
                    {group.voices.map((v) => {
                      const active = value?.shortName === v.shortName;
                      return (
                        <button
                          key={v.shortName}
                          onClick={() => {
                            onChange(v);
                            setOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors",
                            active ? "bg-primary/10" : "hover:bg-surface-2",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                              v.gender === "Female"
                                ? "bg-pink-500/15 text-pink-500 dark:text-pink-400"
                                : "bg-sky-500/15 text-sky-500 dark:text-sky-400",
                            )}
                          >
                            {v.gender === "Female" ? "女" : "男"}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-foreground">
                              {v.displayName}
                            </span>
                            {v.personalities.length > 0 && (
                              <span className="block truncate text-xs text-muted-foreground">
                                {v.personalities.slice(0, 3).join(" · ")}
                              </span>
                            )}
                          </span>
                          {active && (
                            <Check className="h-4 w-4 shrink-0 text-primary" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-border px-3 py-2 text-center text-[11px] text-muted-foreground">
              顯示 {totalShown} 種語音
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
