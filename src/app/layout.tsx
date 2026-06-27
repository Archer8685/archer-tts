import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArcherTTS · 免費高音質 AI 文字轉語音",
  description:
    "使用微軟 Edge Neural 引擎的免費線上 TTS 工具，支援數百種各國 AI 語音、語速音調微調、txt / docx / doc / ttx 檔案上傳，並可下載 MP3 / WAV / M4A。",
  keywords: [
    "文字轉語音",
    "TTS",
    "AI 配音",
    "Edge TTS",
    "免費 TTS",
    "中文語音合成",
  ],
};

export const viewport: Viewport = {
  themeColor: "#0a0e1a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-Hant" className="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');var d=t?t==='dark':true;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
