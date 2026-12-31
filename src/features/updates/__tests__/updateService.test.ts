import {
  checkForUpdate,
  DEFAULT_UPDATE_FEED_URL,
  getLocalizedNotes,
  parseUpdatePayload,
  resolveUpdateFeedUrl,
} from "../updateService";
import { useUpdateStore } from "../updateStore";

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("expo-application", () => ({
  nativeApplicationVersion: "1.4.0",
  nativeBuildVersion: "5",
}));

jest.mock("expo-constants", () => ({
  __esModule: true,
  default: {
    expoConfig: {
      version: "1.4.0",
      android: { versionCode: 5 },
      extra: {},
    },
  },
}));

describe("updateService", () => {
  const originalEnv = process.env.EXPO_PUBLIC_UPDATE_FEED_URL;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.EXPO_PUBLIC_UPDATE_FEED_URL;
    } else {
      process.env.EXPO_PUBLIC_UPDATE_FEED_URL = originalEnv;
    }
    useUpdateStore.setState({
      skippedVersionCode: null,
      pendingRelease: null,
      modalVisible: false,
      isChecking: false,
      hasRunStartupCheck: false,
    });
  });

  it("uses default HTTPS feed URL and supports EXPO_PUBLIC_UPDATE_FEED_URL override", () => {
    delete process.env.EXPO_PUBLIC_UPDATE_FEED_URL;
    expect(resolveUpdateFeedUrl()).toBe(DEFAULT_UPDATE_FEED_URL);

    process.env.EXPO_PUBLIC_UPDATE_FEED_URL =
      "https://api.github.com/repos/robertbetancourt/Mimik-Releases/releases/latest";
    expect(resolveUpdateFeedUrl()).toBe(
      "https://api.github.com/repos/robertbetancourt/Mimik-Releases/releases/latest",
    );
  });

  it("rejects non-HTTPS feed URL override", () => {
    process.env.EXPO_PUBLIC_UPDATE_FEED_URL = "http://insecure.example.com/version.json";
    expect(() => resolveUpdateFeedUrl()).toThrow(/https:\/\//i);
  });

  it("parses version.json payloads and localizes notes", () => {
    const release = parseUpdatePayload({
      versionCode: 6,
      versionName: "1.5.0",
      notesEs: "Nuevas categorías y mejoras.",
      notesEn: "New categories and improvements.",
      apkUrl: "https://github.com/robertbetancourt/Mimik-Releases/raw/main/releases/Mimik-arm64.apk",
    });

    expect(release.versionCode).toBe(6);
    expect(release.versionName).toBe("1.5.0");
    expect(getLocalizedNotes(release, "es-VE")).toBe("Nuevas categorías y mejoras.");
    expect(getLocalizedNotes(release, "en-US")).toBe("New categories and improvements.");
  });

  it("parses GitHub Releases /releases/latest payloads and prefers arm64 APK", () => {
    const release = parseUpdatePayload({
      tag_name: "v1.5.0+6",
      body: "Mejoras de rendimiento y correcciones.",
      assets: [
        {
          name: "Mimik-universal.apk",
          browser_download_url:
            "https://github.com/robertbetancourt/Mimik-Releases/releases/download/v1.5.0/Mimik-universal.apk",
        },
        {
          name: "Mimik-arm64.apk",
          browser_download_url:
            "https://github.com/robertbetancourt/Mimik-Releases/releases/download/v1.5.0/Mimik-arm64.apk",
        },
      ],
    });

    expect(release.versionCode).toBe(6);
    expect(release.versionName).toBe("1.5.0");
    expect(release.apkUrl).toContain("Mimik-arm64.apk");
  });

  it("rejects payloads with non-HTTPS apkUrl", () => {
    expect(() =>
      parseUpdatePayload({
        versionCode: 6,
        versionName: "1.5.0",
        notesEs: "Notas",
        notesEn: "Notes",
        apkUrl: "http://example.com/Mimik-arm64.apk",
      }),
    ).toThrow(/https:\/\//i);
  });

  it("detects newer version, up-to-date version, and handles offline errors silently", async () => {
    const newerFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        versionCode: 6,
        versionName: "1.5.0",
        notesEs: "Novedades",
        notesEn: "What's new",
        apkUrl: "https://github.com/robertbetancourt/Mimik-Releases/raw/main/releases/Mimik-arm64.apk",
      }),
    });

    const available = await checkForUpdate({
      installedVersion: { versionName: "1.4.0", versionCode: 5 },
      fetchImpl: newerFetch as unknown as typeof fetch,
    });
    expect(available.status).toBe("available");

    const upToDate = await checkForUpdate({
      installedVersion: { versionName: "1.5.0", versionCode: 6 },
      fetchImpl: newerFetch as unknown as typeof fetch,
    });
    expect(upToDate.status).toBe("up-to-date");

    const offlineFetch = jest.fn().mockRejectedValue(new Error("Network request failed"));
    const offline = await checkForUpdate({
      installedVersion: { versionName: "1.4.0", versionCode: 5 },
      fetchImpl: offlineFetch as unknown as typeof fetch,
    });
    expect(offline.status).toBe("error");
  });

  it("respects skippedVersionCode on silent startup check but shows modal on manual check", async () => {
    const newerFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        versionCode: 6,
        versionName: "1.5.0",
        notesEs: "Novedades",
        notesEn: "What's new",
        apkUrl: "https://github.com/robertbetancourt/Mimik-Releases/raw/main/releases/Mimik-arm64.apk",
      }),
    });

    // Startup check opens modal when not skipped
    await useUpdateStore.getState().checkSilentlyOnStartup({
      installedVersion: { versionName: "1.4.0", versionCode: 5 },
      fetchImpl: newerFetch as unknown as typeof fetch,
    });
    expect(useUpdateStore.getState().modalVisible).toBe(true);

    // Skipping version 6 hides modal and records skippedVersionCode
    useUpdateStore.getState().skipCurrentRelease();
    expect(useUpdateStore.getState().modalVisible).toBe(false);
    expect(useUpdateStore.getState().skippedVersionCode).toBe(6);

    // Next app launch silent check stays hidden for skipped version 6
    useUpdateStore.getState().resetSessionState();
    await useUpdateStore.getState().checkSilentlyOnStartup({
      installedVersion: { versionName: "1.4.0", versionCode: 5 },
      fetchImpl: newerFetch as unknown as typeof fetch,
    });
    expect(useUpdateStore.getState().modalVisible).toBe(false);

    // Manual check in Settings opens modal even if previously skipped
    const manualResult = await useUpdateStore.getState().checkManually({
      installedVersion: { versionName: "1.4.0", versionCode: 5 },
      fetchImpl: newerFetch as unknown as typeof fetch,
    });
    expect(manualResult.status).toBe("available");
    expect(useUpdateStore.getState().modalVisible).toBe(true);
  });
});
