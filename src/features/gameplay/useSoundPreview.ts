import { useCallback, useEffect } from "react";

import {
  playAudioPreview,
  stopAudioPreview,
  type AudioPreviewOptions,
} from "@/features/audio/audioPreview";

// Thin React hook over the global singleton preview controller. Automatically
// stops any active preview when the screen unmounts (including Android back
// gestures and navigation pops) so previews never leak after leaving a screen.
export function useSoundPreview() {
  const stop = useCallback(() => {
    stopAudioPreview();
  }, []);

  useEffect(() => stop, [stop]);

  const play = useCallback((source: number, options?: AudioPreviewOptions) => {
    playAudioPreview(source, options);
  }, []);

  return { play, stop };
}
