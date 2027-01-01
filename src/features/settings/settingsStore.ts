import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Localization from "expo-localization";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type { StageMusicTrackId } from "@/features/gameplay/stageMusicTracks";
import i18n from "@/i18n";

export type AppLanguage = "system" | "es" | "en";

export function resolveAppLanguage(preference: AppLanguage): "es" | "en" {
  if (preference === "es" || preference === "en") return preference;
  const deviceLanguage = Localization.getLocales()[0]?.languageCode;
  return deviceLanguage === "en" ? "en" : "es";
}

// Sensitivity presets map to the accelerometer threshold used in useTiltSensor.
// Lower value = more sensitive (triggers on a smaller tilt).
// Higher value = less sensitive (requires a more pronounced tilt).
export type TiltSensitivity = "low" | "medium" | "high";

export const TILT_THRESHOLDS: Record<TiltSensitivity, number> = {
  low: 0.45,   // Easy to trigger — good for younger players or large movements
  medium: 0.60, // Default — matches the original hardcoded value
  high: 0.75,  // Requires a deliberate tilt — reduces accidental triggers
};

/** |z| below this counts as the neutral, centered forehead position. */
export const TILT_NEUTRAL_THRESHOLD = 0.3;

interface SettingsState {
  /** How sensitive the accelerometer is to tilts. Default: "medium". */
  tiltSensitivity: TiltSensitivity;
  setTiltSensitivity: (sensitivity: TiltSensitivity) => void;

  /**
   * Touch controls: tap the right half of the screen for "correct" and the
   * left half for "pass". Tilt keeps working alongside. Useful when the
   * sensor misbehaves or when the phone is held in the hand.
   */
  touchControls: boolean;
  setTouchControls: (enabled: boolean) => void;

  /**
   * When enabled, the turn timer pauses while waiting for the player to hold
   * the phone upright/centered again after an answer (`waitingForCenter`).
   */
  pauseTimerWhenNotCentered: boolean;
  setPauseTimerWhenNotCentered: (enabled: boolean) => void;

  /** Background music in menus/UI (pauses automatically during gameplay). */
  uiMusicEnabled: boolean;
  setUiMusicEnabled: (enabled: boolean) => void;

  /** Background music during a turn — speeds up as the clock runs out. */
  musicEnabled: boolean;
  setMusicEnabled: (enabled: boolean) => void;

  /** Selected music track for gameplay turns. */
  stageMusicTrack: StageMusicTrackId;
  setStageMusicTrack: (track: StageMusicTrackId) => void;

  /**
   * Roadtrip Mode reduces animations to a minimum to save battery during
   * long play sessions (e.g. on a road trip).
   */
  roadtripMode: boolean;
  setRoadtripMode: (enabled: boolean) => void;

  /**
   * Category IDs included when playing Mix. Empty array means all categories.
   */
  mixCategoryIds: string[];
  setMixCategoryIds: (categoryIds: string[]) => void;

  /** Preferred UI and word language ("system" follows the device locale). */
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;

  /** Ephemeral flag (not persisted): temporarily ducks/pauses UI music during preview. */
  isPreviewingAudio: boolean;
  setIsPreviewingAudio: (previewing: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      tiltSensitivity: "medium",
      setTiltSensitivity: (tiltSensitivity) => set({ tiltSensitivity }),

      touchControls: false,
      setTouchControls: (touchControls) => set({ touchControls }),

      pauseTimerWhenNotCentered: false,
      setPauseTimerWhenNotCentered: (pauseTimerWhenNotCentered) =>
        set({ pauseTimerWhenNotCentered }),

      uiMusicEnabled: true,
      setUiMusicEnabled: (uiMusicEnabled) => set({ uiMusicEnabled }),

      musicEnabled: true,
      setMusicEnabled: (musicEnabled) => set({ musicEnabled }),

      stageMusicTrack: "classic",
      setStageMusicTrack: (stageMusicTrack) => set({ stageMusicTrack }),

      roadtripMode: false,
      setRoadtripMode: (roadtripMode) => set({ roadtripMode }),

      mixCategoryIds: [],
      setMixCategoryIds: (mixCategoryIds) => set({ mixCategoryIds }),

      language: "system",
      setLanguage: (language) => {
        set({ language });
        const resolved = resolveAppLanguage(language);
        if (i18n.language !== resolved) {
          i18n.changeLanguage(resolved).catch(() => {});
        }
      },

      isPreviewingAudio: false,
      setIsPreviewingAudio: (isPreviewingAudio) => set({ isPreviewingAudio }),
    }),
    {
      name: "mimik-settings-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        tiltSensitivity: state.tiltSensitivity,
        touchControls: state.touchControls,
        pauseTimerWhenNotCentered: state.pauseTimerWhenNotCentered,
        uiMusicEnabled: state.uiMusicEnabled,
        musicEnabled: state.musicEnabled,
        stageMusicTrack: state.stageMusicTrack,
        roadtripMode: state.roadtripMode,
        mixCategoryIds: state.mixCategoryIds,
        language: state.language,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const resolved = resolveAppLanguage(state.language ?? "system");
        if (i18n.language !== resolved) {
          i18n.changeLanguage(resolved).catch(() => {});
        }
      },
    },
  ),
);
