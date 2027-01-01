import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { useCallback, useEffect, useRef } from "react";

interface SoundPreviewOptions {
  volume?: number;
  /** Automatically stops the preview after this many milliseconds. */
  maxDurationMs?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

// For one-off previews of a dynamically chosen sound. useAudioPlayer expects
// a fixed source, so each preview creates a fresh player and releases the
// previous one instead.
export function useSoundPreview() {
  const playerRef = useRef<AudioPlayer | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onEndRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (playerRef.current) {
      playerRef.current.remove();
      playerRef.current = null;
    }
    if (onEndRef.current) {
      const cb = onEndRef.current;
      onEndRef.current = null;
      cb();
    }
  }, []);

  useEffect(() => stop, [stop]);

  const play = useCallback(
    (source: number, options?: SoundPreviewOptions) => {
      stop();
      const player = createAudioPlayer(source);
      if (options?.volume !== undefined) {
        player.volume = options.volume;
      }
      playerRef.current = player;
      onEndRef.current = options?.onEnd ?? null;
      options?.onStart?.();
      player.play();

      if (options?.maxDurationMs) {
        timerRef.current = setTimeout(() => {
          stop();
        }, options.maxDurationMs);
      }
    },
    [stop],
  );

  return { play, stop };
}
