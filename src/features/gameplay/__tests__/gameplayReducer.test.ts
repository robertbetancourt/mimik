import type { Word } from "@/types/category";

import { createInitialGameplayState, gameplayReducer } from "../gameplayReducer";

const WORDS: Word[] = [
  { id: "w1", texto: "Perro" },
  { id: "w2", texto: "Gato" },
];

describe("gameplayReducer timer pause when not centered", () => {
  function enterWaitingForCenter() {
    let state = createInitialGameplayState(WORDS, 60);
    state = gameplayReducer(state, { type: "READY_DONE" });
    state = gameplayReducer(state, { type: "CORRECT", timeBonus: 0 });
    state = gameplayReducer(state, { type: "FEEDBACK_DONE", skipCenter: false });
    expect(state.status).toBe("waitingForCenter");
    return state;
  }

  it("keeps ticking in waitingForCenter by default (pauseWhenNotCentered=false)", () => {
    const state = enterWaitingForCenter();
    const next = gameplayReducer(state, { type: "TICK", pauseWhenNotCentered: false });
    expect(next.timeRemaining).toBe(59);
  });

  it("pauses TICK in waitingForCenter when pauseWhenNotCentered=true", () => {
    const state = enterWaitingForCenter();
    const ticked = gameplayReducer(state, { type: "TICK", pauseWhenNotCentered: true });
    expect(ticked.timeRemaining).toBe(60);
    expect(ticked.status).toBe("waitingForCenter");

    // Once phone is centered again, ticking resumes normally.
    const centered = gameplayReducer(ticked, { type: "CENTERED" });
    expect(centered.status).toBe("playing");
    const resumed = gameplayReducer(centered, { type: "TICK", pauseWhenNotCentered: true });
    expect(resumed.timeRemaining).toBe(59);
  });
});
