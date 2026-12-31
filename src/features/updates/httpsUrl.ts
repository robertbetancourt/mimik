import * as Linking from "expo-linking";

/**
 * Validates that a URL string uses strictly the `https://` scheme, has a valid
 * hostname, and contains no embedded credentials or control characters.
 */
export function isValidHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || /[\s\u0000-\u001F\u007F]/.test(trimmed)) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    if (!parsed.hostname) return false;
    if (parsed.username || parsed.password) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the trimmed HTTPS URL or throws if the input is not a valid `https://` URL.
 */
export function assertHttpsUrl(raw: unknown, label = "URL"): string {
  if (!isValidHttpsUrl(raw)) {
    throw new Error(`${label} must be a valid https:// URL`);
  }
  return raw.trim();
}

export type ExternalUrlOpener = (url: string) => Promise<unknown>;

/**
 * Opens an external URL in the system browser only if it is a valid `https://` URL.
 * Any `http://`, `file://`, `javascript:`, `intent://`, or malformed URL is rejected
 * before reaching Android's Linking layer.
 */
export async function openHttpsUrl(
  raw: string,
  opener: ExternalUrlOpener = Linking.openURL,
): Promise<boolean> {
  if (!isValidHttpsUrl(raw)) {
    return false;
  }

  try {
    await opener(raw.trim());
    return true;
  } catch {
    return false;
  }
}
