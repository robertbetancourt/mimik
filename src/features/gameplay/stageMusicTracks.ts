export type StageMusicTrackId = "classic" | "blitz" | "quiz-show";

export interface StageMusicTrack {
  id: StageMusicTrackId;
  /** Translation key if localized, otherwise falls back to `defaultLabel`. */
  labelKey?: string;
  defaultLabel: string;
  file: number;
  volume: number;
}

export const UI_GROOVE_TRACK = require("../../../assets/sounds/music/ui-groove.mp3");

export const STAGE_MUSIC_TRACKS: readonly StageMusicTrack[] = [
  {
    id: "classic",
    labelKey: "settings.musicTrackClassic",
    defaultLabel: "Clásico",
    file: require("../../../assets/sounds/music/stage-loop.wav"),
    volume: 0.32,
  },
  {
    id: "blitz",
    defaultLabel: "Blitz",
    file: require("../../../assets/sounds/music/stage-blitz.mp3"),
    volume: 0.34,
  },
  {
    id: "quiz-show",
    defaultLabel: "Quiz Show",
    file: require("../../../assets/sounds/music/stage-quiz-show.mp3"),
    volume: 0.34,
  },
];

export function getStageMusicTrack(id: StageMusicTrackId | string | undefined): StageMusicTrack {
  return STAGE_MUSIC_TRACKS.find((t) => t.id === id) ?? STAGE_MUSIC_TRACKS[0];
}
