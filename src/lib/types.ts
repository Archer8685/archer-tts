export type AudioFormat = "mp3" | "wav" | "m4a";

export interface VoiceTag {
  ContentCategories: string[];
  VoicePersonalities: string[];
}

/** Normalized voice shape sent to the client. */
export interface VoiceInfo {
  shortName: string; // e.g. "zh-TW-HsiaoChenNeural"
  friendlyName: string; // e.g. "Microsoft HsiaoChen Online (Natural) - Chinese (Taiwan)"
  displayName: string; // e.g. "HsiaoChen"
  locale: string; // e.g. "zh-TW"
  localeName: string; // e.g. "中文 (台灣)"
  language: string; // e.g. "zh"
  gender: "Male" | "Female";
  categories: string[]; // ContentCategories
  personalities: string[]; // VoicePersonalities
}

export interface LocaleGroup {
  locale: string;
  localeName: string;
  language: string;
  voices: VoiceInfo[];
}

export interface ParsedFileResult {
  fileName: string;
  kind: "txt" | "docx" | "doc" | "ttx";
  text: string;
  charCount: number;
  encoding?: string;
  warning?: string;
}

export interface TTSRequest {
  text: string;
  voice: string;
  rate: number; // 0.5 .. 2.0
  pitch: number; // -50 .. 50 (Hz)
  volume?: number; // -50 .. 50 (%)
  format: AudioFormat;
}
