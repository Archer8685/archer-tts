import {
  AudioLines,
  Sparkles,
  Globe2,
  FileUp,
  SlidersHorizontal,
  Download,
  Gauge,
  Shield,
} from "lucide-react";
import { Studio } from "@/components/studio/Studio";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-grid opacity-60" />
        <div className="absolute -top-40 left-1/2 h-[42rem] w-[42rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,hsl(var(--primary)/0.18),transparent_60%)] blur-2xl" />
        <div className="absolute top-20 right-0 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,hsl(var(--accent)/0.14),transparent_60%)] blur-2xl" />
      </div>

      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-border/60 glass">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,hsl(var(--primary)),hsl(var(--accent)))] text-white shadow-lg shadow-primary/30">
              <AudioLines className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              Archer<span className="text-primary">TTS</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-surface-2/60 px-3 py-1 text-xs text-muted-foreground sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              Edge Neural · 免費使用
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-5 pt-16 pb-10 text-center sm:pt-24">
        <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface-2/60 px-4 py-1.5 text-sm text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          數百種 AI Neural 語音 · 免金鑰 · 完全免費
        </div>
        <h1 className="mx-auto max-w-3xl text-balance text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          將文字轉為
          <span className="text-gradient"> 自然動聽 </span>
          的高音質語音
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-balance text-base text-muted-foreground sm:text-lg">
          採用微軟 Edge Neural 引擎，支援中英多國語言、語速音調微調，
          上傳 txt / docx / doc / ttx 文件即可一鍵生成並下載 MP3 / WAV / M4A。
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          {[
            { icon: Globe2, label: "300+ 國際語音" },
            { icon: FileUp, label: "多格式文件解析" },
            { icon: SlidersHorizontal, label: "語速音調微調" },
            { icon: Download, label: "三種格式下載" },
          ].map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs font-medium text-foreground"
            >
              <Icon className="h-3.5 w-3.5 text-primary" />
              {label}
            </span>
          ))}
        </div>
      </section>

      {/* Studio */}
      <main className="mx-auto max-w-6xl px-5 pb-20">
        <Studio />
      </main>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: Gauge,
              title: "極速合成",
              desc: "串流式神經網路語音合成，長文件自動分段處理，數秒即可完成。",
            },
            {
              icon: Globe2,
              title: "豐富語音庫",
              desc: "涵蓋中文（台灣 / 中國 / 香港）、英日韓等數十國語言與多種說話風格。",
            },
            {
              icon: Shield,
              title: "免金鑰免費",
              desc: "無需註冊或 API 金鑰，檔案於伺服器即時處理，不留存您的內容。",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-border bg-card/50 p-6 transition-colors hover:border-primary/30"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-foreground">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
          <span className="flex items-center gap-2">
            <AudioLines className="h-4 w-4 text-primary" />
            ArcherTTS — 免費高音質文字轉語音工具
          </span>
          <span className="text-xs">
            Powered by Microsoft Edge Neural TTS · 僅供學習與個人用途
          </span>
        </div>
      </footer>
    </div>
  );
}
