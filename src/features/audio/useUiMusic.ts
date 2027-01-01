import { useAudioPlayer } from "expo-audio";
import { usePathname } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";

import { UI_GROOVE_TRACK } from "@/features/gameplay/stageMusicTracks";
import { useSettingsStore } from "@/features/settings/settingsStore";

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
  const isPreviewingAudio = useSettingsStore((s) => s.isPreviewingAudio);
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);
  const player = useAudioPlayer(UI_GROOVE_TRACK);
  const startedRef = useRef(false);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", setAppState);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    player.loop = true;
    player.volume = UI_MUSIC_VOLUME;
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
      player.play();
      startedRef.current = true;
    } else if (startedRef.current) {
      player.pause();
    }
  }, [shouldPlay, player]);
}
