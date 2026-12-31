import Constants from "expo-constants";

import { getInstalledAppVersion, type InstalledAppVersion } from "./appVersion";
import { assertHttpsUrl } from "./httpsUrl";

export const DEFAULT_UPDATE_FEED_URL =
  "https://raw.githubusercontent.com/robertbetancourt/Mimik-Releases/main/version.json";

const DEFAULT_TIMEOUT_MS = 8000;

export interface UpdateRelease {
  versionCode: number;
  versionName: string;
  apkUrl: string;
  notesEs: string;
  notesEn: string;
}

export type UpdateCheckResult =
  | {
      status: "available";
      installed: InstalledAppVersion;
      release: UpdateRelease;
    }
  | {
      status: "up-to-date";
      installed: InstalledAppVersion;
      latest: UpdateRelease;
    }
  | {
      status: "error";
      installed: InstalledAppVersion;
      error: string;
    };

export interface CheckForUpdateOptions {
  feedUrl?: string;
  installedVersion?: InstalledAppVersion;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

interface GithubReleaseAsset {
  name?: unknown;
  browser_download_url?: unknown;
}

interface GithubReleasePayload {
  tag_name?: unknown;
  body?: unknown;
  versionCode?: unknown;
  assets?: unknown;
}

function asNonEmptyString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function parsePositiveInt(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return parsed > 0 ? parsed : null;
  }
  return null;
}

/**
 * Resolves the update feed URL with build-time override support
 * (`EXPO_PUBLIC_UPDATE_FEED_URL` or `app.json` `expo.extra.updateFeedUrl`)
 * and enforces strictly `https://`.
 */
export function resolveUpdateFeedUrl(overrideUrl?: string | null): string {
  const extraUrl = (Constants.expoConfig?.extra as { updateFeedUrl?: unknown } | undefined)
    ?.updateFeedUrl;
  const envUrl = process.env.EXPO_PUBLIC_UPDATE_FEED_URL;

  const candidate =
    asNonEmptyString(overrideUrl) ||
    asNonEmptyString(envUrl) ||
    asNonEmptyString(extraUrl) ||
    DEFAULT_UPDATE_FEED_URL;

  return assertHttpsUrl(candidate, "Update feed URL");
}

function parseGithubReleasePayload(payload: GithubReleasePayload): UpdateRelease {
  const rawTag = asNonEmptyString(payload.tag_name);
  if (!rawTag) {
    throw new Error("GitHub release payload is missing tag_name");
  }

  const normalizedTag = rawTag.replace(/^v/i, "");
  const [versionPart, buildSuffix] = normalizedTag.split("+");
  const versionName = versionPart.trim();
  if (!versionName) {
    throw new Error("GitHub release payload has an empty version name");
  }

  const body = asNonEmptyString(payload.body);
  const bodyCodeMatch = body.match(/versionCode\s*[:=]\s*(\d+)/i);
  const versionCode =
    parsePositiveInt(payload.versionCode) ??
    parsePositiveInt(buildSuffix) ??
    parsePositiveInt(bodyCodeMatch?.[1]);

  if (!versionCode) {
    throw new Error("GitHub release payload is missing a valid versionCode");
  }

  const assets = Array.isArray(payload.assets) ? (payload.assets as GithubReleaseAsset[]) : [];
  const apkAssets = assets.filter((asset) => {
    const name = asNonEmptyString(asset?.name).toLowerCase();
    return name.endsWith(".apk") && typeof asset?.browser_download_url === "string";
  });

  const preferredAsset =
    apkAssets.find((asset) => asNonEmptyString(asset.name).toLowerCase().includes("arm64")) ??
    apkAssets[0];

  if (!preferredAsset) {
    throw new Error("GitHub release payload does not include an APK asset");
  }

  const apkUrl = assertHttpsUrl(preferredAsset.browser_download_url, "APK download URL");

  return {
    versionCode,
    versionName,
    apkUrl,
    notesEs: body,
    notesEn: body,
  };
}

/**
 * Parses either a Mimik `version.json` document or a GitHub Releases
 * `/releases/latest` JSON payload and enforces an `https://` APK download URL.
 */
export function parseUpdatePayload(payload: unknown): UpdateRelease {
  if (!payload || typeof payload !== "object") {
    throw new Error("Update payload must be a JSON object");
  }

  const record = payload as Record<string, unknown>;

  if (typeof record.tag_name === "string" && Array.isArray(record.assets)) {
    return parseGithubReleasePayload(record as GithubReleasePayload);
  }

  const versionCode = parsePositiveInt(record.versionCode);
  if (!versionCode) {
    throw new Error("Update payload is missing a valid positive integer versionCode");
  }

  const versionName = asNonEmptyString(record.versionName);
  if (!versionName) {
    throw new Error("Update payload is missing a valid versionName");
  }

  const apkUrl = assertHttpsUrl(record.apkUrl, "APK download URL");
  const fallbackNotes = asNonEmptyString(record.notes);
  const notesEs = asNonEmptyString(record.notesEs) || fallbackNotes;
  const notesEn = asNonEmptyString(record.notesEn) || fallbackNotes;

  return {
    versionCode,
    versionName,
    apkUrl,
    notesEs,
    notesEn,
  };
}

export function getLocalizedNotes(release: UpdateRelease, language: string): string {
  const isSpanish = language.toLowerCase().startsWith("es");
  if (isSpanish) {
    return release.notesEs || release.notesEn;
  }
  return release.notesEn || release.notesEs;
}

export function isUpdateNewer(
  remote: Pick<UpdateRelease, "versionCode">,
  installed: Pick<InstalledAppVersion, "versionCode">,
): boolean {
  return remote.versionCode > installed.versionCode;
}

export async function checkForUpdate(
  options: CheckForUpdateOptions = {},
): Promise<UpdateCheckResult> {
  const installed = options.installedVersion ?? getInstalledAppVersion();
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let feedUrl: string;
  try {
    feedUrl = resolveUpdateFeedUrl(options.feedUrl);
  } catch (error) {
    return {
      status: "error",
      installed,
      error: error instanceof Error ? error.message : "Invalid update feed URL",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(feedUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Cache-Control": "no-cache",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        status: "error",
        installed,
        error: `Update feed responded with HTTP ${response.status}`,
      };
    }

    const payload: unknown = await response.json();
    const release = parseUpdatePayload(payload);

    if (isUpdateNewer(release, installed)) {
      return { status: "available", installed, release };
    }

    return { status: "up-to-date", installed, latest: release };
  } catch (error) {
    return {
      status: "error",
      installed,
      error: error instanceof Error ? error.message : "Failed to check for updates",
    };
  } finally {
    clearTimeout(timer);
  }
}
