// Stores the validated onboarding profile, persisting it locally in demo mode.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { z } from "zod";
import { onboardingProfileSchema } from "@trippilot/shared/schemas";

const memoryValues = new Map();
const memoryStorage = {
  getItem: (name) => memoryValues.get(name) ?? null,
  setItem: (name, value) => memoryValues.set(name, value),
  removeItem: (name) => memoryValues.delete(name),
};
const persistedOnboardingSchema = z
  .object({
    profile: onboardingProfileSchema.nullable(),
    status: z.enum(["not_started", "complete", "skipped"]),
  })
  .refine((value) => value.status !== "complete" || value.profile, {
    message: "Completed setup must include a profile",
  });

function getStorage() {
  if (
    import.meta.env.VITE_DEMO_MODE !== "0" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    return window.localStorage;
  }
  return memoryStorage;
}

export const useOnboardingStore = create(
  persist(
    (set) => ({
      profile: null,
      status: "not_started",
      saveProfile: (profile) => {
        const parsed = onboardingProfileSchema.parse(profile);
        set({ profile: parsed, status: "complete" });
        return parsed;
      },
      markSkipped: () => set({ status: "skipped" }),
      reset: () => set({ profile: null, status: "not_started" }),
    }),
    {
      name: "trippilot.onboarding.v1",
      storage: createJSONStorage(getStorage),
      partialize: ({ profile, status }) => ({ profile, status }),
      merge: (persistedState, currentState) => {
        const parsed = persistedOnboardingSchema.safeParse(persistedState);
        return parsed.success
          ? { ...currentState, ...parsed.data }
          : currentState;
      },
    },
  ),
);
