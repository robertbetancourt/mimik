import * as Application from "expo-application";
import Constants from "expo-constants";

export interface InstalledAppVersion {
  versionName: string;
  versionCode: number;
}

function parsePositiveInt(value: string | number | null | undefined): number {
  if (typeof value === "number") {
    return Number.isInteger(value) && value > 0 ? value : 0;
  }
  if (typeof value === "string") {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
  }
  return 0;
}

/**
 * Reads the installed app version (`versionName` and `versionCode`) natively via
 * `expo-application` (Android PackageManager / iOS Info.plist), with fallback to
 * Expo config metadata for Expo Go, web, or test environments.
 */
export function getInstalledAppVersion(): InstalledAppVersion {
  const nativeName = Application.nativeApplicationVersion?.trim();
  const configName = Constants.expoConfig?.version?.trim();
  const versionName = nativeName || configName || "0.0.0";

  const nativeCode = parsePositiveInt(Application.nativeBuildVersion);
  const configCode = parsePositiveInt(Constants.expoConfig?.android?.versionCode);
  const versionCode = nativeCode > 0 ? nativeCode : configCode;

  return { versionName, versionCode };
}

export function formatAppVersion(version: InstalledAppVersion): string {
  if (version.versionCode > 0) {
    return `v${version.versionName} (${version.versionCode})`;
  }
  return `v${version.versionName}`;
}
