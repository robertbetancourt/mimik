import type { AudioPlayer } from "expo-audio";

import {
  playAudioPreview,
  stopAudioPreview,
  subscribeAudioPreviewState,
} from "../audioPreview";

jest.mock("expo-audio", () => ({
  createAudioPlayer: jest.fn(),
}));

interface MockPlayer {
  volume: number;
  play: jest.Mock;
  pause: jest.Mock;
  remove: jest.Mock;
}

function makeMockPlayer(): MockPlayer {
  return {
    volume: 1,
    play: jest.fn(),
    pause: jest.fn(),
    remove: jest.fn(),
  };
}

describe("audioPreview singleton", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    stopAudioPreview();
  });

  afterEach(() => {
    stopAudioPreview();
    jest.useRealTimers();
  });

  it("pauses, mutes, and removes the previous player when switching tracks rapidly without flickering UI ducking", () => {
    const players: MockPlayer[] = [];
    const factory = jest.fn(() => {
      const p = makeMockPlayer();
      players.push(p);
      return p as unknown as AudioPlayer;
    });

    const states: boolean[] = [];
    const unsubscribe = subscribeAudioPreviewState((v) => states.push(v));

    playAudioPreview(1, { volume: 0.34, maxDurationMs: 7000, duckUiMusic: true }, factory);
    playAudioPreview(2, { volume: 0.34, maxDurationMs: 7000, duckUiMusic: true }, factory);
    playAudioPreview(3, { volume: 0.34, maxDurationMs: 7000, duckUiMusic: true }, factory);

    expect(players).toHaveLength(3);
    // Player 1 and 2 must be muted, paused, and removed before the next plays.
    expect(players[0].volume).toBe(0);
    expect(players[0].pause).toHaveBeenCalledTimes(1);
    expect(players[0].remove).toHaveBeenCalledTimes(1);

    expect(players[1].volume).toBe(0);
    expect(players[1].pause).toHaveBeenCalledTimes(1);
    expect(players[1].remove).toHaveBeenCalledTimes(1);

    // Player 3 is currently playing and ducking state only transitioned to true once (no flicker!).
    expect(players[2].play).toHaveBeenCalledTimes(1);
    expect(players[2].pause).not.toHaveBeenCalled();
    expect(states).toEqual([true]);

    // Stopping cleanly disposes player 3 and restores UI music.
    stopAudioPreview();
    expect(players[2].volume).toBe(0);
    expect(players[2].pause).toHaveBeenCalledTimes(1);
    expect(players[2].remove).toHaveBeenCalledTimes(1);
    expect(states).toEqual([true, false]);

    unsubscribe();
  });

  it("auto-stops after maxDurationMs and resumes UI music", () => {
    const p = makeMockPlayer();
    const factory = jest.fn(() => p as unknown as AudioPlayer);
    const states: boolean[] = [];
    const unsubscribe = subscribeAudioPreviewState((v) => states.push(v));

    playAudioPreview(1, { volume: 0.3, maxDurationMs: 5000, duckUiMusic: true }, factory);
    expect(states).toEqual([true]);

    jest.advanceTimersByTime(5000);
    expect(p.pause).toHaveBeenCalledTimes(1);
    expect(p.remove).toHaveBeenCalledTimes(1);
    expect(states).toEqual([true, false]);

    unsubscribe();
  });
});
