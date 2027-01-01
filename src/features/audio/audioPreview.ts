import { createAudioPlayer, type AudioPlayer } from "expo-audio";

export interface AudioPreviewOptions {
  volume?: number;
  /** Automatically stops the preview after this many milliseconds. */
  maxDurationMs?: number;
  /** If true, notifies the caller to pause/duck UI music while playing. */
  duckUiMusic?: boolean;
}

type PreviewStateListener = (isPreviewing: boolean) => void;

let activePlayer: AudioPlayer | null = null;
let activeTimer: ReturnType<typeof setTimeout> | null = null;
let activeDucksUiMusic = false;
const listeners = new Set<PreviewStateListener>();

function notifyListeners(isPreviewing: boolean) {
  listeners.forEach((listener) => listener(isPreviewing));
}

function disposeActivePlayer() {
  if (activeTimer) {
    clearTimeout(activeTimer);
    activeTimer = null;
  }
  if (activePlayer) {
    const player = activePlayer;
    activePlayer = null;
    try {
      player.volume = 0;
    } catch {
      // Ignore if player is already released.
    }
    try {
      player.pause();
    } catch {
      // Ignore if player is not yet loaded.
    }
    try {
      player.remove();
    } catch {
      // Ignore double-release errors.
    }
  }
}

export function subscribeAudioPreviewState(listener: PreviewStateListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Stops any currently playing preview immediately, pausing and releasing the
 * underlying native player so multiple tracks can never overlap.
 */
export function stopAudioPreview() {
  disposeActivePlayer();
  if (activeDucksUiMusic) {
    activeDucksUiMusic = false;
    notifyListeners(false);
  }
}

/**
 * Plays a single preview track globally. Replacing an in-progress preview
 * disposes the previous native player without flickering the ducking state,
 * so UI background music stays paused smoothly across rapid track switches.
 */
export function playAudioPreview(
  source: number,
  options: AudioPreviewOptions = {},
  playerFactory: (src: number) => AudioPlayer = createAudioPlayer,
) {
  disposeActivePlayer();

  const shouldDuck = Boolean(options.duckUiMusic);
  if (shouldDuck && !activeDucksUiMusic) {
    activeDucksUiMusic = true;
    notifyListeners(true);
  } else if (!shouldDuck && activeDucksUiMusic) {
    activeDucksUiMusic = false;
    notifyListeners(false);
  }

  const player = playerFactory(source);
  activePlayer = player;
  if (options.volume !== undefined) {
    try {
      player.volume = options.volume;
    } catch {
      // Ignore if player rejects early volume mutation.
    }
  }
  player.play();

  if (options.maxDurationMs && options.maxDurationMs > 0) {
    activeTimer = setTimeout(() => {
      stopAudioPreview();
    }, options.maxDurationMs);
  }
}
