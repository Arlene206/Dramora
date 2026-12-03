export type HlsEngine = "hls.js" | "native" | "unsupported";

/**
 * Select hls.js whenever Media Source Extensions are available.
 * Chromium can report "maybe" for HLS in canPlayType without a usable native
 * HLS decoder, so that value must not override a working hls.js implementation.
 */
export function chooseHlsEngine(hlsJsSupported: boolean, nativeHlsSupport: string): HlsEngine {
  if (hlsJsSupported) return "hls.js";
  if (nativeHlsSupport === "probably" || nativeHlsSupport === "maybe") return "native";
  return "unsupported";
}
