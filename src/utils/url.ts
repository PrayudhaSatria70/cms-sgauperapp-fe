/**
 * Mencegah Open Redirect (CWE-601) dengan hanya mengizinkan path internal relatif
 * (menolak //evil.com, /\evil.com, http://, javascript:, data:, dll).
 */
export function sanitizeInternalRedirect(raw: string | null | undefined, fallback = "/catalog"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  return trimmed;
}

/**
 * Memastikan URL eksternal hanya memakai protokol http:// atau https://.
 */
export function safeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
