import { shouldPlayUiMusic } from "../useUiMusic";

jest.mock("expo-audio", () => ({
  useAudioPlayer: jest.fn(),
}));

jest.mock("expo-router", () => ({
  usePathname: jest.fn(() => "/"),
}));

jest.mock("@/features/gameplay/stageMusicTracks", () => ({
  UI_GROOVE_TRACK: 1,
}));

jest.mock("@/features/settings/settingsStore", () => ({
  useSettingsStore: jest.fn(),
}));

describe("shouldPlayUiMusic", () => {
  it("plays on menu and results routes when enabled and active", () => {
    for (const pathname of ["/", "/game-setup", "/settings", "/history", "/turn-results", "/final-results"]) {
      expect(
        shouldPlayUiMusic({
          enabled: true,
          splashFinished: true,
          pathname,
          appState: "active",
          isPreviewingAudio: false,
        }),
      ).toBe(true);
    }
  });

  it("pauses during countdown and gameplay", () => {
    expect(
      shouldPlayUiMusic({
        enabled: true,
        splashFinished: true,
        pathname: "/countdown",
        appState: "active",
        isPreviewingAudio: false,
      }),
    ).toBe(false);

    expect(
      shouldPlayUiMusic({
        enabled: true,
        splashFinished: true,
        pathname: "/gameplay",
        appState: "active",
        isPreviewingAudio: false,
      }),
    ).toBe(false);
  });

  it("pauses when disabled, during splash, during track preview, or in background", () => {
    expect(
      shouldPlayUiMusic({
        enabled: false,
        splashFinished: true,
        pathname: "/",
        appState: "active",
        isPreviewingAudio: false,
      }),
    ).toBe(false);

    expect(
      shouldPlayUiMusic({
        enabled: true,
        splashFinished: false,
        pathname: "/",
        appState: "active",
        isPreviewingAudio: false,
      }),
    ).toBe(false);

    expect(
      shouldPlayUiMusic({
        enabled: true,
        splashFinished: true,
        pathname: "/settings",
        appState: "active",
        isPreviewingAudio: true,
      }),
    ).toBe(false);

    expect(
      shouldPlayUiMusic({
        enabled: true,
        splashFinished: true,
        pathname: "/",
        appState: "background",
        isPreviewingAudio: false,
      }),
    ).toBe(false);
  });
});
