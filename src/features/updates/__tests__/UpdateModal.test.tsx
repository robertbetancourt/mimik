import { fireEvent, render, waitFor } from "@testing-library/react-native";
import React from "react";

import { UpdateModal } from "../UpdateModal";
import type { UpdateRelease } from "../updateService";

jest.mock("expo-blur", () => ({
  BlurView: ({ children }: { children?: React.ReactNode }) => children ?? null,
}));

jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  selectionAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Light: "Light", Medium: "Medium" },
}));

jest.mock("expo-linear-gradient", () => {
  const { View } = require("react-native");
  return {
    LinearGradient: ({ children, ...props }: { children?: React.ReactNode }) => (
      <View {...props}>{children}</View>
    ),
  };
});

jest.mock("lucide-react-native", () => ({
  ArrowDownToLine: () => null,
  Sparkles: () => null,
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
    },
  },
}));

jest.mock("react-i18next", () => {
  const dict = require("../../../i18n/locales/es.json") as Record<
    string,
    Record<string, string>
  >;
  return {
    useTranslation: () => ({
      i18n: { language: "es" },
      t: (key: string) => {
        const [section, field] = key.split(".");
        return dict[section]?.[field] ?? key;
      },
    }),
  };
});

const SAMPLE_RELEASE: UpdateRelease = {
  versionCode: 6,
  versionName: "1.5.0",
  notesEs: "Nuevas palabras y mejoras en el sensor de inclinación.",
  notesEn: "New words and tilt sensor improvements.",
  apkUrl: "https://github.com/robertbetancourt/Mimik-Releases/raw/main/releases/Mimik-arm64.apk",
};

describe("UpdateModal", () => {
  it("renders release notes and all three action buttons", async () => {
    const { getByText } = await render(
      <UpdateModal
        visible
        release={SAMPLE_RELEASE}
        onLater={jest.fn()}
        onSkip={jest.fn()}
      />,
    );

    expect(getByText("¡Nueva actualización disponible!")).toBeTruthy();
    expect(getByText("v1.4.0 → v1.5.0")).toBeTruthy();
    expect(
      getByText("Nuevas palabras y mejoras en el sensor de inclinación."),
    ).toBeTruthy();
    expect(getByText("Descargar actualización")).toBeTruthy();
    expect(getByText("Más tarde")).toBeTruthy();
    expect(getByText("Omitir esta versión")).toBeTruthy();
  });

  it("opens the HTTPS APK URL and dismisses when pressing Download", async () => {
    const onLater = jest.fn();
    const opener = jest.fn().mockResolvedValue(undefined);

    const { getByText } = await render(
      <UpdateModal
        visible
        release={SAMPLE_RELEASE}
        onLater={onLater}
        onSkip={jest.fn()}
        urlOpener={opener}
      />,
    );

    fireEvent.press(getByText("Descargar actualización"));

    await waitFor(() => {
      expect(opener).toHaveBeenCalledWith(SAMPLE_RELEASE.apkUrl);
      expect(onLater).toHaveBeenCalledTimes(1);
    });
  });

  it("rejects non-HTTPS download URLs and displays an error instead of opening", async () => {
    const onLater = jest.fn();
    const opener = jest.fn().mockResolvedValue(undefined);
    const unsafeRelease: UpdateRelease = {
      ...SAMPLE_RELEASE,
      apkUrl: "http://evil.example.com/Mimik-arm64.apk",
    };

    const { getByText, findByText } = await render(
      <UpdateModal
        visible
        release={unsafeRelease}
        onLater={onLater}
        onSkip={jest.fn()}
        urlOpener={opener}
      />,
    );

    fireEvent.press(getByText("Descargar actualización"));

    expect(await findByText("No se pudo abrir el enlace de descarga.")).toBeTruthy();
    expect(opener).not.toHaveBeenCalled();
    expect(onLater).not.toHaveBeenCalled();
  });

  it("invokes onLater and onSkip callbacks", async () => {
    const onLater = jest.fn();
    const onSkip = jest.fn();

    const { getByText } = await render(
      <UpdateModal
        visible
        release={SAMPLE_RELEASE}
        onLater={onLater}
        onSkip={onSkip}
      />,
    );

    fireEvent.press(getByText("Más tarde"));
    expect(onLater).toHaveBeenCalledTimes(1);

    fireEvent.press(getByText("Omitir esta versión"));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });
});
