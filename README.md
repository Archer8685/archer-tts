# ArcherTTS — 免費高音質 AI 文字轉語音

採用微軟 Edge Neural 引擎的現代化 TTS 工具平台。免金鑰、免費，支援數百種各國
Neural 語音、語速 / 音調 / 音量微調、多格式文件解析，並可下載 MP3 / WAV / M4A。

![stack](https://img.shields.io/badge/Next.js-15-black) ![react](https://img.shields.io/badge/React-19-blue) ![tailwind](https://img.shields.io/badge/Tailwind-v4-38bdf8)

## ✨ 功能

- **多來源輸入** — 精緻的自動伸縮文字框（含字數統計），或拖曳上傳檔案：
  - `.txt`（自動偵測 UTF-8 / UTF-16 / Big5 / GB18030 編碼）
  - `.docx`（透過 `mammoth` 解析段落純文字）
  - `.doc`（舊版 OLE2 二進位格式，透過 `word-extractor` 解析 FIB / piece table）
  - `.ttx`（SDL Trados 標籤檔，解析 XML 並擷取譯文 / 原文）
- **解析預覽** — 上傳後平滑過渡至可編輯的預覽模式，轉換前可微調文字。
- **豐富語音庫** — 啟動時動態取得 300+ 種 Edge Neural 語音，並提供
  「語言 / 國家」「性別」「風格描述」三維過濾與即時搜尋。
- **音色微調** — 語速（0.5x–2.0x）、音調（±50 Hz）、音量（±50%）滑桿。
- **自訂播放器** — 由解碼後的真實波形繪製，支援點擊波形跳轉、播放 / 暫停、
  進度、時間、靜音。
- **多格式下載** — MP3（原生）、WAV（無損 PCM）、M4A（AAC 高壓縮）。

## 🧱 技術棧

| 層面     | 技術                                                            |
| -------- | --------------------------------------------------------------- |
| 框架     | Next.js 15（App Router）· React 19 · TypeScript                  |
| 樣式     | Tailwind CSS v4 · tw-animate-css · shadcn 風格 Radix UI 元件     |
| 動畫圖標 | Framer Motion · Lucide React                                    |
| TTS 引擎 | `edge-tts-universal`（免金鑰，內建 Sec-MS-GEC DRM token 處理）   |
| 檔案解析 | `mammoth`（docx）· `word-extractor`（doc）· `iconv-lite`（編碼）· `fast-xml-parser`（ttx）|
| 音訊轉檔 | 伺服器端 `ffmpeg`（MP3 → WAV / M4A）                             |

## 🚀 開始使用

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 生產建置
```

> **需求**：Node 18+ 與系統已安裝 `ffmpeg`（WAV / M4A 轉檔需要；MP3 不需要）。

## 🗂 架構

```
src/
├─ app/
│  ├─ api/
│  │  ├─ voices/route.ts   # GET  動態取得並分組語音清單（快取 1 小時）
│  │  ├─ tts/route.ts      # POST 文字→音訊（mp3 原生 / wav / m4a）
│  │  └─ parse/route.ts    # POST 檔案→純文字
│  ├─ layout.tsx           # 暗色優先主題 + 防閃爍腳本
│  ├─ page.tsx             # Hero + Studio + 功能介紹
│  └─ globals.css          # 設計 token 與自訂工具類
├─ components/
│  ├─ studio/              # SourceInput · VoicePicker · VoiceControls
│  │                       # AudioPlayer · DownloadMenu · Studio
│  └─ ui/                  # button · slider · dropdown-menu · skeleton …
└─ lib/
   ├─ edge.ts              # Edge TTS 合成 + ffmpeg 轉檔
   ├─ voice-format.ts      # 語音正規化與分組（Intl 中文地區名稱）
   ├─ types.ts
   └─ parse/               # txt（編碼偵測）· docx · doc · ttx
```

## 📝 備註

- `edge-tts-universal` 僅輸出 MP3，因此 **WAV / M4A 透過伺服器端 ffmpeg 轉檔**；
  MP3 為原生輸出、不需轉檔。
- 檔案於伺服器即時處理，不留存使用者內容。
- 本專案使用微軟未公開的 Edge TTS 端點，僅供學習與個人用途。
