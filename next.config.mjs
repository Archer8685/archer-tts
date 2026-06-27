import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Pin file-tracing to this project (a stray lockfile lives in the home dir).
  outputFileTracingRoot: __dirname,
  serverExternalPackages: ["edge-tts-universal", "mammoth", "word-extractor"],
};

export default nextConfig;
