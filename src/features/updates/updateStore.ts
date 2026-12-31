import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import {
  checkForUpdate,
  type CheckForUpdateOptions,
  type UpdateCheckResult,
  type UpdateRelease,
} from "./updateService";

interface UpdateState {
  /** Persisted versionCode the user explicitly chose to skip. */
  skippedVersionCode: number | null;
  /** Latest available release discovered in the current session. */
  pendingRelease: UpdateRelease | null;
  /** Whether the update modal is currently visible. */
  modalVisible: boolean;
  /** Whether a check is currently in flight. */
  isChecking: boolean;
  /** Ensures the automatic startup check runs at most once per app launch. */
  hasRunStartupCheck: boolean;

  checkSilentlyOnStartup: (options?: CheckForUpdateOptions) => Promise<void>;
  checkManually: (options?: CheckForUpdateOptions) => Promise<UpdateCheckResult>;
  dismissForNow: () => void;
  skipCurrentRelease: () => void;
  resetSessionState: () => void;
}

export const useUpdateStore = create<UpdateState>()(
  persist(
    (set, get) => ({
      skippedVersionCode: null,
      pendingRelease: null,
      modalVisible: false,
      isChecking: false,
      hasRunStartupCheck: false,

      checkSilentlyOnStartup: async (options) => {
        if (get().hasRunStartupCheck || get().isChecking) return;
        set({ hasRunStartupCheck: true, isChecking: true });

        try {
          const result = await checkForUpdate(options);
          if (result.status !== "available") return;

          const skipped = get().skippedVersionCode;
          if (skipped !== null && result.release.versionCode <= skipped) {
            return;
          }

          set({
            pendingRelease: result.release,
            modalVisible: true,
          });
        } finally {
          set({ isChecking: false });
        }
      },

      checkManually: async (options) => {
        set({ isChecking: true });
        try {
          const result = await checkForUpdate(options);
          if (result.status === "available") {
            set({
              pendingRelease: result.release,
              modalVisible: true,
            });
          }
          return result;
        } finally {
          set({ isChecking: false });
        }
      },

      dismissForNow: () => set({ modalVisible: false }),

      skipCurrentRelease: () => {
        const release = get().pendingRelease;
        set({
          skippedVersionCode: release ? release.versionCode : get().skippedVersionCode,
          modalVisible: false,
        });
      },

      resetSessionState: () =>
        set({
          pendingRelease: null,
          modalVisible: false,
          isChecking: false,
          hasRunStartupCheck: false,
        }),
    }),
    {
      name: "mimik-updates-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        skippedVersionCode: state.skippedVersionCode,
      }),
    },
  ),
);
