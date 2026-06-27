import type { Voice } from "edge-tts-universal";
import type { VoiceInfo, LocaleGroup } from "./types";

// Traditional-Chinese display-name resolvers (server has full ICU in Node 22).
let langDN: Intl.DisplayNames | null = null;
let regionDN: Intl.DisplayNames | null = null;
try {
  langDN = new Intl.DisplayNames(["zh-Hant"], { type: "language" });
  regionDN = new Intl.DisplayNames(["zh-Hant"], { type: "region" });
} catch {
  // ICU not available — fall back to raw codes.
}

/** Human-friendly Chinese locale label, e.g. "zh-TW" -> "中文 (台灣)". */
export function localeToName(locale: string): string {
  const parts = locale.split("-");
  const lang = parts[0];
  const region = parts.find((p) => /^[A-Z]{2}$/.test(p));
  const dialect = parts.length > 2 ? parts[parts.length - 1] : undefined;

  let langName = lang;
  try {
    langName = langDN?.of(lang) ?? lang;
  } catch {
    /* keep raw */
  }

  let regionName: string | undefined;
  if (region) {
    try {
      regionName = regionDN?.of(region) ?? region;
    } catch {
      regionName = region;
    }
  }

  const dialectName =
    dialect && !/^[A-Z]{2}$/.test(dialect) && !/^[A-Z][a-z]{3}$/.test(dialect)
      ? dialect.charAt(0).toUpperCase() + dialect.slice(1)
      : undefined;

  let out = langName;
  if (regionName) out += ` (${regionName})`;
  if (dialectName) out += ` · ${dialectName}`;
  return out;
}

/** "zh-TW-HsiaoChenNeural" -> "HsiaoChen". */
export function shortNameToDisplay(shortName: string): string {
  const last = shortName.split("-").pop() ?? shortName;
  return last
    .replace(/Neural$/, "")
    .replace(/Multilingual$/, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
}

export function normalizeVoice(v: Voice): VoiceInfo {
  return {
    shortName: v.ShortName,
    friendlyName: v.FriendlyName,
    displayName: shortNameToDisplay(v.ShortName),
    locale: v.Locale,
    localeName: localeToName(v.Locale),
    language: v.Locale.split("-")[0],
    gender: v.Gender,
    categories: v.VoiceTag?.ContentCategories ?? [],
    personalities: v.VoiceTag?.VoicePersonalities ?? [],
  };
}

/** Group + sort voices by locale, with common locales floated to the top. */
export function groupVoices(voices: VoiceInfo[]): LocaleGroup[] {
  const priority = ["zh-TW", "zh-CN", "zh-HK", "en-US", "en-GB", "ja-JP", "ko-KR"];

  const map = new Map<string, LocaleGroup>();
  for (const v of voices) {
    let g = map.get(v.locale);
    if (!g) {
      g = {
        locale: v.locale,
        localeName: v.localeName,
        language: v.language,
        voices: [],
      };
      map.set(v.locale, g);
    }
    g.voices.push(v);
  }

  for (const g of map.values()) {
    g.voices.sort((a, b) => a.displayName.localeCompare(b.displayName));
  }

  return [...map.values()].sort((a, b) => {
    const pa = priority.indexOf(a.locale);
    const pb = priority.indexOf(b.locale);
    if (pa !== -1 || pb !== -1) {
      if (pa === -1) return 1;
      if (pb === -1) return -1;
      return pa - pb;
    }
    return a.localeName.localeCompare(b.localeName, "zh-Hant");
  });
}
