import { useAudioPlayer } from "expo-audio";
import { usePathname } from "expo-router";
import { useEffect, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";

import { UI_GROOVE_TRACK } from "@/features/gameplay/stageMusicTracks";
import { useSettingsStore } from "@/features/settings/settingsStore";

import { stopAudioPreview, subscribeAudioPreviewState } from "./audioPreview";

const UI_MUSIC_VOLUME = 0.22;

const GAMEPLAY_ROUTES = new Set(["/countdown", "/gameplay"]);

export function shouldPlayUiMusic({
  enabled,
  splashFinished,
  pathname,
  appState,
  isPreviewingAudio,
}: {
  enabled: boolean;
  splashFinished: boolean;
  pathname: string;
  appState: AppStateStatus;
  isPreviewingAudio: boolean;
}): boolean {
  if (!enabled || !splashFinished || isPreviewingAudio) return false;
  if (appState !== "active") return false;
  return !GAMEPLAY_ROUTES.has(pathname);
}

/**
 * Plays Groove gently in the background across menus/UI screens and pauses
 * automatically when entering countdown/gameplay, previewing audio, or
 * backgrounding the app.
 */
export function useUiMusic(splashFinished: boolean) {
  const pathname = usePathname();
  const uiMusicEnabled = useSettingsStore((s) => s.uiMusicEnabled);
  const [isPreviewingAudio, setIsPreviewingAudio] = useState(false);
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);
  const player = useAudioPlayer(UI_GROOVE_TRACK);

  useEffect(() => {
    const unsubPreview = subscribeAudioPreviewState(setIsPreviewingAudio);
    const appStateSub = AppState.addEventListener("change", (nextState) => {
      setAppState(nextState);
      if (nextState !== "active") {
        stopAudioPreview();
      }
    });
    return () => {
      unsubPreview();
      appStateSub.remove();
    };
  }, []);

  // Stop any lingering preview if navigation enters gameplay or changes screen.
  useEffect(() => {
    if (GAMEPLAY_ROUTES.has(pathname)) {
      stopAudioPreview();
    }
  }, [pathname]);

  useEffect(() => {
    player.loop = true;
  }, [player]);

  const shouldPlay = shouldPlayUiMusic({
    enabled: uiMusicEnabled,
    splashFinished,
    pathname,
    appState,
    isPreviewingAudio,
  });

  useEffect(() => {
    if (shouldPlay) {
      try {
        player.volume = UI_MUSIC_VOLUME;
        player.play();
      } catch {
        // Ignore transient native player errors.
      }
    } else {
      try {
        player.volume = 0;
        player.pause();
      } catch {
        // Ignore if not yet loaded.
      }
    }
  }, [shouldPlay, player]);
}
